-- Atomic founder payment approval (verified payment + invoice + renewal extension + invitation row)

create extension if not exists pgcrypto with schema extensions;

create or replace function public.approve_payment_submission_tx(
  p_submission_id uuid,
  p_founder_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sub record;
  v_inv record;
  v_pay_id uuid;
  v_plan_days int;
  v_sub_row record;
  v_base timestamptz;
  v_new_expiry timestamptz;
  v_raw_token text;
  v_token_hash text;
  v_invite_expires timestamptz;
begin
  select id, invoice_id, amount, status
  into v_sub
  from public.payment_submissions
  where id = p_submission_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Submission not found');
  end if;

  if v_sub.status = 'approved' then
    return jsonb_build_object('ok', true, 'already_approved', true);
  end if;

  if v_sub.status = 'rejected' then
    return jsonb_build_object('ok', false, 'error', 'Submission already rejected');
  end if;

  if exists (select 1 from public.payments where payment_submission_id = p_submission_id) then
    return jsonb_build_object('ok', true, 'already_approved', true);
  end if;

  select id, application_id, member_id, invoice_type, currency, payment_method, plan_id
  into v_inv
  from public.invoices
  where id = v_sub.invoice_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Invoice not found');
  end if;

  insert into public.payments (
    invoice_id, payment_submission_id, amount, currency, payment_method, verified_by
  )
  values (
    v_inv.id, p_submission_id, v_sub.amount, v_inv.currency, v_inv.payment_method, p_founder_id
  )
  returning id into v_pay_id;

  update public.payment_submissions set status = 'approved' where id = p_submission_id;
  update public.invoices set status = 'paid' where id = v_inv.id;

  v_raw_token := null;

  if v_inv.application_id is not null and v_inv.invoice_type = 'initiation' then
    v_raw_token := replace(replace(replace(
      encode(extensions.gen_random_bytes(32), 'base64'), '+', '-'), '/', '_'), '=', '');

    v_token_hash := encode(extensions.digest(v_raw_token, 'sha256'), 'hex');
    v_invite_expires := now() + interval '7 days';

    insert into public.account_invitations (application_id, email, token_hash, expires_at)
    select v_inv.application_id, a.email, v_token_hash, v_invite_expires
    from public.membership_applications a
    where a.id = v_inv.application_id;

    update public.membership_applications
    set status = 'invitation_sent', reviewed_at = now()
    where id = v_inv.application_id;
  end if;

  if v_inv.member_id is not null and v_inv.invoice_type = 'renewal' then
    select coalesce(duration_days, 30) into v_plan_days
    from public.membership_plans
    where id = v_inv.plan_id;

    select id, expires_at into v_sub_row
    from public.subscriptions
    where member_id = v_inv.member_id
    order by expires_at desc
    limit 1
    for update;

    if found and v_sub_row.expires_at > now() then
      v_base := v_sub_row.expires_at;
    else
      v_base := now();
    end if;

    v_new_expiry := v_base + (v_plan_days || ' days')::interval;

    if found then
      update public.subscriptions
      set status = 'active',
          expires_at = v_new_expiry,
          last_payment_id = v_pay_id,
          updated_at = now()
      where id = v_sub_row.id;
    else
      insert into public.subscriptions (
        member_id, plan_id, status, starts_at, expires_at, last_payment_id
      )
      values (
        v_inv.member_id, v_inv.plan_id, 'active', now(), v_new_expiry, v_pay_id
      );
    end if;
  end if;

  return jsonb_build_object(
    'ok', true,
    'payment_id', v_pay_id,
    'invoice_id', v_inv.id,
    'invitation_token', v_raw_token
  );
exception
  when others then
    return jsonb_build_object('ok', false, 'error', SQLERRM);
end;
$$;

revoke all on function public.approve_payment_submission_tx(uuid, uuid) from public;
grant execute on function public.approve_payment_submission_tx(uuid, uuid) to service_role;