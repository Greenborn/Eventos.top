# Backend
El presente documento define la estructura base del backend, de miniaplicación de publicación de encuestas publicas

## Tecnologías
- Lenguaje: NodeJS (version minima 22)
- Framework: Express
- Base de Datos: MariaDB gestionada con Knex
- Librerías Extras: Axios
- express-rate-limit para configurar maxima cantidad de votos por ventana de tiempo

## Base de datos
A continuación se definen las tablas principales para la gestión de encuestas y votos:



## Configuraciones
Las configuraciones se definiran en .env
No olvides agregar .gitignore
No olvides agregar .env.example

los parametros a configuragar en .env son:
- puerto escucha
- servidor base de datos
- nombre base de datos
- usuario base de datos
- contraseña usuario base de datos
- url servicio de autenticacion
