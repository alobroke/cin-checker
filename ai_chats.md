# Filesure --- Conversation Transcript

**Scope:** This document records the Filesure discussion available in
the current conversation, from MCA dataset inspection through PostgreSQL
setup and review. It excludes internal system and tool instructions.
Where an assistant response was very long, its key guidance and
decisions are preserved as a readable transcript summary rather than a
verbatim reproduction.

------------------------------------------------------------------------

## 1. Analyse MCA datasets

### User

> I have two files: MCA Company Master Data and MCA LLP Master Data.
>
> Inspect both CSVs and report: - Column names and data types. - Total
> records and missing values. - Duplicate identifiers. - Formatting
> inconsistencies. - Possible primary keys.
>
> Identify the fields Filesure needs and suggest a database schema based
> on the actual headers. Don't assume both files have the same
> structure, and don't modify the original CSVs.

### Assistant

Inspected the two CSV files without modifying them.

**Company Master Data** - 645,121 rows and 15 columns. - 622,377 unique
CINs. - 22,744 extra duplicate rows across 14,476 duplicated CIN
groups. - 901 missing cells. - `CIN` was identified as the primary-key
candidate. - Important anomalies included 23 CINs that failed the
expected segment pattern, 133 placeholder registration dates
(`1111-11-11`), one implausible future date, and 868 missing PIN
codes. - Text variations were found in category, subcategory, state and
status values.

**LLP Master Data** - 170,883 rows and 9 columns. - 170,883 unique
LLPINs. - No duplicate LLPINs. - 3,721 missing district values. - Some
leading/trailing whitespace in names and addresses. - `LLPin` was
identified as the primary-key candidate.

Recommended separate PostgreSQL tables, `companies` and `llps`, with
independent schemas based on their actual CSV headers. Recommended
staging imports, preserving original source files, retaining missing
values as `NULL`, and validating identifiers and dates during import.

------------------------------------------------------------------------

## 2. Import MCA Company Master Data into SQLite

### User

> Import the MCA Company Master Data into SQLite, using CIN as the
> primary key.
>
> Store the useful fields: - CIN and company name. - Registration date,
> category and class. - Listing status and capital details. - ROC,
> address, PIN code and state. - Company status, subcategory and
> industrial classification.
>
> Use batch inserts, handle duplicates and missing values, and keep the
> original CSV unchanged.
>
> At the end, report the number of rows processed, inserted, skipped and
> stored in the database. Explain the primary key and indexing briefly.

### Assistant

Reported the SQLite import results:

  Metric              Result
  ---------------- ---------
  Rows processed     645,121
  Rows inserted      622,377
  Rows skipped        22,744
  Rows stored        622,377

Created `filesure_companies.db`, with `companies` as the table and `cin`
as the primary key. Missing values were stored as `NULL`. The primary
key automatically provides an index for exact CIN lookups. Additional
indexes were reported for status, state and listing status.

The original CSV was left unchanged.

**Database artifact:** `filesure_companies.db`

------------------------------------------------------------------------

## 3. Decide between SQLite and PostgreSQL

### User

> The company data is currently in SQLite. Help me decide whether it is
> suitable for the deployed Filesure app or whether we should move to
> PostgreSQL.
>
> Compare persistence, concurrent access, scalability, hosting,
> performance and cost. Also evaluate Neon PostgreSQL's free plan.
>
> Recommend an approach, but don't start migration until we agree on it.

### Assistant

Recommended PostgreSQL for production while retaining SQLite for local
development.

Key comparison:

-   SQLite is capable of handling the current 622,377 records and is
    fast for local indexed lookups.
-   SQLite supports concurrent readers, but only one writer at a time.
-   A SQLite database on an ephemeral Render filesystem is not a safe
    production persistence strategy.
-   PostgreSQL is better suited to concurrent API requests and
    independent managed database hosting.
-   PostgreSQL introduces network latency, so it is not automatically
    faster for every individual lookup.

Neon Free was recommended for initial development and testing, with a
warning to check storage, compute, transfer and recovery limits against
actual workload. The recommendation was to move to Neon PostgreSQL for
production, retain SQLite locally, and upgrade Neon when usage or
reliability needs justify it.

