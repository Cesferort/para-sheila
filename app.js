var frases = [
  "Año y medio es mucho para un lunes y poco para una vida. Hoy solo es un lunes.",
  "Si el día sale torcido, el torcido es el día. Brasil sigue en su sitio.",
  "Echar de menos cabe en el mismo día que querer quedarte.",
  "Llora diez minutos. Luego sal. El calor no espera a que te animes.",
  "No le debes a nadie un parte de lo bien que lo estás pasando.",
  "Gasteiz te guarda el frío. Quédate tú con el sol un rato más.",
  "La distancia se lleva mal a las tres de la mañana. Escribe mañana.",
  "Eres la misma que salió de Gasteiz. El país nuevo no te examina.",
  "Come algo antes de decidir que todo es un desastre.",
  "Saudade es la palabra que tienen ellos para esto. Se dice, se cena y se sigue.",
  "El grupo puede esperar. No hace falta contestar para seguir siendo de aquí.",
  "Si alguien te pide que aproveches cada minuto, que aproveche él el suyo.",
  "Un día raro no deshace la decisión. La decisión era más grande que un día.",
  "Cuando no sepas qué hacer, música alta y un rato de cuerpo. El cuerpo ya sabe.",
  "Volver está en el billete. El martes se hace pequeño.",
  "No estás desaparecida. Estás en otra hora.",
  "Puedes querer volver un rato y quedarte igual. Las dos cosas caben.",
  "Esto cabe en el bolsillo. Nosotros también."
];

var vista = document.documentElement.dataset.vista || "carta";
var indice = Number(sessionStorage.getItem("foto") || 0);
var ultima = -1;
var cambio = 0;
var frente = 0;
var animando = false;
var toque = null;
var capas = document.querySelectorAll("#visor img");

function barajar(lista) {
  for (var i = lista.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var paso = lista[i];
    lista[i] = lista[j];
    lista[j] = paso;
  }
}

if (window.fotos && fotos.length) {
  var orden = null;
  try {
    orden = JSON.parse(sessionStorage.getItem("orden") || "null");
  } catch (e) {
    orden = null;
  }
  if (orden && orden.length === fotos.length) {
    fotos.splice(0, fotos.length);
    for (var f = 0; f < orden.length; f++) fotos.push(orden[f]);
  } else {
    barajar(fotos);
    sessionStorage.setItem("orden", JSON.stringify(fotos));
    indice = 0;
    sessionStorage.removeItem("foto");
  }
}

if (!localStorage.getItem("ya") && vista === "carta") {
  document.documentElement.classList.add("recien");
}

function quieto() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function pintarHora() {
  var texto = new Intl.DateTimeFormat("es", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Madrid"
  }).format(new Date());
  document.getElementById("hora").textContent = "En Gasteiz, " + texto;
}

function pintarFrase(texto) {
  var el = document.getElementById("frase");
  if (quieto() || !el.textContent) {
    el.textContent = texto;
    el.classList.remove("sale", "entra");
    return;
  }
  var id = ++cambio;
  el.classList.add("sale");
  window.setTimeout(function () {
    if (id !== cambio) return;
    el.textContent = texto;
    el.classList.remove("sale");
    el.classList.add("entra");
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        if (id !== cambio) return;
        el.classList.remove("entra");
      });
    });
  }, 240);
}

function otra() {
  var i = 0;
  if (frases.length > 1) {
    do {
      i = Math.floor(Math.random() * frases.length);
    } while (i === ultima);
  }
  ultima = i;
  pintarFrase(frases[i]);
}

function precargar() {
  if (!window.fotos || !fotos.length) return;
  var img = new Image();
  img.src = fotos[(indice + 1) % fotos.length];
}

function ponerFoto(dir) {
  if (!window.fotos || !fotos.length || animando) return;
  if (indice < 0) indice = fotos.length - 1;
  if (indice >= fotos.length) indice = 0;
  sessionStorage.setItem("foto", String(indice));
  document.getElementById("cuenta").textContent = (indice + 1) + " de " + fotos.length;

  var actual = capas[frente];
  var siguiente = capas[frente ^ 1];
  var ruta = fotos[indice];
  if (actual.getAttribute("src") === ruta && actual.classList.contains("puesta")) {
    precargar();
    return;
  }

  siguiente.src = ruta;
  siguiente.alt = "Foto " + (indice + 1) + " de " + fotos.length;
  siguiente.removeAttribute("aria-hidden");
  actual.alt = "";
  actual.setAttribute("aria-hidden", "true");

  if (quieto() || !actual.getAttribute("src")) {
    actual.classList.remove("puesta");
    siguiente.classList.add("puesta");
    frente ^= 1;
    precargar();
    return;
  }

  var cruzado = false;
  function cruzar() {
    if (cruzado) return;
    cruzado = true;
    animando = true;
    var desde = dir > 0 ? "36px" : "-36px";
    var hacia = dir > 0 ? "-72px" : "72px";
    siguiente.style.transition = "none";
    siguiente.style.transform = "translateX(" + desde + ")";
    siguiente.style.opacity = "0";
    siguiente.classList.add("puesta");
    actual.style.transition = "";
    actual.style.transform = "translateX(" + hacia + ")";
    actual.style.opacity = "0";

    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        siguiente.style.transition = "";
        siguiente.style.transform = "translateX(0)";
        siguiente.style.opacity = "1";
      });
    });

    window.setTimeout(function () {
      actual.classList.remove("puesta");
      actual.style.transform = "";
      actual.style.opacity = "";
      siguiente.style.transform = "";
      siguiente.style.opacity = "";
      frente ^= 1;
      animando = false;
    }, 340);
  }

  if (siguiente.complete && siguiente.naturalWidth) cruzar();
  else {
    siguiente.addEventListener("load", cruzar, { once: true });
    siguiente.addEventListener("error", function () { animando = false; }, { once: true });
  }

  precargar();
}

