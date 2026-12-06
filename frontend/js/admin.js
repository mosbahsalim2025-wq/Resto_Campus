/**
 * UniResto — Logique Espace Administration
 */

let currentAdmin = null;
let allEtudiants = [];
let allRepas = [];

// Pagination state for students table
const PAGE_SIZE = 8;
let currentPage = 1;
let filteredEtudiants = [];

window.addEventListener('DOMContentLoaded', async () => {
  try {
    currentAdmin = await API.getMe();
    if (currentAdmin.role !== 'ADMIN') {
      window.location.href = 'student.html';
      return;
    }
    document.getElementById('adminName').textContent = `${currentAdmin.prenom} ${currentAdmin.nom}`;
    loadDashboard();
  } catch (err) {
    window.location.href = '../index.html';
  }
});

function switchAdminTab(tabName) {
  // Update sidebar active indicators by nav button IDs
  const navMap = {
    dashboard: 'navDashboard', etudiants: 'navEtudiants', credits: 'navCredits',
    repas: 'navRepas', menus: 'navMenus', promos: 'navPromos', evenements: 'navEvenements'
  };
  Object.entries(navMap).forEach(([tab, id]) => {
    const btn = document.getElementById(id);
    if (btn) btn.classList.toggle('active', tab === tabName);
  });

  document.querySelectorAll('.tab-pane').forEach((pane) => pane.style.display = 'none');
  const activePane = document.getElementById(`tab-${tabName}`);
  if (activePane) activePane.style.display = 'block';

  if (tabName === 'dashboard')   loadDashboard();
  if (tabName === 'etudiants')   loadEtudiants();
  if (tabName === 'credits')     initCreditsTab();
  if (tabName === 'repas')       loadRepas();
  if (tabName === 'menus')       initMenusTab();
  if (tabName === 'promos')      loadPromotions();
  if (tabName === 'evenements')  loadEvenements();

  // Close mobile sidebar
  SidebarManager && SidebarManager.close();
}

function openModal(id) {
  document.getElementById(id).classList.add('show');
}
function closeModal(id) {
  document.getElementById(id).classList.remove('show');
}

/* ==========================================================================
   1. TABLEAU DE BORD (KPIS)
   ========================================================================== */

async function loadDashboard() {
  try {
    const stats = await API.getDashboardStats();
    document.getElementById('kpiEtudiants').textContent = stats.totalEtudiants ?? 0;
    document.getElementById('kpiCredits').textContent = stats.totalCreditsDistribues ?? 0;
    document.getElementById('kpiCommandes').textContent = stats.totalCommandes ?? 0;
    document.getElementById('kpiRepas').textContent = stats.totalRepasActifs ?? 0;

    const tbody = document.getElementById('dashboardTopRepas');
    if (stats.repasPopulaires && stats.repasPopulaires.length > 0) {
      tbody.innerHTML = stats.repasPopulaires.map((r) => `
        <tr>
          <td><strong>${r.nom}</strong></td>
          <td><span class="badge badge-primary">${r.categorie}</span></td>
          <td style="text-align: right; font-weight: 700;">${r.totalChoix} commandes</td>
        </tr>
      `).join('');
    } else {
      tbody.innerHTML = '<tr><td colspan="3" style="text-align:center; color:var(--text-muted);">Aucune donnée pour le moment</td></tr>';
    }
  } catch (err) {
    console.error(err);
  }
}

/* ==========================================================================
   2. ÉTUDIANTS (Maquette 8.6 & UC-08)
   ========================================================================== */

async function loadEtudiants() {
  const tbody = document.getElementById('etudiantsTableBody');
  tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">⏳ Chargement...</td></tr>';

  try {
    allEtudiants = await API.getEtudiants();
    filteredEtudiants = [...allEtudiants];
    currentPage = 1;
    renderEtudiantsTable(filteredEtudiants);
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--danger);">${err.message}</td></tr>`;
  }
}

