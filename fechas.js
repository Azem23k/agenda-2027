// Fechas especiales, de diciembre de 2026 a diciembre de 2027: "mes-día": nombres.
// Un * al final marca los días de descanso oficial en México.
// Las fechas del calendario islámico dependen de la luna y pueden moverse un día.
window.FECHAS = (() => {
  const f = {
    2026: {
      "12-01": "Día Mundial de la Lucha contra el Sida", "12-05": "Empieza Janucá", "12-10": "Día de los Derechos Humanos",
      "12-12": "Día de la Virgen de Guadalupe", "12-16": "Empiezan las posadas", "12-21": "Empieza el invierno",
      "12-24": "Nochebuena", "12-25": "Navidad*", "12-28": "Día de los Inocentes", "12-31": "Nochevieja"
    },
    2027: {
      "01-01": "Año Nuevo*", "01-06": "Día de Reyes",
      "02-01": "Descanso por el Día de la Constitución*", "02-02": "Día de la Candelaria", "02-05": "Día de la Constitución",
      "02-06": "Año Nuevo chino", "02-08": "Empieza el Ramadán (aprox.)", "02-09": "Martes de Carnaval", "02-10": "Miércoles de Ceniza",
      "02-14": "Día del Amor y la Amistad", "02-24": "Día de la Bandera",
      "03-08": "Día Internacional de la Mujer", "03-09": "Eid al-Fitr, fin del Ramadán (aprox.)", "03-15": "Descanso por el natalicio de Benito Juárez*",
      "03-17": "Día de San Patricio", "03-20": "Empieza la primavera", "03-21": "Domingo de Ramos|Natalicio de Benito Juárez",
      "03-25": "Jueves Santo", "03-26": "Viernes Santo", "03-28": "Domingo de Pascua",
      "04-22": "Día de la Tierra|Pésaj, Pascua judía", "04-23": "Día del Libro", "04-30": "Día del Niño",
      "05-01": "Día del Trabajo*", "05-05": "Batalla de Puebla", "05-10": "Día de las Madres", "05-15": "Día del Maestro", "05-16": "Eid al-Adha (aprox.)",
      "06-05": "Día Mundial del Medio Ambiente", "06-06": "Elecciones en México*", "06-20": "Día del Padre", "06-21": "Empieza el verano",
      "07-04": "Independencia de Estados Unidos", "07-30": "Día Internacional de la Amistad",
      "08-02": "Eclipse total de Sol en España y el norte de África",
      "09-15": "Noche del Grito", "09-16": "Día de la Independencia*", "09-21": "Día Internacional de la Paz", "09-23": "Empieza el otoño",
      "10-02": "Rosh Hashaná, Año Nuevo judío", "10-11": "Yom Kipur", "10-12": "Día de la Raza", "10-29": "Diwali", "10-31": "Halloween",
      "11-01": "Día de Todos los Santos", "11-02": "Día de Muertos", "11-15": "Descanso por la Revolución Mexicana*", "11-20": "Día de la Revolución",
      "11-25": "Día de Acción de Gracias", "11-26": "Black Friday",
      "12-01": "Día Mundial de la Lucha contra el Sida", "12-10": "Día de los Derechos Humanos", "12-12": "Día de la Virgen de Guadalupe",
      "12-16": "Empiezan las posadas", "12-21": "Empieza el invierno", "12-24": "Nochebuena", "12-25": "Navidad*|Empieza Janucá",
      "12-28": "Día de los Inocentes", "12-31": "Nochevieja"
    }
  };
  const r = {};
  for (const a in f) for (const d in f[a]) r[`${a}-${d}`] = f[a][d].split("|").map(n => ({ nombre: n.replace("*", ""), descanso: n.endsWith("*") }));
  return r;
})();
