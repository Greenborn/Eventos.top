# Usabilidad móvil: análisis y plan de trabajo

Fecha: 2026-12-20. Alcance: `front/` completo (10 vistas, 5 componentes, PWA).

Este documento es para los agentes que implementan. Cada uno toma **un solo paquete** (A, B o C). Los paquetes no comparten archivos y pueden hacerse a la vez.

## 1. Cómo se midió

- Chromium con emulación táctil, API simulada y datos deliberadamente largos. Tamaños: 320×568, 390×844, 740×360 (apaisado) y 768×1024.
- Script: `front/scripts/auditoria-movil.py`. Mide desborde horizontal, objetivos táctiles menores a 44 px, campos con letra menor a 16 px, campos sin etiqueta y errores de consola.
- Los hallazgos marcados **[medido]** se reprodujeron en el navegador; los **[código]** surgen de leer el código.
- Sin probar: iOS/Safari real, Android físico, lector de pantalla, login SSO real y back real.

## 2. Hallazgos

Prioridad: **P0** impide usar una función en el celular, **P1** molesta seriamente, **P2** mejora.

| ID | P | Hallazgo | Evidencia | Paquete |
|---|---|---|---|---|
| H01 | P0 | Tocar el centro de una foto no la abre. Los botones «✎» y «🗑» de `GaleriaGrid` son invisibles (dependen de `hover`), tapan la miniatura y no están conectados a nada | [medido] 320 y 390 px: el centro de la foto es el botón «Eliminar»; el visor no abre | B |
| H02 | P0 | El visor abre siempre la primera foto: se usa `v-model:index`, pero la prop del paquete es `startIndex` | [medido] se toca la 4.ª y muestra «1 / 6» | B |
| H03 | P0 | No se puede pasar a la foto siguiente. Error del paquete: `hayNext` compara con `items.value - 1` en lugar de `items.value.length - 1` | [medido] el botón nunca aparece | B |
| H04 | P0 | Modal del mapa en vertical: «Usar mi ubicación» queda cortado fuera de la pantalla | [medido] 390 px: x = −23 | A (CSS) |
| H05 | P0 | Modal del mapa en apaisado: ningún botón es alcanzable, no se puede confirmar el punto | [medido] 740×360: botones en y = 353, el diálogo termina en 345 y no desplaza | A (CSS) |
| H06 | P0 | El estado de los eventos propios es invisible: texto blanco sobre fondo transparente. `EstadoBadge` no contempla `borrador`, `publicado`, `finalizado` ni `cancelado` | [medido] | A |
| H07 | P1 | Una URL larga en la descripción desborda la página | [medido] 709 px de ancho en pantallas de 320 y 390 | A (CSS) |
| H08 | P1 | Un email largo en una invitación desborda la fila y empuja el estado fuera de la pantalla | [medido] 320 px: llega a 619 | B |
| H09 | P1 | La portada desborda 12 px por el margen negativo de `g-5` | [medido] 332/320 y 402/390 | A |
| H10 | P1 | Al crear una invitación se desmonta toda la vista: salta el scroll, el aviso de éxito queda fuera de pantalla y se descargan otra vez todas las fotos | [medido] aviso en y = −124; 6 descargas | B |
| H11 | P1 | Al cambiar de ruta se conserva el scroll anterior (falta `scrollBehavior`) | [medido] 900 → 534 en vez de 0 | A |
| H12 | P1 | «Atrás» con el modal del mapa abierto sale del formulario, se pierde lo cargado y el modal queda sobre la vista anterior | [medido] | A |
| H13 | P1 | «Atrás» con el visor de fotos abierto sale del evento | [código] | B |
| H14 | P1 | En los reportes, el detalle aparece debajo de toda la lista, sin scroll ni aviso: parece que el toque no hizo nada | [medido] con 2 reportes ya empieza en y = 449; crece con la lista | C |
| H15 | P1 | Casi todos los controles miden menos de 44 px: `btn-sm` 31, campos y botones 38, menú 40, botones del mapa 30 | [medido] 4 a 41 por vista | A (CSS) |
| H16 | P1 | La galería no muestra ninguna foto hasta descargarlas todas, de a una y en tamaño original (hasta 10 MB). Si una falla, se corta la carga | [código] | B |
| H17 | P1 | Arrastrar un dedo sobre el mapa del evento mueve el mapa y traba el scroll de la página | [código] | B |
| H18 | P1 | Los errores de formularios largos aparecen arriba, fuera de la pantalla | [código] «Crear evento» mide 1378 px | B, C |
| H19 | P1 | Las acciones de responder, invitar, apelar, atender y borrar no se bloquean mientras se envían: un doble toque duplica el pedido | [código] | B, C |
| H20 | P1 | El evento público y la invitación quedan en blanco mientras cargan | [código] | B, C |
| H21 | P1 | `registerRoute` guarda en caché todas las fotos privadas, sin límite, y no tiene tiempo máximo de espera con mala señal | [código] `sw.js` | A |
| H22 | P2 | La grilla fija de 4 columnas deja fotos de 53 a 70 px con títulos ilegibles («IMG_2…») y una pila de botones «Borrar “archivo”» sin relación visual con cada foto | [medido] 320 y 390 px | B |
| H23 | P2 | Cinco botones para compartir por invitación. «Telegram» tiene texto blanco sobre celeste, con poco contraste | [medido] | B |
| H24 | P2 | Campos sin etiqueta: 3 al invitar, 3 al reportar, 1 al apelar y 6 en administración | [medido] | B, C |
| H25 | P2 | Los teclados no se adaptan: faltan `inputmode`, `autocomplete` y `enterkeyhint` | [código] | B, C |
| H26 | P2 | El menú no se cierra al navegar con «atrás» ni al tocar afuera | [código] | A |
| H27 | P2 | El pie no llega abajo en páginas cortas (`mt-auto` sin contenedor flex) | [medido] | A |
| H28 | P2 | «Zona de usuarios» queda pegada al menú: `py-6` no existe en Bootstrap | [medido] | A |
| H29 | P2 | El aviso de actualización solo puede usar media pantalla (`left: 50%`) e ignora el área segura | [código] | A |
| H30 | P2 | El ícono de inicio en iOS es SVG y iOS necesita PNG. Falta `viewport-fit=cover` | [código] | A |
| H31 | P2 | Toda la app, con Leaflet y el área de administración, se descarga al abrir la portada: 154 KB de JS comprimido | [medido] sobre `dist` | A |
| H32 | P2 | Sin conexión se muestra un error genérico | [código] `mensajeError` | A |
| H33 | P2 | El evento público no permite compartir ni ver la ubicación. `documentos/front.md` pide compartir por enlace | [código] | B |
| H34 | P2 | Los motivos de reporte se muestran como código (`contenido_inapropiado`) | [medido] | C |
| H35 | P2 | En la gestión del evento, la descripción pierde los saltos de línea | [medido] | B |

