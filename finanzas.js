"use strict";
/* ---------- Finanzas ----------
   Se guardan en dias/finanzas, con las mismas reglas que lo demás: { eventos: { id: {...} | null } }
   sueldo: {nombre, monto, dia (0 = domingo), ultimo (último pago ya repartido), creado}
   pago:   {nombre, monto, fecha (próximo vencimiento), diaMes, cada, dia (en qué pago se aparta), apartado, pagado (abonos), color, hecho}
   mov:    {nombre, monto (positivo entra, negativo sale), fecha}
   Tienes = suma de movimientos. Libre = lo que tienes menos lo apartado. */
const FINANZAS = "finanzas";
const CADA = { unico: "Una sola vez", semana: "Cada semana", quincena: "Cada 2 semanas", mes: "Cada mes", bimestre: "Cada 2 meses", anual: "Cada año" };
const centavos = n => Math.round((Number(n) || 0) * 100) / 100;
const pesos = n => { n = centavos(n); return (n < 0 ? "−$" : "$") + Math.abs(n).toLocaleString("es-MX", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }); };
const aFecha = k => { const [a, m, d] = k.split("-").map(Number); return new Date(a, m - 1, d); };
const masDias = (k, n) => { const f = aFecha(k); f.setDate(f.getDate() + n); return texto(f); };
const entre = (a, b) => Math.round((aFecha(b) - aFecha(a)) / 864e5);
const hoyF = () => texto(new Date());
const diaMesF = k => { const f = aFecha(k); return `${f.getDate()} de ${NOMBRE_MES[f.getMonth()]}`; };
const diaCorto = k => `${SEMANA[aFecha(k).getDay()]} ${diaMesF(k)}`;
const NOMBRE_MES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];

const finanzas = () => Object.entries((datos[FINANZAS] || {}).eventos || {}).filter(([, e]) => e).map(([id, e]) => ({ ...e, id }));
const deTipo = t => finanzas().filter(e => e.tipo === t);
const sueldos = () => deTipo("sueldo").sort((a, b) => b.monto - a.monto);
const falta = p => Math.max(0, centavos(p.monto - (p.pagado || 0) - (p.apartado || 0)));
const porPagar = p => Math.max(0, centavos(p.monto - (p.pagado || 0)));

function siguiente(p) {
  if (p.cada === "semana") return masDias(p.fecha, 7);
  if (p.cada === "quincena") return masDias(p.fecha, 14);
  const f = aFecha(p.fecha), m = f.getMonth() + { mes: 1, bimestre: 2, anual: 12 }[p.cada];
  const ultimo = new Date(f.getFullYear(), m + 1, 0).getDate();
  return texto(new Date(f.getFullYear(), m, Math.min(p.diaMes || f.getDate(), ultimo)));
}
/* Fecha del pago de sueldo que toca repartir: el último si no se ha repartido; si no, el que sigue */
function turno(s) {
  const h = hoyF(), atras = masDias(h, -((aFecha(h).getDay() - s.dia + 7) % 7));
  if (atras > (s.ultimo || "") && atras >= (s.creado || h)) return atras;
  let k = masDias(atras, 7);
  while (k <= (s.ultimo || "")) k = masDias(k, 7);
  return k;
}
/* Lo que falta se divide entre los pagos de sueldo que quedan hasta el vencimiento */
function cuota(p, k) {
  const f = falta(p), veces = Math.max(1, Math.floor(entre(k, p.fecha) / 7) + 1);
  return Math.min(f, veces === 1 ? f : Math.ceil(f / veces / 5) * 5);
}
const diaDe = p => { const ss = sueldos(); return ss.some(s => s.dia === p.dia) || !ss.length ? p.dia : ss[0].dia; };
const pagosVivos = () => deTipo("pago").filter(p => !p.hecho).sort((a, b) => a.fecha.localeCompare(b.fecha) || a.nombre.localeCompare(b.nombre));
function repartos() {
  const vistos = new Set();
  return sueldos().map(s => {
    const fecha = turno(s), primero = !vistos.has(s.dia); vistos.add(s.dia);
    const partes = primero ? pagosVivos().filter(p => diaDe(p) === s.dia).map(p => ({ p, monto: cuota(p, fecha) })).filter(x => x.monto > 0) : [];
    return { s, fecha, partes, libre: centavos(s.monto - partes.reduce((t, x) => t + x.monto, 0)) };
  }).sort((a, b) => a.fecha.localeCompare(b.fecha));
}
function cuentas() {
  const tienes = centavos(deTipo("mov").reduce((t, m) => t + m.monto, 0)), apartado = centavos(pagosVivos().reduce((t, p) => t + (p.apartado || 0), 0));
  return { tienes, apartado, libre: centavos(tienes - apartado) };
}
/* Guarda varios cambios juntos; si hay aviso, se pueden deshacer */
function cambiarF(ev, aviso) {
  const eran = (datos[FINANZAS] || {}).eventos || {}, antes = Object.fromEntries(Object.keys(ev).map(id => [id, eran[id] || null]));
  enviar(FINANZAS, { eventos: ev });
  if (aviso) brindis(aviso, () => enviar(FINANZAS, { eventos: antes }));
}
const sinId = ({ id, ...e }) => e;

