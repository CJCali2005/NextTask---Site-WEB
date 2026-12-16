// Copie ce fichier en "config.js" et remplace les valeurs si tu actives les services cloud.
// Les clés Supabase anon/public sont prévues pour le navigateur avec les règles RLS SQL fournies.
// Ne mets JAMAIS une clé secrète OpenAI dans ce fichier : elle doit rester dans server/.env.
window.NEXTTASK_CONFIG = {
  supabaseUrl: "",
  supabaseAnonKey: "",
  aiEnabled: false,
  aiEndpoint: "/api/assistant"
};
