
import csv
import sqlite3
from pathlib import Path

CSV_FILE = Path("../company_master_data_2026-12-30.csv")
DB_FILE = Path("companies.db")

BATCH_SIZE = 5000

def clean(value):
    return value.strip() if value else ""

def main():
    if not CSV_FILE.exists():
        raise FileNotFoundError(f"CSV file not found: {CSV_FILE.resolve()}")

    connection = sqlite3.connect(DB_FILE)
    cursor = connection.cursor()

    cursor.execute("PRAGMA journal_mode=WAL")
    cursor.execute("PRAGMA synchronous=NORMAL")

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS companies (
            cin TEXT PRIMARY KEY,
            company_name TEXT,
            registration_date TEXT,
            company_category TEXT,
            company_class TEXT,
            listing_status TEXT,
            authorized_capital REAL,
            paidup_capital REAL,
            roc TEXT,
            address TEXT,
            pin_code TEXT,
            state TEXT,
            company_status TEXT,
            sub_category TEXT,
            industrial_classification TEXT
        )
    """)

    insert_query = """
        INSERT OR IGNORE INTO companies VALUES (
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
    """

    total = 0
    inserted = 0
    duplicates = 0
    batch = []

    with CSV_FILE.open(
        "r", encoding="utf-8-sig", newline=""
    ) as file:

        reader = csv.DictReader(file)

        for row in reader:
            cin = clean(row.get("CIN")).upper()

            if not cin:
                continue

            def number(value):
                try:
                    return float(value) if value else None
                except ValueError:
                    return None

            record = (
                cin,
                clean(row.get("Company Name")),
                clean(row.get("Company Registration Date")),
                clean(row.get("Company Category")),
                clean(row.get("Company Class")),
                clean(row.get("Listing Status")),
                number(row.get("Authorized Capital")),
                number(row.get("Paidup Capital")),
                clean(row.get("Company ROC")),
                clean(row.get("Company Address")),
                clean(row.get("Pin Code")),
                clean(row.get("Company State")),
                clean(row.get("Company Status")),
                clean(row.get("Company Sub Category")),
                clean(row.get("Company Industrial Classification")),
            )

            batch.append(record)
            total += 1

            if len(batch) >= BATCH_SIZE:
                cursor.executemany(insert_query, batch)
                inserted += cursor.rowcount
                duplicates += len(batch) - cursor.rowcount
                connection.commit()
                batch.clear()

                print(f"Processed {total:,} records...")

        if batch:
            cursor.executemany(insert_query, batch)
            inserted += cursor.rowcount
            duplicates += len(batch) - cursor.rowcount
            connection.commit()

    cursor.execute("""
        CREATE INDEX IF NOT EXISTS idx_company_name
        ON companies(company_name)
    """)

    connection.commit()

    cursor.execute("SELECT COUNT(*) FROM companies")
    unique_count = cursor.fetchone()[0]

    print("\nImport completed!")
    print(f"Total CSV records: {total:,}")
    print(f"Inserted records: {inserted:,}")
    print(f"Duplicate CIN records skipped: {duplicates:,}")
    print(f"Unique companies in database: {unique_count:,}")
    print(f"Database: {DB_FILE.resolve()}")

    connection.close()


if __name__ == "__main__":
    main()
