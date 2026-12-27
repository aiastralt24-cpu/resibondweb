-- Read-only acceptance check. Run as the migration owner after applying migrations.
do $$
declare
  relation regclass;
  client_role text;
  table_name text;
begin
  foreach table_name in array array['enquiries','tds_downloads','admin_profiles',
                                    'admin_sessions','lead_activities','request_rate_limits']
  loop
    relation := ('public.' || table_name)::regclass;
    if not (select relrowsecurity from pg_class where oid = relation) then
      raise exception 'RLS disabled for %', relation;
    end if;
    if exists (select from pg_policy where polrelid = relation) then
      raise exception 'Review unexpected policy on %', relation;
    end if;
    foreach client_role in array array['anon','authenticated'] loop
      if has_table_privilege(client_role, relation, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
         or has_any_column_privilege(client_role, relation, 'SELECT,INSERT,UPDATE,REFERENCES') then
        raise exception 'Unexpected % access to %', client_role, relation;
      end if;
    end loop;
    if not has_table_privilege('service_role', relation, 'SELECT')
       or not has_table_privilege('service_role', relation, 'INSERT')
       or (table_name not in ('lead_activities','request_rate_limits')
           and not has_table_privilege('service_role', relation, 'UPDATE')) then
      raise exception 'Missing portal service grants on %', relation;
    end if;
  end loop;
  foreach client_role in array array['anon','authenticated','service_role'] loop
    if has_function_privilege(client_role, 'public.check_rate_limit(text,integer,integer)', 'EXECUTE')
       <> (client_role = 'service_role') then
      raise exception 'Check rate limiter grants for %', client_role;
    end if;
  end loop;
end;
$$;
