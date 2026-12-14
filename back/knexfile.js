import 'dotenv/config';
import { SSO_MIGRATIONS_DIR } from '@greenborn/express-greenborn-sso-back/migrations';

export default {
  client: 'mysql2',
  connection: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  },
  migrations: { directory: ['./migrations', SSO_MIGRATIONS_DIR] },
};
