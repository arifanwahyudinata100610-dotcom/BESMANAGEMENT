/*
 * KONFIGURASI FRONTEND BES
 * Ganti API_BASE_URL setelah Cloudflare Worker berhasil di-deploy.
 * Jangan menaruh password, token, service account, atau API key di file ini.
 */
window.BES_CONFIG = {
  API_BASE_URL: "https://YOUR-WORKER-NAME.YOUR-SUBDOMAIN.workers.dev"
};