function filterEtudiants() {
  const q      = document.getElementById('searchEtuInput').value.trim().toLowerCase();
  const statut = document.getElementById('filterEtuStatut').value;

  filteredEtudiants = allEtudiants.filter((e) => {
    const matchText   = !q || e.nom.toLowerCase().includes(q) || e.prenom.toLowerCase().includes(q)
      || (e.matricule && e.matricule.toLowerCase().includes(q)) || e.email.toLowerCase().includes(q);
    const matchStatut = !statut || e.statut === statut;
    return matchText && matchStatut;
  });

  currentPage = 1;
  renderEtudiantsTable(filteredEtudiants);
}

function renderEtudiantsTable(list) {
  const tbody    = document.getElementById('etudiantsTableBody');
  const paginEl  = document.getElementById('etudiantsPagination');

  if (list.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">Aucun étudiant trouvé</td></tr>';
    if (paginEl) paginEl.innerHTML = '';
    return;
  }

  // Paginate
  const totalPages = Math.ceil(list.length / PAGE_SIZE);
  if (currentPage > totalPages) currentPage = totalPages;
  const start  = (currentPage - 1) * PAGE_SIZE;
  const slice  = list.slice(start, start + PAGE_SIZE);

  tbody.innerHTML = slice.map((e) => {
    const isActif     = e.statut === 'ACTIF';
    const statusBadge = isActif
      ? '<span class="badge badge-success">✓ Actif</span>'
      : '<span class="badge badge-danger">✕ Suspendu</span>';
    const toggleAction = isActif
      ? `<button class="btn btn-secondary btn-sm" onclick="toggleSuspendreEtudiant(${e.idUtilisateur}, true)">Suspendre</button>`
      : `<button class="btn btn-success btn-sm" onclick="toggleSuspendreEtudiant(${e.idUtilisateur}, false)">Réactiver</button>`;

    return `
      <tr>
        <td><code>${e.matricule || '-'}</code></td>
        <td><strong>${e.nom}</strong> ${e.prenom}</td>
        <td>${e.email}</td>
        <td style="text-align:right; font-weight:700; color:var(--success-dark); font-feature-settings:'tnum';">${e.soldeCredits} cr.</td>
        <td>${statusBadge}</td>
        <td style="text-align:center; display:flex; gap:6px; justify-content:center;">
          <button class="btn btn-primary btn-sm" onclick="quickCreditStudent(${e.idUtilisateur})">💳 Créditer</button>
          ${toggleAction}
        </td>
      </tr>`;
  }).join('');

  // Pagination controls
  if (paginEl) {
    if (totalPages <= 1) { paginEl.innerHTML = ''; return; }

    let btns = '';
    for (let p = 1; p <= totalPages; p++) {
      btns += `<button class="page-btn ${p === currentPage ? 'active' : ''}" onclick="goToPage(${p})">${p}</button>`;
    }
    paginEl.innerHTML = `
      <span>${list.length} étudiant${list.length > 1 ? 's' : ''} — Page ${currentPage} / ${totalPages}</span>
      <div class="pagination-btns">
        <button class="page-btn" onclick="goToPage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>‹</button>
        ${btns}
        <button class="page-btn" onclick="goToPage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}>›</button>
      </div>`;
  }
}

function goToPage(p) {
  const totalPages = Math.ceil(filteredEtudiants.length / PAGE_SIZE);
  if (p < 1 || p > totalPages) return;
  currentPage = p;
  renderEtudiantsTable(filteredEtudiants);
}

function openModalCreateEtudiant() {
  document.getElementById('newEtuMatricule').value = `ETU-2026-${Math.floor(100 + Math.random() * 900)}`;
  document.getElementById('newEtuNom').value = '';
  document.getElementById('newEtuPrenom').value = '';
  document.getElementById('newEtuEmail').value = '';
  openModal('modalCreateEtudiant');
}

