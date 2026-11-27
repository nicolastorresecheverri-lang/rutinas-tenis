// Lo que hace que la app se pueda instalar y funcione sin internet:
//  1. Registra el service worker (sw.js).
//  2. Si hay una versión nueva, muestra el aviso "Hay una versión nueva, toca para actualizar".
//  3. En iPhone/iPad con Safari, si no está instalada, ofrece cómo instalarla.

const PWA = (function () {
  const CLAVE_DESCARTE = "rutinas.avisoInstalarDescartado";

  // ---------- localStorage seguro (puede fallar en modo privado) ----------
  function leer(clave) {
    try { return localStorage.getItem(clave); } catch (e) { return null; }
  }
  function guardar(clave, valor) {
    try { localStorage.setItem(clave, valor); } catch (e) { /* sin espacio o bloqueado: no pasa nada */ }
  }

  // ---------- ¿Está instalada? ¿Es iOS? ----------
  function estaInstalada() {
    return window.navigator.standalone === true ||
      window.matchMedia("(display-mode: standalone)").matches;
  }

  function esIOS() {
    const ua = navigator.userAgent || "";
    // Los iPad nuevos se presentan como Mac, pero tienen pantalla táctil
    return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  }

  function debeOfrecerInstalar() {
    return esIOS() && !estaInstalada() && leer(CLAVE_DESCARTE) !== "1";
  }

  // ---------- Tarjeta "Para instalar" (la pone app.js en el inicio) ----------
  function tarjetaInstalar() {
    if (!debeOfrecerInstalar()) return null;
    const tarjeta = document.createElement("aside");
    tarjeta.className = "tarjeta-instalar";
    tarjeta.setAttribute("aria-label", "Instalar la app");

    const texto = document.createElement("p");
    texto.innerHTML =
      'Para instalar: toca <strong>Compartir</strong> ' +
      '<svg class="icono-compartir" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8"/></svg>' +
      ' y luego <strong>Agregar a pantalla de inicio</strong>.';

    const cerrar = document.createElement("button");
    cerrar.type = "button";
    cerrar.className = "tarjeta-cerrar";
    cerrar.setAttribute("aria-label", "Cerrar aviso de instalación");
    cerrar.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    cerrar.addEventListener("click", () => {
      guardar(CLAVE_DESCARTE, "1");
      tarjeta.remove();
    });

    tarjeta.append(texto, cerrar);
    return tarjeta;
  }

  // ---------- Aviso de versión nueva ----------
  let avisoMostrado = false;
  let trabajadorNuevo = null; // siempre la versión más reciente que espera

  function mostrarAvisoActualizar(trabajador) {
    trabajadorNuevo = trabajador;
    if (avisoMostrado) return;
    avisoMostrado = true;
    const aviso = document.createElement("button");
    aviso.type = "button";
    aviso.className = "aviso-actualizar";
    aviso.textContent = "Hay una versión nueva, toca para actualizar";
    aviso.addEventListener("click", () => {
      aviso.disabled = true;
      aviso.textContent = "Actualizando…";
      trabajadorNuevo.postMessage({ tipo: "activar-version-nueva" });
    });
    document.body.append(aviso);
    document.body.classList.add("con-aviso-actualizar");
  }

  function vigilar(trabajador) {
    trabajador.addEventListener("statechange", () => {
      // "installed" con un controlador ya activo = versión nueva esperando
      if (trabajador.state === "installed" && navigator.serviceWorker.controller) {
        mostrarAvisoActualizar(trabajador);
      }
    });
  }

  function registrar() {
    // El service worker solo funciona en http(s), no abriendo el archivo con doble clic
    if (!("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol)) return;

    let recargando = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      // Solo recarga si el usuario pidió actualizar (no la primera vez que se instala)
      if (recargando || !avisoMostrado) return;
      recargando = true;
      location.reload();
    });

    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").then((reg) => {
        if (reg.waiting && navigator.serviceWorker.controller) mostrarAvisoActualizar(reg.waiting);
        if (reg.installing) vigilar(reg.installing);
        reg.addEventListener("updatefound", () => vigilar(reg.installing));
        // Al volver a la app, revisa si hay una versión nueva
        document.addEventListener("visibilitychange", () => {
          if (!document.hidden) reg.update().catch(() => {});
        });
      }).catch(() => { /* sin service worker la app sigue funcionando con internet */ });
    });
  }

  registrar();

  return { tarjetaInstalar, estaInstalada };
})();
