Documentación de usuario
2026-01-07
1. Introducción

Greenborn Software se posiciona como una empresa innovadora en el desarrollo de soluciones digitales. El proyecto eventos.top busca crear una plataforma integral para la gestión de eventos, con enfoque en usabilidad, escalabilidad y estética visual.
2. Historias de Usuario

Usuario Final

    Como usuario quiero registrarme fácilmente para poder acceder a eventos.
    Como usuario quiero filtrar eventos por categoría, fecha y ubicación para encontrar lo que me interesa.
    Como usuario quiero comprar entradas de forma segura para asistir a eventos.
    Como usuario quiero recibir notificaciones sobre cambios o recordatorios de mis eventos.

Base de Datos Completa para eventos.top

Este documento describe el esquema completo de la base de datos para la plataforma cultural y social eventos.top, utilizando PostgreSQL como motor principal.
Objetivo

Diseñar una base de datos robusta y escalable que soporte:

    Gestión de usuarios y roles.
    Creación y administración de eventos.
    Inscripciones y entradas.
    Comentarios y reseñas.
    Categorías y etiquetas.
    Auditoría y control de cambios.

Modelo Entidad-Relación
Usuarios (users)

    id (UUID, PK)
    nombre
    apellido
    email (único, case-insensitive)
    password_hash
    rol (admin, organizador, asistente)
    bio
    avatar_url
    is_active
    created_at
    updated_at

Categorías (categories)

    id (UUID, PK)
    nombre (único)
    descripcion
    slug (único)
    created_at
    updated_at

Etiquetas (tags)

    id (UUID, PK)
    nombre (único)
    slug (único)
    created_at
    updated_at

Eventos (events)

    id (UUID, PK)
    titulo
    descripcion
    estado (borrador, publicado, finalizado, cancelado)
    fecha_inicio
    fecha_fin
    lugar_nombre
    direccion
    ciudad
    provincia
    pais
    lat, lng
    capacidad
    precio_base
    moneda
    id_organizador (FK → users)
    id_categoria (FK → categories)
    slug (único)
    cover_url
    created_at
    updated_at

Relación Eventos-Tags (event_tags)

    event_id (FK → events)
    tag_id (FK → tags)
    PK compuesta (event_id, tag_id)

Inscripciones (registrations)

    id (UUID, PK)
    event_id (FK → events)
    user_id (FK → users)
    estado (pendiente, confirmada, cancelada)
    precio_pagado
    metodo_pago
    codigo_qr
    notas
    created_at
    updated_at

Comentarios (comments)

    id (UUID, PK)
    event_id (FK → events)
    user_id (FK → users)
    rating (1–5)
    texto
    is_visible
    created_at
    updated_at

Favoritos (favorites)

    user_id (FK → users)
    event_id (FK → events)
    PK compuesta (user_id, event_id)
    created_at

Medios del Evento (event_media)

    id (UUID, PK)
    event_id (FK → events)
    tipo (imagen, video)
    url
    orden
    created_at

Auditoría (audit_events)

    id (UUID, PK)
    table_name
    record_id
    action (INSERT, UPDATE, DELETE)
    actor_user_id
    payload (JSONB)
    created_at

Funciones y Triggers

    make_slug: genera slugs URL-safe.
    set_timestamps: actualiza created_at y updated_at.
    audit_log: registra cambios en tablas clave.
    Triggers para slugs automáticos en categorías, tags y eventos.

Vistas útiles

    v_eventos_proximos: próximos eventos publicados.
    v_eventos_inscripciones: resumen de inscripciones por evento.
    v_eventos_rating: rating promedio por evento.

Datos de ejemplo (Seed)

    Usuario admin: admin@eventos.top
    Organizadores: Guillermo Dubourdieu, Lito Ryoma.
    Categorías: Música, Teatro, Cine.
    Tags: indie, andino, familia, gratuito.
    Evento de ejemplo: Festival de Música Andina.
    Inscripciones y comentarios de prueba.

Alternativas libres

    PostgreSQL: recomendado para producción.
    MongoDB: documentos JSON flexibles.
    CouchDB: replicación distribuida.
    SQLite + JSON1: ideal para prototipos.


--------------------------------------------------------------------------------

