-- House welcome notice (only if no broadcasts yet)

insert into public.desk_broadcasts (title, body, created_by)
select
  'Welcome to the Private Desk',
  'Meeting alerts and house broadcasts appear in the bell. Night Wire refreshes every few seconds when you open a token. Cult chat is saved across refresh — only you or the founder can remove messages.',
  null
where not exists (select 1 from public.desk_broadcasts limit 1);