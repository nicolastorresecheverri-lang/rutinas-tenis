// Imágenes animadas de los ejercicios: una figura de palitos dibujada en SVG.
//
// ─────────────────────────────────────────────────────────────────────────────
// CÓMO SE DESCRIBE UNA POSE (todos los ángulos en grados)
//
//   tronco:  0 = de pie derecho. Positivo = se inclina hacia la derecha de la imagen
//            (hacia adelante en vista lateral). 90 = acostado boca abajo, cabeza a la
//            derecha. -90 = acostado boca arriba, cabeza a la izquierda.
//   cabeza:  inclinación extra de la cabeza respecto al tronco (casi siempre 0).
//
//   brazoIzq, brazoDer:    [brazo, antebrazo]  (y opcional un tercero: mano)
//   piernaIzq, piernaDer:  [muslo, pierna]
//            Cada número es hacia dónde apunta ese tramo: 0 = hacia abajo,
//            90 = hacia la derecha, -90 = hacia la izquierda, 180 = hacia arriba.
//            Un tramo puede ser [ángulo, largo]: largo 1 = normal, 0.3 = se ve corto
//            (apunta hacia ti), y negativo = apunta al lado contrario.
//
//   x:       mover la figura a los lados (para pasos, zancadas, etc.).
//   elevar:  levantarla del suelo (para saltos).
//
// En vista "lateral" la figura mira a la derecha: "Der" es el lado cercano (se ve
// más fuerte) e "Izq" el lado lejano (se ve más tenue). En vista "frontal", Izq y Der
// son los lados izquierdo y derecho de la imagen.
//
// La figura se apoya sola en el suelo y se centra sola: no hay que calcular alturas.
// Las partes que cambian entre las dos poses se pintan de naranja automáticamente.
// Para que un giro vaya por el camino correcto, usa ángulos seguidos: de 150 a 200,
// no de 150 a -160.
//
// Opciones de cada imagen:
//   vista:     "lateral" o "frontal"
//   duracion:  segundos que tarda ida y vuelta (por defecto 2.6)
//   bucle:     "giro" = da vueltas completas (la pose final es la inicial + 360)
//   pared:     "frente" o "atras" = dibuja una pared o reja junto a las manos
//   bandas:    [{ mano: "Der", ancla: [x, y] }] = banda elástica desde la mano hasta
//              un punto fijo (x, y medidos desde la cadera de pie; y negativo = arriba)
//   resaltar:  ["tronco", "piernaDer", ...] = pintar de naranja aunque no se mueva
//   trazo:     "Der" o "Izq" = dibuja en línea punteada el camino que hace esa mano
// ─────────────────────────────────────────────────────────────────────────────

// Posturas base para no repetir
const DE_PIE_LADO = { tronco: 0, brazoIzq: [-4, -4], brazoDer: [4, 4], piernaIzq: [-2, -2], piernaDer: [2, 2] };
const DE_PIE_FRENTE = { tronco: 0, brazoIzq: [-12, -6], brazoDer: [12, 6], piernaIzq: [-6, -4], piernaDer: [6, 4] };