1. Roles de Usuario
Administrador

    Define políticas de uso y moderación.
    Aprueba o rechaza eventos según criterios establecidos.
    Gestiona usuarios problemáticos (bloqueo, advertencias).
    Supervisa métricas de uso y monetización.
    Configura listas de palabras prohibidas y categorías sensibles.

Publicador de Evento

    Crea y edita eventos (públicos, privados, exclusivos).
    Adjunta imágenes, descripciones y enlaces.
    Elige modalidad de publicación (libre, con aprobación, con filtros).
    Puede compartir el evento en redes sociales o dentro de la app.
    Recibe métricas de asistencia e interacción.

Participante

    Se inscribe en eventos públicos o privados (según invitación).
    Puede comentar, valorar o denunciar contenido.
    Comparte eventos con su red de contactos.
    Accede a beneficios o recompensas según participación.

2. Sistema de Moderación
Políticas por defecto

    Contenido prohibido: violencia explícita, discriminación, pornografía, spam, estafas.
    Lenguaje ofensivo: lista de palabras bloqueadas.
    Protección de menores: eventos con restricción de edad deben estar claramente marcados.
    Transparencia: todo evento denunciado debe ser revisado en un plazo máximo de 48 horas.

Tipos de Moderación

    Reactiva: se publica todo, se revisa solo si hay denuncias.
    Preventiva: se publica solo tras aprobación del administrador.
    Híbrida: publicación automática con filtros de palabras prohibidas + revisión posterior.
    Comunitaria: usuarios con buena reputación ayudan a moderar.

Checklist de Moderación

    ¿El evento contiene lenguaje ofensivo o discriminatorio?
    ¿Promueve actividades ilegales?
    ¿Incluye imágenes inapropiadas o violentas?
    ¿Es spam o publicidad engañosa?
    ¿Respeta la edad mínima requerida?
    ¿Cumple con las políticas de privacidad y uso de datos?
    ¿El contenido es relevante y claro para la categoría elegida?

3. Criterios para Aprobar o Rechazar Eventos
Aprobación

    Descripción clara y completa.
    Categoría correcta (ej. cultural, deportivo, educativo).
    Imágenes adecuadas y libres de contenido prohibido.
    Cumplimiento de políticas de uso.
    No duplicado de otro evento ya existente.

Rechazo

    Contenido ofensivo, violento o discriminatorio.
    Promoción de actividades ilegales.
    Spam o publicidad engañosa.
    Información incompleta o confusa.
    Uso de imágenes con copyright sin autorización.
    Incumplimiento de restricciones de edad.

4. Tipos de Eventos

    Públicos: visibles para todos los usuarios.
    Privados: accesibles solo por invitación o enlace.
    Exclusivos/Premium: requieren pago o suscripción.
    Comunitarios: organizados por grupos o asociaciones.

5. Formas de Compartir Eventos

    Enlace directo (URL).
    Redes sociales (Facebook, Instagram, X/Twitter).
    Invitaciones por correo electrónico o WhatsApp.
    Notificaciones dentro de la app.
    QR para acceso rápido.

6. Políticas de Usuario y Términos

    Prohibición de contenido ilegal, violento o discriminatorio.
    Responsabilidad del usuario sobre lo publicado.
    Derecho de la plataforma a eliminar contenido o usuarios.
    Transparencia sobre uso de datos personales.
    Política de denuncias y apelaciones.
    Criterios claros de moderación accesibles para todos los usuarios.

7. Modelo de Negocio (Argentina)
Fuentes de Ingreso

    Publicidad: banners, anuncios segmentados.
    Suscripciones Premium: acceso a eventos exclusivos, sin anuncios.
    Comisiones por entradas: porcentaje de cada ticket vendido.
    Servicios adicionales: promoción destacada de eventos, analíticas avanzadas.
    Alianzas: con marcas, instituciones culturales o educativas.

Variables Económicas en Argentina

    Inflación alta: precios deben actualizarse dinámicamente.
    Moneda de cambio: pesos argentinos, pero considerar …

------------------------------------------------------------------------------------------

1. Políticas de Uso

Las políticas de uso establecen las normas que todos los usuarios deben respetar para garantizar un entorno seguro, legal y de calidad.
1.1 Principios Generales

    Legalidad: todo el contenido debe cumplir las leyes locales, nacionales e internacionales.
    Respeto: no se permite contenido que promueva odio, discriminación, violencia o acoso.
    Transparencia: los eventos y perfiles deben reflejar información real y verificable.
    Seguridad: se prohíbe cualquier contenido que ponga en riesgo a personas o bienes.
    Calidad del contenido: los eventos deben estar bien redactados, categorizados y descritos.

