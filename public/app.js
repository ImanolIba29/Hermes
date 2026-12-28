const ROLES = {
  Gerente: [
    "produccion",
    "reportes",
    "ventas",
    "inventario",
    "ordenes",
    "proveedores",
  ],
  Vendedor: ["ordenes", "ventas"],
  Almacenista: ["inventario", "proveedores"],
  "Maestro Tostador": ["produccion"],
};
const COLOR = {
  Completado: "#5ed31a",
  Registrado: "#5ed31a",
  Faltante: "#ff7b80",
  Devuelto: "#ff4a55",
  Cancelado: "#ff7b80",
  "En proceso": "#7db8ff",
  Vendido: "#2fb4ff",
  "Sin Asignar": "#ffc21a",
};

/* El rol y los cambios se guardan en el navegador para conservarlos entre páginas */
const leer = (a, k) => {
  try {
    return window[a].getItem(k);
  } catch (e) {
    return null;
  }
};
const guardar = (a, k, v) => {
  try {
    window[a].setItem(k, v);
  } catch (e) {}
};
const vista = document.body.dataset.vista;
let rol =
    leer("sessionStorage", "hermes-rol") || window.name.replace("hermes:", ""),
  filtro = {};
if (!ROLES[rol]) rol = null;
for (const k in M) {
  const g = leer("localStorage", "hermes2-" + k);
  if (g)
    try {
      M[k].datos = JSON.parse(g);
    } catch (e) {}
}
const EMPLEADOS = {
  10001: "Gerente",
  10002: "Vendedor",
  10003: "Almacenista",
  10004: "Maestro Tostador",
};
const ir = (p) => {
  location.href = p + ".html";
};
function entrar(r) {
  rol = r;
  window.name = r ? "hermes:" + r : "";
  guardar("sessionStorage", "hermes-rol", r || "");
}
const fecha = (v) =>
  /^\d{4}-\d\d-\d\d$/.test(v) ? v.split("-").reverse().join("/") : v;

const con = (v) => (d) => d.filter((f) => f.includes(v)).length;
const kilos = (v) => (d) =>
  +d
    .filter((f) => f[1] === v)
    .reduce((s, f) => s + (parseFloat(f[3]) || 0), 0)
    .toFixed(2) + " kg";
const RESUMEN = {
  produccion: VARIEDAD.map((v) => ["Producción de " + v, kilos(v)]),
  ordenes: [
    ["Órdenes registradas", con("Registrado")],
    ["Órdenes canceladas", con("Cancelado")],
  ],
  ventas: [
    ["Ventas registradas", con("Registrado")],
    ["Devoluciones", con("Devuelto")],
  ],
  inventario: [["Lotes en inventario", (d) => d.length]],
  reportes: [["Reportes", (d) => d.length]],
  proveedores: [["Proveedores", (d) => d.length]],
};

function filas() {
  const m = M[vista];
  return m.datos
    .map((d, i) => [d, i])
    .filter(([d]) => {
      const iFecha = m.campos.findIndex((c) => c[1] === "date");
      return (
        (!filtro.texto ||
          d.join(" ").toLowerCase().includes(filtro.texto.toLowerCase())) &&
        (!filtro.opcion || d.includes(filtro.opcion)) &&
        (!filtro.desde || iFecha < 0 || d[iFecha] >= filtro.desde) &&
        (!filtro.hasta || iFecha < 0 || d[iFecha] <= filtro.hasta)
      );
    });
}
const acciones = (
  i,
) => `<details><summary>Acciones ◂</summary><div class="menu">
 <button data-acc="ver" data-i="${i}">Consultar</button><button data-acc="editar" data-i="${i}">Modificar</button>
 <button data-acc="borrar" data-i="${i}">${["ordenes", "produccion"].includes(vista) ? "Cancelar" : vista === "ventas" ? "Devolver" : "Eliminar"}</button>
 ${vista === "reportes" ? `<button data-acc="bajar" data-i="${i}">Descargar</button>` : ""}</div></details>`;

