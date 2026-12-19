// Reportes de eventos, con mensajes (respuestas del admin y apelaciones del organizador).
export async function up(knex) {
  await knex.schema.createTable('event_reports', (t) => {
    t.increments('id').primary();
    t.integer('event_id').unsigned().notNullable().references('id').inTable('events').onDelete('CASCADE');
    // Nulo si reporta alguien sin sesión.
    t.integer('reportante_id').unsigned().nullable().references('id').inTable('user').onDelete('SET NULL');
    t.string('reportante_contacto', 191).nullable();
    t.enu('motivo', ['contenido_inapropiado', 'estafa', 'informacion_falsa', 'spam', 'otro']).notNullable();
    t.text('descripcion').notNullable();
    t.enu('estado', ['pendiente', 'resuelto', 'desestimado', 'apelado']).notNullable().defaultTo('pendiente');
    t.enu('accion', ['ninguna', 'advertencia', 'ocultar_evento', 'cancelar_evento', 'revertida']).notNullable().defaultTo('ninguna');
    // Estado del evento antes de aplicar la acción, para poder revertirla.
    t.string('estado_evento_previo', 20).nullable();
    t.text('nota_admin').nullable();
    t.integer('admin_id').unsigned().nullable().references('id').inTable('user').onDelete('SET NULL');
    t.timestamps(true, true);
    t.index(['estado']);
    t.index(['event_id']);
  });

  await knex.schema.createTable('event_report_messages', (t) => {
    t.increments('id').primary();
    t.integer('report_id').unsigned().notNullable().references('id').inTable('event_reports').onDelete('CASCADE');
    t.enu('autor_tipo', ['admin', 'organizador']).notNullable();
    t.integer('autor_id').unsigned().nullable().references('id').inTable('user').onDelete('SET NULL');
    t.text('mensaje').notNullable();
    // Solo admin: canal por el que seguir la conversación (ej. email, WhatsApp).
    t.string('canal_comunicacion', 255).nullable();
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });
}

export async function down(knex) {
  await knex.schema.dropTableIfExists('event_report_messages');
  await knex.schema.dropTableIfExists('event_reports');
}
