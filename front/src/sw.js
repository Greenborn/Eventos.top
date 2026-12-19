import { precacheAndRoute } from 'workbox-precaching'
import { registerRoute } from 'workbox-routing'
import { NetworkFirst } from 'workbox-strategies'

precacheAndRoute(self.__WB_MANIFEST)

// Con injectManifest hay que manejar SKIP_WAITING a mano: lo envía el botón
// "Actualizar ahora" para que el SW nuevo tome el control.
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting()
})

// La API siempre intenta red primero (no se sirven eventos viejos si hay conexión).
registerRoute(
  ({ url }) => url.pathname.startsWith('/api/'),
  new NetworkFirst({ cacheName: 'api-cache' }),
)
