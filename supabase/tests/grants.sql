-- TEST ONLY. Supabase grants table privileges to anon/authenticated by default, leaving RLS
-- as the gate. Reproduce that after migrations so the tests exercise RLS, not missing grants.
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant all on storage.objects, storage.buckets to anon, authenticated, service_role;
