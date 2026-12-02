var verdad = [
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

var pena = [
  "Recuerda que eres una perra luchadora.",
  "¿Qué prefieres, beber un chupito o chupar un bebito?",
  "hoa hoa hoa hoa hoa (entra Robert Pattinson a robarte el trabajo)",
  "*Insertando berrea del ciervo*",
  "Saludos *hace gestos de comerse dos pollas*",
  "Quien no llora, no mama.",
  "Eres increible, tia.",
  "Sea lo que sea, llegaste hasta aquí. Y eso ya es un montón.",
  "Puedes, y no sólo puedes, sino que sabes que lo conseguirás.",
  "A veces es mejor no darle vueltas y seguir pa’lante.",
  "pulpitos - pitos con tentáculi - culitos",
  "No siempre hace falta estar bien. No pasa nada.",
  "Te quiero.",
  "KA CHOW MEU TUGA",
  "Amiga, eres genial. Pase lo que pase, echate un ratito y trata de calmarte. Algo se te ocurrirá.",
  "Respiramos…..1 …….2…..3…….y puño fuera",
  "Recuerda, no hay que ponernos a la altura de los imbéciles. Hay que ser mejores.",
  "Vengate, si lo necesitas hazlo. Pero el karma ya lo hará solito, no worries."
];

var vista = document.documentElement.dataset.vista || "carta";
var mazo = sessionStorage.getItem("mazo") || "verdad";
var indice = Number(sessionStorage.getItem("foto") || 0);
var ultima = -1;

function lista() {
  return mazo === "peña" ? pena : verdad;
}

function pintarFrase(texto) {
  var el = document.getElementById("frase");
  var quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (quieto || !el.textContent) {
    el.textContent = texto;
    return;
  }
  el.classList.add("cambia");
  window.setTimeout(function () {
    el.textContent = texto;
    el.classList.remove("cambia");
  }, 160);
}

function otra() {
  var frases = lista();
  var i = 0;
  if (frases.length > 1) {
    do {
      i = Math.floor(Math.random() * frases.length);
    } while (i === ultima);
  }
  ultima = i;
  pintarFrase(frases[i]);
}

function pintarFoto() {
  if (!window.fotos || !fotos.length) return;
  if (indice < 0) indice = fotos.length - 1;
  if (indice >= fotos.length) indice = 0;
  sessionStorage.setItem("foto", String(indice));
  var img = document.getElementById("foto");
  img.src = fotos[indice];
  img.alt = "Foto " + (indice + 1) + " de " + fotos.length;
  document.getElementById("cuenta").textContent = (indice + 1) + " de " + fotos.length;
  var precarga = new Image();
  precarga.src = fotos[(indice + 1) % fotos.length];
}

function mostrar(nombre) {
  vista = nombre;
  sessionStorage.setItem("vista", nombre);
  document.documentElement.dataset.vista = nombre;
  var tema = document.querySelector('meta[name="theme-color"]');
  if (tema) tema.setAttribute("content", nombre === "fotos" ? "#12110e" : "#f4efe6");
  var botones = document.querySelectorAll("nav button");
  for (var n = 0; n < botones.length; n++) {
    if (botones[n].dataset.vista === nombre) botones[n].setAttribute("aria-current", "page");
    else botones[n].removeAttribute("aria-current");
  }
  if (nombre === "fotos") pintarFoto();
}

document.getElementById("otra").addEventListener("click", otra);
document.getElementById("frase").addEventListener("click", otra);

document.getElementById("mazo").addEventListener("click", function () {
  mazo = mazo === "peña" ? "verdad" : "peña";
  sessionStorage.setItem("mazo", mazo);
  ultima = -1;
  this.textContent = mazo === "peña" ? "Las de verdad" : "Las de la peña";
  otra();
});

document.getElementById("anterior").addEventListener("click", function () {
  indice -= 1;
  pintarFoto();
});

document.getElementById("siguiente").addEventListener("click", function () {
  indice += 1;
  pintarFoto();
});

var origen = null;
var visor = document.getElementById("visor");

visor.addEventListener("touchstart", function (e) {
  origen = e.touches[0].clientX;
}, { passive: true });

visor.addEventListener("touchend", function (e) {
  if (origen == null) return;
  var dx = e.changedTouches[0].clientX - origen;
  origen = null;
  if (dx <= -48) {
    indice += 1;
    pintarFoto();
  } else if (dx >= 48) {
    indice -= 1;
    pintarFoto();
  }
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
    pintarFoto();
  } else if (e.key === "ArrowLeft") {
    indice -= 1;
    pintarFoto();
  }
});

if (mazo === "peña") {
  document.getElementById("mazo").textContent = "Las de verdad";
}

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
