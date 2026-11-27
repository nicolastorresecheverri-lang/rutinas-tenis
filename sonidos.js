// Sonidos de la app. Para cambiar un sonido, edita solo SONIDOS.
//
// Cada sonido es una lista de notas que suenan una tras otra:
//   hz: qué tan agudo (más alto = más agudo)   s: cuánto dura, en segundos
// forma: "sine" (suave), "triangle" (un poco más brillante), "square" (áspero, se oye mucho)
// volumen: de 0 a 1

const SONIDOS = {
  // Inicio de cada ejercicio o serie: dos notas que suben
  inicio: { forma: "sine", volumen: 0.35, notas: [{ hz: 660, s: 0.15 }, { hz: 880, s: 0.15 }] },

  // Cada uno de los últimos 3 segundos: un pitido corto y agudo
  cuenta: { forma: "square", volumen: 0.12, notas: [{ hz: 1568, s: 0.07 }] },

  // Empieza o termina el descanso entre series: tono suave y grave
  descanso: { forma: "sine", volumen: 0.4, notas: [{ hz: 330, s: 0.5 }] },

  // Rutina completa: tres notas que suben, más largas
  fin: { forma: "triangle", volumen: 0.35, notas: [{ hz: 523, s: 0.3 }, { hz: 659, s: 0.3 }, { hz: 784, s: 0.55 }] }
};

// Silencio entre un sonido y el siguiente, para que no se pisen (segundos)
const SILENCIO_ENTRE_SONIDOS = 0.06;
// Silencio entre notas de un mismo sonido (segundos)
const SILENCIO_ENTRE_NOTAS = 0.02;


// ---------- Motor de sonido (Web Audio API) ----------
// Pone los sonidos en fila: si uno está sonando, el siguiente espera a que termine.
const Sonido = (function () {
  let ctx = null;          // el "parlante" de la página
  let salida = null;       // volumen general; todo pasa por aquí
  let libreDesde = 0;      // momento (en el reloj del audio) en que la fila queda libre
  const activos = new Set(); // notas sonando o en espera

  // Se llama dentro de un toque: crea o despierta el audio (iOS lo exige).
  function preparar() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx || ctx.state === "closed") {
      ctx = new AC();
      salida = ctx.createGain();
      salida.connect(ctx.destination);
      libreDesde = 0;
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    // Un silencio de una muestra: es lo que desbloquea el audio en iOS
    const buffer = ctx.createBuffer(1, 1, 22050);
    const fuente = ctx.createBufferSource();
    fuente.buffer = buffer;
    fuente.connect(ctx.destination);
    fuente.start(0);
  }

  function tocar(nombre) {
    const def = SONIDOS[nombre];
    if (!def || !ctx || ctx.state === "closed") return;
    let t = Math.max(ctx.currentTime + 0.01, libreDesde);
    for (const n of def.notas) {
      nota(def, n, t);
      t += n.s + SILENCIO_ENTRE_NOTAS;
    }
    libreDesde = t + SILENCIO_ENTRE_SONIDOS;
  }

  function nota(def, n, t) {
    const osc = ctx.createOscillator();
    const gan = ctx.createGain();
    osc.type = def.forma;
    osc.frequency.value = n.hz;
    gan.gain.setValueAtTime(0.0001, t);
    gan.gain.exponentialRampToValueAtTime(def.volumen, t + 0.01);
    gan.gain.setValueAtTime(def.volumen, t + Math.max(0.01, n.s - 0.04));
    gan.gain.exponentialRampToValueAtTime(0.0001, t + n.s);
    osc.connect(gan).connect(salida);
    osc.start(t);
    osc.stop(t + n.s + 0.02);
    const item = { osc, gan, inicio: t, fin: t + n.s };
    activos.add(item);
    osc.onended = () => quitar(item);
  }

  function quitar(item) {
    item.osc.onended = null;
    try { item.osc.stop(); } catch (e) { /* ya estaba detenida */ }
    item.osc.disconnect();
    item.gan.disconnect();
    activos.delete(item);
  }

  // Borra lo que estaba en fila y aún no empezaba (al tocar Siguiente/Atrás rápido).
  function cancelarPendientes() {
    if (!ctx) return;
    const ahora = ctx.currentTime;
    let ultimoFin = ahora;
    for (const item of [...activos]) {
      if (item.inicio > ahora + 0.005) quitar(item);
      else ultimoFin = Math.max(ultimoFin, item.fin);
    }
    libreDesde = ultimoFin + SILENCIO_ENTRE_SONIDOS;
  }

  // Corta en seco todo lo que suena o está en fila.
  function silenciar() {
    for (const item of [...activos]) quitar(item);
    libreDesde = 0;
  }

  // Silencia y pone el audio en pausa (cuando la página se oculta).
  function suspender() {
    silenciar();
    if (ctx && ctx.state === "running") ctx.suspend().catch(() => {});
  }

  // Silencia y apaga el audio del todo (cuando la página se cierra).
  function cerrar() {
    silenciar();
    if (ctx && ctx.state !== "closed") ctx.close().catch(() => {});
    ctx = null;
    salida = null;
  }

  // Para revisar en pruebas cuántas notas hay sonando o en fila.
  const pendientes = () => activos.size;

  return { preparar, tocar, cancelarPendientes, silenciar, suspender, cerrar, pendientes };
})();
