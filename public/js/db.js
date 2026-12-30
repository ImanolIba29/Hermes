const sb =  
  SUPABASE_URL && SUPABASE_KEY && window.supabase
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
    : null;
const DEMO = !SUPABASE_URL;
const revisar = ({ data, error }) => {
  if (error) throw new Error(error.message);
  return data;
};
const conexion = () => {
  if (!sb)
    throw new Error(
      "No se pudo conectar con Supabase. Revisa config.js y tu conexión.",
    );
};

/* ---- Modo demostración ---- */
let demo;
function abrirDemo() {
  try {
    demo = JSON.parse(localStorage.getItem("hermes4"));
  } catch (e) {}
  if (demo) return;
  demo = Object.fromEntries(Object.keys(PK).map((t) => [t, []]));
  nuevo("tiposCafe", { descpTipoCafe: "Arábiga" });
  nuevo("tiposCafe", { descpTipoCafe: "Caturra" });
  nuevo("presentacionVenta", { descpPresVent: "Bolsa 250 g", gramos: 250 });
  nuevo("presentacionVenta", { descpPresVent: "Bolsa 1 kg", gramos: 1000 });
}

const guardarDemo = () => {
  try {
    localStorage.setItem("hermes4", JSON.stringify(demo));
  } catch (e) {}
};
function nuevo(t, fila) {
  const k = PK[t],
    id = demo[t].reduce((m, f) => Math.max(m, f[k]), 0) + 1;
  demo[t].push({ ...fila, [k]: id });
  return id;
}
const reg = (t, id) => demo[t].find((f) => f[PK[t]] === Number(id));
const exigirQue = (ok, mensaje) => {
  if (!ok) throw new Error(mensaje);
};
const redondo = (n) => Math.round(n * 1000) / 1000;
function mover(lote, kilos, motivo) {
  const hay = demo.Bitacora.filter((b) => b.lote === Number(lote)).reduce(
    (s, b) => s + b.kilos,
    0,
  );
  exigirQue(
    redondo(hay + Number(kilos)) >= 0,
    "No hay suficientes kilos en el lote " + lote,
  );
  nuevo("Bitacora", {
    lote: Number(lote),
    kilos: Number(kilos),
    motivo,
    fecha: hoy(),
  });
}
const FUNCIONES = {
  crear_arribo({ p_prov, p_fecha, p_obs, p_lineas }) {
    exigirQue(p_lineas.length, "Agrega al menos un café");
    const idArribo = nuevo("Arribos", {
      idProv: +p_prov,
      fechaArr: p_fecha,
      observArr: p_obs,
    });
    for (const x of p_lineas) {
      const lote = nuevo("lotes", {
        idTipoCafe: +x.idTipoCafe,
        etapa: x.etapa,
      });
      nuevo("DetalleArribo", {
        idArribo,
        lote,
        kilos: +x.kilos,
        precioKg: +x.precioKg,
        fermentacion: x.fermentacion,
        metodo: x.metodo,
      });
      mover(lote, +x.kilos, "Arribo " + idArribo);
    }
  },
  crear_produccion({ p_proceso, p_lote, p_entrada, p_salida, p_fecha }) {
    const e = reg("lotes", p_lote);
    exigirQue(
      e &&
        (p_proceso === "morteado"
          ? ["cereza", "pergamino"].includes(e.etapa)
          : e.etapa === "verde"),
      "Ese lote no se puede usar para " + p_proceso,
    );
    exigirQue(
      +p_entrada > 0 && +p_salida > 0 && +p_salida <= +p_entrada,
      "Los kilos de salida no pueden superar a los de entrada",
    );
    mover(e.lote, -p_entrada, p_proceso);
    const loteSalida = nuevo("lotes", {
      idTipoCafe: e.idTipoCafe,
      etapa: p_proceso === "morteado" ? "verde" : "tostado",
    });
    mover(loteSalida, +p_salida, p_proceso);
    nuevo("Produccion", {
      proceso: p_proceso,
      loteEntrada: e.lote,
      loteSalida,
      kgEntrada: +p_entrada,
      kgSalida: +p_salida,
      fechaProd: p_fecha,
    });
  },
  crear_orden({ p_cliente, p_reg, p_ent, p_envio, p_obs, p_lineas }) {
    exigirQue(p_lineas.length, "Agrega al menos un café");
    const idOrden = nuevo("Ordenes", {
      idCliente: +p_cliente,
      fechaReg: p_reg,
      fechaEnt: p_ent,
      envio: p_envio,
      obserOrden: p_obs,
      estado: "Registrada",
    });
    for (const x of p_lineas) {
      const l = reg("lotes", x.lote);
      const p = demo.preciosVenta.find(
        (p) => p.idTipoCafe === l.idTipoCafe && p.idPresVent === +x.idPresVent,
      );
      exigirQue(p, "Falta capturar el precio de ese café en esa presentación");
      nuevo("DetalleOrden", {
        idOrden,
        idPresVent: +x.idPresVent,
        idTipoCafe: l.idTipoCafe,
        lote: l.lote,
        cantidadPedida: +x.cantidadPedida,
        precioUnit: p.costoVenta,
      });
    }
  },
  cancelar_orden({ p_orden }) {
    const o = reg("Ordenes", p_orden);
    exigirQue(
      o.estado === "Registrada",
      "Solo se cancela una orden registrada",
    );
    o.estado = "Cancelada";
  },
  vender({ p_orden, p_fecha }) {
    const o = reg("Ordenes", p_orden);
    exigirQue(
      o && o.estado === "Registrada",
      "Solo se vende una orden registrada",
    );
    const det = demo.DetalleOrden.filter((d) => d.idOrden === o.idOrden);
    for (const d of det)
      mover(
        d.lote,
        (-d.cantidadPedida * reg("presentacionVenta", d.idPresVent).gramos) /
          1000,
        "Venta orden " + o.idOrden,
      );
    nuevo("Ventas", {
      idOrden: o.idOrden,
      total: det.reduce((s, d) => s + d.cantidadPedida * d.precioUnit, 0),
      fechaVenta: p_fecha,
      estado: "Registrada",
    });
    o.estado = "Vendida";
  },
  devolver({ p_venta }) {
    const v = reg("Ventas", p_venta);
    exigirQue(v.estado === "Registrada", "Esa venta ya fue devuelta");
    const salidas = {};
    demo.Bitacora.filter((b) =>
      [`Venta orden ${v.idOrden}`, `Devolución orden ${v.idOrden}`].includes(
        b.motivo,
      ),
    ).forEach((b) => (salidas[b.lote] = (salidas[b.lote] || 0) + b.kilos));
    for (const [lote, kg] of Object.entries(salidas))
      if (kg < 0) mover(lote, -kg, "Devolución orden " + v.idOrden);
    v.estado = "Devuelta";
    reg("Ordenes", v.idOrden).estado = "Registrada";
  },
  ajustar({ p_lote, p_kilos, p_motivo }) {
    mover(p_lote, +p_kilos, "Ajuste: " + p_motivo);
  },
};
if (DEMO) abrirDemo();

