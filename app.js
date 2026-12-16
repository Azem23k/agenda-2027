"use strict";
// El calendario va de diciembre de 2026 a diciembre de 2027: el mes 0 es diciembre de 2026.
const INICIO = [2026, 11];
const MESES = ["diciembre","enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
const SEMANA = ["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];
const COLORES = ["rojo","naranja","amarillo","verde","turquesa","azul","morado","rosa"];
const TONO_MES = ["turquesa","azul","rosa","verde","naranja","morado","amarillo","turquesa","rojo","naranja","morado","azul","rojo"];
const $ = id => document.getElementById(id);
const crear = (tag, clase, ...hijos) => { const e = document.createElement(tag); if (clase) e.className = clase; e.append(...hijos.filter(h => h != null && h !== "")); return e; };
const may = t => t[0].toUpperCase() + t.slice(1);
const icono = n => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), u = document.createElementNS("http://www.w3.org/2000/svg", "use"); u.setAttribute("href", "#i-" + n); s.append(u); return s; };
const fechaDe = (m, d) => new Date(INICIO[0], INICIO[1] + m, d);
const texto = f => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`;
const clave = (m, d) => texto(fechaDe(m, d));
const partes = k => { const [a, m, d] = k.split("-").map(Number); return { m: (a - INICIO[0]) * 12 + m - 1 - INICIO[1], d, w: new Date(a, m - 1, d).getDay() }; };
const diasDe = m => fechaDe(m + 1, 0).getDate();
const mesAnio = m => MESES[m] + (m === 0 ? " 2026" : "");   // distingue los dos diciembres
const TODOS = MESES.flatMap((_, m) => Array.from({ length: diasDe(m) }, (_, i) => clave(m, i + 1)));
const DESFASE = partes(TODOS[0]).w;
const SEMANAS = []; TODOS.forEach((k, i) => (SEMANAS[Math.floor((i + DESFASE) / 7)] ||= []).push(k));
const calcularHoy = () => { const k = texto(new Date()); return TODOS.includes(k) ? k : ""; };
const hora12 = h => { if (!h) return ""; const [H, M] = h.split(":"); return `${H % 12 || 12}:${M} ${H < 12 ? "a.m." : "p.m."}`; };

/* ---------- Datos ----------
   dias/{fecha}: { color, eventos: { id: {titulo, hora, con} | null }, nota }
   "nota" es de la primera versión; se muestra como una anotación más.
   dias/planes: los planes sin fecha, { eventos: { id: {titulo, detalle, color, hecho} | null } }.
   Van en la misma colección para que los protejan las mismas reglas de Firestore. */
const PLANES = "planes";
/* dias/notas: apuntes libres, con la misma forma que los planes. */
const NOTAS = "notas";
let datos = {}, almacen = null, hoy = calcularHoy();
let vista = "semana";
let foco = hoy || TODOS[0];        // día que define la semana y el mes visibles
const colorDe = k => { const c = (datos[k] || {}).color; return COLORES.includes(c) ? c : ""; };
function eventosDe(k) {
  const v = datos[k] || {}, ev = { ...v.eventos };
  if (v.nota && v.nota.trim() && !("nota" in ev)) ev.nota = { titulo: v.nota };
  return Object.entries(ev).filter(([, e]) => e)
    .map(([id, e]) => ({ id, titulo: e.titulo || "", hora: e.hora || "", con: e.con || "", color: COLORES.includes(e.color) ? e.color : "", detalle: e.detalle || "", hecho: !!e.hecho }))
    .sort((a, b) => (a.hora || "99").localeCompare(b.hora || "99") || a.id.localeCompare(b.id));
}
let conFechas = true; try { conFechas = localStorage.getItem("agenda-fechas") !== "no"; } catch {}
const fechasDe = k => conFechas && window.FECHAS[k] || [];
const textoFechas = k => fechasDe(k).map(f => f.nombre + (f.descanso ? " (descanso oficial)" : "")).join(" y ");
const coloresDe = k => [...new Set([colorDe(k), ...eventosDe(k).map(e => e.color)])].filter(Boolean);
/* Pinta una esfera o una franja; con varios colores, los difumina entre sí */
function pintar(el, cols, tipo) {
  if (!cols.length) return el;
  el.classList.add(tipo, "t-" + cols[0]);
  if (cols.length === 1) return el;
  const v = (c, t) => `var(--${c}-${t})`, n = Math.min(cols.length, tipo === "esfera" ? 4 : 8), cs = cols.slice(0, n);
  if (tipo === "esfera") {
    const manchas = cs.map((c, i) => { const g = Math.PI * (2 * i / n - .78); return `radial-gradient(circle at ${50 + 40 * Math.cos(g)}% ${50 + 40 * Math.sin(g)}%,${v(c, "b")} 8%,transparent ${n === 2 ? 78 : 62}%)`; });
    el.style.background = [`radial-gradient(circle at 30% 20%,#ffffff8c,transparent 42%)`, ...manchas, v(cs[0], "c")].join();
    el.style.boxShadow = cs.map((c, i) => `${(i ? 1 : -1) * 3}px 3px 12px color-mix(in srgb,${v(c, "b")} 34%,transparent)`).slice(0, 2).join();
  } else {
    const luz = cs.map((c, i) => `radial-gradient(${90 / n}% 120% at ${(i + .3) / n * 100}% ${i % 2 ? 100 : 0}%,${v(c, "a")},transparent 80%)`);
    el.style.background = [...luz, `linear-gradient(98deg in oklab,${cs.flatMap((c, i) => [`${v(c, "b")} ${(i + .5) / n * 100}%`, ...(i < n - 1 ? [`color-mix(in oklab,${v(c, "a")},${v(cs[i + 1], "a")}) ${(i + 1) / n * 100}%`] : [])]).join()})`].join();
  }
  return el;
}
const fusionar = (v = {}, c) => ({ ...v, ...c, ...(c.eventos && { eventos: { ...v.eventos, ...c.eventos } }) });
const nombreDia = k => { const { m, d, w } = partes(k); return `${SEMANA[w]} ${d} de ${m === 0 ? "diciembre de 2026" : MESES[m]}`; };

