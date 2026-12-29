-- HERMES: ejecutar UNA vez en el SQL Editor de un proyecto Supabase vacío.
create table "Usuarios" ("idUsuario" uuid primary key references auth.users on delete cascade, "nombreUs" text not null,
  rol text not null check (rol in ('Gerente','Vendedor','Almacenista','Maestro Tostador')));
create table "Proveedores" ("idProv" bigint generated always as identity primary key, "nombreProv" text not null, "telefonoProv" text, "regionProv" text);
create table "Cliente" ("idCliente" bigint generated always as identity primary key, "nombreC" text not null, "telefonoC" text, "direccionC" text);
create table "tiposCafe" ("idTipoCafe" bigint generated always as identity primary key, "descpTipoCafe" text not null unique);
create table "presentacionVenta" ("idPresVent" bigint generated always as identity primary key, "descpPresVent" text not null, gramos int not null check (gramos > 0));
create table "preciosVenta" ("idPrecio" bigint generated always as identity primary key,
  "idPresVent" bigint not null references "presentacionVenta", "idTipoCafe" bigint not null references "tiposCafe",
  "descpPrecioVenta" text, "costoVenta" numeric(10,2) not null check ("costoVenta" >= 0), "estadoCafe" text, unique ("idPresVent","idTipoCafe"));
create table lotes (lote bigint generated always as identity primary key, "idTipoCafe" bigint not null references "tiposCafe",
  etapa text not null check (etapa in ('cereza','pergamino','verde','tostado')));
create table "Arribos" ("idArribo" bigint generated always as identity primary key, "idProv" bigint not null references "Proveedores",
  "fechaArr" date not null, "observArr" text, "idUsuario" uuid default auth.uid() references "Usuarios");
create table "DetalleArribo" ("idDetalleArr" bigint generated always as identity primary key, "idArribo" bigint not null references "Arribos",
  lote bigint not null unique references lotes, kilos numeric(10,2) not null check (kilos > 0),
  "precioKg" numeric(10,2) not null check ("precioKg" >= 0), fermentacion text, metodo text);
create table "Produccion" ("idProd" bigint generated always as identity primary key, proceso text not null check (proceso in ('morteado','tostado')),
  "loteEntrada" bigint not null references lotes, "loteSalida" bigint not null unique references lotes,
  "kgEntrada" numeric(10,2) not null check ("kgEntrada" > 0), "kgSalida" numeric(10,2) not null check ("kgSalida" > 0),
  "fechaProd" date not null, "idUsuario" uuid default auth.uid() references "Usuarios", check ("kgSalida" <= "kgEntrada"));
create table "Ordenes" ("idOrden" bigint generated always as identity primary key, "idCliente" bigint not null references "Cliente",
  "fechaReg" date not null, "fechaEnt" date, envio text, "obserOrden" text,
  estado text not null default 'Registrada' check (estado in ('Registrada','Vendida','Cancelada')), "idUsuario" uuid default auth.uid() references "Usuarios");
create table "DetalleOrden" ("idDetalleOrden" bigint generated always as identity primary key, "idOrden" bigint not null references "Ordenes",
  "idPresVent" bigint not null references "presentacionVenta", "idTipoCafe" bigint not null references "tiposCafe",
  lote bigint not null references lotes, "cantidadPedida" int not null check ("cantidadPedida" > 0), "precioUnit" numeric(10,2) not null);
create table "Ventas" ("idVenta" bigint generated always as identity primary key, "idOrden" bigint not null references "Ordenes",
  total numeric(12,2) not null, estado text not null default 'Registrada' check (estado in ('Registrada','Devuelta')),
  "fechaVenta" date not null default current_date);
create table "Bitacora" ("idBitacora" bigint generated always as identity primary key, lote bigint not null references lotes,
  kilos numeric(10,3) not null check (kilos <> 0), motivo text not null, fecha timestamptz not null default now(),
  "idUsuario" uuid default auth.uid() references "Usuarios");
create table "Reportes" ("idReporte" bigint generated always as identity primary key, "nombreRep" text not null,
  area text not null, periodo text not null);

create function mi_rol() returns text language sql stable security definer set search_path = public
  as $$ select rol from "Usuarios" where "idUsuario" = auth.uid() $$;
