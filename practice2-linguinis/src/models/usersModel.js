// MODELO DE USUARIOS: SQL sobre la tabla users. También con la db inyectada.
function createUsersModel(db) {
  async function findByEmail(email) {
    const { rows } = await db.query(
      'SELECT id, email, password_hash, role, created_at FROM users WHERE email = $1',
      [email]
    );
    return rows[0];
  }

  async function findById(id) {
    const { rows } = await db.query(
      'SELECT id, email, role, created_at FROM users WHERE id = $1',
      [id]
    );
    return rows[0];
  }

  // El rol NO se recibe: el registro siempre crea usuarios normales ('user').
  async function create({ email, passwordHash }) {
    const { rows } = await db.query(
      `INSERT INTO users (email, password_hash, role)
       VALUES ($1, $2, 'user')
       RETURNING id, email, role, created_at`,
      [email, passwordHash]
    );
    return rows[0];
  }

  return { findByEmail, findById, create };
}

module.exports = { createUsersModel };
