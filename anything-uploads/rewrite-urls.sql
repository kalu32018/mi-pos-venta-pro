-- Points the URLs of files hosted by Anything, stored in your database, at
-- the exported copies. Anything stops serving the old URLs on March 4, 2027.
--
-- 1. Restore your database and deploy your app. Its web app serves the
--    exported files itself, from apps/web/public/anything-uploads/, at
--    <APP_URL>/anything-uploads/<file name>, so NEW_BASE_URL is your app's
--    public address followed by /anything-uploads. To keep the files on
--    other storage instead, upload them there and use that address.
-- 2. Take a backup of your database.
-- 3. Preview the change (nothing is written):
--      psql "$DATABASE_URL" -v NEW_BASE_URL=https://your-app.example.com/anything-uploads -f rewrite-urls.sql
-- 4. Apply it, ideally off-peak:
--      psql "$DATABASE_URL" -v NEW_BASE_URL=https://your-app.example.com/anything-uploads -v APPLY=true -f rewrite-urls.sql
--
-- manifest.json lists every exported file and the URLs it replaces. Files it
-- lists as skipped were not exported: their URLs are left unchanged and stop
-- working on March 4, 2027.
--
-- What it touches: text, varchar, json and jsonb columns (and text or
-- varchar arrays) of tables in the "public" schema. Each table is scanned
-- in full, so on a large database expect it to take a while; it starts by
-- listing the tables and their approximate row counts.
--
-- How it writes: one table at a time, committing after each table. If it
-- stops part way (an error, or you cancel it), tables already finished stay
-- rewritten and the current table is left unchanged; fix the cause and run
-- it again, since rows that were already rewritten are skipped. It fires
-- your UPDATE triggers. Run it without psql's --single-transaction flag,
-- which would prevent the per-table commits.
--
-- Use a direct database connection, not a transaction-mode pooler (such as
-- Neon's "-pooler" host or Supabase's port 6543): the script keeps its
-- settings in temporary tables, which only last for one session.
--
-- jsonb values that contain a rewritten URL are re-serialized by Postgres:
-- the data is the same, but key order and string escapes (for example
-- \u00e9 becoming é) follow Postgres's normal jsonb formatting. Plain json
-- and text values keep their exact formatting apart from the URL.

\set ON_ERROR_STOP on

\if :{?NEW_BASE_URL}
\else
\echo 'NEW_BASE_URL is not set. Run: psql "$DATABASE_URL" -v NEW_BASE_URL=https://your-app.example.com/anything-uploads -f rewrite-urls.sql'
\quit
\endif

\if :{?APPLY}
\else
\set APPLY false
\endif

SET client_min_messages = warning;
DROP TABLE IF EXISTS
  pg_temp.anything_upload_rewrite_settings,
  pg_temp.anything_upload_old_base_urls,
  pg_temp.anything_upload_url_map,
  pg_temp.anything_upload_rewrite_log;
RESET client_min_messages;

CREATE TEMP TABLE anything_upload_rewrite_settings AS
SELECT
  rtrim(:'NEW_BASE_URL', '/') AS new_base_url,
   E'(?:https\\:\\/\\/raw\\.createusercontent\\.com|https\\:\\/\\/ucarecdn\\.com|https\\:\\/\\/dtvoeevhaseb5\\.cloudfront\\.net|https\\:\\/\\/create\\-flux\\-file\\-upload\\-production\\.s3\\.amazonaws\\.com|http\\:\\/\\/raw\\.createusercontent\\.com|http\\:\\/\\/ucarecdn\\.com|http\\:\\/\\/dtvoeevhaseb5\\.cloudfront\\.net|http\\:\\/\\/create\\-flux\\-file\\-upload\\-production\\.s3\\.amazonaws\\.com)/'::text AS old_url_pattern;

CREATE TEMP TABLE anything_upload_old_base_urls (
  base_url text NOT NULL
);

INSERT INTO anything_upload_old_base_urls (base_url) VALUES
  ('https://raw.createusercontent.com'),
  ('https://ucarecdn.com'),
  ('https://dtvoeevhaseb5.cloudfront.net'),
  ('https://create-flux-file-upload-production.s3.amazonaws.com'),
  ('http://raw.createusercontent.com'),
  ('http://ucarecdn.com'),
  ('http://dtvoeevhaseb5.cloudfront.net'),
  ('http://create-flux-file-upload-production.s3.amazonaws.com');