create function exigir(variadic roles text[]) returns void language plpgsql set search_path = public as $$
begin if mi_rol() is null or not (mi_rol() = any(roles)) then raise exception 'Tu rol no tiene permiso'; end if; end $$;

-- Único punto que mueve inventario: bloquea el lote y no permite negativos
create function mover(p_lote bigint, p_kilos numeric, p_motivo text) returns void language plpgsql security definer set search_path = public as $$
begin
  perform 1 from lotes where lote = p_lote for update;
  if p_kilos + coalesce((select sum(kilos) from "Bitacora" where lote = p_lote), 0) < 0 then
    raise exception 'No hay suficientes kilos en el lote %', p_lote;
  end if;
  insert into "Bitacora" (lote, kilos, motivo) values (p_lote, p_kilos, p_motivo);
end $$;

create function crear_arribo(p_prov bigint, p_fecha date, p_obs text, p_lineas jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare a bigint; l bigint; x jsonb;
begin
  perform exigir('Gerente','Almacenista');
  if coalesce(jsonb_array_length(p_lineas), 0) = 0 then raise exception 'Agrega al menos un café'; end if;
  insert into "Arribos" ("idProv","fechaArr","observArr") values (p_prov, p_fecha, p_obs) returning "idArribo" into a;
  for x in select * from jsonb_array_elements(p_lineas) loop
    insert into lotes ("idTipoCafe", etapa) values ((x->>'idTipoCafe')::bigint, x->>'etapa') returning lote into l;
    insert into "DetalleArribo" ("idArribo", lote, kilos, "precioKg", fermentacion, metodo)
    values (a, l, (x->>'kilos')::numeric, (x->>'precioKg')::numeric, x->>'fermentacion', x->>'metodo');
    perform mover(l, (x->>'kilos')::numeric, 'Arribo ' || a);
  end loop;
end $$;

create function crear_produccion(p_proceso text, p_lote bigint, p_entrada numeric, p_salida numeric, p_fecha date) returns void
language plpgsql security definer set search_path = public as $$
declare e lotes; s bigint;
begin
  perform exigir('Gerente','Maestro Tostador');
  select * into e from lotes where lote = p_lote;
  if not coalesce((p_proceso = 'morteado' and e.etapa in ('cereza','pergamino')) or (p_proceso = 'tostado' and e.etapa = 'verde'), false) then
    raise exception 'Ese lote no se puede usar para %', p_proceso;
  end if;
  insert into lotes ("idTipoCafe", etapa) values (e."idTipoCafe", case p_proceso when 'morteado' then 'verde' else 'tostado' end) returning lote into s;
  insert into "Produccion" (proceso,"loteEntrada","loteSalida","kgEntrada","kgSalida","fechaProd") values (p_proceso, p_lote, s, p_entrada, p_salida, p_fecha);
  perform mover(p_lote, -p_entrada, p_proceso);
  perform mover(s, p_salida, p_proceso);
end $$;

create function crear_orden(p_cliente bigint, p_reg date, p_ent date, p_envio text, p_obs text, p_lineas jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare o bigint; t bigint; precio numeric; x jsonb;
begin
  perform exigir('Gerente','Vendedor');
  if coalesce(jsonb_array_length(p_lineas), 0) = 0 then raise exception 'Agrega al menos un café'; end if;
  insert into "Ordenes" ("idCliente","fechaReg","fechaEnt",envio,"obserOrden") values (p_cliente, p_reg, p_ent, p_envio, p_obs) returning "idOrden" into o;
  for x in select * from jsonb_array_elements(p_lineas) loop
    select "idTipoCafe" into t from lotes where lote = (x->>'lote')::bigint and etapa = 'tostado';
    if t is null then raise exception 'Solo se vende café tostado'; end if;
    select "costoVenta" into precio from "preciosVenta" where "idTipoCafe" = t and "idPresVent" = (x->>'idPresVent')::bigint;
    if precio is null then raise exception 'Falta capturar el precio de ese café en esa presentación'; end if;
    insert into "DetalleOrden" ("idOrden","idPresVent","idTipoCafe",lote,"cantidadPedida","precioUnit")
    values (o, (x->>'idPresVent')::bigint, t, (x->>'lote')::bigint, (x->>'cantidadPedida')::int, precio);
  end loop;
end $$;

create function cancelar_orden(p_orden bigint) returns void language plpgsql security definer set search_path = public as $$
begin
  perform exigir('Gerente','Vendedor');
  update "Ordenes" set estado = 'Cancelada' where "idOrden" = p_orden and estado = 'Registrada';
  if not found then raise exception 'Solo se cancela una orden registrada'; end if;
end $$;

create function vender(p_orden bigint, p_fecha date) returns void language plpgsql security definer set search_path = public as $$
declare d record;
begin
  perform exigir('Gerente','Vendedor');
  update "Ordenes" set estado = 'Vendida' where "idOrden" = p_orden and estado = 'Registrada';
  if not found then raise exception 'Solo se vende una orden registrada'; end if;
  for d in select x.lote, x."cantidadPedida" * p.gramos / 1000.0 as kg from "DetalleOrden" x join "presentacionVenta" p using ("idPresVent") where x."idOrden" = p_orden loop
    perform mover(d.lote, -d.kg, 'Venta orden ' || p_orden);
  end loop;
  insert into "Ventas" ("idOrden", total, "fechaVenta")
  select p_orden, sum("cantidadPedida" * "precioUnit"), p_fecha from "DetalleOrden" where "idOrden" = p_orden;
end $$;

create function devolver(p_venta bigint) returns void language plpgsql security definer set search_path = public as $$
declare o bigint; d record;
begin
  perform exigir('Gerente','Vendedor');
  update "Ventas" set estado = 'Devuelta' where "idVenta" = p_venta and estado = 'Registrada' returning "idOrden" into o;
  if o is null then raise exception 'Esa venta ya fue devuelta'; end if;
  -- se regresa exactamente lo que salió, aunque después cambie la presentación
  for d in select lote, -sum(kilos) as kg from "Bitacora" where motivo in ('Venta orden ' || o, 'Devolución orden ' || o) group by lote having sum(kilos) < 0 loop
    perform mover(d.lote, d.kg, 'Devolución orden ' || o);
  end loop;
  update "Ordenes" set estado = 'Registrada' where "idOrden" = o;
end $$;

create function ajustar(p_lote bigint, p_kilos numeric, p_motivo text) returns void language plpgsql security definer set search_path = public as $$
begin perform exigir('Gerente','Almacenista'); perform mover(p_lote, p_kilos, 'Ajuste: ' || p_motivo); end $$;

-- Permisos
do $$
declare t text; r record; f text;
begin
  foreach t in array array['Usuarios','Proveedores','Cliente','tiposCafe','presentacionVenta','preciosVenta','lotes','Arribos','DetalleArribo','Produccion','Ordenes','DetalleOrden','Ventas','Bitacora','Reportes'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
    execute format('grant select on %I to authenticated', t);
    if t <> 'Usuarios' then execute format('create policy ver on %I for select to authenticated using (mi_rol() is not null)', t); end if;
  end loop;
  -- catálogos: escritura directa; lo demás solo mediante las funciones
  for r in select * from (values ('Proveedores','Almacenista'),('Cliente','Vendedor'),('tiposCafe','Gerente'),
      ('presentacionVenta','Gerente'),('preciosVenta','Gerente'),('Reportes','Gerente')) x(tabla, rol) loop
    execute format('grant insert, update, delete on %I to authenticated', r.tabla);
    execute format('create policy escribir on %I for all to authenticated using (mi_rol() in (''Gerente'',%L)) with check (mi_rol() in (''Gerente'',%L))', r.tabla, r.rol, r.rol);
  end loop;
  foreach f in array array['mover(bigint,numeric,text)','crear_arribo(bigint,date,text,jsonb)','crear_produccion(text,bigint,numeric,numeric,date)',
      'crear_orden(bigint,date,date,text,text,jsonb)','cancelar_orden(bigint)','vender(bigint,date)','devolver(bigint)','ajustar(bigint,numeric,text)'] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    if f not like 'mover%' then execute format('grant execute on function %s to authenticated', f); end if;
  end loop;
end $$;
create policy propio on "Usuarios" for select to authenticated using ("idUsuario" = auth.uid());

insert into "tiposCafe" ("descpTipoCafe") values ('Arábiga'), ('Caturra');
insert into "presentacionVenta" ("descpPresVent", gramos) values ('Bolsa 250 g', 250), ('Bolsa 1 kg', 1000);
