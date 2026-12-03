"use strict";

var test = require("node:test");
var assert = require("node:assert/strict");
var N = require("../juego-nucleo.js");

var DT = 1 / 60;

function correr(e, segundos, alPaso) {
  var t = 0;
  while (t < segundos && e.fase === "jugando") {
    if (alPaso) alPaso(e, t);
    N.paso(e, DT);
    t += DT;
  }
  return e;
}

function vacio(semilla) {
  // A running game with nothing to hit, so physics can be measured alone.
  var e = N.crear(semilla || 1);
  N.empezar(e);
  e.proxima = Infinity;
  return e;
}

function alturaMaxima(e, soltarEn) {
  var max = 0;
  var t = 0;
  N.pulsar(e);
  while (t < 2) {
    if (soltarEn !== undefined && t >= soltarEn) N.soltar(e);
    N.paso(e, DT);
    t += DT;
    max = Math.max(max, e.jugador.alt);
    if (e.jugador.suelo) break;
  }
  return { max: max, aire: t };
}

test("crear deja el juego listo y quieto", function () {
  var e = N.crear(7);
  assert.equal(e.fase, "listo");
  N.paso(e, 1);
  assert.equal(e.dist, 0, "no avanza antes de empezar");
  assert.equal(N.km(e), 0);
});

test("el primer toque empieza la partida y salta", function () {
  var e = N.crear(7);
  N.pulsar(e);
  assert.equal(e.fase, "jugando");
  assert.equal(e.jugador.suelo, false);
  assert.ok(e.eventos.some(function (ev) { return ev.tipo === "salto"; }));
});

test("un toque corto salta unos 110 y sujetar llega a unos 200", function () {
  var corto = alturaMaxima(vacio(), 0);
  var largo = alturaMaxima(vacio());
  assert.ok(corto.max > 100 && corto.max < 120, "toque corto: " + corto.max);
  assert.ok(largo.max > 185 && largo.max < 215, "sujetando: " + largo.max);
  assert.ok(largo.aire > corto.aire);
  assert.ok(corto.aire < 0.7, "aire con toque corto: " + corto.aire);
  assert.ok(largo.aire < 0.95, "aire sujetando: " + largo.aire);
});

test("el salto da para pasar la polla más grande con un toque corto", function () {
  var grande = N.PATRONES.grande[0];
  var r = alturaMaxima(vacio(), 0);
  assert.ok(r.max > grande.h + 20);
});

test("caer rápido acorta el salto", function () {
  var normal = alturaMaxima(vacio());
  var e = vacio();
  N.pulsar(e);
  N.paso(e, 0.2);
  N.bajar(e);
  var t = 0.2;
  while (!e.jugador.suelo && t < 2) {
    N.paso(e, DT);
    t += DT;
  }
  assert.ok(t < normal.aire - 0.15, "con caída rápida: " + t + " normal: " + normal.aire);
});

test("pulsar justo antes de aterrizar salta al tocar suelo", function () {
  var e = vacio();
  N.pulsar(e);
  N.soltar(e);
  while (e.jugador.alt > 8 || e.jugador.vy > 0) N.paso(e, DT);
  N.pulsar(e);
  assert.equal(e.jugador.suelo, false);
  var saltos = 0;
  for (var i = 0; i < 30; i++) {
    e.eventos = [];
    N.paso(e, DT);
    saltos += e.eventos.filter(function (ev) { return ev.tipo === "salto"; }).length;
  }
  assert.equal(saltos, 1, "el salto guardado se usa al aterrizar");
});

test("en el aire no se salta dos veces", function () {
  var e = vacio();
  N.pulsar(e);
  N.paso(e, 0.1);
  var vy = e.jugador.vy;
  N.pulsar(e);
  N.paso(e, DT);
  assert.ok(e.jugador.vy < vy);
});

test("la velocidad sube con la distancia y tiene tope", function () {
  assert.equal(N.velocidadDe(0), N.VEL_BASE);
  assert.ok(N.velocidadDe(10000) > N.VEL_BASE);
  assert.equal(N.velocidadDe(1e9), N.VEL_MAX);
});

test("las etapas van en orden", function () {
  assert.equal(N.etapaDe(0), 0);
  assert.equal(N.etapaDe(999), 0);
  assert.equal(N.etapaDe(1000), 1);
  assert.equal(N.etapaDe(7999), 1);
  assert.equal(N.etapaDe(8000), 2);
  assert.equal(N.etapaDe(10000), 3);
  assert.equal(N.etapaDe(99999), 3);
  for (var i = 1; i < N.ETAPAS.length; i++) assert.ok(N.ETAPAS[i].desde > N.ETAPAS[i - 1].desde);
});

