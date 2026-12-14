import { createSsoAuth } from '@greenborn/express-greenborn-sso-back';
import db from './db.js';

// Configuración SSO compartida por todas las rutas.
// Modo legacy (role_id único en la tabla user), como el resto de los proyectos.
export const sso = createSsoAuth({
  knex: db,
  ssoBaseUrl: process.env.URL_AUTH_SERVICE || 'https://auth.greenborn.com.ar',
  ssoRoleMap: process.env.SSO_ROLE_MAP,
  defaultRoleId: 3,
  logger: console,
});
