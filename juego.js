/*
  Rumbo a Brasil: drawing, controls, sound and screens.
  The rules live in juego-nucleo.js; this file only shows them.
*/
(function () {
  "use strict";

  var N = window.JuegoNucleo;
  var doc = document;
  var pista = doc.getElementById("pista");
  if (!N || !pista) return;

  function $(id) { return doc.getElementById(id); }

  var lienzo = $("lienzo");
  var ctx = lienzo.getContext("2d");

  // Storage that never throws --------------------------------------------------

  function leer(clave, porDefecto) {
    try {
      var v = localStorage.getItem(clave);
      return v == null ? porDefecto : JSON.parse(v);
    } catch (err) {
      return porDefecto;
    }
  }

  function escribir(clave, valor) {
    try {
      localStorage.setItem(clave, JSON.stringify(valor));
    } catch (err) {}
  }

  var record = Number(leer("juego:record", 0)) || 0;
  var logros = leer("juego:logros", {}) || {};
  var partidas = Number(leer("juego:partidas", 0)) || 0;
  var mudo = leer("juego:mudo", false) === true;

  function semillaNueva() {
    return (Math.random() * 4294967296) >>> 0;
  }

  var e = N.crear(semillaNueva());

  // Size ----------------------------------------------------------------------

  var escalaCss = 1;
  var dpr = 1;
  var anchoVis = N.ANCHO;
  var altoVis = 600;
  var suelo = 500;
  var arriba = 48;

  function medir() {
    var r = pista.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var s = r.width / N.ANCHO;
    if (r.height / s < 300) s = r.height / 300;
    escalaCss = s;
    anchoVis = r.width / s;
    altoVis = r.height / s;
    var w = Math.round(r.width * dpr);
    var h = Math.round(r.height * dpr);
    if (lienzo.width !== w) lienzo.width = w;
    if (lienzo.height !== h) lienzo.height = h;
    // On tall phones keep the action near the middle, not under a sea of sky.
    suelo = Math.min(altoVis - Math.max(56, altoVis * 0.15), 500);
    arriba = 50 / s;
    e.ancho = anchoVis;
    return true;
  }

  // Helpers -------------------------------------------------------------------

  function azarFijo(i) {
    var x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  function rr(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function circulo(x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }

  function degradado(y1, y2, paradas) {
    var g = ctx.createLinearGradient(0, y1, 0, y2);
    for (var i = 0; i < paradas.length; i++) g.addColorStop(i / (paradas.length - 1), paradas[i]);
    return g;
  }

  function modulo(a, b) {
    return ((a % b) + b) % b;
  }

  // Scenes --------------------------------------------------------------------

  function escenaGasteiz(W, H, S, d, t) {
    ctx.fillStyle = degradado(0, S, ["#7f8e9b", "#b9c3c8", "#dde1df"]);
    ctx.fillRect(0, 0, W, S);

    // Hills far away.
    ctx.fillStyle = "#93a69d";
    ctx.beginPath();
    ctx.moveTo(0, S);
    for (var x = 0; x <= W + 20; x += 16) {
      var o = x + d * 0.05;
      ctx.lineTo(x, S - 120 - 36 * Math.sin(o * 0.011) - 22 * Math.sin(o * 0.029));
    }
    ctx.lineTo(W, S);
    ctx.fill();

    // City.
    var paso = 46;
    var off = d * 0.3;
    var i0 = Math.floor(off / paso) - 1;
    for (var i = i0; i < i0 + W / paso + 3; i++) {
      var bx = i * paso - off;
      var r = azarFijo(i);
      if (azarFijo(i * 3.7) > 0.86) {
        // Two towers and a nave, like a cathedral.
        ctx.fillStyle = "#5e676d";
        ctx.fillRect(bx, S - 92, paso, 92);
        ctx.fillRect(bx + 2, S - 150, 12, 150);
        ctx.fillRect(bx + paso - 14, S - 150, 12, 150);
        ctx.beginPath();
        ctx.moveTo(bx + 1, S - 150);
        ctx.lineTo(bx + 8, S - 178);
        ctx.lineTo(bx + 15, S - 150);
        ctx.moveTo(bx + paso - 15, S - 150);
        ctx.lineTo(bx + paso - 8, S - 178);
        ctx.lineTo(bx + paso - 1, S - 150);
        ctx.fill();
        continue;
      }
      var h = 50 + r * 90;
      ctx.fillStyle = r > 0.5 ? "#6d787e" : "#77838a";
      ctx.fillRect(bx, S - h, paso - 3, h);
      ctx.fillStyle = "rgba(255, 244, 214, 0.55)";
      for (var fy = S - h + 10; fy < S - 14; fy += 16) {
        for (var fx = bx + 6; fx < bx + paso - 12; fx += 12) {
          if (azarFijo(i * 31 + fx * 0.7 + fy) > 0.55) ctx.fillRect(fx, fy, 5, 7);
        }
      }
    }

    // Sirimiri.
    ctx.strokeStyle = "rgba(255, 255, 255, 0.42)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (var k = 0; k < 70; k++) {
      var lx = modulo(azarFijo(k) * (W + 80) - t * 70 - d * 0.2, W + 80) - 40;
      var ly = modulo(azarFijo(k + 99) * H + t * 520, S + 20) - 20;
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx - 4, ly + 13);
    }
    ctx.stroke();

    // Ground.
    ctx.fillStyle = "#596f55";
    ctx.fillRect(0, S, W, H - S);
    ctx.fillStyle = "#7b9867";
    ctx.fillRect(0, S, W, 6);
    ctx.fillStyle = "rgba(0, 0, 0, 0.12)";
    for (var px = -modulo(d, 40); px < W; px += 40) ctx.fillRect(px, S + 16, 22, 3);
  }

  function escenaAtlantico(W, H, S, d, t) {
    ctx.fillStyle = degradado(0, S, ["#3fa2e3", "#86cdf3", "#d6f1ff"]);
    ctx.fillRect(0, 0, W, S);

    ctx.fillStyle = "#fff4bf";
    circulo(W - 70, 110, 30);
    ctx.fill();

    // The sea, far below the clouds.
    ctx.fillStyle = "#2f7fb3";
    ctx.fillRect(0, S - 26, W, 30);

    // Clouds in the back.
    ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
    for (var i = 0; i < 6; i++) {
      var cx = modulo(azarFijo(i) * (W + 200) - d * 0.12, W + 200) - 100;
      var cy = 60 + azarFijo(i + 7) * (S * 0.45);
      circulo(cx, cy, 18);
      ctx.fill();
      circulo(cx + 20, cy - 8, 22);
      ctx.fill();
      circulo(cx + 42, cy, 16);
      ctx.fill();
    }

    // A small plane.
    var ax = modulo(-d * 0.06 + t * 30, W + 300) - 150;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(ax, 70, 22, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(ax - 4, 62, 8, 16);
    ctx.fillRect(ax + 14, 64, 4, 6);

    // Seagulls.
    ctx.strokeStyle = "#2c4a5e";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (var g = 0; g < 3; g++) {
      var gx = modulo(azarFijo(g + 40) * W - d * 0.4, W + 60) - 30;
      var gy = 140 + azarFijo(g + 50) * 80 + Math.sin(t * 3 + g) * 6;
      var ala = Math.sin(t * 9 + g) * 3;
      ctx.moveTo(gx - 7, gy - ala);
      ctx.quadraticCurveTo(gx - 3, gy - 5, gx, gy);
      ctx.quadraticCurveTo(gx + 3, gy - 5, gx + 7, gy - ala);
    }
    ctx.stroke();

    // Below the clouds, the ocean seen from up high.
    ctx.fillStyle = degradado(S + 20, Math.max(H, S + 120), ["#bfe0f4", "#4f9ccc", "#245f8c"]);
    ctx.fillRect(0, S + 20, W, H - S);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (var fila = 0; S + 70 + fila * 30 < H; fila++) {
      var wy = S + 70 + fila * 30;
      var paso = 70 + fila * 6;
      var desliz = modulo(d * 0.08 * (1 + fila * 0.15) + fila * 37, paso);
      for (var wx = -desliz; wx < W + paso; wx += paso) {
        ctx.moveTo(wx, wy);
        ctx.quadraticCurveTo(wx + 7, wy - 4, wx + 14, wy);
        ctx.quadraticCurveTo(wx + 21, wy - 4, wx + 28, wy);
      }
    }
    ctx.stroke();
    // A tiny boat far below.
    var by = S + 100;
    if (by + 10 < H) {
      var barco = modulo(-d * 0.05 + 260, W + 80) - 40;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(barco - 9, by);
      ctx.lineTo(barco + 9, by);
      ctx.lineTo(barco + 6, by + 4);
      ctx.lineTo(barco - 6, by + 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(barco - 1, by - 7, 2, 7);
      ctx.fillStyle = "#e4572e";
      ctx.fillRect(barco + 1, by - 7, 5, 4);
    }

    // Ground made of clouds.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, S + 6, W, 22);
    var off = modulo(d, 34);
    for (var bx = -off - 34; bx < W + 34; bx += 34) {
      var n = Math.floor((bx + d) / 34);
      circulo(bx, S + 8, 14 + azarFijo(n) * 6);
      ctx.fill();
      circulo(bx + 17, S + 28, 9 + azarFijo(n + 3) * 6);
      ctx.fill();
    }
  }

  function palmera(x, base, alto, t) {
    ctx.strokeStyle = "#6b4b2a";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.quadraticCurveTo(x + 10, base - alto * 0.6, x + 4, base - alto);
    ctx.stroke();
    ctx.strokeStyle = "#2f7d43";
    ctx.lineWidth = 5;
    var top = base - alto;
    for (var k = 0; k < 6; k++) {
      var ang = -Math.PI + (k / 5) * Math.PI + Math.sin(t * 1.5 + k) * 0.05;
      ctx.beginPath();
      ctx.moveTo(x + 4, top);
      ctx.quadraticCurveTo(x + 4 + Math.cos(ang) * 22, top + Math.sin(ang) * 22 - 8, x + 4 + Math.cos(ang) * 40, top + Math.sin(ang) * 18 + 14);
      ctx.stroke();
    }
  }

  function escenaBrasil(W, H, S, d, t) {
    ctx.fillStyle = degradado(0, S, ["#ff8f5a", "#ffc070", "#ffe3a0"]);
    ctx.fillRect(0, 0, W, S);

    ctx.fillStyle = "#fff1b8";
    circulo(W * 0.68, S - 150, 44);
    ctx.fill();

    // Big green hills by the sea.
    ctx.fillStyle = "#3d7a4c";
    var off = d * 0.06;
    for (var i = Math.floor(off / 180) - 1; i < Math.floor(off / 180) + W / 180 + 2; i++) {
      var mx = i * 180 - off;
      var mh = 70 + azarFijo(i + 300) * 90;
      ctx.beginPath();
      ctx.moveTo(mx - 20, S - 46);
      ctx.quadraticCurveTo(mx + 30, S - 46 - mh * 1.6, mx + 90, S - 46 - mh);
      ctx.quadraticCurveTo(mx + 140, S - 46 - mh * 0.4, mx + 200, S - 46);
      ctx.fill();
    }

    ctx.fillStyle = "#1f9cc4";
    ctx.fillRect(0, S - 48, W, 48);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (var w = 0; w < 3; w++) {
      var wy = S - 38 + w * 12;
      for (var x = -modulo(d * 0.3 + w * 20, 40); x < W; x += 40) {
        ctx.moveTo(x, wy);
        ctx.quadraticCurveTo(x + 10, wy - 4, x + 20, wy);
      }
    }
    ctx.stroke();

    var poff = d * 0.5;
    for (var p = Math.floor(poff / 150) - 1; p < Math.floor(poff / 150) + W / 150 + 2; p++) {
      if (azarFijo(p + 500) < 0.4) continue;
      palmera(p * 150 - poff + azarFijo(p) * 60, S + 2, 90 + azarFijo(p + 9) * 50, t);
    }

    ctx.fillStyle = "#f1d39b";
    ctx.fillRect(0, S, W, H - S);
    ctx.fillStyle = "#e6bf7d";
    ctx.fillRect(0, S, W, 4);
    ctx.fillStyle = "rgba(160, 110, 50, 0.18)";
    for (var sx = -modulo(d, 26); sx < W; sx += 26) {
      circulo(sx, S + 18 + (Math.floor((sx + d) / 26) % 3) * 9, 1.6);
      ctx.fill();
    }
  }

  var COLORES_FIESTA = ["#ff3d7f", "#ffd23f", "#3ddc97", "#3fa7ff", "#b84dff", "#ff8c2a"];

  function escenaCarnaval(W, H, S, d, t) {
    ctx.fillStyle = degradado(0, S, ["#150b33", "#3a1660", "#7a2a74"]);
    ctx.fillRect(0, 0, W, S);

    var base = ctx.globalAlpha;
    ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
    for (var s = 0; s < 40; s++) {
      ctx.globalAlpha = base * (0.6 + 0.4 * Math.sin(t * 2 + s));
      ctx.fillRect(azarFijo(s) * W, azarFijo(s + 20) * S * 0.6, 1.6, 1.6);
    }
    ctx.globalAlpha = base;

    // Strings of lights.
    var off = d * 0.6;
    var paso = 170;
    for (var i = Math.floor(off / paso) - 1; i < Math.floor(off / paso) + W / paso + 2; i++) {
      var x1 = i * paso - off;
      var x2 = x1 + paso;
      var y = S - 170;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x1, y);
      ctx.quadraticCurveTo(x1 + paso / 2, y + 40, x2, y);
      ctx.stroke();
      for (var b = 1; b < 8; b++) {
        var u = b / 8;
        var bx = x1 + paso * u;
        var by = y + 40 * 2 * u * (1 - u);
        ctx.fillStyle = COLORES_FIESTA[(i * 8 + b) % COLORES_FIESTA.length];
        ctx.globalAlpha = base * (0.55 + 0.45 * Math.abs(Math.sin(t * 3 + b + i)));
        circulo(bx, by + 4, 3.5);
        ctx.fill();
      }
      ctx.globalAlpha = base;
    }

    // Confetti.
    for (var c = 0; c < 60; c++) {
      var cx = modulo(azarFijo(c) * W - d * 0.15 + Math.sin(t + c) * 10, W + 20) - 10;
      var cy = modulo(azarFijo(c + 60) * S + t * (40 + azarFijo(c + 3) * 50), S);
      ctx.fillStyle = COLORES_FIESTA[c % COLORES_FIESTA.length];
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 3 + c);
      ctx.fillRect(-3, -1.5, 6, 3);
      ctx.restore();
    }

    // Wavy black and white pavement.
    ctx.fillStyle = "#f3eee6";
    ctx.fillRect(0, S, W, H - S);
    ctx.strokeStyle = "#1c1c1c";
    ctx.lineWidth = 5;
    for (var f = 0; f < 40; f++) {
      var fy = S + 10 + f * 14;
      if (fy > H) break;
      ctx.beginPath();
      for (var x = 0; x <= W; x += 6) {
        var yy = fy + Math.sin((x + d) * 0.045 + f) * 4;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  }

  var ESCENAS = [escenaGasteiz, escenaAtlantico, escenaBrasil, escenaCarnaval];

  function dibujarFondo(t) {
    var k = N.km(e);
    var etapa = Math.max(e.etapa, N.etapaDe(k));
    var desde = N.ETAPAS[etapa].desde;
    var mezcla = etapa > 0 ? Math.min(1, (k - desde) / 220) : 1;
    if (mezcla < 1) {
      ESCENAS[etapa - 1](anchoVis, altoVis, suelo, e.dist, t);
      ctx.globalAlpha = mezcla;
    }
    ESCENAS[etapa](anchoVis, altoVis, suelo, e.dist, t);
    ctx.globalAlpha = 1;
  }

  // Things --------------------------------------------------------------------

  var PIELES = [
    ["#f3bba3", "#e48f86"],
    ["#e3a184", "#cf7671"],
    ["#c98b67", "#b0605a"],
    ["#a46a4b", "#8c4a45"],
    ["#f6cdb9", "#ec9e9a"]
  ];

  // Drawn upright with its base at (cx, base): balls, shaft and head.
  function pene(cx, base, w, h, tono, enfundado, cara) {
    var piel = PIELES[tono % PIELES.length];
    var rb = w * 0.3;
    var sw = w * 0.46;
    var cabeza = sw * 0.6;

    ctx.fillStyle = piel[0];
    ctx.strokeStyle = "rgba(60, 30, 20, 0.35)";
    ctx.lineWidth = 1.4;
    circulo(cx - rb * 0.78, base - rb, rb);
    ctx.fill();
    ctx.stroke();
    circulo(cx + rb * 0.78, base - rb, rb);
    ctx.fill();
    ctx.stroke();

    rr(cx - sw / 2, base - h + cabeza * 0.8, sw, h - cabeza * 0.8 - rb * 0.4, sw / 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = piel[1];
    ctx.beginPath();
    ctx.ellipse(cx, base - h + cabeza, sw * 0.62, cabeza, 0, Math.PI, 0);
    ctx.lineTo(cx + sw * 0.62, base - h + cabeza + 3);
    ctx.quadraticCurveTo(cx, base - h + cabeza + 7, cx - sw * 0.62, base - h + cabeza + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(60, 30, 20, 0.5)";
    ctx.beginPath();
    ctx.moveTo(cx, base - h + 1.5);
    ctx.lineTo(cx, base - h + 5);
    ctx.stroke();

    if (cara !== false) {
      var ey = base - h * 0.5;
      ctx.fillStyle = "#2a1712";
      if (enfundado) {
        ctx.strokeStyle = "#2a1712";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(cx - sw * 0.2, ey + 1, 2, Math.PI, 0);
        ctx.moveTo(cx + sw * 0.2 + 2, ey + 1);
        ctx.arc(cx + sw * 0.2, ey + 1, 2, 0, Math.PI, true);
        ctx.stroke();
      } else {
        circulo(cx - sw * 0.2, ey, 1.7);
        ctx.fill();
        circulo(cx + sw * 0.2, ey, 1.7);
        ctx.fill();
      }
      ctx.strokeStyle = "#2a1712";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (enfundado) ctx.arc(cx, ey + 4, 3, 0.15 * Math.PI, 0.85 * Math.PI);
      else ctx.arc(cx, ey + 8, 3, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
    }

    if (enfundado) {
      ctx.fillStyle = "rgba(140, 205, 255, 0.45)";
      ctx.strokeStyle = "rgba(70, 140, 210, 0.9)";
      ctx.lineWidth = 1.5;
      rr(cx - sw * 0.75, base - h - 6, sw * 1.5, h - rb * 0.6 + 6, sw * 0.75);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, base - rb * 1.4, sw * 0.85, 3, 0, 0, Math.PI * 2);
      ctx.stroke();
      // The little tip on top.
      circulo(cx, base - h - 8, 3.2);
      ctx.fill();
      ctx.stroke();
    }
  }

  function alas(largo, aleteo) {
    var f = Math.sin(aleteo);
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "rgba(60, 60, 80, 0.45)";
    ctx.lineWidth = 1.2;
    for (var lado = -1; lado <= 1; lado += 2) {
      ctx.save();
      ctx.scale(1, lado);
      ctx.beginPath();
      ctx.moveTo(-4, -6);
      ctx.quadraticCurveTo(4, -18 - f * 12, 18, -22 - f * 14);
      ctx.quadraticCurveTo(14, -14 - f * 6, 20, -10 - f * 4);
      ctx.quadraticCurveTo(10, -9, 6, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function dibujarVolador(c, y) {
    var largo = N.VOLADOR_LARGO;
    ctx.save();
    ctx.translate(c.x, y);
    ctx.save();
    ctx.translate(4, 0);
    ctx.scale(1, -1);
    alas(largo, c.aleteo);
    ctx.restore();
    // Upright drawing turned so the tip points at her.
    ctx.translate(largo / 2, 0);
    ctx.rotate(-Math.PI / 2);
    pene(0, 0, N.VOLADOR_GROSOR * 2, largo, c.tono, c.enfundado, false);
    ctx.restore();
    if (!c.enfundado) {
      ctx.fillStyle = "#2a1712";
      circulo(c.x - 4, y - 3, 1.7);
      ctx.fill();
      circulo(c.x + 4, y - 3, 1.7);
      ctx.fill();
    }
  }

  function dibujarCondon(x, y, giro) {
    ctx.save();
    ctx.translate(x, y + Math.sin(giro * 2) * 3);
    ctx.rotate(Math.sin(giro) * 0.25);
    var brillo = 0.5 + 0.5 * Math.sin(giro * 3);
    ctx.fillStyle = "rgba(255, 230, 120, " + (0.25 + brillo * 0.25) + ")";
    circulo(0, 0, 19);
    ctx.fill();
    ctx.fillStyle = degradado(-12, 12, ["#ffd96a", "#e9a92a"]);
    ctx.strokeStyle = "#a8701a";
    ctx.lineWidth = 1.5;
    rr(-12, -12, 24, 24, 4);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = 2;
    circulo(0, 0, 7);
    ctx.stroke();
    ctx.strokeStyle = "#a8701a";
    ctx.setLineDash([2, 2]);
    ctx.lineWidth = 1;
    rr(-10, -10, 20, 20, 3);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function dibujarBala(x, y, giro) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(giro);
    ctx.fillStyle = "rgba(140, 205, 255, 0.75)";
    ctx.strokeStyle = "#3f8ad0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    rr(-4, -8, 8, 13, 4);
    ctx.fill();
    circulo(0, -10, 2.4);
    ctx.fill();
    ctx.restore();
  }

  function dibujarCaipi(x, y, giro) {
    ctx.save();
    ctx.translate(x, y + Math.sin(giro * 2) * 3);
    ctx.fillStyle = "rgba(180, 255, 140, 0.35)";
    circulo(0, 0, 20);
    ctx.fill();
    ctx.strokeStyle = "#3d9b3a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(2, -4);
    ctx.lineTo(10, -20);
    ctx.stroke();
    ctx.fillStyle = "rgba(220, 245, 255, 0.85)";
    ctx.strokeStyle = "rgba(90, 130, 150, 0.9)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-11, -10);
    ctx.lineTo(11, -10);
    ctx.lineTo(8, 13);
    ctx.lineTo(-8, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#7ac943";
    ctx.beginPath();
    ctx.moveTo(-7, 4);
    ctx.arc(-3, 4, 5, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.fillRect(1, 0, 5, 5);
    ctx.fillRect(-5, 6, 4, 4);
    ctx.restore();
  }

  // Her -----------------------------------------------------------------------

  var cara = new Image();
  var caraLista = false;
  cara.onload = function () { caraLista = true; };
  cara.src = "icon-192.png?v=2";

  function dibujarJugador(t) {
    var j = e.jugador;
    var x = N.X_JUGADOR;
    var R = N.RADIO + 2;
    var cy = suelo - N.altCentro(j);
    var cadera = suelo - j.alt - N.PIERNAS;
    var muerta = e.fase === "fin";

    ctx.fillStyle = "rgba(0, 0, 0, " + Math.max(0.06, 0.22 - j.alt / 900) + ")";
    ctx.beginPath();
    ctx.ellipse(x, suelo + 3, Math.max(8, 20 - j.alt / 14), 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs.
    ctx.strokeStyle = "#2b2420";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    var a1;
    var a2;
    if (j.suelo && e.fase === "jugando") {
      var f = j.paso * 0.085;
      a1 = Math.sin(f) * 0.65;
      a2 = -Math.sin(f) * 0.65;
    } else if (muerta) {
      a1 = 0.9;
      a2 = -0.9;
    } else if (e.fase === "listo") {
      a1 = 0.12;
      a2 = -0.12;
    } else {
      a1 = 0.75;
      a2 = -0.35;
    }
    var largo = N.PIERNAS + 3;
    [a1, a2].forEach(function (a, n) {
      var px = x + (n ? 4 : -4);
      var fx = px + Math.sin(a) * largo;
      var fy = cadera + Math.cos(a) * largo;
      ctx.beginPath();
      ctx.moveTo(px, cadera);
      ctx.lineTo(fx, fy);
      ctx.stroke();
      ctx.fillStyle = "#e04b5a";
      ctx.beginPath();
      ctx.ellipse(fx + 3, fy, 5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.save();
    if (j.invencible > 0) {
      var hue = (t * 360) % 360;
      ctx.fillStyle = "hsla(" + hue + ", 90%, 60%, 0.5)";
      circulo(x, cy, R + 7 + Math.sin(t * 20) * 2);
      ctx.fill();
    }
    ctx.translate(x, cy);
    if (j.invencible > 0) ctx.rotate(Math.sin(t * 14) * 0.25);
    else if (!j.suelo && !muerta) ctx.rotate(Math.max(-0.25, Math.min(0.25, -j.vy / 2600)));
    if (muerta) ctx.rotate(0.35);

    ctx.save();
    circulo(0, 0, R);
    ctx.clip();
    if (caraLista) ctx.drawImage(cara, -R, -R, R * 2, R * 2);
    else {
      ctx.fillStyle = "#e8b89a";
      ctx.fillRect(-R, -R, R * 2, R * 2);
    }
    if (muerta) {
      ctx.fillStyle = "rgba(200, 30, 40, 0.25)";
      ctx.fillRect(-R, -R, R * 2, R * 2);
    }
    ctx.restore();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.5;
    circulo(0, 0, R);
    ctx.stroke();

    var etapa = e.etapa;
    if (etapa === 0) {
      // Txapela.
      ctx.fillStyle = "#1e1e26";
      ctx.beginPath();
      ctx.ellipse(-2, -R + 3, R * 0.95, R * 0.3, -0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-3, -R - 6, 3, 5);
    }
    if (etapa === 3) {
      for (var p = 0; p < 5; p++) {
        var ang = -Math.PI / 2 + (p - 2) * 0.38;
        ctx.save();
        ctx.rotate(ang + Math.PI / 2);
        ctx.fillStyle = COLORES_FIESTA[p];
        ctx.beginPath();
        ctx.ellipse(0, -R - 12, 4.5, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = "#ffd23f";
      ctx.fillRect(-R * 0.8, -R + 1, R * 1.6, 4);
    }
    if (etapa >= 2 && !muerta) {
      ctx.fillStyle = "#111";
      var gy = -0.48 * R;
      rr(-0.4 * R - 0.31 * R, gy - 0.17 * R, 0.62 * R, 0.36 * R, 4);
      ctx.fill();
      rr(0.44 * R - 0.31 * R, gy - 0.17 * R, 0.62 * R, 0.36 * R, 4);
      ctx.fill();
      ctx.fillRect(-0.12 * R, gy - 0.08 * R, 0.3 * R, 2);
      ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
      ctx.fillRect(-0.55 * R, gy - 0.1 * R, 0.14 * R, 2);
    }
    ctx.restore();

    if (muerta) {
      for (var s = 0; s < 3; s++) {
        var ang2 = t * 4 + s * 2.1;
        ctx.fillStyle = "#ffd23f";
        estrella(x + Math.cos(ang2) * (R + 6), cy - R - 4 + Math.sin(ang2) * 6, 5);
      }
    }
  }

  function estrella(x, y, r) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var rad = i % 2 ? r * 0.45 : r;
      var a = -Math.PI / 2 + i * Math.PI / 5;
      ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
  }

  // Particles and floating texts ---------------------------------------------------

  var particulas = [];

  function polvo(n) {
    for (var i = 0; i < n; i++) {
      particulas.push({
        tipo: "polvo",
        x: N.X_JUGADOR - 6 + Math.random() * 12,
        y: suelo - 2,
        vx: -60 - Math.random() * 90,
        vy: -30 - Math.random() * 50,
        vida: 0.45,
        total: 0.45,
        color: e.etapa === 1 ? "rgba(255,255,255,0.9)" : "rgba(120,100,80,0.5)"
      });
    }
  }

  function confeti(x, y, n) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2;
      var v = 80 + Math.random() * 160;
      particulas.push({
        tipo: "confeti",
        x: x,
        y: y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 80,
        vida: 0.9,
        total: 0.9,
        giro: Math.random() * 6,
        color: COLORES_FIESTA[i % COLORES_FIESTA.length]
      });
    }
  }

  function textoFlotante(x, y, texto, color) {
    particulas.push({ tipo: "texto", x: x, y: y, vx: 0, vy: -55, vida: 1.1, total: 1.1, texto: texto, color: color || "#ffffff" });
  }

  function moverParticulas(dt) {
    for (var i = particulas.length - 1; i >= 0; i--) {
      var p = particulas[i];
      p.vida -= dt;
      if (p.vida <= 0) {
        particulas.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.tipo === "confeti") {
        p.vy += 420 * dt;
        p.giro += dt * 10;
      }
    }
  }

  function dibujarParticulas() {
    for (var i = 0; i < particulas.length; i++) {
      var p = particulas[i];
      var a = Math.max(0, p.vida / p.total);
      ctx.globalAlpha = a;
      if (p.tipo === "polvo") {
        ctx.fillStyle = p.color;
        circulo(p.x, p.y, 2.5 + (1 - a) * 3);
        ctx.fill();
      } else if (p.tipo === "confeti") {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.giro);
        ctx.fillStyle = p.color;
        ctx.fillRect(-3, -1.5, 6, 3);
        ctx.restore();
      } else {
        ctx.font = "700 15px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = "rgba(0, 0, 0, 0.55)";
        ctx.strokeText(p.texto, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.texto, p.x, p.y);
      }
    }
    ctx.globalAlpha = 1;
  }

  // Route bar -----------------------------------------------------------------

  function dibujarRuta() {
    var k = N.km(e);
    var x1 = 18;
    var x2 = anchoVis - 18;
    var y = arriba + 4;
    var meta = N.ETAPAS[2].desde;
    var u = Math.min(1, k / meta);
    ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
    rr(x1, y - 2, x2 - x1, 4, 2);
    ctx.fill();
    ctx.fillStyle = "#ffd23f";
    rr(x1, y - 2, (x2 - x1) * u, 4, 2);
    ctx.fill();
    var mx = x1 + (x2 - x1) * N.ETAPAS[1].desde / meta;
    ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
    ctx.fillRect(mx - 0.5, y - 4, 1, 8);
    ctx.font = "700 9px system-ui, sans-serif";
    ctx.textBaseline = "top";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "left";
    ctx.strokeText("GASTEIZ", x1, y + 6);
    ctx.fillText("GASTEIZ", x1, y + 6);
    ctx.textAlign = "right";
    ctx.strokeText("BRASIL", x2, y + 6);
    ctx.fillText("BRASIL", x2, y + 6);
    ctx.textBaseline = "alphabetic";
    // A tiny plane on the line.
    var px = x1 + (x2 - x1) * u;
    ctx.save();
    ctx.translate(px, y);
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "rgba(0, 0, 0, 0.4)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-6, -3);
    ctx.lineTo(-8, -7);
    ctx.lineTo(-10, -7);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-10, 7);
    ctx.lineTo(-8, 7);
    ctx.lineTo(-6, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Drawing a frame ---------------------------------------------------------------

  var temblor = 0;
  var reloj = 0;

  function dibujar() {
    var s = escalaCss * dpr;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    if (temblor > 0) ctx.translate((Math.random() - 0.5) * 8 * temblor, (Math.random() - 0.5) * 8 * temblor);
    dibujarFondo(reloj);

    for (var i = 0; i < e.cosas.length; i++) {
      var c = e.cosas[i];
      if (c.tumbado) {
        ctx.save();
        var tx = c.t === "pene" ? c.x + c.w / 2 : c.x;
        ctx.translate(tx, suelo - c.altT);
        ctx.rotate(c.giroT);
        if (c.t === "pene") pene(0, c.h / 2, c.w, c.h, c.tono, false);
        else dibujarVolador({ x: 0, tono: c.tono, aleteo: c.aleteo, enfundado: false }, 0);
        ctx.restore();
      } else if (c.t === "pene") {
        pene(c.x + c.w / 2, suelo, c.w, c.h, c.tono, c.enfundado);
      } else if (c.t === "volador") {
        dibujarVolador(c, suelo - N.altVolador(c));
      } else if (c.t === "condon") {
        dibujarCondon(c.x, suelo - c.alt, c.giro);
      } else if (c.t === "caipi") {
        dibujarCaipi(c.x, suelo - c.alt, c.giro);
      }
    }
    for (var b = 0; b < e.balas.length; b++) {
      dibujarBala(e.balas[b].x, suelo - e.balas[b].alt, e.balas[b].giro);
    }

    dibujarJugador(reloj);
    dibujarParticulas();
    if (e.fase !== "listo") dibujarRuta();
  }

  // Sound -----------------------------------------------------------------------

  var ac = null;

  function audio() {
    if (mudo) return null;
    try {
      if (!ac) {
        var C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        ac = new C();
      }
      if (ac.state === "suspended") ac.resume();
    } catch (err) {
      return null;
    }
    return ac;
  }

  function tono(desde, hasta, dur, tipo, vol, retraso) {
    var a = audio();
    if (!a) return;
    var t0 = a.currentTime + (retraso || 0);
    var o = a.createOscillator();
    var g = a.createGain();
    o.type = tipo || "square";
    o.frequency.setValueAtTime(desde, t0);
    if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t0 + dur);
    g.gain.setValueAtTime(vol || 0.06, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(a.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.03);
  }

  var SONIDOS = {
    salto: function () { tono(420, 760, 0.12, "square", 0.035); },
    disparo: function () { tono(900, 220, 0.12, "triangle", 0.09); },
    condon: function () { tono(880, 0, 0.08, "sine", 0.08); tono(1320, 0, 0.12, "sine", 0.08, 0.07); },
    enfundar: function () { tono(520, 1040, 0.16, "triangle", 0.08); tono(1040, 0, 0.1, "sine", 0.06, 0.12); },
    tumbar: function () { tono(300, 900, 0.15, "sawtooth", 0.04); },
    caipi: function () { [523, 659, 784, 1046].forEach(function (f, i) { tono(f, 0, 0.12, "square", 0.04, i * 0.08); }); },
    etapa: function () { [392, 523, 659, 784].forEach(function (f, i) { tono(f, 0, 0.16, "triangle", 0.07, i * 0.1); }); },
    logro: function () { tono(784, 0, 0.1, "sine", 0.07); tono(1175, 0, 0.18, "sine", 0.07, 0.09); },
    golpe: function () { tono(220, 55, 0.4, "sawtooth", 0.09); }
  };

  function sonar(tipo) {
    if (!mudo && SONIDOS[tipo]) SONIDOS[tipo]();
  }

  function vibrar(patron) {
    try {
      var activo = !navigator.userActivation || navigator.userActivation.hasBeenActive;
      if (navigator.vibrate && activo) navigator.vibrate(patron);
    } catch (err) {}
  }

  // Banner (stage names and achievements) -----------------------------------------------------------

  var cartel = $("cartel");
  var colaCartel = [];
  var cartelHasta = 0;

  function avisar(texto, tipo) {
    colaCartel.push({ texto: texto, tipo: tipo || "" });
  }

  function moverCartel(ahora) {
    if (cartelHasta && ahora < cartelHasta) return;
    if (cartelHasta) {
      cartel.classList.remove("visible");
      cartelHasta = 0;
      return;
    }
    var siguiente = colaCartel.shift();
    if (!siguiente) return;
    cartel.textContent = siguiente.texto;
    cartel.dataset.tipo = siguiente.tipo;
    cartel.classList.add("visible");
    cartelHasta = ahora + 2000;
  }

  // Events from the rules ---------------------------------------------------------

  var FRASES_ENFUNDAR = ["¡Enfundada!", "Sexo seguro", "Póntelo, pónselo", "Protegida", "Bien tapadita"];

  function eventos() {
    for (var i = 0; i < e.eventos.length; i++) {
      var ev = e.eventos[i];
      sonar(ev.tipo);
      if (ev.tipo === "salto") polvo(4);
      else if (ev.tipo === "aterriza") polvo(6);
      else if (ev.tipo === "condon") {
        textoFlotante(ev.x, suelo - ev.alt - 18, e.municion >= N.MUNICION_MAX ? "Cargador lleno" : "+1 condón", "#ffe27a");
        golpecito($("disparar"));
      } else if (ev.tipo === "caipi") {
        textoFlotante(ev.x, suelo - ev.alt - 18, "¡Caipirinha!", "#b9ff8a");
        avisar("Caipirinha: 4 segundos invencible", "caipi");
      } else if (ev.tipo === "enfundar") {
        confeti(ev.x, suelo - ev.alt, 18);
        textoFlotante(ev.x, suelo - ev.alt - 22, FRASES_ENFUNDAR[Math.floor(Math.random() * FRASES_ENFUNDAR.length)], "#9fd6ff");
        textoFlotante(ev.x, suelo - ev.alt - 4, "+" + ev.bono + " km", "#ffe27a");
        vibrar(15);
      } else if (ev.tipo === "tumbar") {
        confeti(ev.x, suelo - ev.alt, 10);
        textoFlotante(ev.x, suelo - ev.alt - 20, "+" + ev.bono + " km", "#ffe27a");
      } else if (ev.tipo === "etapa") {
        avisar(N.ETAPAS[ev.etapa].aviso, "etapa");
        confeti(anchoVis / 2, altoVis * 0.35, 30);
      } else if (ev.tipo === "golpe") {
        temblor = 1;
        vibrar([60, 40, 140]);
        terminar();
      }
    }
    e.eventos.length = 0;
  }

  function golpecito(el) {
    if (!el) return;
    el.classList.remove("golpe");
    void el.offsetWidth;
    el.classList.add("golpe");
  }

  // Achievements --------------------------------------------------------------------

  var nuevosPartida = [];

  function buscarLogro(id) {
    for (var i = 0; i < N.LOGROS.length; i++) if (N.LOGROS[i].id === id) return N.LOGROS[i];
    return null;
  }

  function revisarLogros() {
    var nuevos = N.logrosNuevos(e, logros, partidas);
    if (!nuevos.length) return;
    for (var i = 0; i < nuevos.length; i++) {
      logros[nuevos[i]] = new Date().toISOString();
      nuevosPartida.push(nuevos[i]);
      var l = buscarLogro(nuevos[i]);
      if (l) avisar("Logro: " + l.nombre, "logro");
      sonar("logro");
    }
    escribir("juego:logros", logros);
  }

  function contarLogros() {
    var n = 0;
    for (var i = 0; i < N.LOGROS.length; i++) if (logros[N.LOGROS[i].id]) n++;
    return n;
  }

  function pintarLogros() {
    var ul = $("lista-logros");
    ul.textContent = "";
    for (var i = 0; i < N.LOGROS.length; i++) {
      var l = N.LOGROS[i];
      var li = doc.createElement("li");
      li.className = logros[l.id] ? "hecho" : "";
      var b = doc.createElement("b");
      b.textContent = logros[l.id] ? l.nombre : "???";
      var span = doc.createElement("span");
      span.textContent = l.texto;
      li.appendChild(b);
      li.appendChild(span);
      ul.appendChild(li);
    }
    $("cuenta-logros").textContent = contarLogros() + "/" + N.LOGROS.length;
  }

  // Screens -----------------------------------------------------------------------

  var capas = ["capa-inicio", "capa-pausa", "capa-fin", "capa-logros"];
  var capaAnterior = "capa-inicio";

  function mostrarCapa(id) {
    for (var i = 0; i < capas.length; i++) $(capas[i]).hidden = capas[i] !== id;
    pista.dataset.capa = id || "";
    var boton = id && $(id).querySelector(".principal");
    if (boton) {
      try {
        boton.focus({ preventScroll: true });
      } catch (err) {}
    }
  }

  function pintarInicio() {
    $("record-inicio").textContent = record ? "Tu récord: " + N.formatoKm(record) : "Aún no hay récord. Estrénalo.";
    $("cuenta-logros").textContent = contarLogros() + "/" + N.LOGROS.length;
  }

  var finEn = 0;
  var finPendiente = false;

  function terminar() {
    var k = N.km(e);
    var nuevoRecord = k > record;
    if (nuevoRecord) {
      record = k;
      escribir("juego:record", record);
    }
    revisarLogros();
    $("fin-etapa").textContent = N.ETAPAS[e.etapa].nombre;
    $("fin-km").textContent = N.formatoKm(k);
    $("fin-frase").textContent = N.fraseFinal(k, e.causa);
    $("fin-record").textContent = nuevoRecord ? "¡Récord nuevo!" : "Récord: " + N.formatoKm(record);
    $("fin-record").className = nuevoRecord ? "destacado" : "";
    var ul = $("fin-logros");
    ul.textContent = "";
    for (var i = 0; i < nuevosPartida.length; i++) {
      var l = buscarLogro(nuevosPartida[i]);
      if (!l) continue;
      var li = doc.createElement("li");
      li.textContent = "Logro: " + l.nombre;
      ul.appendChild(li);
    }
    finEn = performance.now();
    finPendiente = true;
  }

  function comenzar() {
    medir();
    e = N.crear(semillaNueva(), anchoVis);
    N.empezar(e);
    partidas += 1;
    escribir("juego:partidas", partidas);
    nuevosPartida = [];
    particulas = [];
    colaCartel = [];
    cartelHasta = 0;
    cartel.classList.remove("visible");
    temblor = 0;
    finEn = 0;
    finPendiente = false;
    mostrarCapa(null);
    avisar(N.ETAPAS[0].aviso, "etapa");
    audio();
    revisarLogros();
    pintarHud(true);
    arrancar();
  }

  function pausar() {
    if (e.fase !== "jugando") return;
    N.pausar(e);
    mostrarCapa("capa-pausa");
    pintarHud(true);
  }

  function seguir() {
    if (e.fase !== "pausa") return;
    mostrarCapa(null);
    N.seguir(e);
    ultimo = 0;
    pintarHud(true);
    arrancar();
  }

  function salir() {
    e = N.crear(semillaNueva(), anchoVis);
    particulas = [];
    pintarInicio();
    mostrarCapa("capa-inicio");
    pintarHud(true);
  }

  // HUD ---------------------------------------------------------------------------

  var hud = { km: null, record: null, municion: null, fase: null, mudo: null };

  function pintarHud(forzar) {
    var k = N.formatoKm(N.km(e));
    if (forzar || hud.km !== k) {
      $("km").textContent = e.fase === "listo" ? "" : k;
      hud.km = k;
    }
    var r = record && (e.fase === "jugando" || e.fase === "pausa") ? "Récord " + N.formatoKm(Math.max(record, N.km(e))) : "";
    if (forzar || hud.record !== r) {
      $("hud-record").textContent = r;
      hud.record = r;
    }
    if (forzar || hud.municion !== e.municion) {
      $("municion").textContent = e.municion;
      $("disparar").disabled = e.municion <= 0;
      $("disparar").setAttribute("aria-label", "Disparar condón. Quedan " + e.municion);
      hud.municion = e.municion;
    }
    if (forzar || hud.fase !== e.fase) {
      pista.dataset.fase = e.fase;
      hud.fase = e.fase;
    }
    if (forzar || hud.mudo !== mudo) {
      $("sonido").setAttribute("aria-pressed", mudo ? "false" : "true");
      $("sonido").setAttribute("aria-label", mudo ? "Activar sonido" : "Quitar sonido");
      hud.mudo = mudo;
    }
  }

  // Loop --------------------------------------------------------------------------

  var visible = false;
  var rafId = 0;
  var ultimo = 0;

  function bucle(ts) {
    rafId = 0;
    if (!visible) return;
    var dt = ultimo ? (ts - ultimo) / 1000 : 0;
    ultimo = ts;
    if (dt > 0.05) dt = 0.05;
    if (e.fase === "pausa") dt = 0;

    if (e.fase === "jugando") {
      N.paso(e, dt);
      eventos();
      if (e.fase === "jugando") revisarLogros();
    }
    if (dt > 0) {
      reloj += dt;
      moverParticulas(dt);
    }
    if (temblor > 0) temblor = Math.max(0, temblor - dt * 3);
    if (e.fase === "fin" && finPendiente && ts - finEn > 650) {
      finPendiente = false;
      // The end card already lists the new achievements.
      colaCartel = [];
      cartelHasta = 0;
      cartel.classList.remove("visible");
      mostrarCapa("capa-fin");
    }
    moverCartel(ts);
    dibujar();
    pintarHud(false);
    if (e.fase !== "pausa") rafId = window.requestAnimationFrame(bucle);
  }

  function arrancar() {
    if (!visible || rafId) return;
    ultimo = 0;
    rafId = window.requestAnimationFrame(bucle);
  }

  function parar() {
    if (rafId) window.cancelAnimationFrame(rafId);
    rafId = 0;
  }

  function ponerVisible(si) {
    visible = si && doc.visibilityState !== "hidden";
    if (!visible) {
      pausar();
      parar();
      return;
    }
    if (medir()) {
      dibujar();
      arrancar();
    }
  }

  // Controls ----------------------------------------------------------------------

  var dedo = null;

  lienzo.addEventListener("pointerdown", function (ev) {
    if (ev.button > 0) return;
    ev.preventDefault();
    audio();
    if (e.fase !== "jugando") return;
    try {
      lienzo.setPointerCapture(ev.pointerId);
    } catch (err) {}
    dedo = { id: ev.pointerId, y: ev.clientY };
    N.pulsar(e);
  });

  lienzo.addEventListener("pointermove", function (ev) {
    if (!dedo || ev.pointerId !== dedo.id) return;
    if (ev.clientY - dedo.y > 28) {
      N.bajar(e);
      N.soltar(e);
      dedo.y = ev.clientY;
    }
  });

  function levantar(ev) {
    if (!dedo || ev.pointerId !== dedo.id) return;
    dedo = null;
    N.soltar(e);
  }

  lienzo.addEventListener("pointerup", levantar);
  lienzo.addEventListener("pointercancel", levantar);
  lienzo.addEventListener("contextmenu", function (ev) { ev.preventDefault(); });

  $("disparar").addEventListener("pointerdown", function (ev) {
    ev.preventDefault();
    ev.stopPropagation();
    audio();
    if (!N.disparar(e)) golpecito($("disparar"));
  });
  $("disparar").addEventListener("click", function (ev) {
    // Keyboard activation; pointer presses are handled on pointerdown.
    if (ev.detail === 0) N.disparar(e);
  });

  $("correr").addEventListener("click", comenzar);
  $("otra-vez").addEventListener("click", comenzar);
  $("seguir").addEventListener("click", seguir);
  $("salir").addEventListener("click", salir);
  $("pausa").addEventListener("click", function () {
    if (e.fase === "jugando") pausar();
    else if (e.fase === "pausa") seguir();
  });
  $("sonido").addEventListener("click", function () {
    mudo = !mudo;
    escribir("juego:mudo", mudo);
    if (!mudo) {
      audio();
      sonar("condon");
    }
    pintarHud(true);
  });

  function abrirLogros() {
    capaAnterior = $("capa-fin").hidden ? "capa-inicio" : "capa-fin";
    pintarLogros();
    mostrarCapa("capa-logros");
  }
  $("ver-logros").addEventListener("click", abrirLogros);
  $("fin-ver-logros").addEventListener("click", abrirLogros);
  $("cerrar-logros").addEventListener("click", function () {
    if (capaAnterior === "capa-inicio") pintarInicio();
    mostrarCapa(capaAnterior);
  });

  doc.addEventListener("keydown", function (ev) {
    if (doc.documentElement.dataset.vista !== "juego") return;
    var t = ev.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "BUTTON" && e.fase !== "jugando")) return;
    var k = ev.code;
    if (k === "Space" || k === "ArrowUp" || k === "KeyW") {
      ev.preventDefault();
      if (ev.repeat) return;
      if (e.fase === "jugando") N.pulsar(e);
      else if (e.fase === "pausa") seguir();
      else if (!$("capa-inicio").hidden || !$("capa-fin").hidden && performance.now() - finEn > 650) comenzar();
    } else if (k === "ArrowDown" || k === "KeyS") {
      ev.preventDefault();
      N.bajar(e);
    } else if (k === "KeyX" || k === "KeyF" || k === "ArrowRight") {
      ev.preventDefault();
      N.disparar(e);
    } else if (k === "KeyP" || k === "Escape") {
      if (e.fase === "jugando") pausar();
      else if (e.fase === "pausa") seguir();
    }
  });

  doc.addEventListener("keyup", function (ev) {
    if (ev.code === "Space" || ev.code === "ArrowUp" || ev.code === "KeyW") N.soltar(e);
  });

  doc.addEventListener("vista", function (ev) {
    ponerVisible(ev.detail === "juego");
  });

  doc.addEventListener("visibilitychange", function () {
    ponerVisible(doc.documentElement.dataset.vista === "juego");
  });

  window.addEventListener("pagehide", pausar);

  if (window.ResizeObserver) {
    new ResizeObserver(function () {
      if (medir() && !rafId) dibujar();
    }).observe(pista);
  } else {
    window.addEventListener("resize", function () {
      if (medir() && !rafId) dibujar();
    });
  }

  pintarInicio();
  mostrarCapa("capa-inicio");
  pintarHud(true);

  // For checking it in a browser console; it changes nothing on its own.
  window.__juego = {
    estado: function () { return e; },
    // Runs one frame by hand, as if the browser had drawn it dt seconds later.
    fotograma: function (dt) {
      var antes = ultimo;
      ultimo = 1;
      var rafAntes = rafId;
      bucle(1 + dt * 1000);
      if (rafId && rafId !== rafAntes) window.cancelAnimationFrame(rafId);
      rafId = rafAntes;
      ultimo = antes;
    },
    medida: function () { return { anchoVis: anchoVis, altoVis: altoVis, suelo: suelo, escala: escalaCss }; }
  };
})();
