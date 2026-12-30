import os
import secrets
import shutil
import sqlite3
from pathlib import Path
from typing import Annotated

from fastapi import FastAPI, File, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent


DB_PATH = Path(
    os.getenv("DB_PATH", str(BASE_DIR / "companies.db"))
)

app = FastAPI(
    title="CIN Checker API",
    description="MCA Company Master Data verification API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class BulkRequest(BaseModel):
    cins: list[str] = Field(min_length=1, max_length=500)


def get_db():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def normalize(cin: str) -> str:
    return cin.strip().upper()


def find_company(cursor, cin: str):
    cursor.execute(
        "SELECT * FROM companies WHERE cin = ?",
        (cin,),
    )
    row = cursor.fetchone()

    if not row:
        return {
            "cin": cin,
            "verified": False,
            "message": "CIN not found in Company Master Data",
        }

    return {
        "cin": row["cin"],
        "verified": True,
        "company_name": row["company_name"],
        "registration_date": row["registration_date"],
        "company_category": row["company_category"],
        "company_class": row["company_class"],
        "listing_status": row["listing_status"],
        "authorized_capital": row["authorized_capital"],
        "paidup_capital": row["paidup_capital"],
        "roc": row["roc"],
        "address": row["address"],
        "pin_code": row["pin_code"],
        "state": row["state"],
        "company_status": row["company_status"],
        "sub_category": row["sub_category"],
        "industrial_classification": row["industrial_classification"],
    }


@app.get("/health")
def health():
    if not DB_PATH.exists():
        raise HTTPException(status_code=503, detail="Database not found")

    connection = get_db()
    count = connection.execute(
        "SELECT COUNT(*) FROM companies"
    ).fetchone()[0]
    connection.close()

    return {
        "status": "healthy",
        "database": "connected",
        "company_records": count,
    }


@app.get("/company/{cin}")
def get_company(cin: str):
    cin = normalize(cin)

    if len(cin) != 21:
        raise HTTPException(
            status_code=400,
            detail="CIN must contain 21 characters",
        )

    connection = get_db()

    try:
        result = find_company(connection.cursor(), cin)
        return result
    finally:
        connection.close()


@app.post("/companies/bulk")
def get_companies(request: BulkRequest):
    connection = get_db()

    try:
        cursor = connection.cursor()
        results = []

        for raw_cin in request.cins:
            cin = normalize(raw_cin)

            if len(cin) != 21:
                results.append({
                    "cin": cin,
                    "verified": False,
                    "message": "CIN must contain 21 characters",
                })
                continue

            results.append(find_company(cursor, cin))

        return {
            "total": len(results),
            "verified": sum(1 for item in results if item["verified"]),
            "unverified": sum(1 for item in results if not item["verified"]),
            "results": results,
        }
    finally:
        connection.close()
@app.post("/admin/upload-database")
def upload_database(
    file: Annotated[UploadFile, File()],
    x_upload_token: Annotated[str, Header()],
):
    expected_token = os.getenv("UPLOAD_TOKEN", "")

    if not expected_token or not secrets.compare_digest(
        x_upload_token, expected_token
    ):
        raise HTTPException(status_code=403, detail="Unauthorized")

    if file.filename != "companies.db":
        raise HTTPException(status_code=400, detail="Invalid filename")

    destination = Path("/var/data/companies.db")
    temporary = Path("/var/data/companies.db.uploading")

    try:
        with temporary.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        os.replace(temporary, destination)

        return {
            "message": "Database uploaded successfully",
            "size_bytes": destination.stat().st_size,
        }

    finally:
        temporary.unlink(missing_ok=True)
        file.file.close()