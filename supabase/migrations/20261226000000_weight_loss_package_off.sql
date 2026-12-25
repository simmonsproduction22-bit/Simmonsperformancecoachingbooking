-- The 8-Week Weight Loss Transformation as a portal pack: 24 private sessions for $3,000.
-- Packs can now be switched on and off. This one is added OFF: clients do not see it and
-- cannot pay for it (card, Zelle or Cash App) until the coach turns it on.
-- Apply after 20261225120000_session_for_two_booking.sql.

alter table public.packs add column active boolean not null default true;
insert into public.packs (id, lessons, price, name, blurb, best, kind, active)
  values ('wl8', 24, 3000, '8-Week Weight Loss Transformation', '24 private sessions over 8 weeks, a personal roadmap and weekly weigh-ins.', false, 'lesson', false);

-- Clients only receive packs that are on. The coach receives all of them, marked on or off.
create or replace function private.pay_state(me public.clients)
 returns jsonb language sql stable set search_path to ''
as $function$
  select jsonb_build_object(
    'pay_zelle', s.pay_zelle, 'pay_cashapp', s.pay_cashapp, 'pay_card', s.pay_card,
    'packs', (select coalesce(jsonb_agg(jsonb_build_object('id', k.id, 'n', k.lessons, 'price', k.price, 'name', k.name, 'blurb', k.blurb, 'best', k.best, 'kind', k.kind, 'active', k.active) order by k.lessons, k.price), '[]')
      from public.packs k where k.active or me.role = 'coach'),
    'payments', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'client', p.client_id, 'pack', p.pack_id, 'name', p.name, 'n', p.lessons,
        'price', p.price, 'via', p.via, 'shot', p.shot, 'status', p.status, 'sent', p.created_at, 'decided', p.decided_at) order by p.id desc), '[]')
      from public.payments p where (p.client_id = me.id or me.role = 'coach') and p.status <> 'checkout'))
  from public.settings s
$function$;

-- Zelle and Cash App: a pack that is off cannot be paid for.
create or replace function public.send_payment(p_pack text, p_price integer, p_via text, p_shot text)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare me public.clients := private.enter(); k public.packs; price integer;
begin
  if me.role <> 'client' then raise exception 'Not allowed' using errcode = '42501'; end if;
  select * into k from public.packs where id = p_pack and active;
  if k.id is not null then price := private.price_for(me, k); end if;
  if k.id is null or price is distinct from p_price then raise exception 'That pack just changed. Check the price and try again.' using errcode = 'P0001'; end if;
  if p_via is null or p_via not in ('Zelle','Cash App') then raise exception 'Pick how you paid.' using errcode = 'P0001'; end if;
  if split_part(coalesce(p_shot, ''), '/', 1) <> me.id::text
    or not exists (select 1 from storage.objects o where o.bucket_id = 'payment-shots' and o.name = p_shot)
    or exists (select 1 from public.payments p where p.shot = p_shot) then
    raise exception 'Attach your payment screenshot again.' using errcode = 'P0001'; end if;
  if (select count(*) from public.payments where client_id = me.id and status = 'pending') >= 3 then
    raise exception 'You already have 3 payments waiting. Text Connor.' using errcode = 'P0001'; end if;
  insert into public.payments (client_id, pack_id, name, lessons, price, via, shot) values (me.id, k.id, k.name, k.lessons, price, p_via, p_shot);
  return private.finish(me);
end $function$;

-- Card: the same.
create or replace function public.card_checkout_start(p_user uuid, p_pack text, p_price integer)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare me public.clients; k public.packs; price integer; pid bigint;
begin
  perform pg_advisory_xact_lock(7301);
  select * into me from public.clients where user_id = p_user;
  if me.id is null or me.role <> 'client' then raise exception 'Not allowed' using errcode = '42501'; end if;
  if not (select pay_card from public.settings where id) then raise exception 'Card payments are off right now. Pay with Zelle or Cash App.' using errcode = 'P0001'; end if;
  select * into k from public.packs where id = p_pack and active;
  if k.id is not null then price := private.price_for(me, k); end if;
  if k.id is null or price is distinct from p_price then raise exception 'That pack just changed. Check the price and try again.' using errcode = 'P0001'; end if;
  if (case when k.kind = 'duo' then me.duo else me.balance end) + k.lessons > 99 then raise exception 'That would put you over 99. Text Connor.' using errcode = 'P0001'; end if;
  delete from public.payments where client_id = me.id and status = 'checkout' and created_at < now() - interval '7 days';
  if (select count(*) from public.payments where client_id = me.id and status = 'checkout' and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many tries. Wait a bit, or text Connor.' using errcode = 'P0001'; end if;
  insert into public.payments (client_id, pack_id, name, lessons, price, via, status)
    values (me.id, k.id, k.name, k.lessons, price, 'Card', 'checkout') returning id into pid;
  return jsonb_build_object('id', pid, 'name', k.name, 'lessons', k.lessons, 'price', price);
end $function$;

-- Coach turns a pack on or off.
create function public.set_pack_active(p_pack text, p_on boolean)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare me public.clients := private.enter(true);
begin
  if p_on is null then raise exception 'Try again.' using errcode = 'P0001'; end if;
  update public.packs set active = p_on where id = p_pack;
  if not found then raise exception 'Pick a pack.' using errcode = 'P0001'; end if;
  return private.finish(me);
end $function$;
revoke all on function public.set_pack_active(text, boolean) from public, anon;
grant execute on function public.set_pack_active(text, boolean) to authenticated, service_role;