test("se cambia de etapa con aviso", function () {
  var e = vacio();
  e.dist = 999 / N.KM_POR_U - 1;
  e.eventos = [];
  N.paso(e, 0.1);
  assert.equal(e.etapa, 1);
  assert.deepEqual(e.eventos.filter(function (ev) { return ev.tipo === "etapa"; }), [{ tipo: "etapa", etapa: 1 }]);
});

test("chocar con una polla en el suelo acaba la partida", function () {
  var e = vacio();
  e.cosas.push({ id: 1, t: "pene", x: N.X_JUGADOR + 40, w: 34, h: 56, tono: 0 });
  correr(e, 2);
  assert.equal(e.fase, "fin");
  assert.equal(e.causa, "pene");
  assert.ok(e.eventos.some(function (ev) { return ev.tipo === "golpe"; }));
});

test("la grande tiene su propia causa", function () {
  var e = vacio();
  e.cosas.push({ id: 1, t: "pene", x: N.X_JUGADOR + 40, w: 40, h: 78, tono: 0 });
  correr(e, 2);
  assert.equal(e.causa, "grande");
});

test("saltando a tiempo se esquiva y cuenta", function () {
  var e = vacio();
  e.cosas.push({ id: 1, t: "pene", x: N.X_JUGADOR + 120, w: 34, h: 56, tono: 0 });
  correr(e, 2, function (juego) {
    var c = juego.cosas[0];
    if (c && juego.jugador.suelo && c.x - N.X_JUGADOR < 70 && c.x > N.X_JUGADOR) N.pulsar(juego);
  });
  assert.equal(e.fase, "jugando");
  assert.equal(e.esquivadas, 1);
});

test("el volador alto se pasa por debajo sin saltar", function () {
  var e = vacio();
  e.cosas.push({ id: 1, t: "volador", x: N.X_JUGADOR + 120, alt: 110, vaiven: 0, aleteo: 0, tono: 0 });
  correr(e, 2);
  assert.equal(e.fase, "jugando");
  assert.equal(e.esquivadas, 1);
});

test("el volador alto da si saltas a su altura", function () {
  for (var fase = 0; fase < 6.3; fase += 0.7) {
    var e = vacio();
    e.cosas.push({ id: 1, t: "volador", x: N.X_JUGADOR, alt: 110, vaiven: fase, aleteo: 0 });
    e.jugador.suelo = false;
    e.jugador.alt = 60;
    assert.ok(N.chocaJugador(e.jugador, e.cosas[0]), "vaivén " + fase);
  }
});

test("el volador bajo da si no saltas", function () {
  var e = vacio();
  e.cosas.push({ id: 1, t: "volador", x: N.X_JUGADOR + 120, alt: 32, vaiven: 0, aleteo: 0, tono: 0 });
  correr(e, 2);
  assert.equal(e.fase, "fin");
  assert.equal(e.causa, "volador");
});

test("el volador bajo se salta con un toque", function () {
  var e = vacio();
  e.cosas.push({ id: 1, t: "volador", x: N.X_JUGADOR + 140, alt: 32, vaiven: 0, aleteo: 0, tono: 0 });
  correr(e, 2, function (juego) {
    var c = juego.cosas[0];
    if (c && juego.jugador.suelo && c.x - N.X_JUGADOR < 95 && c.x > N.X_JUGADOR) {
      N.pulsar(juego);
      N.soltar(juego);
    }
  });
  assert.equal(e.fase, "jugando");
});

test("coger condones da munición hasta el máximo", function () {
  var e = vacio();
  for (var i = 0; i < N.MUNICION_MAX + 2; i++) {
    e.cosas.push({ id: 10 + i, t: "condon", x: N.X_JUGADOR + 30 + i * 30, alt: 40, cogido: false, giro: 0 });
  }
  correr(e, 2);
  assert.equal(e.municion, N.MUNICION_MAX);
  assert.equal(e.cosas.filter(function (c) { return c.t === "condon"; }).length, 0);
});

test("sin munición no se dispara", function () {
  var e = vacio();
  assert.equal(N.disparar(e), false);
  assert.equal(e.balas.length, 0);
  assert.equal(e.disparos, 0);
});

