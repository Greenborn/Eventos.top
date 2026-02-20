# Frontend
Miniaplicación de encuestas públicas, con interacción social. El diseño y estructura se alinean con el backend y los siguientes lineamientos:

## Estilo General
- Layout limpio y moderno, predominando colores azul bandera argentina (#74ACDF, #0057B7, blanco y variantes suaves).
- Diseño responsivo y accesible usando Bootstrap 5.
- Tipografía clara y legible.

## Vistas Principales

### 1. Home (Landing Page)


### 2. Listado de Eventos


### 3. Creación de Eventos


### 4. Detalle de Eventos
- Opciones para compartir:
	- Compartir por enlace
	- Compartir como imagen

### 5. Área Restringida
- Vista que se muestra si el usuario intenta acceder a una función/vista solo para usuarios registrados sin sesión activa
- Mensaje aclarando que la función/vista es solo para usuarios con sesión iniciada
- Enlaces a:
	- [Política de Privacidad](https://greenborn.com.ar/politica-privacidad.html)
	- [Condiciones de Servicio](https://greenborn.com.ar/condiciones-servicio.html)

## Autenticación
- Botón destacado para iniciar sesión con Google, redirige a: [https://auth.greenborn.com.ar/auth/google](https://auth.greenborn.com.ar/auth/google)


## Tecnologías
- Lenguaje: JavaScript - se prohibe el uso de TypeScript (Wakala)
- Framework: Vue3, Bootstrap 5
- Librerías Extras: Axios - OpenLayers
- Componentes: se debe usar composition API con "script setup"
- Opciones extras: usa # routes

## Integración con Backend
- El frontend consumirá los endpoints REST definidos en el backend para encuestas, opciones y votos.
- La autenticación se realiza mediante SSO y JWT, delegando el manejo de sesiones al servicio externo.
- Los endpoints protegidos requieren el parámetro `unique_id` y JWT.
- El endpoint de votación aplica rate limit por usuario (configurable desde backend).

## Configuraciones mínimas
- URL base del backend
- Parámetros de autenticación SSO

## Layout
### Menú superior
Menú de Bootstrap 5, con:
- Opción para ver home (página por defecto)
- Opción para iniciar sesión/cerrar sesión (integración con SSO)

## Manejo de sesiones
- Las sesiones se manejan definiendo un unique_id que se regenera en caso de no tener sesión abierta o no existir en el local storage, usando un uuid. La clave donde se almacenará es `eventos_top_unique_id`.

## Notas mínimas de integración
- Usar Axios para consumir los endpoints REST definidos en el backend
- Los componentes deben usar Composition API y `script setup`
- El frontend debe validar la autenticación antes de permitir acciones protegidas
- El diseño debe ser responsivo usando Bootstrap 5
- Compartir eventos mediante enlaces públicos
- Asegurarse que el menú Bootstrap se pueda abrir y cerrar correctamente en dispositivos móviles y que luego de elegir una opción las opciones del menú se oculten automáticamente
- En localStorage se usará prefijo `eventos_top` para todas las claves
- En localStorage se llevará registro de url anterior para redireccionar luego de registro con servicio SSO, ya que cuando se intenta ingresar a zona de usuario sin estar logueado se debe guardar la ubicación de la zona restringida, redirigir a servicio SSO y a la vuelta en caso exitoso luego de verificarse la sesión lleva a la zona restringida
