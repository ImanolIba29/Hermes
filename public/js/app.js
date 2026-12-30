const ROLES = {
  Gerente: [
    "arribos",
    "produccion",
    "inventario",
    "ordenes",
    "ventas",
    "clientes",
    "proveedores",
    "catalogos",
    "reportes",
  ],
  Vendedor: ["ordenes", "ventas", "clientes"],
  Almacenista: ["arribos", "inventario", "proveedores"],
  "Maestro Tostador": ["produccion", "inventario"],
};
const NOMBRE = {
  inicio: "🏠 Inicio",
  arribos: "📦 Arribos",
  produccion: "🔥 Producción",
  inventario: "🟩 Inventario",
  ordenes: "📋 Órdenes",
  ventas: "🧾 Ventas",
  clientes: "👤 Clientes",
  proveedores: "🚚 Proveedores",
  catalogos: "☕ Catálogos",
  reportes: "📄 Reportes",
};
const leer = (k) => {
  try {
    return sessionStorage.getItem(k);
  } catch (e) {
    return null;
  }
};
const vista = document.body.dataset.vista;
let rol = leer("hermes-rol") || window.name.replace("hermes:", ""),
  D,
  buscar = "";
if (!ROLES[rol]) rol = null;
const ir = (p) => {
  location.href = p + ".html";
};
function entrar(r) {
  rol = r;
  window.name = r ? "hermes:" + r : "";
  try {
    sessionStorage.setItem("hermes-rol", r || "");
  } catch (e) {}
}

/* ---- Ayudas para leer las tablas ---- */
const fecha = (v) =>
  v ? String(v).slice(0, 10).split("-").reverse().join("/") : "";
