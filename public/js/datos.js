const $ = (s) => document.querySelector(s);
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const hoy = () => new Date().toLocaleDateString("en-CA");
/* Llave primaria de cada tabla */
const PK = {
  Proveedores: "idProv",
  Cliente: "idCliente",
  tiposCafe: "idTipoCafe",
  presentacionVenta: "idPresVent",
  preciosVenta: "idPrecio",
  lotes: "lote",
  Arribos: "idArribo",
  DetalleArribo: "idDetalleArr",
  Produccion: "idProd",
  Ordenes: "idOrden",
  DetalleOrden: "idDetalleOrden",
  Ventas: "idVenta",
  Bitacora: "idBitacora",
  Reportes: "idReporte",
};
