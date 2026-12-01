-- Open a fresh PostgreSQL session, load this file, then run the exercises
-- in the same session. All three tables disappear when the session ends.
BEGIN;

CREATE TEMP TABLE customers (
  id integer PRIMARY KEY,
  name text NOT NULL
);

CREATE TEMP TABLE orders (
  id integer PRIMARY KEY,
  customer_id integer NOT NULL REFERENCES customers (id),
  status text NOT NULL CHECK (status IN ('paid', 'pending')),
  total_cents integer NOT NULL CHECK (total_cents >= 0)
);

CREATE TEMP TABLE order_items (
  order_id integer NOT NULL REFERENCES orders (id),
  line_no integer NOT NULL,
  sku text NOT NULL,
  PRIMARY KEY (order_id, line_no)
);

INSERT INTO customers VALUES (1, 'An'), (2, 'Binh'), (3, 'Chi'), (4, 'Dung');
INSERT INTO orders VALUES
  (101, 1, 'paid', 10000), (102, 1, 'paid', 10000),
  (103, 1, 'paid', 9000),  (104, 1, 'paid', 8000),
  (201, 2, 'pending', 15000), (401, 4, 'paid', 6000);
INSERT INTO order_items VALUES
  (101, 1, 'tea'), (101, 2, 'tea'), (101, 3, 'cake'),
  (102, 1, 'tea'), (103, 1, 'cake'), (103, 2, 'cup'),
  (104, 1, 'cup'), (201, 1, 'tea'), (401, 1, 'cake');

COMMIT;
