# Sok ledger on Supabase

The migrations target Supabase Postgres 15+ with Supabase Auth. They install the ledger schema, authenticated posting and reading, and a database-admin V12 importer. Accounts, shop memberships, and demo records are provisioned separately.

## Access and posting

Each shop has an independent ledger in Moroccan dirhams. A user may belong to several shops. Provision shops and memberships from a trusted backend. A signed-in member can read their own memberships and the corresponding ledgers. Anonymous clients have no access. All three views run with the caller's permissions, following [Supabase's RLS guidance](https://supabase.com/docs/guides/database/postgres/row-level-security#views).

Browser table access is read-only. The `post_ledger` RPC checks membership, allocates shop-scoped codes, and writes the business records and audit event in one transaction. It replays the original result when the same user retries the same request with the same payload. The worker lives in `sok_private`, which must stay outside the Data API's exposed schemas. The `read_ledger` RPC reads through RLS and returns a consistent shop snapshot for the current report, search, and detail views. See [Supabase database function guidance](https://supabase.com/docs/guides/database/functions).

| Operation | Records to write |
| --- | --- |
| Arrival | One trip and one shipment per distinct farmer. The trip determines carrier and arrival date. |
| Sale | One invoice and at least one line. Combine bags for the same shipment. Cash at sale also creates a receipt allocated to that invoice. |
| Collection | One receipt and allocations to the customer's oldest outstanding invoices first. Unallocated money remains credit. |
| Carrier handoff | A settlement against a sold-out shipment, up to the outstanding amount. Customer payment can come later. |
| Noncash claim | A settlement with a reason. V12 allows claims before sell-out. Claims reduce the amount due with a floor of zero and never create receipts. |

The schema enforces references, positive quantities, per-line rounding and duplicate prevention. Insert triggers lock parent rows at the default READ COMMITTED isolation level to check stock, handoffs and payment allocations. The posting layer also enforces nonempty trips and invoices and applies account collections oldest first. Unallocated receipts remain customer credit. Corrections and reversals still need product rules.

## Shop onboarding

A signed-in person without a shop can create one or enter a code shared by an owner. An invitation code grants one membership and a request code creates a request for the owner to review in **الوصول إلى المحل**. Both codes expire after seven days. New shop creators become owners automatically. The onboarding migration appoints the sole member of a legacy shop as its owner. For legacy shops with several members, assign an owner explicitly from a trusted database connection.

## Import V12 into an empty shop

Export the JSON backup from the device that holds the V12 ledger. Use a trusted PostgreSQL admin connection with `psql` on PATH and standard PostgreSQL connection variables, including `PGDATABASE`. Run the dry run first and inspect the report.

```sh
python3 supabase/import_v12.py SHOP_UUID /path/to/sok-v12-backup.json
python3 supabase/import_v12.py SHOP_UUID /path/to/sok-v12-backup.json --apply
```

The dry run rolls back all writes. Apply repeats the same reconciliation and commits only if it passes. The importer preserves original record codes and interprets backup dates and times in `Africa/Casablanca`. It reconstructs allocations from cash-at-sale references and recorded receipts, then compares invoice paid amounts, customer credit, and shipment sold bags. A mismatch returns the record code and expected and calculated values for review. Constraint errors also roll back. Keep the original backup available for historical payments without a receipt and compare the hosted stock, invoice balances, and carrier statements before switching staff over.

## Local verification

Run against a disposable Supabase database with Auth installed.

```sh
for migration in supabase/migrations/*.sql; do
  psql "$LOCAL_DATABASE_URL" -v ON_ERROR_STOP=1 -1 -f "$migration" || exit
done
for test in supabase/tests/*.sql; do
  psql "$LOCAL_DATABASE_URL" -v ON_ERROR_STOP=1 -f "$test" || exit
done
```

## Relationships

Each business reference includes `shop_id` so a record cannot link to a different shop. The diagram shows the business relationships. `AuthUsers` represents Supabase's existing `auth.users` table.

```mermaid
erDiagram
    Shops ||--o{ ShopMembers : "shop"
    AuthUsers ||--o{ ShopMembers : "user"
    Shops ||--o{ Carriers : "shop"
    Shops ||--o{ Farmers : "shop"
    Shops ||--o{ Customers : "shop"
    Carriers ||--o{ Trips : "carrier"
    Trips ||--o{ Shipments : "trip"
    Farmers ||--o{ Shipments : "farmer"
    Customers ||--o{ Invoices : "customer"
    Invoices ||--o{ InvoiceLines : "invoice"
    Shipments ||--o{ InvoiceLines : "shipment"
    Customers ||--o{ Receipts : "customer"
    Receipts ||--o{ ReceiptAllocations : "receipt"
    Invoices ||--o{ ReceiptAllocations : "invoice"
    Shipments ||--o{ Settlements : "shipment"
    Shops ||--o{ AuditEvents : "shop"
    AuthUsers |o--o{ AuditEvents : "actor"

    Shops {
        uuid id PK
        text name
        numeric default_price
        timestamptz created_at
        timestamptz updated_at
    }
    ShopMembers {
        uuid shop_id PK,FK
        uuid user_id PK,FK
        timestamptz created_at
    }
    Carriers {
        uuid shop_id PK,FK
        uuid id PK
        text code
        text name
        text phone
        timestamptz created_at
        timestamptz updated_at
    }
    Farmers {
        uuid shop_id PK,FK
        uuid id PK
        text code
        text name
        text origin
        timestamptz created_at
        timestamptz updated_at
    }
    Customers {
        uuid shop_id PK,FK
        uuid id PK
        text code
        text name
        text phone
        timestamptz created_at
        timestamptz updated_at
    }
    Trips {
        uuid shop_id PK,FK
        uuid id PK
        text code
        uuid carrier_id FK
        date arrival_date
        timestamptz created_at
    }
    Shipments {
        uuid shop_id PK,FK
        uuid id PK
        text code
        uuid trip_id FK
        uuid farmer_id FK
        int4 received_bags
        timestamptz created_at
    }
    Invoices {
        uuid shop_id PK,FK
        uuid id PK
        text code
        uuid customer_id FK
        timestamptz sold_at
        timestamptz created_at
    }
    InvoiceLines {
        uuid shop_id PK,FK
        uuid invoice_id PK,FK
        uuid shipment_id PK,FK
        int4 bags
        numeric kg
        numeric price_per_kg
        numeric line_total
        timestamptz created_at
    }
    Receipts {
        uuid shop_id PK,FK
        uuid id PK
        text code
        uuid customer_id FK
        timestamptz received_at
        numeric amount
        text method
        text note
        timestamptz created_at
    }
    ReceiptAllocations {
        uuid shop_id PK,FK
        uuid receipt_id PK,FK
        uuid invoice_id PK,FK
        numeric amount
        timestamptz created_at
    }
    Settlements {
        uuid shop_id PK,FK
        uuid id PK
        text code
        uuid shipment_id FK
        timestamptz settled_at
        text kind
        numeric amount
        text note
        timestamptz created_at
    }
    AuditEvents {
        uuid shop_id PK,FK
        uuid id PK
        text code
        uuid actor_id FK
        timestamptz occurred_at
        text action
        text reference_code
        text detail
        timestamptz created_at
    }

```