## 3. Reglas comunes

1. JavaScript, nunca TypeScript. Vue 3 con `<script setup>`. Textos en español rioplatense, sin jerga.
2. Sin dependencias nuevas. No tocar `node_modules`, `back/`, `package*.json` ni `public/version.json`.
3. Editar **solo los archivos del paquete propio**. Si hace falta otro, informarlo en el resultado en lugar de editarlo.
4. No hacer commits. No matar procesos ni levantar otro servidor: hay uno en `http://localhost:5199` que recarga solo.
5. No ejecutar `npm run build`: lo hace el coordinador al final.
6. El escritorio (≥ 992 px) debe seguir igual, salvo en los errores corregidos.
7. Cambios mínimos y comentarios breves, como en el código actual. Conservar el comportamiento y los contratos con la API.

### Contrato entre paquetes

El paquete A resuelve con CSS global, para pantallas táctiles (`@media (pointer: coarse)`), lo siguiente. **B y C no deben repetirlo:**

- Alto mínimo de 44 px en `.btn`, `.form-control`, `.form-select`, `.nav-link`, `.navbar-toggler`, `.navbar-brand`, los controles del mapa y el cierre de modales.
- Corte de palabras largas en toda la página (`overflow-wrap`). En filas flex, cada paquete agrega `min-width: 0` a su columna de texto (clase global `.min-w-0`, creada por A).
- Clase global `.enlace-tactil`: enlace de texto con área táctil de 44 px.
- Modal del mapa, que se adapta solo.

