# Configuration rapide des services

Voir le `README.md` pour le guide complet.

- Mode local : aucune configuration requise.
- Cloud : exécuter `supabase-schema.sql`, puis renseigner l'URL du projet et la clé `anon` dans `config.js`.
- NextAI : copier `server/.env.example` vers `server/.env`, puis définir `OPENAI_API_KEY` et un identifiant disponible dans `OPENAI_MODEL`. La clé reste exclusivement côté serveur. La configuration est facultative : le moteur local fonctionne sans service payant.
- Démarrage : `node server/server.js`, puis ouvrir `http://localhost:4173`.
