# Front: eventos.top

SPA en Vue 3 (`<script setup>`, JavaScript), Vite, Bootstrap 5 y Vue Router con historial por hash (`#/ruta`).

## Variables de entorno

Se leen desde `front/.env` (copiar de `.env.example`). Vite las expone con prefijo `VITE_`.

| Variable | Default en código | Descripción |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:3000` | Base del back. El cliente HTTP usa `${VITE_API_BASE_URL}/api` (`src/services/api.js`) |
| `VITE_SSO_BASE_URL` | `https://auth.greenborn.com.ar` | Servicio SSO (`src/services/sso.js`) |

Las variables se leen en tiempo de build: cambiarlas requiere reiniciar `npm run dev` o volver a compilar.

## Rutas

| Ruta | Nombre | Acceso | Vista | Descripción |
|---|---|---|---|---|
| `#/` | `home` | Público | `HomeView.vue` | Landing: explica la plataforma y lleva a crear evento o iniciar sesión |
| `#/login-redirect` | `login-redirect` | Público | `LoginRedirectView.vue` | Procesa el retorno del SSO (`SsoCallback`) |
| `#/mis-eventos` | `mis-eventos` | Sesión | `MisEventosView.vue` | Eventos que organizo e invitaciones recibidas |
| `#/eventos/nuevo` | `crear-evento` | Sesión | `CrearEventoView.vue` | Formulario de alta de evento, con selector de punto en mapa opcional |
| `#/eventos/:id` | `evento-gestion` | Sesión | `EventoGestionView.vue` | Detalle del evento, invitaciones (organizador), respuesta a invitación (asistente), mapa y galería |
| `#/restringida` | `restringida` | Público | `RestringidaView.vue` | Pantalla de "zona de usuarios" con botón de login |

Control de acceso (`src/router/index.js`): las rutas con `meta.requiereSesion` solo verifican que exista `eventos_top_bearer_token` en `localStorage`. Si no existe, se redirige a `#/restringida?destino=<ruta>`. No se valida el token contra el servidor en la guarda. La validación real la hace el back en cada request, y un 401 limpia la sesión local (interceptor de `api.js`).

`App.vue` contiene la barra de navegación (inicio, mis eventos, crear evento, iniciar o cerrar sesión), el `ModalContainer` y el pie.

## Flujo de login SSO

1. El usuario pulsa "Iniciar sesión" (barra superior, Inicio o Restringida). Se llama a `sso.login()` del paquete, que redirige al SSO (`VITE_SSO_BASE_URL`) para el login con Google.
2. Al volver, la app entra en `#/login-redirect`. `SsoCallback` intercambia el resultado del SSO por el bearer token y lo guarda.
3. Si había una ruta guardada (`eventos_top_redirect_url`), `SsoCallback` navega a ella; si no, a `#/mis-eventos`.

Claves de `localStorage` (definidas en `src/services/api.js` y pasadas a `installSso` en `src/services/sso.js`):

| Clave | Contenido |
|---|---|
| `eventos_top_bearer_token` | Token de sesión (JWT); se actualiza si el back envía `X-New-Token` |
| `eventos_top_unique_id` | Identificador de la sesión SSO |
| `eventos_top_user` | Datos del usuario |
| `eventos_top_redirect_url` | Ruta a la que volver después del login |

Cada request protegido (interceptor de `src/services/api.js`):
- Envía `Authorization: Bearer <token>` si existe el token.
- Envía `unique_id` como query string si existe el identificador. Esto se hace en todas las requests de `http`, también las públicas, si la clave está presente.

Al recibir 401 con token guardado, se borran `eventos_top_bearer_token` y `eventos_top_user`.

Nota: el flujo completo en navegador no está verificado (ver `README.md` raíz, sección "Estado y pendientes").

## Componentes

### Greenborn

| Paquete | Dónde se usa | Para qué |
|---|---|---|
| `@greenborn/vue-greenborn-sso-front` | `src/services/sso.js` (`installSso`, `useSsoAuth`), `LoginRedirectView.vue` (`SsoCallback`), `App.vue` y vistas (vía `useSsoAuth`) | Login con Google, callback, estado de sesión, logout |
| `@greenborn/vue-greenborn-modal-manager` | `App.vue` (`ModalContainer`) | Contenedor de modales; requerido por el selector de mapa |
| `@greenborn/vue-greenborn-map-selector` | `CrearEventoView.vue` (`useMapSelector`) | Modal con mapa Leaflet para elegir lat/lng del evento |
| `@greenborn/vue-greenborn-map-viewer` | `components/MapaEvento.vue` (`MapViewerComponent`) | Muestra el punto del evento en un mapa (solo si tiene lat/lng) |
| `@greenborn/vue-greenborn-galeria-image` | `components/GaleriaFotos.vue` (`GaleriaGrid`) | Grilla de la galería privada |

Los CSS de los paquetes se importan en `main.js` (modal, mapa) y en `GaleriaFotos.vue` (galería).

Documentación de cada paquete: en sus repositorios de Greenborn; no se copia aquí.

### Propios

| Componente | Uso |
|---|---|
| `components/EstadoBadge.vue` | Badge de estado (`pendiente`, `aceptada`, `cancelada`) en listados |
| `components/GaleriaFotos.vue` | Galería del evento: carga fotos con `GET .../fotos`, descarga cada imagen como blob autenticado, sube (`Subir foto`) y abre el visor |
| `components/VisorFotos.vue` | Visor a pantalla completa: deslizar, anterior/siguiente, descargar y borrar (autor u organizador). Reemplaza a `GaleriaLightbox`, que no permite avanzar de foto |
| `components/MapaEvento.vue` | Mapa del evento con «Cómo llegar». En pantallas táctiles se activa con un botón para no trabar el scroll |

## Scripts

| Comando | Acción |
|---|---|
| `npm run dev` | Servidor Vite (puerto 5173 por defecto) |
| `npm run build` | Build en `dist/` |
| `npm run preview` | Sirve `dist/` localmente |
| `python3 scripts/auditoria-movil.py --salida <carpeta>` | Auditoría de usabilidad móvil con la API simulada (ver `documentos/usabilidad_movil.md`). Requiere un servidor levantado y Playwright para Python |
