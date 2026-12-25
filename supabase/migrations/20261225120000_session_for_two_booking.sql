-- Private Session for Two as its own kind of booking.
-- Buying the "duo" pack adds a session-for-two credit (clients.duo) instead of a regular lesson.
-- A session for two is booked like a lesson but takes 75 minutes on the calendar, so the time
-- right after it is not offered to anyone else. Regular lessons are unchanged.

alter table public.packs add column kind text not null default 'lesson' check (kind in ('lesson', 'duo'));
update public.packs set kind = 'duo' where id = 'duo';
alter table public.clients add column duo integer not null default 0 check (duo >= 0 and duo <= 99);
alter table public.bookings add column duo boolean not null default false;

-- One lesson at a time, where a session for two lasts 75 minutes.
alter table public.bookings drop constraint one_lesson_at_a_time;
alter table public.bookings add constraint one_lesson_at_a_time
  exclude using gist (tsrange(starts, starts + case when duo then interval '75 minutes' else interval '1 hour' end) with &&) where (cancelled_at is null);

-- Everything on the calendar, now with how long each entry lasts.
drop function private.occupied(timestamp without time zone);
create function private.occupied(p_from timestamp without time zone)
 returns table(kind text, id bigint, client_id uuid, loc text, starts timestamp without time zone, mins integer)
 language sql stable set search_path to ''
as $function$
  select 'booking', b.id, b.client_id, b.loc, b.starts, case when b.duo then 75 else 60 end from public.bookings b where b.cancelled_at is null and b.starts >= p_from
  union all
  select 'hold', h.id, h.client_id, h.loc, g.at, 60 from public.holds h
    cross join lateral (select private.grace(h.last, h.dow, h.hour) as at) g
  where g.at > private.now_local() and g.at >= p_from
    and not exists (select 1 from public.bookings b where b.cancelled_at is null
      and b.starts > g.at - case when b.duo then interval '75 minutes' else interval '1 hour' end and b.starts < g.at + interval '1 hour')
$function$;
revoke all on function private.occupied(timestamp without time zone) from public;

-- Same checks as before. A time is taken when it overlaps another entry, counting each one's real length.
drop function private.slot_problem(text, timestamp without time zone, boolean, bigint, bigint);
create function private.slot_problem(p_loc text, p_starts timestamp without time zone, p_coach boolean, p_skip_booking bigint default null, p_hold bigint default null, p_duo boolean default false)
 returns text language plpgsql stable set search_path to ''
as $function$
declare s public.settings; n timestamp := private.now_local(); h numeric := extract(hour from p_starts) + extract(minute from p_starts) / 60.0;
begin
  select * into s from public.settings;
  if p_loc is null or p_loc not in ('fortis','iron','online') or p_starts is null then return 'Pick a place and time.'; end if;
  if p_starts <= n then return 'That time has passed.'; end if;
  if p_hold is null and not exists (
    select 1 from unnest(case when p_loc = 'online' then array['fortis','iron','online'] else array[p_loc] end) k,
      jsonb_array_elements(coalesce(s.hours -> k -> extract(dow from p_starts)::integer::text, '[]')) t where t::numeric = h)
    or extract(second from p_starts) <> 0 then return 'That is not a lesson time.'; end if;
  if p_hold is null and p_starts > n + interval '60 days' then return 'That is too far ahead.'; end if;
  if exists (select 1 from private.occupied(p_starts::date) o
    where o.starts > p_starts - o.mins * interval '1 minute'
      and o.starts < p_starts + case when coalesce(p_duo, false) then interval '75 minutes' else interval '1 hour' end
      and not (o.kind = 'booking' and o.id = coalesce(p_skip_booking, -1))
      and not (o.kind = 'hold' and o.id = coalesce(p_hold, -1)))
  then return case when coalesce(p_duo, false) then 'A session for two needs 75 minutes and that time is too close to another lesson. Pick another.' else 'That time was just taken. Pick another.' end; end if;
  if exists (select 1 from public.closed_times c where c.loc = p_loc and c.starts = p_starts) then return 'That time is closed.'; end if;
  if s.lock_on and p_loc <> 'online' and h >= s.lock_from
    and not exists (select 1 from public.open_evenings e where e.loc = p_loc and e.day = p_starts::date)
    and exists (select 1 from private.occupied(p_starts::date) o
      where o.starts::date = p_starts::date and o.loc <> p_loc and o.loc <> 'online'
        and extract(hour from o.starts) + extract(minute from o.starts) / 60.0 >= s.lock_from
        and not (o.kind = 'booking' and o.id = coalesce(p_skip_booking, -1)))
  then return 'Evening times there are closed that day.'; end if;
  -- Clients cannot book or move a lesson onto today's date: same-day lessons go through Connor.
  if not p_coach and p_starts::date = n::date then return 'Same-day lessons are booked by message. Text Connor.'; end if;
  if not p_coach and p_starts < n + interval '12 hours' then return 'That time is less than 12 hours away. Text Connor.'; end if;
  return null;
