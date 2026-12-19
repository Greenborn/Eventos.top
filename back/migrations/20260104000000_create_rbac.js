// Esquema RBAC M2M del paquete SSO (roles, permisos, usuarios_roles, roles_permisos).
// IDs fijos: 1 = ADMIN, 2 = USUARIO (rol por defecto de toda cuenta SSO).
const PERMISOS_ADMIN = ['reportes.ver', 'reportes.atender', 'reportes.eliminar'];

export async function up(knex) {
  await knex.schema.createTable('roles', (t) => {
    t.increments('id').primary();
    t.string('nombre', 60).notNullable().unique();
  });
  await knex.schema.createTable('permisos', (t) => {
    t.increments('id').primary();
    t.string('nombre', 100).notNullable().unique();
  });
  await knex.schema.createTable('usuarios_roles', (t) => {
    t.integer('usuario_id').unsigned().notNullable().references('id').inTable('user').onDelete('CASCADE');
    t.integer('rol_id').unsigned().notNullable().references('id').inTable('roles').onDelete('CASCADE');
    t.primary(['usuario_id', 'rol_id']);
  });
  await knex.schema.createTable('roles_permisos', (t) => {
    t.integer('rol_id').unsigned().notNullable().references('id').inTable('roles').onDelete('CASCADE');
    t.integer('permiso_id').unsigned().notNullable().references('id').inTable('permisos').onDelete('CASCADE');
    t.primary(['rol_id', 'permiso_id']);
  });

  await knex('roles').insert([{ id: 1, nombre: 'ADMIN' }, { id: 2, nombre: 'USUARIO' }]);
  await knex('permisos').insert(PERMISOS_ADMIN.map((nombre) => ({ nombre })));
  const permisos = await knex('permisos').select('id');
  await knex('roles_permisos').insert(permisos.map((p) => ({ rol_id: 1, permiso_id: p.id })));

  // Usuarios ya existentes (modo legacy): todos pasan a USUARIO.
  // El rol ADMIN lo asigna el SSO al ingresar el email administrador (ver src/sso.js).
  const usuarios = await knex('user').select('id');
  if (usuarios.length) {
    await knex('usuarios_roles').insert(usuarios.map((u) => ({ usuario_id: u.id, rol_id: 2 })));
  }
}

export async function down(knex) {
  await knex.schema.dropTableIfExists('roles_permisos');
  await knex.schema.dropTableIfExists('usuarios_roles');
  await knex.schema.dropTableIfExists('permisos');
  await knex.schema.dropTableIfExists('roles');
}
