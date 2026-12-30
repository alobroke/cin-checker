
import os
import sqlite3
from pathlib import Path

import psycopg

BASE_DIR = Path(__file__).resolve().parent
SQLITE_DB = BASE_DIR / "companies.db"
DATABASE_URL = os.getenv("DATABASE_URL")

BATCH_SIZE = 5000

COLUMNS = (
    "cin",
    "company_name",
    "registration_date",
    "company_category",
    "company_class",
    "listing_status",
    "authorized_capital",
    "paidup_capital",
    "roc",
    "address",
    "pin_code",
    "state",
    "company_status",
    "sub_category",
    "industrial_classification",
)


def main():
    if not SQLITE_DB.exists():
        raise FileNotFoundError(f"SQLite database not found: {SQLITE_DB}")

    if not DATABASE_URL:
        raise ValueError("DATABASE_URL environment variable is missing")

    sqlite_conn = sqlite3.connect(SQLITE_DB)
    sqlite_cursor = sqlite_conn.cursor()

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

            # Start with a clean table for this migration.
            pg_cursor.execute("TRUNCATE TABLE companies")

            columns_sql = ", ".join(COLUMNS)

            copy_sql = (
                f"COPY companies ({columns_sql}) "
                "FROM STDIN"
            )

            total = 0

            sqlite_cursor.execute(
                "SELECT * FROM companies"
            )

            with pg_cursor.copy(copy_sql) as copy:
                while True:
                    batch = sqlite_cursor.fetchmany(BATCH_SIZE)

                    if not batch:
                        break

                    for record in batch:
                        copy.write_row(record)

                    total += len(batch)
                    print(f"Transferred {total:,} records...")

            pg_cursor.execute("""
                CREATE INDEX IF NOT EXISTS idx_company_name
                ON companies(company_name)
            """)

            pg_cursor.execute(
                "SELECT COUNT(*) FROM companies"
            )
            count = pg_cursor.fetchone()[0]

    sqlite_conn.close()

    print("\nMigration completed!")
    print(f"Records transferred: {total:,}")
    print(f"Records in Neon: {count:,}")


if __name__ == "__main__":
    main()
