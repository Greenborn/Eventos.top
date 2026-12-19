import { sso, ADMIN_EMAIL } from './sso.js';

// Se usa después de sso.authMiddleware. Exige, además del rol ADMIN (RBAC):
//  - sesión SSO (Google): se bloquea cualquier sesión local/usuario-contraseña;
//  - que el email sea exactamente el del administrador definido.
export function soloAdminGoogle(req, res, next) {
  const email = String(req.user?.email || '').toLowerCase();
  if (req.authSource !== 'sso' || email !== ADMIN_EMAIL) {
    return res.status(403).json({ success: false, message: 'Solo el administrador con su cuenta de Google' });
  }
  next();
}

// Cadena completa de protección del área administrativa.
export const requireAdmin = [
  sso.authMiddleware,
  sso.requireRole('ADMIN'),
  soloAdminGoogle,
];
