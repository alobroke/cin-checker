
import os

import psycopg
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from psycopg.rows import dict_row
from pydantic import BaseModel, Field

DATABASE_URL = os.getenv("DATABASE_URL")

app = FastAPI(
    title="CIN Checker API",
    description="MCA Company Master Data verification API",
    version="1.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://cin-checker-gilt.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class BulkRequest(BaseModel):
    cins: list[str] = Field(min_length=1, max_length=500)


def get_db():
    if not DATABASE_URL:
        raise HTTPException(
            status_code=503,
            detail="DATABASE_URL is not configured",
        )

    return psycopg.connect(
        DATABASE_URL,
        row_factory=dict_row,
        connect_timeout=10,
    )


def normalize(cin: str) -> str:
    return cin.strip().upper()


def find_company(cursor, cin: str):
    cursor.execute(
        "SELECT * FROM companies WHERE cin = %s",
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
    try:
        with get_db() as connection:
            count = connection.execute(
                "SELECT COUNT(*) AS total FROM companies"
            ).fetchone()["total"]

        return {
            "status": "healthy",
            "database": "Neon PostgreSQL",
            "company_records": count,
        }

    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Database connection failed: {exc!s}",
        ) from exc


@app.get("/company/{cin}")
def get_company(cin: str):
    cin = normalize(cin)

    if len(cin) != 21:
        raise HTTPException(
            status_code=400,
            detail="CIN must contain 21 characters",
        )

    try:
        with get_db() as connection:
            return find_company(connection.cursor(), cin)

    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Company lookup failed",
        ) from exc


@app.post("/companies/bulk")
def get_companies(request: BulkRequest):
    try:
        with get_db() as connection:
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
                "verified": sum(
                    1 for item in results if item["verified"]
                ),
                "unverified": sum(
                    1 for item in results if not item["verified"]
                ),
                "results": results,
            }

    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Bulk company lookup failed",
        ) from exc

@app.get("/llp/{llpin}")
def get_llp(llpin: str):
    llpin = normalize(llpin)

    # Accept both ABC-1234 and ABC1234
    llpin = llpin.replace("-", "")

    if len(llpin) != 7 or not llpin.isalnum():
        raise HTTPException(
            status_code=400,
            detail="Invalid LLPIN format",
        )

    try:
        with get_db() as connection:
            row = connection.execute(
                """
                SELECT * FROM llps
                WHERE REPLACE(llpin, '-', '') = %s
                """,
                (llpin,),
            ).fetchone()

            if not row:
                return {
                    "llpin": llpin,
                    "verified": False,
                    "message": "LLPIN not found in LLP Master Data",
                }

            return {
                "llpin": row["llpin"],
                "verified": True,
                "llp_name": row["llp_name"],
                "registration_date": row["registration_date"],
                "roc": row["roc"],
                "state": row["state"],
                "district": row["district"],
                "status": row["status"],
                "industrial_classification": row["industrial_classification"],
                "address": row["address"],
            }

    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="LLP lookup failed",
        ) from exc