async function handleCreateEtudiant(e) {
  e.preventDefault();
  const matricule = document.getElementById('newEtuMatricule').value.trim();
  const nom = document.getElementById('newEtuNom').value.trim();
  const prenom = document.getElementById('newEtuPrenom').value.trim();
  const email = document.getElementById('newEtuEmail').value.trim();
  const motDePasse = document.getElementById('newEtuPassword').value;

  try {
    await API.createEtudiant({ matricule, nom, prenom, email, motDePasse });
    UI.toast('Étudiant créé avec succès !', 'success');
    closeModal('modalCreateEtudiant');
    loadEtudiants();
  } catch (err) {
    UI.toast(err.message, 'error');
  }
}

async function toggleSuspendreEtudiant(id, suspendre) {
  const actionName = suspendre ? 'suspendre' : 'réactiver';
  if (!confirm(`Confirmez-vous vouloir ${actionName} cet étudiant ?`)) return;

  try {
    if (suspendre) {
      await API.suspendreEtudiant(id);
      UI.toast('Compte étudiant suspendu.', 'info');
    } else {
      await API.reactiverEtudiant(id);
      UI.toast('Compte étudiant réactivé.', 'success');
    }
    loadEtudiants();
  } catch (err) {
    UI.toast(err.message, 'error');
  }
}

function quickCreditStudent(id) {
  switchAdminTab('credits');
  setTimeout(() => {
    document.getElementById('creditSelectEtudiant').value = id;
    onCreditStudentSelected();
  }, 200);
}

/* ==========================================================================
   3. GESTION DES CRÉDITS (Maquette 8.6 & UC-09)
   ========================================================================== */

async function initCreditsTab() {
  const select = document.getElementById('creditSelectEtudiant');
  select.innerHTML = '<option value="">-- Choisissez un étudiant --</option>';

  if (allEtudiants.length === 0) {
    allEtudiants = await API.getEtudiants().catch(() => []);
  }

  allEtudiants.forEach((e) => {
    const opt = document.createElement('option');
    opt.value = e.idUtilisateur;
    opt.textContent = `${e.nom} ${e.prenom} (${e.matricule || e.email}) — Solde: ${e.soldeCredits} cr.`;
    select.appendChild(opt);
  });
}