`CompartirBotones` conserva sus props: `url` y `texto`.

## 4. Paquete A: base de la aplicación

**Archivos:** `index.html`, `vite.config.js`, `public/` (solo íconos PNG nuevos), `src/style.css`, `src/main.js`, `src/App.vue`, `src/sw.js`, `src/router/index.js`, `src/services/api.js`, `src/components/{UpdateBanner,EstadoBadge}.vue`, `src/views/{HomeView,RestringidaView,LoginRedirectView}.vue`.

- **A1 (H15, H07):** implementar el contrato de la sección 3 en `style.css`. Los enlaces del pie también llegan a 44 px.
- **A2 (H04, H05):** en `style.css`, adaptar el modal del mapa. Los botones (`.vgms-picker > .d-flex`) pasan de línea; `.gmm-content-wrapper` permite desplazarse; el mapa (`.vgms-map`) reduce su alto según el disponible, también en apaisado. «Usar ubicación» debe ser visible o alcanzable en 320×568, 390×844 y 740×360. El CSS del mapa es *scoped*: verificar que la regla propia gane en especificidad.
- **A3 (H06):** agregar a `EstadoBadge` los cuatro estados de evento, con texto y color. `cancelado` (evento) es distinto de `cancelada` (invitación). Un estado desconocido usa un color neutro legible.
- **A4 (H11):** `scrollBehavior` en el router: posición guardada al volver, arriba al avanzar, sin animación.
- **A5 (H12):** si hay un modal abierto (`useModal().modals_`, algún elemento con `activo`), la navegación hacia atrás lo cierra y se cancela. No debe interferir con la navegación normal ni dejar el historial desfasado.
- **A6 (H26):** cerrar el menú en cada cambio de ruta, al tocar afuera y con Escape. «Cerrar sesión», «Instalar app» e «Iniciar sesión» ocupan el ancho completo del menú móvil.
- **A7 (H27, H28, H09):** `#app` como columna flex con `min-height: 100dvh` (y `100vh` como respaldo) para que el pie llegue abajo; reemplazar `py-6` y `py-lg-6`; corregir el margen de la portada sin cambiar el escritorio.
- **A8 (H29, H30):** aviso de actualización a todo el ancho en el celular, sobre el área segura. `viewport-fit=cover` y márgenes seguros en menú y pie. `apple-touch-icon` de 180 px e íconos de 192 y 512 px en PNG, generados desde los SVG existentes con el Chromium de Playwright y agregados al manifest sin quitar los SVG. El ícono de iOS no lleva transparencia.
- **A9 (H31):** carga diferida de todas las vistas menos `HomeView`. Ante `vite:preloadError`, recargar una sola vez, sin bucle.
- **A10 (H21):** en `sw.js`, excluir de la caché los archivos de fotos (`/archivo`) y agregar `networkTimeoutSeconds`.
- **A11 (H32):** `mensajeError` avisa que no hay conexión cuando el error de red no trae respuesta. No cambia la firma.

## 5. Paquete B: evento, galería y compartir

**Archivos:** `src/views/{EventoGestionView,EventoPublicoView}.vue`, `src/components/{GaleriaFotos,CompartirBotones}.vue` y los nuevos `src/components/{VisorFotos,MapaEvento}.vue`.

