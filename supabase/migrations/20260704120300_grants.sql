-- Role grants for the API roles. Supabase gates access with RLS, not table
-- grants — so anon/authenticated get broad table privileges and the row-level
-- policies (defined per table) decide what each role may actually read/write.
-- service_role bypasses RLS and needs full access (seed scripts, admin server
-- actions, Edge Functions).
--
-- These are normally applied by Supabase's default privileges, but making them
-- explicit keeps the schema self-contained and portable (local ⇄ cloud).

grant usage on schema public to anon, authenticated, service_role;

grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant all on all routines in schema public to anon, authenticated, service_role;

-- Apply the same defaults to any tables/sequences/routines created later.
alter default privileges in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public
  grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public
  grant all on routines to anon, authenticated, service_role;