const IMAGENES = {
  // ── ANTES ────────────────────────────────────────────────────────────────
  "trote-suave": {
    vista: "lateral", duracion: 1.1,
    poses: [
      { tronco: 8, brazoIzq: [35, 125], brazoDer: [-35, 55], piernaIzq: [-25, -80], piernaDer: [40, -5] },
      { tronco: 8, brazoIzq: [-35, 55], brazoDer: [35, 125], piernaIzq: [40, -5], piernaDer: [-25, -80] }
    ]
  },
  "circulos-brazos": {
    vista: "lateral", duracion: 2.4, bucle: "giro", trazo: "Der",
    poses: [
      { ...DE_PIE_LADO, brazoIzq: [150, 150], brazoDer: [150, 150] },
      { ...DE_PIE_LADO, brazoIzq: [510, 510], brazoDer: [510, 510] }
    ]
  },
  "rotaciones-tronco": {
    vista: "frontal", duracion: 2.2,
    poses: [
      { tronco: 4, brazoIzq: [70, 95], brazoDer: [115, 100], piernaIzq: [-14, -14], piernaDer: [14, 14] },
      { tronco: -4, brazoIzq: [-115, -100], brazoDer: [-70, -95], piernaIzq: [-14, -14], piernaDer: [14, 14] }
    ]
  },
  "balanceo-piernas": {
    vista: "lateral", duracion: 1.6, pared: "atras",
    poses: [
      { tronco: -4, brazoIzq: [-60, -60], brazoDer: [25, 45], piernaIzq: [0, 0], piernaDer: [55, 50] },
      { tronco: 4, brazoIzq: [-60, -60], brazoDer: [25, 45], piernaIzq: [0, 0], piernaDer: [-35, -30] }
    ]
  },
  "zancadas-giro": {
    vista: "lateral", duracion: 2.2,
    poses: [
      { ...DE_PIE_LADO },
      { tronco: 0, x: 6, brazoIzq: [70, 110], brazoDer: [40, 100], piernaIzq: [-18, -100], piernaDer: [85, 0] }
    ]
  },
  "gusano": {
    vista: "lateral", duracion: 3,
    poses: [
      { tronco: 120, brazoIzq: [44, 44], brazoDer: [44, 44], piernaIzq: [0, 0], piernaDer: [0, 0] },
      { tronco: 64, x: 32, brazoIzq: [0, 0], brazoDer: [0, 0], piernaIzq: [-64, -64], piernaDer: [-64, -64] }
    ]
  },
  "pasos-laterales": {
    vista: "frontal", duracion: 1,
    poses: [
      { tronco: 0, x: -5, brazoIzq: [-18, [25, 0.45]], brazoDer: [18, [-25, 0.45]], piernaIzq: [-28, -12], piernaDer: [28, 12] },
      { tronco: 0, x: 5, brazoIzq: [-18, [25, 0.45]], brazoDer: [18, [-25, 0.45]], piernaIzq: [-10, -4], piernaDer: [10, 4] }
    ]
  },
  "sentadillas": {
    vista: "lateral", duracion: 2,
    poses: [
      { tronco: 0, brazoIzq: [70, 75], brazoDer: [70, 75], piernaIzq: [-2, -2], piernaDer: [2, 2] },
      { tronco: 35, brazoIzq: [85, 88], brazoDer: [85, 88], piernaIzq: [78, -20], piernaDer: [80, -22] }
    ]
  },
  "saltos-cortos": {
    vista: "lateral", duracion: 0.8,
    poses: [
      { tronco: 6, brazoIzq: [-15, 20], brazoDer: [-10, 25], piernaIzq: [28, -14], piernaDer: [30, -16] },
      { tronco: 2, elevar: 12, brazoIzq: [10, 30], brazoDer: [15, 35], piernaIzq: [2, -6], piernaDer: [4, -8] }
    ]
  },
  "arranques-rapidos": {
    vista: "lateral", duracion: 1.4,
    poses: [
      { tronco: 50, x: -6, brazoIzq: [60, 110], brazoDer: [-40, 10], piernaIzq: [-20, -60], piernaDer: [75, -30] },
      { tronco: 20, x: 8, brazoIzq: [-40, 40], brazoDer: [60, 130], piernaIzq: [70, -10], piernaDer: [-30, -90] }
    ]
  },
  "split-steps": {
    vista: "frontal", duracion: 1.2,
    poses: [
      { tronco: 0, elevar: 12, brazoIzq: [-18, [25, 0.45]], brazoDer: [18, [-25, 0.45]], piernaIzq: [-6, -4], piernaDer: [6, 4] },
      { tronco: 0, brazoIzq: [-22, [25, 0.45]], brazoDer: [22, [-25, 0.45]], piernaIzq: [-24, -14], piernaDer: [24, 14] }
    ]
  },

  // ── DESPUÉS ──────────────────────────────────────────────────────────────
  "caminata-suave": {
    vista: "lateral", duracion: 1.4,
    poses: [
      { tronco: 3, brazoIzq: [15, 30], brazoDer: [-15, -5], piernaIzq: [-20, -30], piernaDer: [25, 15] },
      { tronco: 3, brazoIzq: [-15, -5], brazoDer: [15, 30], piernaIzq: [25, 15], piernaDer: [-20, -30] }
    ]
  },
  "respiracion": {
    vista: "frontal", duracion: 4,
    poses: [
      { ...DE_PIE_FRENTE, brazoIzq: [-10, -6], brazoDer: [10, 6] },
      { ...DE_PIE_FRENTE, brazoIzq: [-50, -60], brazoDer: [50, 60] }
    ]
  },
  "pantorrillas": {
    vista: "lateral", duracion: 3, pared: "frente",
    poses: [
      { tronco: 15, brazoIzq: [80, 80], brazoDer: [80, 80], piernaIzq: [-2, -2], piernaDer: [2, 2] },
      { tronco: 22, brazoIzq: [80, 85], brazoDer: [80, 85], piernaIzq: [-22, -22], piernaDer: [30, -5] }
    ]
  },
  "cuadriceps": {
    vista: "lateral", duracion: 3,
    poses: [
      { ...DE_PIE_LADO, brazoIzq: [10, 10] },
      { tronco: 0, brazoIzq: [40, 60], brazoDer: [-14, -14], piernaIzq: [-2, -2], piernaDer: [0, -155] }
    ]
  },
  "isquiotibiales": {
    vista: "lateral", duracion: 3,
    poses: [
      { tronco: 0, brazoIzq: [10, 10], brazoDer: [10, 10], piernaIzq: [25, -25], piernaDer: [30, 30] },
      { tronco: 45, brazoIzq: [30, 30], brazoDer: [30, 30], piernaIzq: [30, -30], piernaDer: [30, 30] }
    ]
  },
  "flexor-cadera": {
    vista: "lateral", duracion: 3,
    poses: [
      { tronco: 0, brazoIzq: [30, 50], brazoDer: [30, 50], piernaIzq: [-20, -90], piernaDer: [90, 0] },
      { tronco: -5, x: 4, brazoIzq: [40, 60], brazoDer: [40, 60], piernaIzq: [-35, -95], piernaDer: [100, -5] }
    ]
  },
  "rodillas-pecho": {
    vista: "lateral", duracion: 3,
    poses: [
      { tronco: -90, brazoIzq: [90, 90], brazoDer: [90, 90], piernaIzq: [148, 32], piernaDer: [150, 30] },
      { tronco: -90, brazoIzq: [125, 125], brazoDer: [125, 125], piernaIzq: [198, 97], piernaDer: [200, 95] }
    ]
  },
  "pecho-pared": {
    vista: "lateral", duracion: 3, pared: "atras",
    poses: [
      { ...DE_PIE_LADO, brazoDer: [-90, 180] },
      { ...DE_PIE_LADO, tronco: 8, brazoDer: [-100, 200], piernaIzq: [-8, -8], piernaDer: [8, 8] }
    ]
  },
  "hombro-cruzado": {
    vista: "frontal", duracion: 3,
    poses: [
      { ...DE_PIE_FRENTE },
      { ...DE_PIE_FRENTE, brazoIzq: [30, -150], brazoDer: [-80, -80] }
    ]
  },
  "antebrazo-muneca": {
    vista: "lateral", duracion: 2.6,
    poses: [
      { ...DE_PIE_LADO, brazoIzq: [100, 104], brazoDer: [90, 90, 180] },
      { ...DE_PIE_LADO, brazoIzq: [80, 76], brazoDer: [90, 90, 0] }
    ]
  },

  // ── HOMBRO Y CORE ────────────────────────────────────────────────────────
  "rotacion-externa": {
    vista: "frontal", duracion: 2.4,
    bandas: [{ mano: "Der", ancla: [-34, -15] }],
    poses: [
      { ...DE_PIE_FRENTE, brazoDer: [0, [90, -0.9]] },
      { ...DE_PIE_FRENTE, brazoDer: [0, [90, 1]] }
    ]
  },
  "remo-banda": {
    vista: "lateral", duracion: 2.4,
    bandas: [{ mano: "Der", ancla: [48, -24] }, { mano: "Izq", ancla: [48, -24] }],
    poses: [
      { tronco: 0, brazoIzq: [83, 86], brazoDer: [85, 88], piernaIzq: [-3, -3], piernaDer: [3, 3] },
      { tronco: 0, brazoIzq: [-47, 83], brazoDer: [-45, 85], piernaIzq: [-3, -3], piernaDer: [3, 3] }
    ]
  },
  "plancha": {
    vista: "lateral", duracion: 3,
    poses: [
      { tronco: 92, brazoIzq: [0, 90], brazoDer: [0, 90], piernaIzq: [-30, -90], piernaDer: [-30, -90] },
      { tronco: 77, brazoIzq: [0, 90], brazoDer: [0, 90], piernaIzq: [-77, -77], piernaDer: [-77, -77] }
    ]
  },
  "plancha-lateral": {
    vista: "lateral", duracion: 3,
    poses: [
      { tronco: 60, brazoIzq: [-60, -30], brazoDer: [0, [90, 0.35]], piernaIzq: [-90, -90], piernaDer: [-90, -90] },
      { tronco: 77, brazoIzq: [180, 180], brazoDer: [0, [90, 0.35]], piernaIzq: [-77, -77], piernaDer: [-77, -77] }
    ]
  },
  "puente-gluteo": {
    vista: "lateral", duracion: 2.6,
    poses: [
      { tronco: -90, brazoIzq: [90, 90], brazoDer: [90, 90], piernaIzq: [148, 32], piernaDer: [150, 30] },
      { tronco: -110, brazoIzq: [92, 92], brazoDer: [92, 92], piernaIzq: [108, 22], piernaDer: [110, 20] }
    ]
  }
};