1.2 Contenidos Prohibidos

    Contenido ilegal o que incite a delitos.
    Violencia explícita, amenazas o apología del delito.
    Discriminación por raza, género, religión, orientación sexual o ideología.
    Contenido sexual explícito o inapropiado para menores.
    Spam, publicidad engañosa, estafas o phishing.
    Uso indebido de datos personales de terceros.
    Suplantación de identidad.

2. Criterios para la Aprobación o Rechazo de Eventos

El administrador evaluará cada evento antes de su publicación.
2.1 Criterios de Aprobación

Un evento puede ser aprobado si:

    Contiene información completa: título, descripción, fecha, horario, lugar y organizador.
    La categoría seleccionada coincide con el contenido real del evento.
    Utiliza lenguaje claro, respetuoso y sin términos prohibidos.
    No infringe las políticas de uso.
    Es verificable y tiene datos de contacto válidos.

2.2 Criterios de Rechazo

Un evento debe ser rechazado cuando:

    La información es incompleta, falsa o engañosa.
    Contiene palabras prohibidas o lenguaje ofensivo.
    Promueve actividades ilegales, peligrosas o fraudulentas.
    Es contenido duplicado o spam.
    El organizador tiene antecedentes de incumplimientos reiterados.

3. Gestión de Usuarios: Advertencias y Bloqueos
3.1 Advertencias

Se emite una advertencia cuando:

    El incumplimiento es leve o se trata de la primera infracción.
    El contenido es incorrecto pero puede corregirse.
    El error se produce por desconocimiento de las normas.

Acciones asociadas:

    Notificación clara del motivo de la advertencia.
    Solicitud de corrección del contenido.
    Registro de la advertencia en el historial del usuario.

3.2 Bloqueos

Se bloquea a un usuario cuando:

    Reincide luego de una o más advertencias.
    Publica contenido grave (ilegal, violento, discriminatorio).
    Comete fraude, estafa o suplantación de identidad.
    Intenta evadir sanciones previas.

Tipos de bloqueo:

    Temporal: para infracciones medias o acumuladas.
    Permanente: para infracciones graves o reiteradas.

4. Métricas de Uso a Supervisar

El administrador debe monitorear métricas clave para evaluar la salud de la plataforma.
4.1 Métricas de Uso

    Usuarios activos diarios (DAU).
    Usuarios activos mensuales (MAU).
    Cantidad de eventos creados por período.
    Tasa de aprobación vs rechazo de eventos.
    Tiempo promedio de permanencia.
    Cantidad de reportes de contenido.

4.2 Métricas de Moderación

    Número de advertencias emitidas.
    Cantidad de bloqueos temporales.
    Cantidad de bloqueos permanentes.
    Tipos de infracciones más frecuentes.

4.3 Métricas de Monetización (si aplica)

    Cantidad de eventos pagos vs gratuitos.
    Ingresos por eventos destacados o publicidad.
    Conversión de usuarios gratuitos a pagos.

5. Configuración de Palabras Prohibidas
5.1 Configuración

[8:20 p. m., 19/1/2026] Greenborn Test Software 🧑🏻‍💻: - Listas centralizadas administradas por el administrador.

    Clasificación por nivel de gravedad: leve, media y crítica.
    Aplicación automática en títulos, descripciones y comentarios.
    Posibilidad de revisión manual en casos dudosos.

5.2 Ejemplos de Palabras Prohibidas

    Insultos y lenguaje ofensivo.
    Términos discriminatorios.
    Palabras asociadas a estafas y fraudes.
    Referencias explícitas a violencia o delitos.
    Lenguaje sexual explícito.

6. Categorías Sensibles

Las categorías sensibles requieren un control adicional.
6.1 Ejemplos de Categorías Sensibles

    Eventos para adultos.
    Contenido político o partidario.
    Actividades religiosas.
    Eventos con consumo de alcohol.
    Eventos dirigidos a menores.

6.2 Tratamiento de Categorías Sensibles

    Revisión manual obligatoria antes de publicar.
    Advertencias visibles para los usuarios.
    Restricciones de edad cuando corresponda.
    Mayor control de comentarios y reportes.

