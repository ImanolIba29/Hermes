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
  const g = leer("localStorage", "hermes-" + k);
  if (g)
    try {
      M[k].datos = JSON.parse(g);
    } catch (e) {}
}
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
  let lado, main;
  if (!m) {
    lado =
      `<button class="nav on" data-ir="inicio">🏠 Inicio</button>` +
      permitidos
        .map(
          (k) =>
            `<button class="nav" data-ir="${k}">${M[k].icono} ${M[k].nombre}</button>`,
        )
        .join("");
    main = `<header><h1>Bienvenido, ${rol}</h1></header><div class="cont tiles">${permitidos.map((k) => `<button class="tile" data-ir="${k}" style="background:${M[k].color}"><i>${M[k].icono}</i><span>${M[k].nombre}</span></button>`).join("")}</div>`;
  } else {
    const opciones = m.campos.find(
      (c) =>
        Array.isArray(c[1]) &&
        (c[0] === "Estado" || c[0] === "Área" || c[0] === "Tipo"),
    );
    const conFecha = m.campos.some((c) => c[1] === "date");
    lado = `<form class="filtros" id="filtros"><strong>⏳ ${m.filtro}</strong>
   <input id="ftexto" aria-label="Buscar" placeholder="${vista === "proveedores" ? "Nombre o región" : "Buscar " + m.cols[0]}" value="${esc(filtro.texto)}">
   ${opciones ? `<select id="fopcion" aria-label="${opciones[0]}"><option value="">${opciones[0]}: todos</option>${opciones[1].map((o) => `<option ${o === filtro.opcion ? "selected" : ""}>${o}</option>`).join("")}</select>` : ""}
   ${conFecha ? `<label>Desde<input type="date" id="fdesde" value="${esc(filtro.desde)}"></label><label>Hasta<input type="date" id="fhasta" value="${esc(filtro.hasta)}"></label>` : ""}
   <button>🔍 Consultar</button></form>`;
    const boton = `<button class="verde" data-acc="nuevo">＋ ${m.nuevo}</button>`;
    const lista = filas();
    const colores = ["#66d01c", "#ff525c", "#1fb0ff"];
    let cuerpo;
    if (vista === "proveedores")
      cuerpo = `<h3>Lista de Proveedores</h3>${lista.map(([d, i]) => `<div class="prov"><i>👤</i><span>${esc(d[0])}</span><span>Teléfono: ${esc(d[3])}</span>${acciones(i)}</div>`).join("") || "<p>No hay resultados.</p>"}`;
    else
      cuerpo = `<div class="pag">1 de 1 páginas</div><div class="tabla"><table><thead><tr>${m.cols.map((c) => `<th>${c}</th>`).join("")}<th>Acción</th></tr></thead><tbody>
   ${lista.map(([d, i]) => `<tr>${d.map((v, j) => `<td>${m.cols[j] === "Estado" ? `<span class="estado" style="color:${COLOR[v] || "#fff"}">${esc(v)}</span>` : esc(fecha(v))}</td>`).join("")}<td>${acciones(i)}</td></tr>`).join("") || `<tr><td colspan="${m.cols.length + 1}">No hay resultados.</td></tr>`}
   </tbody></table></div><div class="paginas"><span>1</span></div>`;
    main = `<header><button class="volver" data-ir="inicio" aria-label="Regresar">←</button><h1>${m.titulo}</h1>${m.stats ? "" : boton}</header><div class="cont">
   ${m.stats ? `<div class="barra">${m.stats.map((s, i) => `<div class="dato"><b style="color:${colores[i]}">${s[0]}</b><small>${s[1]}</small></div>`).join("")}${boton}</div>` : ""}${cuerpo}</div>`;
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
  let cuerpo;
  if (acc === "borrar")
    cuerpo = `<p class="aviso">¿Quieres ${titulos[1].toLowerCase()} ${esc(d[0])}?</p><div class="campos"><label class="ancho">Motivo<input name="motivo" placeholder="Escribe el motivo"></label></div>`;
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
    if (acc === "borrar") m.datos.splice(i, 1);
    else {
      const fila = m.campos.map((_, j) => e.target.elements["c" + j].value);
      acc === "nuevo" ? m.datos.push(fila) : (m.datos[i] = fila);
    }
    guardar("localStorage", "hermes-" + vista, JSON.stringify(m.datos));
    dlg.close();
    pintar();
  };
  dlg.showModal();
}

document.addEventListener("click", (e) => {
  document.querySelectorAll("details[open]").forEach((x) => {
    if (!x.contains(e.target)) x.open = false;
  });
  const b = e.target.closest("button");
  if (!b) return;
  const { rol: r, ir: destino, acc, i } = b.dataset;
  if (r) {
    entrar(r);
    ir("inicio");
  } else if (destino) ir(destino);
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
