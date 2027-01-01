-- Allow soft-delete updates (founder or author) without RLS blocking service/API path

drop policy if exists "Cult messages soft delete own" on public.cult_messages;

create policy "Cult messages soft delete own"
  on public.cult_messages for update
  to authenticated
  using (
    public.is_cleared_member()
    and deleted_at is null
    and (author_id = auth.uid() or public.is_founder())
  )
  with check (
    public.is_cleared_member()
    and deleted_at is not null
    and deleted_by = auth.uid()
  );