CREATE TEMP TABLE anything_upload_url_map (
  match_prefix text NOT NULL,
  pattern text NOT NULL,
  new_path text NOT NULL
);

INSERT INTO anything_upload_url_map (match_prefix, pattern, new_path) VALUES
  ('https://dtvoeevhaseb5.cloudfront.net/user-uploads/7ba64c5f-6d05-47b0-b6d7-27253119499c.jpg',  E'https\\:\\/\\/dtvoeevhaseb5\\.cloudfront\\.net\\/user\\-uploads\\/7ba64c5f\\-6d05\\-47b0\\-b6d7\\-27253119499c\\.jpg(?:[?#][^[:space:]"''<>()\\\\`,;\\]}]*)?(?![A-Za-z0-9._~%/-])', '7ba64c5f-6d05-47b0-b6d7-27253119499c.jpg'),
  ('https://create-flux-file-upload-production.s3.amazonaws.com/user-uploads/7ba64c5f-6d05-47b0-b6d7-27253119499c.jpg',  E'https\\:\\/\\/create\\-flux\\-file\\-upload\\-production\\.s3\\.amazonaws\\.com\\/user\\-uploads\\/7ba64c5f\\-6d05\\-47b0\\-b6d7\\-27253119499c\\.jpg(?:[?#][^[:space:]"''<>()\\\\`,;\\]}]*)?(?![A-Za-z0-9._~%/-])', '7ba64c5f-6d05-47b0-b6d7-27253119499c.jpg'),
  ('http://dtvoeevhaseb5.cloudfront.net/user-uploads/7ba64c5f-6d05-47b0-b6d7-27253119499c.jpg',  E'http\\:\\/\\/dtvoeevhaseb5\\.cloudfront\\.net\\/user\\-uploads\\/7ba64c5f\\-6d05\\-47b0\\-b6d7\\-27253119499c\\.jpg(?:[?#][^[:space:]"''<>()\\\\`,;\\]}]*)?(?![A-Za-z0-9._~%/-])', '7ba64c5f-6d05-47b0-b6d7-27253119499c.jpg'),
  ('http://create-flux-file-upload-production.s3.amazonaws.com/user-uploads/7ba64c5f-6d05-47b0-b6d7-27253119499c.jpg',  E'http\\:\\/\\/create\\-flux\\-file\\-upload\\-production\\.s3\\.amazonaws\\.com\\/user\\-uploads\\/7ba64c5f\\-6d05\\-47b0\\-b6d7\\-27253119499c\\.jpg(?:[?#][^[:space:]"''<>()\\\\`,;\\]}]*)?(?![A-Za-z0-9._~%/-])', '7ba64c5f-6d05-47b0-b6d7-27253119499c.jpg'),
  ('https://dtvoeevhaseb5.cloudfront.net/user-uploads/c7a0a2d6-f886-497e-8606-21429fee7607.jpg',  E'https\\:\\/\\/dtvoeevhaseb5\\.cloudfront\\.net\\/user\\-uploads\\/c7a0a2d6\\-f886\\-497e\\-8606\\-21429fee7607\\.jpg(?:[?#][^[:space:]"''<>()\\\\`,;\\]}]*)?(?![A-Za-z0-9._~%/-])', 'c7a0a2d6-f886-497e-8606-21429fee7607.jpg'),
  ('https://create-flux-file-upload-production.s3.amazonaws.com/user-uploads/c7a0a2d6-f886-497e-8606-21429fee7607.jpg',  E'https\\:\\/\\/create\\-flux\\-file\\-upload\\-production\\.s3\\.amazonaws\\.com\\/user\\-uploads\\/c7a0a2d6\\-f886\\-497e\\-8606\\-21429fee7607\\.jpg(?:[?#][^[:space:]"''<>()\\\\`,;\\]}]*)?(?![A-Za-z0-9._~%/-])', 'c7a0a2d6-f886-497e-8606-21429fee7607.jpg'),
  ('http://dtvoeevhaseb5.cloudfront.net/user-uploads/c7a0a2d6-f886-497e-8606-21429fee7607.jpg',  E'http\\:\\/\\/dtvoeevhaseb5\\.cloudfront\\.net\\/user\\-uploads\\/c7a0a2d6\\-f886\\-497e\\-8606\\-21429fee7607\\.jpg(?:[?#][^[:space:]"''<>()\\\\`,;\\]}]*)?(?![A-Za-z0-9._~%/-])', 'c7a0a2d6-f886-497e-8606-21429fee7607.jpg'),
  ('http://create-flux-file-upload-production.s3.amazonaws.com/user-uploads/c7a0a2d6-f886-497e-8606-21429fee7607.jpg',  E'http\\:\\/\\/create\\-flux\\-file\\-upload\\-production\\.s3\\.amazonaws\\.com\\/user\\-uploads\\/c7a0a2d6\\-f886\\-497e\\-8606\\-21429fee7607\\.jpg(?:[?#][^[:space:]"''<>()\\\\`,;\\]}]*)?(?![A-Za-z0-9._~%/-])', 'c7a0a2d6-f886-497e-8606-21429fee7607.jpg'),
  ('https://dtvoeevhaseb5.cloudfront.net/user-uploads/065f6e62-a072-4699-8cc9-7f18c96f6373.jpg',  E'https\\:\\/\\/dtvoeevhaseb5\\.cloudfront\\.net\\/user\\-uploads\\/065f6e62\\-a072\\-4699\\-8cc9\\-7f18c96f6373\\.jpg(?:[?#][^[:space:]"''<>()\\\\`,;\\]}]*)?(?![A-Za-z0-9._~%/-])', '065f6e62-a072-4699-8cc9-7f18c96f6373.jpg'),
  ('https://create-flux-file-upload-production.s3.amazonaws.com/user-uploads/065f6e62-a072-4699-8cc9-7f18c96f6373.jpg',  E'https\\:\\/\\/create\\-flux\\-file\\-upload\\-production\\.s3\\.amazonaws\\.com\\/user\\-uploads\\/065f6e62\\-a072\\-4699\\-8cc9\\-7f18c96f6373\\.jpg(?:[?#][^[:space:]"''<>()\\\\`,;\\]}]*)?(?![A-Za-z0-9._~%/-])', '065f6e62-a072-4699-8cc9-7f18c96f6373.jpg'),
  ('http://dtvoeevhaseb5.cloudfront.net/user-uploads/065f6e62-a072-4699-8cc9-7f18c96f6373.jpg',  E'http\\:\\/\\/dtvoeevhaseb5\\.cloudfront\\.net\\/user\\-uploads\\/065f6e62\\-a072\\-4699\\-8cc9\\-7f18c96f6373\\.jpg(?:[?#][^[:space:]"''<>()\\\\`,;\\]}]*)?(?![A-Za-z0-9._~%/-])', '065f6e62-a072-4699-8cc9-7f18c96f6373.jpg'),
  ('http://create-flux-file-upload-production.s3.amazonaws.com/user-uploads/065f6e62-a072-4699-8cc9-7f18c96f6373.jpg',  E'http\\:\\/\\/create\\-flux\\-file\\-upload\\-production\\.s3\\.amazonaws\\.com\\/user\\-uploads\\/065f6e62\\-a072\\-4699\\-8cc9\\-7f18c96f6373\\.jpg(?:[?#][^[:space:]"''<>()\\\\`,;\\]}]*)?(?![A-Za-z0-9._~%/-])', '065f6e62-a072-4699-8cc9-7f18c96f6373.jpg'),
  ('https://dtvoeevhaseb5.cloudfront.net/user-uploads/49665ab4-08f5-4ea3-a284-1b5fb5f4c02c.jpg',  E'https\\:\\/\\/dtvoeevhaseb5\\.cloudfront\\.net\\/user\\-uploads\\/49665ab4\\-08f5\\-4ea3\\-a284\\-1b5fb5f4c02c\\.jpg(?:[?#][^[:space:]"''<>()\\\\`,;\\]}]*)?(?![A-Za-z0-9._~%/-])', '49665ab4-08f5-4ea3-a284-1b5fb5f4c02c.jpg'),
  ('https://create-flux-file-upload-production.s3.amazonaws.com/user-uploads/49665ab4-08f5-4ea3-a284-1b5fb5f4c02c.jpg',  E'https\\:\\/\\/create\\-flux\\-file\\-upload\\-production\\.s3\\.amazonaws\\.com\\/user\\-uploads\\/49665ab4\\-08f5\\-4ea3\\-a284\\-1b5fb5f4c02c\\.jpg(?:[?#][^[:space:]"''<>()\\\\`,;\\]}]*)?(?![A-Za-z0-9._~%/-])', '49665ab4-08f5-4ea3-a284-1b5fb5f4c02c.jpg'),
  ('http://dtvoeevhaseb5.cloudfront.net/user-uploads/49665ab4-08f5-4ea3-a284-1b5fb5f4c02c.jpg',  E'http\\:\\/\\/dtvoeevhaseb5\\.cloudfront\\.net\\/user\\-uploads\\/49665ab4\\-08f5\\-4ea3\\-a284\\-1b5fb5f4c02c\\.jpg(?:[?#][^[:space:]"''<>()\\\\`,;\\]}]*)?(?![A-Za-z0-9._~%/-])', '49665ab4-08f5-4ea3-a284-1b5fb5f4c02c.jpg'),
  ('http://create-flux-file-upload-production.s3.amazonaws.com/user-uploads/49665ab4-08f5-4ea3-a284-1b5fb5f4c02c.jpg',  E'http\\:\\/\\/create\\-flux\\-file\\-upload\\-production\\.s3\\.amazonaws\\.com\\/user\\-uploads\\/49665ab4\\-08f5\\-4ea3\\-a284\\-1b5fb5f4c02c\\.jpg(?:[?#][^[:space:]"''<>()\\\\`,;\\]}]*)?(?![A-Za-z0-9._~%/-])', '49665ab4-08f5-4ea3-a284-1b5fb5f4c02c.jpg');

