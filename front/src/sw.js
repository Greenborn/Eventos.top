import { precacheAndRoute } from 'workbox-precaching'
import { registerRoute } from 'workbox-routing'
import { NetworkFirst, NetworkOnly } from 'workbox-strategies'

precacheAndRoute(self.__WB_MANIFEST)

// Con injectManifest hay que manejar SKIP_WAITING a mano: lo envía el botón
// "Actualizar ahora" para que el SW nuevo tome el control.
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting()
})

// Las fotos privadas (/archivo) no se guardan: pesan mucho y crecerían sin límite.
registerRoute(
  ({ url }) => url.pathname.includes('/fotos/') && url.pathname.endsWith('/archivo'),
  new NetworkOnly(),
)

// La API siempre intenta red primero (no se sirven eventos viejos si hay conexión).
registerRoute(
  ({ url }) => url.pathname.startsWith('/api/'),
  new NetworkFirst({ cacheName: 'api-cache', networkTimeoutSeconds: 8 }),
)
