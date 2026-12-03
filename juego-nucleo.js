/*
  Rumbo a Brasil: game logic only, with no drawing and no DOM.
  It runs the same in the browser (window.JuegoNucleo) and in Node (tests).

  Coordinates: x grows to the right (0 is the left edge of the screen) and
  "alt" is height above the ground, growing upwards. The screen is 400 units
  wide by default (e.ancho); the drawing code scales it to the real size.
*/
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.JuegoNucleo = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var ANCHO = 400;
  var X_JUGADOR = 72;
  var RADIO = 24;
  var PIERNAS = 18;
  var GRAVEDAD = 2200;
  var IMPULSO = 700;
  var SUJETAR_MAX = 0.25;
  var SUJETAR_FACTOR = 0.4;
  var CAIDA_FACTOR = 2.6;
  var BUFFER = 0.12;
  var KM_POR_U = 0.25;
  var VEL_BASE = 260;
  var VEL_RAMPA = 0.014;
  var VEL_MAX = 640;
  var VEL_BALA = 520;
  var MUNICION_MAX = 5;
  var BONO_ENFUNDAR = 100;
  var BONO_TUMBAR = 50;
  var INVENCIBLE = 4;
  var HOLGURA = 3;
  var SUBPASO = 1 / 120;

  var ETAPAS = [
    { id: "gasteiz", nombre: "Vitoria-Gasteiz", desde: 0, aviso: "Saliendo de Gasteiz" },
    { id: "atlantico", nombre: "Sobre el Atlántico", desde: 1000, aviso: "Cruzando el charco" },
    { id: "brasil", nombre: "Brasil", desde: 8000, aviso: "Bem-vinda ao Brasil" },
    { id: "carnaval", nombre: "Carnaval", desde: 10000, aviso: "¡Carnaval!" }
  ];

  // Ground pieces: x is the left edge. Flyers: x is the centre.
  var PATRONES = {
    peq: [{ t: "pene", h: 38, w: 30, dx: 0 }],
    med: [{ t: "pene", h: 56, w: 34, dx: 0 }],
    grande: [{ t: "pene", h: 78, w: 40, dx: 0 }],
    pareja: [{ t: "pene", h: 50, w: 32, dx: 0 }, { t: "pene", h: 40, w: 30, dx: 36 }],
    trio: [
      { t: "pene", h: 36, w: 28, dx: 0 },
      { t: "pene", h: 46, w: 30, dx: 32 },
      { t: "pene", h: 36, w: 28, dx: 66 }
    ],
    vbajo: [{ t: "volador", alt: 32, dx: 30 }],
    valto: [{ t: "volador", alt: 110, dx: 30 }]
  };

  var PESOS = [
    { peq: 4, med: 3, grande: 1, pareja: 1 },
    { peq: 2, med: 3, grande: 2, pareja: 2, vbajo: 2, valto: 2 },
    { med: 2, grande: 2, pareja: 2, trio: 1, vbajo: 2, valto: 2 },
    { grande: 2, pareja: 2, trio: 2, vbajo: 2, valto: 2 }
  ];

  var VOLADOR_LARGO = 60;
  var VOLADOR_GROSOR = 18;
  var VOLADOR_VAIVEN = 5;

  var LOGROS = [
    { id: "primera", nombre: "Primera de muchas", texto: "Esquiva tu primera polla." },
    { id: "fuera", nombre: "Agur, Gasteiz", texto: "Sal de Vitoria (1.000 km)." },
    { id: "charco", nombre: "Medio charco", texto: "Llega a 4.000 km." },
    { id: "brasil", nombre: "Bem-vinda", texto: "Llega a Brasil (8.000 km)." },
    { id: "carnaval", nombre: "Reina del Carnaval", texto: "Llega a 10.000 km." },
    { id: "segura", nombre: "Sexo seguro", texto: "Enfunda 10 en una partida." },
    { id: "pacifista", nombre: "A pelo", texto: "Llega a Brasil sin gastar ni un condón." },
    { id: "caipi", nombre: "Una más y nos vamos", texto: "Bebe 3 caipirinhas en una partida." },
    { id: "cien", nombre: "Experta en esquivar", texto: "Esquiva 100 en una partida." },
    { id: "terca", nombre: "Terca como una gasteiztarra", texto: "Juega 25 partidas." }
  ];

  function azar(e) {
    // mulberry32. The state lives in e so a copy of e replays the same future.
    var t = (e.semilla = (e.semilla + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function crear(semilla, ancho) {
    return {
      fase: "listo",
      semilla: (semilla >>> 0) || 1,
      ancho: ancho || ANCHO,
      t: 0,
      dist: 0,
      vel: VEL_BASE,
      bono: 0,
      jugador: {
        alt: 0,
        vy: 0,
        suelo: true,
        sujeta: false,
        sujetado: 0,
        rapida: false,
        buffer: 0,
        invencible: 0,
        paso: 0
      },
      cosas: [],
      balas: [],
      proxima: 520,
      generados: 0,
      municion: 0,
      enfundados: 0,
      disparos: 0,
      caipis: 0,
      esquivadas: 0,
      etapa: 0,
      causa: null,
      eventos: [],
      sigId: 1
    };
  }

  function km(e) {
    return Math.floor(e.dist * KM_POR_U + e.bono);
  }

  function etapaDe(kms) {
    var i = 0;
    for (var n = 0; n < ETAPAS.length; n++) if (kms >= ETAPAS[n].desde) i = n;
    return i;
  }

  function velocidadDe(dist) {
    return Math.min(VEL_MAX, VEL_BASE + dist * VEL_RAMPA);
  }

  function altCentro(j) {
    return j.alt + PIERNAS + RADIO;
  }

  function empezar(e) {
    if (e.fase === "listo") e.fase = "jugando";
  }

  function saltarYa(e) {
    var j = e.jugador;
    j.vy = IMPULSO;
    j.suelo = false;
    j.buffer = 0;
    j.sujetado = 0;
    j.rapida = false;
    e.eventos.push({ tipo: "salto" });
  }

  function pulsar(e) {
    empezar(e);
    if (e.fase !== "jugando") return;
    var j = e.jugador;
    j.sujeta = true;
    if (j.suelo) saltarYa(e);
    else j.buffer = BUFFER;
  }

  function soltar(e) {
    e.jugador.sujeta = false;
  }

  function bajar(e) {
    if (e.fase === "jugando" && !e.jugador.suelo) e.jugador.rapida = true;
  }

  function disparar(e) {
    if (e.fase !== "jugando" || e.municion <= 0) return false;
    e.municion -= 1;
    e.disparos += 1;
    e.balas.push({ x: X_JUGADOR + RADIO, alt: altCentro(e.jugador), giro: 0 });
    e.eventos.push({ tipo: "disparo" });
    return true;
  }

  function pausar(e) {
    if (e.fase === "jugando") e.fase = "pausa";
  }

  function seguir(e) {
    if (e.fase === "pausa") {
      e.fase = "jugando";
      e.jugador.sujeta = false;
    }
  }

  // Geometry ----------------------------------------------------------------

  function circuloRect(cx, cy, r, x1, y1, x2, y2) {
    var px = Math.max(x1, Math.min(cx, x2));
    var py = Math.max(y1, Math.min(cy, y2));
    var dx = cx - px;
    var dy = cy - py;
    return dx * dx + dy * dy < r * r;
  }

  function rectRect(a, b) {
    return a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  }

  function altVolador(c) {
    return c.alt + Math.sin(c.vaiven) * VOLADOR_VAIVEN;
  }

  // Hit boxes as [x1, alt1, x2, alt2], already a little forgiving.
  function cajas(c) {
    if (c.t === "pene") {
      return [
        [c.x + c.w * 0.27 + HOLGURA, 0, c.x + c.w * 0.73 - HOLGURA, c.h - HOLGURA],
        [c.x + HOLGURA, 0, c.x + c.w - HOLGURA, c.h * 0.3]
      ];
    }
    if (c.t === "volador") {
      var a = altVolador(c);
      return [[
        c.x - VOLADOR_LARGO / 2 + HOLGURA,
        a - VOLADOR_GROSOR / 2 + 1,
        c.x + VOLADOR_LARGO / 2 - HOLGURA,
        a + VOLADOR_GROSOR / 2 - 1
      ]];
    }
    return [];
  }

  function chocaJugador(j, c) {
    var cy = altCentro(j);
    var r = RADIO - HOLGURA;
    var piernas = [X_JUGADOR - 7, j.alt, X_JUGADOR + 7, j.alt + PIERNAS];
    var lista = cajas(c);
    for (var i = 0; i < lista.length; i++) {
      var k = lista[i];
      if (circuloRect(X_JUGADOR, cy, r, k[0], k[1], k[2], k[3])) return true;
      if (rectRect(piernas, k)) return true;
    }
    return false;
  }

  function cogeObjeto(j, c) {
    var dx = X_JUGADOR - c.x;
    var dy = altCentro(j) - c.alt;
    var r = RADIO + 14;
    return dx * dx + dy * dy < r * r;
  }

  function balaToca(b, c) {
    var lista = cajas(c);
    for (var i = 0; i < lista.length; i++) {
      var k = lista[i];
      if (circuloRect(b.x, b.alt, 10, k[0] - 4, k[1], k[2] + 4, k[3] + 10)) return true;
    }
    return false;
  }

  function finDe(c) {
    if (c.t === "volador") return c.x + VOLADOR_LARGO / 2;
    if (c.t === "pene") return c.x + c.w;
    return c.x + 14;
  }

  function peligroso(c) {
    return (c.t === "pene" || c.t === "volador") && !c.enfundado && !c.tumbado;
  }

  // Spawning ----------------------------------------------------------------

  function elegir(e, pesos) {
    var total = 0;
    var k;
    for (k in pesos) total += pesos[k];
    var r = azar(e) * total;
    for (k in pesos) {
      r -= pesos[k];
      if (r < 0) return k;
    }
    return k;
  }

  var TONOS = 5;

  function huecoMinimo(vel) {
    return vel * 0.72 + 130;
  }

  function generar(e) {
    var etapa = e.etapa;
    var nombre = elegir(e, PESOS[etapa]);
    var piezas = PATRONES[nombre];
    var x0 = e.ancho + 40;
    var ancho = 0;
    var tono = Math.floor(azar(e) * TONOS);
    for (var i = 0; i < piezas.length; i++) {
      var p = piezas[i];
      var c = { id: e.sigId++, t: p.t, tono: tono, contado: false, enfundado: false, tumbado: false };
      if (p.t === "pene") {
        c.x = x0 + p.dx;
        c.w = p.w;
        c.h = p.h;
        ancho = Math.max(ancho, p.dx + p.w);
      } else {
        c.x = x0 + p.dx;
        c.alt = p.alt;
        c.vaiven = azar(e) * Math.PI * 2;
        c.aleteo = 0;
        ancho = Math.max(ancho, p.dx + VOLADOR_LARGO / 2);
      }
      e.cosas.push(c);
    }

    var minimo = huecoMinimo(e.vel);
    var hueco = minimo + azar(e) * minimo * 0.7;
    if (etapa === 3) hueco *= 0.92;
    hueco = Math.max(hueco, minimo * 0.92);
    e.proxima = ancho + hueco;
    e.generados += 1;

    var medio = x0 + ancho + hueco * 0.5;
    var probCondon = etapa === 0 ? 0.35 : 0.28;
    if (e.generados === 2 || azar(e) < probCondon) {
      e.cosas.push({ id: e.sigId++, t: "condon", x: medio, alt: 28 + azar(e) * 78, cogido: false, giro: azar(e) * 6 });
    } else if (etapa >= 2 && azar(e) < 0.08) {
      e.cosas.push({ id: e.sigId++, t: "caipi", x: medio, alt: 60 + azar(e) * 40, cogido: false, giro: 0 });
    }
  }

  // Simulation --------------------------------------------------------------

  function enfundar(e, c) {
    c.enfundado = true;
    e.enfundados += 1;
    e.bono += BONO_ENFUNDAR;
    e.eventos.push({ tipo: "enfundar", x: c.t === "pene" ? c.x + c.w / 2 : c.x, alt: c.t === "pene" ? c.h : altVolador(c), bono: BONO_ENFUNDAR });
  }

  function tumbar(e, c) {
    c.tumbado = true;
    c.vx = 260;
    c.vAlt = 520;
    c.altT = c.t === "pene" ? 0 : altVolador(c);
    c.giroT = 0;
    e.bono += BONO_TUMBAR;
    e.eventos.push({ tipo: "tumbar", x: c.x, alt: 60, bono: BONO_TUMBAR });
  }

  function subpaso(e, h) {
    e.t += h;
    e.vel = velocidadDe(e.dist);
    var dx = e.vel * h;
    e.dist += dx;

    var j = e.jugador;
    if (j.invencible > 0) j.invencible = Math.max(0, j.invencible - h);
    if (j.buffer > 0) j.buffer = Math.max(0, j.buffer - h);
    if (!j.suelo) {
      var g = GRAVEDAD;
      if (j.rapida) g *= CAIDA_FACTOR;
      else if (j.sujeta && j.vy > 0 && j.sujetado < SUJETAR_MAX) {
        g *= SUJETAR_FACTOR;
        j.sujetado += h;
      }
      j.vy -= g * h;
      j.alt += j.vy * h;
      if (j.alt <= 0) {
        j.alt = 0;
        j.vy = 0;
        j.suelo = true;
        j.rapida = false;
        e.eventos.push({ tipo: "aterriza" });
        if (j.buffer > 0) saltarYa(e);
      }
    } else {
      j.paso += dx;
    }

    var i;
    var c;
    for (i = 0; i < e.cosas.length; i++) {
      c = e.cosas[i];
      if (c.tumbado) {
        c.x += (c.vx - e.vel) * h;
        c.altT += c.vAlt * h;
        c.vAlt -= 1500 * h;
        c.giroT += 9 * h;
      } else {
        c.x -= dx;
      }
      if (c.t === "volador") {
        c.vaiven += h * 3.2;
        c.aleteo += h * 18;
      }
      if (c.giro !== undefined) c.giro += h * 2;
    }

    for (i = 0; i < e.balas.length; i++) {
      var b = e.balas[i];
      b.x += VEL_BALA * h;
      b.giro += h * 14;
      for (var k = 0; k < e.cosas.length; k++) {
        c = e.cosas[k];
        if (!peligroso(c)) continue;
        if (balaToca(b, c)) {
          enfundar(e, c);
          b.usada = true;
          break;
        }
      }
    }
    e.balas = e.balas.filter(function (bala) {
      return !bala.usada && bala.x < e.ancho + 40;
    });

    for (i = 0; i < e.cosas.length; i++) {
      c = e.cosas[i];
      if ((c.t === "condon" || c.t === "caipi") && !c.cogido && cogeObjeto(j, c)) {
        c.cogido = true;
        if (c.t === "condon") {
          if (e.municion < MUNICION_MAX) e.municion += 1;
          e.eventos.push({ tipo: "condon", x: c.x, alt: c.alt });
        } else {
          e.caipis += 1;
          j.invencible = INVENCIBLE;
          e.eventos.push({ tipo: "caipi", x: c.x, alt: c.alt });
        }
        continue;
      }
      if (!peligroso(c)) continue;
      if (!c.contado && finDe(c) < X_JUGADOR - RADIO) {
        c.contado = true;
        e.esquivadas += 1;
        continue;
      }
      if (chocaJugador(j, c)) {
        if (j.invencible > 0) {
          tumbar(e, c);
        } else {
          e.fase = "fin";
          e.causa = c.t === "volador" ? "volador" : c.h >= 70 ? "grande" : "pene";
          e.eventos.push({ tipo: "golpe", causa: e.causa });
          return;
        }
      }
    }

    e.cosas = e.cosas.filter(function (cosa) {
      if (cosa.cogido) return false;
      if (cosa.tumbado) return cosa.altT > -120 && cosa.x < e.ancho + 120;
      return finDe(cosa) > -60;
    });

    e.proxima -= dx;
    if (e.proxima <= 0) generar(e);

    var etapa = etapaDe(km(e));
    if (etapa > e.etapa) {
      e.etapa = etapa;
      e.eventos.push({ tipo: "etapa", etapa: etapa });
    }
  }

  function paso(e, dt) {
    if (e.fase !== "jugando") return;
    var resto = Math.min(Math.max(dt, 0), 0.1);
    while (resto > 1e-9 && e.fase === "jugando") {
      var h = Math.min(resto, SUBPASO);
      subpaso(e, h);
      resto -= h;
    }
  }

  // Texts and achievements ---------------------------------------------------

  var FRASES = [
    { hasta: 300, textos: [
      "Ni has salido de Gasteiz. Ni de Lakua.",
      "Te has tropezado en la Virgen Blanca. Clásico.",
      "Así no llegas ni a Bilbao."
    ] },
    { hasta: 1000, textos: [
      "Gasteiz no te deja ir. Normal.",
      "Te has quedado en Vitoria. Hay sitios peores. Pocos, pero hay.",
      "Casi sales de Álava. Casi."
    ] },
    { hasta: 4000, textos: [
      "Medio Atlántico. Los peces ya te conocen.",
      "Te has quedado flotando entre Gasteiz y la caipirinha.",
      "En el avión también hay pollas. Quién lo diría."
    ] },
    { hasta: 8000, textos: [
      "Desde aquí ya se huele la feijoada.",
      "A un paso de Brasil. Las pollas te persiguen hasta el final.",
      "Casi llegas. Brasil puede esperar un poco más."
    ] },
    { hasta: 10000, textos: [
      "Has llegado a Brasil. Ahora a sobrevivir allí.",
      "Bem-vinda. Brasil está lleno de lo mismo, pero con más sol.",
      "Llegaste. Los de Gasteiz lloran un poco."
    ] },
    { hasta: Infinity, textos: [
      "Reina del Carnaval. Nadie te para.",
      "Más kilómetros que el avión. Para ya, que es tarde.",
      "Ni el Carnaval puede contigo."
    ] }
  ];

  var POR_CAUSA = {
    volador: "Te ha dado una polla voladora. Pasa más de lo que crees.",
    grande: "Esa era demasiado grande hasta para ti.",
    pene: "Tropezar con una polla: clásico de sábado."
  };

  function fraseFinal(kms, causa, r) {
    var tramo = FRASES[FRASES.length - 1];
    for (var i = 0; i < FRASES.length; i++) {
      if (kms < FRASES[i].hasta) {
        tramo = FRASES[i];
        break;
      }
    }
    var lista = tramo.textos.slice();
    if (causa && POR_CAUSA[causa]) lista.push(POR_CAUSA[causa]);
    var n = Math.floor((r === undefined ? Math.random() : r) * lista.length);
    return lista[Math.min(n, lista.length - 1)];
  }

  function logrosNuevos(e, ya, partidas) {
    var nuevos = [];
    var k = km(e);
    function poner(id, cumple) {
      if (cumple && !ya[id]) nuevos.push(id);
    }
    poner("primera", e.esquivadas >= 1);
    poner("fuera", k >= 1000);
    poner("charco", k >= 4000);
    poner("brasil", k >= 8000);
    poner("carnaval", k >= 10000);
    poner("segura", e.enfundados >= 10);
    poner("pacifista", k >= 8000 && e.disparos === 0);
    poner("caipi", e.caipis >= 3);
    poner("cien", e.esquivadas >= 100);
    poner("terca", (partidas || 0) >= 25);
    return nuevos;
  }

  function formatoKm(n) {
    var s = String(Math.max(0, Math.floor(n)));
    return s.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + " km";
  }

  return {
    ANCHO: ANCHO,
    X_JUGADOR: X_JUGADOR,
    RADIO: RADIO,
    PIERNAS: PIERNAS,
    GRAVEDAD: GRAVEDAD,
    IMPULSO: IMPULSO,
    KM_POR_U: KM_POR_U,
    VEL_BASE: VEL_BASE,
    VEL_MAX: VEL_MAX,
    MUNICION_MAX: MUNICION_MAX,
    BONO_ENFUNDAR: BONO_ENFUNDAR,
    INVENCIBLE: INVENCIBLE,
    VOLADOR_LARGO: VOLADOR_LARGO,
    VOLADOR_GROSOR: VOLADOR_GROSOR,
    ETAPAS: ETAPAS,
    PATRONES: PATRONES,
    PESOS: PESOS,
    LOGROS: LOGROS,
    azar: azar,
    crear: crear,
    empezar: empezar,
    pulsar: pulsar,
    soltar: soltar,
    bajar: bajar,
    disparar: disparar,
    pausar: pausar,
    seguir: seguir,
    paso: paso,
    km: km,
    etapaDe: etapaDe,
    velocidadDe: velocidadDe,
    altCentro: altCentro,
    altVolador: altVolador,
    cajas: cajas,
    chocaJugador: chocaJugador,
    huecoMinimo: huecoMinimo,
    generar: generar,
    fraseFinal: fraseFinal,
    logrosNuevos: logrosNuevos,
    formatoKm: formatoKm
  };
});