async function onCreditStudentSelected() {
  const select = document.getElementById('creditSelectEtudiant');
  const idEtudiant = select.value;
  const soldeInfo = document.getElementById('creditCurrentSoldeInfo');
  const txHistoryTbody = document.getElementById('creditStudentTxHistory');

  if (!idEtudiant) {
    soldeInfo.style.display = 'none';
    txHistoryTbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">Sélectionnez un étudiant</td></tr>';
    return;
  }

  const etu = allEtudiants.find((e) => e.idUtilisateur == idEtudiant);
  if (etu) {
    soldeInfo.style.display = 'block';
    document.getElementById('creditCurrentSoldeVal').textContent = etu.soldeCredits;
  }

  txHistoryTbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Chargement...</td></tr>';
  try {
    const list = await API.getHistoriqueCredits(idEtudiant);
    if (!list || list.length === 0) {
      txHistoryTbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">Aucune transaction</td></tr>';
      return;
    }

    txHistoryTbody.innerHTML = list.map((tx) => {
      const isPositive = tx.montant > 0;
      const color = isPositive ? 'var(--success-dark)' : 'var(--danger)';
      const amountStr = isPositive ? `+${tx.montant}` : `${tx.montant}`;
      return `
        <tr>
          <td>${UI.formatDateTime(tx.dateOperation)}</td>
          <td><span class="badge ${isPositive ? 'badge-success' : 'badge-danger'}">${tx.typeOperation}</span></td>
          <td>${tx.motif || '-'}</td>
          <td style="text-align: right; font-weight:700; color:${color};">${amountStr} cr.</td>
          <td style="text-align: right; font-weight:700;">${tx.soldeApres} cr.</td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    txHistoryTbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--danger);">${err.message}</td></tr>`;
  }
}

async function handleAjusterCredits(e) {
  e.preventDefault();
  const idEtudiant = parseInt(document.getElementById('creditSelectEtudiant').value);
  const montant = parseInt(document.getElementById('creditMontantInput').value);
  const motif = document.getElementById('creditMotifInput').value.trim();

  if (!idEtudiant) {
    UI.toast('Veuillez sélectionner un étudiant', 'error');
    return;
  }

  try {
    await API.ajusterCredits(idEtudiant, montant, motif);
    UI.toast('Crédits ajustés avec succès !', 'success');
    document.getElementById('creditMontantInput').value = '';
    document.getElementById('creditMotifInput').value = '';

    // Reload students list & update UI
    allEtudiants = await API.getEtudiants();
    initCreditsTab();
    document.getElementById('creditSelectEtudiant').value = idEtudiant;
    onCreditStudentSelected();
  } catch (err) {
    UI.toast(err.message, 'error');
  }
}

/* ==========================================================================
   4. CATALOGUE DES REPAS
   ========================================================================== */

async function loadRepas() {
  const tbody = document.getElementById('repasTableBody');
  tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Chargement...</td></tr>';

  try {
    allRepas = await API.getRepas();
    if (allRepas.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">Aucun repas dans le catalogue</td></tr>';
      return;
    }

    tbody.innerHTML = allRepas.map((r) => {
      const isActif = r.actif;
      const statusBadge = isActif
        ? '<span class="badge badge-success">Actif</span>'
        : '<span class="badge badge-danger">Désactivé</span>';

      const toggleBtn = isActif
        ? `<button class="btn btn-secondary btn-sm" onclick="toggleRepasActif(${r.idRepas}, false)">Désactiver</button>`
        : `<button class="btn btn-success btn-sm" onclick="toggleRepasActif(${r.idRepas}, true)">Activer</button>`;

      return `
        <tr>
          <td><strong>${r.nom}</strong></td>
          <td><span class="badge badge-primary">${r.categorie}</span></td>
          <td style="color:var(--text-muted); font-size:13px;">${r.description || '-'}</td>
          <td style="text-align: right; font-weight: 700;">${r.coutCredits} cr.</td>
          <td>${statusBadge}</td>
          <td style="text-align: center;">${toggleBtn}</td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--danger);">${err.message}</td></tr>`;
  }
}

function openModalCreateRepas() {
  document.getElementById('newRepasNom').value = '';
  document.getElementById('newRepasDesc').value = '';
  document.getElementById('newRepasCout').value = '4';
  openModal('modalCreateRepas');
}

async function handleCreateRepas(e) {
  e.preventDefault();
  const nom = document.getElementById('newRepasNom').value.trim();
  const categorie = document.getElementById('newRepasCategorie').value;
  const coutCredits = parseInt(document.getElementById('newRepasCout').value);
  const description = document.getElementById('newRepasDesc').value.trim();

  try {
    await API.createRepas({ nom, categorie, coutCredits, description });
    UI.toast('Repas créé avec succès !', 'success');
    closeModal('modalCreateRepas');
    loadRepas();
  } catch (err) {
    UI.toast(err.message, 'error');
  }
}

async function toggleRepasActif(id, activer) {
  try {
    if (activer) {
      await API.activerRepas(id);
      UI.toast('Repas activé', 'success');
    } else {
      await API.desactiverRepas(id);
      UI.toast('Repas désactivé (conservé pour historique)', 'info');
    }
    loadRepas();
  } catch (err) {
    UI.toast(err.message, 'error');
  }
}

/* ==========================================================================
   5. COMPOSITION DES MENUS (Maquette 8.7 & UC-10)
   ========================================================================== */

async function initMenusTab() {
  // Set default date to today or tomorrow
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('menuDateInput').value = today;

  if (allRepas.length === 0) {
    allRepas = await API.getRepas().catch(() => []);
  }

  // Populate meal checkboxes
  const repasContainer = document.getElementById('menuRepasList');
  const activeMeals = allRepas.filter((r) => r.actif);

  repasContainer.innerHTML = activeMeals.map((r) => `
    <label style="display:flex; align-items:center; gap:10px; font-size:14px; cursor:pointer;">
      <input type="checkbox" name="menuRepasCheck" value="${r.idRepas}">
      <span><strong>${r.nom}</strong> (${r.categorie} - ${r.coutCredits} cr.)</span>
    </label>
  `).join('');

  loadAdminWeekMenus();
}

async function loadAdminWeekMenus() {
  const container = document.getElementById('adminWeekMenusList');
  container.innerHTML = '<p style="color:var(--text-muted);">Chargement...</p>';

  try {
    const monday = UI.getCurrentMonday();
    const list = await API.getMenuSemaine(monday);

    if (list.length === 0) {
      container.innerHTML = '<p style="color:var(--text-muted);">Aucun menu publié cette semaine.</p>';
      return;
    }

    container.innerHTML = list.map((m) => {
      const repasNames = m.repas && m.repas.length > 0
        ? m.repas.map((r) => r.nom).join(', ')
        : 'Aucun plat';

      return `
        <div class="card" style="padding:14px; border-left: 4px solid var(--primary);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <strong>📅 ${UI.formatDate(m.dateMenu)} — ${m.service}</strong>
            <button class="btn btn-danger btn-sm" onclick="supprimerMenu(${m.idMenu})">Supprimer</button>
          </div>
          <div style="font-size:13px; color:var(--text-muted);">${repasNames}</div>
        </div>
      `;
    }).join('');
  } catch (err) {
    container.innerHTML = `<p style="color:var(--danger);">${err.message}</p>`;
  }
}

async function handleSaveMenu(e) {
  e.preventDefault();
  const dateMenu = document.getElementById('menuDateInput').value;
  const service = document.getElementById('menuServiceInput').value;

  const checkedBoxes = document.querySelectorAll('input[name="menuRepasCheck"]:checked');
  const idsRepas = Array.from(checkedBoxes).map((cb) => parseInt(cb.value));

  if (idsRepas.length === 0) {
    UI.toast('Veuillez cocher au moins un repas pour ce menu.', 'error');
    return;
  }

  try {
    await API.createMenu(dateMenu, service, idsRepas);
    UI.toast('Menu composé et publié avec succès !', 'success');
    loadAdminWeekMenus();
  } catch (err) {
    UI.toast(err.message, 'error');
  }
}

async function supprimerMenu(id) {
  if (!confirm('Voulez-vous vraiment supprimer ce menu ?')) return;
  try {
    await API.deleteMenu(id);
    UI.toast('Menu supprimé', 'info');
    loadAdminWeekMenus();
  } catch (err) {
    UI.toast(err.message, 'error');
  }
}

/* ==========================================================================
   6. PROMOTIONS
   ========================================================================== */

async function loadPromotions() {
  const tbody = document.getElementById('promosTableBody');
  tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Chargement...</td></tr>';

  try {
    const list = await API.getPromotions(true);
    if (list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">Aucune promotion créée</td></tr>';
      return;
    }

    tbody.innerHTML = list.map((p) => `
      <tr>
        <td><strong>${p.titre}</strong></td>
        <td><span class="badge badge-promo">-${p.tauxReduction}%</span></td>
        <td>${UI.formatDate(p.dateDebut)} → ${UI.formatDate(p.dateFin)}</td>
        <td>${p.idRepas ? `Repas #${p.idRepas}` : '<em>Tous les repas</em>'}</td>
        <td>${p.actif ? '<span class="badge badge-success">Active</span>' : '<span class="badge badge-danger">Inactif</span>'}</td>
        <td style="text-align: center;">
          <button class="btn btn-danger btn-sm" onclick="supprimerPromo(${p.idPromotion})">Supprimer</button>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--danger);">${err.message}</td></tr>`;
  }
}

function openModalCreatePromo() {
  const select = document.getElementById('newPromoRepasSelect');
  select.innerHTML = '<option value="">Tous les repas (générale)</option>';
  allRepas.forEach((r) => {
    const opt = document.createElement('option');
    opt.value = r.idRepas;
    opt.textContent = `${r.nom} (${r.categorie})`;
    select.appendChild(opt);
  });

  const today = new Date().toISOString().split('T')[0];
  document.getElementById('newPromoDebut').value = today;
  document.getElementById('newPromoFin').value = today;
  openModal('modalCreatePromo');
}

async function handleCreatePromo(e) {
  e.preventDefault();
  const titre = document.getElementById('newPromoTitre').value.trim();
  const tauxReduction = parseInt(document.getElementById('newPromoTaux').value);
  const idRepasVal = document.getElementById('newPromoRepasSelect').value;
  const idRepas = idRepasVal ? parseInt(idRepasVal) : null;
  const dateDebut = document.getElementById('newPromoDebut').value;
  const dateFin = document.getElementById('newPromoFin').value;
  const description = document.getElementById('newPromoDesc').value.trim();

  try {
    await API.createPromotion({ titre, tauxReduction, idRepas, dateDebut, dateFin, description });
    UI.toast('Promotion créée avec succès !', 'success');
    closeModal('modalCreatePromo');
    loadPromotions();
  } catch (err) {
    UI.toast(err.message, 'error');
  }
}

async function supprimerPromo(id) {
  if (!confirm('Supprimer cette promotion ?')) return;
  try {
    await API.deletePromotion(id);
    UI.toast('Promotion supprimée', 'info');
    loadPromotions();
  } catch (err) {
    UI.toast(err.message, 'error');
  }
}

/* ==========================================================================
   7. ÉVÉNEMENTS
   ========================================================================== */

async function loadEvenements() {
  const tbody = document.getElementById('eventsTableBody');
  tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Chargement...</td></tr>';

  try {
    const list = await API.getEvenements(true);
    if (list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">Aucun événement programmé</td></tr>';
      return;
    }

    tbody.innerHTML = list.map((ev) => `
      <tr>
        <td><strong>${ev.titre}</strong></td>
        <td>${UI.formatDateTime(ev.dateEvenement)}</td>
        <td>${ev.lieu || '-'}</td>
        <td style="color:var(--text-muted); font-size:13px;">${ev.description || '-'}</td>
        <td style="text-align: center;">
          <button class="btn btn-danger btn-sm" onclick="supprimerEvenement(${ev.idEvenement})">Supprimer</button>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--danger);">${err.message}</td></tr>`;
  }
}

function openModalCreateEvent() {
  document.getElementById('newEventTitre').value = '';
  document.getElementById('newEventLieu').value = '';
  document.getElementById('newEventDesc').value = '';
  openModal('modalCreateEvent');
}

async function handleCreateEvent(e) {
  e.preventDefault();
  const titre = document.getElementById('newEventTitre').value.trim();
  const dateEvenement = document.getElementById('newEventDate').value;
  const lieu = document.getElementById('newEventLieu').value.trim();
  const description = document.getElementById('newEventDesc').value.trim();

  try {
    await API.createEvenement({ titre, dateEvenement, lieu, description });
    UI.toast('Événement publié !', 'success');
    closeModal('modalCreateEvent');
    loadEvenements();
  } catch (err) {
    UI.toast(err.message, 'error');
  }
}

async function supprimerEvenement(id) {
  if (!confirm('Supprimer cet événement ?')) return;
  try {
    await API.deleteEvenement(id);
    UI.toast('Événement supprimé', 'info');
    loadEvenements();
  } catch (err) {
    UI.toast(err.message, 'error');
  }
}

async function logoutAdmin() {
  try {
    await API.logout();
  } catch {}
  sessionStorage.removeItem('uniresto_user');
  window.location.href = '../index.html';
}