end $function$;
revoke all on function private.slot_problem(text, timestamp without time zone, boolean, bigint, bigint, boolean) from public;

-- Booking: p_duo books a session for two from the client's session-for-two credits.
drop function public.book_lesson(text, timestamp without time zone, boolean, uuid);
create function public.book_lesson(p_loc text, p_starts timestamp without time zone, p_weekly boolean default false, p_client uuid default null, p_duo boolean default false)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare me public.clients := private.enter(); who public.clients; problem text; two boolean := coalesce(p_duo, false);
begin
  select * into who from public.clients where id = case when me.role = 'coach' then p_client else me.id end and role = 'client';
  if who.id is null then raise exception 'Pick a client.' using errcode = 'P0001'; end if;
  if two and p_weekly then raise exception 'Weekly times are for regular lessons.' using errcode = 'P0001'; end if;
  if two and who.duo < 1 then raise exception 'No sessions for two left. Add one first.' using errcode = 'P0001'; end if;
  if not two and who.balance < 1 then raise exception 'No lessons left. Add lessons first.' using errcode = 'P0001'; end if;
  problem := private.slot_problem(p_loc, p_starts, me.role = 'coach', null, null, two);
  if problem is not null then raise exception '%', problem using errcode = 'P0001'; end if;
  insert into public.bookings (client_id, loc, starts, duo) values (who.id, p_loc, p_starts, two);
  if two then update public.clients set duo = duo - 1 where id = who.id;
  else update public.clients set balance = balance - 1 where id = who.id; end if;
  if p_weekly then perform private.set_weekly(who.id, p_loc, extract(dow from p_starts)::integer, extract(hour from p_starts) + extract(minute from p_starts) / 60.0, p_starts); end if;
  return private.finish(me);
end $function$;
revoke all on function public.book_lesson(text, timestamp without time zone, boolean, uuid, boolean) from public, anon;
grant execute on function public.book_lesson(text, timestamp without time zone, boolean, uuid, boolean) to authenticated, service_role;

-- Canceling gives back the kind of credit the booking used.
create or replace function public.cancel_lesson(p_booking bigint)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare me public.clients := private.enter(); b public.bookings; back boolean;
begin
  select * into b from public.bookings where id = p_booking and cancelled_at is null and (client_id = me.id or me.role = 'coach');
  if b.id is null then raise exception 'That lesson is no longer booked.' using errcode = 'P0001'; end if;
  if me.role <> 'coach' and b.starts <= private.now_local() then raise exception 'That lesson has already started.' using errcode = 'P0001'; end if;
  back := me.role = 'coach' or b.starts >= private.now_local() + interval '12 hours';
  update public.bookings set cancelled_at = now(), lesson_returned = back where id = b.id;
  if back and b.duo then update public.clients set duo = least(99, duo + 1) where id = b.client_id;
  elsif back then update public.clients set balance = least(99, balance + 1) where id = b.client_id; end if;
  return private.finish(me);
end $function$;

-- Moving keeps the booking's length.
create or replace function public.move_lesson(p_booking bigint, p_loc text, p_starts timestamp without time zone)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare me public.clients := private.enter(); b public.bookings; problem text;
begin
  select * into b from public.bookings where id = p_booking and cancelled_at is null and (client_id = me.id or me.role = 'coach');
  if b.id is null then raise exception 'That lesson is no longer booked.' using errcode = 'P0001'; end if;
  if me.role <> 'coach' and b.starts < private.now_local() + interval '12 hours' then
    raise exception 'Lessons can be moved up to 12 hours before. Text Connor.' using errcode = 'P0001'; end if;
  problem := private.slot_problem(p_loc, p_starts, me.role = 'coach', b.id, null, b.duo);
  if problem is not null then raise exception '%', problem using errcode = 'P0001'; end if;
  update public.bookings set loc = p_loc, starts = p_starts where id = b.id;
  return private.finish(me);
end $function$;

-- The portal's state: each client's session-for-two credits, and each calendar entry's length.
create or replace function private.state(me public.clients)
 returns jsonb language sql stable set search_path to ''