function mostrar(nombre) {
  vista = nombre;
  sessionStorage.setItem("vista", nombre);
  document.documentElement.dataset.vista = nombre;
  if (nombre !== "carta") document.documentElement.classList.remove("recien");
  var botones = document.querySelectorAll("nav button");
  for (var n = 0; n < botones.length; n++) {
    if (botones[n].dataset.vista === nombre) botones[n].setAttribute("aria-current", "page");
    else botones[n].removeAttribute("aria-current");
  }
  if (nombre === "fotos") ponerFoto(0);
}

document.getElementById("otra").addEventListener("click", otra);

var botonTema = document.getElementById("tema");

function pintarTema() {
  var oscuro = document.documentElement.dataset.tema === "oscuro";
  botonTema.setAttribute("aria-pressed", oscuro ? "true" : "false");
  var color = document.querySelector('meta[name="theme-color"]');
  if (color) color.setAttribute("content", oscuro ? "#12110e" : "#f4efe6");
}

botonTema.addEventListener("click", function () {
  if (document.documentElement.dataset.tema === "oscuro") {
    delete document.documentElement.dataset.tema;
    localStorage.setItem("tema", "claro");
  } else {
    document.documentElement.dataset.tema = "oscuro";
    localStorage.setItem("tema", "oscuro");
  }
  pintarTema();
});

pintarTema();

var dedoY = null;
var deslizo = false;
var frase = document.getElementById("frase");

frase.addEventListener("click", function () {
  if (deslizo) {
    deslizo = false;
    return;
  }
  otra();
});

frase.addEventListener("touchstart", function (e) {
  dedoY = e.touches[0].clientY;
}, { passive: true });

frase.addEventListener("touchend", function (e) {
  if (dedoY == null) return;
  var dy = e.changedTouches[0].clientY - dedoY;
  dedoY = null;
  if (dy < -36) {
    deslizo = true;
    otra();
  }
});

document.getElementById("anterior").addEventListener("click", function () {
  indice -= 1;
  ponerFoto(-1);
});

document.getElementById("siguiente").addEventListener("click", function () {
  indice += 1;
  ponerFoto(1);
});

var visor = document.getElementById("visor");

visor.addEventListener("touchstart", function (e) {
  if (animando) return;
  toque = e.touches[0].clientX;
}, { passive: true });

visor.addEventListener("touchmove", function (e) {
  if (toque == null || animando) return;
  var dx = e.touches[0].clientX - toque;
  dx = Math.max(-56, Math.min(56, dx));
  var img = capas[frente];
  img.style.transition = "none";
  img.style.transform = "translateX(" + dx + "px)";
}, { passive: true });

visor.addEventListener("touchend", function (e) {
  if (toque == null) return;
  var dx = e.changedTouches[0].clientX - toque;
  toque = null;
  var img = capas[frente];
  img.style.transition = "";
  if (Math.abs(dx) < 48) {
    img.style.transform = "translateX(0)";
    window.setTimeout(function () { img.style.transform = ""; }, 280);
    return;
  }
  img.style.transform = "";
  indice += dx < 0 ? 1 : -1;
  ponerFoto(dx < 0 ? 1 : -1);
});

var secciones = document.querySelectorAll("nav button");
for (var s = 0; s < secciones.length; s++) {
  secciones[s].addEventListener("click", function () {
    mostrar(this.dataset.vista);
  });
}

document.addEventListener("keydown", function (e) {
  if (vista !== "fotos") return;
  if (e.key === "ArrowRight") {
    indice += 1;
    ponerFoto(1);
  } else if (e.key === "ArrowLeft") {
    indice -= 1;
    ponerFoto(-1);
  }
});

pintarHora();
window.setInterval(pintarHora, 30000);

localStorage.setItem("ya", "1");
mostrar(vista);
otra();

function guardar() {
  if (!window.fotos || !fotos.length || !("caches" in window)) return;
  if (localStorage.getItem("guardadas") === String(fotos.length)) return;
  var aviso = document.getElementById("aviso");
  aviso.hidden = false;
  aviso.textContent = "Guardando las fotos en el móvil.";
  caches.open("sheila-v1").then(function (cache) {
    var i = 0;
    function paso() {
      if (i >= fotos.length) {
        localStorage.setItem("guardadas", String(fotos.length));
        aviso.hidden = true;
        return;
      }
      cache.add(fotos[i]).catch(function () {}).then(function () {
        i += 1;
        paso();
      });
    }
    paso();
  }).catch(function () {
    aviso.hidden = true;
  });
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").then(guardar).catch(function () {});
}