7. Responsabilidad del Administrador

El administrador es responsable de:

    Aplicar las políticas de forma coherente y documentada.
    Mantener actualizadas las políticas y listas de control.
    Garantizar transparencia en las sanciones.
    Proteger la seguridad, reputación y calidad de la plataforma.

-------------------------------------------------------------------------------------------

1. Políticas de Uso

Las políticas de uso establecen las normas que todos los usuarios deben respetar para garantizar un entorno seguro, legal y de calidad.
1.1 Principios Generales¶

    Legalidad: todo el contenido debe cumplir las leyes locales, nacionales e internacionales.
    Respeto: no se permite contenido que promueva odio, discriminación, violencia o acoso.
    Transparencia: los eventos y perfiles deben reflejar información real y verificable.
    Seguridad: se prohíbe cualquier contenido que ponga en riesgo a personas o bienes.
    Calidad del contenido: los eventos deben estar bien redactados, categorizados y descritos.

1.2 Contenidos Prohibidos

    Contenido ilegal o que incite a delitos.
    Violencia explícita, amenazas o apología del delito.
    Discriminación por raza, género, religión, orientación sexual o ideología.
    Contenido sexual explícito o inapropiado para menores.
    Spam, publicidad engañosa, estafas o phishing.
    Uso indebido de datos personales de terceros.
    Suplantación de identidad.

2. Criterios para la Aprobación o Rechazo de Eventos

El administrador evaluará cada evento antes de su publicación.
2.1 Criterios de Aprobación

Un evento puede ser aprobado si:

    Contiene información completa: título, descripción, fecha, horario, lugar y organizador.
    La categoría seleccionada coincide con el contenido real del evento.
    Utiliza lenguaje claro, respetuoso y sin términos prohibidos.
    No infringe las políticas de uso.
    Es verificable y tiene datos de contacto válidos.

2.2 Criterios de Rechazo

Un evento debe ser rechazado cuando:

    La información es incompleta, falsa o engañosa.
    Contiene palabras prohibidas o lenguaje ofensivo.
    Promueve actividades ilegales, peligrosas o fraudulentas.
    Es contenido duplicado o spam.
    El organizador tiene antecedentes de incumplimientos reiterados.

3. Gestión de Usuarios: Advertencias y Bloqueos
3.1 Advertencias

Se emite una advertencia cuando:

    El incumplimiento es leve o se trata de la primera infracción.
    El contenido es incorrecto pero puede corregirse.
    El error se produce por desconocimiento de las normas.

Acciones asociadas:

    Notificación clara del motivo de la advertencia.
    Solicitud de corrección del contenido.
    Registro de la advertencia en el historial del usuario.

3.2 Bloqueos

Se bloquea a un usuario cuando:

    Reincide luego de una o más advertencias.
    Publica contenido grave (ilegal, violento, discriminatorio).
    Comete fraude, estafa o suplantación de identidad.
    Intenta evadir sanciones previas.

Tipos de bloqueo:

    Temporal: para infracciones medias o acumuladas.
    Permanente: para infracciones graves o reiteradas.

4. Métricas de Uso a Supervisar

El administrador debe monitorear métricas clave para evaluar la salud de la plataforma.
4.1 Métricas de Uso

    Usuarios activos diarios (DAU).
    Usuarios activos mensuales (MAU).
    Cantidad de eventos creados por período.
    Tasa de aprobación vs rechazo de eventos.
    Tiempo promedio de permanencia.
    Cantidad de reportes de contenido.

4.2 Métricas de Moderación

    Número de advertencias emitidas.
    Cantidad de bloqueos temporales.
    Cantidad de bloqueos permanentes.
    Tipos de infracciones más frecuentes.

4.3 Métricas de Monetización (si aplica)

    Cantidad de eventos pagos vs gratuitos.
    Ingresos por eventos destacados o publicidad.
    Conversión de usuarios gratuitos a pagos.

5. Configuración de Palabras Prohibidas
5.1 Configuración

[8:20 p. m., 19/1/2026] Greenborn Test Software 🧑🏻‍💻: - Listas centralizadas administradas por el administrador.

    Clasificación por nivel de gravedad: leve, media y crítica.
    Aplicación automática en títulos, descripciones y comentarios.
    Posibilidad de revisión manual en casos dudosos.

