import { createApp } from './infrastructure/http/createApp.js';

// Port imposé par le Swagger (servers: http://localhost:8080)
const PORT = 8080;

const app = createApp();

app.listen(PORT, () => {
  console.log(`API démarrée sur http://localhost:${PORT}`);
});
