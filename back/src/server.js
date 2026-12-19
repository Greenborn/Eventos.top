import 'dotenv/config';
import express from 'express';
import { readFileSync } from 'fs';
import { sso } from './sso.js';
import eventosSgi from './helpers/eventos_sgi.js';
import eventosRouter from './routes/eventos.js';
import fotosRouter from './routes/fotos.js';
import reportesRouter from './routes/reportes.js';
import adminRouter from './routes/admin.js';

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

const app = express();
const port = Number(process.env.SERVICE_PORT || 3000);
const origenes = (process.env.CORS_ORIGIN || '').split(',').map((o) => o.trim()).filter(Boolean);

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// CORS mínimo para el frontend (sin dependencia extra).
app.use((req, res, next) => {
  const origen = req.headers.origin;
  if (origen && origenes.includes(origen)) {
    res.setHeader('Access-Control-Allow-Origin', origen);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Expose-Headers', 'X-New-Token');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Sesión SSO: /api/user/me, /api/user/sso-profile, /api/user/register, /api/user/logout
app.use('/api/user', sso.router);

// Eventos
app.use('/api/eventos', eventosRouter);
app.use('/api/eventos/:id/fotos', fotosRouter);

// Reportes (públicos y del organizador) y área administrativa
app.use('/api/reportes', reportesRouter);
app.use('/api/admin', adminRouter);

app.use((req, res) => res.status(404).json({ success: false, message: 'Ruta no encontrada' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  // Reporte al SGI en segundo plano; no altera la respuesta de la API.
  eventosSgi.reportarError(err, { origen: 'express', metodo: req.method, ruta: req.route?.path ?? req.baseUrl ?? '', status: 500 });
  res.status(500).json({ success: false, message: 'Error interno del servidor' });
});

// Errores globales y de consola al SGI. Fuera de createApp para no afectar tests.
eventosSgi.capturarErroresGlobales();
eventosSgi.capturarConsoleError();

app.listen(port, () => {
  console.log(`eventos.top back escuchando en http://localhost:${port}`);
  eventosSgi.evento('inicio_servicio', 'Servicio iniciado', { puerto: port, version });
});