test("disparar enfunda la polla, la vuelve inofensiva y da propina", function () {
  var e = vacio();
  e.municion = 1;
  e.cosas.push({ id: 1, t: "pene", x: N.X_JUGADOR + 200, w: 34, h: 56, tono: 0 });
  assert.equal(N.disparar(e), true);
  assert.equal(e.municion, 0);
  correr(e, 2);
  assert.equal(e.fase, "jugando", "ya no hace daño");
  assert.equal(e.enfundados, 1);
  assert.equal(e.bono, N.BONO_ENFUNDAR);
  assert.equal(e.esquivadas, 0, "enfundada no cuenta como esquivada");
  assert.equal(e.balas.length, 0);
});

test("la bala desde el suelo alcanza a la polla más pequeña y al volador bajo", function () {
  var objetivos = [
    { t: "pene", x: N.X_JUGADOR + 220, w: 30, h: 38 },
    { t: "volador", x: N.X_JUGADOR + 220, alt: 32, vaiven: 0, aleteo: 0 }
  ];
  objetivos.forEach(function (o) {
    var e = vacio();
    e.municion = 1;
    o.id = 1;
    e.cosas.push(o);
    N.disparar(e);
    correr(e, 1);
    assert.equal(e.enfundados, 1, o.t);
  });
});

test("la bala desde el suelo no toca al volador alto", function () {
  var e = vacio();
  e.municion = 1;
  e.cosas.push({ id: 1, t: "volador", x: N.X_JUGADOR + 220, alt: 110, vaiven: 0, aleteo: 0 });
  N.disparar(e);
  correr(e, 1);
  assert.equal(e.enfundados, 0);
});

test("la caipirinha hace invencible y tumba lo que toca", function () {
  var e = vacio();
  e.cosas.push({ id: 1, t: "caipi", x: N.X_JUGADOR + 10, alt: 40, cogido: false, giro: 0 });
  e.cosas.push({ id: 2, t: "pene", x: N.X_JUGADOR + 150, w: 40, h: 78, tono: 0 });
  correr(e, 1.5);
  assert.equal(e.fase, "jugando");
  assert.equal(e.caipis, 1);
  assert.ok(e.bono > 0);
  correr(e, N.INVENCIBLE);
  assert.equal(e.jugador.invencible, 0);
});

test("la misma semilla da la misma partida", function () {
  function partida() {
    var e = N.crear(1234);
    N.empezar(e);
    var log = [];
    correr(e, 20, function (juego) {
      if (juego.generados !== log.length) {
        log.push(juego.cosas.map(function (c) { return c.t + ":" + Math.round(c.x); }).join(","));
      }
    });
    return log.join("|") + "#" + e.fase + "#" + N.km(e);
  }
  assert.equal(partida(), partida());
});

test("los huecos siempre dejan aterrizar antes de lo siguiente", function () {
  for (var semilla = 1; semilla <= 40; semilla++) {
    var e = N.crear(semilla);
    N.empezar(e);
    for (var etapa = 0; etapa < N.ETAPAS.length; etapa++) {
      e.etapa = etapa;
      for (var vel = N.VEL_BASE; vel <= N.VEL_MAX; vel += 95) {
        e.vel = vel;
        e.cosas = [];
        N.generar(e);
        var peligro = e.cosas.filter(function (c) { return c.t === "pene" || c.t === "volador"; });
        var fin = Math.max.apply(null, peligro.map(function (c) {
          return c.t === "pene" ? c.x + c.w : c.x + N.VOLADOR_LARGO / 2;
        }));
        var hueco = e.ancho + 40 + e.proxima - fin;
        // Time between clearing this group and reaching the next one.
        assert.ok(hueco / vel > 0.75, "semilla " + semilla + " etapa " + etapa + " vel " + vel + " hueco " + hueco);
      }
    }
  }
});

test("los objetos aparecen en el hueco, no encima de un obstáculo", function () {
  for (var semilla = 1; semilla <= 200; semilla++) {
    var e = N.crear(semilla);
    N.empezar(e);
    e.etapa = semilla % 4;
    e.vel = N.VEL_BASE + (semilla % 5) * 90;
    N.generar(e);
    var premios = e.cosas.filter(function (c) { return c.t === "condon" || c.t === "caipi"; });
    var peligro = e.cosas.filter(function (c) { return c.t === "pene" || c.t === "volador"; });
    premios.forEach(function (p) {
      peligro.forEach(function (c) {
        var fin = c.t === "pene" ? c.x + c.w : c.x + N.VOLADOR_LARGO / 2;
        assert.ok(p.x - fin > 80, "semilla " + semilla);
      });
    });
  }
});

