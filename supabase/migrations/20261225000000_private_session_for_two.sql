-- Private Session for Two: one 75-minute session for two people, $150. It adds one lesson to the balance like any other pack.
insert into public.packs (id, lessons, price, name, blurb, best)
values ('duo', 1, 150, 'Private Session for Two', 'One 75-minute private session for two people training together.', false);

-- Two packs now have one lesson each, so list packs by lessons and then price (single lesson first).
-- private.pay_state is the same as in 20261224000000_card_payments.sql except for "order by k.lessons, k.price".
create or replace function private.pay_state(me public.clients)
 returns jsonb language sql stable set search_path to ''
as $function$
  select jsonb_build_object(
    'pay_zelle', s.pay_zelle, 'pay_cashapp', s.pay_cashapp, 'pay_card', s.pay_card,
    'packs', (select jsonb_agg(jsonb_build_object('id', k.id, 'n', k.lessons, 'price', k.price, 'name', k.name, 'blurb', k.blurb, 'best', k.best) order by k.lessons, k.price) from public.packs k),
    'payments', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'client', p.client_id, 'pack', p.pack_id, 'name', p.name, 'n', p.lessons,
        'price', p.price, 'via', p.via, 'shot', p.shot, 'status', p.status, 'sent', p.created_at, 'decided', p.decided_at) order by p.id desc), '[]')
      from public.payments p where (p.client_id = me.id or me.role = 'coach') and p.status <> 'checkout'))
  from public.settings s
$function$;
