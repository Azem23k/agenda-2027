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
   "nota" es de la primera versión; se muestra como una anotación más. */
let datos = {}, almacen = null, hoy = calcularHoy();
let vista = "semana";
let foco = hoy || TODOS[0];        // día que define la semana y el mes visibles
const colorDe = k => { const c = (datos[k] || {}).color; return COLORES.includes(c) ? c : ""; };
function eventosDe(k) {
  const v = datos[k] || {}, ev = { ...v.eventos };
  if (v.nota && v.nota.trim() && !("nota" in ev)) ev.nota = { titulo: v.nota };
  return Object.entries(ev).filter(([, e]) => e)
    .map(([id, e]) => ({ id, titulo: e.titulo || "", hora: e.hora || "", con: e.con || "" }))
    .sort((a, b) => (a.hora || "99").localeCompare(b.hora || "99") || a.id.localeCompare(b.id));
}
const fusionar = (v = {}, c) => ({ ...v, ...c, ...(c.eventos && { eventos: { ...v.eventos, ...c.eventos } }) });
const nombreDia = k => { const { m, d, w } = partes(k); return `${SEMANA[w]} ${d} de ${m === 0 ? "diciembre de 2026" : MESES[m]}`; };

/* ---------- Vistas ---------- */
function verItems(k, max) {
  const ev = eventosDe(k), caja = crear("span", "items");
  ev.slice(0, max).forEach(e => {
    const det = [hora12(e.hora), e.con && "con " + e.con].filter(Boolean).join(", ");
    caja.append(crear("span", "item", crear("b", "", e.titulo || "Sin título"), det && crear("small", "", det)));
  });
  if (ev.length > max) caja.append(crear("span", "item", crear("small", "", `y ${ev.length - max} más`)));
  return caja;
}
const etiqueta = k => [nombreDia(k), k === hoy && "hoy", colorDe(k), ...eventosDe(k).map(e => `${hora12(e.hora)} ${e.titulo}`.trim())].filter(Boolean).join(", ");
function verSemana() {
  const caja = crear("div", "semana");
  SEMANAS.find(s => s.includes(foco)).forEach(k => {
    const { m, d, w } = partes(k), color = colorDe(k), hay = eventosDe(k).length;
    const b = crear("button", `franja ${["", "med", "der"][w % 3]} ${color && `lleno t-${color}`} ${hay ? "con" : ""}`,
      crear("span", "num", crear("b", "", d), crear("i", "", MESES[m].slice(0, 3))),
      crear("span", "que", crear("span", "dia-nombre", may(SEMANA[w]), k === hoy && crear("span", "hoy-chip", "Hoy") || ""),
        hay ? verItems(k, 4) : ""));
    b.dataset.dia = k; b.setAttribute("aria-label", etiqueta(k)); caja.append(b);
  });
  return caja;
}
function rejilla(m) {
  const g = crear("div", "dias");
  for (let d = 1; d <= diasDe(m); d++) {
    const k = clave(m, d), c = colorDe(k);
    const b = crear("button", `d ${c && `esfera t-${c}`} ${k === hoy ? "hoy" : ""} ${eventosDe(k).length ? "con" : ""}`, d);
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
    const k = clave(m, d), c = colorDe(k);
    if (!eventosDe(k).length) continue;
    const wd = crear("span", "wd", may(SEMANA[partes(k).w]));
    const b = crear("button", "", crear("span", "cuando", MESES[m].slice(0, 3), crear("b", "", d)), crear("span", "", wd, verItems(k, 99)));
    if (k === hoy) wd.append(crear("span", "hoy-chip", "Hoy"));
    b.dataset.dia = k; lista.append(crear("li", "", b));
    if (c) b.setAttribute("aria-label", etiqueta(k));
  }
  const gig = crear("div", "gigante", MESES[m]); gig.setAttribute("aria-hidden", "true");
  const cartel = crear("section", `cartel t-${TONO_MES[m]}`, gig, crear("h2", "", "Agenda del mes"),
    lista.children.length ? lista : crear("p", "", `Todavía no hay nada en ${mesAnio(m)}. Toca un día del calendario para anotar algo.`));
  return crear("div", "mes", crear("section", "cal", ...rejilla(m)), cartel);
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
function titulo() {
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
  $("vista").replaceChildren({ semana: verSemana, mes: verMes, anio: verAnio }[vista]());
  $("periodo").textContent = may(titulo());
  document.querySelectorAll("[data-vista]").forEach(b => b.dataset.vista === vista ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  $("mover").hidden = vista === "anio";
  const que = vista === "mes" ? "Mes" : "Semana";
  $("ant").setAttribute("aria-label", que + " anterior"); $("sig").setAttribute("aria-label", que + " siguiente");
  $("ant").disabled = !vecino(-1); $("sig").disabled = !vecino(1);
  $("irHoy").hidden = !hoy || vista === "anio" || (vista === "mes" ? partes(hoy).m === partes(foco).m : SEMANAS.find(s => s.includes(foco)).includes(hoy));
  verProximo();
  if (dia) { const b = document.querySelector(`#vista [data-dia="${dia}"]`); if (b) b.focus({ preventScroll: true }); }
}
function verProximo() {
  const k = TODOS.find(x => x >= texto(new Date()) && eventosDe(x).length), p = $("proximo");
  p.hidden = !k; if (!k) return;
  const e = eventosDe(k)[0], { m, d } = partes(k);
  p.className = `lleno t-${colorDe(k) || TONO_MES[m]}`;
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
  const visibles = vista === "semana" ? SEMANAS.find(s => s.includes(foco)) : vista === "mes" ? TODOS.filter(k => partes(k).m === partes(foco).m) : TODOS;
  abrir(visibles.includes(hoy) ? hoy : visibles[0]);
  if (filas.at(-1).base) nuevaFila(); filas.at(-1).txt.focus();
};

/* ---------- Editor: cada anotación se guarda sola ---------- */
let abierto = null, filas = [], espera = 0, pendientes = 0, borrado = null;
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const huella = e => e ? JSON.stringify([e.titulo, e.hora, e.con]) : "";
const valor = f => ({ titulo: f.txt.value.trim(), hora: f.hora.value, con: f.con.value.trim() });
const vacia = e => !e.titulo && !e.hora && !e.con;

["", ...COLORES].forEach(c => {
  const b = crear("button", c ? `esfera t-${c}` : "ninguno"); b.dataset.color = c; b.title = c || "sin color"; b.setAttribute("aria-label", b.title);
  b.onclick = () => { enviar(abierto, { color: c }); marcarColor(); };
  $("colores").append(b);
});
function marcarColor() { document.querySelectorAll("#colores button").forEach(b => b.setAttribute("aria-pressed", b.dataset.color === colorDe(abierto))); }
function ajustar(t) { t.style.height = "auto"; t.style.height = t.scrollHeight + "px"; }
function poner(f, e) { f.txt.value = e.titulo; f.hora.value = e.hora; f.con.value = e.con; f.base = huella(e); ajustar(f.txt); }
function nuevaFila(e) {
  const f = { id: e ? e.id : nuevoId(), base: "" };
  f.txt = crear("textarea"); f.txt.rows = 1; f.txt.maxLength = 1000; f.txt.placeholder = "¿Qué hay que recordar?"; f.txt.setAttribute("aria-label", "Recordatorio o anotación");
  f.hora = crear("input"); f.hora.type = "time";
  f.con = crear("input"); f.con.type = "text"; f.con.maxLength = 80; f.con.placeholder = "opcional"; f.con.autocomplete = "off";
  const x = crear("button", "borrar", icono("borrar")); x.setAttribute("aria-label", "Borrar esta anotación"); x.onclick = () => borrar(f);
  f.li = crear("li", "fila", f.txt, x, crear("div", "detalle", crear("label", "", "Hora", f.hora), crear("label", "", "Con", f.con)));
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
function avisarGuardado() { if ($("deshacer").hidden) $("guardado").textContent = !pendientes ? "Guardado" : navigator.onLine ? "Guardando…" : "Sin conexión, se enviará al volver"; }
function terminar() { guardar(); abierto = null; }
function cerrar() { terminar(); $("editor").close(); }
$("listo").onclick = $("cerrar").onclick = cerrar;
$("editor").onclick = e => { if (e.target === $("editor")) cerrar(); };
$("editor").onclose = () => { if (!$("editor").open) terminar(); };
$("fecha").onchange = () => { const k = $("fecha").value; if (TODOS.includes(k)) { foco = k; abrir(k); dibujar(); } else $("fecha").value = abierto; };
$("fecha").onclick = () => { try { $("fecha").showPicker(); } catch {} };
addEventListener("pagehide", guardar);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return guardar();
  const h = calcularHoy(); if (h !== hoy) { hoy = h; if (almacen && !$("app").hidden) dibujar(); }
});

/* Llega el estado completo (propio o de la otra persona) */
function recibir(nuevos) {
  datos = nuevos; dibujar();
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
$("abrirCuenta").onclick = () => $("cuenta").showModal();
$("cerrarCuenta").onclick = () => $("cuenta").close();
$("cuenta").onclick = e => { if (e.target === $("cuenta")) $("cuenta").close(); };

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
