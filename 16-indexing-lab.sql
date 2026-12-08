-- PostgreSQL lab. Run as a standalone script in a disposable session:
-- psql -X -v ON_ERROR_STOP=1 -d YOUR_LAB_DB -f 16-indexing-lab.sql
-- All tables and indexes are temporary. ROLLBACK removes the lab objects.
-- Plan shapes depend on the PostgreSQL version, statistics, settings, and data.
BEGIN;
SET LOCAL search_path TO pg_temp, pg_catalog;

CREATE TEMP TABLE interview_orders (
  id integer PRIMARY KEY,
  tenant_id integer NOT NULL,
  customer_id integer NOT NULL,
  status text NOT NULL,
  created_at timestamptz NOT NULL,
  total_cents integer NOT NULL
) ON COMMIT DROP;

CREATE TEMP TABLE interview_customers (
  id integer PRIMARY KEY,
  region text NOT NULL
) ON COMMIT DROP;

INSERT INTO interview_customers (id, region)
SELECT i, CASE WHEN i <= 5 THEN 'south' ELSE 'north' END
FROM generate_series(1, 10000) AS s(i);

INSERT INTO interview_orders
SELECT i,
       CASE WHEN i <= 120000 THEN 1 ELSE 2 + i % 400 END,
       1 + i % 10000,
       CASE WHEN (i / 400) % 3 = 0 THEN 'paid' ELSE 'pending' END,
       TIMESTAMPTZ '2025-01-01 00:00:00+00' + i * interval '1 minute',
       100 + (i % 25000)
FROM generate_series(1, 150000) AS s(i);

ANALYZE interview_orders;
ANALYZE interview_customers;

-- A. Predict the baseline. Which node filters and which sorts?
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, created_at, total_cents
FROM interview_orders
WHERE tenant_id = 42 AND status = 'paid'
ORDER BY created_at DESC, id DESC
LIMIT 20;

CREATE INDEX interview_orders_recent_idx
  ON interview_orders (tenant_id, status, created_at DESC, id DESC)
  INCLUDE (total_cents);
CREATE INDEX interview_orders_customer_idx ON interview_orders (customer_id);
ANALYZE interview_orders;

-- B. Run the same query. Look for ordering, local buffers and heap fetches.
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, created_at, total_cents
FROM interview_orders
WHERE tenant_id = 42 AND status = 'paid'
ORDER BY created_at DESC, id DESC
LIMIT 20;

-- B2. Keep the same tenant, status, projection and order. Remove only LIMIT.
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, created_at, total_cents
FROM interview_orders
WHERE tenant_id = 42 AND status = 'paid'
ORDER BY created_at DESC, id DESC;

-- C. Many rows and no early LIMIT. Why might the planner scan the table?
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, created_at, total_cents
FROM interview_orders
WHERE tenant_id = 1;

-- D. Small versus large outer input. Compare inner loops and join strategy.
EXPLAIN (ANALYZE, BUFFERS)
SELECT c.id, o.id, o.total_cents
FROM interview_customers AS c
JOIN interview_orders AS o ON o.customer_id = c.id
WHERE c.region = 'south';

EXPLAIN (ANALYZE, BUFFERS)
SELECT c.id, o.id, o.total_cents
FROM interview_customers AS c
JOIN interview_orders AS o ON o.customer_id = c.id
WHERE c.region = 'north';

ROLLBACK;
