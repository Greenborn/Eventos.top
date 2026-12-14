# Back: eventos.top API

API REST en Express 4 con Knex sobre MariaDB. La sesión se valida con el paquete `@greenborn/express-greenborn-sso-back`. Requiere Node.js 22 o superior.

## Variables de entorno

Se leen desde `back/.env` (copiar de `.env.example`).

| Variable | Default | Descripción |
|---|---|---|
| `SERVICE_PORT` | `3000` | Puerto de escucha |
| `DB_HOST` | `localhost` | Host de MariaDB |
| `DB_PORT` | `3306` | Puerto de MariaDB |
| `DB_NAME` | (vacío) | Nombre de la base |
| `DB_USER` | (vacío) | Usuario de la base |
| `DB_PASSWORD` | (vacío) | Contraseña de la base |
| `URL_AUTH_SERVICE` | `https://auth.greenborn.com.ar` | Servicio SSO (`src/sso.js`) |
| `SSO_ROLE_MAP` | `{}` | Mapa de roles SSO: `{"email": role_id}` o `{"*@dominio": role_id}` |
| `CORS_ORIGIN` | (vacío) | Orígenes permitidos del front, separados por coma (ej. `http://localhost:5173`) |

Notas:
- `db.js` y `knexfile.js` leen `DB_*`. `knexfile.js` se usa solo para las migraciones.
- `server.js` y `sso.js` leen las demás variables.
- `CORS_ORIGIN` vacío significa que no se devuelven cabeceras CORS.

## Migraciones

Se ejecutan en este orden con `npm run migrate` (desde `back/`, `knex migrate:latest`):

| Orden | Archivo | Qué hace |
|---|---|---|
| 1 | `20260101000000_create_events.js` | Crea `events` |
| 2 | `20260102000000_create_invitaciones_y_fotos.js` | Crea `event_invitations` y `event_photos` |
| 3 | `20260103000000_add_lat_lng_events.js` | Agrega `lat` y `lng` (decimal 10,7, nullable) a `events` |

Requisito previo: la tabla `user` (referenciada por `id_organizador` y `user_id`) debe existir. Las migraciones no la crean.

## Endpoints

Acceso:
- **Público**: sin token.
- **Sesión SSO**: header `Authorization: Bearer <token>` (y `unique_id` en query, como envía el front).
- **Organizador**: sesión y `id_organizador` igual al usuario.
- **Asistente**: sesión y una invitación con `estado = aceptada` para el email del usuario.

Los errores de autenticación (401 sin token, 403 usuario suspendido, 429 por rate limit) los devuelve el paquete SSO.

### Generales

| Método | Ruta | Acceso | Descripción | Body / errores |
|---|---|---|---|---|
| GET | `/api/health` | Público | Estado del servicio | Respuesta `{ "status": "ok" }` |

### Sesión SSO (`/api/user`, montado desde el paquete)

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| GET | `/api/user/me` | Sesión SSO | Usuario autenticado |
| GET | `/api/user/sso-profile` | Token (rate limit) | Perfil SSO y registro local |
| POST | `/api/user/register` | Token (rate limit) | Registro de usuario local |
| POST | `/api/user/logout` | Sesión SSO | Cierre de sesión |
| GET | `/api/user/preferencias` | Sesión SSO | Preferencias del usuario |

Para body y respuestas de `sso-profile` y `register`, ver el README de `@greenborn/express-greenborn-sso-back`.

### Eventos (`/api/eventos`)

