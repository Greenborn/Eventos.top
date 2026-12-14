// Tabla de eventos (subconjunto del esquema definido en documentos/definiciones_1.md).
export async function up(knex) {
  await knex.schema.createTable('events', (t) => {
    t.increments('id').primary();
    t.string('slug', 191).notNullable().unique();
    t.string('titulo', 200).notNullable();
    t.text('descripcion');
    t.enu('estado', ['borrador', 'publicado', 'finalizado', 'cancelado']).notNullable().defaultTo('publicado');
    t.dateTime('fecha_inicio').notNullable();
    t.dateTime('fecha_fin');
    t.string('lugar_nombre', 200);
    t.string('direccion', 255);
    t.string('ciudad', 120);
    t.string('provincia', 120);
    t.string('pais', 120).defaultTo('Argentina');
    t.integer('capacidad').unsigned();
    t.decimal('precio_base', 12, 2).notNullable().defaultTo(0);
    t.string('moneda', 3).notNullable().defaultTo('ARS');
    t.string('cover_url', 500);
    t.integer('id_organizador').unsigned().notNullable().references('id').inTable('user');
    t.timestamps(true, true);
  });
}

export async function down(knex) {
  await knex.schema.dropTableIfExists('events');
}