- **B1 (H01, H22):** quitar los botones invisibles de la grilla con `permissionsCheck`. Usar 2 columnas hasta 575 px, 3 hasta 991 px y 4 desde ahí; `columnas` acepta un valor reactivo. Sin títulos sobre las fotos.
- **B2 (H02, H03, H13):** crear `VisorFotos.vue` y dejar de usar `GaleriaLightbox`, que no se puede corregir desde la app. Props `imagenes`, `open` e `index`, con `v-model` en las dos últimas. Debe tener: anterior y siguiente, deslizar con el dedo, contador, pie de foto, cerrar, teclado (flechas y Escape), bloqueo del scroll de fondo, `role="dialog"`, foco al abrir y al cerrar, áreas seguras y botones de 44 px. Permitir ampliar con los dedos (`touch-action: pinch-zoom`). «Atrás» cierra el visor sin salir del evento (`onBeforeRouteLeave`).
- **B3 (H22):** borrar desde el visor, solo la foto visible y solo si `propia` o `esOrganizador`, con la confirmación actual. Eliminar la pila de botones «Borrar “…”». Al borrar, mostrar la foto vecina o cerrar si no quedan. Conservar la descarga.
- **B4 (H16):** mostrar la grilla a medida que llegan las fotos, con hasta 3 descargas simultáneas y en orden. Si una falla, las demás siguen y se avisa. Al desmontar, liberar también las que terminen tarde. Rechazar antes de subir los archivos de más de 10 MB. El campo de archivo debe ser alcanzable con teclado (`visually-hidden`, no `d-none`).
- **B5 (H10):** tras invitar, actualizar los datos sin desmontar la vista. El aviso de éxito y el de error de invitar aparecen junto al formulario.
- **B6 (H08, H35):** fila de invitación sin desborde, con el estado siempre visible. Descripción con saltos de línea.
- **B7 (H23):** con `navigator.share`, mostrar «Compartir…», «WhatsApp» y «Copiar enlace»; sin él, los cuatro canales actuales. Contraste mínimo de 4,5:1.
- **B8 (H17, H33):** `MapaEvento.vue` recibe `evento`, envuelve `MapViewerComponent` con los valores actuales, sin el resumen «1 punto en el mapa». En pantallas táctiles no captura el dedo hasta tocar «Activar mapa». Incluye «Cómo llegar» (`https://www.google.com/maps/dir/?api=1&destination=lat,lng`). Usarlo en las dos vistas, solo si hay coordenadas.
- **B9 (H33):** agregar `CompartirBotones` al evento público, con el enlace `#/evento/<slug>`.
- **B10 (H18, H19, H20, H24, H25):** etiquetas asociadas, `inputmode`, `autocomplete` y `enterkeyhint`; botones bloqueados mientras se envía; «Cargando…» en el evento público. Los campos de un invitado usan `autocomplete="off"`. El reporte avisa el mínimo de 10 caracteres con `minlength`.
- **B11:** espacio lateral más ajustado en el celular: `p-3 p-md-4` y `py-4 py-md-5`.

## 6. Paquete C: formularios y listados

**Archivos:** `src/views/{CrearEventoView,MisEventosView,InvitacionView,MisReportesView,AdminReportesView}.vue`.

- **C1 (H18, H25):** en «Crear evento», `autocomplete` (`off` donde no corresponda sugerir datos personales), `inputmode="numeric"` en capacidad, `inputmode="decimal"` en precio y `enterkeyhint`. Capacidad y precio comparten fila en el celular. Botón de publicar a todo el ancho. Si falla, mostrar el error junto al botón, con `role="alert"` y visible. Validar que el fin no sea anterior al inicio. El título «Ubicación en el mapa» no es etiqueta de un campo: usar un grupo con nombre.
- **C2:** pasar `size: 'full'` y `config: { draggable: false, resizable: false }` al selector de mapa **solo** en pantallas angostas o bajas. El resto del ajuste es de A2.
- **C3 (H19):** en «Mis eventos» e «Invitación», bloquear los botones mientras se responde, sin afectar a otras invitaciones. Aceptar y cancelar deben tener área cómoda y no quedar pegados. El título no debe empujar al estado fuera de la fila.
- **C4 (H20):** «Cargando…» en la invitación. Los botones de respuesta ocupan todo el ancho en el celular.
- **C5 (H14):** en las dos vistas de reportes, en menos de 992 px, abrir un reporte muestra solo el detalle, con un botón «← Volver al listado» que recupera la posición. El foco pasa al título del detalle. En escritorio siguen las dos columnas. Bloquear la apertura repetida mientras carga.
- **C6 (H24):** etiqueta asociada para cada campo de administración y apelación, visible o `visually-hidden`.
- **C7 (H19, H34):** bloquear los envíos en curso. Mostrar los motivos con el mismo texto que `EventoPublicoView.vue`, y el valor original si no se reconoce. Los avisos de éxito y error quedan junto a la acción, visibles en el celular.
- **C8:** mismo ajuste de espacios que B11. El color del elemento activo de la lista lo define A en `style.css` (`--bs-list-group-active-bg`, color de la marca).