test("los voladores sólo salen después de Gasteiz", function () {
  for (var semilla = 1; semilla <= 300; semilla++) {
    var e = N.crear(semilla);
    N.empezar(e);
    N.generar(e);
    assert.equal(e.cosas.filter(function (c) { return c.t === "volador"; }).length, 0);
  }
});

test("la caipirinha sólo sale en Brasil o después", function () {
  for (var etapa = 0; etapa < 4; etapa++) {
    var hay = false;
    for (var semilla = 1; semilla <= 600; semilla++) {
      var e = N.crear(semilla);
      N.empezar(e);
      e.etapa = etapa;
      e.generados = 5;
      N.generar(e);
      if (e.cosas.some(function (c) { return c.t === "caipi"; })) hay = true;
    }
    assert.equal(hay, etapa >= 2, "etapa " + etapa);
  }
});

test("el segundo grupo siempre trae un condón para aprender", function () {
  for (var semilla = 1; semilla <= 50; semilla++) {
    var e = N.crear(semilla);
    N.empezar(e);
    N.generar(e);
    e.cosas = [];
    N.generar(e);
    assert.ok(e.cosas.some(function (c) { return c.t === "condon"; }), "semilla " + semilla);
  }
});

test("las cosas que salen de pantalla se borran", function () {
  var e = N.crear(5);
  N.empezar(e);
  var max = 0;
  correr(e, 30, function (juego) {
    juego.jugador.invencible = 10;
    max = Math.max(max, juego.cosas.length);
  });
  assert.ok(max < 25, "como mucho " + max);
});

test("dt grande o negativo no rompe la simulación", function () {
  var e = vacio();
  N.paso(e, 5);
  assert.ok(e.dist <= N.VEL_MAX * 0.1 + 1);
  var d = e.dist;
  N.paso(e, -1);
  assert.equal(e.dist, d);
});

test("pausa congela y seguir suelta el dedo", function () {
  var e = vacio();
  N.pulsar(e);
  N.pausar(e);
  var d = e.dist;
  N.paso(e, 1);
  assert.equal(e.dist, d);
  N.seguir(e);
  assert.equal(e.fase, "jugando");
  assert.equal(e.jugador.sujeta, false);
});

test("frases del final según kilómetros y causa", function () {
  assert.equal(N.fraseFinal(100, null, 0), "Ni has salido de Gasteiz. Ni de Lakua.");
  assert.match(N.fraseFinal(9000, null, 0), /Brasil/);
  assert.match(N.fraseFinal(20000, null, 0), /Carnaval/);
  assert.equal(N.fraseFinal(500, "volador", 0.9999), "Te ha dado una polla voladora. Pasa más de lo que crees.");
  for (var k = 0; k < 15000; k += 250) {
    for (var r = 0; r < 1; r += 0.1) assert.equal(typeof N.fraseFinal(k, "pene", r), "string");
  }
});

test("logros", function () {
  var e = N.crear(1);
  assert.deepEqual(N.logrosNuevos(e, {}, 0), []);
  e.esquivadas = 1;
  assert.deepEqual(N.logrosNuevos(e, {}, 0), ["primera"]);
  assert.deepEqual(N.logrosNuevos(e, { primera: true }, 0), []);
  e.dist = 8000 / N.KM_POR_U;
  var ids = N.logrosNuevos(e, {}, 25);
  ["primera", "fuera", "charco", "brasil", "pacifista", "terca"].forEach(function (id) {
    assert.ok(ids.indexOf(id) >= 0, id);
  });
  e.disparos = 1;
  assert.equal(N.logrosNuevos(e, {}, 0).indexOf("pacifista"), -1);
  var conocidos = N.LOGROS.map(function (l) { return l.id; });
  e.enfundados = 10;
  e.caipis = 3;
  e.esquivadas = 100;
  e.dist = 10000 / N.KM_POR_U;
  N.logrosNuevos(e, {}, 30).forEach(function (id) { assert.ok(conocidos.indexOf(id) >= 0, id); });
  assert.equal(N.logrosNuevos(e, {}, 30).length, conocidos.length - 1);
});