No migration was started.

### User decision

> I've decided to use Neon PostgreSQL. Guide me through: - Creating the
> project and selecting the database and role. - Choosing pooled or
> direct connection. - Getting the connection string. - Setting
> environment variables for FastAPI.
>
> Explain how to keep the credentials secure. Don't ask me to paste the
> actual password or connection string into chat. Help me test the
> connection from Python before importing data.

### Assistant

Recommended this Neon setup:

-   Project: `filesure`
-   Branch: `main`
-   Database: `filesure_db` (or use the existing database Neon created)
-   Application role: `filesure_app`
-   FastAPI: pooled connection
-   Bulk import and migrations: direct connection
-   Driver: Psycopg 3
-   Environment variables: `DATABASE_URL` and `DIRECT_DATABASE_URL`

Explained how to create a Neon project, create a dedicated application
role, select database and role in the Neon Connect dialog, and copy
pooled and direct connection strings.

Recommended storing credentials in the backend `.env`, keeping `.env`
out of Git, using placeholders in `.env.example`, and configuring
production secrets in Render's environment settings. Warned not to
expose the database URL through Vite frontend variables or logs.

Provided a Python connection test using `psycopg.connect()` and a
`SELECT current_database(), current_user, version()` query. The user was
asked to run the test locally and share only non-secret success output.

------------------------------------------------------------------------

## 4. Move SQLite company records into Neon

### User

> Move the existing SQLite company records into Neon PostgreSQL using
> Psycopg 3.
>
> The migration should: - Create the PostgreSQL table if needed. -
> Preserve the existing columns and data types. - Transfer records in
> batches, using COPY where suitable. - Avoid losing records. - Report
> the transferred count and verify the final database count.
>
> Explain the migration process. Keep the original SQLite database as a
> backup and ask before any destructive operation.

### Assistant

Inspected the available SQLite database:

-   File: `filesure_companies.db`
-   Table: `companies`
-   Rows: 622,377
-   Columns: 15
-   Primary key: `cin`

Created a Psycopg 3 migration script:

**`migrate_sqlite_to_neon.py`**

The script: 1. Opens SQLite in read-only mode. 2. Creates the PostgreSQL
`companies` table if needed. 3. Creates a temporary staging table. 4.
Reads records in batches of 5,000. 5. Uses PostgreSQL `COPY` through
Psycopg 3. 6. Verifies the staging count against SQLite. 7. Checks
existing CINs for conflicting data. 8. Inserts with
`ON CONFLICT (cin) DO NOTHING`. 9. Checks that every source CIN exists
in PostgreSQL. 10. Reports source, staged, inserted, skipped and final
counts.

The script does not modify the SQLite database and does not drop or
truncate PostgreSQL data. A transaction is used so failures before
commit roll back the import.

Expected result for an empty Neon table: 622,377 inserted records and a
final count of 622,377. These were explicitly described as expected
values, not a confirmed live Neon migration result.

**Script artifact:** `migrate_sqlite_to_neon.py`

------------------------------------------------------------------------

## 5. Import MCA LLP Master Data into the same Neon database

### User

> Import the MCA LLP Master Data into the same Neon database.
>
> First inspect the CSV headers, then create an `llps` table with LLPIN
> as the primary key and fields for name, registration date, ROC, state,
> district, status, industry classification and address.
>
> Use batch processing or COPY, handle duplicates and missing
> identifiers, and verify the imported record count. Don't overwrite or
> change the `companies` table.

### Assistant

Inspected the actual LLP CSV headers:

1.  `LLPin`
2.  `LLP  Name`
3.  `Company Registration Date`
4.  `Company ROC`
5.  `Company State`
6.  `Company District`
7.  `Company Status`
8.  `Company Industrial Classification`
9.  `Company Address`

Reported source details:

-   170,883 records.
-   9 columns.
-   No missing LLPINs.
-   No duplicate LLPINs.
-   170,883 unique LLPINs.

Created the PostgreSQL `llps` table with: -
`llpin VARCHAR(8) PRIMARY KEY` - `llp_name TEXT NOT NULL` -
`registration_date DATE` - `roc TEXT` - `state TEXT` - `district TEXT` -
`status TEXT` - `industrial_classification TEXT` - `address TEXT`

