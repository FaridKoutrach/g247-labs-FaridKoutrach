// ARRANQUE: "npm start" ejecuta este archivo.
const app = require('./app');
const { port } = require('./config');

app.listen(port, () => {
  console.log(`API de Linguinis: http://localhost:${port}`);
});
