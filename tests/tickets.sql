-- Ejecutar solo en una base de prueba después de las migraciones de la agenda.
begin;
insert into auth.users(id,email_confirmed_at) values
 ('20000000-0000-4000-8000-000000000001',now()),('20000000-0000-4000-8000-000000000002',now());
insert into agenda_private.ticket_team(user_id) values('20000000-0000-4000-8000-000000000002');
insert into agenda_private.writer(singleton,digest) values(true,sha256(convert_to('prueba','UTF8')))
 on conflict(singleton) do update set digest=excluded.digest;
insert into public.events(slug,name,start_at,end_at,sale_status,tickets)
  values('test-ticket','Fiesta','2099-07-04 20:00','2099-07-04 23:00','sold_out',
   '[{"name":"General_2099-07-04T20:00:00","price":30},{"name":"VIP_2099-07-04T21:30:00","price":60}]');
insert into public.events(slug,name,start_at,end_at,sale_status,tickets)
  values('test-general','Función única','2099-07-04 21:30','2099-07-04 23:00','available','[{"name":"General","price":25}]'),
        ('test-gratis','Función gratis','2099-07-04 21:30','2099-07-04 23:00','available','[{"name":"General","price":0}]'),
        ('test-pasado','Función pasada','2000-07-04 21:30','2000-07-04 23:00','available',null);
insert into agenda_private.inbox(kind,target,details,expires_at,status)
 values('campaign','test-ticket','{"product":"commission","rate":7}',now()+interval '1 day','approved');
set local role anon;
do $$
declare
  offer jsonb := '{"action":"offer","name":"Privado","phone":"593990000000","consent":true,"sector":"General","quantity":2,"price":1250,"slug":"test-ticket","starts_at":"2099-07-04T21:30:00"}';
  ask jsonb := '{"action":"inquire","name":"Compradora","phone":"593980000000","consent":true,"quantity":2}';
  key uuid;
  inquiry uuid;
  other_id uuid;
  item jsonb;
begin
  begin
    perform public.submit_ticket(offer);
    raise exception 'aceptó una solicitud directa sin el token del servidor';
  exception when insufficient_privilege then null; end;
  begin
    perform public.ticket_inbox();
    raise exception 'bandeja accesible sin sesión';
  exception when insufficient_privilege then null; end;
  perform set_config('request.headers','{"x-agenda-token":"prueba"}',true);
  begin
    perform public.submit_ticket(offer || '{"starts_at":"2099-07-04T20:30:00"}');
    raise exception 'aceptó una función inexistente';
  exception when sqlstate 'PT422' then null; end;
  begin
    perform public.submit_ticket(offer || '{"slug":"test-gratis"}');
    raise exception 'aceptó tickets para una función gratuita';
  exception when sqlstate 'PT422' then null; end;
  begin
    perform public.submit_ticket(offer || '{"slug":"test-pasado","starts_at":"2000-07-04T21:30:00"}');
    raise exception 'aceptó tickets para una función vencida';
  exception when sqlstate 'PT422' then null; end;
  key := public.submit_ticket(offer);
  other_id := public.submit_ticket(offer || '{"sector":"Palco"}');
  ask := ask || jsonb_build_object('id',key);
  assert not (public.ticket_offers() @> jsonb_build_array(jsonb_build_object('id',key)));
  begin
    perform public.submit_ticket(ask);
    raise exception 'aceptó una consulta antes de la aprobación';
  exception when sqlstate 'PT422' then null; end;
  begin
    perform public.submit_ticket(offer);
    raise exception 'aceptó envío repetido';
  exception when sqlstate 'PT409' then null; end;

  set local role authenticated;
  perform set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000001',true);
  begin
    perform public.ticket_inbox();
    raise exception 'un organizador sin permiso abrió la bandeja';
  exception when insufficient_privilege then null; end;
  begin
    perform public.review_ticket(jsonb_build_object('id',key,'action','approve'));
    raise exception 'un organizador sin permiso publicó el anuncio';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000002',true);
  assert public.ticket_inbox() @> jsonb_build_array(jsonb_build_object('id',key,'status','pending','phone','593990000000'));
  perform public.review_ticket(jsonb_build_object('id',other_id,'action','reject'));
  perform public.review_ticket(jsonb_build_object('id',key,'action','approve'));

  set local role anon;
  perform set_config('request.headers','{}',true);
  select value into item from jsonb_array_elements(public.ticket_offers()) where value->>'id'=key::text;
  assert item is not null and item - array['id','slug','starts_at','sector','quantity','cents']='{}'::jsonb;
  assert item->>'starts_at'=offer->>'starts_at' and item->>'cents'='1250';
  assert not (public.ticket_offers() @> jsonb_build_array(jsonb_build_object('id',other_id)));
  perform set_config('request.headers','{"x-agenda-token":"prueba"}',true);
  inquiry := public.submit_ticket(ask);
  update public.events set sale_status='postponed' where slug='test-ticket';
  assert not (public.ticket_offers() @> jsonb_build_array(jsonb_build_object('id',key)));
  update public.events set sale_status='sold_out' where slug='test-ticket';

  set local role authenticated;
  assert public.ticket_inbox() @> jsonb_build_array(jsonb_build_object('id',key,'inquiries',jsonb_build_array(jsonb_build_object('id',inquiry,'phone','593980000000'))));
  perform public.review_ticket(jsonb_build_object('id',inquiry,'action','handled'));
  perform public.review_ticket(jsonb_build_object('id',key,'action','sell','remaining',1,'expected',2));
  begin
    perform public.review_ticket(jsonb_build_object('id',key,'action','sell','remaining',0,'expected',2));
    raise exception 'aceptó venta con cantidad desactualizada';
  exception when sqlstate 'PT409' then null; end;
  set local role anon;
  assert public.ticket_offers() @> jsonb_build_array(jsonb_build_object('id',key,'quantity',1));
  begin
    perform public.submit_ticket(ask);
    raise exception 'aceptó más tickets que los disponibles';
  exception when sqlstate 'PT422' then null; end;
  set local role authenticated;
  perform public.review_ticket(jsonb_build_object('id',key,'action','sell','remaining',0,'expected',1));
  set local role anon;
  assert not (public.ticket_offers() @> jsonb_build_array(jsonb_build_object('id',key)));
  other_id := public.submit_ticket(offer || '{"slug":"test-general"}');
  set local role authenticated;
  perform public.review_ticket(jsonb_build_object('id',other_id,'action','approve'));
  set local role anon;
  assert public.ticket_offers() @> jsonb_build_array(jsonb_build_object('id',other_id));
  set local role authenticated;
  perform public.review_ticket(jsonb_build_object('id',other_id,'action','close'));
  set local role anon;
  assert not (public.ticket_offers() @> jsonb_build_array(jsonb_build_object('id',other_id)));
end $$;
reset role;
do $$ begin
 assert (select sum(units)=2 and sum(subtotal)=2500 and min(rate)=7 from agenda_private.commissions
 where offer in(select id from agenda_private.ticket_requests where slug='test-ticket'));
end $$;
rollback;
