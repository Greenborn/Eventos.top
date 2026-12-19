import { Router } from 'express';
import db from '../db.js';
import { requireAdmin } from '../middleware_admin.js';
import eventosSgi from '../helpers/eventos_sgi.js';

const router = Router();

// Todo el área administrativa: SSO Google + rol ADMIN + email del administrador.
router.use(requireAdmin);

const ESTADOS = ['pendiente', 'resuelto', 'desestimado', 'apelado'];
const ACCIONES = ['ninguna', 'advertencia', 'ocultar_evento', 'cancelar_evento', 'revertida'];
const ESTADO_EVENTO_POR_ACCION = { ocultar_evento: 'borrador', cancelar_evento: 'cancelado' };

// Confirma acceso (lo usa el frontend para mostrar el área).
router.get('/acceso', (req, res) => {
  res.json({ success: true, data: { email: req.user.email, roles: req.user.roles } });
});

router.get('/reportes', async (req, res, next) => {
  try {
    const q = db('event_reports as r')
      .join('events as e', 'e.id', 'r.event_id')
      .leftJoin('user as u', 'u.id', 'r.reportante_id')
      .orderBy('r.created_at', 'desc')
      .limit(200)
      .select('r.*', 'e.titulo as evento_titulo', 'e.slug as evento_slug', 'e.estado as evento_estado', 'u.email as reportante_email');
    if (req.query.estado) {
      if (!ESTADOS.includes(req.query.estado)) {
        return res.status(400).json({ success: false, message: 'estado inválido' });
      }
      q.where('r.estado', req.query.estado);
    }
    res.json({ success: true, data: await q });
  } catch (err) {
    next(err);
  }
});

async function cargarReporte(id) {
  return db('event_reports as r')
    .join('events as e', 'e.id', 'r.event_id')
    .leftJoin('user as u', 'u.id', 'r.reportante_id')
    .leftJoin('user as o', 'o.id', 'e.id_organizador')
    .where('r.id', Number(id))
    .select('r.*', 'e.titulo as evento_titulo', 'e.slug as evento_slug', 'e.estado as evento_estado',
      'u.email as reportante_email', 'o.email as organizador_email')
    .first();
}

router.get('/reportes/:id', async (req, res, next) => {
  try {
    const r = await cargarReporte(req.params.id);
    if (!r) return res.status(404).json({ success: false, message: 'Reporte no encontrado' });
    const mensajes = await db('event_report_messages').where({ report_id: r.id }).orderBy('created_at', 'asc');
    res.json({ success: true, data: { ...r, mensajes } });
  } catch (err) {
    next(err);
  }
});

// Atender un reporte: resolver (con acción sobre el evento) o desestimar.
router.patch('/reportes/:id', async (req, res, next) => {
  try {
    const r = await cargarReporte(req.params.id);
    if (!r) return res.status(404).json({ success: false, message: 'Reporte no encontrado' });

    const { estado, accion = 'ninguna' } = req.body || {};
    const nota = req.body?.nota_admin === undefined ? r.nota_admin : String(req.body.nota_admin || '').trim().slice(0, 2000) || null;
    if (!['resuelto', 'desestimado'].includes(estado) || !ACCIONES.includes(accion)) {
      return res.status(400).json({ success: false, message: 'estado o accion inválidos' });
    }
    if (estado === 'desestimado' && accion !== 'ninguna') {
      return res.status(400).json({ success: false, message: 'Un reporte desestimado no puede tener acción' });
    }
    if (accion === 'revertida' && !r.estado_evento_previo) {
      return res.status(409).json({ success: false, message: 'No hay una acción previa para revertir' });
    }

    await db.transaction(async (trx) => {
      const cambios = { estado, accion, nota_admin: nota, admin_id: req.user.id, updated_at: trx.fn.now() };
      if (ESTADO_EVENTO_POR_ACCION[accion]) {
        // Se conserva el primer estado original para poder revertir.
        if (!r.estado_evento_previo) cambios.estado_evento_previo = r.evento_estado;
        await trx('events').where({ id: r.event_id }).update({ estado: ESTADO_EVENTO_POR_ACCION[accion], updated_at: trx.fn.now() });
      } else if (accion === 'revertida') {
        await trx('events').where({ id: r.event_id }).update({ estado: r.estado_evento_previo, updated_at: trx.fn.now() });
        cambios.estado_evento_previo = null;
      }
      await trx('event_reports').where({ id: r.id }).update(cambios);
    });

    eventosSgi.evento('reporte_atendido', 'Reporte atendido por el administrador', {
      reporte_id: r.id, evento_id: r.event_id, estado, accion,
    });
    res.json({ success: true, data: await cargarReporte(r.id) });
  } catch (err) {
    next(err);
  }
});

// Responder al organizador, opcionalmente indicando un canal de comunicación.
router.post('/reportes/:id/mensajes', async (req, res, next) => {
  try {
    const r = await db('event_reports').where({ id: Number(req.params.id) }).first();
    if (!r) return res.status(404).json({ success: false, message: 'Reporte no encontrado' });
    const mensaje = String(req.body?.mensaje || '').trim();
    const canal = String(req.body?.canal_comunicacion || '').trim().slice(0, 255);
    if (mensaje.length < 2 || mensaje.length > 2000) {
      return res.status(400).json({ success: false, message: 'El mensaje debe tener entre 2 y 2000 caracteres' });
    }
    const [id] = await db('event_report_messages').insert({
      report_id: r.id, autor_tipo: 'admin', autor_id: req.user.id, mensaje, canal_comunicacion: canal || null,
    });
    eventosSgi.evento('reporte_respondido', 'Respuesta del administrador a un reporte', {
      reporte_id: r.id, evento_id: r.event_id, con_canal: Boolean(canal),
    });
    res.status(201).json({ success: true, data: await db('event_report_messages').where({ id }).first() });
  } catch (err) {
    next(err);
  }
});

router.delete('/reportes/:id', async (req, res, next) => {
  try {
    const r = await db('event_reports').where({ id: Number(req.params.id) }).first();
    if (!r) return res.status(404).json({ success: false, message: 'Reporte no encontrado' });
    await db('event_reports').where({ id: r.id }).del();
    eventosSgi.evento('reporte_eliminado', 'Reporte eliminado por el administrador', { reporte_id: r.id, evento_id: r.event_id });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