/* ---------- Vistas ---------- */
function verItems(k, max) {
  const ev = eventosDe(k), caja = crear("span", "items"), varios = coloresDe(k).length > 1;
  ev.slice(0, max).forEach(e => {
    const det = [hora12(e.hora), e.con && "con " + e.con].filter(Boolean).join(", ");
    caja.append(crear("span", "item", crear("b", "", varios && e.color ? pintar(crear("i", "mota"), [e.color], "esfera") : "", e.titulo || "Sin título"), det && crear("small", "", det)));
  });
  if (ev.length > max) caja.append(crear("span", "item", crear("small", "", `y ${ev.length - max} más`)));
  return caja;
}
const etiqueta = k => [nombreDia(k), k === hoy && "hoy", textoFechas(k), coloresDe(k).join(" y "), ...eventosDe(k).map(e => `${hora12(e.hora)} ${e.titulo}`.trim())].filter(Boolean).join(", ");
function verSemana() {
  const caja = crear("div", "semana");
  SEMANAS.find(s => s.includes(foco)).forEach(k => {
    const { m, d, w } = partes(k), hay = eventosDe(k).length;
    const b = crear("button", `franja ${["", "med", "der"][w % 3]} ${hay ? "con" : ""}`,
      crear("span", "num", crear("b", "", d), crear("i", "", MESES[m].slice(0, 3))),
      crear("span", "que", crear("span", "dia-nombre", may(SEMANA[w]), k === hoy && crear("span", "hoy-chip", "Hoy") || ""),
        fechasDe(k).length ? crear("span", "festivo", textoFechas(k)) : "",
        hay ? verItems(k, 4) : ""));
    pintar(b, coloresDe(k), "lleno");
    b.dataset.dia = k; b.setAttribute("aria-label", etiqueta(k)); caja.append(b);
  });
  return caja;
}
function rejilla(m) {
  const g = crear("div", "dias");
  for (let d = 1; d <= diasDe(m); d++) {
    const k = clave(m, d);
    const b = crear("button", `d ${k === hoy ? "hoy" : ""} ${eventosDe(k).length ? "con" : ""} ${fechasDe(k).length ? "fiesta" : ""}`, d);
    pintar(b, coloresDe(k), "esfera");
    if (d === 1) b.style.gridColumnStart = partes(k).w + 1;
    b.dataset.dia = k; b.setAttribute("aria-label", etiqueta(k)); g.append(b);
  }
  const s = crear("div", "sem", ...SEMANA.map(n => crear("span", "", n[0].toUpperCase() + n[1])));
  s.setAttribute("aria-hidden", "true");
  return [s, g];
}
function verMes() {
  const { m } = partes(foco), lista = crear("ul");
  for (let d = 1; d <= diasDe(m); d++) {
    const k = clave(m, d);
    if (!eventosDe(k).length) continue;
    const wd = crear("span", "wd", may(SEMANA[partes(k).w]));
    const b = crear("button", "", crear("span", "cuando", MESES[m].slice(0, 3), crear("b", "", d)), crear("span", "", wd, verItems(k, 99)));
    if (k === hoy) wd.append(crear("span", "hoy-chip", "Hoy"));
    b.dataset.dia = k; lista.append(crear("li", "", b));
  }
  const gig = crear("div", "gigante", MESES[m]); gig.setAttribute("aria-hidden", "true");
  const cartel = crear("section", `cartel t-${TONO_MES[m]}`, gig, crear("h2", "", "Agenda del mes"),
    lista.children.length ? lista : crear("p", "", `Todavía no hay nada en ${mesAnio(m)}. Toca un día del calendario para anotar algo.`));
  const fiestas = TODOS.filter(k => partes(k).m === m && fechasDe(k).length).map(k => {
    const b = crear("button", "", crear("b", "", partes(k).d), crear("span", "", ...fechasDe(k).map(f => crear("span", "", f.nombre, f.descanso ? crear("small", "", "Descanso oficial") : ""))));
    b.dataset.dia = k; b.setAttribute("aria-label", etiqueta(k)); return crear("li", "", b);
  });
  return crear("div", "mes", crear("div", "columna", crear("section", "cal", ...rejilla(m)),
    fiestas.length ? crear("section", "fiestas", crear("h2", "", "Fechas especiales"), crear("ul", "", ...fiestas)) : ""), cartel);
}
function verAnio() {
  return crear("div", "anio", ...MESES.map((n, m) => {
    let total = 0; for (let d = 1; d <= diasDe(m); d++) total += eventosDe(clave(m, d)).length;
    const b = crear("button", "", crear("span", "", may(mesAnio(m))), total ? crear("span", "puntos", total) : "");
    b.setAttribute("aria-label", `Abrir ${mesAnio(m)}` + (total ? `, ${total} anotaciones` : ""));
    b.onclick = () => { foco = clave(m, 1); irA("mes"); };
    return crear("section", "mini", crear("h2", "", b), ...rejilla(m));
  }));
}
function verPlanes() {
  const todos = eventosDe(PLANES), faltan = todos.filter(p => !p.hecho), hechos = todos.filter(p => p.hecho), caja = crear("div");
  if (faltan.length) caja.append(crear("div", "planes", ...faltan.map(p => {
    const b = crear("button", "plan", crear("b", "", p.titulo || "Sin título"), p.detalle && crear("small", "", p.detalle),
      crear("span", "bola-caja", pintar(crear("span", "bola"), [p.color || "naranja"], "esfera")));
    b.onclick = () => abrirPlan(p); return b;
  })));
  else {
    const b = crear("button", "principal", "Agregar un plan"); b.onclick = () => abrirPlan();
    caja.append(crear("div", "sin-planes", pintar(crear("div"), ["rosa", "naranja", "morado"], "esfera"),
      crear("p", "", hechos.length ? "No queda nada pendiente. ¿Qué sigue?" : "Aquí van las cosas que quieren hacer y todavía no tienen fecha: un viaje, un restaurante, una película."), b));
  }
  if (hechos.length) caja.append(crear("section", "hechos", crear("h2", "", "Ya hechos"), ...hechos.map(p => {
    const b = crear("button", "", pintar(crear("i", "mota"), [p.color || "naranja"], "esfera"), crear("span", "", p.titulo || "Sin título"));
    b.onclick = () => abrirPlan(p); return b;
  })));
  return caja;
}
function verNotas() {
  const notas = eventosDe(NOTAS).reverse();
  if (notas.length) return crear("div", "notas", ...notas.map(n => {
    const b = pintar(crear("button", "nota", n.titulo && crear("b", "", n.titulo), n.detalle && crear("span", "", n.detalle)), [n.color || "amarillo"], "lleno");
    b.onclick = () => abrirPlan(n, NOTAS); return b;
  }));
  const b = crear("button", "principal", "Escribir una nota"); b.onclick = () => abrirPlan(null, NOTAS);
  return crear("div", "sin-planes", pintar(crear("div"), ["amarillo", "verde", "azul"], "esfera"),
    crear("p", "", "Aquí van los apuntes que no son de un día: la lista del súper, una dirección, ideas de regalos."), b);
}
function titulo() {
  if (vista === "finanzas") return "finanzas";
  if (vista === "notas") return "notas";
  if (vista === "planes") return "planes por hacer";
  if (vista === "anio") return "2026 a 2027";
  if (vista === "mes") return mesAnio(partes(foco).m);
  const s = SEMANAS.find(x => x.includes(foco)), a = partes(s[0]), b = partes(s.at(-1));
  return a.m === b.m ? `${a.d} al ${b.d} de ${MESES[a.m]}` : `${a.d} ${MESES[a.m].slice(0, 3)} al ${b.d} ${MESES[b.m].slice(0, 3)}`;
}
function vecino(paso) {
  if (vista === "mes") { const m = partes(foco).m + paso; return m < 0 || m >= MESES.length ? null : clave(m, 1); }
  const s = SEMANAS[SEMANAS.findIndex(x => x.includes(foco)) + paso]; return s ? s[0] : null;
}
function dibujar() {
  const activo = document.activeElement, dia = activo && activo.dataset && activo.dataset.dia;
  $("vista").replaceChildren({ semana: verSemana, mes: verMes, anio: verAnio, planes: verPlanes, notas: verNotas, finanzas: verFinanzas }[vista]());
  $("periodo").textContent = may(titulo());
  document.querySelectorAll("[data-vista]").forEach(b => b.dataset.vista === vista ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  const seMueve = vista === "semana" || vista === "mes";
  $("mover").hidden = !seMueve;
  const que = vista === "mes" ? "Mes" : "Semana";
  $("ant").setAttribute("aria-label", que + " anterior"); $("sig").setAttribute("aria-label", que + " siguiente");
  $("ant").disabled = !vecino(-1); $("sig").disabled = !vecino(1);
  $("irHoy").hidden = !hoy || !seMueve || (vista === "mes" ? partes(hoy).m === partes(foco).m : SEMANAS.find(s => s.includes(foco)).includes(hoy));
  verProximo();
  if (dia) { const b = document.querySelector(`#vista [data-dia="${dia}"]`); if (b) b.focus({ preventScroll: true }); }
}
function verProximo() {
  const k = TODOS.find(x => x >= texto(new Date()) && eventosDe(x).length), p = $("proximo");
  p.hidden = !k; if (!k) return;
  const e = eventosDe(k)[0], { m, d } = partes(k);
  p.className = ""; p.removeAttribute("style"); const cs = coloresDe(k); pintar(p, cs.length ? cs : [TONO_MES[m]], "lleno");
  p.replaceChildren(crear("span", "", k === hoy ? "Hoy" : `Próximo, ${MESES[m]}`), crear("span", "puntos", d), crear("b", "", e.titulo || "Sin título"), hora12(e.hora) && crear("span", "", hora12(e.hora)) || "");
  p.onclick = () => abrir(k);
}
function irA(v) { vista = v; dibujar(); $("main").scrollTop = 0; }
document.querySelectorAll("[data-vista]").forEach(b => b.onclick = () => irA(b.dataset.vista));
$("ant").onclick = () => { foco = vecino(-1) || foco; dibujar(); };
$("sig").onclick = () => { foco = vecino(1) || foco; dibujar(); };
$("irHoy").onclick = () => { foco = hoy; dibujar(); };
$("vista").addEventListener("click", e => { const b = e.target.closest("[data-dia]"); if (b) abrir(b.dataset.dia); });
$("agregar").onclick = () => {
  if (vista === "planes") return abrirPlan();
  if (vista === "notas") return abrirPlan(null, NOTAS);
  if (vista === "finanzas") return abrirFin("gasto");
  const visibles = vista === "semana" ? SEMANAS.find(s => s.includes(foco)) : vista === "mes" ? TODOS.filter(k => partes(k).m === partes(foco).m) : TODOS;
  abrir(visibles.includes(hoy) ? hoy : visibles[0]);
  if (filas.at(-1).base) nuevaFila(); filas.at(-1).txt.focus();
};

/* ---------- Editor: cada anotación se guarda sola ---------- */
let abierto = null, filas = [], espera = 0, pendientes = 0, borrado = null;
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const huella = e => e ? JSON.stringify([e.titulo, e.hora, e.con, e.color]) : "";
const valor = f => ({ titulo: f.txt.value.trim(), hora: f.hora.value, con: f.con.value.trim(), color: f.color });
const vacia = e => !e.titulo && !e.hora && !e.con;

function paleta(nombre, alElegir, sinColor = true) {
  const caja = crear("div", "colores"); caja.setAttribute("role", "group"); caja.setAttribute("aria-label", nombre);
  [...(sinColor ? [""] : []), ...COLORES].forEach(c => {
    const b = crear("button", c ? `esfera t-${c}` : "ninguno"); b.type = "button"; b.dataset.color = c; b.title = c || "sin color"; b.setAttribute("aria-label", b.title);
    b.onclick = () => alElegir(c); caja.append(b);
  });
  caja.marcar = c => [...caja.children].forEach(b => b.setAttribute("aria-pressed", b.dataset.color === c));
  return caja;
}
const paletaDia = paleta("Color de todo el día", c => { enviar(abierto, { color: c }); marcarColor(); });
$("colores").append(paletaDia);
const marcarColor = () => paletaDia.marcar(colorDe(abierto));
function colorFila(f, c) {
  f.color = c; f.paleta.marcar(c);
  f.pincel.replaceChildren(pintar(crear("span"), c ? [c] : [], "esfera"));
  f.pincel.setAttribute("aria-label", `Color de esta nota: ${c || "sin color"}`);
}
function ajustar(t) { t.style.height = "auto"; t.style.height = t.scrollHeight + "px"; }
function poner(f, e) { f.txt.value = e.titulo; f.hora.value = e.hora; f.con.value = e.con; colorFila(f, e.color || ""); f.base = huella(e); ajustar(f.txt); }
function nuevaFila(e) {
  const f = { id: e ? e.id : nuevoId(), base: "" };
  f.txt = crear("textarea"); f.txt.rows = 1; f.txt.maxLength = 1000; f.txt.placeholder = "¿Qué hay que recordar?"; f.txt.setAttribute("aria-label", "Recordatorio o anotación");
  f.hora = crear("input"); f.hora.type = "time";
  f.con = crear("input"); f.con.type = "text"; f.con.maxLength = 80; f.con.placeholder = "opcional"; f.con.autocomplete = "off";
  f.pincel = crear("button", "pincel"); f.pincel.setAttribute("aria-expanded", "false");
  f.paleta = paleta("Color de esta nota", c => { colorFila(f, c); f.pincel.onclick(); f.pincel.focus(); guardar(); }); f.paleta.hidden = true;
  f.pincel.onclick = () => { f.paleta.hidden = !f.paleta.hidden; f.pincel.setAttribute("aria-expanded", !f.paleta.hidden); };
  colorFila(f, "");
  const x = crear("button", "borrar", icono("borrar")); x.setAttribute("aria-label", "Borrar esta anotación"); x.onclick = () => borrar(f);
  f.li = crear("li", "fila", f.pincel, f.txt, x, f.paleta, crear("div", "detalle", crear("label", "", "Hora", f.hora), crear("label", "", "Con", f.con)));
  f.li.oninput = () => { ajustar(f.txt); clearTimeout(espera); espera = setTimeout(guardar, 700); };
  filas.push(f); $("filas").append(f.li);
  if (e) poner(f, e);
  return f;
}
function abrir(k) {
  terminar();
  abierto = k; borrado = null; filas = [];
  $("filas").replaceChildren(); $("deshacer").hidden = true; $("guardado").textContent = "";
  $("titulo").textContent = may(nombreDia(k)); $("fecha").value = k; marcarColor();
  $("festivo").textContent = textoFechas(k); $("festivo").hidden = !fechasDe(k).length;
  if (!$("editor").open) $("editor").showModal();
  eventosDe(k).forEach(nuevaFila);
  if (!filas.length) nuevaFila();
  $("editor").scrollTop = 0;
}
function quitarFila(f) { filas = filas.filter(x => x !== f); f.li.remove(); if (!filas.length) nuevaFila(); }
function borrar(f) {
  const e = valor(f);
  if (f.base) enviar(abierto, { eventos: { [f.id]: null } });
  quitarFila(f);
  if (!vacia(e)) { borrado = { id: f.id, ...e }; $("guardado").textContent = "Anotación borrada"; $("deshacer").hidden = false; }
  filas.at(-1).txt.focus();
}
$("deshacer").onclick = () => { const f = nuevaFila({ ...borrado }); f.base = ""; borrado = null; $("deshacer").hidden = true; guardar(); };
$("otra").onclick = () => nuevaFila().txt.focus();
function guardar() {
  clearTimeout(espera);
  if (!abierto) return;
  const ev = {};
  filas.forEach(f => {
    const e = valor(f), h = vacia(e) ? "" : huella(e);
    if (h === f.base) return;
    ev[f.id] = h ? e : null; f.base = h;
  });
  if (Object.keys(ev).length) enviar(abierto, { eventos: ev });
}
function enviar(k, cambios) {
  datos[k] = fusionar(datos[k], cambios); dibujar();
  pendientes++; avisarGuardado();
  almacen.guardar(k, cambios).then(() => { pendientes--; avisarGuardado(); }, e => {
    pendientes--; $("guardado").textContent = "No se pudo guardar";
    mostrarAviso("No se pudo guardar el cambio. Copia lo que escribiste y vuelve a abrir la app. (" + (e.code || e.message) + ")");
  });
}
function avisarGuardado() {
  const t = !pendientes ? "Guardado" : navigator.onLine ? "Guardando…" : "Sin conexión, se enviará al volver";
  if ($("deshacer").hidden) $("guardado").textContent = t;
  $("pGuardado").textContent = t;
}
function terminar() { guardar(); abierto = null; }
function cerrar() { terminar(); $("editor").close(); }
$("listo").onclick = $("cerrar").onclick = cerrar;
$("editor").onclick = e => { if (e.target === $("editor")) cerrar(); };
$("editor").onclose = () => { if (!$("editor").open) terminar(); };
$("fecha").onchange = () => { const k = $("fecha").value; if (TODOS.includes(k)) { foco = k; abrir(k); dibujar(); } else $("fecha").value = abierto; };
$("fecha").onclick = () => { try { $("fecha").showPicker(); } catch {} };
/* ---------- Planes sin fecha y notas: comparten la misma hoja; plan.lista dice cuál es ---------- */
let plan = null, esperaPlan = 0, quitarBrindis = 0;
const huellaPlan = p => p ? JSON.stringify([p.titulo, p.detalle, p.color, p.hecho]) : "";
const valorPlan = () => ({ titulo: $("pTitulo").value.trim(), detalle: $("pDetalle").value.trim(), color: plan.color, hecho: plan.hecho });
const paletaPlan = paleta("Color del plan", c => { plan.color = c; paletaPlan.marcar(c); guardarPlan(); }, false);
$("pColores").append(paletaPlan);
function brindis(t, deshacer) {
  const [s, b] = $("brindis").children; s.textContent = t; $("brindis").hidden = false;
  b.onclick = () => { $("brindis").hidden = true; deshacer(); };
  clearTimeout(quitarBrindis); quitarBrindis = setTimeout(() => { $("brindis").hidden = true; }, 8000);
}
function ponerPlan(p, lista) {
  plan = { lista, id: p.id, color: p.color || "naranja", hecho: p.hecho, base: huellaPlan(p) };
  $("pTitulo").value = p.titulo; $("pDetalle").value = p.detalle; paletaPlan.marcar(plan.color);
  $("pHecho").textContent = p.hecho ? "Volver a pendientes" : "Ya lo hicimos";
  ajustar($("pTitulo")); ajustar($("pDetalle"));
}
function abrirPlan(p, lista = PLANES) {
  const esNota = lista === NOTAS;
  $("tPlan").textContent = esNota ? "Nota" : "Plan por hacer";
  $("pTitulo").placeholder = esNota ? "Título (opcional)" : "¿Qué les gustaría hacer?"; $("pTitulo").setAttribute("aria-label", esNota ? "Título" : "Plan");
  $("pDetalle").placeholder = esNota ? "Escribe aquí" : "Detalles, lugar o enlace (opcional)"; $("pDetalle").setAttribute("aria-label", esNota ? "Nota" : "Detalles");
  $("pConFecha").hidden = $("pHecho").hidden = esNota; $("pBorrar").textContent = esNota ? "Borrar nota" : "Borrar plan";
  $("plan").classList.toggle("es-nota", esNota);
  $("plan").showModal();
  ponerPlan(p || { id: nuevoId(), titulo: "", detalle: "", color: COLORES[(eventosDe(lista).length * 3 + (esNota ? 2 : 7)) % 8], hecho: false }, lista);
  if (!p) { plan.base = ""; $(esNota ? "pDetalle" : "pTitulo").focus(); }
  $("pFecha").value = ""; $("pPasar").disabled = true; $("pGuardado").textContent = "";
}
function guardarPlan() {
  clearTimeout(esperaPlan);
  if (!plan) return;
  const p = valorPlan(), h = p.titulo || p.detalle ? huellaPlan(p) : "";
  if (h === plan.base) return;
  plan.base = h; enviar(plan.lista, { eventos: { [plan.id]: h ? p : null } });
}
function cerrarPlan() { guardarPlan(); plan = null; $("plan").close(); }
$("pTitulo").oninput = $("pDetalle").oninput = e => { ajustar(e.target); clearTimeout(esperaPlan); esperaPlan = setTimeout(guardarPlan, 700); };
$("pListo").onclick = $("pCerrar").onclick = cerrarPlan;
$("plan").onclick = e => { if (e.target === $("plan")) cerrarPlan(); };
$("plan").onclose = () => { if (!$("plan").open) { guardarPlan(); plan = null; } };
$("pHecho").onclick = () => { plan.hecho = !plan.hecho; cerrarPlan(); };
$("pBorrar").onclick = () => {
  const { id, lista, base: habia } = plan, p = valorPlan(); plan = null; clearTimeout(esperaPlan); $("plan").close();
  if (!habia) return;
  enviar(lista, { eventos: { [id]: null } });
  brindis(lista === NOTAS ? "Nota borrada" : "Plan borrado", () => enviar(lista, { eventos: { [id]: p } }));
};
$("pFecha").oninput = () => { $("pPasar").disabled = !TODOS.includes($("pFecha").value); };
$("pPasar").onclick = () => {
  const k = $("pFecha").value, p = valorPlan(), id = plan.id;
  if (!p.titulo && !p.detalle) return $("pTitulo").focus();
  plan = null; clearTimeout(esperaPlan); $("plan").close();
  enviar(k, { eventos: { [id]: { titulo: [p.titulo, p.detalle].filter(Boolean).join("\n"), hora: "", con: "", color: p.color } } });
  enviar(PLANES, { eventos: { [id]: null } });
  foco = k; irA("semana");
  brindis(`Listo, quedó el ${nombreDia(k)}`, () => { enviar(PLANES, { eventos: { [id]: p } }); enviar(k, { eventos: { [id]: null } }); irA("planes"); });
};
addEventListener("pagehide", () => { guardar(); guardarPlan(); });
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { guardar(); guardarPlan(); return; }
  const h = calcularHoy(); if (h !== hoy) { hoy = h; if (almacen && !$("app").hidden) dibujar(); }
});