Created the import script:

**`import_llps_to_neon.py`**

It validates the headers, trims text fields, handles missing
identifiers, detects duplicate source identifiers, stages records with
Psycopg 3 `COPY` in batches of 5,000, checks for conflicting existing
LLP records, inserts without overwriting existing records, and verifies
that every source LLPIN exists after import.

The script only touches the `llps` table and leaves `companies` and the
original CSV unchanged.

Expected result for an empty `llps` table: 170,883 inserted records and
a final count of 170,883. This was an expected result, not a confirmed
live import.

**Script artifact:** `import_llps_to_neon.py`

------------------------------------------------------------------------

## 6. Review PostgreSQL setup and indexes

### User

> Review the PostgreSQL setup now that both datasets are loaded.
>
> Check primary key indexes, lookup queries, parameterized SQL and
> connection handling. See whether extra indexes would actually help CIN
> or LLPIN searches.
>
> Explain any recommended improvements, but don't add indexes or
> complexity without a clear reason.

### Assistant

Reviewed the latest Filesure backend source, including the company and
LLP repositories, API endpoints, database connection pool and
configuration.

**Primary keys and indexes**

-   `companies.cin` is the primary key.
-   `llps.llpin` is the primary key.
-   PostgreSQL automatically creates a unique B-tree index for each
    primary key.
-   These indexes already support exact CIN and LLPIN lookups.
-   Additional indexes on CIN or LLPIN would be redundant.

**Lookup queries**

The reviewed repositories use parameterized queries:

``` python
SELECT * FROM companies WHERE cin = %s
```

``` python
SELECT * FROM companies WHERE cin = ANY(%s)
```

``` python
SELECT * FROM llps WHERE llpin = %s
```

The bulk CIN lookup uses one query for the batch, and the repository
avoids SQL string concatenation.

**Connection pool**

The reviewed setup uses Psycopg 3 `ConnectionPool`, with: - Minimum pool
size: 1 - Maximum pool size: 5 - Pool timeout: 5 seconds - Dictionary
row factory - FastAPI lifespan startup and shutdown management

The pool configuration was considered a reasonable starting point.

**Recommended small improvement**

Add a database readiness endpoint such as `/health/ready`, which runs
`SELECT 1` and returns HTTP 503 if PostgreSQL is unavailable. Keep
`/health` as the API process liveness check.

**Indexes**

No additional CIN or LLPIN indexes were recommended. State/status
indexes should only be added if Filesure introduces those filters and
query plans show a benefit.

The assistant noted that live Neon index definitions and query plans
still need verification. Suggested checking `pg_indexes` and using
`EXPLAIN` for both exact lookup queries.

No indexes or database changes were made.

------------------------------------------------------------------------

## 7. Current decisions and outstanding verification

### Agreed architecture

``` text
React + Vite frontend
        |
        v
FastAPI backend (Render)
        |
        v
Neon PostgreSQL
   |             |
   v             v
companies       llps
CIN primary key LLPIN primary key
```

### Expected dataset counts

  Dataset       Expected records
  ----------- ------------------
  Companies              622,377
  LLPs                   170,883
  Total                  793,260

These are the expected counts based on source inspection and import
scripts. They should only be treated as confirmed Neon counts after
running the corresponding imports and verification queries.

### Recommended next checks

Run these queries in Neon:

``` sql
SELECT COUNT(*) FROM companies;

SELECT COUNT(*) FROM llps;
```

Inspect indexes:

``` sql
SELECT
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('companies', 'llps')
ORDER BY tablename, indexname;
```

Inspect lookup plans using real identifiers:

``` sql
EXPLAIN
SELECT *
FROM companies
WHERE cin = 'U55101MH2022PTC389051';
```

``` sql
EXPLAIN
SELECT *
FROM llps
WHERE llpin = 'ABC-9673';
```

No destructive database operation has been authorized. Keep the SQLite
database as a backup until the PostgreSQL data, API lookups and
deployment have all been verified.

------------------------------------------------------------------------

**End of available conversation record.**