/* ---- Interfaz común ---- */
const DB = {
  async todo() {
    if (!DEMO) conexion();
    const pares = await Promise.all(
      Object.keys(PK).map(async (t) => [
        t,
        DEMO
          ? demo[t]
          : revisar(await sb.from(t).select("*").order(PK[t]).limit(1000)),
      ]),
    );
    return Object.fromEntries(pares);
  },
  async funcion(nombre, datos) {
    if (!DEMO) return void revisar(await sb.rpc(nombre, datos));
    const copia =
      JSON.stringify(demo); /* si algo falla, no queda nada a medias */
    try {
      FUNCIONES[nombre](datos);
      guardarDemo();
    } catch (e) {
      demo = JSON.parse(copia);
      throw e;
    }
  },
  async guardar(t, id, fila) {
    if (DEMO) {
      if (t === "preciosVenta")
        exigirQue(
          !demo[t].some(
            (f) =>
              f.idPrecio !== id &&
              f.idPresVent === +fila.idPresVent &&
              f.idTipoCafe === +fila.idTipoCafe,
          ),
          "Ya hay un precio para ese café y presentación",
        );
      if (id) Object.assign(reg(t, id), fila);
      else nuevo(t, fila);
      return guardarDemo();
    }
    const q = id
      ? sb.from(t).update(fila).eq(PK[t], id)
      : sb.from(t).insert(fila);
    exigirQue(
      revisar(await q.select()).length,
      "No se guardó: tu rol no tiene permiso.",
    );
  },
  async borrar(t, id) {
    if (DEMO) {
      const k = PK[t],
        usado = Object.entries(demo).some(
          ([o, filas]) => o !== t && filas.some((f) => f[k] === id),
        );
      exigirQue(!usado, "No se puede eliminar porque ya está en uso");
      demo[t] = demo[t].filter((f) => f[k] !== id);
      return guardarDemo();
    }
    exigirQue(
      revisar(await sb.from(t).delete().eq(PK[t], id).select()).length,
      "No se eliminó: tu rol no tiene permiso.",
    );
  },
  async entrar(empleado, password) {
    if (DEMO) {
      const rol = {
        10001: "Gerente",
        10002: "Vendedor",
        10003: "Almacenista",
        10004: "Maestro Tostador",
      }[empleado];
      exigirQue(rol, "No encontramos ese número de empleado.");
      return rol;
    }
    conexion();
    const { data, error } = await sb.auth.signInWithPassword({
      email: empleado + "@" + DOMINIO,
      password,
    });
    exigirQue(!error, "Número de empleado o contraseña incorrectos.");
    return revisar(
      await sb
        .from("Usuarios")
        .select("rol")
        .eq("idUsuario", data.user.id)
        .single(),
    ).rol;
  },
  async haySesion() {
    return DEMO || !!(sb && (await sb.auth.getSession()).data.session);
  },
  async salir() {
    if (sb) await sb.auth.signOut();
  },
};
