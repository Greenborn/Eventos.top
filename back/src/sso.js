import { createSsoAuth } from '@greenborn/express-greenborn-sso-back';
import db from './db.js';

export const ROL_ADMIN = 1;
export const ROL_USUARIO = 2;

// Único administrador del sistema. Solo puede ingresar con su cuenta de Google (SSO).
export const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'lucho.2012.tandil@gmail.com').trim().toLowerCase();

// Mapa de roles: lo definido en SSO_ROLE_MAP nunca puede otorgar ADMIN;
// ese rol se asigna únicamente al email administrador.
function mapaRoles() {
  let base = {};
  try {
    base = JSON.parse(process.env.SSO_ROLE_MAP || '{}') || {};
  } catch {
    base = {};
  }
  const mapa = Object.fromEntries(Object.entries(base).filter(([, rol]) => Number(rol) !== ROL_ADMIN));
  mapa[ADMIN_EMAIL] = ROL_ADMIN;
  return mapa;
}

// Configuración SSO compartida por todas las rutas.
// Modo RBAC M2M (roles/permisos). Sin `localLogin`: no hay ingreso con usuario y contraseña.
export const sso = createSsoAuth({
  knex: db,
  ssoBaseUrl: process.env.URL_AUTH_SERVICE || 'https://auth.greenborn.com.ar',
  ssoRoleMap: mapaRoles(),
  defaultRoleId: ROL_USUARIO,
  rbac: true,
  logger: console,
});
