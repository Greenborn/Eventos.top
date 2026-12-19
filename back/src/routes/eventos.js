import { Router } from 'express';
import { randomBytes } from 'crypto';
import db from '../db.js';
import { sso } from '../sso.js';
import { esOrganizador, puedeVerGaleria } from '../permisos.js';
import eventosSgi from '../helpers/eventos_sgi.js';

const router = Router();

const ESTADOS = ['borrador', 'publicado', 'finalizado', 'cancelado'];

// Convierte un texto en slug URL-safe.
export function crearSlug(texto) {
  const base = String(texto)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 150) || 'evento';
  return `${base}-${Math.random().toString(36).slice(2, 8)}`;
}

function validarEvento(body) {
  const errores = [];
  if (!body.titulo || String(body.titulo).trim().length < 3) errores.push('titulo');
  if (!body.fecha_inicio || Number.isNaN(Date.parse(body.fecha_inicio))) errores.push('fecha_inicio');
  if (body.estado && !ESTADOS.includes(body.estado)) errores.push('estado');
  if (body.precio_base !== undefined && Number(body.precio_base) < 0) errores.push('precio_base');
  if (presente(body.lat) && !rangoValido(body.lat, 90)) errores.push('lat');
  if (presente(body.lng) && !rangoValido(body.lng, 180)) errores.push('lng');
  return errores;
}

// Coordenada opcional: null, undefined o '' significan "no enviada".
function presente(valor) {
  return valor !== undefined && valor !== null && valor !== '';
}

// Número finito dentro de [-max, max].
function rangoValido(valor, max) {
  const n = Number(valor);
  return Number.isFinite(n) && n >= -max && n <= max;
}

// Carga un evento por id y valida que el usuario sea organizador o asistente.
export async function cargarEventoConAcceso(req, res) {
  const evento = await db('events').where({ id: Number(req.params.id) }).first();
  if (!evento) {
    res.status(404).json({ success: false, message: 'Evento no encontrado' });
    return null;
  }
  if (!(await puedeVerGaleria(evento, req.user))) {
    res.status(403).json({ success: false, message: 'Solo organizadores y asistentes' });
    return null;
  }
  return evento;
}

// --- Rutas autenticadas (deben ir antes de '/:slug') ---

// Eventos que organizo.
router.get('/mios', sso.authMiddleware, async (req, res, next) => {
  try {
    const eventos = await db('events').where({ id_organizador: req.user.id }).orderBy('fecha_inicio', 'desc');
    res.json({ success: true, data: eventos });
  } catch (err) {
    next(err);
  }
});

// Invitaciones recibidas por mi email, con datos del evento.
router.get('/invitaciones/mias', sso.authMiddleware, async (req, res, next) => {
  try {
    const invitaciones = await db('event_invitations as i')
      .join('events as e', 'e.id', 'i.event_id')
      .whereRaw('LOWER(i.email) = ?', [req.user.email.toLowerCase()])
      .orderBy('e.fecha_inicio', 'asc')
      .select('i.id', 'i.estado', 'e.id as event_id', 'e.slug', 'e.titulo', 'e.fecha_inicio', 'e.lugar_nombre', 'e.ciudad');
    res.json({ success: true, data: invitaciones });
  } catch (err) {
    next(err);
  }
});

// Aceptar o cancelar mi invitación.
router.patch('/invitaciones/:invitacionId', sso.authMiddleware, async (req, res, next) => {
  try {
    const { estado } = req.body || {};
    if (!['aceptada', 'cancelada'].includes(estado)) {
      return res.status(400).json({ success: false, message: 'estado debe ser aceptada o cancelada' });
    }
    const inv = await db('event_invitations').where({ id: Number(req.params.invitacionId) }).first();
    if (!inv || inv.email.toLowerCase() !== req.user.email.toLowerCase()) {
      return res.status(404).json({ success: false, message: 'Invitación no encontrada' });
    }
    await db('event_invitations').where({ id: inv.id }).update({ estado, updated_at: db.fn.now() });
    res.json({ success: true, data: { ...inv, estado } });
  } catch (err) {
    next(err);
  }
});