function pintar() {
  const m = M[vista],
    permitidos = ROLES[rol];
  const lado = `<nav aria-label="Secciones">${["inicio", ...permitidos].map((k) => `<button class="nav ${k === vista ? "on" : ""}" data-ir="${k}">${k === "inicio" ? "🏠 Inicio" : M[k].icono + " " + M[k].nombre}</button>`).join("")}</nav>`;
  let main;
  if (!m) {
    const tarjetas = permitidos.flatMap((k) =>
      (RESUMEN[k] || []).map(
        ([texto, contar]) =>
          `<button class="dato" data-ir="${k}"><b>${contar(M[k].datos)}</b><small>${texto}</small></button>`,
      ),
    );
    main = `<header><h1>Bienvenido, ${rol}</h1></header><div class="cont"><h2>Resumen</h2><div class="barra">${tarjetas.join("")}</div></div>`;
  } else {
    const opciones = m.campos.find(
      (c) =>
        Array.isArray(c[1]) &&
        (c[0] === "Estado" || c[0] === "Área" || c[0] === "Tipo"),
    );
    const conFecha = m.campos.some((c) => c[1] === "date");
    const filtros = `<form class="filtros" id="filtros" aria-label="${m.filtro}">
   <label>Buscar<input id="ftexto" placeholder="${vista === "proveedores" ? "Nombre o región" : m.cols[0]}" value="${esc(filtro.texto)}"></label>
   ${opciones ? `<label>${opciones[0]}<select id="fopcion"><option value="">Todos</option>${opciones[1].map((o) => `<option ${o === filtro.opcion ? "selected" : ""}>${o}</option>`).join("")}</select></label>` : ""}
   ${conFecha ? `<label>Desde<input type="date" id="fdesde" value="${esc(filtro.desde)}"></label><label>Hasta<input type="date" id="fhasta" value="${esc(filtro.hasta)}"></label>` : ""}
   <button>Consultar</button></form>`;
    const boton = `<button class="verde" data-acc="nuevo">＋ ${m.nuevo}</button>`;
    const lista = filas();
    let cuerpo;
    if (vista === "proveedores")
      cuerpo = `<h3>Lista de Proveedores</h3>${lista.map(([d, i]) => `<div class="prov"><i>👤</i><span>${esc(d[0])}</span><span>Teléfono: ${esc(d[3])}</span>${acciones(i)}</div>`).join("") || "<p>No hay resultados.</p>"}`;
    else
      cuerpo = `<div class="pag">Página 1 de 1</div><div class="tabla"><table><thead><tr>${m.cols.map((c) => `<th>${c}</th>`).join("")}<th>Acción</th></tr></thead><tbody>
   ${lista.map(([d, i]) => `<tr>${d.map((v, j) => `<td>${m.cols[j] === "Estado" ? `<span class="estado" style="color:${COLOR[v] || "#fff"}">${esc(v)}</span>` : esc(fecha(v))}</td>`).join("")}<td>${acciones(i)}</td></tr>`).join("") || `<tr><td colspan="${m.cols.length + 1}">No hay resultados.</td></tr>`}
   </tbody></table></div><div class="paginas"><span>1</span></div>`;
    main = `<header><h1>${m.titulo}</h1>${boton}</header><div class="cont">
   ${RESUMEN[vista] ? `<div class="barra">${RESUMEN[vista].map(([texto, contar]) => `<div class="dato"><b>${contar(m.datos)}</b><small>${texto}</small></div>`).join("")}</div>` : ""}${filtros}${cuerpo}</div>`;
  }
  $("#raiz").innerHTML =
    `<div class="app"><aside><div class="logo">Hermes</div>${lado}<button class="salir" data-acc="salir"><b>⇥</b>Cerrar sesión</button></aside><main>${main}</main></div>`;
  const f = $("#filtros");
  if (f)
    f.onsubmit = (e) => {
      e.preventDefault();
      filtro = {
        texto: $("#ftexto").value,
        opcion: $("#fopcion")?.value,
        desde: $("#fdesde")?.value,
        hasta: $("#fhasta")?.value,
      };
      pintar();
    };
}

function ventana(acc, i) {
  const m = M[vista],
    d = i >= 0 ? m.datos[i] : [],
    dlg = $("#dlg");
  const sing = {
    produccion: "producción",
    reportes: "reporte",
    ventas: "venta",
    inventario: "lote",
    ordenes: "orden",
    proveedores: "proveedor",
  }[vista];
  const titulos = {
    nuevo: ["＋", m.nuevo],
    ver: ["🔍", "Consultar " + sing],
    editar: ["✏️", "Modificar " + sing],
    borrar: [
      "⟳",
      (vista === "ordenes" || vista === "produccion"
        ? "Cancelar "
        : vista === "ventas"
          ? "Devolver "
          : "Eliminar ") + sing,
    ],
  }[acc];
  const art = {
    produccion: "la",
    reportes: "el",
    ventas: "la",
    inventario: "el",
    ordenes: "la",
    proveedores: "el",
  }[vista];
  let cuerpo;
  if (acc === "borrar")
    cuerpo = `<p class="aviso">¿Quieres ${titulos[1].split(" ")[0].toLowerCase()} ${art} ${sing} ${esc(d[0])}?</p><div class="campos"><label class="ancho">Motivo<input name="motivo" placeholder="Escribe el motivo"></label></div>`;
  else
    cuerpo = `<div class="campos">${m.campos
      .map(([n, t], j) => {
        const dis = acc === "ver" ? "disabled" : "",
          req = j < 2 ? "required" : "";
        const ctl = Array.isArray(t)
          ? `<select name="c${j}" ${dis}>${t.map((o) => `<option ${o === d[j] ? "selected" : ""}>${o}</option>`).join("")}</select>`
          : `<input name="c${j}" type="${t || "text"}" value="${esc(d[j])}" ${dis} ${req}>`;
        return `<label class="${n === "Descripción" ? "ancho" : ""}">${n}${req && acc !== "ver" ? " *" : ""}${ctl}</label>`;
      })
      .join("")}</div>`;
  dlg.innerHTML = `<form id="fm"><div class="dt"><i>${titulos[0]}</i><h2>${titulos[1]}</h2><button type="button" class="x" data-acc="cerrar" aria-label="Cerrar">✕</button></div>${cuerpo}
  <div class="fin">${acc === "ver" ? '<button type="button" class="gris" data-acc="cerrar">Cerrar</button>' : `<button type="button" class="gris" data-acc="cerrar">${acc === "borrar" ? "Volver" : "Cancelar"}</button><button class="${acc === "borrar" ? "rojo" : "verde"}">${acc === "borrar" ? "Confirmar" : "Guardar"}</button>`}</div></form>`;
  $("#fm").onsubmit = (e) => {
    e.preventDefault();
    if (acc === "borrar") {
      /* Cancelar una orden o devolver una venta cambia su estado; lo demás se elimina */
      const estado = { ordenes: "Cancelado", ventas: "Devuelto" }[vista];
      if (estado) m.datos[i][3] = estado;
      else m.datos.splice(i, 1);
    } else {
      const fila = m.campos.map((_, j) => e.target.elements["c" + j].value);
      acc === "nuevo" ? m.datos.push(fila) : (m.datos[i] = fila);
    }
    guardar("localStorage", "hermes2-" + vista, JSON.stringify(m.datos));
    dlg.close();
    pintar();
  };
  dlg.showModal();
}

const f = $("#login");
if (f)
  f.onsubmit = (e) => {
    e.preventDefault();
    const r = EMPLEADOS[$("#emp").value.trim()];
    if (!r) {
      $("#error").textContent = "No encontramos ese número de empleado.";
      return;
    }
    entrar(r);
    ir("inicio");
  };

document.addEventListener("click", (e) => {
  document.querySelectorAll("details[open]").forEach((x) => {
    if (!x.contains(e.target)) x.open = false;
  });
  const b = e.target.closest("button");
  if (!b) return;
  const { ir: destino, acc, i } = b.dataset;
  if (destino) ir(destino);
  else if (acc === "salir") {
    entrar(null);
    ir("index");
  } else if (acc === "cerrar") $("#dlg").close();
  else if (acc === "bajar") {
    const d = M.reportes.datos[i];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([d.join("\n")], { type: "text/plain" }),
    );
    a.download = d[0] + ".txt";
    a.click();
  } else if (acc) ventana(acc, i === undefined ? -1 : +i);
});
/* Arranque: cada página revisa el rol antes de mostrarse */
if (vista !== "login") {
  if (!rol) ir("index");
  else if (vista !== "inicio" && !ROLES[rol].includes(vista)) ir("inicio");
  else pintar();
}
