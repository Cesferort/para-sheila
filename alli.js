/*
  "Allí" (two clocks, weather, dictionary) and "Vales".
  The pure helpers at the top are shared with the Node tests; the DOM part
  only runs in the browser.
*/
(function (raiz, fabrica) {
  var api = fabrica();
  if (typeof module === "object" && module.exports) module.exports = api;
  else {
    raiz.Alli = api;
    if (typeof document !== "undefined") api.montar(document);
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Change this when we know the city. Brazil (except a few far-west states)
  // is on America/Sao_Paulo, so the clock is right for most cities anyway.
  var DESTINO = {
    nombre: "Brasil",
    zona: "America/Sao_Paulo",
    lat: -23.55,
    lon: -46.63
  };

  var GASTEIZ = {
    nombre: "Gasteiz",
    zona: "Europe/Madrid",
    lat: 42.8467,
    lon: -2.6716
  };

  var DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  var DIAS_EN = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  function partes(zona, fecha) {
    var p = new Intl.DateTimeFormat("en-US", {
      timeZone: zona,
      hourCycle: "h23",
      weekday: "short",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    }).formatToParts(fecha);
    var o = {};
    for (var i = 0; i < p.length; i++) o[p[i].type] = p[i].value;
    return {
      anio: Number(o.year),
      mes: Number(o.month),
      dia: Number(o.day),
      hora: Number(o.hour) % 24,
      minuto: Number(o.minute),
      semana: DIAS_EN[o.weekday]
    };
  }

  // Minutes the zone is ahead of UTC at that moment.
  function desfase(zona, fecha) {
    var p = partes(zona, fecha);
    var comoUtc = Date.UTC(p.anio, p.mes - 1, p.dia, p.hora, p.minuto);
    var redondo = Math.floor(fecha.getTime() / 60000) * 60000;
    return Math.round((comoUtc - redondo) / 60000);
  }

  function dosCifras(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function textoDiferencia(minutos) {
    var horas = Math.abs(minutos) / 60;
    var cuanto = (horas % 1 === 0 ? String(horas) : horas.toFixed(1).replace(".", ",")) + (horas === 1 ? " hora" : " horas");
    if (minutos === 0) return "Vais a la misma hora. Raro, pero vale.";
    if (minutos > 0) return "Gasteiz va " + cuanto + " por delante.";
    return "Gasteiz va " + cuanto + " por detrás.";
  }

  // What the people back home are probably doing.
  function queHacen(hora, semana) {
    var finde = semana === 0 || semana === 6;
    var nocheDeFiesta = (semana === 5 || semana === 6) && hora >= 23 || (semana === 6 || semana === 0) && hora < 6;
    if (nocheDeFiesta) return "Están por el Casco Viejo. No esperes respuestas con sentido.";
    if (semana === 4 && hora >= 19 && hora < 24) return "Es jueves: pintxo-pote. Te echamos de menos (y bebemos por ti).";
    if (hora < 8) return "Duermen. Si llamas, que sea por algo gordo.";
    if (finde && hora < 14) return "Finde: vermut, monte o resaca. Elige.";
    if (hora < 14) return "Currando. O haciendo que curran.";
    if (hora < 16) return "Comiendo. Luego, sobremesa larga.";
    if (hora < 20) return finde ? "Tarde de sofá y siesta. Buen momento para un audio." : "Tarde de recados. Contestan entre medias.";
    if (hora < 23) return "Cenando. Buen momento para llamar.";
    return "Ya en la cama, viendo series. Les puedes escribir.";
  }

  // What she should be doing, by her local time.
  function queHaces(hora) {
    if (hora < 6) return "¿Y tú qué haces despierta? A dormir.";
    if (hora < 10) return "Desayuna algo antes de echar de menos nada.";
    if (hora < 14) return "Ahí todavía es por la mañana. Aprovecha.";
    if (hora < 19) return "Tarde ahí. Si hay playa cerca, ya sabes.";
    return "Noche ahí. Una caipirinha no le hace daño a nadie.";
  }

  var CLIMA = {
    0: ["Despejado", "☀️"],
    1: ["Casi despejado", "🌤️"],
    2: ["Algo nublado", "⛅"],
    3: ["Nublado", "☁️"],
    45: ["Niebla", "🌫️"],
    48: ["Niebla", "🌫️"],
    51: ["Llovizna", "🌦️"],
    53: ["Llovizna", "🌦️"],
    55: ["Llovizna", "🌦️"],
    56: ["Llovizna helada", "🌧️"],
    57: ["Llovizna helada", "🌧️"],
    61: ["Lluvia", "🌧️"],
    63: ["Lluvia", "🌧️"],
    65: ["Lluvia fuerte", "🌧️"],
    66: ["Lluvia helada", "🌧️"],
    67: ["Lluvia helada", "🌧️"],
    71: ["Nieve", "❄️"],
    73: ["Nieve", "❄️"],
    75: ["Mucha nieve", "❄️"],
    77: ["Nieve", "❄️"],
    80: ["Chubascos", "🌦️"],
    81: ["Chubascos", "🌦️"],
    82: ["Chubascos fuertes", "⛈️"],
    85: ["Chubascos de nieve", "🌨️"],
    86: ["Chubascos de nieve", "🌨️"],
    95: ["Tormenta", "⛈️"],
    96: ["Tormenta con granizo", "⛈️"],
    99: ["Tormenta con granizo", "⛈️"]
  };

  function llueve(codigo) {
    return codigo >= 51 && codigo <= 67 || codigo >= 80 && codigo <= 82 || codigo >= 95;
  }

  function nieva(codigo) {
    return codigo >= 71 && codigo <= 77 || codigo === 85 || codigo === 86;
  }

  function describirClima(codigo, enGasteiz) {
    var c = CLIMA[codigo] || ["Tiempo raro", "🌡️"];
    if (enGasteiz && codigo >= 51 && codigo <= 55) return { texto: "Sirimiri", icono: c[1] };
    return { texto: c[0], icono: c[1] };
  }

  function comentarTiempo(aqui, alli) {
    var diferencia = Math.round(alli.temp - aqui.temp);
    if (nieva(aqui.codigo)) return "En Gasteiz nieva. Tú en chanclas. Hay justicia, pero no para nosotros.";
    if (alli.temp >= 35) return Math.round(alli.temp) + " grados ahí. Hidrátate. Con agua también.";
    if (llueve(aqui.codigo) && !llueve(alli.codigo)) return "Aquí llueve. Ahí no. No nos lo restriegues.";
    if (llueve(alli.codigo) && !llueve(aqui.codigo)) return "Hoy llueve más ahí que en Gasteiz. Eso no lo vimos venir.";
    if (diferencia < 0) return "Hoy hace más calor en Gasteiz que ahí. Apúntalo, no volverá a pasar.";
    if (diferencia >= 15) return diferencia + " grados más que aquí. Te odiamos un poco.";
    if (diferencia >= 8) return diferencia + " grados más que en Gasteiz. Ponte crema.";
    return "Casi el mismo tiempo que aquí. Como si no te hubieras ido.";
  }

  function haceCuanto(ms) {
    var min = Math.max(0, Math.round(ms / 60000));
    if (min < 1) return "Actualizado ahora mismo.";
    if (min < 60) return "Actualizado hace " + min + " min.";
    var h = Math.round(min / 60);
    if (h < 24) return "Actualizado hace " + h + (h === 1 ? " hora." : " horas.");
    var dias = Math.floor(h / 24);
    return "Actualizado hace " + dias + (dias === 1 ? " día." : " días.");
  }

  function urlTiempo() {
    return "https://api.open-meteo.com/v1/forecast?latitude=" + GASTEIZ.lat + "," + DESTINO.lat +
      "&longitude=" + GASTEIZ.lon + "," + DESTINO.lon +
      "&current=temperature_2m,weather_code&timezone=auto";
  }

  function leerTiempo(json) {
    if (!Array.isArray(json) || json.length < 2) return null;
    function uno(x) {
      if (!x || !x.current || typeof x.current.temperature_2m !== "number") return null;
      return { temp: x.current.temperature_2m, codigo: x.current.weather_code };
    }
    var a = uno(json[0]);
    var b = uno(json[1]);
    if (!a || !b) return null;
    return { aqui: a, alli: b };
  }

  // Dictionary ---------------------------------------------------------------

  var DICCIONARIO = [
    { tipo: "gasteiz", de: "Pintxo-pote", a: "No existe", nota: "Lo más parecido: un petisco con un chope en un boteco. Te tocará inventarlo." },
    { tipo: "gasteiz", de: "Kalimotxo", a: "Vinho com Coca", nota: "Te mirarán raro. Pide una caipirinha y disimula." },
    { tipo: "gasteiz", de: "Cuadrilla", a: "Galera / turma", nota: "Busca una pronto. La de aquí no se cambia." },
    { tipo: "gasteiz", de: "Sirimiri", a: "Garoa", nota: "En São Paulo también la tienen. Te sentirás en casa." },
    { tipo: "gasteiz", de: "¡Ostia!", a: "Nossa!", nota: "Sirve para todo: sorpresa, susto, cotilleo." },
    { tipo: "gasteiz", de: "Ir de potes", a: "Ir pro boteco", nota: "Mismo concepto. Más calor." },
    { tipo: "gasteiz", de: "Agur", a: "Tchau", nota: "Con ch. Y con beso." },
    { tipo: "gasteiz", de: "Kaixo", a: "Oi", nota: "Corto y con sonrisa." },
    { tipo: "gasteiz", de: "Eskerrik asko", a: "Obrigada", nota: "Obrigada, que eres chica. Obrigado lo dicen ellos." },
    { tipo: "gasteiz", de: "Majo / maja", a: "Gente boa", nota: "Para alguien que vale la pena." },
    { tipo: "gasteiz", de: "…, ¿pues?", a: "…, né?", nota: "La coletilla de allí. Te va a salir sola." },
    { tipo: "gasteiz", de: "¿Qué pasa?", a: "E aí?", nota: "Saludo de colegas." },
    { tipo: "gasteiz", de: "Goxua", a: "No hay", nota: "El brigadeiro es lo más cerca. Y no es poco." },
    { tipo: "gasteiz", de: "Txoko", a: "Churrasco na laje", nota: "Cocinar mucho, beber más, en la azotea." },
    { tipo: "gasteiz", de: "Hamaiketako", a: "Lanche", nota: "El picoteo de media mañana. Esto sí lo entienden." },
    { tipo: "gasteiz", de: "Fiestas de La Blanca", a: "Carnaval", nota: "Lo mismo, pero una semana entera y sin blusas." },
    { tipo: "gasteiz", de: "Gaupasa", a: "Virar a noite", nota: "No dormir. Allí se practica mucho." },
    { tipo: "gasteiz", de: "Neska / mutil", a: "Mina / cara", nota: "Cara es tío. No es la cara." },
    { tipo: "gasteiz", de: "Hace un frío que pela", a: "—", nota: "Esta frase ya no la vas a necesitar." },
    { tipo: "gasteiz", de: "Celedón", a: "—", nota: "Allí nadie baja del cielo con paraguas. Ni falta que hace." },
    { tipo: "falso", de: "Polvo", a: "Pulpo", nota: "Lo otro es transa. O algo más fuerte que no hace falta escribir aquí." },
    { tipo: "falso", de: "Exquisito", a: "Esquisito = raro", nota: "Si la comida está rica: gostoso. Ojo: gostosa, dicho a una persona, es que está buenísima." },
    { tipo: "falso", de: "Embarazada", a: "Grávida", nota: "Embaraçada es tener vergüenza. Que no se te cruce." },
    { tipo: "falso", de: "Propina", a: "Gorjeta", nota: "Propina allí es soborno. Cuidado en el bar." },
    { tipo: "falso", de: "Rapariga", a: "No la digas", nota: "En Portugal es chica. En Brasil es un insulto." },
    { tipo: "falso", de: "Pinga", a: "Cachaça", nota: "Pedir uma pinga es pedir aguardiente. Sin miedo." },
    { tipo: "falso", de: "Culo", a: "Bunda", nota: "Y cola es pegamento. O chuleta de examen." },
    { tipo: "falso", de: "Pelado", a: "Desnudo", nota: "Si te cortas el pelo, di cortei o cabelo." },
    { tipo: "falso", de: "Pegar", a: "Coger cosas", nota: "Pero pegar alguém es liarse con alguien." },
    { tipo: "falso", de: "Ficar com", a: "Liarse sin compromiso", nota: "No es quedar. Es lo que pasa después." },
    { tipo: "falso", de: "Brincar", a: "Jugar / bromear", nota: "Tô brincando: es broma." },
    { tipo: "falso", de: "Borracha", a: "Goma de borrar", nota: "La que va pedo es bêbada." },
    { tipo: "falso", de: "Oficina", a: "Taller", nota: "La oficina es o escritório." },
    { tipo: "falso", de: "Apellido", a: "Sobrenome", nota: "Apelido es el mote." },
    { tipo: "util", de: "Polla", a: "Pau, pinto, rola", nota: "Te vas a cansar de oírlo. En el juego también." },
    { tipo: "util", de: "Estar cachonda", a: "Estar com tesão", nota: "Por si acaso." },
    { tipo: "util", de: "Otra caipirinha, por favor", a: "Mais uma caipirinha, por favor", nota: "La frase más útil de esta lista." },
    { tipo: "util", de: "¿Dónde está el baño?", a: "Onde fica o banheiro?", nota: "La segunda más útil." },
    { tipo: "util", de: "Estoy de resaca", a: "Tô de ressaca", nota: "Se dice casi igual. Se sufre igual." },
    { tipo: "util", de: "No, gracias, tengo novio", a: "Não, obrigada, tenho namorado", nota: "Aunque no sea verdad." },
    { tipo: "util", de: "Echo de menos Gasteiz", a: "Tô com saudade de Gasteiz", nota: "Saudade: la palabra que tienen ellos para esto." },
    { tipo: "util", de: "Qué calor", a: "Que calor!", nota: "Igual. La vas a decir mucho." },
    { tipo: "util", de: "Vale", a: "Tá bom / beleza", nota: "Beleza vale para todo." }
  ];

  var TIPOS = { gasteiz: "De Gasteiz", falso: "Falsos amigos", util: "Para sobrevivir" };

  function normalizar(s) {
    return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[¡!¿?…,.]/g, "").trim();
  }

  function filtrar(lista, consulta, tipo) {
    var q = normalizar(consulta || "");
    return lista.filter(function (x) {
      if (tipo && tipo !== "todo" && x.tipo !== tipo) return false;
      if (!q) return true;
      return normalizar(x.de + " " + x.a + " " + x.nota).indexOf(q) !== -1;
    });
  }

  // Vouchers -----------------------------------------------------------------

  var VALES = [
    { id: "pintxo", titulo: "Un pintxo-pote pagado", texto: "Cuando vuelvas. Todos los pintxos que quieras de un jueves. Bueno, casi." },
    { id: "llamada", titulo: "Una videollamada a deshoras", texto: "Sin quejarnos de la hora. Ni de que sea la tercera de la semana." },
    { id: "audio", titulo: "Un audio de diez minutos", texto: "Con todos los cotilleos de Gasteiz que te estás perdiendo." },
    { id: "kalimotxo", titulo: "Un kalimotxo en el Casco", texto: "En la Cuesta, al sol, como si no te hubieras ido." },
    { id: "ex", titulo: "Un «no le escribas»", texto: "Para cuando estés a punto de escribirle a quien tú sabes. Canjéalo y te frenamos." },
    { id: "drama", titulo: "Escuchar tu drama sin dar consejos", texto: "Solo escuchar. Asentir. Decir «qué fuerte». Prometido." },
    { id: "sofa", titulo: "Una noche de sofá en casa", texto: "Peli, manta y cena cuando vuelvas. Tú eliges la peli." },
    { id: "maleta", titulo: "Llenarte la maleta", texto: "De lo que eches de menos de aquí, cuando alguien vaya a verte." },
    { id: "razon", titulo: "Un «tenías razón»", texto: "Lo decimos en voz alta, una vez, sobre lo que tú elijas." },
    { id: "visita", titulo: "Una visita a Brasil", texto: "Si hay pasta. Si no hay, también lo intentamos." },
    { id: "comodin", titulo: "Comodín", texto: "Lo que tú quieras. Dentro de lo legal. Más o menos." }
  ];

  function fechaCorta(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return new Intl.DateTimeFormat("es", { day: "numeric", month: "long" }).format(d);
  }

  function textoAviso(vale) {
    return "Canjeo el vale: " + vale.titulo + ". Os toca cumplir.";
  }

  // Storage that never throws.
  function leer(clave, porDefecto) {
    try {
      var v = localStorage.getItem(clave);
      return v == null ? porDefecto : JSON.parse(v);
    } catch (e) {
      return porDefecto;
    }
  }

  function escribir(clave, valor) {
    try {
      localStorage.setItem(clave, JSON.stringify(valor));
    } catch (e) {}
  }

  function compartir(texto) {
    if (navigator.share) {
      return navigator.share({ text: texto }).catch(function () {});
    }
    window.open("https://wa.me/?text=" + encodeURIComponent(texto), "_blank", "noopener");
    return Promise.resolve();
  }

  // DOM ----------------------------------------------------------------------

  function montar(doc) {
    var $ = function (id) { return doc.getElementById(id); };
    if (!$("alli")) return;

    $("nombre-alli").textContent = DESTINO.nombre;

    function pintarRelojes() {
      var ahora = new Date();
      var a = partes(GASTEIZ.zona, ahora);
      var b = partes(DESTINO.zona, ahora);
      $("hora-aqui").textContent = dosCifras(a.hora) + ":" + dosCifras(a.minuto);
      $("hora-alli").textContent = dosCifras(b.hora) + ":" + dosCifras(b.minuto);
      $("dia-aqui").textContent = DIAS[a.semana];
      $("dia-alli").textContent = DIAS[b.semana];
      $("diferencia").textContent = textoDiferencia(desfase(GASTEIZ.zona, ahora) - desfase(DESTINO.zona, ahora));
      $("que-hacen").textContent = queHacen(a.hora, a.semana);
      $("que-haces").textContent = queHaces(b.hora);
    }

    function pintarTiempo(datos) {
      if (!datos) return;
      var aqui = describirClima(datos.aqui.codigo, true);
      var alli = describirClima(datos.alli.codigo, false);
      $("tiempo-aqui").textContent = aqui.icono + " " + Math.round(datos.aqui.temp) + "° · " + aqui.texto;
      $("tiempo-alli").textContent = alli.icono + " " + Math.round(datos.alli.temp) + "° · " + alli.texto;
      $("comentario-tiempo").textContent = comentarTiempo(datos.aqui, datos.alli);
      $("comentario-tiempo").hidden = false;
      $("actualizado").textContent = haceCuanto(Date.now() - datos.cuando);
    }

    var pidiendo = false;

    function pedirTiempo() {
      var guardado = leer("tiempo", null);
      if (guardado) pintarTiempo(guardado);
      if (pidiendo || !window.fetch) return;
      if (guardado && Date.now() - guardado.cuando < 20 * 60000) return;
      pidiendo = true;
      fetch(urlTiempo()).then(function (r) {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      }).then(function (json) {
        var datos = leerTiempo(json);
        if (!datos) throw new Error("formato");
        datos.cuando = Date.now();
        escribir("tiempo", datos);
        pintarTiempo(datos);
      }).catch(function () {
        if (!guardado) $("actualizado").textContent = "Sin conexión. El tiempo, cuando haya internet.";
      }).then(function () {
        pidiendo = false;
      });
    }

    // Dictionary
    var filtro = "todo";
    var buscar = $("buscar");
    var lista = $("diccionario");
    var chips = doc.querySelectorAll("[data-tipo]");

    function pintarDiccionario() {
      var items = filtrar(DICCIONARIO, buscar.value, filtro);
      lista.textContent = "";
      if (!items.length) {
        var nada = doc.createElement("p");
        nada.className = "nada";
        nada.textContent = "Nada. Pregunta en la galera.";
        lista.appendChild(nada);
        return;
      }
      for (var i = 0; i < items.length; i++) {
        var x = items[i];
        var fila = doc.createElement("div");
        fila.className = "palabra";
        var dt = doc.createElement("dt");
        dt.textContent = x.de;
        var etiqueta = doc.createElement("span");
        etiqueta.className = "etiqueta";
        etiqueta.textContent = TIPOS[x.tipo];
        dt.appendChild(etiqueta);
        var dd = doc.createElement("dd");
        var b = doc.createElement("b");
        b.textContent = x.a;
        dd.appendChild(b);
        var nota = doc.createElement("span");
        nota.textContent = x.nota;
        dd.appendChild(nota);
        fila.appendChild(dt);
        fila.appendChild(dd);
        lista.appendChild(fila);
      }
    }

    buscar.addEventListener("input", pintarDiccionario);
    for (var c = 0; c < chips.length; c++) {
      chips[c].addEventListener("click", function () {
        filtro = this.dataset.tipo;
        for (var k = 0; k < chips.length; k++) chips[k].setAttribute("aria-pressed", chips[k] === this ? "true" : "false");
        pintarDiccionario();
      });
    }
    pintarDiccionario();

    // Vouchers
    var listaVales = $("lista-vales");
    var armado = null;
    var temporizador = 0;

    function pintarVales() {
      var usados = leer("vales", {});
      listaVales.textContent = "";
      var quedan = 0;
      for (var i = 0; i < VALES.length; i++) {
        var v = VALES[i];
        var usado = usados[v.id];
        if (!usado) quedan += 1;
        var li = doc.createElement("li");
        li.className = "vale" + (usado ? " usado" : "");
        var h = doc.createElement("h3");
        h.textContent = v.titulo;
        var p = doc.createElement("p");
        p.textContent = v.texto;
        li.appendChild(h);
        li.appendChild(p);
        var pie = doc.createElement("div");
        pie.className = "pie-vale";
        if (usado) {
          var sello = doc.createElement("span");
          sello.className = "sello";
          sello.textContent = "Canjeado el " + fechaCorta(usado);
          pie.appendChild(sello);
          var avisar = doc.createElement("button");
          avisar.type = "button";
          avisar.className = "chico";
          avisar.textContent = "Avisar";
          avisar.dataset.avisar = v.id;
          pie.appendChild(avisar);
          var deshacer = doc.createElement("button");
          deshacer.type = "button";
          deshacer.className = "chico";
          deshacer.textContent = "Deshacer";
          deshacer.dataset.deshacer = v.id;
          pie.appendChild(deshacer);
        } else {
          var boton = doc.createElement("button");
          boton.type = "button";
          boton.className = "canjear" + (armado === v.id ? " armado" : "");
          boton.textContent = armado === v.id ? "¿Seguro? Toca otra vez" : "Canjear";
          boton.dataset.canjear = v.id;
          pie.appendChild(boton);
        }
        li.appendChild(pie);
        listaVales.appendChild(li);
      }
      $("quedan").textContent = quedan === 0 ? "Los has gastado todos. Ahora nos toca a nosotros." :
        quedan === 1 ? "Te queda 1 vale." : "Te quedan " + quedan + " vales.";
    }

    function buscarVale(id) {
      for (var i = 0; i < VALES.length; i++) if (VALES[i].id === id) return VALES[i];
      return null;
    }

    listaVales.addEventListener("click", function (ev) {
      var b = ev.target.closest("button");
      if (!b) return;
      var usados = leer("vales", {});
      if (b.dataset.canjear) {
        var id = b.dataset.canjear;
        if (armado !== id) {
          armado = id;
          window.clearTimeout(temporizador);
          temporizador = window.setTimeout(function () {
            armado = null;
            pintarVales();
          }, 3500);
          pintarVales();
          return;
        }
        armado = null;
        window.clearTimeout(temporizador);
        usados[id] = new Date().toISOString();
        escribir("vales", usados);
        pintarVales();
        var vale = buscarVale(id);
        if (vale) compartir(textoAviso(vale));
      } else if (b.dataset.avisar) {
        var v = buscarVale(b.dataset.avisar);
        if (v) compartir(textoAviso(v));
      } else if (b.dataset.deshacer) {
        delete usados[b.dataset.deshacer];
        escribir("vales", usados);
        pintarVales();
      }
    });

    pintarVales();

    var reloj = 0;
    function activar(vista) {
      window.clearInterval(reloj);
      if (vista === "alli" && doc.visibilityState !== "hidden") {
        pintarRelojes();
        pedirTiempo();
        reloj = window.setInterval(function () {
          pintarRelojes();
          var guardado = leer("tiempo", null);
          if (guardado) $("actualizado").textContent = haceCuanto(Date.now() - guardado.cuando);
          if (!guardado || Date.now() - guardado.cuando > 30 * 60000) pedirTiempo();
        }, 15000);
      }
    }

    doc.addEventListener("vista", function (ev) { activar(ev.detail); });
    doc.addEventListener("visibilitychange", function () {
      activar(doc.documentElement.dataset.vista);
    });
  }

  return {
    DESTINO: DESTINO,
    GASTEIZ: GASTEIZ,
    DICCIONARIO: DICCIONARIO,
    TIPOS: TIPOS,
    VALES: VALES,
    partes: partes,
    desfase: desfase,
    textoDiferencia: textoDiferencia,
    queHacen: queHacen,
    queHaces: queHaces,
    describirClima: describirClima,
    comentarTiempo: comentarTiempo,
    haceCuanto: haceCuanto,
    urlTiempo: urlTiempo,
    leerTiempo: leerTiempo,
    normalizar: normalizar,
    filtrar: filtrar,
    textoAviso: textoAviso,
    fechaCorta: fechaCorta,
    montar: montar
  };
});
