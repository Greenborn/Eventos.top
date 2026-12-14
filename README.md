# eventos.top

Plataforma para crear eventos, publicarlos y compartir entradas. Los usuarios inician sesión con el SSO de Greenborn. Cualquier usuario con sesión puede crear eventos; el organizador invita personas por email, y los asistentes con invitación aceptada acceden a una galería privada de fotos por evento.

## Estructura

```
Eventos.top/
├── documentos/          Especificaciones de negocio y técnicas (fuente de requisitos)
├── back/                API Express + Knex/MariaDB  (ver back/README.md)
│   ├── migrations/      Migraciones de base de datos
│   ├── src/             server.js, routes/, permisos.js, sso.js, db.js
│   └── storage/         Fotos subidas (privado, ignorado por git)
└── front/               SPA Vue 3 + Vite + Bootstrap 5  (ver front/README.md)
    └── src/             router/, views/, components/, services/
```

## Requisitos

- Node.js 22 o superior.
- MariaDB (o MySQL compatible) con una base creada para el proyecto.
- Una cuenta de acceso al SSO de Greenborn (`https://auth.greenborn.com.ar`) para iniciar sesión.
- La tabla `user` debe existir en la base antes de correr las migraciones (las migraciones la referencian con claves foráneas; el proyecto no la crea).

## Puesta en marcha

1. Instalar dependencias:

   ```bash
   cd back && npm install
   cd ../front && npm install
   ```

2. Crear el archivo de configuración del back y completarlo (ver tabla en `back/README.md`):

   ```bash
   cd back && cp .env.example .env
   ```

3. Crear el archivo de configuración del front (ver `front/README.md`):

   ```bash
   cd front && cp .env.example .env
   ```

4. Aplicar las migraciones (desde `back`):

   ```bash
   npm run migrate
   ```

5. Levantar el back (desde `back`, puerto 3000 por defecto):

   ```bash
   npm run dev
   ```

6. Levantar el front (desde `front`, Vite, puerto 5173 por defecto):

   ```bash
   npm run dev
   ```

7. Abrir `http://localhost:5173`. El origen del front debe estar incluido en `CORS_ORIGIN` del back.

Scripts disponibles:

| Carpeta | Script | Acción |
|---|---|---|
| back | `npm run dev` | Servidor con recarga (`node --watch src/server.js`) |
| back | `npm start` | Servidor sin recarga |
| back | `npm run migrate` | `knex migrate:latest` |
| front | `npm run dev` | Servidor de desarrollo Vite |
| front | `npm run build` | Build de producción en `front/dist` |
| front | `npm run preview` | Sirve el build generado |

## Documentación

- [back/README.md](back/README.md): variables de entorno, migraciones, endpoints, permisos, fotos y límites.
- [front/README.md](front/README.md): variables de entorno, rutas, flujo de login SSO y componentes.
- [documentos/](documentos/): especificaciones de negocio (`definiciones_1.md`) y técnicas (`front.md`, `back.md`).

## Decisiones técnicas

- **Autenticación:** se usa el SSO de Greenborn en ambos lados (`@greenborn/express-greenborn-sso-back` y `@greenborn/vue-greenborn-sso-front`). Las claves de sesión en `localStorage` llevan el prefijo `eventos_top_`.
- **Galería: visor de Greenborn, backend propio.** Para mostrar las fotos se usa `@greenborn/vue-greenborn-galeria-image` (grilla y lightbox). No se usa `@greenborn/express-greenborn-galeria-image` como backend porque no cumple los requisitos de privacidad: sus archivos se sirven sin autenticación y su listado no se filtra por evento. Tampoco guarda el autor de cada foto, necesario para que cada asistente borre solo las suyas. Por eso la subida, el borrado y los permisos los resuelve la API de `back/`, y las imágenes llegan al visor como blob URLs autenticados.
- **Mapas:** el selector y el visor de Greenborn. El selector necesita `@greenborn/vue-greenborn-modal-manager`, que se monta una sola vez en `App.vue`.
- **Permisos:** se resuelven en `back/src/permisos.js` a partir de la tabla `events` y de `event_invitations`, no con los permisos RBAC del paquete SSO (el proyecto usa el modo legacy de `role_id`).

## Estado y pendientes

### Implementado

- Autenticación SSO (paquetes `@greenborn/express-greenborn-sso-back` y `@greenborn/vue-greenborn-sso-front`), con rutas `/login-redirect` y `/restringida`.
- Alta de eventos (`POST /api/eventos`), con validación de título, fecha de inicio, estado, precio y coordenadas opcionales.
- Listado público de eventos publicados y consulta pública por slug.
- Vistas de organizador: mis eventos, gestión del evento, invitación de asistentes por email.
- Invitaciones: el asistente lista, acepta o cancela las suyas.
- Galería privada por evento: subida (jpg, png, webp, gif hasta 10 MB), listado, visualización con el visor `@greenborn/vue-greenborn-galeria-image` y borrado (autor u organizador).
- Ubicación del evento: selección de punto en mapa al crear (`@greenborn/vue-greenborn-map-selector`) y visualización en la gestión (`@greenborn/vue-greenborn-map-viewer`).
- Migraciones: creación de `events`, `event_invitations`, `event_photos` y columnas `lat`/`lng`.

### No verificado todavía

- **Migraciones contra MariaDB**: los archivos están escritos, pero no se comprobó su ejecución real (`npm run migrate`) ni el esquema resultante. Tampoco se verificó la existencia previa de la tabla `user`.
- **Flujo completo de login en navegador**: no se probó el ciclo login con Google, retorno a `/login-redirect`, persistencia de claves `eventos_top_*` y renovación de sesión.
- **Mapa en navegador**: ni el selector (`useMapSelector` en "Crear evento") ni el visor (`MapViewerComponent` en gestión) se probaron visualmente.
- **Validación lat/lng por HTTP con token**: la validación está en el código de `POST /api/eventos`, pero no se probó con una request autenticada real.
- **Galería**: los componentes de `@greenborn/vue-greenborn-galeria-image` solo se comprobaron con el build (`vite build`), no con fotos reales en navegador.

### Observaciones del código (sin corregir)

- Invitados con estado `pendiente` ven el botón "Aceptar" en "Mis eventos" y el enlace a la gestión, pero `GET /api/eventos/gestion/:id` devuelve 403 si la invitación no está aceptada. Lo mismo ocurre tras cancelar.
- `GET /api/eventos/:slug` no es usado por el front: no hay vista pública de evento ni listado en Inicio.
- Los eventos se crean con estado `publicado` por defecto, sin paso de borrador desde la UI.
- `fecha_fin` no se valida contra `fecha_inicio`.
- En `POST /api/eventos/:id/fotos`, el tipo y el tamaño del archivo se validan antes de comprobar permisos sobre el evento.
