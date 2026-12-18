// Puente hacia el paquete de eventos y errores del SGI.
// Hoy usa la copia en ../../vendor/express-greenborn-sgi-eventos. Cuando se publique
// @greenborn/express-greenborn-sgi-eventos, cambiar el require por el nombre del paquete
// y borrar la carpeta vendor.
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const sgi = require('../../vendor/express-greenborn-sgi-eventos/src');

export default sgi.crear({ app: 'eventos_top' });