// Gestión de un evento propio o al que asisto: detalle, invitaciones y asistentes.
router.get('/gestion/:id', sso.authMiddleware, async (req, res, next) => {
  try {
    const evento = await cargarEventoConAcceso(req, res);
    if (!evento) return;
    const organizador = esOrganizador(evento, req.user);
    const data = { ...evento, es_organizador: organizador };
    if (organizador) {
      data.invitaciones = await db('event_invitations')
        .where({ event_id: evento.id })
        .orderBy('created_at', 'asc')
        .select('id', 'email', 'nombre', 'mensaje', 'token', 'estado', 'created_at', 'updated_at');
    }
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// Solo organizador: invitar por email.
router.post('/:id/invitaciones', sso.authMiddleware, async (req, res, next) => {
  try {
    const evento = await db('events').where({ id: Number(req.params.id) }).first();
    if (!evento || !esOrganizador(evento, req.user)) {
      return res.status(403).json({ success: false, message: 'Solo el organizador puede invitar' });
    }
    const email = String(req.body?.email || '').trim().toLowerCase() || null;
    const nombre = String(req.body?.nombre || '').trim().slice(0, 120) || null;
    const mensajeInv = String(req.body?.mensaje || '').trim().slice(0, 1000) || null;
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Email inválido' });
    }
    if (!email && !nombre) {
      return res.status(400).json({ success: false, message: 'Indicá un email o un nombre' });
    }
    if (email) {
      const existe = await db('event_invitations').where({ event_id: evento.id, email }).first();
      if (existe) {
        return res.status(409).json({ success: false, message: 'Ese email ya fue invitado' });
      }
    }
    const token = randomBytes(16).toString('hex');
    const [id] = await db('event_invitations').insert({ event_id: evento.id, email, nombre, mensaje: mensajeInv, token, estado: 'pendiente' });
    const inv = await db('event_invitations').where({ id }).first();
    res.status(201).json({ success: true, data: inv });
  } catch (err) {
    next(err);
  }
});

// --- Públicas ---

// Invitación por enlace: datos del evento y mensaje (sin exponer el email).
router.get('/invitaciones/token/:token', async (req, res, next) => {
  try {
    const inv = await db('event_invitations as i')
      .join('events as e', 'e.id', 'i.event_id')
      .where('i.token', req.params.token)
      .whereNot('e.estado', 'borrador')
      .select('i.estado', 'i.nombre', 'i.mensaje', 'e.id as event_id', 'e.slug', 'e.titulo', 'e.descripcion',
        'e.fecha_inicio', 'e.lugar_nombre', 'e.ciudad')
      .first();
    if (!inv) return res.status(404).json({ success: false, message: 'Invitación no encontrada' });
    res.json({ success: true, data: inv });
  } catch (err) {
    next(err);
  }
});

// Aceptar o rechazar una invitación por enlace. Si no tenía email, se asocia al de quien responde.
router.post('/invitaciones/token/:token/responder', sso.authMiddleware, async (req, res, next) => {
  try {
    const { estado } = req.body || {};
    if (!['aceptada', 'cancelada'].includes(estado)) {
      return res.status(400).json({ success: false, message: 'estado debe ser aceptada o cancelada' });
    }
    const inv = await db('event_invitations').where({ token: req.params.token }).first();
    if (!inv) return res.status(404).json({ success: false, message: 'Invitación no encontrada' });
    const miEmail = req.user.email.toLowerCase();
    const cambios = { estado, updated_at: db.fn.now() };
    if (!inv.email) {
      const duplicada = await db('event_invitations').where({ event_id: inv.event_id, email: miEmail }).first();
      if (duplicada) {
        return res.status(409).json({ success: false, message: 'Ya tenés una invitación a este evento' });
      }
      // Solo se asocia si nadie la tomó antes (evita que dos cuentas usen el mismo enlace).
      const n = await db('event_invitations').where({ id: inv.id }).whereNull('email').update({ ...cambios, email: miEmail });
      if (!n) return res.status(403).json({ success: false, message: 'Esta invitación ya fue utilizada' });
    } else if (inv.email.toLowerCase() !== miEmail) {
      return res.status(403).json({ success: false, message: 'Esta invitación es para otra cuenta' });
    } else {
      await db('event_invitations').where({ id: inv.id }).update(cambios);
    }
    res.json({ success: true, data: { event_id: inv.event_id, estado } });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const eventos = await db('events')
      .where({ estado: 'publicado' })
      .andWhere('fecha_inicio', '>=', db.fn.now())
      .orderBy('fecha_inicio', 'asc')
      .limit(100)
      .select('id', 'slug', 'titulo', 'descripcion', 'fecha_inicio', 'lugar_nombre', 'ciudad', 'precio_base', 'moneda', 'cover_url', 'lat', 'lng');
    res.json({ success: true, data: eventos });
  } catch (err) {
    next(err);
  }
});

router.get('/:slug', async (req, res, next) => {
  try {
    const evento = await db('events').where({ slug: req.params.slug }).first();
    if (!evento || evento.estado === 'borrador') {
      return res.status(404).json({ success: false, message: 'Evento no encontrado' });
    }
    res.json({ success: true, data: evento });
  } catch (err) {
    next(err);
  }
});

// Crear evento: cualquier usuario con sesión SSO.
router.post('/', sso.authMiddleware, async (req, res, next) => {
  try {
    const errores = validarEvento(req.body);
    if (errores.length) {
      return res.status(400).json({ success: false, message: 'Datos inválidos', campos: errores });
    }
    const b = req.body;
    const [id] = await db('events').insert({
      slug: crearSlug(b.titulo),
      titulo: String(b.titulo).trim(),
      descripcion: b.descripcion ?? null,
      estado: b.estado || 'publicado',
      fecha_inicio: new Date(b.fecha_inicio),
      fecha_fin: b.fecha_fin ? new Date(b.fecha_fin) : null,
      lugar_nombre: b.lugar_nombre ?? null,
      direccion: b.direccion ?? null,
      ciudad: b.ciudad ?? null,
      provincia: b.provincia ?? null,
      pais: b.pais ?? 'Argentina',
      capacidad: b.capacidad ?? null,
      precio_base: b.precio_base ?? 0,
      moneda: b.moneda ?? 'ARS',
      cover_url: b.cover_url ?? null,
      lat: presente(b.lat) ? Number(b.lat) : null,
      lng: presente(b.lng) ? Number(b.lng) : null,
      id_organizador: req.user.id,
    });
    const evento = await db('events').where({ id }).first();
    eventosSgi.evento('evento_creado', 'Evento creado', { evento_id: id, estado: evento.estado });
    res.status(201).json({ success: true, data: evento });
  } catch (err) {
    next(err);
  }
});

export default router;
