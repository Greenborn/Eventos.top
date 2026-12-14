import db from './db.js';

// Organizador: dueño del evento.
export function esOrganizador(evento, usuario) {
  return Boolean(usuario) && evento.id_organizador === usuario.id;
}

// Asistente: invitación aceptada para el email del usuario.
export async function esAsistente(eventoId, usuario) {
  if (!usuario?.email) return false;
  const inv = await db('event_invitations')
    .where({ event_id: eventoId, estado: 'aceptada' })
    .whereRaw('LOWER(email) = ?', [usuario.email.toLowerCase()])
    .first();
  return Boolean(inv);
}

// Organizador o asistente: puede ver la galería privada.
export async function puedeVerGaleria(evento, usuario) {
  return esOrganizador(evento, usuario) || (await esAsistente(evento.id, usuario));
}