as $function$
  select jsonb_build_object(
    'me', me.id, 'now', private.now_local(),
    'clients', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'phone', c.phone, 'balance', c.balance, 'duo', c.duo, 'role', c.role, 'login', c.user_id is not null, 'prices', c.prices)
        || case when me.role = 'coach' and c.user_id is null then jsonb_build_object('code', c.claim_code, 'locked', c.claim_fails >= 5) else '{}' end order by c.name), '[]')
      from public.clients c where c.id = me.id or me.role = 'coach'),
    'hours', s.hours, 'lock_on', s.lock_on, 'lock_from', s.lock_from,
    'calendar', (select coalesce(jsonb_agg(jsonb_build_object('kind', o.kind, 'loc', o.loc, 'starts', o.starts, 'mins', o.mins)
        || case when o.client_id = me.id or me.role = 'coach' then jsonb_build_object('id', o.id, 'client', o.client_id) else '{}' end order by o.starts), '[]')
      from private.occupied(private.now_local()::date) o),
    'holds', (select coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'client', h.client_id, 'loc', h.loc, 'dow', h.dow, 'h', h.hour,
        'grace', case when g.at > private.now_local() then g.at end) order by h.id), '[]')
      from public.holds h cross join lateral (select private.grace(h.last, h.dow, h.hour) as at) g where h.client_id = me.id or me.role = 'coach'),
    'closed', (select coalesce(jsonb_agg(jsonb_build_object('loc', c.loc, 'starts', c.starts)), '[]') from public.closed_times c where c.starts >= private.now_local()::date),
    'evenings', (select coalesce(jsonb_agg(jsonb_build_object('loc', e.loc, 'day', e.day)), '[]') from public.open_evenings e where e.day >= private.now_local()::date),
    'notes', (select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'client', n.client_id, 'title', n.title, 'body', n.body, 'at', n.created_at) order by n.id desc), '[]')
      from (select * from public.notes n where me.role = 'coach' or n.client_id = me.id or n.client_id is null order by id desc limit 30) n))
  from public.settings s
$function$;

-- Packs carry their kind so the portal knows which credit a pack adds.
create or replace function private.pay_state(me public.clients)
 returns jsonb language sql stable set search_path to ''
as $function$
  select jsonb_build_object(
    'pay_zelle', s.pay_zelle, 'pay_cashapp', s.pay_cashapp, 'pay_card', s.pay_card,
    'packs', (select jsonb_agg(jsonb_build_object('id', k.id, 'n', k.lessons, 'price', k.price, 'name', k.name, 'blurb', k.blurb, 'best', k.best, 'kind', k.kind) order by k.lessons, k.price) from public.packs k),
    'payments', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'client', p.client_id, 'pack', p.pack_id, 'name', p.name, 'n', p.lessons,
        'price', p.price, 'via', p.via, 'shot', p.shot, 'status', p.status, 'sent', p.created_at, 'decided', p.decided_at) order by p.id desc), '[]')
      from public.payments p where (p.client_id = me.id or me.role = 'coach') and p.status <> 'checkout'))
  from public.settings s
$function$;

-- Confirming a Zelle or Cash App payment adds the kind of credit the pack is for.
create or replace function public.decide_payment(p_payment bigint, p_received boolean)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare me public.clients := private.enter(true); p public.payments; two boolean;
begin
  if p_received is null then raise exception 'Try again.' using errcode = 'P0001'; end if;
  select * into p from public.payments where id = p_payment and status = 'pending';
  if p.id is null then raise exception 'That payment was already handled.' using errcode = 'P0001'; end if;
  two := coalesce((select kind = 'duo' from public.packs where id = p.pack_id), false);
  if p_received and two then
    update public.clients set duo = duo + p.lessons where id = p.client_id and duo + p.lessons <= 99;
    if not found then raise exception 'That would put them over 99 sessions for two.' using errcode = 'P0001'; end if;
  elsif p_received then
    update public.clients set balance = balance + p.lessons where id = p.client_id and balance + p.lessons <= 99;
    if not found then raise exception 'That would put them over 99 lessons.' using errcode = 'P0001'; end if;
  end if;
  update public.payments set status = case when p_received then 'confirmed' else 'declined' end, decided_at = now() where id = p.id;
  return private.finish(me);
end $function$;

-- Card payments do the same.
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
  if (case when k.kind = 'duo' then me.duo else me.balance end) + k.lessons > 99 then raise exception 'That would put you over 99. Text Connor.' using errcode = 'P0001'; end if;
  delete from public.payments where client_id = me.id and status = 'checkout' and created_at < now() - interval '7 days';
  if (select count(*) from public.payments where client_id = me.id and status = 'checkout' and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many tries. Wait a bit, or text Connor.' using errcode = 'P0001'; end if;
  insert into public.payments (client_id, pack_id, name, lessons, price, via, status)
    values (me.id, k.id, k.name, k.lessons, price, 'Card', 'checkout') returning id into pid;
  return jsonb_build_object('id', pid, 'name', k.name, 'lessons', k.lessons, 'price', price);
end $function$;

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
  if coalesce((select kind = 'duo' from public.packs where id = p.pack_id), false) then
    update public.clients set duo = least(99, duo + p.lessons) where id = p.client_id;
  else
    update public.clients set balance = least(99, balance + p.lessons) where id = p.client_id;
  end if;
  update public.payments set status = 'confirmed', decided_at = now() where id = p.id;
  return jsonb_build_object('result', 'paid', 'lessons', p.lessons, 'name', p.name);
end $function$;

-- Coach adds or removes a client's session-for-two credits by hand.
create function public.adjust_duo(p_client uuid, p_change integer)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare me public.clients := private.enter(true);
begin update public.clients set duo = greatest(0, least(99, duo + p_change)) where id = p_client and role = 'client'; return private.finish(me); end $function$;
revoke all on function public.adjust_duo(uuid, integer) from public, anon;
grant execute on function public.adjust_duo(uuid, integer) to authenticated, service_role;