/* Llega el estado completo (propio o de la otra persona) */
function recibir(nuevos) {
  datos = nuevos; dibujar();
  if (plan) {
    const p = eventosDe(plan.lista).find(x => x.id === plan.id), h = huellaPlan(p), mio = huellaPlan(valorPlan());
    if (h !== plan.base) {
      if (mio === h) plan.base = h;
      else if (mio !== plan.base) { plan.id = nuevoId(); plan.base = ""; }   // los dos lo cambiaron: quedan ambos
      else if (p) ponerPlan(p, plan.lista);
      else { plan = null; $("plan").close(); }
    }
  }
  if (!abierto) return;
  marcarColor();
  const llegan = new Map(eventosDe(abierto).map(e => [e.id, e]));
  [...filas].forEach(f => {
    const e = llegan.get(f.id), h = huella(e), mio = valor(f), m = vacia(mio) ? "" : huella(mio);
    if (h === f.base) return;                       // no cambió
    if (m === h) f.base = h;
    else if (m === f.base) e ? poner(f, e) : quitarFila(f);
    else { f.id = nuevoId(); f.base = ""; }         // los dos la cambiaron: quedan ambas versiones
  });
  llegan.forEach((e, id) => { if (!filas.some(f => f.id === id)) nuevaFila(e); });
}