const dinero = (v) =>
  "$ " +
  Number(v).toLocaleString("es-MX", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const kg = (v) => +Number(v).toFixed(3) + " kg";
const uno = (t, id) => D[t].find((f) => f[PK[t]] === Number(id)) || {};
const de = (t, k, v) => D[t].filter((f) => f[k] === v);
const tipo = (id) => uno("tiposCafe", id).descpTipoCafe;
const pres = (id) => uno("presentacionVenta", id).descpPresVent;
const cliente = (id) => uno("Cliente", id).nombreC;
const stock = (l) =>
  +de("Bitacora", "lote", l)
    .reduce((s, b) => s + Number(b.kilos), 0)
    .toFixed(3);
const nombreLote = (l) =>
  `Lote ${l.lote} · ${tipo(l.idTipoCafe)} · ${l.etapa} · ${kg(stock(l.lote))}`;
const totalOrden = (id) =>
  de("DetalleOrden", "idOrden", id).reduce(
    (s, d) => s + d.cantidadPedida * d.precioUnit,
    0,
  );
const rend = (p) => ((p.kgSalida / p.kgEntrada) * 100).toFixed(2) + " %";
const promedio = (pr) => {
  const f = de("Produccion", "proceso", pr),
    e = f.reduce((s, p) => s + Number(p.kgEntrada), 0);
  return e
    ? ((f.reduce((s, p) => s + Number(p.kgSalida), 0) / e) * 100).toFixed(1) +
        " %"
    : "—";
};

/* ---- Campos de formulario: [nombre, etiqueta, tipo, opciones] ---- */
const op =
  (t, texto, filtro = () => true) =>
  () =>
    D[t].filter(filtro).map((f) => [f[PK[t]], texto(f)]);
const lista = (v) => () => v.map((x) => [x, x]);
const oTipos = op("tiposCafe", (f) => f.descpTipoCafe),
  oPres = op("presentacionVenta", (f) => f.descpPresVent);

/* Catálogos con alta, cambio y baja */
const CRUD = {
  Proveedores: {
    nombre: "proveedor",
    campos: [
      ["nombreProv", "Nombre"],
      ["telefonoProv", "Teléfono", "tel", "opc"],
      ["regionProv", "Región", "text", "opc"],
    ],
  },
  Cliente: {
    nombre: "cliente",
    campos: [
      ["nombreC", "Nombre"],
      ["telefonoC", "Teléfono", "tel", "opc"],
      ["direccionC", "Dirección", "text", "opc"],
    ],
  },
  tiposCafe: {
    nombre: "tipo de café",
    campos: [["descpTipoCafe", "Descripción"]],
  },
  presentacionVenta: {
    nombre: "presentación",
    campos: [
      ["descpPresVent", "Descripción"],
      ["gramos", "Gramos", "number"],
    ],
  },
  preciosVenta: {
    nombre: "precio",
    campos: [
      ["idTipoCafe", "Tipo de café", oTipos],
      ["idPresVent", "Presentación", oPres],
      ["costoVenta", "Precio de venta", "number"],
      ["descpPrecioVenta", "Descripción", "text", "opc"],
    ],
  },
  Reportes: {
    nombre: "reporte",
    campos: [
      ["nombreRep", "Nombre"],
      [
        "area",
        "Área",
        lista(["Arribos", "Producción", "Inventario", "Órdenes", "Ventas"]),
      ],
      ["periodo", "Mes", "month"],
    ],
  },
};
const boton = (acc, texto, id, t, clase = "") =>
  `<button class="${clase}" data-acc="${acc}" data-id="${id ?? ""}" data-t="${t || ""}">${texto}</button>`;
const tablaCrud = (t, cols, fila, extra = () => "") =>
  tabla(
    cols,
    D[t].map((f) => [
      ...fila(f),
      extra(f) +
        boton("editar", "Modificar", f[PK[t]], t) +
        " " +
        boton("borrar", "Eliminar", f[PK[t]], t, "rojo"),
    ]),
  );
function tabla(cols, filas) {
  const vis = filas.filter(
    (f) =>
      !buscar ||
      f.slice(0, -1).join(" ").toLowerCase().includes(buscar.toLowerCase()),
  );
  return `<div class="tabla"><table><thead><tr>${cols.map((c) => `<th>${c}</th>`).join("")}<th>Acción</th></tr></thead><tbody>${
    vis
      .map(
        (f) =>
          `<tr>${f.map((v, i) => `<td>${i < f.length - 1 ? esc(v) : v}</td>`).join("")}</tr>`,
      )
      .join("") ||
    `<tr><td colspan="${cols.length + 1}">No hay registros.</td></tr>`
  }</tbody></table></div>`;
}
const tarjetas = (l) =>
  `<div class="barra">${l.map(([t, v]) => `<div class="dato"><b>${esc(v)}</b><small>${esc(t)}</small></div>`).join("")}</div>`;
const nuevoBtn = (t, texto) => boton("nuevo", "＋ " + texto, "", t, "verde");

/* ---- Pantallas: devuelven [título, botón, contenido] ---- */
const PANTALLAS = {
  inicio: () => [
    "Bienvenido, " + rol,
    "",
    tarjetas([
      ["Lotes con existencia", D.lotes.filter((l) => stock(l.lote) > 0).length],
      ["Órdenes por vender", de("Ordenes", "estado", "Registrada").length],
      ["Rendimiento morteado", promedio("morteado")],
      ["Rendimiento tostado", promedio("tostado")],
    ]),
  ],
  arribos: () => [
    "Arribos de café",
    nuevoBtn("arribo", "Registrar arribo"),
    tabla(
      ["Arribo", "Fecha", "Proveedor", "Lotes", "Kilos", "Importe"],
      D.Arribos.map((a) => {
        const d = de("DetalleArribo", "idArribo", a.idArribo);
        return [
          a.idArribo,
          fecha(a.fechaArr),
          uno("Proveedores", a.idProv).nombreProv,
          d.map((x) => x.lote).join(", "),
          kg(d.reduce((s, x) => s + Number(x.kilos), 0)),
          dinero(d.reduce((s, x) => s + x.kilos * x.precioKg, 0)),
          boton("ver", "Consultar", a.idArribo, "arribo"),
        ];
      }),
    ),
  ],
  produccion: () => [
    "Producción",
    nuevoBtn("produccion", "Registrar proceso"),
    tarjetas([
      ["Rendimiento morteado", promedio("morteado")],
      ["Rendimiento tostado", promedio("tostado")],
    ]) +
      tabla(
        [
          "Folio",
          "Fecha",
          "Proceso",
          "Lote entrada",
          "Kg entrada",
          "Lote salida",
          "Kg salida",
          "Rendimiento",
        ],
        D.Produccion.map((p) => [
          p.idProd,
          fecha(p.fechaProd),
          p.proceso,
          p.loteEntrada,
          kg(p.kgEntrada),
          p.loteSalida,
          kg(p.kgSalida),
          rend(p),
          "",
        ]),
      ),
  ],
  inventario: () => [
    "Inventario",
    ["Gerente", "Almacenista"].includes(rol)
      ? nuevoBtn("ajuste", "Ajustar")
      : "",
    tabla(
      ["Lote", "Tipo de café", "Etapa", "Existencia"],
      D.lotes.map((l) => [
        l.lote,
        tipo(l.idTipoCafe),
        l.etapa,
        kg(stock(l.lote)),
        boton("ver", "Historial", l.lote, "lote"),
      ]),
    ),
  ],
  ordenes: () => [
    "Órdenes",
    nuevoBtn("orden", "Nueva orden"),
    tabla(
      ["Orden", "Cliente", "Registro", "Entrega", "Total", "Estado"],
      D.Ordenes.map((o) => [
        o.idOrden,
        cliente(o.idCliente),
        fecha(o.fechaReg),
        fecha(o.fechaEnt),
        dinero(totalOrden(o.idOrden)),
        o.estado,
        boton("ver", "Consultar", o.idOrden, "orden") +
          (o.estado === "Registrada"
            ? " " +
              boton("vender", "Vender", o.idOrden, "", "verde") +
              " " +
              boton("cancelar", "Cancelar", o.idOrden, "", "rojo")
            : ""),
      ]),
    ),
  ],
  ventas: () => [
    "Ventas",
    "",
    tabla(
      ["Venta", "Orden", "Cliente", "Fecha", "Total", "Estado"],
      D.Ventas.map((v) => [
        v.idVenta,
        v.idOrden,
        cliente(uno("Ordenes", v.idOrden).idCliente),
        fecha(v.fechaVenta),
        dinero(v.total),
        v.estado,
        v.estado === "Registrada"
          ? boton("devolver", "Devolver", v.idVenta, "", "rojo")
          : "",
      ]),
    ),
  ],
  clientes: () => [
    "Clientes",
    nuevoBtn("Cliente", "Añadir cliente"),
    tablaCrud("Cliente", ["Nombre", "Teléfono", "Dirección"], (f) => [
      f.nombreC,
      f.telefonoC,
      f.direccionC,
    ]),
  ],
  proveedores: () => [
    "Proveedores",
    nuevoBtn("Proveedores", "Añadir proveedor"),
    tablaCrud("Proveedores", ["Nombre", "Teléfono", "Región"], (f) => [
      f.nombreProv,
      f.telefonoProv,
      f.regionProv,
    ]),
  ],
  catalogos: () => [
    "Catálogos",
    "",
    `<h2>Tipos de café</h2>${nuevoBtn("tiposCafe", "Tipo de café")}${tablaCrud("tiposCafe", ["Tipo"], (f) => [f.descpTipoCafe])}
  <h2>Presentaciones</h2>${nuevoBtn("presentacionVenta", "Presentación")}${tablaCrud("presentacionVenta", ["Presentación", "Gramos"], (f) => [f.descpPresVent, f.gramos])}
  <h2>Precios de venta</h2>${nuevoBtn("preciosVenta", "Precio")}${tablaCrud("preciosVenta", ["Café", "Presentación", "Precio"], (f) => [tipo(f.idTipoCafe), pres(f.idPresVent), dinero(f.costoVenta)])}`,
  ],
  reportes: () => [
    "Reportes",
    nuevoBtn("Reportes", "Generar reporte"),
    tablaCrud(
      "Reportes",
      ["Nombre", "Área", "Mes"],
      (f) => [f.nombreRep, f.area, f.periodo],
      (f) => boton("bajar", "Descargar", f.idReporte, "", "verde") + " ",
    ),
  ],
};

function pintar() {
  const [titulo, btn, cont] = PANTALLAS[vista]();
  $("#raiz").innerHTML =
    `<div class="app"><aside><div class="logo">Hermes</div><nav aria-label="Secciones">${["inicio", ...ROLES[rol]].map((k) => `<button class="nav ${k === vista ? "on" : ""}" data-ir="${k}">${NOMBRE[k]}</button>`).join("")}</nav><button class="salir" data-acc="salir"><b>⇥</b>Cerrar sesión</button></aside>
  <main><header><h1>${esc(titulo)}</h1>${btn}</header><div class="cont">${vista === "inicio" || vista === "catalogos" ? "" : `<form class="filtros" id="filtros"><label>Buscar<input id="ftexto" value="${esc(buscar)}"></label><button>Consultar</button></form>`}${cont}</div></main></div>`;
  const f = $("#filtros");
  if (f)
    f.onsubmit = (e) => {
      e.preventDefault();
      buscar = $("#ftexto").value;
      pintar();
    };
}
async function recargar() {
  D = await DB.todo();
  pintar();
}

/* ---- Ventana con formulario ---- */
function control([n, etiqueta, t = "text", opc], valor = "") {
  const req = opc ? "" : "required";
  if (typeof t === "function")
    return `<label>${etiqueta}<select name="${n}" ${req}><option value="">Selecciona…</option>${t()
      .map(
        ([v, x]) =>
          `<option value="${esc(v)}" ${String(v) === String(valor) ? "selected" : ""}>${esc(x)}</option>`,
      )
      .join("")}</select></label>`;
  return `<label>${etiqueta}<input name="${n}" type="${t}" value="${esc(valor)}" ${t === "number" ? 'step="any"' : ""} ${req}></label>`;
}
function abrir(titulo, cuerpo, alGuardar, textoOk = "Guardar") {
  const d = $("#dlg");
  d.innerHTML = `<form id="fm"><div class="dt"><h2>${esc(titulo)}</h2><button type="button" class="x" data-acc="cerrar" aria-label="Cerrar">✕</button></div>${cuerpo}<p class="aviso" id="falla" role="alert"></p>
  <div class="fin"><button type="button" class="gris" data-acc="cerrar">${alGuardar ? "Cancelar" : "Cerrar"}</button>${alGuardar ? `<button class="verde" id="ok">${textoOk}</button>` : ""}</div></form>`;
  $("#fm").onsubmit = async (e) => {
    e.preventDefault();
    $("#ok").disabled = true;
    $("#falla").textContent = "";
    try {
      await alGuardar(e.target);
      d.close();
      await recargar();
    } catch (err) {
      $("#falla").textContent = err.message;
      $("#ok").disabled = false;
    }
  };
  d.showModal();
}
const valores = (campos, donde) =>
  Object.fromEntries(
    campos.map(([n, , t]) => {
      const v = donde.querySelector(`[name=${n}]`).value.trim();
      return [n, v === "" ? null : t === "number" ? Number(v) : v];
    }),
  );
/* Formulario con encabezado y varias líneas de detalle */
function maestroDetalle(titulo, cabeza, linea, alGuardar) {
  const bloque = () =>
    `<fieldset class="campos linea">${linea.map((c) => control(c)).join("")}<button type="button" class="gris" data-acc="quitar">Quitar</button></fieldset>`;
  abrir(
    titulo,
    `<div class="campos">${cabeza.map((c) => control(c, c[2] === "date" && !c[3] ? hoy() : "")).join("")}</div><div id="lineas">${bloque()}</div><button type="button" data-acc="linea">＋ Agregar café</button>`,
    (f) =>
      alGuardar(
        valores(cabeza, f),
        [...f.querySelectorAll(".linea")].map((l) => valores(linea, l)),
      ),
  );
  $("[data-acc=linea]").onclick = () =>
    $("#lineas").insertAdjacentHTML("beforeend", bloque());
}
const lotesCon = (filtro) =>
  op("lotes", nombreLote, (l) => stock(l.lote) > 0 && filtro(l));
const simple = (titulo, campos, guardar) =>
  abrir(
    titulo,
    `<div class="campos">${campos.map((c) => control(c, c[2] === "date" ? hoy() : "")).join("")}</div>`,
    (f) => guardar(valores(campos, f)),
  );

const NUEVO = {
  arribo: () =>
    maestroDetalle(
      "Registrar arribo",
      [
        ["p_prov", "Proveedor", op("Proveedores", (f) => f.nombreProv)],
        ["p_fecha", "Fecha", "date"],
        ["p_obs", "Observaciones", "text", "opc"],
      ],
      [
        ["idTipoCafe", "Tipo de café", oTipos],
        ["etapa", "Llega en", lista(["cereza", "pergamino", "verde"])],
        ["kilos", "Kilos", "number"],
        ["precioKg", "Precio por kg", "number"],
        ["fermentacion", "Fermentación", "text", "opc"],
        ["metodo", "Método", "text", "opc"],
      ],
      (c, l) => DB.funcion("crear_arribo", { ...c, p_lineas: l }),
    ),
  orden: () =>
    maestroDetalle(
      "Nueva orden",
      [
        ["p_cliente", "Cliente", op("Cliente", (f) => f.nombreC)],
        ["p_reg", "Fecha de registro", "date"],
        ["p_ent", "Fecha de entrega", "date", "opc"],
        ["p_envio", "Envío", "text", "opc"],
        ["p_obs", "Observaciones", "text", "opc"],
      ],
      [
        ["lote", "Café tostado", lotesCon((l) => l.etapa === "tostado")],
        ["idPresVent", "Presentación", oPres],
        ["cantidadPedida", "Cantidad (paquetes)", "number"],
      ],
      (c, l) => DB.funcion("crear_orden", { ...c, p_lineas: l }),
    ),
  produccion: () => {
    simple(
      "Registrar proceso",
      [
        ["p_proceso", "Proceso", lista(["morteado", "tostado"])],
        ["p_lote", "Lote de entrada", lotesCon((l) => l.etapa !== "tostado")],
        ["p_entrada", "Kg de entrada", "number"],
        ["p_salida", "Kg de salida", "number"],
        ["p_fecha", "Fecha", "date"],
      ],
      (v) => DB.funcion("crear_produccion", v),
    );
    /* los lotes disponibles dependen del proceso elegido */
    const p = $("#fm [name=p_proceso]"),
      l = $("#fm [name=p_lote]");
    p.onchange = () => {
      const ok = p.value === "tostado" ? ["verde"] : ["cereza", "pergamino"];
      l.innerHTML =
        '<option value="">Selecciona…</option>' +
        lotesCon((x) => ok.includes(x.etapa))()
          .map(([v, t]) => `<option value="${v}">${esc(t)}</option>`)
          .join("");
    };
  },
  ajuste: () =>
    simple(
      "Ajustar inventario",
      [
        ["p_lote", "Lote", op("lotes", nombreLote)],
        ["p_kilos", "Kilos (negativo si faltan)", "number"],
        ["p_motivo", "Motivo"],
      ],
      (v) => DB.funcion("ajustar", v),
    ),
};
const VER = {
  arribo: (id) => [
    `Arribo ${id}`,
    ["Lote", "Café", "Kilos", "Precio/kg", "Fermentación", "Método"],
    de("DetalleArribo", "idArribo", id).map((d) => [
      d.lote,
      tipo(uno("lotes", d.lote).idTipoCafe),
      kg(d.kilos),
      dinero(d.precioKg),
      d.fermentacion,
      d.metodo,
    ]),
  ],
  orden: (id) => [
    `Orden ${id} · ${uno("Ordenes", id).envio || "sin envío"} · ${uno("Ordenes", id).obserOrden || ""}`,
    ["Café", "Lote", "Presentación", "Cantidad", "Precio"],
    de("DetalleOrden", "idOrden", id).map((d) => [
      tipo(d.idTipoCafe),
      d.lote,
      pres(d.idPresVent),
      d.cantidadPedida,
      dinero(d.precioUnit),
    ]),
  ],
  lote: (id) => [
    `Historial del lote ${id}`,
    ["Fecha", "Kilos", "Motivo"],
    de("Bitacora", "lote", id).map((b) => [
      fecha(b.fecha),
      kg(b.kilos),
      b.motivo,
    ]),
  ],
};

function descargar(r) {
  const enMes = (t, c) =>
    D[t].filter((f) => String(f[c]).startsWith(r.periodo));
  const filas = {
    Arribos: () => [
      ["Arribo", "Fecha", "Lote", "Kilos", "PrecioKg"],
      ...enMes("Arribos", "fechaArr").flatMap((a) =>
        de("DetalleArribo", "idArribo", a.idArribo).map((d) => [
          a.idArribo,
          a.fechaArr,
          d.lote,
          d.kilos,
          d.precioKg,
        ]),
      ),
    ],
    Producción: () => [
      ["Folio", "Fecha", "Proceso", "KgEntrada", "KgSalida", "Rendimiento"],
      ...enMes("Produccion", "fechaProd").map((p) => [
        p.idProd,
        p.fechaProd,
        p.proceso,
        p.kgEntrada,
        p.kgSalida,
        rend(p),
      ]),
    ],
    Inventario: () => [
      ["Fecha", "Lote", "Kilos", "Motivo"],
      ...enMes("Bitacora", "fecha").map((b) => [
        String(b.fecha).slice(0, 10),
        b.lote,
        b.kilos,
        b.motivo,
      ]),
    ],
    Órdenes: () => [
      ["Orden", "Fecha", "Cliente", "Estado", "Total"],
      ...enMes("Ordenes", "fechaReg").map((o) => [
        o.idOrden,
        o.fechaReg,
        cliente(o.idCliente),
        o.estado,
        totalOrden(o.idOrden),
      ]),
    ],
    Ventas: () => [
      ["Venta", "Fecha", "Orden", "Estado", "Total"],
      ...enMes("Ventas", "fechaVenta").map((v) => [
        v.idVenta,
        v.fechaVenta,
        v.idOrden,
        v.estado,
        v.total,
      ]),
    ],
  }[r.area]();
  /* el apóstrofo evita que Excel interprete texto como fórmula */
  const celda = (v) => {
    let s = String(v ?? "");
    if (typeof v === "string" && /^[=+\-@]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      ["\ufeff" + filas.map((f) => f.map(celda).join(",")).join("\r\n")],
      { type: "text/csv" },
    ),
  );
  a.download = r.nombreRep + ".csv";
  a.click();
}

document.addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const { ir: destino, acc, t } = b.dataset,
    id = Number(b.dataset.id) || null;
  if (destino) ir(destino);
  else if (acc === "salir") {
    await DB.salir();
    entrar(null);
    ir("index");
  } else if (acc === "cerrar") $("#dlg").close();
  else if (acc === "quitar") {
    if (document.querySelectorAll(".linea").length > 1)
      b.closest(".linea").remove();
  } else if (acc === "nuevo" && NUEVO[t]) NUEVO[t]();
  else if (acc === "nuevo" || acc === "editar") {
    const c = CRUD[t],
      f = id ? uno(t, id) : {};
    abrir(
      (id ? "Modificar " : "Añadir ") + c.nombre,
      `<div class="campos">${c.campos.map((x) => control(x, f[x[0]] ?? "")).join("")}</div>`,
      (fm) =>
        DB.guardar(
          t,
          id,
          valores(
            c.campos.map(([n, l, tp]) => [
              n,
              l,
              typeof tp === "function" && n.startsWith("id") ? "number" : tp,
            ]),
            fm,
          ),
        ),
    );
  } else if (acc === "borrar")
    abrir(
      "Eliminar " + CRUD[t].nombre,
      '<p class="aviso">¿Seguro que quieres eliminar este registro?</p>',
      () => DB.borrar(t, id),
      "Eliminar",
    );
  else if (acc === "ver") {
    const [titulo, cols, filas] = VER[t](id);
    abrir(
      titulo,
      `<div class="tabla"><table><thead><tr>${cols.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${filas.map((f) => `<tr>${f.map((v) => `<td>${esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`,
    );
  } else if (acc === "vender")
    simple("Vender orden " + id, [["p_fecha", "Fecha de venta", "date"]], (v) =>
      DB.funcion("vender", { p_orden: id, ...v }),
    );
  else if (acc === "cancelar")
    abrir(
      "Cancelar orden " + id,
      '<p class="aviso">¿Seguro que quieres cancelarla?</p>',
      () => DB.funcion("cancelar_orden", { p_orden: id }),
      "Cancelar orden",
    );
  else if (acc === "devolver")
    abrir(
      "Devolver venta " + id,
      '<p class="aviso">El café regresa al inventario. ¿Continuar?</p>',
      () => DB.funcion("devolver", { p_venta: id }),
      "Devolver",
    );
  else if (acc === "bajar") descargar(uno("Reportes", id));
});

const login = $("#login");
if (login) {
  if (!DEMO) $(".demo").hidden = true;
  login.onsubmit = async (e) => {
    e.preventDefault();
    $("#error").textContent = "";
    try {
      entrar(await DB.entrar($("#emp").value.trim(), $("#pass").value));
      ir("inicio");
    } catch (err) {
      $("#error").textContent = err.message;
    }
  };
} else
  (async () => {
    try {
      if (!rol || !(await DB.haySesion())) return ir("index");
      if (vista !== "inicio" && !ROLES[rol].includes(vista))
        return ir("inicio");
      await recargar();
    } catch (err) {
      $("#raiz").innerHTML =
        `<p class="aviso">No se pudieron cargar los datos: ${esc(err.message)}</p>`;
    }
  })();
