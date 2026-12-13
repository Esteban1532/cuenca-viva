-- Cuenca Viva: datos de demostración
-- Llena la app con casos, historial y mediciones ILUSTRATIVOS para presentar y probar.
-- Todo queda marcado con demo = true y se borra con supabase/limpiar-demo.sql.
-- Cómo usarlo: Supabase > SQL Editor > pega todo > Run. Se puede correr más de una vez:
-- primero borra los datos de demostración anteriores.
--
-- Los puntos de La Nutria se ubican alrededor del primer caso real que hayas reportado
-- (o del centro del cuerpo de agua si no hay ninguno).

alter table public.cuerpos_agua add column if not exists demo boolean not null default false;
alter table public.casos add column if not exists demo boolean not null default false;
alter table public.mediciones add column if not exists demo boolean not null default false;

-- Limpia la demostración anterior
delete from public.casos where demo;
delete from public.mediciones where demo;
delete from public.cuerpos_agua where demo;

create temporary table _demo (
  n int, tipo text, tramo int, descr text, dist int, rec int, final text, dias int, lluvia boolean
) on commit drop;

insert into _demo values
 (1,'aguas_negras',1,'Tubo de 4 pulgadas que descarga agua gris con olor fuerte, aun sin lluvia, bajo el sendero.',3,3,'verificado',230,false),
 (2,'escombros',1,'Unos 2 m³ de ladrillo y concreto en la ronda, junto a la plazoleta El Nacimiento.',2,2,'verificado',214,false),
 (3,'residuos',1,'Bolsas de basura sacadas fuera de horario en la esquina del sendero.',1,3,'verificado',205,false),
 (4,'aguas_negras',2,'Dos tubos juntos debajo de una vivienda ampliada; descarga constante.',3,3,'verificado',198,false),
 (5,'escombros',2,'Escombro y tejas de fibrocemento al borde del cauce.',3,2,'verificado',190,false),
 (6,'sedimentos',2,'Agua café después de una excavación en la ladera; talud sin cobertura.',2,1,'verificado',176,true),
 (7,'aguas_negras',2,'Descarga gris constante junto al sendero, con espuma.',3,2,'verificado',168,false),
 (8,'residuos',3,'Plásticos y llantas atrapados en la vegetación de la orilla.',3,2,'verificado',160,true),
 (9,'escombros',3,'Restos de una remodelación: baldosas, arena y bultos.',2,1,'verificado',151,false),
 (10,'aguas_negras',3,'Conexión de aguas negras al alcantarillado de lluvias; olor en la rejilla.',2,3,'verificado',143,false),
 (11,'residuos',4,'Montón de basura mezclada con escombro antes de la desembocadura.',3,3,'verificado',137,false),
 (12,'hidrocarburos',3,'Película irisada en el agua cerca de un taller de motos.',3,1,'verificado',129,false),
 (13,'escombros',1,'Escombro nuevo en el mismo punto del caso anterior: reincidencia.',2,3,'verificado',121,false),
 (14,'aguas_negras',4,'Tubo enterrado en el talud que bota agua turbia por la mañana.',3,2,'verificado',115,false),
 (15,'residuos',2,'Colchón y muebles viejos dentro del cauce.',3,1,'verificado',108,true),
 (16,'nutrientes',4,'Algas verdes en el remanso antes de la rejilla.',3,1,'verificado',101,false),
 (17,'escombros',3,'Bultos de arena y cemento endurecido en la orilla.',2,2,'verificado',95,false),
 (18,'aguas_negras',1,'Descarga que aumenta en las mañanas; olor a jabón.',3,2,'cerrado',88,false),
 (19,'residuos',3,'Bolsas abiertas por perros junto al paradero.',1,3,'verificado',82,false),
 (20,'quimicos',2,'Agua con color azul y olor a pintura después de un fin de semana.',3,1,'verificado',76,false),
 (21,'escombros',4,'Escombro de demolición arrojado de noche; se pidió comparendo.',2,3,'cerrado',70,false),
 (22,'aguas_negras',3,'Ampliación nueva conectada directo a la quebrada.',3,1,'en_ejecucion',64,false),
 (23,'residuos',1,'Basura en la esquina sin contenedor; se solicitó uno.',1,3,'verificado',58,false),
 (24,'sedimentos',3,'Turbidez alta tras lluvias; erosión en el talud del tramo.',2,2,'cerrado',52,true),
 (25,'aguas_negras',4,'Predio sin conexión al alcantarillado; requiere obra de red.',3,3,'en_ejecucion',120,false),
 (26,'escombros',2,'Tejas y madera de una obra en la ronda.',2,1,'verificado',46,false),
 (27,'residuos',4,'Plásticos acumulados contra la rejilla de retención.',3,2,'cerrado',40,true),
 (28,'aguas_negras',2,'Espuma blanca persistente bajo el puente peatonal.',3,2,'en_ejecucion',36,false),
 (29,'escombros',3,'Reincidencia en el punto del caso de baldosas.',2,3,'en_ejecucion',31,false),
 (30,'residuos',2,'Bolsas y botellas en la orilla después del festivo.',2,1,'cerrado',27,false),
 (31,'hidrocarburos',4,'Olor a combustible y manchas de aceite en la orilla.',3,1,'en_ejecucion',23,false),
 (32,'aguas_negras',1,'Tubo nuevo detectado en el recorrido del colegio.',3,1,'entregado',19,false),
 (33,'escombros',1,'Escombro de una remodelación en la entrada del sendero.',2,2,'entregado',16,false),
 (34,'residuos',3,'Basura voluminosa: un sofá dentro del cauce.',3,1,'en_ejecucion',14,false),
 (35,'aguas_negras',3,'Descarga gris constante; conductividad alta en la estación de abajo.',3,2,'entregado',11,false),
 (36,'sedimentos',2,'Agua café sin lluvia; posible excavación aguas arriba.',2,1,'entregado',9,false),
 (37,'residuos',1,'Bolsas fuera de horario, punto reincidente.',1,3,'entregado',7,false),
 (38,'escombros',4,'Escombro mezclado con basura antes de la desembocadura.',3,2,'entregado',6,false),
 (39,'microbiologica',3,'Coliformes en el kit del colegio, aguas abajo de El Triunfo.',3,1,'entregado',5,false),
 (40,'aguas_negras',2,'Olor a aguas negras y espuma en la plazoleta La Belleza.',2,2,'entregado',4,false),
 (41,'residuos',2,'Bolsas y pañales arrojados desde la vía.',2,2,'entregado',3,false),
 (42,'escombros',3,'Bultos de escombro dejados en la noche.',2,1,'entregado',2,false),
 (43,'quimicos',4,'Color anormal en el agua y olor a solvente.',3,1,'entregado',1,false);

