// Aquí se "inyecta" la base de datos real (el pool) en los modelos.
// El resto de la app hace require('../models') y no sabe de dónde viene la conexión.
const pool = require('../db');
const { createPlatosModel } = require('./platosModel');
const { createUsersModel } = require('./usersModel');

module.exports = {
  platos: createPlatosModel(pool),
  users: createUsersModel(pool)
};
