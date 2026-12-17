-- New Supabase projects no longer grant table access to the API roles by default.
-- Row level security still decides which rows each user can see or change.
grant usage on schema public to anon, authenticated, service_role;

grant select on public.content_items, public.app_config to anon, authenticated;
grant insert, update, delete on public.content_items, public.app_config to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on
  public.prayer_log, public.lesson_progress, public.activity, public.sedekah,
  public.kurban_plan, public.kurban_deposit, public.push_subscriptions, public.reminder_prefs
  to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.current_role() to anon, authenticated;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