/* ---------- Instalación ---------- */
let invitacion = null;
const instalada = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
const esIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
$("instalacion").hidden = !!instalada;
$("comoInstalar").textContent = esIOS ? "Abre esta página en Safari, toca Compartir y elige «Agregar a inicio»."
  : /Android/.test(navigator.userAgent) ? "En Chrome, abre el menú y elige «Agregar a la pantalla principal»."
  : "En Chrome, usa el botón de instalar de la barra de direcciones. En Safari, abre Archivo y elige «Agregar al Dock».";
addEventListener("beforeinstallprompt", e => { e.preventDefault(); invitacion = e; $("instalar").hidden = false; $("comoInstalar").textContent = "Tendrá su propio icono y se abrirá en pantalla completa."; });
$("instalar").onclick = async () => { if (!invitacion) return; invitacion.prompt(); await invitacion.userChoice; invitacion = null; $("instalar").hidden = true; };
addEventListener("appinstalled", () => { $("instalacion").hidden = true; });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
$("verFechas").checked = conFechas;
$("verFechas").onchange = e => { conFechas = e.target.checked; try { localStorage.setItem("agenda-fechas", conFechas ? "si" : "no"); } catch {} dibujar(); };
$("abrirCuenta").onclick = () => $("cuenta").showModal();
$("cerrarCuenta").onclick = () => $("cuenta").close();
$("cuenta").onclick = e => { if (e.target === $("cuenta")) $("cuenta").close(); };

