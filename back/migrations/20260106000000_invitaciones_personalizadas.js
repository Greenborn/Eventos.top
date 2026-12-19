import { randomBytes } from 'crypto';

// Invitaciones personalizadas: nombre, mensaje y enlace único (token).
// El email pasa a ser opcional: la invitación por enlace se asocia al email de quien la acepta.
export async function up(knex) {
  await knex.schema.alterTable('event_invitations', (t) => {
    t.string('nombre', 120).nullable();
    t.text('mensaje').nullable();
    t.string('token', 64).nullable().unique();
    t.string('email', 191).nullable().alter();
  });
  const existentes = await knex('event_invitations').select('id');
  for (const { id } of existentes) {
    await knex('event_invitations').where({ id }).update({ token: randomBytes(16).toString('hex') });
  }
}

export async function down(knex) {
  await knex('event_invitations').whereNull('email').del();
  await knex.schema.alterTable('event_invitations', (t) => {
    t.dropColumn('nombre');
    t.dropColumn('mensaje');
    t.dropColumn('token');
    t.string('email', 191).notNullable().alter();
  });
}
