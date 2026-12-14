// Invitaciones por email y galería privada de fotos por evento.
export async function up(knex) {
  await knex.schema.createTable('event_invitations', (t) => {
    t.increments('id').primary();
    t.integer('event_id').unsigned().notNullable().references('id').inTable('events').onDelete('CASCADE');
    t.string('email', 191).notNullable();
    t.enu('estado', ['pendiente', 'aceptada', 'cancelada']).notNullable().defaultTo('pendiente');
    t.timestamps(true, true);
    t.unique(['event_id', 'email']);
  });

  await knex.schema.createTable('event_photos', (t) => {
    t.increments('id').primary();
    t.integer('event_id').unsigned().notNullable().references('id').inTable('events').onDelete('CASCADE');
    t.integer('user_id').unsigned().notNullable().references('id').inTable('user');
    t.string('nombre_original', 255).notNullable();
    t.string('mime', 100).notNullable();
    t.integer('tamano').unsigned().notNullable();
    t.string('archivo', 191).notNullable().unique();
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex) {
  await knex.schema.dropTableIfExists('event_photos');
  await knex.schema.dropTableIfExists('event_invitations');
}