test("formato de kilómetros", function () {
  assert.equal(N.formatoKm(0), "0 km");
  assert.equal(N.formatoKm(999), "999 km");
  assert.equal(N.formatoKm(8000), "8.000 km");
  assert.equal(N.formatoKm(1234567.9), "1.234.567 km");
  assert.equal(N.formatoKm(-5), "0 km");
});

// A bot that looks ahead proves the game can always be beaten: every
// generated pattern has at least one way through without needing condoms.

var TICK = 1 / 30;
var HORIZONTE = 1.5;

var ACCIONES = {
  tap: [[0, "pulsar"], [TICK, "soltar"]],
  medio: [[0, "pulsar"], [0.12, "soltar"]],
  alto: [[0, "pulsar"], [0.3, "soltar"]],
  caer: [[0, "bajar"]]
};

function aplicar(e, accion) {
  N[accion](e);
}

function sobrevive(e, plan) {
  var copia = JSON.parse(JSON.stringify(e));
  copia.eventos = [];
  var t = 0;
  var i = 0;
  while (t < HORIZONTE && copia.fase === "jugando") {
    while (i < plan.length && plan[i][0] <= t + 1e-9) {
      aplicar(copia, plan[i][1]);
      i++;
    }
    N.paso(copia, TICK);
    t += TICK;
  }
  return copia.fase === "jugando";
}

function desplazar(plan, d) {
  return plan.map(function (p) { return [p[0] + d, p[1]]; });
}

function planes() {
  var lista = [[]];
  var nombres = Object.keys(ACCIONES);
  nombres.forEach(function (a) { lista.push(ACCIONES[a]); });
  nombres.forEach(function (a) {
    [0.25, 0.45, 0.65, 0.85].forEach(function (d) {
      nombres.forEach(function (b) {
        lista.push(ACCIONES[a].concat(desplazar(ACCIONES[b], d)));
      });
    });
  });
  [0.1, 0.2, 0.3].forEach(function (d) {
    nombres.forEach(function (b) { lista.push(desplazar(ACCIONES[b], d)); });
  });
  return lista;
}

var PLANES = planes();

function jugarBot(semilla, objetivoKm) {
  var e = N.crear(semilla);
  N.empezar(e);
  var cola = [];
  var t = 0;
  while (e.fase === "jugando" && N.km(e) < objetivoKm) {
    if (!cola.length && !sobrevive(e, [])) {
      for (var p = 1; p < PLANES.length; p++) {
        if (sobrevive(e, PLANES[p])) {
          cola = desplazar(PLANES[p], t).filter(function (x) { return x[0] <= t + 0.3; });
          break;
        }
      }
    }
    while (cola.length && cola[0][0] <= t + 1e-9) aplicar(e, cola.shift()[1]);
    e.eventos = [];
    N.paso(e, TICK);
    t += TICK;
  }
  return e;
}

test("un bot sin disparar llega al Carnaval con muchas semillas", { timeout: 600000 }, function () {
  var fallos = [];
  for (var semilla = 1; semilla <= 12; semilla++) {
    var e = jugarBot(semilla * 7919, 10500);
    if (e.fase !== "jugando") fallos.push("semilla " + semilla * 7919 + " murió en " + N.km(e) + " km (" + e.causa + ")");
    else assert.equal(e.etapa, 3);
  }
  assert.deepEqual(fallos, []);
});

// A bot closer to a person: it only reacts to what has been on screen for
// a while and has no idea what will spawn next.

var REACCION = 0.3;

function loQueVe(e) {
  var copia = JSON.parse(JSON.stringify(e));
  copia.eventos = [];
  copia.proxima = Infinity;
  var limite = copia.ancho - copia.vel * REACCION;
  function izquierda(c) { return c.t === "volador" ? c.x - 30 : c.x; }
  var vistas = copia.cosas.filter(function (c) { return izquierda(c) < limite; });
  copia.cosas = copia.cosas.filter(function (c) {
    if (izquierda(c) < limite) return true;
    // A group of ground pieces is seen as one thing.
    return c.t === "pene" && vistas.some(function (d) { return d.t === "pene" && c.x > d.x && c.x - d.x <= 70; });
  });
  return copia;
}

