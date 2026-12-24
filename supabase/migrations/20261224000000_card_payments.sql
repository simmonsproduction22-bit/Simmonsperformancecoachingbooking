-- Card payments in the client portal, through Stripe Checkout.
-- A card purchase is a payments row with via = 'Card' and no screenshot. It starts as 'checkout'
-- (the client was sent to Stripe and has not paid yet) and becomes 'confirmed' the moment Stripe
-- says it is paid, which adds the lessons. Nothing for the coach to approve.

alter table public.payments alter column shot drop not null;
alter table public.payments add column stripe_session text unique;
alter table public.payments drop constraint payments_via_check;
alter table public.payments add constraint payments_via_check check (via in ('Zelle', 'Cash App', 'Card'));
alter table public.payments drop constraint payments_status_check;
alter table public.payments add constraint payments_status_check check (status in ('checkout', 'pending', 'confirmed', 'declined'));
alter table public.payments add constraint payments_proof_check check ((via = 'Card') = (shot is null));
alter table public.payments add constraint payments_checkout_check check (status <> 'checkout' or via = 'Card');

-- The coach's switch: clients see "Pay by card" only while this is on.
alter table public.settings add column pay_card boolean not null default false;

-- Same as before, plus the card switch. Card checkouts that were never paid stay out of the list.
create or replace function private.pay_state(me public.clients)
 returns jsonb language sql stable set search_path to ''
as $function$
  select jsonb_build_object(
    'pay_zelle', s.pay_zelle, 'pay_cashapp', s.pay_cashapp, 'pay_card', s.pay_card,
    'packs', (select jsonb_agg(jsonb_build_object('id', k.id, 'n', k.lessons, 'price', k.price, 'name', k.name, 'blurb', k.blurb, 'best', k.best) order by k.lessons) from public.packs k),
    'payments', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'client', p.client_id, 'pack', p.pack_id, 'name', p.name, 'n', p.lessons,
        'price', p.price, 'via', p.via, 'shot', p.shot, 'status', p.status, 'sent', p.created_at, 'decided', p.decided_at) order by p.id desc), '[]')
      from public.payments p where (p.client_id = me.id or me.role = 'coach') and p.status <> 'checkout'))
  from public.settings s
$function$;

-- Coach turns card payments on or off.
create or replace function public.set_card_pay(p_on boolean)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare me public.clients := private.enter(true);
begin
  if p_on is null then raise exception 'Try again.' using errcode = 'P0001'; end if;
  update public.settings set pay_card = p_on where id;
  return private.finish(me);
end $function$;

-- The four functions below are called only by the card-checkout and card-webhook edge functions (service role).

-- Step 1: the client tapped "Pay by card". Checks the pack and price and records the unpaid checkout.
create or replace function public.card_checkout_start(p_user uuid, p_pack text, p_price integer)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare me public.clients; k public.packs; price integer; pid bigint;
begin
  perform pg_advisory_xact_lock(7301);
  select * into me from public.clients where user_id = p_user;
  if me.id is null or me.role <> 'client' then raise exception 'Not allowed' using errcode = '42501'; end if;
  if not (select pay_card from public.settings where id) then raise exception 'Card payments are off right now. Pay with Zelle or Cash App.' using errcode = 'P0001'; end if;
  select * into k from public.packs where id = p_pack;
  if k.id is not null then price := private.price_for(me, k); end if;
  if k.id is null or price is distinct from p_price then raise exception 'That pack just changed. Check the price and try again.' using errcode = 'P0001'; end if;
  if me.balance + k.lessons > 99 then raise exception 'That would put you over 99 lessons. Text Connor.' using errcode = 'P0001'; end if;
  delete from public.payments where client_id = me.id and status = 'checkout' and created_at < now() - interval '7 days';
  if (select count(*) from public.payments where client_id = me.id and status = 'checkout' and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many tries. Wait a bit, or text Connor.' using errcode = 'P0001'; end if;
  insert into public.payments (client_id, pack_id, name, lessons, price, via, status)
    values (me.id, k.id, k.name, k.lessons, price, 'Card', 'checkout') returning id into pid;
  return jsonb_build_object('id', pid, 'name', k.name, 'lessons', k.lessons, 'price', price);
end $function$;

-- Step 2: remember which Stripe checkout belongs to the purchase.
create or replace function public.card_checkout_attach(p_payment bigint, p_session text)
 returns boolean language plpgsql security definer set search_path to ''
as $function$
begin
  update public.payments set stripe_session = p_session where id = p_payment and status = 'checkout' and stripe_session is null;
  return found;
end $function$;

-- Step 3: Stripe says the checkout is paid. Adds the lessons exactly once, however many times it is called.
create or replace function public.card_checkout_paid(p_session text, p_amount_cents integer)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare p public.payments;
begin
  perform pg_advisory_xact_lock(7301);
  select * into p from public.payments where stripe_session = p_session;
  if p.id is null then return jsonb_build_object('result', 'unknown'); end if;
  if p.status = 'confirmed' then return jsonb_build_object('result', 'already', 'lessons', p.lessons, 'name', p.name); end if;
  if p.status <> 'checkout' then return jsonb_build_object('result', 'unknown'); end if;
  if p_amount_cents is distinct from p.price * 100 then raise exception 'Paid amount does not match the pack price.' using errcode = 'P0001'; end if;
  update public.clients set balance = least(99, balance + p.lessons) where id = p.client_id;
  update public.payments set status = 'confirmed', decided_at = now() where id = p.id;
  return jsonb_build_object('result', 'paid', 'lessons', p.lessons, 'name', p.name);
end $function$;

-- The checkout expired or was abandoned: forget it. A paid purchase is never touched.
create or replace function public.card_checkout_void(p_session text)
 returns boolean language plpgsql security definer set search_path to ''
as $function$
begin
  delete from public.payments where stripe_session = p_session and status = 'checkout';
  return found;
end $function$;

revoke all on function public.set_card_pay(boolean) from public, anon;
grant execute on function public.set_card_pay(boolean) to authenticated, service_role;
revoke all on function public.card_checkout_start(uuid, text, integer) from public, anon, authenticated;
revoke all on function public.card_checkout_attach(bigint, text) from public, anon, authenticated;
revoke all on function public.card_checkout_paid(text, integer) from public, anon, authenticated;
revoke all on function public.card_checkout_void(text) from public, anon, authenticated;
grant execute on function public.card_checkout_start(uuid, text, integer) to service_role;
grant execute on function public.card_checkout_attach(bigint, text) to service_role;
grant execute on function public.card_checkout_paid(text, integer) to service_role;
grant execute on function public.card_checkout_void(text) to service_role;