5.2 Ejemplos de Palabras Prohibidas

    Insultos y lenguaje ofensivo.
    Términos discriminatorios.
    Palabras asociadas a estafas y fraudes.
    Referencias explícitas a violencia o delitos.
    Lenguaje sexual explícito.

6. Categorías Sensibles

Las categorías sensibles requieren un control adicional.
6.1 Ejemplos de Categorías Sensibles

    Eventos para adultos.
    Contenido político o partidario.
    Actividades religiosas.
    Eventos con consumo de alcohol.
    Eventos dirigidos a menores.

6.2 Tratamiento de Categorías Sensibles

    Revisión manual obligatoria antes de publicar.
    Advertencias visibles para los usuarios.
    Restricciones de edad cuando corresponda.
    Mayor control de comentarios y reportes.

7. Responsabilidad del Administrador

El administrador es responsable de:

    Aplicar las políticas de forma coherente y documentada.
    Mantener actualizadas las políticas y listas de control.
    Garantizar transparencia en las sanciones.
    Proteger la seguridad, reputación y calidad de la plataforma.

-----------------------------------------------------------------------------------------------------------------

# Used History de evento.top

## Lo que puede hacer un cliente
- Explorar eventos culturales disponibles en la plataforma.
- Filtrar por categorías (música, teatro, cine, exposiciones, etc.).
- Ver detalles del evento: fecha, lugar, descripción, artistas/organizadores.
- Acceder a imágenes y videos promocionales de cada acontecimiento.
- Guardar eventos favoritos en su perfil.
- Compartir eventos en redes sociales directamente desde la plataforma.
- Comprar entradas (si el evento lo permite).
- Recibir recomendaciones personalizadas según sus intereses.
- Navegar entre próximos y pasados eventos.

## Lo que no puede hacer un cliente
- Editar o modificar información de los eventos (solo organizadores pueden hacerlo).
- Publicar eventos propios sin ser un organizador registrado.
- Acceder a datos privados de otros usuarios.
- Duplicar o descargar contenido multimedia sin autorización.
- Manipular precios o disponibilidad de entradas.
- Acceder a secciones administrativas reservadas para staff.

---

## Vistas en el Home
- Banner destacado con los próximos eventos más relevantes.
- Carrusel de categorías (música, teatro, cine, etc.).
- Lista de eventos recomendados según popularidad o intereses previos.
- Sección de novedades con los últimos acontecimientos culturales añadidos.
- Acceso rápido a eventos cercanos según ubicación del usuario.

---

## Vistas en el Menú
- Inicio → Regreso al Home.
- Eventos → Listado completo con filtros (categoría, fecha, ubicación).
- Favoritos → Eventos guardados por el cliente.
- Calendario → Vista cronológica de próximos eventos.
- Noticias → Actualizaciones culturales y comunicados de organizadores.
- Perfil → Configuración de cuenta, historial de entradas y preferencias.
- Ayuda/Contacto → Preguntas frecuentes y soporte técnico.

---

## Bases y Condiciones de los Eventos

### Tickets Virtuales
- El acceso al evento requiere la compra de un ticket virtual.
- El ticket virtual se genera automáticamente al completar la compra y queda disponible en el perfil del cliente.
- El cliente puede imprimir el ticket para presentarlo en la entrada del evento.
- El ticket impreso o digital debe incluir un código QR único que será validado en el acceso.
- Los tickets son personales e intransferibles, salvo que el organizador indique lo contrario.

### Participación en el Evento
- El cliente debe presentar su ticket (virtual o impreso) para ingresar.
- El acceso está sujeto a la capacidad del lugar y a las normas de seguridad del organizador.
- El incumplimiento de las normas del evento puede derivar en la expulsión sin reembolso.
- Los horarios y programación pueden sufrir modificaciones por causas de fuerza mayor; en ese caso se notificará al cliente.

### Políticas de Compra y Reembolso
- Una vez adquirido el ticket, el cliente recibirá confirmación por correo electrónico y en su perfil.
- Los reembolsos solo aplican si el evento es cancelado por el organizador.
- En caso de reprogramación, el ticket será válido para la nueva fecha.
- No se aceptan devoluciones por no asistencia del cliente.

### Seguridad y Privacidad
- Los datos personales del cliente se utilizan únicamente para la gestión de entradas y acceso.
- El código QR del ticket garantiza la seguridad y autenticidad de la compra