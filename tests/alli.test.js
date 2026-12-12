"use strict";

var test = require("node:test");
var assert = require("node:assert/strict");
var A = require("../alli.js");

test("desfase de Madrid en invierno y en verano", function () {
  assert.equal(A.desfase("Europe/Madrid", new Date("2026-12-03T12:00:00Z")), 60);
  assert.equal(A.desfase("Europe/Madrid", new Date("2026-07-03T12:00:00Z")), 120);
  assert.equal(A.desfase("America/Sao_Paulo", new Date("2026-12-03T12:00:00Z")), -180);
  assert.equal(A.desfase("America/Sao_Paulo", new Date("2026-07-03T12:00:00Z")), -180);
});

test("diferencia Gasteiz–Brasil: 4 horas en invierno y 5 en verano", function () {
  function dif(iso) {
    var d = new Date(iso);
    return A.desfase(A.GASTEIZ.zona, d) - A.desfase(A.DESTINO.zona, d);
  }
  assert.equal(dif("2026-12-03T12:00:00Z"), 240);
  assert.equal(dif("2026-07-03T12:00:00Z"), 300);
  assert.equal(A.textoDiferencia(240), "Gasteiz va 4 horas por delante.");
  assert.equal(A.textoDiferencia(60), "Gasteiz va 1 hora por delante.");
  assert.equal(A.textoDiferencia(-90), "Gasteiz va 1,5 horas por detrás.");
  assert.match(A.textoDiferencia(0), /misma hora/);
});

test("partes da hora y día de la semana locales", function () {
  // 2026-12-03 is a Thursday. 23:30 UTC is already Friday 00:30 in Madrid.
  var p = A.partes("Europe/Madrid", new Date("2026-12-03T23:30:00Z"));
  assert.equal(p.hora, 0);
  assert.equal(p.minuto, 30);
  assert.equal(p.semana, 5);
  var b = A.partes("America/Sao_Paulo", new Date("2026-12-03T23:30:00Z"));
  assert.equal(b.hora, 20);
  assert.equal(b.semana, 4);
});

test("qué hacen en Gasteiz", function () {
  assert.match(A.queHacen(20, 4), /pintxo-pote/);
  assert.match(A.queHacen(23, 5), /Casco/);
  assert.match(A.queHacen(2, 6), /Casco/);
  assert.match(A.queHacen(3, 0), /Casco/);
  assert.match(A.queHacen(3, 2), /Duermen/);
  assert.match(A.queHacen(10, 2), /Currando/);
  assert.match(A.queHacen(11, 6), /vermut/);
  assert.match(A.queHacen(15, 3), /Comiendo/);
  assert.match(A.queHacen(21, 1), /Cenando/);
  for (var d = 0; d < 7; d++) {
    for (var h = 0; h < 24; h++) assert.equal(typeof A.queHacen(h, d), "string");
  }
});

test("qué haces tú", function () {
  for (var h = 0; h < 24; h++) assert.ok(A.queHaces(h).length > 5);
  assert.match(A.queHaces(3), /dormir/);
});

test("clima: códigos conocidos, desconocidos y el sirimiri", function () {
  assert.equal(A.describirClima(0, false).texto, "Despejado");
  assert.equal(A.describirClima(53, true).texto, "Sirimiri");
  assert.equal(A.describirClima(53, false).texto, "Llovizna");
  assert.equal(A.describirClima(1234, false).texto, "Tiempo raro");
});

test("comentario del tiempo", function () {
  assert.match(A.comentarTiempo({ temp: 0, codigo: 73 }, { temp: 30, codigo: 0 }), /nieva/);
  assert.match(A.comentarTiempo({ temp: 10, codigo: 0 }, { temp: 37, codigo: 0 }), /37 grados/);
  assert.match(A.comentarTiempo({ temp: 10, codigo: 61 }, { temp: 25, codigo: 1 }), /Aquí llueve/);
  assert.match(A.comentarTiempo({ temp: 10, codigo: 1 }, { temp: 25, codigo: 63 }), /llueve más ahí/);
  assert.match(A.comentarTiempo({ temp: 30, codigo: 0 }, { temp: 22, codigo: 0 }), /más calor en Gasteiz/);
  assert.match(A.comentarTiempo({ temp: 5, codigo: 0 }, { temp: 25, codigo: 0 }), /^20 grados más que aquí/);
  assert.match(A.comentarTiempo({ temp: 15, codigo: 0 }, { temp: 25, codigo: 0 }), /^10 grados más que en Gasteiz/);
  assert.match(A.comentarTiempo({ temp: 20, codigo: 0 }, { temp: 24, codigo: 0 }), /mismo tiempo/);
  assert.match(A.comentarTiempo({ temp: 20, codigo: 0 }, { temp: 20, codigo: 0 }), /mismo tiempo/);
});

