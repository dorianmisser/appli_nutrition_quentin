import 'dotenv/config';
import { assertAuthConfig } from './auth/session';
import { createApp } from './app';
import { connectDB } from './config/db';

const PORT = process.env.PORT || 3000;

async function main(): Promise<void> {
  assertAuthConfig();
  await connectDB();

  createApp().listen(PORT, () => {
    console.log(`API Planchette à l'écoute sur http://localhost:${PORT}`);
  });
}

main().catch((error) => {
  console.error('Échec du démarrage du serveur :', error);
  process.exit(1);
});
