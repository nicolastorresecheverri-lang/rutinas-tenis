// Modo guiado: muestra un ejercicio a la vez, con temporizador, series y descansos.
//
// Cómo mide el tiempo: al empezar un paso guarda la hora exacta en que debe terminar
// ("finEn" = Date.now() + duración). En cada cuadro de pantalla calcula lo que falta
// restando la hora actual. Así, aunque el navegador se ponga lento, el reloj no se atrasa.
//
// Regla de oro: todo lo que corre (reloj, sonidos, pantalla encendida) se apaga en
// un solo lugar: detenerTodo().

const Guiado = (function () {
  const DESCANSO_MS = RUTINAS.descansoEntreSeriesSegundos * 1000;
  const RADIO = 88;
  const CIRCUNFERENCIA = 2 * Math.PI * RADIO;
  const AVISO_PANTALLA = "Tu pantalla puede apagarse; en Ajustes, Pantalla y brillo, puedes alargar el bloqueo automático.";

  // ---------- Utilidades ----------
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

  function svg(tag, attrs) {
    const nodo = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attrs)) nodo.setAttribute(k, v);
    return nodo;
  }

  function mmss(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  // ---------- Pasos de la rutina ----------
  // Convierte los ejercicios en una lista plana de pasos:
  // un paso por serie (y por lado), con descansos entre series.
  function armarPasos(seccion) {
    const pasos = [];
    const ejercicios = seccion.ejercicios;
    ejercicios.forEach((ej, i) => {
      const base = { ej, numero: i + 1, total: ejercicios.length };
      const series = ej.series || 1;
      const lados = ej.porLado ? 2 : 1;
      for (let s = 1; s <= series; s++) {
        const textoSerie = series > 1 ? "Serie " + s + " de " + series : "";
        if (ej.tipo === "reps") {
          pasos.push({ ...base, tipo: "reps", etiqueta: textoSerie });
        } else {
          for (let l = 1; l <= lados; l++) {
            const textoLado = lados > 1 ? (l === 1 ? "Primer lado" : "Segundo lado") : "";
            pasos.push({
              ...base,
              tipo: "tiempo",
              ms: ej.segundos * 1000,
              etiqueta: [textoSerie, textoLado].filter(Boolean).join(" · ")
            });
          }
        }
        if (s < series) {
          pasos.push({
            ...base,
            tipo: "descanso",
            ms: DESCANSO_MS,
            etiqueta: "Descanso",
            sigue: "Sigue: serie " + (s + 1) + " de " + series
          });
        }
      }
    });
    return pasos;
  }

  // ---------- Estado ----------
  let st = null;      // estado de la rutina en curso (null = no hay rutina)
  let raiz = null;    // la pantalla completa
  let ui = {};        // referencias a partes de la pantalla
  let botonOrigen = null;

  const conReloj = (paso) => paso.tipo === "tiempo" || paso.tipo === "descanso";
  const rutinaActiva = () => !!st && !st.terminado;

  // ---------- Apagar todo (un solo lugar) ----------
  // Cancela el reloj, corta los sonidos y suelta la pantalla encendida.
  function detenerTodo() {
    if (st) {
      cancelAnimationFrame(st.raf);
      clearInterval(st.respaldo);
      st.raf = 0;
      st.respaldo = 0;
      st.corriendo = false;
    }
    Sonido.silenciar();
    soltarPantalla();
  }

  // ---------- Pantalla siempre encendida (Screen Wake Lock API) ----------
  const pantalla = { candado: null, pidiendo: false, estado: "inactiva" };
  // estado: "activa" | "suelta" (el sistema la soltó) | "no-disponible" | "rechazada" | "inactiva"

  async function pedirPantalla() {
    if (!rutinaActiva() || document.hidden) return;
    if (!("wakeLock" in navigator)) return ponerEstadoPantalla("no-disponible");
    if (pantalla.pidiendo || (pantalla.candado && !pantalla.candado.released)) return;
    pantalla.pidiendo = true;
    try {
      const candado = await navigator.wakeLock.request("screen");
      // Si mientras esperábamos la rutina terminó, la soltamos de inmediato
      if (!rutinaActiva()) { candado.release().catch(() => {}); return; }
      pantalla.candado = candado;
      candado.addEventListener("release", () => {
        // Solo cuenta si la soltó el sistema (si la soltamos nosotros, ya no es la actual)
        if (pantalla.candado !== candado) return;
        pantalla.candado = null;
        if (rutinaActiva()) ponerEstadoPantalla("suelta");
      });
      ponerEstadoPantalla("activa");
    } catch (e) {
      ponerEstadoPantalla("rechazada");
    } finally {
      pantalla.pidiendo = false;
    }
  }

  function soltarPantalla() {
    const candado = pantalla.candado;
    pantalla.candado = null;
    pantalla.estado = "inactiva";
    if (candado && !candado.released) candado.release().catch(() => {});
  }

  function ponerEstadoPantalla(estado) {
    pantalla.estado = estado;
    pintarEstadoPantalla();
  }

  // Indicador pequeño + aviso si no se puede mantener encendida
  function pintarEstadoPantalla() {
    if (!ui.indicador) return;
    const activa = pantalla.estado === "activa";
    ui.indicador.classList.toggle("activa", activa);
    ui.indicador.lastChild.textContent = activa ? "Pantalla encendida" : "Puede apagarse";
    const mostrarAviso = pantalla.estado === "no-disponible" || pantalla.estado === "rechazada";
    ui.avisoPantalla.hidden = !mostrarAviso;
  }

  // ---------- Página oculta, cerrada u otra pestaña ----------
  document.addEventListener("visibilitychange", () => {
    if (!rutinaActiva()) return;
    if (document.hidden) {
      // Se fue a otra app o pestaña: pausa la rutina y silencia todo.
      pausar();
      Sonido.suspender();
    } else {
      // Volvió: el sistema soltó la pantalla encendida, la pedimos otra vez.
      Sonido.preparar();
      pedirPantalla();
      actualizarReloj();
    }
  });

  // Se cierra la pestaña o se navega a otra página: apaga todo.
  window.addEventListener("pagehide", () => {
    cerrar();
    Sonido.cerrar();
  });

  // Varias pestañas abiertas: al empezar una rutina aquí, las otras se detienen.
  const miId = Math.random().toString(36).slice(2);
  const canal = "BroadcastChannel" in window ? new BroadcastChannel("rutinas-tenis") : null;
  if (canal) {
    canal.addEventListener("message", (e) => {
      if (e.data && e.data.tipo === "rutina-iniciada" && e.data.de !== miId) cerrar();
    });
  }

  // ---------- Abrir y cerrar ----------
  function iniciar(seccion, boton) {
    // Nunca dos rutinas a la vez: si había una, se apaga primero.
    if (st) cerrar();
    Sonido.preparar();
    if (canal) canal.postMessage({ tipo: "rutina-iniciada", de: miId });
    botonOrigen = boton || null;
    st = {
      seccion,
      pasos: armarPasos(seccion),
      i: 0,
      corriendo: false,
      terminado: false,
      finEn: 0,
      restanteMs: 0,
      ultimoPitido: null,
      inicio: Date.now(),
      raf: 0,
      respaldo: 0
    };
    raiz = el("div", { class: "guiado", role: "dialog", "aria-modal": "true", "aria-label": "Rutina guiada: " + seccion.titulo });
    ui.destello = el("div", { class: "destello", "aria-hidden": "true" });
    document.body.append(raiz, ui.destello);
    document.body.classList.add("con-guiado");
    pantalla.estado = "inactiva";
    pedirPantalla(); // dentro del toque en "Empezar rutina"
    irA(0, { manual: true });
    bucle();
    // Respaldo: si el navegador frena los cuadros de pantalla, esto sigue revisando el reloj.
    st.respaldo = setInterval(tick, 250);
  }

  function cerrar() {
    if (!st) return;
    detenerTodo();
    st = null;
    if (ui.dialogo) ui.dialogo.remove();
    if (raiz) raiz.remove();
    if (ui.destello) ui.destello.remove();
    raiz = null;
    ui = {};
    document.body.classList.remove("con-guiado");
    if (botonOrigen && botonOrigen.isConnected) botonOrigen.focus();
  }

  // ---------- Pasos ----------
  // Cambia al paso i y toca el sonido que corresponde.
  function irA(i, { manual } = {}) {
    if (manual) Sonido.cancelarPendientes();
    const anterior = st.pasos[st.i];
    const nuevo = st.pasos[i];
    const veniaDeDescanso = st.yaEmpezo && anterior.tipo === "descanso" && anterior !== nuevo;
    st.yaEmpezo = true;
    if (veniaDeDescanso) Sonido.tocar("descanso");                 // fin del descanso
    Sonido.tocar(nuevo.tipo === "descanso" ? "descanso" : "inicio"); // empieza lo nuevo
    empezarPaso(i);
  }

  function empezarPaso(i) {
    st.i = i;
    const paso = st.pasos[i];
    st.ultimoPitido = null;
    if (conReloj(paso)) {
      st.restanteMs = paso.ms;
      st.finEn = Date.now() + paso.ms;
      st.corriendo = true;
    } else {
      st.corriendo = false;
    }
    dibujarPaso();
    actualizarReloj();
  }

  function avanzar(opciones) {
    if (st.i + 1 >= st.pasos.length) terminarRutina();
    else irA(st.i + 1, opciones);
  }

  function retroceder() {
    // Vuelve al paso anterior que no sea un descanso; en el primero, lo reinicia.
    let j = st.i - 1;
    while (j >= 0 && st.pasos[j].tipo === "descanso") j--;
    irA(Math.max(0, j), { manual: true });
  }

  function pasoTerminado() {
    destellar();
    avanzar({ manual: false });
  }

  function pausar() {
    if (!st || !st.corriendo) return;
    st.restanteMs = Math.max(0, st.finEn - Date.now());
    st.corriendo = false;
    actualizarControles();
    actualizarReloj();
  }

  function reanudar() {
    if (!rutinaActiva() || st.corriendo) return;
    if (!conReloj(st.pasos[st.i])) return;
    st.finEn = Date.now() + st.restanteMs;
    st.corriendo = true;
    actualizarControles();
  }

  // ---------- Reloj ----------
  function tick() {
    if (!rutinaActiva()) return;
    const paso = st.pasos[st.i];
    if (conReloj(paso) && st.corriendo) {
      st.restanteMs = Math.max(0, st.finEn - Date.now());
      const segundos = Math.ceil(st.restanteMs / 1000);
      if (segundos >= 1 && segundos <= 3 && st.ultimoPitido !== segundos) {
        st.ultimoPitido = segundos;
        Sonido.tocar("cuenta");
      }
      if (st.restanteMs <= 0) {
        pasoTerminado();
        return;
      }
    }
    actualizarReloj();
  }

  function bucle() {
    tick();
    if (rutinaActiva()) st.raf = requestAnimationFrame(bucle);
  }

  // ---------- Destello ----------
  function destellar() {
    if (!ui.destello) return;
    ui.destello.animate(
      [{ opacity: 0 }, { opacity: 0.55, offset: 0.25 }, { opacity: 0 }],
      { duration: 600, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
    );
  }

  // ---------- Dibujo ----------
  function boton(clase, texto, accion, icono) {
    const b = el("button", { class: "g-boton " + clase, type: "button" }, icono || null, el("span", null, texto));
    b.addEventListener("click", () => {
      if (!st) return;
      Sonido.preparar();
      accion();
    });
    return b;
  }

  const ICONOS = {
    atras: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    siguiente: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>'
  };
  function icono(nombre) {
    const span = el("span", { class: "g-icono" });
    span.innerHTML = ICONOS[nombre];
    return span;
  }

  function dibujarPaso() {
    const paso = st.pasos[st.i];
    const ej = paso.ej;
    const esDescanso = paso.tipo === "descanso";

    // Cabecera: contador, indicador de pantalla, Salir y barra de progreso
    const salir = boton("g-salir", "Salir", pedirSalir);
    ui.progreso = el("div", { class: "g-progreso-relleno" });
    ui.indicador = el("p", { class: "g-pantalla", role: "status" },
      el("span", { class: "g-pantalla-punto", "aria-hidden": "true" }),
      el("span", null, "")
    );
    ui.avisoPantalla = el("p", { class: "g-aviso-pantalla", hidden: true }, AVISO_PANTALLA);
    const cabecera = el("header", { class: "g-cabecera" },
      el("div", { class: "g-fila" },
        el("div", { class: "g-fila-textos" },
          el("p", { class: "g-contador" }, "Ejercicio " + paso.numero + " de " + paso.total),
          ui.indicador
        ),
        salir
      ),
      el("div", { class: "g-progreso", role: "progressbar", "aria-label": "Progreso de la rutina",
        "aria-valuemin": "0", "aria-valuemax": String(st.pasos.length), "aria-valuenow": String(st.i) },
        ui.progreso),
      ui.avisoPantalla
    );

    // Centro: qué hacer ahora
    const etiqueta = paso.etiqueta ? el("p", { class: "g-etiqueta" + (esDescanso ? " es-descanso" : "") }, paso.etiqueta) : null;
    const nombre = el("h1", { class: "g-nombre", tabindex: "-1" }, esDescanso ? "Descansa" : ej.nombre);
    const texto = el("p", { class: "g-texto" },
      esDescanso ? paso.sigue + " de " + ej.nombre : ej.explicacion);

    let medidor;
    if (conReloj(paso)) {
      ui.anillo = svg("circle", {
        class: "g-anillo-valor", cx: "100", cy: "100", r: String(RADIO),
        "stroke-dasharray": CIRCUNFERENCIA.toFixed(2), "stroke-dashoffset": "0"
      });
      const dibujo = svg("svg", { class: "g-anillo", viewBox: "0 0 200 200", "aria-hidden": "true" });
      dibujo.append(svg("circle", { class: "g-anillo-fondo", cx: "100", cy: "100", r: String(RADIO) }), ui.anillo);
      ui.tiempo = el("p", { class: "g-tiempo", role: "timer", "aria-live": "off" }, mmss(paso.ms));
      ui.estado = el("p", { class: "g-estado" }, "");
      medidor = el("div", { class: "g-reloj" + (esDescanso ? " es-descanso" : "") },
        dibujo,
        el("div", { class: "g-reloj-centro" }, ui.tiempo, ui.estado)
      );
    } else {
      ui.anillo = ui.tiempo = ui.estado = null;
      medidor = el("div", { class: "g-reps" },
        el("p", { class: "g-reps-numero" }, ej.reps),
        el("p", { class: "g-reps-texto" }, "repeticiones")
      );
    }

    // Dibujo animado entre la explicación y el temporizador (si el ejercicio tiene)
    const dibujo = Figura.crear(ej.imagen);
    const imagen = dibujo ? el("div", { class: "g-imagen" }, dibujo) : null;

    const centro = el("main", { class: "g-centro", "aria-live": "polite" },
      el("div", { class: "g-textos" }, etiqueta, nombre, texto),
      el("div", { class: "g-medio" + (imagen ? " con-imagen" : "") }, imagen, medidor)
    );

    // Controles abajo
    ui.principal = el("div", { class: "g-principal" });
    const controles = el("nav", { class: "g-controles", "aria-label": "Controles de la rutina" },
      boton("g-secundario", "Atrás", retroceder, icono("atras")),
      ui.principal,
      boton("g-secundario", "Siguiente", () => avanzar({ manual: true }), icono("siguiente"))
    );

    raiz.replaceChildren(cabecera, centro, controles);
    pintarEstadoPantalla();
    actualizarControles();
    nombre.focus({ preventScroll: true });
  }

  // El botón grande del medio: Pausa/Reanudar en pasos de tiempo, Hecho en repeticiones.
  function actualizarControles() {
    if (!ui.principal) return;
    const paso = st.pasos[st.i];
    let b;
    if (paso.tipo === "reps") {
      b = boton("g-primario", "Hecho", () => { destellar(); avanzar({ manual: true }); });
    } else if (st.corriendo) {
      b = boton("g-primario", "Pausa", pausar);
    } else {
      b = boton("g-primario es-reanudar", "Reanudar", reanudar);
    }
    ui.principal.replaceChildren(b);
    raiz.classList.toggle("en-pausa", conReloj(paso) && !st.corriendo);
  }

  // Se llama en cada cuadro: actualiza números, anillo y barra de progreso.
  function actualizarReloj() {
    if (!st || !ui.progreso) return;
    const paso = st.pasos[st.i];
    let fraccionPaso = 0;
    if (conReloj(paso) && ui.tiempo) {
      const texto = mmss(st.restanteMs);
      if (ui.tiempo.textContent !== texto) ui.tiempo.textContent = texto;
      fraccionPaso = 1 - st.restanteMs / paso.ms;
      ui.anillo.setAttribute("stroke-dashoffset", (CIRCUNFERENCIA * fraccionPaso).toFixed(2));
      const ultimos = st.corriendo && st.restanteMs <= 3000;
      ui.tiempo.classList.toggle("ultimos", ultimos);
      const estado = st.corriendo ? "" : "En pausa";
      if (ui.estado.textContent !== estado) ui.estado.textContent = estado;
    }
    const total = (st.i + fraccionPaso) / st.pasos.length;
    ui.progreso.style.transform = "scaleX(" + total.toFixed(4) + ")";
  }

  // ---------- Salir con confirmación ----------
  function pedirSalir() {
    const estabaCorriendo = st.corriendo;
    pausar();
    if (!ui.dialogo) {
      const seguir = el("button", { class: "g-boton g-primario", type: "button" }, "Seguir con la rutina");
      const salir = el("button", { class: "g-boton g-peligro", type: "button" }, "Salir");
      ui.dialogo = el("dialog", { class: "g-dialogo", "aria-labelledby": "g-dialogo-titulo" },
        el("h2", { id: "g-dialogo-titulo" }, "¿Salir de la rutina?"),
        el("p", null, "Perderás el avance de esta rutina."),
        el("div", { class: "g-dialogo-botones" }, seguir, salir)
      );
      document.body.append(ui.dialogo);
      const continuar = () => {
        ui.dialogo.close();
        if (ui.dialogo.dataset.reanudar === "1") reanudar();
      };
      seguir.addEventListener("click", continuar);
      salir.addEventListener("click", () => {
        ui.dialogo.close();
        cerrar();
      });
      // La tecla Esc equivale a "Seguir con la rutina"
      ui.dialogo.addEventListener("cancel", (e) => {
        e.preventDefault();
        continuar();
      });
    }
    ui.dialogo.dataset.reanudar = estabaCorriendo ? "1" : "0";
    ui.dialogo.showModal();
    ui.dialogo.querySelector(".g-primario").focus();
  }

  // ---------- Final ----------
  function terminarRutina() {
    detenerTodo();          // reloj, sonidos en fila y pantalla encendida: todo fuera
    st.terminado = true;
    Sonido.tocar("fin");
    destellar();
    const duracion = Date.now() - st.inicio;
    const s = st.seccion;
    const volver = el("button", { class: "g-boton g-primario g-ancho", type: "button" }, "Volver al inicio");
    volver.addEventListener("click", () => {
      cerrar();
      location.hash = "";
    });
    const titulo = el("h1", { class: "g-nombre", tabindex: "-1" }, "Rutina completa");
    raiz.classList.remove("en-pausa");
    raiz.replaceChildren(
      el("main", { class: "g-final" },
        el("div", { class: "g-final-marca", "aria-hidden": "true" }),
        el("p", { class: "g-etiqueta" }, s.titulo),
        titulo,
        el("dl", { class: "g-resumen" },
          el("div", null, el("dt", null, "Ejercicios"), el("dd", null, s.ejercicios.length)),
          el("div", null, el("dt", null, "Tiempo total"), el("dd", null, mmss(duracion)))
        ),
        el("ol", { class: "g-lista-final" }, s.ejercicios.map((e) =>
          el("li", null, el("span", null, e.nombre), el("span", { class: "g-lista-dur" }, e.duracion))
        ))
      ),
      el("nav", { class: "g-controles g-controles-final" }, volver)
    );
    ui.indicador = null;
    titulo.focus({ preventScroll: true });
  }

  // Para pruebas: estado de la pantalla encendida y si hay reloj corriendo.
  const diagnostico = () => ({
    rutina: !!st,
    terminado: !!(st && st.terminado),
    relojCorriendo: !!(st && (st.raf || st.respaldo)),
    pantalla: pantalla.estado,
    candado: !!(pantalla.candado && !pantalla.candado.released),
    notasEnFila: Sonido.pendientes()
  });

  return { iniciar, cerrar, detenerTodo, diagnostico };
})();
