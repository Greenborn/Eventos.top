import { Router } from 'express';
import db from '../db.js';
import { sso } from '../sso.js';
import eventosSgi from '../helpers/eventos_sgi.js';

const router = Router();

export const MOTIVOS = ['contenido_inapropiado', 'estafa', 'informacion_falsa', 'spam', 'otro'];

// Límite simple en memoria para reportes sin sesión: 5 por hora por IP.
const VENTANA_MS = 60 * 60 * 1000;
const MAX_ANONIMOS = 5;
const intentos = new Map();

function limiteAnonimo(req, res, next) {
  if (req.user) return next();
  const ahora = Date.now();
  const lista = (intentos.get(req.ip) || []).filter((t) => ahora - t < VENTANA_MS);
  if (lista.length >= MAX_ANONIMOS) {
    return res.status(429).json({ success: false, message: 'Demasiados reportes, probá más tarde' });
  }
  lista.push(ahora);
  intentos.set(req.ip, lista);
  next();
}

// Quita campos de identidad del reportante para la vista del organizador.
function paraOrganizador(r) {
  const { reportante_id, reportante_contacto, admin_id, ...resto } = r;
  return resto;
}

// Cualquiera puede reportar un evento (con o sin sesión).
router.post('/', sso.authMiddlewareOptional, limiteAnonimo, async (req, res, next) => {
  try {
    const b = req.body || {};
    const descripcion = String(b.descripcion || '').trim();
    const contacto = String(b.contacto || '').trim().slice(0, 191);
    const errores = [];
    if (!MOTIVOS.includes(b.motivo)) errores.push('motivo');
    if (descripcion.length < 10 || descripcion.length > 2000) errores.push('descripcion');
    if (!req.user && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contacto)) errores.push('contacto');
    if (errores.length) {
      return res.status(400).json({ success: false, message: 'Datos inválidos', campos: errores });
    }

    const filtro = b.event_id ? { id: Number(b.event_id) } : { slug: String(b.slug || '') };
    const evento = await db('events').where(filtro).first();
    if (!evento || evento.estado === 'borrador') {
      return res.status(404).json({ success: false, message: 'Evento no encontrado' });
    }

    if (req.user) {
      const abierto = await db('event_reports')
        .where({ event_id: evento.id, reportante_id: req.user.id })
        .whereIn('estado', ['pendiente', 'apelado'])
        .first();
      if (abierto) {
        return res.status(409).json({ success: false, message: 'Ya tenés un reporte abierto para este evento' });
      }
    }

    const [id] = await db('event_reports').insert({
      event_id: evento.id,
      reportante_id: req.user?.id ?? null,
      reportante_contacto: contacto || null,
      motivo: b.motivo,
      descripcion,
    });
    eventosSgi.evento('reporte_creado', 'Reporte de evento creado', {
      reporte_id: id,
      evento_id: evento.id,
      motivo: b.motivo,
      anonimo: !req.user,
    });
    res.status(201).json({ success: true, data: { id, estado: 'pendiente' } });
  } catch (err) {
    next(err);
  }
});

// Reportes que hice (con sesión).
router.get('/mios', sso.authMiddleware, async (req, res, next) => {
  try {
    const data = await db('event_reports as r')
      .join('events as e', 'e.id', 'r.event_id')
      .where('r.reportante_id', req.user.id)
      .orderBy('r.created_at', 'desc')
      .select('r.id', 'r.motivo', 'r.estado', 'r.created_at', 'e.titulo as evento_titulo');
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// Reportes sobre mis eventos (sin identidad del reportante).
router.get('/de-mis-eventos', sso.authMiddleware, async (req, res, next) => {
  try {
    const filas = await db('event_reports as r')
      .join('events as e', 'e.id', 'r.event_id')
      .where('e.id_organizador', req.user.id)
      .orderBy('r.created_at', 'desc')
      .select('r.*', 'e.titulo as evento_titulo', 'e.estado as evento_estado');
    res.json({ success: true, data: filas.map(paraOrganizador) });
  } catch (err) {
    next(err);
  }
});

// Carga un reporte sobre un evento propio.
async function reporteDelOrganizador(req, res) {
  const r = await db('event_reports as r')
    .join('events as e', 'e.id', 'r.event_id')
    .where({ 'r.id': Number(req.params.id), 'e.id_organizador': req.user.id })
    .select('r.*', 'e.titulo as evento_titulo', 'e.estado as evento_estado')
    .first();
  if (!r) {
    res.status(404).json({ success: false, message: 'Reporte no encontrado' });
    return null;
  }
  return r;
}

router.get('/:id', sso.authMiddleware, async (req, res, next) => {
  try {
    const r = await reporteDelOrganizador(req, res);
    if (!r) return;
    const mensajes = await db('event_report_messages')
      .where({ report_id: r.id })
      .orderBy('created_at', 'asc')
      .select('id', 'autor_tipo', 'mensaje', 'canal_comunicacion', 'created_at');
    res.json({ success: true, data: { ...paraOrganizador(r), mensajes } });
  } catch (err) {
    next(err);
  }
});

// El dueño del evento apela una vez que el admin aplicó una acción.
router.post('/:id/apelar', sso.authMiddleware, async (req, res, next) => {
  try {
    const r = await reporteDelOrganizador(req, res);
    if (!r) return;
    const mensaje = String(req.body?.mensaje || '').trim();
    if (mensaje.length < 10 || mensaje.length > 2000) {
      return res.status(400).json({ success: false, message: 'El mensaje debe tener entre 10 y 2000 caracteres' });
    }
    if (r.estado !== 'resuelto' || r.accion === 'ninguna' || r.accion === 'revertida') {
      return res.status(409).json({ success: false, message: 'Solo se puede apelar un reporte con una acción aplicada' });
    }
    await db.transaction(async (trx) => {
      await trx('event_report_messages').insert({ report_id: r.id, autor_tipo: 'organizador', autor_id: req.user.id, mensaje });
      await trx('event_reports').where({ id: r.id }).update({ estado: 'apelado', updated_at: trx.fn.now() });
    });
    eventosSgi.evento('reporte_apelado', 'Reporte apelado por el organizador', { reporte_id: r.id, evento_id: r.event_id });
    res.json({ success: true, data: { id: r.id, estado: 'apelado' } });
  } catch (err) {
    next(err);
  }
});

export default router;