prepararFinanzas();

/* ---------- Almacenes ---------- */
function mostrarAviso(t) { $("aviso").textContent = t; $("aviso").hidden = !t; }
function mostrar(que) { $("entrada").hidden = que !== "entrada"; $("app").hidden = que !== "app"; }
function estado(t, alerta) { $("estado").textContent = t; $("estado").classList.toggle("alerta", !!alerta); }
function iniciarLocal() {
  const K = "agenda-2027";
  const leer = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } };
  almacen = { async guardar(k, c) { const t = leer(); t[k] = fusionar(t[k], c); localStorage.setItem(K, JSON.stringify(t)); } };
  addEventListener("storage", e => { if (e.key === K) recibir(leer()); });
  $("quien").textContent = "Modo de prueba: lo que escribas se queda solo en este dispositivo.";
  estado("Modo de prueba", true); mostrar("app"); recibir(leer());
}
async function iniciarCompartida(config) {
  const V = "https://www.gstatic.com/firebasejs/12.0.0/firebase-";
  const [A, U, F] = await Promise.all([import(V + "app.js"), import(V + "auth.js"), import(V + "firestore.js")]);
  const app = A.initializeApp(config), auth = U.getAuth(app);
  const db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
  auth.languageCode = "es";
  almacen = { guardar: (k, c) => F.setDoc(F.doc(db, "dias", k), { ...c, por: auth.currentUser.email, cuando: F.serverTimestamp() }, { merge: true }) };
  let dejar = null;
  $("entrar").onclick = async () => {
    mostrarAviso("");
    const p = new U.GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" });
    try { await U.signInWithPopup(auth, p); }
    catch (e) { if (!/popup-closed|cancelled-popup/.test(e.code)) mostrarAviso("No se pudo entrar. Revisa tu internet e inténtalo otra vez. (" + e.code + ")"); }
  };
  $("salir").onclick = $("salirAviso").onclick = () => { $("cuenta").close(); U.signOut(auth); };
  U.onAuthStateChanged(auth, u => {
    if (dejar) { dejar(); dejar = null; }
    if ($("editor").open) cerrar();
    if (plan) cerrarPlan();
    if ($("fin").open) $("fin").close();
    datos = {}; $("quien").textContent = u ? u.email : ""; $("salir").hidden = !u; $("salirAviso").hidden = true; mostrarAviso("");
    if (!u) { mostrar("entrada"); return; }
    dejar = F.onSnapshot(F.collection(db, "dias"), { includeMetadataChanges: true }, s => {
      const t = {}; s.forEach(d => { t[d.id] = d.data(); });
      s.metadata.fromCache ? estado("Sin conexión", true) : estado("Sincronizado");
      mostrar("app"); recibir(t);
    }, e => {
      mostrar("");
      $("salirAviso").hidden = false;
      mostrarAviso(e.code === "permission-denied"
        ? "Esta cuenta no tiene acceso a la agenda. Cierra sesión y entra con la cuenta autorizada."
        : "No se pudo abrir la agenda. Revisa tu internet y vuelve a abrirla. (" + e.code + ")");
    });
  });
}
const cfg = window.FIREBASE_CONFIG;
if (cfg && cfg.apiKey && !new URLSearchParams(location.search).has("prueba"))
  iniciarCompartida(cfg).catch(e => mostrarAviso("No se pudo conectar. Revisa tu internet y vuelve a abrir la app. (" + (e.code || e.message) + ")"));
else iniciarLocal();
