// Agrega coordenadas del punto del evento (opcionales) para mostrarlo en un mapa.
export async function up(knex) {
  await knex.schema.alterTable('events', (t) => {
    t.decimal('lat', 10, 7).nullable();
    t.decimal('lng', 10, 7).nullable();
  });
}

export async function down(knex) {
  await knex.schema.alterTable('events', (t) => {
    t.dropColumn('lat');
    t.dropColumn('lng');
  });
}
