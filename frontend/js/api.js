/**
 * Resto Campus : client API HTTP (fetch)
 * Routes, adresses et authentification identiques à la version d'origine.
 */

// Auto-detect base URL: supports both standalone (Live Server on port 5500/3000) and deployed on Tomcat
const getApiBaseUrl = () => {
  const host = window.location.hostname;
  // If running via Tomcat directly on 8080
  if (window.location.port === '8080') {
    return '/uniresto/api';
  }
  // If running via Live Server, http-server or direct file on 5500, 3000, 5173, etc.
  return `http://${host}:8080/uniresto/api`;
};

const API_BASE = getApiBaseUrl();

async function apiRequest(endpoint, method = 'GET', data = null) {
  const url = `${API_BASE}${endpoint}`;
  const options = {
    method,
    headers: {
      'Accept': 'application/json',
    },
    credentials: 'include', // transmits JSESSIONID cookie across localhost ports
  };

  if (data !== null) {
    // Le charset explicite évite que le serveur enregistre mal les accents (é, à, œ...)
    options.headers['Content-Type'] = 'application/json; charset=UTF-8';
    options.body = JSON.stringify(data);
  }

  try {
    let res;
    try {
      res = await fetch(url, options);
    } catch {
      const offline = new Error('Le serveur ne répond pas. Vérifiez que le backend est démarré sur le port 8080, puis réessayez.');
      offline.network = true;
      throw offline;
    }
    const result = await res.json().catch(() => ({
      success: false,
      message: `Erreur ${res.status}: Réponse non-JSON reçue du serveur`,
    }));

    if (!res.ok || result.success === false) {
      // Un ancien mot de passe erroné renvoie aussi 401 alors que la session reste valide
      const sessionExpired = res.status === 401 && endpoint !== '/profil/motdepasse';
      if (sessionExpired && !window.location.pathname.endsWith('index.html') && !window.location.pathname.endsWith('/')) {
        // Rediriger vers la page de login en cas de session expirée
        window.location.href = '../index.html';
      }
      const failure = new Error(result.message || 'Une erreur est survenue lors de la requête');
      failure.status = res.status;
      throw failure;
    }

    return result.data !== undefined ? result.data : result;
  } catch (err) {
    if (err.status !== 401) console.warn(`[API] ${method} ${endpoint} :`, err.message);
    throw err;
  }
}

// API Endpoints Methods
const API = {
  // Auth
  login: (email, motDePasse, role) => apiRequest('/auth/login', 'POST', { email, motDePasse, role }),
  logout: () => apiRequest('/auth/logout', 'POST'),
  getMe: () => apiRequest('/auth/me', 'GET'),

  // Étudiants (Admin)
  getEtudiants: (q = '', statut = '') => {
    const params = new URLSearchParams();
    if (q) params.append('q', q);
    if (statut) params.append('statut', statut);
    const query = params.toString() ? `?${params.toString()}` : '';
    return apiRequest(`/etudiants${query}`, 'GET');
  },
  getEtudiantById: (id) => apiRequest(`/etudiants/${id}`, 'GET'),
  createEtudiant: (data) => apiRequest('/etudiants', 'POST', data),
  updateEtudiant: (id, data) => apiRequest(`/etudiants/${id}`, 'PUT', data),
  suspendreEtudiant: (id) => apiRequest(`/etudiants/${id}/suspendre`, 'PUT'),
  reactiverEtudiant: (id) => apiRequest(`/etudiants/${id}/reactiver`, 'PUT'),

  // Crédits
  ajusterCredits: (idEtudiant, montant, motif) => apiRequest('/credits', 'POST', { idEtudiant, montant, motif }),
  getHistoriqueCredits: (idEtudiant = '') => apiRequest(idEtudiant ? `/credits/${idEtudiant}` : '/credits', 'GET'),

  // Repas
  getRepas: () => apiRequest('/repas', 'GET'),
  getRepasById: (id) => apiRequest(`/repas/${id}`, 'GET'),
  createRepas: (data) => apiRequest('/repas', 'POST', data),
  updateRepas: (id, data) => apiRequest(`/repas/${id}`, 'PUT', data),
  activerRepas: (id) => apiRequest(`/repas/${id}/activer`, 'PUT'),
  desactiverRepas: (id) => apiRequest(`/repas/${id}/desactiver`, 'PUT'),

  // Menus
  getMenuSemaine: (lundi = '') => apiRequest(lundi ? `/menus/semaine?lundi=${lundi}` : '/menus/semaine', 'GET'),
  getMenuById: (id) => apiRequest(`/menus/${id}`, 'GET'),
  createMenu: (dateMenu, service, idsRepas) => apiRequest('/menus', 'POST', { dateMenu, service, idsRepas }),
  deleteMenu: (id) => apiRequest(`/menus/${id}`, 'DELETE'),

  // Commandes
  passerCommande: (idMenu, repasMap) => apiRequest('/commandes', 'POST', { idMenu, repas: repasMap }),
  getHistoriqueRepas: (idEtudiant = '') => apiRequest(idEtudiant ? `/commandes?idEtudiant=${idEtudiant}` : '/commandes', 'GET'),
  annulerCommande: (id) => apiRequest(`/commandes/${id}/annuler`, 'PUT'),

  // Promotions
  getPromotions: (all = false) => apiRequest(`/promotions${all ? '?all=true' : ''}`, 'GET'),
  createPromotion: (data) => apiRequest('/promotions', 'POST', data),
  updatePromotion: (id, data) => apiRequest(`/promotions/${id}`, 'PUT', data),
  deletePromotion: (id) => apiRequest(`/promotions/${id}`, 'DELETE'),

  // Événements
  getEvenements: (all = false) => apiRequest(`/evenements${all ? '?all=true' : ''}`, 'GET'),
  createEvenement: (data) => apiRequest('/evenements', 'POST', data),
  updateEvenement: (id, data) => apiRequest(`/evenements/${id}`, 'PUT', data),
  deleteEvenement: (id) => apiRequest(`/evenements/${id}`, 'DELETE'),

  // Profil
  getProfil: () => apiRequest('/profil', 'GET'),
  changerNom: (nom, prenom) => apiRequest('/profil/nom', 'PUT', { nom, prenom }),
  changerMotDePasse: (ancienMotDePasse, nouveauMotDePasse) =>
    apiRequest('/profil/motdepasse', 'PUT', { ancienMotDePasse, nouveauMotDePasse }),

  // Dashboard Admin
  getDashboardStats: () => apiRequest('/dashboard', 'GET'),
};