/* ---------- Pantalla ---------- */
function verFinanzas() {
  const todo = finanzas(), c = cuentas(), rs = repartos(), vivos = pagosVivos(), hechos = deTipo("pago").filter(p => p.hecho);
  const boton = (clase, t, f) => { const b = crear("button", clase, t); b.onclick = f; return b; };
  const saldo = pintar(crear("section", "saldo",
    crear("p", "", c.libre < 0 ? "Te falta para cubrir lo apartado" : "Libre para gastar"), crear("p", "puntos cifra", pesos(Math.abs(c.libre))),
    crear("div", "saldo-pie", crear("span", "", "Tienes ", crear("b", "", pesos(c.tienes))), crear("span", "", "Apartado ", crear("b", "", pesos(c.apartado))))),
    c.libre < 0 ? ["rojo", "naranja"] : ["verde", "turquesa"], "lleno");
  if (!todo.length) return crear("div", "finanzas una", crear("section", "sin-planes", pintar(crear("div"), ["verde", "turquesa", "amarillo"], "esfera"),
    crear("p", "", "Anota cuándo te pagan y qué tienes que pagar. La agenda te dice cuánto apartar de cada pago."), boton("principal", "Anotar mi sueldo", () => abrirFin("sueldo"))));

  const ingresos = crear("section", "bloque", crear("div", "bloque-cabeza", crear("h2", "", "Cuando te paguen"), boton("enlace", "Agregar sueldo", () => abrirFin("sueldo"))));
  if (!rs.length) ingresos.append(crear("p", "vacio", "Agrega tu sueldo para dividir cada pago entre tus recibos."));
  rs.forEach(r => {
    const titulo = boton("reparto-titulo", "", () => abrirFin("sueldo", r.s));
    titulo.setAttribute("aria-label", `Editar ${r.s.nombre}, ${pesos(r.s.monto)} cada ${SEMANA[r.s.dia]}`);
    titulo.append(crear("span", "", crear("b", "", may(diaCorto(r.fecha))), crear("small", "", r.s.nombre)), crear("b", "", "+" + pesos(r.s.monto)));
    ingresos.append(crear("div", "reparto", titulo,
      r.partes.length ? crear("ul", "", ...r.partes.map(x => crear("li", "", crear("span", "", mota(x.p), x.p.nombre), crear("span", "", pesos(x.monto))))) : "",
      crear("p", "queda" + (r.libre < 0 ? " mal" : ""), crear("span", "", r.libre < 0 ? "No alcanza, faltan" : "Te queda libre"), crear("b", "", pesos(Math.abs(r.libre)))),
      boton(r.fecha <= hoyF() ? "principal ancho" : "suave ancho", "Ya me pagaron", () => abrirReparto(r))));
  });

  const pagos = crear("section", "bloque", crear("div", "bloque-cabeza", crear("h2", "", "Lo que hay que pagar"), boton("enlace", "Agregar pago", () => abrirFin("pago"))));
  if (!vivos.length) pagos.append(crear("p", "vacio", "Agrega la renta, los recibos y las deudas, con su fecha."));
  vivos.forEach(p => {
    const dias = entre(hoyF(), p.fecha), cubierto = centavos((p.pagado || 0) + (p.apartado || 0)), listo = falta(p) === 0;
    const cuando = dias < 0 ? `Venció el ${diaMesF(p.fecha)}` : dias === 0 ? "Vence hoy" : dias === 1 ? "Vence mañana" : `Vence el ${diaCorto(p.fecha)}`;
    const barra = crear("span", "barra", crear("i")); barra.firstChild.style.width = Math.min(100, p.monto ? cubierto / p.monto * 100 : 0) + "%"; barra.classList.add("t-" + (p.color || "azul"));
    const abrirlo = boton("pago-datos", "", () => abrirFin("pago", p));
    abrirlo.append(crear("span", "pago-nombre", crear("b", "", mota(p), p.nombre), crear("b", "", pesos(p.monto))),
      crear("small", dias <= 0 ? "urge" : "", cuando + (p.cada === "unico" ? "" : `, ${CADA[p.cada].toLowerCase()}`)), barra,
      crear("small", "", listo ? "Completo, listo para pagar" : `Llevas ${pesos(cubierto)}, faltan ${pesos(falta(p))}`));
    pagos.append(crear("div", "pago", abrirlo, boton("suave", "Pagar", () => abrirPagar(p))));
  });
  if (hechos.length) pagos.append(crear("div", "hechos", crear("h2", "", "Ya pagados"), ...hechos.map(p => { const b = boton("", "", () => abrirFin("pago", p)); b.append(mota(p), crear("span", "", `${p.nombre}, ${pesos(p.monto)}`)); return b; })));

  const movs = deTipo("mov").sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id));
  const historia = crear("section", "bloque", crear("div", "bloque-cabeza", crear("h2", "", "Movimientos"), boton("enlace", "Anotar gasto", () => abrirFin("gasto"))));
  if (!movs.length) historia.append(crear("p", "vacio", "Anota el dinero que tienes hoy como «Dinero que entró»."));
  const meses = [...new Set(movs.map(m => m.fecha.slice(0, 7)))];
  (todosLosMeses ? meses : meses.slice(0, 1)).forEach(mes => {
    const del = movs.filter(m => m.fecha.startsWith(mes)), suma = s => del.filter(m => Math.sign(m.monto) === s).reduce((t, m) => t + m.monto, 0);
    historia.append(crear("div", "mes-movs", crear("h3", "", `${may(NOMBRE_MES[+mes.slice(5) - 1])} ${mes.slice(0, 4)}`), crear("p", "", `Entró ${pesos(suma(1))}, salió ${pesos(-suma(-1))}`),
      crear("ul", "", ...del.map(m => { const b = boton("", "", () => abrirFin(m.monto < 0 ? "gasto" : "entrada", m));
        b.append(crear("span", "", m.nombre, crear("small", "", diaMesF(m.fecha))), crear("b", m.monto > 0 ? "entra" : "", (m.monto > 0 ? "+" : "") + pesos(m.monto))); return crear("li", "", b); }))));
  });
  if (meses.length > 1) historia.append(boton("suave ancho", todosLosMeses ? "Ver solo el último mes" : "Ver meses anteriores", () => { todosLosMeses = !todosLosMeses; dibujar(); }));
  return crear("div", "finanzas", crear("div", "col", saldo, ingresos), crear("div", "col", pagos, historia));
}
let todosLosMeses = false;
const mota = p => pintar(crear("i", "mota"), [p.color || "azul"], "esfera");