## 7. Verificación

Cada agente prueba sus vistas, desde `front/`:

```bash
python3 scripts/auditoria-movil.py --salida <carpeta temporal propia> --vistas <las suyas> --anchos 320,390,740
```

| Paquete | Vistas |
|---|---|
| A | `home,menu,restringida,crear-mapa` |
| B | `gestion-organizador,gestion-asistente,lightbox,evento-publico,evento-reportar` |
| C | `mis-eventos,crear,invitacion,invitacion-sesion,mis-reportes,admin` |

El script no detecta todo: hay que **mirar las capturas** y comprobar con una prueba táctil propia los P0 y P1 del paquete.

Criterios de aceptación:

- `scroll` igual al ancho en todas las vistas y tamaños, y `desbordan=0`.
- `campos<16=0`, `sinEtiqueta=0` y `consola=0`.
- `tactil<44=0`, salvo enlaces dentro de un párrafo.
- Cada P0 y P1 vuelve a probarse con los pasos de su evidencia.
- Escritorio (1280 px) revisado en las vistas modificadas.

El coordinador compila en una carpeta temporal y repite la auditoría completa.

## 8. Fuera de alcance

No implementar; requieren una decisión o cambios en otro lugar.

- **Login SSO (revisar primero).** Según el código del paquete, `login()` guarda la URL completa y `SsoCallback` la pasa a `router.push`, que espera una ruta. Además vuelve a `/login-redirect` sin `#`, mientras la app usa rutas con `#`. Puede impedir que un invitado vuelva a su invitación después de ingresar. Falta probarlo con el SSO real.
- **Hora del evento.** `datetime-local` se envía sin zona y el back la interpreta con la del servidor. Si no es la de Argentina, la hora queda corrida.
- **Paquete `vue-greenborn-galeria-image`.** Corregir `hayNext` y documentar `startIndex` en su repositorio.
- **Miniaturas en el back.** La galería seguirá descargando originales hasta que existan.
- **Funciones prometidas en la portada que no existen:** imagen de portada y compartir como imagen.

## 9. Estado

Los paquetes A, B y C están implementados (2026-12-20), sin commit.

**Resultado de la auditoría** sobre la versión compilada, 15 vistas en 4 tamaños (60 combinaciones): sin desborde horizontal, sin campos sin etiqueta ni con letra chica. Los únicos objetivos táctiles menores a 44 px son los dos enlaces dentro del párrafo de «Zona de usuarios», permitidos por el criterio. El único mensaje de consola lo produce Playwright al bloquear el service worker. El JS inicial bajó de 154 a 90 KB comprimidos.

**Correcciones de la revisión**, posteriores a los paquetes:

- Galería: el visor mantiene la foto que se está viendo si llega otra anterior; un error al borrar ya no queda tapado.
- Router: al volver, espera a que la lista cargue para recuperar la posición.
- Reportes: el aviso de éxito o error se trae a la vista, y «atrás» vuelve del detalle al listado.
- Menú: recuperó su margen vertical.

**Falta probar:** iOS/Safari y Android físicos, instalación de la app y aviso de actualización, lector de pantalla, login SSO y back reales. Ver también la sección 8.
