import { Router } from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import db from '../db.js';
import { sso } from '../sso.js';
import { esOrganizador } from '../permisos.js';
import { cargarEventoConAcceso } from './eventos.js';

const router = Router({ mergeParams: true });

const DIR_FOTOS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../storage/fotos');
fs.mkdirSync(DIR_FOTOS, { recursive: true });

const TIPOS = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
const MAX_BYTES = 10 * 1024 * 1024;

// Archivos guardados fuera de la carpeta pública; solo se sirven con sesión y permiso.
const upload = multer({
  storage: multer.diskStorage({
    destination: DIR_FOTOS,
    filename: (req, file, cb) => cb(null, crypto.randomUUID() + TIPOS[file.mimetype]),
  }),
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!TIPOS[file.mimetype]) return cb(new Error('TIPO_NO_PERMITIDO'));
    cb(null, true);
  },
});

// Listado: organizador o asistente.
router.get('/', sso.authMiddleware, async (req, res, next) => {
  try {
    const evento = await cargarEventoConAcceso(req, res);
    if (!evento) return;
    const fotos = await db('event_photos as f')
      .join('user as u', 'u.id', 'f.user_id')
      .where('f.event_id', evento.id)
      .orderBy('f.created_at', 'desc')
      .select('f.id', 'f.nombre_original', 'f.mime', 'f.tamano', 'f.created_at', 'f.user_id', 'u.username as subido_por');
    res.json({ success: true, data: fotos.map((f) => ({ ...f, propia: f.user_id === req.user.id })) });
  } catch (err) {
    next(err);
  }
});

// Subida: organizador o asistente, cada uno sube sus propios archivos.
router.post('/', sso.authMiddleware, (req, res, next) => {
  upload.single('archivo')(req, res, async (err) => {
    if (err) {
      const msg = err.code === 'LIMIT_FILE_SIZE'
        ? 'El archivo supera 10 MB'
        : err.message === 'TIPO_NO_PERMITIDO' ? 'Formato no permitido (jpg, png, webp, gif)' : 'Error al subir el archivo';
      return res.status(400).json({ success: false, message: msg });
    }
    try {
      if (!req.file) return res.status(400).json({ success: false, message: 'Falta el archivo' });
      const evento = await cargarEventoConAcceso(req, res);
      if (!evento) return fs.promises.unlink(req.file.path).catch(() => {});
      const [id] = await db('event_photos').insert({
        event_id: evento.id,
        user_id: req.user.id,
        nombre_original: req.file.originalname.slice(0, 255),
        mime: req.file.mimetype,
        tamano: req.file.size,
        archivo: req.file.filename,
      });
      res.status(201).json({ success: true, data: { id, nombre_original: req.file.originalname } });
    } catch (e) {
      next(e);
    }
  });
});

// Archivo: organizador o asistente.
router.get('/:fotoId/archivo', sso.authMiddleware, async (req, res, next) => {
  try {
    const evento = await cargarEventoConAcceso(req, res);
    if (!evento) return;
    const foto = await db('event_photos').where({ id: Number(req.params.fotoId), event_id: evento.id }).first();
    if (!foto) return res.status(404).json({ success: false, message: 'Foto no encontrada' });
    res.type(foto.mime);
    res.set('Cache-Control', 'private, max-age=3600');
    res.sendFile(path.join(DIR_FOTOS, foto.archivo), (e) => {
      if (e && !res.headersSent) res.status(404).json({ success: false, message: 'Archivo no disponible' });
    });
  } catch (err) {
    next(err);
  }
});

// Borrar: el que subió la foto o el organizador.
router.delete('/:fotoId', sso.authMiddleware, async (req, res, next) => {
  try {
    const evento = await cargarEventoConAcceso(req, res);
    if (!evento) return;
    const foto = await db('event_photos').where({ id: Number(req.params.fotoId), event_id: evento.id }).first();
    if (!foto) return res.status(404).json({ success: false, message: 'Foto no encontrada' });
    if (foto.user_id !== req.user.id && !esOrganizador(evento, req.user)) {
      return res.status(403).json({ success: false, message: 'Solo podés borrar tus fotos' });
    }
    await db('event_photos').where({ id: foto.id }).del();
    fs.promises.unlink(path.join(DIR_FOTOS, foto.archivo)).catch(() => {});
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