// ─────────────────────────────────────────────────────────────────────────────
// MOTOR DE DIBUJO (normalmente no hace falta tocarlo)
// ─────────────────────────────────────────────────────────────────────────────
const Figura = (function () {
  const NS = "http://www.w3.org/2000/svg";

  // Medidas del cuerpo (en unidades del dibujo)
  const LARGO = { tronco: 30, cuello: 8, brazo: [15, 14, 7], pierna: [18, 18, 6] };
  const RADIO_CABEZA = 6;
  const MEDIO_HOMBROS = 7;   // solo en vista frontal
  const MEDIO_CADERAS = 4;   // solo en vista frontal
  const ALTO_PARED = 70;

  // Encuadre dentro del cuadro de 100 x 100
  const SUELO = 92, ANCHO_UTIL = 86, ALTO_UTIL = 84, ESCALA_MAX = 1.1;
  const CUADROS = 14;        // pasos intermedios entre las dos poses
  const CUADROS_GIRO = 36;

  const EXTREMIDADES = ["brazoIzq", "brazoDer", "piernaIzq", "piernaDer"];
  const rad = (g) => (g * Math.PI) / 180;
  const haciaAbajo = (g) => [Math.sin(rad(g)), Math.cos(rad(g))];
  const haciaArriba = (g) => [Math.sin(rad(g)), -Math.cos(rad(g))];
  const mover = (p, d, largo) => [p[0] + d[0] * largo, p[1] + d[1] * largo];

  // Rellena lo que falta y deja cada tramo como { a: ángulo, l: largo }
  function normalizar(pose) {
    const p = { tronco: 0, cabeza: 0, x: 0, elevar: 0, ...pose };
    for (const ext of EXTREMIDADES) {
      const tramos = pose[ext] || [0, 0];
      p[ext] = tramos.map((t) => (Array.isArray(t) ? { a: t[0], l: t[1] == null ? 1 : t[1] } : { a: t, l: 1 }));
    }
    return p;
  }

  function interpolar(p, q, s) {
    const mezcla = (a, b) => a + (b - a) * s;
    const r = {};
    for (const k of ["tronco", "cabeza", "x", "elevar"]) r[k] = mezcla(p[k], q[k]);
    for (const ext of EXTREMIDADES) {
      const n = Math.max(p[ext].length, q[ext].length);
      r[ext] = [];
      for (let i = 0; i < n; i++) {
        const a = p[ext][i] || p[ext][p[ext].length - 1];
        const b = q[ext][i] || q[ext][q[ext].length - 1];
        r[ext].push({ a: mezcla(a.a, b.a), l: mezcla(a.l, b.l) });
      }
    }
    return r;
  }

  // Calcula todos los puntos de una pose, ya apoyada en el suelo (suelo = y 0)
  function esqueleto(p, vista) {
    const frontal = vista === "frontal";
    const dirTronco = haciaArriba(p.tronco);
    const lado = [Math.cos(rad(p.tronco)), Math.sin(rad(p.tronco))];
    const cadera = [0, 0];
    const cuello = mover(cadera, dirTronco, LARGO.tronco);
    const cabeza = mover(cuello, haciaArriba(p.tronco + p.cabeza), LARGO.cuello);
    const origen = {
      brazoIzq: frontal ? mover(cuello, lado, -MEDIO_HOMBROS) : cuello,
      brazoDer: frontal ? mover(cuello, lado, MEDIO_HOMBROS) : cuello,
      piernaIzq: frontal ? mover(cadera, lado, -MEDIO_CADERAS) : cadera,
      piernaDer: frontal ? mover(cadera, lado, MEDIO_CADERAS) : cadera
    };

    const tramos = [];
    const puntas = {};
    for (const ext of EXTREMIDADES) {
      const largos = ext.startsWith("brazo") ? LARGO.brazo : LARGO.pierna;
      let desde = origen[ext];
      p[ext].forEach((t, i) => {
        const hasta = mover(desde, haciaAbajo(t.a), largos[i] * t.l);
        tramos.push({ id: ext + "." + i, ext, desde, hasta });
        desde = hasta;
      });
      puntas[ext] = desde;
    }
    tramos.push({ id: "tronco", ext: "tronco", desde: cadera, hasta: cuello });
    if (frontal) {
      tramos.push({ id: "hombros", ext: "tronco", desde: origen.brazoIzq, hasta: origen.brazoDer });
      tramos.push({ id: "caderas", ext: "tronco", desde: origen.piernaIzq, hasta: origen.piernaDer });
    }

    // Apoyo: el punto más bajo toca el suelo (la cabeza puede hundirse un poco al estar acostado)
    let masBajo = cabeza[1] + RADIO_CABEZA / 2;
    for (const t of tramos) masBajo = Math.max(masBajo, t.desde[1], t.hasta[1]);
    const dx = p.x, dy = -masBajo - p.elevar;
    const corrido = (q) => [q[0] + dx, q[1] + dy];
    return {
      tramos: tramos.map((t) => ({ ...t, desde: corrido(t.desde), hasta: corrido(t.hasta) })),
      cabeza: corrido(cabeza),
      manos: { Izq: corrido(puntas.brazoIzq), Der: corrido(puntas.brazoDer) },
      corrimiento: [dx, dy]
    };
  }

  // Qué partes cambian entre las dos poses (esas van en naranja)
  function partesQueSeMueven(def, a, b) {
    const mueve = new Set();
    const distinto = (x, y) => Math.abs(x - y) > 0.5;
    if (distinto(a.tronco, b.tronco)) ["tronco", "hombros", "caderas"].forEach((n) => mueve.add(n));
    if (distinto(a.cabeza, b.cabeza)) mueve.add("cabeza");
    for (const ext of EXTREMIDADES) {
      const n = Math.max(a[ext].length, b[ext].length);
      for (let i = 0; i < n; i++) {
        const ta = a[ext][i] || a[ext][a[ext].length - 1];
        const tb = b[ext][i] || b[ext][b[ext].length - 1];
        if (distinto(ta.a, tb.a) || Math.abs(ta.l - tb.l) > 0.01) mueve.add(ext + "." + i);
      }
    }
    for (const nombre of def.resaltar || []) {
      if (EXTREMIDADES.includes(nombre)) for (let i = 0; i < 3; i++) mueve.add(nombre + "." + i);
      else mueve.add(nombre);
      if (nombre === "tronco") { mueve.add("hombros"); mueve.add("caderas"); }
    }
    return mueve;
  }

  function nodo(tag, attrs) {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    return n;
  }

  // Agrega <animate> a un atributo si cambia a lo largo de los cuadros
  function animar(elemento, atributo, valores, duracion) {
    if (valores.every((v) => v === valores[0])) return;
    elemento.append(nodo("animate", {
      attributeName: atributo, values: valores.join(";"),
      dur: duracion + "s", repeatCount: "indefinite"
    }));
  }

  const reducirMovimiento = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Crea el SVG de un ejercicio. opciones.pose: 0 (inicio) o 1 (final) para una imagen
  // quieta; sin pose, se anima (salvo que el teléfono pida menos movimiento).
  function crear(id, opciones = {}) {
    const def = id && IMAGENES[id];
    if (!def || !def.poses || def.poses.length < 2) return null;

    const vista = def.vista || "lateral";
    const giro = def.bucle === "giro";
    const [a, b] = def.poses.map(normalizar);
    const mueve = partesQueSeMueven(def, a, b);

    // Cuadros intermedios: suaves en los extremos (o parejos si es un giro)
    const n = giro ? CUADROS_GIRO : CUADROS;
    const cuadros = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const s = giro ? t : (1 - Math.cos(Math.PI * t)) / 2;
      cuadros.push(esqueleto(interpolar(a, b, s), vista));
    }

    // Pared junto a las manos, y anclas de las bandas
    let paredX = null;
    if (def.pared) {
      const xs = cuadros.flatMap((c) => [c.manos.Izq[0], c.manos.Der[0]]);
      paredX = def.pared === "frente" ? Math.max(...xs) + 2.5 : Math.min(...xs) - 2.5;
    }
    const bandas = (def.bandas || []).map((bd) => {
      // El ancla se mide desde la cadera de la figura de pie (suelo a 36 unidades)
      return { mano: bd.mano, ancla: [bd.ancla[0], bd.ancla[1] - 36] };
    });

    // Encuadre: todo cabe en el cuadro, con la misma escala en todos los cuadros
    let minX = Infinity, maxX = -Infinity, minY = 0;
    const incluir = (x, y) => { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); };
    for (const c of cuadros) {
      for (const t of c.tramos) { incluir(...t.desde); incluir(...t.hasta); }
      incluir(c.cabeza[0] - RADIO_CABEZA, c.cabeza[1] - RADIO_CABEZA);
      incluir(c.cabeza[0] + RADIO_CABEZA, c.cabeza[1]);
    }
    if (paredX != null) incluir(paredX, 0);
    for (const bd of bandas) incluir(...bd.ancla);
    const escala = Math.min(ESCALA_MAX, ANCHO_UTIL / (maxX - minX || 1), ALTO_UTIL / (-minY || 1));
    const centro = (minX + maxX) / 2;
    const X = (x) => +(50 + (x - centro) * escala).toFixed(2);
    const Y = (y) => +(SUELO + y * escala).toFixed(2);

    // Qué cuadros se muestran
    const quieta = opciones.pose != null || opciones.animar === false || reducirMovimiento();
    let secuencia;
    if (quieta) {
      secuencia = [cuadros[opciones.pose === 0 ? 0 : n]];
    } else if (giro) {
      secuencia = cuadros;
    } else {
      // ida, pausa breve, vuelta, pausa breve
      const ida = cuadros;
      const vuelta = cuadros.slice(0, n).reverse();
      secuencia = [...ida, cuadros[n], cuadros[n], ...vuelta, cuadros[0], cuadros[0]];
    }
    const duracion = def.duracion || 2.6;

    const svg = nodo("svg", {
      viewBox: "0 0 100 100", class: "figura figura-" + vista,
      "aria-hidden": "true", focusable: "false"
    });

    // Suelo y pared
    svg.append(nodo("line", { class: "fig-suelo", x1: 6, y1: SUELO, x2: 94, y2: SUELO }));
    if (paredX != null) {
      svg.append(nodo("line", { class: "fig-pared", x1: X(paredX), y1: SUELO, x2: X(paredX), y2: Y(-ALTO_PARED) }));
    }

    // Camino de una mano (por ejemplo, el círculo de los brazos)
    if (def.trazo) {
      const puntos = cuadros.map((c) => X(c.manos[def.trazo][0]) + "," + Y(c.manos[def.trazo][1])).join(" ");
      svg.append(nodo("polyline", { class: "fig-trazo", points: puntos }));
    }

    // Orden de dibujo: lado lejano primero, lado cercano al final
    const orden = vista === "lateral"
      ? ["brazoIzq", "piernaIzq", "tronco", "cabeza", "piernaDer", "brazoDer"]
      : ["caderas", "tronco", "hombros", "cabeza", "piernaIzq", "piernaDer", "brazoIzq", "brazoDer"];

    const lineas = {};
    for (const grupo of orden) {
      if (grupo === "cabeza") {
        const c = nodo("circle", {
          class: "fig-cabeza" + (mueve.has("cabeza") ? " mueve" : ""),
          r: +(RADIO_CABEZA * escala).toFixed(2),
          cx: X(secuencia[0].cabeza[0]), cy: Y(secuencia[0].cabeza[1])
        });
        if (secuencia.length > 1) {
          animar(c, "cx", secuencia.map((f) => X(f.cabeza[0])), duracion);
          animar(c, "cy", secuencia.map((f) => Y(f.cabeza[1])), duracion);
        }
        svg.append(c);
        continue;
      }
      const ids = secuencia[0].tramos
        .filter((t) => (grupo === "tronco" || grupo === "hombros" || grupo === "caderas" ? t.id === grupo : t.ext === grupo))
        .map((t) => t.id);
      for (const tid of ids) {
        const lejos = vista === "lateral" && (grupo === "brazoIzq" || grupo === "piernaIzq");
        const clase = "fig-tramo" + (mueve.has(tid) ? " mueve" : "") + (lejos ? " lejos" : "") + (tid.endsWith(".2") ? " fig-mano" : "");
        const tramo = (f) => f.tramos.find((t) => t.id === tid);
        const p0 = tramo(secuencia[0]);
        const linea = nodo("line", { class: clase, x1: X(p0.desde[0]), y1: Y(p0.desde[1]), x2: X(p0.hasta[0]), y2: Y(p0.hasta[1]) });
        if (secuencia.length > 1) {
          animar(linea, "x1", secuencia.map((f) => X(tramo(f).desde[0])), duracion);
          animar(linea, "y1", secuencia.map((f) => Y(tramo(f).desde[1])), duracion);
          animar(linea, "x2", secuencia.map((f) => X(tramo(f).hasta[0])), duracion);
          animar(linea, "y2", secuencia.map((f) => Y(tramo(f).hasta[1])), duracion);
        }
        lineas[tid] = linea;
        svg.append(linea);
      }
    }

    // Bandas elásticas: una línea desde el ancla hasta la mano
    for (const bd of bandas) {
      const ax = X(bd.ancla[0]), ay = Y(bd.ancla[1]);
      const banda = nodo("line", {
        class: "fig-banda", x1: ax, y1: ay,
        x2: X(secuencia[0].manos[bd.mano][0]), y2: Y(secuencia[0].manos[bd.mano][1])
      });
      if (secuencia.length > 1) {
        animar(banda, "x2", secuencia.map((f) => X(f.manos[bd.mano][0])), duracion);
        animar(banda, "y2", secuencia.map((f) => Y(f.manos[bd.mano][1])), duracion);
      }
      svg.insertBefore(banda, svg.children[1] || null);
      svg.append(nodo("circle", { class: "fig-ancla", cx: ax, cy: ay, r: 2.4 }));
    }

    return svg;
  }

  return { crear, existe: (id) => !!(id && IMAGENES[id]) };
})();
