// Service worker: guarda la app en el teléfono para que funcione sin internet.
//
// IMPORTANTE: cada vez que cambies cualquier archivo de la app y la publiques,
// sube el número de VERSION (rutinas-v1 → rutinas-v2...). Así el teléfono
// detecta que hay algo nuevo y muestra el aviso "Hay una versión nueva".

const VERSION = "rutinas-v2";

// Todos los archivos de la app, con rutas relativas (sirve también en una subcarpeta)
const ARCHIVOS = [
  "./",
  "index.html",
  "styles.css",
  "data.js",
  "imagenes.js",
  "sonidos.js",
  "guiado.js",
  "pwa.js",
  "app.js",
  "manifest.webmanifest",
  "iconos/icono-192.png",
  "iconos/icono-512.png",
  "iconos/icono-maskable-512.png",
  "iconos/apple-touch-icon.png"
];

// Instalación: descarga y guarda todo. Si falta un archivo, la instalación falla
// y se queda la versión anterior (mejor que una app a medias).
self.addEventListener("install", (evento) => {
  evento.waitUntil(
    caches.open(VERSION).then((cache) => cache.addAll(ARCHIVOS.map((a) => new Request(a, { cache: "reload" }))))
  );
});

// Activación: borra las cachés de versiones anteriores.
self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((nombres) => Promise.all(
        nombres.filter((n) => n.startsWith("rutinas-") && n !== VERSION).map((n) => caches.delete(n))
      ))
      .then(() => self.clients.claim())
  );
});

// La página pide actualizar (el usuario tocó el aviso): la versión nueva toma el control.
self.addEventListener("message", (evento) => {
  if (evento.data && evento.data.tipo === "activar-version-nueva") self.skipWaiting();
});

// Cache-first: primero lo guardado; si no está, se pide a internet.
self.addEventListener("fetch", (evento) => {
  const pedido = evento.request;
  if (pedido.method !== "GET") return;
  if (new URL(pedido.url).origin !== self.location.origin) return;

  evento.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const guardado = await cache.match(pedido, { ignoreSearch: true });
      if (guardado) return guardado;
      // Abrir la app (navegación) sin internet: siempre devuelve la página principal
      if (pedido.mode === "navigate") {
        const pagina = await cache.match("index.html");
        try {
          return await fetch(pedido);
        } catch (e) {
          if (pagina) return pagina;
          throw e;
        }
      }
      return fetch(pedido);
    })
  );
});