function sobreviveViendo(e, plan) {
  var copia = loQueVe(e);
  var t = 0;
  var i = 0;
  while (t < HORIZONTE && copia.fase === "jugando") {
    while (i < plan.length && plan[i][0] <= t + 1e-9) aplicar(copia, plan[i++][1]);
    N.paso(copia, TICK);
    t += TICK;
  }
  return copia.fase === "jugando";
}

function jugarPersona(semilla, objetivoKm, ancho, alPaso) {
  var e = N.crear(semilla, ancho);
  N.empezar(e);
  var cola = [];
  var t = 0;
  while (e.fase === "jugando" && N.km(e) < objetivoKm) {
    if (!cola.length && !sobreviveViendo(e, [])) {
      for (var p = 1; p < PLANES.length; p++) {
        if (sobreviveViendo(e, PLANES[p])) {
          cola = desplazar(PLANES[p], t).filter(function (x) { return x[0] <= t + 0.3; });
          break;
        }
      }
    }
    while (cola.length && cola[0][0] <= t + 1e-9) aplicar(e, cola.shift()[1]);
    e.eventos = [];
    N.paso(e, TICK);
    if (alPaso) alPaso(e);
    t += TICK;
  }
  return e;
}

test("reaccionando en 0,3 s a lo que se ve se llega al Carnaval", { timeout: 600000 }, function () {
  var fallos = [];
  [[400, 8], [740, 3]].forEach(function (caso) {
    for (var s = 1; s <= caso[1]; s++) {
      var semilla = s * 104729 + caso[0];
      var etapas = [];
      var e = jugarPersona(semilla, 11000, caso[0], function (x) {
        if (x.etapa !== etapas[etapas.length - 1]) etapas.push(x.etapa);
      });
      if (e.fase !== "jugando") fallos.push("ancho " + caso[0] + ", semilla " + semilla + ": " + N.km(e) + " km (" + e.causa + ")");
      else assert.deepEqual(etapas, [0, 1, 2, 3]);
    }
  });
  assert.deepEqual(fallos, []);
});

test("cada logro se puede conseguir por sí solo", function () {
  function base() {
    var e = N.crear(5);
    e.disparos = 1;
    return e;
  }
  var casos = {
    primera: function (e) { e.esquivadas = 1; },
    fuera: function (e) { e.dist = 1000 / N.KM_POR_U; },
    charco: function (e) { e.dist = 4000 / N.KM_POR_U; },
    brasil: function (e) { e.dist = 8000 / N.KM_POR_U; },
    carnaval: function (e) { e.dist = 10000 / N.KM_POR_U; },
    segura: function (e) { e.enfundados = 10; },
    pacifista: function (e) { e.disparos = 0; e.dist = 8000 / N.KM_POR_U; },
    caipi: function (e) { e.caipis = 3; },
    cien: function (e) { e.esquivadas = 75; },
    terca: function () {}
  };
  assert.deepEqual(Object.keys(casos).sort(), N.LOGROS.map(function (l) { return l.id; }).sort());
  Object.keys(casos).forEach(function (id) {
    var e = base();
    casos[id](e);
    var nuevos = N.logrosNuevos(e, {}, id === "terca" ? 25 : 1);
    assert.ok(nuevos.indexOf(id) >= 0, id);
  });
  var e = base();
  e.bono = 1000;
  assert.ok(N.logrosNuevos(e, {}, 1).indexOf("fuera") >= 0, "los km de propina también cuentan");
});

test("las partidas largas dan para los logros difíciles", function () {
  // What each run offers up to 12.000 km, without a player in the way.
  var conTres = 0;
  var conSetenta = 0;
  var condones = Infinity;
  for (var s = 1; s <= 20; s++) {
    var e = N.crear(s * 7919);
    N.empezar(e);
    var vistos = {};
    var caipis = 0;
    var piezas = 0;
    var cond = 0;
    while (N.km(e) < 12000) {
      N.paso(e, TICK);
      e.jugador.alt = 1000;
      e.eventos = [];
      e.cosas.forEach(function (c) {
        if (vistos[c.id]) return;
        vistos[c.id] = true;
        if (c.t === "caipi") caipis++;
        else if (c.t === "condon") cond++;
        else piezas++;
      });
    }
    if (caipis >= 3) conTres++;
    if (piezas >= 75) conSetenta++;
    condones = Math.min(condones, cond);
  }
  assert.ok(conTres >= 10, "caipirinhas: " + conTres + "/20");
  assert.equal(conSetenta, 20);
  assert.ok(condones >= 12, "condones: " + condones);
});