test("leer la respuesta de Open-Meteo", function () {
  var buena = [
    { current: { temperature_2m: 6.3, weather_code: 61 } },
    { current: { temperature_2m: 27.1, weather_code: 2 } }
  ];
  assert.deepEqual(A.leerTiempo(buena), { aqui: { temp: 6.3, codigo: 61 }, alli: { temp: 27.1, codigo: 2 } });
  assert.equal(A.leerTiempo(null), null);
  assert.equal(A.leerTiempo({ error: true }), null);
  assert.equal(A.leerTiempo([buena[0]]), null);
  assert.equal(A.leerTiempo([buena[0], { current: {} }]), null);
});

test("la URL pide las dos ciudades sin datos personales", function () {
  var url = A.urlTiempo();
  assert.match(url, /^https:\/\/api\.open-meteo\.com\/v1\/forecast\?/);
  assert.match(url, /latitude=42\.8467,/);
  assert.match(url, /current=temperature_2m,weather_code/);
});

test("hace cuánto", function () {
  assert.equal(A.haceCuanto(10000), "Actualizado ahora mismo.");
  assert.equal(A.haceCuanto(5 * 60000), "Actualizado hace 5 min.");
  assert.equal(A.haceCuanto(60 * 60000), "Actualizado hace 1 hora.");
  assert.equal(A.haceCuanto(3 * 3600000), "Actualizado hace 3 horas.");
  assert.match(A.haceCuanto(3 * 86400000), /días/);
  assert.equal(A.haceCuanto(-5000), "Actualizado ahora mismo.");
});

test("diccionario: busca sin tildes ni signos y filtra por tipo", function () {
  var D = A.DICCIONARIO;
  assert.ok(D.length >= 30);
  assert.equal(A.filtrar(D, "").length, D.length);
  assert.ok(A.filtrar(D, "ostia").some(function (x) { return x.de === "¡Ostia!"; }));
  assert.ok(A.filtrar(D, "CACHAÇA").some(function (x) { return x.de === "Pinga"; }));
  assert.ok(A.filtrar(D, "cachaca").some(function (x) { return x.de === "Pinga"; }));
  assert.ok(A.filtrar(D, "celedon").length === 1);
  assert.equal(A.filtrar(D, "zzzz").length, 0);
  var falsos = A.filtrar(D, "", "falso");
  assert.ok(falsos.length > 5);
  assert.ok(falsos.every(function (x) { return x.tipo === "falso"; }));
  assert.equal(A.filtrar(D, "", "todo").length, D.length);
});

test("cada entrada del diccionario está completa y sin repetir", function () {
  var vistas = {};
  A.DICCIONARIO.forEach(function (x) {
    assert.ok(A.TIPOS[x.tipo], x.de);
    assert.ok(x.de && x.a && x.nota, x.de);
    assert.ok(!vistas[x.de], "repetida: " + x.de);
    vistas[x.de] = true;
  });
});

test("vales: ids únicos y textos completos", function () {
  var ids = {};
  A.VALES.forEach(function (v) {
    assert.ok(/^[a-z]+$/.test(v.id), v.id);
    assert.ok(!ids[v.id], v.id);
    ids[v.id] = true;
    assert.ok(v.titulo && v.texto);
  });
  assert.equal(A.textoAviso(A.VALES[0]), "Canjeo el vale: Un pintxo-pote pagado. Os toca cumplir.");
});

test("fecha corta", function () {
  assert.equal(A.fechaCorta("2026-12-03T10:00:00Z"), "3 de diciembre");
  assert.equal(A.fechaCorta("nope"), "");
});