| Método | Ruta | Acceso | Descripción | Body / errores principales |
|---|---|---|---|---|
| GET | `/api/eventos` | Público | Eventos `publicado` con `fecha_inicio` futura (máx. 100, orden ascendente) | Sin body |
| GET | `/api/eventos/:slug` | Público | Detalle por slug. No devuelve eventos en `borrador` | 404 si no existe |
| GET | `/api/eventos/mios` | Sesión SSO | Eventos donde el usuario es organizador | Sin body |
| GET | `/api/eventos/invitaciones/mias` | Sesión SSO | Invitaciones del usuario (por su email) con datos del evento | Sin body |
| PATCH | `/api/eventos/invitaciones/:invitacionId` | Sesión SSO (dueño de la invitación) | Acepta o cancela la invitación propia | Body `{ "estado": "aceptada" \| "cancelada" }`. 400 estado inválido; 404 invitación inexistente o de otro email |
| GET | `/api/eventos/gestion/:id` | Organizador o asistente | Detalle del evento. Incluye `es_organizador` y, si es organizador, `invitaciones` | 404 evento inexistente; 403 sin permiso |
| POST | `/api/eventos` | Sesión SSO | Crea un evento (el creador queda como organizador) | Body: `titulo` (mín. 3), `fecha_inicio` (fecha válida), opcionales `descripcion`, `estado` (`borrador`, `publicado`, `finalizado`, `cancelado`; default `publicado`), `fecha_fin`, `lugar_nombre`, `direccion`, `ciudad`, `provincia`, `pais` (default `Argentina`), `capacidad`, `precio_base` (>= 0, default 0), `moneda` (default `ARS`), `cover_url`, `lat` (-90 a 90), `lng` (-180 a 180). 400 con `campos` con los nombres inválidos |
| POST | `/api/eventos/:id/invitaciones` | Organizador | Invita por email (queda `pendiente`) | Body `{ "email": "persona@ejemplo.com" }`. 400 email inválido; 403 no organizador; 409 ya invitado |

Nota: `GET /api/eventos/:slug` está declarado después de `/mios`, `/invitaciones/mias` y `/gestion/:id`, por lo que esas rutas no se confunden con un slug.

### Fotos (`/api/eventos/:id/fotos`)

| Método | Ruta | Acceso | Descripción | Body / errores principales |
|---|---|---|---|---|
| GET | `/api/eventos/:id/fotos` | Organizador o asistente | Listado de fotos del evento, con `subido_por` y `propia` | 403 sin permiso; 404 evento inexistente |
| POST | `/api/eventos/:id/fotos` | Organizador o asistente | Sube una foto | `multipart/form-data`, campo `archivo`. 400 si falta archivo, si supera 10 MB, si el tipo no está permitido o error de subida; 403; 404 |
| GET | `/api/eventos/:id/fotos/:fotoId/archivo` | Organizador o asistente | Devuelve la imagen (privada, `Cache-Control: private, max-age=3600`) | 403; 404 foto inexistente en ese evento |
| DELETE | `/api/eventos/:id/fotos/:fotoId` | Autor de la foto u organizador | Borra la foto (registro y archivo) | 403 si no es autor ni organizador; 404 |

## Reglas de permisos

Definidas en `src/permisos.js` y en las rutas:

- **Organizador**: `events.id_organizador` igual al usuario. Puede ver la gestión, invitar, ver todas las invitaciones y borrar cualquier foto del evento.
- **Asistente**: existe una fila en `event_invitations` con `estado = 'aceptada'` y el email del usuario (comparación sin distinguir mayúsculas). Puede ver la galería, subir fotos y borrar las propias.
- **Ver galería y subir**: organizador o asistente.
- **Borrado de fotos**: el autor de la foto o el organizador. Un asistente no puede borrar fotos ajenas.
- **Invitar**: solo organizador. Email único por evento (`UNIQUE (event_id, email)`).
- **Responder invitación**: solo el dueño del email de la invitación.
- **Crear evento**: cualquier usuario con sesión SSO.

## Almacenamiento de fotos

- Carpeta: `back/storage/fotos/` (creada al arrancar). Está ignorada por git (`back/.gitignore`).
- Fuera de cualquier carpeta pública: no hay middleware estático que sirva `storage/`. Solo se entrega por `GET .../archivo`, con sesión y permiso.
- Nombre en disco: UUID más extensión según el tipo. El nombre original se guarda solo en la base (`nombre_original`, máx. 255 caracteres).
- Al borrar una foto se elimina el registro y luego el archivo (si falla el borrado del archivo, no se informa error).

## Límites

| Concepto | Valor |
|---|---|
| Tamaño máximo de foto | 10 MB (`10 * 1024 * 1024` bytes) |
| Archivos por subida | 1 (campo `archivo`) |
| Tipos permitidos | `image/jpeg` (.jpg), `image/png` (.png), `image/webp` (.webp), `image/gif` (.gif) |
| Body JSON | 1 MB (`express.json`) |
| Pool de conexiones Knex | 0 a 10 |
| Eventos en listado público | 100 |
