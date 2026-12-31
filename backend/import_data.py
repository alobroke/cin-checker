
import csv
import os
import sqlite3
from pathlib import Path

import psycopg

BASE_DIR = Path(__file__).resolve().parent
SQLITE_DB = BASE_DIR / "companies.db"
LLP_CSV = BASE_DIR.parent / "llp_master_data_2026-12-31.csv"
DATABASE_URL = os.environ.get("DATABASE_URL", "").strip()

BATCH_SIZE = 5000

COLUMNS = (
    "cin", "company_name", "registration_date",
    "company_category", "company_class", "listing_status",
    "authorized_capital", "paidup_capital", "roc",
    "address", "pin_code", "state", "company_status",
    "sub_category", "industrial_classification",
)


def import_llps(pg_conn):
    if not LLP_CSV.exists():
        raise FileNotFoundError(f"LLP CSV not found: {LLP_CSV}")

    with pg_conn.cursor() as cursor:
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS llps (
                llpin TEXT PRIMARY KEY,
                llp_name TEXT,
                registration_date TEXT,
                roc TEXT,
                state TEXT,
                district TEXT,
                status TEXT,
                industrial_classification TEXT,
                address TEXT
            )
        """)

        cursor.execute("TRUNCATE TABLE llps")

        copy_sql = """
            COPY llps (
                llpin, llp_name, registration_date, roc,
                state, district, status,
                industrial_classification, address
            ) FROM STDIN
        """

        total = 0

        with LLP_CSV.open(
            "r", encoding="utf-8-sig", newline=""
        ) as file:
            reader = csv.DictReader(file)

            with cursor.copy(copy_sql) as copy:
                for row in reader:
                    llpin = (row.get("LLPin") or "").strip().upper()

                    if not llpin:
                        continue

                    copy.write_row((
                        llpin,
                        (row.get("LLP  Name") or "").strip(),
                        (row.get("Company Registration Date") or "").strip(),
                        (row.get("Company ROC") or "").strip(),
                        (row.get("Company State") or "").strip(),
                        (row.get("Company District") or "").strip(),
                        (row.get("Company Status") or "").strip(),
                        (row.get("Company Industrial Classification") or "").strip(),
                        (row.get("Company Address") or "").strip(),
                    ))
                    total += 1

        print(f"LLP records imported: {total:,}")


def main():
    if not SQLITE_DB.exists():
        raise FileNotFoundError(f"SQLite database not found: {SQLITE_DB}")

    if not LLP_CSV.exists():
        raise FileNotFoundError(f"LLP CSV not found: {LLP_CSV}")

    if not DATABASE_URL:
        raise ValueError("DATABASE_URL environment variable is missing")

    sqlite_conn = sqlite3.connect(SQLITE_DB)
    sqlite_cursor = sqlite_conn.cursor()

    try:
        with psycopg.connect(DATABASE_URL) as pg_conn:
            with pg_conn.cursor() as pg_cursor:
                pg_cursor.execute("""
                    CREATE TABLE IF NOT EXISTS companies (
                        cin TEXT PRIMARY KEY,
                        company_name TEXT,
                        registration_date TEXT,
                        company_category TEXT,
                        company_class TEXT,
                        listing_status TEXT,
                        authorized_capital DOUBLE PRECISION,
                        paidup_capital DOUBLE PRECISION,
                        roc TEXT,
                        address TEXT,
                        pin_code TEXT,
                        state TEXT,
                        company_status TEXT,
                        sub_category TEXT,
                        industrial_classification TEXT
                    )
                """)

                pg_cursor.execute("TRUNCATE TABLE companies")

                columns_sql = ", ".join(COLUMNS)
                copy_sql = (
                    f"COPY companies ({columns_sql}) FROM STDIN"
                )

                total = 0
                sqlite_cursor.execute("SELECT * FROM companies")

                with pg_cursor.copy(copy_sql) as copy:
                    while True:
                        batch = sqlite_cursor.fetchmany(BATCH_SIZE)

                        if not batch:
                            break

                        for record in batch:
                            copy.write_row(record)

                        total += len(batch)
                        print(f"CIN records transferred: {total:,}")

                pg_cursor.execute("""
                    CREATE INDEX IF NOT EXISTS idx_company_name
                    ON companies(company_name)
                """)

                pg_cursor.execute("SELECT COUNT(*) FROM companies")
                count = pg_cursor.fetchone()[0]

            import_llps(pg_conn)

            with pg_conn.cursor() as cursor:
                cursor.execute("SELECT COUNT(*) FROM llps")
                llp_count = cursor.fetchone()[0]

        print("\nMigration completed!")
        print(f"CIN records: {count:,}")
        print(f"LLP records: {llp_count:,}")

    finally:
        sqlite_conn.close()


if __name__ == "__main__":
    main()