do $$
declare
  c uuid; alat double precision; alng double precision;
  r record; tram uuid; ent uuid; plazo int; peso int; t double precision; frac double precision;
  creado timestamptz; t_exe timestamptz; t_cer timestamptz; t_ver timestamptz; ultimo timestamptz;
  est text; cid uuid; vlat double precision; vlng double precision;
  amb uuid; acu uuid; car uuid; aseo uuid; cid2 uuid; h int; ts timestamptz;
  arr double precision; aba double precision; odv double precision; tu_a double precision; tu_b double precision;
  pulso double precision; lluvia_h boolean; hz jsonb;
begin
  select id, lat, lng into c, alat, alng from public.cuerpos_agua where nombre = 'Quebrada La Nutria' limit 1;
  if c is null then raise exception 'Primero corre supabase/schema.sql'; end if;
  select coalesce(x.lat, alat), coalesce(x.lng, alng) into alat, alng
    from (select lat, lng from public.casos where cuerpo_id = c and not demo and lat is not null order by numero limit 1) x
    right join (select 1) y on true;

  alter table public.casos disable trigger user;

  for r in select * from _demo order by n loop
    select id into tram from public.tramos where cuerpo_id = c and orden = r.tramo;
    select entidad_id, plazo_dias into ent, plazo from public.responsables where cuerpo_id = c and tipo_problema = r.tipo;
    peso := public.peso_tipo(r.tipo);
    frac := ((r.n * 37) % 97) / 97.0;
    t := ((r.tramo - 1) + frac) / 4.0;
    vlat := alat + 0.0065 * (0.5 - t) + 0.0009 * sin(t * 12) + (3 - r.dist) * 0.00022;
    vlng := alng - 0.0050 * (0.5 - t) + 0.0011 * cos(t * 10) + (3 - r.dist) * 0.00018;

    creado := now() - make_interval(days => r.dias, hours => (r.n * 7) % 11);
    t_exe := creado + make_interval(days => case when r.tipo = 'aguas_negras' then 14 else 5 end + r.n % 4);
    t_cer := t_exe + make_interval(days => case when r.tipo = 'aguas_negras' then 21 else 7 end + r.n % 5);
    t_ver := t_cer + make_interval(days => 9 + r.n % 6);

    est := 'entregado'; ultimo := creado;
    if r.final in ('en_ejecucion','cerrado','verificado') and t_exe < now() then est := 'en_ejecucion'; ultimo := t_exe; end if;
    if r.final in ('cerrado','verificado') and t_cer < now() and est = 'en_ejecucion' then est := 'cerrado'; ultimo := t_cer; end if;
    if r.final = 'verificado' and t_ver < now() and est = 'cerrado' then est := 'verificado'; ultimo := t_ver; end if;

    insert into public.casos (cuerpo_id, tramo_id, tipo_problema, descripcion, lat, lng, distancia, recurrencia, lluvia,
      estado, entidad_id, plazo_dias, prioridad, origen, creado_por, estado_desde, created_at, demo)
    values (c, tram, r.tipo, r.descr, vlat, vlng, r.dist, r.rec, r.lluvia,
      est, ent, coalesce(plazo, 30), peso * r.dist * r.rec,
      case when r.n % 5 = 0 then 'whatsapp' when r.tipo = 'microbiologica' then 'medicion' else 'reporte' end,
      null, ultimo, creado, true)
    returning id into cid;

    insert into public.eventos_caso (caso_id, estado, nota, actor, created_at)
      values (cid, 'entregado', 'Caso creado y entregado automáticamente a la entidad responsable', null, creado);
    if est in ('en_ejecucion','cerrado','verificado') then
      insert into public.eventos_caso (caso_id, estado, nota, actor, created_at) values (cid, 'en_ejecucion',
        case r.tipo when 'aguas_negras' then 'El Acueducto programó la inspección con cámara del tramo'
                    when 'escombros' then 'Incluido en la jornada de recolección de la semana'
                    when 'residuos' then 'El operador de aseo ajustó la ruta y programó la limpieza'
                    else 'La entidad inició la visita técnica' end, null, t_exe);
    end if;
    if est in ('cerrado','verificado') then
      insert into public.eventos_caso (caso_id, estado, nota, actor, created_at) values (cid, 'cerrado',
        case r.tipo when 'aguas_negras' then 'Conexión corregida según el reporte de la entidad'
                    when 'escombros' then 'Escombro retirado; se informó del día de acopio a los vecinos'
                    else 'La entidad reporta el punto como resuelto' end, null, t_cer);
    end if;
    if est = 'verificado' then
      insert into public.eventos_caso (caso_id, estado, nota, actor, created_at)
        values (cid, 'verificado', 'El recorrido del colegio confirmó en campo que el punto quedó limpio', null, t_ver);
    end if;
  end loop;

  alter table public.casos enable trigger user;

  -- ===== Otros cuerpos de agua (ubicaciones aproximadas) =====
  select id into amb from public.entidades where nombre = 'Secretaría Distrital de Ambiente' limit 1;
  select id into acu from public.entidades where nombre = 'Empresa de Acueducto y Alcantarillado de Bogotá' limit 1;
  select id into aseo from public.entidades where nombre like 'Operador de aseo%' limit 1;
  select id into car from public.entidades where nombre = 'Corporación Autónoma Regional de Cundinamarca (CAR)' limit 1;
  if car is null then
    insert into public.entidades (nombre, descripcion) values ('Corporación Autónoma Regional de Cundinamarca (CAR)', 'Autoridad ambiental regional fuera del perímetro urbano de Bogotá') returning id into car;
  end if;

  insert into public.cuerpos_agua (nombre, tipo, ubicacion, lat, lng, zoom, demo)
    values ('Humedal Juan Amarillo', 'humedal', 'Suba y Engativá, Bogotá (ubicación aproximada; demostración)', 4.7365, -74.0975, 15, true) returning id into cid2;
  insert into public.tramos (cuerpo_id, nombre, orden) values (cid2,'Polígono norte',1),(cid2,'Polígono central',2),(cid2,'Polígono sur',3);
  insert into public.responsables (cuerpo_id, tipo_problema, entidad_id, plazo_dias) values
    (cid2,'escombros',amb,20),(cid2,'aguas_negras',acu,60),(cid2,'residuos',aseo,30),(cid2,'nutrientes',amb,30);
  alter table public.casos disable trigger user;
  insert into public.casos (cuerpo_id, tipo_problema, descripcion, lat, lng, distancia, recurrencia, estado, entidad_id, plazo_dias, prioridad, estado_desde, created_at, demo) values
    (cid2,'escombros','Relleno con escombros sobre el borde del humedal, de unos 15 m de largo.',4.7381,-74.0991,3,2,'en_ejecucion',amb,20,12, now()-interval '9 days', now()-interval '30 days', true),
    (cid2,'aguas_negras','Descarga de aguas negras por el canal de entrada.',4.7352,-74.0948,3,3,'entregado',acu,60,27, now()-interval '12 days', now()-interval '12 days', true),
    (cid2,'nutrientes','Buchón cubriendo buena parte del espejo de agua.',4.7369,-74.0969,3,2,'entregado',amb,30,12, now()-interval '5 days', now()-interval '5 days', true);
  alter table public.casos enable trigger user;

  insert into public.cuerpos_agua (nombre, tipo, ubicacion, lat, lng, zoom, demo)
    values ('Río Fucha', 'rio', 'Bogotá (ubicación aproximada; demostración)', 4.6105, -74.1180, 14, true) returning id into cid2;
  insert into public.tramos (cuerpo_id, nombre, orden) values (cid2,'Canal San Francisco',1),(cid2,'Puente Aranda',2),(cid2,'Kennedy – Fontibón',3);
  insert into public.responsables (cuerpo_id, tipo_problema, entidad_id, plazo_dias) values
    (cid2,'hidrocarburos',amb,10),(cid2,'quimicos',amb,10),(cid2,'aguas_negras',acu,60),(cid2,'residuos',aseo,30);
  alter table public.casos disable trigger user;
  insert into public.casos (cuerpo_id, tipo_problema, descripcion, lat, lng, distancia, recurrencia, estado, entidad_id, plazo_dias, prioridad, estado_desde, created_at, demo) values
    (cid2,'hidrocarburos','Líquido viscoso con olor a combustible en el canal.',4.6121,-74.1102,3,1,'cerrado',amb,10,9, now()-interval '20 days', now()-interval '28 days', true),
    (cid2,'quimicos','Agua de color rojizo aguas abajo de una zona industrial.',4.6092,-74.1231,3,2,'en_ejecucion',amb,10,18, now()-interval '6 days', now()-interval '15 days', true),
    (cid2,'residuos','Basura voluminosa contra la rejilla del puente.',4.6110,-74.1165,3,3,'entregado',aseo,30,9, now()-interval '3 days', now()-interval '3 days', true);
  alter table public.casos enable trigger user;

  insert into public.cuerpos_agua (nombre, tipo, ubicacion, lat, lng, zoom, demo)
    values ('Laguna de Fúquene', 'lago', 'Cundinamarca y Boyacá (ubicación aproximada; demostración)', 5.4700, -73.7600, 12, true) returning id into cid2;
  insert into public.tramos (cuerpo_id, nombre, orden) values (cid2,'Punto más hondo',1),(cid2,'Entrada del río Ubaté',2),(cid2,'Salida',3);
  insert into public.responsables (cuerpo_id, tipo_problema, entidad_id, plazo_dias) values
    (cid2,'nutrientes',car,45),(cid2,'aguas_negras',car,60),(cid2,'sedimentos',car,45);
  alter table public.casos disable trigger user;
  insert into public.casos (cuerpo_id, tipo_problema, descripcion, lat, lng, distancia, recurrencia, estado, entidad_id, plazo_dias, prioridad, estado_desde, created_at, demo) values
    (cid2,'nutrientes','Buchón y algas en gran parte del espejo de agua cerca de la orilla.',5.4810,-73.7680,3,3,'en_ejecucion',car,45,18, now()-interval '25 days', now()-interval '70 days', true),
    (cid2,'sedimentos','Sedimentación en la entrada del río; profundidad menor que la del año pasado.',5.4580,-73.7550,3,2,'entregado',car,45,12, now()-interval '14 days', now()-interval '14 days', true);
  alter table public.casos enable trigger user;

  -- ===== Mediciones de sensores en La Nutria: 14 días, cada hora, dos estaciones =====
  for h in 0..335 loop
    ts := date_trunc('hour', now()) - make_interval(hours => 335 - h);
    lluvia_h := (h between 90 and 98) or (h between 230 and 236);
    pulso := 0;
    if (h % 53) between 0 and 2 and not lluvia_h then pulso := case (h % 53) when 0 then 260 when 1 then 470 else 180 end; end if;
    arr := 205 + 9 * sin(h * 2 * pi() / 24) + random() * 8 - (case when lluvia_h then 45 else 0 end);
    aba := 228 + 11 * sin(h * 2 * pi() / 24 + 0.6) + random() * 10 + pulso - (case when lluvia_h then 40 else 0 end);
    tu_a := 7 + random() * 2.5 + (case when lluvia_h then 55 + random() * 20 else 0 end);
    tu_b := 11 + random() * 3 + pulso / 18 + (case when lluvia_h then 70 + random() * 25 else 0 end);
    odv := 6.1 + 0.5 * sin(h * 2 * pi() / 24 - 1) + random() * 0.3 - pulso / 170;

    insert into public.mediciones (cuerpo_id, punto, origen, ph, od, cond, cond_ref, turb, turb_ref, lluvia, hallazgos, creado_por, created_at, demo)
      values (c, 'Estación La Belleza (aguas arriba)', 'sensor', round((7.3 + random() * 0.2)::numeric, 2), round((7.3 + 0.4 * sin(h * 2 * pi() / 24 - 1) + random() * 0.2)::numeric, 2),
              round(arr::numeric, 1), null, round(tu_a::numeric, 1), null, lluvia_h, '[]'::jsonb, null, ts, true);

    hz := '[]'::jsonb;
    if aba > 2 * arr and not lluvia_h then
      hz := hz || jsonb_build_array(jsonb_build_object('nivel','alerta','tipo','aguas_negras','texto', format('Conductividad %s veces la referencia sin lluvia: posible vertimiento', round((aba / arr)::numeric, 1))));
    end if;
    if odv < 4 then
      hz := hz || jsonb_build_array(jsonb_build_object('nivel','alerta','tipo','organica','texto', format('Oxígeno disuelto de %s mg/L, por debajo de 4 mg/L', round(odv::numeric, 1))));
    end if;
    insert into public.mediciones (cuerpo_id, punto, origen, ph, od, cond, cond_ref, turb, turb_ref, lluvia, hallazgos, creado_por, created_at, demo)
      values (c, 'Estación El Triunfo (aguas abajo)', 'sensor', round((7.1 + random() * 0.25)::numeric, 2), round(odv::numeric, 2),
              round(aba::numeric, 1), round(arr::numeric, 1), round(tu_b::numeric, 1), round(tu_a::numeric, 1), lluvia_h, hz, null, ts, true);
  end loop;

  -- Kits de campo y laboratorio
  insert into public.mediciones (cuerpo_id, punto, origen, ph, od, cond, cond_ref, amonio, observaciones, analisis, resultado, hallazgos, created_at, demo) values
    (c, 'Plazoleta El Triunfo', 'kit', 7.1, 3.6, 640, 210, 2.4, '{olor_aguas_negras,espuma}', null, null,
      '[{"nivel":"alerta","tipo":"organica","texto":"Oxígeno disuelto de 3,6 mg/L, por debajo de 4 mg/L"},{"nivel":"alerta","tipo":"aguas_negras","texto":"Amonio de 2,4 mg/L: indicio de aguas negras"},{"nivel":"atencion","tipo":"aguas_negras","texto":"Espuma: posibles detergentes o aguas negras"}]', now() - interval '6 days', true),
    (c, 'Plazoleta La Belleza', 'kit', 7.4, 6.8, 215, 205, 0.3, '{}', null, null, '[]', now() - interval '6 days', true),
    (c, 'Península Guacamayas', 'kit', 7.0, 4.4, 410, 205, 1.3, '{basura}', null, null,
      '[{"nivel":"alerta","tipo":"aguas_negras","texto":"Amonio de 1,3 mg/L: indicio de aguas negras"},{"nivel":"atencion","tipo":"residuos","texto":"Basura o escombros en el cuerpo de agua"}]', now() - interval '5 days', true),
    (c, 'Estación El Triunfo (aguas abajo)', 'laboratorio', null, null, null, null, null, '{}', 'caf', 'detectado',
      '[{"nivel":"atencion","tipo":"aguas_negras","texto":"Cafeína detectada: confirma aporte de aguas negras humanas"}]', now() - interval '20 days', true),
    (c, 'Estación El Triunfo (aguas abajo)', 'laboratorio', null, null, null, null, null, '{}', 'carb', 'detectado',
      '[{"nivel":"seguimiento","tipo":"emergentes","texto":"Carbamazepina (fármaco) detectada: repetir muestreo"}]', now() - interval '20 days', true),
    (c, 'Estación La Belleza (aguas arriba)', 'laboratorio', null, null, null, null, null, '{}', 'coli', 'no detectado', '[]', now() - interval '20 days', true);
end $$;

select
  (select count(*) from public.casos where demo) as casos_demo,
  (select count(*) from public.eventos_caso e join public.casos c on c.id = e.caso_id where c.demo) as eventos_demo,
  (select count(*) from public.mediciones where demo) as mediciones_demo,
  (select count(*) from public.cuerpos_agua where demo) as cuerpos_demo;
