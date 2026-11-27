// Dibuja las pantallas a partir de RUTINAS (data.js).
// La dirección de la página decide qué se ve: "#antes", "#comida"... o nada para el inicio.
// Así el botón "atrás" del navegador también funciona.

(function () {
  const app = document.getElementById("app");

  // Crea un elemento: el("p", { class: "x" }, "texto", otroElemento)
  function el(tag, attrs, ...hijos) {
    const nodo = document.createElement(tag);
    for (const [clave, valor] of Object.entries(attrs || {})) {
      if (valor === false || valor == null) continue;
      nodo.setAttribute(clave, valor === true ? "" : valor);
    }
    for (const hijo of hijos.flat()) {
      if (hijo == null || hijo === false) continue;
      nodo.append(hijo instanceof Node ? hijo : document.createTextNode(String(hijo)));
    }
    return nodo;
  }

  function aviso() {
    return el("footer", { class: "aviso" }, RUTINAS.aviso);
  }

  // ---------- Pantalla de inicio ----------
  function pantallaInicio() {
    const botones = RUTINAS.secciones.map((s) =>
      el("a", { class: "boton-seccion", href: "#" + s.id },
        el("span", { class: "boton-titulo" }, s.boton),
        el("span", { class: "boton-sub" }, s.subtitulo)
      )
    );
    return el("div", { class: "inicio" },
      el("header", { class: "inicio-cabecera" },
        el("p", { class: "marca" }, "Tenis"),
        el("h1", { tabindex: "-1" }, "Mis rutinas")
      ),
      PWA.tarjetaInstalar(), // solo en iPhone/iPad, si no está instalada y no se descartó
      el("nav", { class: "inicio-botones", "aria-label": "Secciones" }, botones),
      aviso()
    );
  }

  // ---------- Piezas de una sección ----------
  function notas(lista) {
    return (lista || []).map((t) => el("p", { class: "nota" }, t));
  }

  function avisos(lista) {
    return (lista || []).map((t) => el("p", { class: "alerta", role: "note" }, t));
  }

  function ejercicios(lista) {
    if (!lista || !lista.length) return null;
    return el("ol", { class: "ejercicios" },
      lista.map((e, i) => {
        // Dibujo animado (imagenes.js). Si no hay, no se muestra nada.
        const dibujo = Figura.crear(e.imagen);
        return el("li", { class: "ejercicio" + (dibujo ? " con-imagen" : "") },
          dibujo && el("div", { class: "ejercicio-imagen" }, dibujo),
          el("div", { class: "ejercicio-cabeza" },
            el("span", { class: "ejercicio-num", "aria-hidden": "true" }, i + 1),
            el("h2", { class: "ejercicio-nombre" }, e.nombre),
            el("span", { class: "ejercicio-duracion" }, e.duracion)
          ),
          el("p", { class: "ejercicio-texto" }, e.explicacion)
        );
      })
    );
  }

  let contadorCasillas = 0;
  function listaChequeo(lista) {
    return el("section", { class: "chequeo" },
      el("h2", { class: "bloque-titulo" }, lista.titulo),
      el("ul", { class: "chequeo-lista" },
        lista.items.map((texto) => {
          const id = "c" + contadorCasillas++;
          return el("li", null,
            el("input", { type: "checkbox", id }),
            el("label", { for: id }, texto)
          );
        })
      )
    );
  }

  function lineaDeTiempo(lista) {
    if (!lista) return null;
    return el("ol", { class: "linea" },
      lista.map((p) =>
        el("li", { class: "linea-paso" },
          el("h2", { class: "linea-momento" }, p.momento),
          el("p", { class: "linea-texto" }, p.texto)
        )
      )
    );
  }

  function bloques(lista) {
    return (lista || []).map((b) =>
      el("section", { class: "bloque" },
        el("h2", { class: "bloque-titulo" }, b.titulo),
        el("p", null, b.texto)
      )
    );
  }

  function principios(p) {
    if (!p) return null;
    return el("section", { class: "bloque" },
      el("h2", { class: "bloque-titulo" }, p.titulo),
      el("ul", { class: "principios" }, p.items.map((t) => el("li", null, t)))
    );
  }

  // ---------- Pantalla de una sección ----------
  function pantallaSeccion(s) {
    return el("div", { class: "seccion" },
      el("header", { class: "seccion-cabecera" },
        el("h1", { tabindex: "-1" }, s.titulo),
        el("p", { class: "subtitulo" }, s.subtitulo)
      ),
      notas(s.notas),
      lineaDeTiempo(s.lineaDeTiempo),
      ejercicios(s.ejercicios),
      avisos(s.avisos),
      (s.listas || []).map(listaChequeo),
      bloques(s.bloques),
      principios(s.principios),
      aviso(),
      barraAbajo(s)
    );
  }

  // Con ejercicios: "Volver" pequeño + "Empezar rutina" grande. Sin ejercicios: solo "Volver".
  function barraAbajo(s) {
    const tieneRutina = s.ejercicios && s.ejercicios.length;
    if (!tieneRutina) {
      return el("nav", { class: "barra-abajo", "aria-label": "Navegación" },
        el("a", { class: "boton-volver", href: "#" }, "← Volver")
      );
    }
    const empezar = el("button", { class: "boton-empezar", type: "button" }, "Empezar rutina");
    // El sonido se prepara dentro de este toque: iOS lo exige.
    empezar.addEventListener("click", () => Guiado.iniciar(s, empezar));
    return el("nav", { class: "barra-abajo barra-doble", "aria-label": "Navegación" },
      el("a", { class: "boton-secundario", href: "#" }, "← Volver"),
      empezar
    );
  }

  // ---------- Cambiar de pantalla ----------
  function mostrar() {
    const id = location.hash.slice(1);
    const seccion = RUTINAS.secciones.find((s) => s.id === id);
    Guiado.cerrar(); // si cambia la dirección (por ejemplo, con "atrás"), cierra el modo guiado
    contadorCasillas = 0;
    app.replaceChildren(seccion ? pantallaSeccion(seccion) : pantallaInicio());
    document.title = seccion ? seccion.titulo + " · Rutinas de tenis" : "Rutinas de tenis";
    window.scrollTo(0, 0);
    // Lleva el foco al título para lectores de pantalla y teclado
    const h1 = app.querySelector("h1");
    if (h1 && id) h1.focus({ preventScroll: true });
  }

  window.addEventListener("hashchange", mostrar);
  mostrar();
})();