/* ---------- Hojas: una sola ventana que cambia de contenido ---------- */
function campo(nombre, entrada) { return crear("label", "campo", crear("span", "", nombre), entrada); }
function entradaDe(tipo, valor, extra) { const i = crear("input"); i.type = tipo; i.value = valor ?? ""; i.required = true; return Object.assign(i, extra); }
const dineroDe = (v, minimo = "0.01") => entradaDe("number", v, { inputMode: "decimal", step: "0.01", min: minimo, placeholder: "0" });
function listaDe(opciones, valor) { const s = crear("select"); Object.entries(opciones).forEach(([v, t]) => { const o = crear("option", "", t); o.value = v; s.append(o); }); s.value = valor; return s; }
function hoja(titulo, cuerpo, guardarEn, botonTexto = "Guardar", borrar) {
  const f = $("finForma"), pie = crear("div", "pie"), ok = crear("button", "principal", botonTexto); ok.type = "submit";
  $("tFin").textContent = titulo;
  if (borrar) { const b = crear("button", "suave", "Borrar"); b.type = "button"; b.style.marginRight = "auto"; b.onclick = () => { $("fin").close(); borrar(); }; pie.append(b); }
  else pie.style.justifyContent = "flex-end";
  pie.append(ok); f.replaceChildren(...cuerpo, pie);
  f.onsubmit = e => { e.preventDefault(); $("fin").close(); guardarEn(); };
  if (!$("fin").open) $("fin").showModal();
  $("fin").scrollTop = 0;
}
const TIPOS = { gasto: "Gasto", entrada: "Dinero que entró", pago: "Pago o recibo", sueldo: "Sueldo" };
function abrirFin(tipo, e) {
  const nuevo = !e, id = nuevo ? nuevoId() : e.id, arriba = [];
  if (nuevo) arriba.push(crear("div", "tipos", ...Object.entries(TIPOS).map(([t, n]) => { const b = crear("button", "", n); b.type = "button"; b.setAttribute("aria-pressed", t === tipo); b.onclick = () => abrirFin(t); return b; })));
  const nombre = entradaDe("text", e ? e.nombre : tipo === "sueldo" ? "Sueldo" : "", { maxLength: 80, autocomplete: "off" }), monto = dineroDe(e ? Math.abs(e.monto) : "");
  const borrar = e && (() => cambiarF({ [id]: null }, "Borrado"));
  const actual = () => sinId(finanzas().find(x => x.id === id) || e || {});     // por si la otra persona lo cambió mientras tanto
  const semana = Object.fromEntries(SEMANA.map((d, i) => [i, may(d)]));
  if (tipo === "sueldo") {
    const dia = listaDe(semana, e ? e.dia : 0);
    return hoja(nuevo ? "Agregar" : "Sueldo", [...arriba, campo("Nombre", nombre), campo("¿Cuánto te pagan?", monto), campo("¿Qué día, cada semana?", dia)],
      () => cambiarF({ [id]: { ...(nuevo ? { creado: hoyF(), ultimo: "" } : actual()), tipo, nombre: nombre.value.trim(), monto: centavos(monto.value), dia: +dia.value } }), "Guardar", borrar);
  }
  if (tipo === "pago") {
    const ss = sueldos(), dias = ss.length ? Object.fromEntries(ss.map(s => [s.dia, may(SEMANA[s.dia])])) : semana;
    nombre.placeholder = "Renta, luz, tarjeta…";
    const fecha = entradaDe("date", e ? e.fecha : ""), cada = listaDe(CADA, e ? e.cada : "mes"), dia = listaDe(dias, e ? diaDe(e) : ss.length ? ss[0].dia : 0), apartado = dineroDe(e ? e.apartado || 0 : 0, "0");
    let color = e ? e.color : COLORES[(deTipo("pago").length * 3 + 5) % 8];
    const colores = paleta("Color del pago", c => { color = c; colores.marcar(c); }, false); colores.marcar(color);
    const cuerpo = [...arriba, campo("¿Qué hay que pagar?", nombre), campo("¿Cuánto?", monto), campo("¿Cuándo vence?", fecha), campo("¿Cada cuándo se paga?", cada), campo("¿Qué día de pago lo apartas?", dia), campo("Ya tienes apartado", apartado), crear("h3", "", "Color"), colores];
    return hoja(nuevo ? "Agregar" : "Pago", cuerpo, () => {
      const a = nuevo ? { pagado: 0, hecho: false } : actual();
      cambiarF({ [id]: { ...a, tipo, nombre: nombre.value.trim(), monto: centavos(monto.value), fecha: fecha.value, diaMes: !nuevo && a.fecha === fecha.value ? a.diaMes : aFecha(fecha.value).getDate(),
        cada: cada.value, dia: +dia.value, apartado: centavos(apartado.value), color, hecho: a.hecho && a.fecha === fecha.value } });
    }, "Guardar", borrar);
  }
  nombre.placeholder = tipo === "gasto" ? "Súper, farmacia…" : "Lo que ya tenía, una venta…";
  const fecha = entradaDe("date", e ? e.fecha : hoyF());
  hoja(nuevo ? "Agregar" : TIPOS[tipo], [...arriba, campo("¿Cuánto?", monto), campo("¿De qué?", nombre), campo("Fecha", fecha)],
    () => cambiarF({ [id]: { tipo: "mov", nombre: nombre.value.trim(), monto: centavos(monto.value) * (tipo === "gasto" ? -1 : 1), fecha: fecha.value } }), "Guardar", borrar);
}
function abrirPagar(p) {
  const monto = dineroDe(porPagar(p)), fecha = entradaDe("date", hoyF()), listo = crear("input"); listo.type = "checkbox"; listo.checked = true;
  monto.oninput = () => { listo.checked = centavos(monto.value) >= porPagar(p); };
  hoja(`Pagar ${p.nombre}`, [campo("¿Cuánto pagas?", monto), campo("Fecha", fecha), crear("label", "interruptor", "Con esto queda pagado", listo),
    crear("p", "ayuda", "Si es solo un abono, quita la marca y seguirá pendiente lo que falte.")], () => {
    const a = finanzas().find(x => x.id === p.id) || p, m = centavos(monto.value);
    const b = { ...sinId(a), apartado: Math.max(0, centavos((a.apartado || 0) - m)), pagado: centavos((a.pagado || 0) + m) };
    if (listo.checked) { b.apartado = 0; if (a.cada === "unico") b.hecho = true; else { b.pagado = 0; b.fecha = siguiente(a); } }
    cambiarF({ [p.id]: b, [nuevoId()]: { tipo: "mov", nombre: a.nombre, monto: -m, fecha: fecha.value } }, listo.checked && a.cada !== "unico" ? `Pagado. El próximo es el ${diaMesF(b.fecha)}` : "Pago anotado");
  }, "Anotar pago");
}
function abrirReparto(r) {
  const total = dineroDe(r.s.monto), filas = r.partes.map(x => ({ p: x.p, entrada: dineroDe(x.monto, "0") })), queda = crear("p", "queda");
  const contar = () => {
    const l = centavos(total.value - filas.reduce((t, f) => t + centavos(f.entrada.value), 0));
    queda.className = "queda" + (l < 0 ? " mal" : ""); queda.replaceChildren(crear("span", "", l < 0 ? "No alcanza, faltan" : "Te queda libre"), crear("b", "", pesos(Math.abs(l))));
  };
  [total, ...filas.map(f => f.entrada)].forEach(i => i.oninput = contar); contar();
  hoja(`Pago del ${diaCorto(r.fecha)}`, [campo("¿Cuánto te pagaron?", total), filas.length ? crear("h3", "", "Aparta esto") : "", ...filas.map(f => campo(f.p.nombre, f.entrada)), queda].filter(Boolean), () => {
    const ev = { [r.s.id]: { ...sinId(finanzas().find(x => x.id === r.s.id) || r.s), ultimo: r.fecha }, [nuevoId()]: { tipo: "mov", nombre: r.s.nombre, monto: centavos(total.value), fecha: hoyF() } };
    filas.forEach(f => { const a = finanzas().find(x => x.id === f.p.id), m = centavos(f.entrada.value); if (a && m) ev[a.id] = { ...sinId(a), apartado: centavos((a.apartado || 0) + m) }; });
    cambiarF(ev, "Listo, tu pago quedó repartido");
  }, "Repartir");
}
function prepararFinanzas() {
  $("finCerrar").onclick = () => $("fin").close();
  $("fin").onclick = e => { if (e.target === $("fin")) $("fin").close(); };
}
