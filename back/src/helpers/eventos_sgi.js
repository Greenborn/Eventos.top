// Puente hacia el paquete de eventos y errores del SGI.
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const sgi = require('@greenborn/express-greenborn-sgi-eventos');

export default sgi.crear({ app: 'eventos_top' });
