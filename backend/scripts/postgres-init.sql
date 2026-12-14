-- Ensure development, test, and baseline databases exist when Postgres initializes via Docker.
SELECT 'CREATE DATABASE educareus'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'educareus')\gexec

SELECT 'CREATE DATABASE educareus_dev'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'educareus_dev')\gexec

SELECT 'CREATE DATABASE educareus_test'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'educareus_test')\gexec