CREATE TEMP TABLE anything_upload_rewrite_log (
  table_name text NOT NULL,
  column_name text NOT NULL,
  rewritten_rows bigint NOT NULL
);

DO $validate$
DECLARE
  new_base text;
BEGIN
  SELECT new_base_url INTO new_base FROM anything_upload_rewrite_settings;
  IF new_base !~ '^https?://[^[:space:]"''<>\\]+$' THEN
    RAISE EXCEPTION 'NEW_BASE_URL must be an http(s) URL without spaces, quotes or backslashes, got: %', new_base;
  END IF;
  IF EXISTS (
    SELECT 1 FROM anything_upload_old_base_urls
    WHERE new_base || '/' LIKE replace(replace(replace(base_url, '\', '\\'), '%', '\%'), '_', '\_') || '/%'
  ) THEN
    RAISE EXCEPTION 'NEW_BASE_URL must not be one of the hosts being replaced, got: %', new_base;
  END IF;
END
$validate$;

CREATE OR REPLACE FUNCTION pg_temp.anything_rewrite_upload_urls_in_text(value text)
RETURNS text
LANGUAGE plpgsql
STABLE
AS $function$
DECLARE
  new_base text;
  result text := value;
  entry record;
BEGIN
  IF value IS NULL THEN
    RETURN NULL;
  END IF;
  SELECT new_base_url INTO new_base FROM anything_upload_rewrite_settings;
  FOR entry IN SELECT match_prefix, pattern, new_path FROM anything_upload_url_map LOOP
    IF strpos(result, entry.match_prefix) > 0 THEN
      result := regexp_replace(result, entry.pattern, new_base || '/' || entry.new_path, 'g');
    END IF;
  END LOOP;
  RETURN result;
END
$function$;

CREATE OR REPLACE FUNCTION pg_temp.anything_upload_url_columns()
RETURNS TABLE (table_name text, column_name text, column_type text, is_array boolean)
LANGUAGE sql
STABLE
AS $function$
  SELECT
    class.relname::text,
    attribute.attname::text,
    format_type(attribute.atttypid, NULL),
    attribute.atttypid IN ('text[]'::regtype, 'varchar[]'::regtype)
  FROM pg_attribute AS attribute
  JOIN pg_class AS class ON class.oid = attribute.attrelid
  JOIN pg_namespace AS namespace ON namespace.oid = class.relnamespace
  WHERE namespace.nspname = 'public'
    AND class.relkind IN ('r', 'p')
    AND NOT class.relispartition
    AND attribute.attnum > 0
    AND NOT attribute.attisdropped
    AND attribute.attgenerated = ''
    AND attribute.atttypid IN (
      'text'::regtype, 'varchar'::regtype, 'json'::regtype, 'jsonb'::regtype,
      'text[]'::regtype, 'varchar[]'::regtype
    )
  ORDER BY 1, 2
$function$;

-- SQL fragments for one column: its rewritten value, and the condition for
-- rows whose value would change ($1 is the old-host pattern). Array
-- elements are rewritten one by one; in an array's text form a URL runs
-- straight into the next element.
CREATE OR REPLACE FUNCTION pg_temp.anything_upload_url_column_sql(
  column_name text,
  is_array boolean,
  OUT rewritten text,
  OUT matches text
)
LANGUAGE plpgsql
IMMUTABLE
AS $function$
BEGIN
  IF is_array THEN
    rewritten := format(
      'ARRAY(SELECT pg_temp.anything_rewrite_upload_urls_in_text(item.element) FROM unnest(%1$I) WITH ORDINALITY AS item(element, position) ORDER BY item.position)',
      column_name
    );
    matches := format(
      '%1$I::text ~ $1 AND %2$s IS DISTINCT FROM %1$I::text[]',
      column_name, rewritten
    );
  ELSE
    rewritten := format(
      'pg_temp.anything_rewrite_upload_urls_in_text(%1$I::text)',
      column_name
    );
    matches := format(
      '%1$I::text ~ $1 AND %2$s IS DISTINCT FROM %1$I::text',
      column_name, rewritten
    );
  END IF;
END
$function$;

CREATE OR REPLACE FUNCTION pg_temp.anything_preview_upload_url_rewrites()
RETURNS TABLE (table_name text, column_name text, rows_to_rewrite bigint)
LANGUAGE plpgsql
STABLE
AS $function$
DECLARE
  old_pattern text;
  col record;
  fragments record;
  affected bigint;
BEGIN
  SELECT old_url_pattern INTO old_pattern FROM anything_upload_rewrite_settings;
  FOR col IN SELECT * FROM pg_temp.anything_upload_url_columns() LOOP
    SELECT * INTO fragments
    FROM pg_temp.anything_upload_url_column_sql(col.column_name, col.is_array);
    EXECUTE format('SELECT count(*) FROM public.%I WHERE %s', col.table_name, fragments.matches)
      INTO affected USING old_pattern;
    IF affected > 0 THEN
      table_name := col.table_name;
      column_name := col.column_name;
      rows_to_rewrite := affected;
      RETURN NEXT;
    END IF;
  END LOOP;
END
$function$;

CREATE OR REPLACE PROCEDURE pg_temp.anything_apply_upload_url_rewrites()
LANGUAGE plpgsql
AS $procedure$
DECLARE
  old_pattern text;
  target record;
  col record;
  fragments record;
  affected bigint;
BEGIN
  SELECT old_url_pattern INTO old_pattern FROM anything_upload_rewrite_settings;
  FOR target IN
    SELECT DISTINCT columns.table_name
    FROM pg_temp.anything_upload_url_columns() AS columns
    ORDER BY 1
  LOOP
    FOR col IN
      SELECT * FROM pg_temp.anything_upload_url_columns() AS columns
      WHERE columns.table_name = target.table_name
    LOOP
      SELECT * INTO fragments
      FROM pg_temp.anything_upload_url_column_sql(col.column_name, col.is_array);
      -- Casting to the unconstrained type lets assignment fail loudly
      -- instead of truncating when a varchar(n) column is too short.
      EXECUTE format(
        'UPDATE public.%I SET %I = (%s)::%s WHERE %s',
        col.table_name, col.column_name, fragments.rewritten, col.column_type, fragments.matches
      ) USING old_pattern;
      GET DIAGNOSTICS affected = ROW_COUNT;
      IF affected > 0 THEN
        INSERT INTO anything_upload_rewrite_log (table_name, column_name, rewritten_rows)
        VALUES (col.table_name, col.column_name, affected);
        RAISE NOTICE 'Rewrote % row(s) in %.%', affected, col.table_name, col.column_name;
      END IF;
    END LOOP;
    COMMIT;
  END LOOP;
END
$procedure$;

\echo 'Tables that will be scanned (approximate row counts; empty means not yet analyzed):'
SELECT
  class.relname AS table_name,
  CASE WHEN class.reltuples < 0 THEN NULL ELSE class.reltuples::bigint END AS approximate_rows
FROM pg_class AS class
WHERE class.relnamespace = 'public'::regnamespace
  AND class.relname IN (SELECT columns.table_name FROM pg_temp.anything_upload_url_columns() AS columns)
ORDER BY 1;

\if :APPLY
\echo 'Rewriting URLs, committing after each table:'
CALL pg_temp.anything_apply_upload_url_rewrites();
SELECT * FROM anything_upload_rewrite_log ORDER BY table_name, column_name;
\echo 'Done. Stored URLs now point at NEW_BASE_URL.'
\else
\echo 'Rows that would be rewritten:'
SELECT * FROM pg_temp.anything_preview_upload_url_rewrites();
\echo 'Dry run: nothing was changed. Re-run with -v APPLY=true to apply.'
\endif
