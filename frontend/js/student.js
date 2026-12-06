/**
 * UniResto — Logique Espace Étudiant v2
 * Inclut : skeleton loading, confirmation modal, reçu, recherche menu, cart badge
 */

let currentUser = null;
let currentWeekMenus = [];
let activePromotions = [];
let selectedDayIndex = 0;
let selectedService = 'DEJEUNER';

// Panier commande en cours
let currentCmdMenu = null;
let cart = {}; // idRepas -> { repas, quantite, coutUnitaire, promo }

// Toutes les données du menu affichées actuellement (pour le filtre)
let _currentRenderedRepas = [];

window.addEventListener('DOMContentLoaded', async () => {
  try {
    currentUser = await API.getMe();
    if (currentUser.role !== 'ETUDIANT') {
      window.location.href = 'admin.html';
      return;
    }
    updateTopBar();
    initStudent();
  } catch (err) {
    window.location.href = '../index.html';
  }
});

function updateTopBar() {
  if (!currentUser) return;
  document.getElementById('userName').textContent    = `${currentUser.prenom} ${currentUser.nom}`;
  document.getElementById('userMatricule').textContent = `Matricule: ${currentUser.matricule || 'N/A'}`;
  document.getElementById('userSolde').textContent   = currentUser.soldeCredits ?? 0;
  document.getElementById('userAvatar').textContent  = (currentUser.prenom ? currentUser.prenom[0] : 'E').toUpperCase();
}

async function refreshUserData() {
  try {
    currentUser = await API.getMe();
    updateTopBar();
  } catch (e) { console.error(e); }
}

function switchTab(tabName) {
  // Update sidebar active
  ['menu','commande','credits','repas','promos','profil'].forEach((t) => {
    const btn = document.getElementById(`nav${t.charAt(0).toUpperCase() + t.slice(1)}`);
    if (btn) btn.classList.toggle('active', t === tabName);
  });

  // Switch visible section
  document.querySelectorAll('.tab-pane').forEach((p) => p.style.display = 'none');
  const activePane = document.getElementById(`tab-${tabName}`);
  if (activePane) activePane.style.display = 'block';

  // Load data
  if (tabName === 'menu')     loadMenuSemaine();
  if (tabName === 'commande') initCommandeTab();
  if (tabName === 'credits')  loadHistoriqueCredits();
  if (tabName === 'repas')    loadHistoriqueCommandes();
  if (tabName === 'promos')   loadPromosAndEvents();
  if (tabName === 'profil')   loadProfilForm();

  // Close mobile sidebar on nav
  SidebarManager && SidebarManager.close();
}

async function initStudent() {
  await loadPromotions();
  loadMenuSemaine();
}

async function loadPromotions() {
  try { activePromotions = await API.getPromotions(false); }
  catch { activePromotions = []; }
}

/* ==========================================================================
   Emoji par catégorie de repas
   ========================================================================== */
const CATEGORIE_EMOJI = {
  ENTREE:  '🥗',
  PLAT:    '🍽️',
  DESSERT: '🍰',
  BOISSON: '🥤',
};
function emojiForCat(cat) {
  return CATEGORIE_EMOJI[cat] || '🍴';
}

/* ==========================================================================
   1. MENU DE LA SEMAINE
   ========================================================================== */

const DAYS_NAMES = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

async function loadMenuSemaine() {
  const tabsContainer = document.getElementById('menuDayTabs');
  const mealsGrid     = document.getElementById('menuMealsGrid');

  // Skeleton loading
  mealsGrid.innerHTML = UI.skeletonCards(4);

  try {
    const monday = UI.getCurrentMonday();
    currentWeekMenus = await API.getMenuSemaine(monday);

    tabsContainer.innerHTML = '';
    const mondayDate = new Date(monday);

    for (let i = 0; i < 7; i++) {
      const d = new Date(mondayDate);
      d.setDate(mondayDate.getDate() + i);

      const btn = document.createElement('button');
      btn.className = `day-tab ${i === selectedDayIndex ? 'active' : ''}`;
      btn.innerHTML = `${DAYS_NAMES[i]} ${d.getDate()}`;
      btn.onclick = () => {
        selectedDayIndex = i;
        document.querySelectorAll('.day-tab').forEach((b, idx) => b.classList.toggle('active', idx === i));
        // Reset search
        const si = document.getElementById('menuSearchInput');
        if (si) si.value = '';
        renderMenuMeals();
      };
      tabsContainer.appendChild(btn);
    }

    renderMenuMeals();
  } catch (err) {
    mealsGrid.innerHTML = `<div class="empty-state"><span class="empty-icon">❌</span><h4>Erreur de chargement</h4><p>${err.message}</p></div>`;
  }
}

function selectMenuService(service) {
  selectedService = service;
  document.getElementById('btnServiceDej').classList.toggle('active', service === 'DEJEUNER');
  document.getElementById('btnServiceDin').classList.toggle('active', service === 'DINER');
  const si = document.getElementById('menuSearchInput');
  if (si) si.value = '';
  renderMenuMeals();
}

function renderMenuMeals(filterText = '') {
  const mealsGrid    = document.getElementById('menuMealsGrid');
  const mondayDate   = new Date(UI.getCurrentMonday());
  mondayDate.setDate(mondayDate.getDate() + selectedDayIndex);
  const targetDateStr = mondayDate.toISOString().split('T')[0];

  const menu = currentWeekMenus.find(
    (m) => m.dateMenu === targetDateStr && m.service === selectedService
  );

  if (!menu || !menu.repas || menu.repas.length === 0) {
    mealsGrid.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">🍽️</span>
        <h4>Aucun menu publié pour ce service</h4>
        <p>Le restaurant universitaire n'a pas encore composé le menu de ce créneau.</p>
      </div>`;
    _currentRenderedRepas = [];
    return;
  }

  // Apply filter
  _currentRenderedRepas = menu.repas;
  const repasFiltered = filterText
    ? menu.repas.filter((r) =>
        r.nom.toLowerCase().includes(filterText.toLowerCase()) ||
        (r.description || '').toLowerCase().includes(filterText.toLowerCase()) ||
        r.categorie.toLowerCase().includes(filterText.toLowerCase())
      )
    : menu.repas;

  if (repasFiltered.length === 0) {
    mealsGrid.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">🔍</span>
        <h4>Aucun résultat pour "${filterText}"</h4>
        <p>Essayez un autre terme de recherche.</p>
      </div>`;
    return;
  }

  mealsGrid.innerHTML = repasFiltered.map((r) => {
    const promo = activePromotions.find((p) => p.idRepas === r.idRepas || p.idRepas === null);
    let coutAffiche = r.coutCredits;
    let badgeHtml   = '';

    if (promo) {
      const coutReduit = Math.ceil(r.coutCredits * (100 - promo.tauxReduction) / 100.0);
      badgeHtml   = `<span class="badge badge-promo">-${promo.tauxReduction}%</span>`;
      coutAffiche = `<span style="text-decoration:line-through; color:var(--text-muted); font-size:13px; margin-right:4px;">${r.coutCredits}</span>${coutReduit}`;
    }

    return `
      <div class="meal-card" data-cat="${r.categorie}">
        <div>
          <span class="meal-emoji">${emojiForCat(r.categorie)}</span>
          <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:4px;">
            <span class="meal-badge">${r.categorie}</span>
            ${badgeHtml}
          </div>
          <div class="meal-title">${r.nom}</div>
          <div class="meal-desc">${r.description || 'Spécialité du chef préparée au campus.'}</div>
        </div>
        <div class="meal-footer">
          <span class="meal-price">${coutAffiche} cr.</span>
          <button class="btn btn-primary btn-sm" onclick="quickAddMealToOrder('${targetDateStr}', '${menu.service}', ${r.idRepas})">
            + Ajouter
          </button>
        </div>
      </div>`;
  }).join('');
}

function filterMenuMeals(text) {
  renderMenuMeals(text);
}

function quickAddMealToOrder(date, service, idRepas) {
  switchTab('commande');
  setTimeout(() => {
    const select = document.getElementById('cmdDateSelect');
    if (select) {
      let opt = Array.from(select.options).find(o => o.value === date);
      if (!opt) {
        opt = document.createElement('option');
        opt.value = date;
        opt.textContent = date;
        select.appendChild(opt);
      }
      select.value = date;
    }
    const serviceSelect = document.getElementById('cmdServiceSelect');
    if (serviceSelect) serviceSelect.value = service;
    onCmdDateOrServiceChange(() => addRepasToCart(idRepas));
  }, 200);
}

/* ==========================================================================
   2. CHOIX DES REPAS & COMMANDE
   ========================================================================== */

async function initCommandeTab() {
  const dateSelect = document.getElementById('cmdDateSelect');
  const monday = UI.getCurrentMonday();
  if (currentWeekMenus.length === 0) {
    currentWeekMenus = await API.getMenuSemaine(monday).catch(() => []);
  }

  // Si le sélecteur n'est pas encore initialisé, on couvre la semaine courante et suivante (14 jours)
  if (dateSelect.options.length === 0) {
    const mondayDate = new Date(monday);
    for (let i = 0; i < 14; i++) {
      const d = new Date(mondayDate);
      d.setDate(mondayDate.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];
      const opt = document.createElement('option');
      opt.value = dateStr;
      opt.textContent = `${d.toLocaleDateString('fr-FR', { weekday:'short', day:'numeric', month:'short' })} (${dateStr})`;
      dateSelect.appendChild(opt);
    }
    // Sélection par défaut sur la date du jour si disponible
    const todayStr = new Date().toISOString().split('T')[0];
    if (Array.from(dateSelect.options).some(o => o.value === todayStr)) {
      dateSelect.value = todayStr;
    }
    await onCmdDateOrServiceChange();
  } else {
    // Déjà initialisé : on réactualise le catalogue et le panier sans vider la sélection
    renderCmdAvailableMeals();
    updateCartUI();
  }
}

function getMondayOfDate(dateStr) {
  const d = new Date(dateStr);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  return monday.toISOString().split('T')[0];
}

async function onCmdDateOrServiceChange(callback) {
  const date = document.getElementById('cmdDateSelect').value;
  const service = document.getElementById('cmdServiceSelect').value;

  // Réinitialisation du panier pour le nouveau créneau
  cart = {};
  updateCartUI(); // Met à jour le panier, le total et les badges en temps réel

  currentCmdMenu = currentWeekMenus.find((m) => m.dateMenu === date && m.service === service);

  // Si le menu n'est pas encore dans la semaine courante en cache, on charge la semaine de cette date
  if (!currentCmdMenu && date) {
    const mondayOfDate = getMondayOfDate(date);
    try {
      const moreMenus = await API.getMenuSemaine(mondayOfDate);
      if (moreMenus && moreMenus.length > 0) {
        moreMenus.forEach((nm) => {
          if (!currentWeekMenus.some((m) => m.idMenu === nm.idMenu)) {
            currentWeekMenus.push(nm);
          }
        });
        currentCmdMenu = currentWeekMenus.find((m) => m.dateMenu === date && m.service === service);
      }
    } catch {}
  }

  renderCmdAvailableMeals();

  if (callback) callback();
}

function renderCmdAvailableMeals() {
  const container = document.getElementById('cmdAvailableMeals');
  if (!container) return;

  const date = document.getElementById('cmdDateSelect')?.value;
  const service = document.getElementById('cmdServiceSelect')?.value;

  if (!currentCmdMenu || !currentCmdMenu.repas || currentCmdMenu.repas.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">📅</span>
        <h4>Aucun menu disponible</h4>
        <p>Pas de menu pour le ${date || ''} (${service || ''}).</p>
      </div>`;
    return;
  }

  container.innerHTML = currentCmdMenu.repas.map((r) => {
    const promo = activePromotions.find((p) => p.idRepas === r.idRepas || p.idRepas === null);
    const coutFinal = promo ? Math.ceil(r.coutCredits * (100 - promo.tauxReduction) / 100.0) : r.coutCredits;
    const badgeHtml = promo ? `<span class="badge badge-promo" style="margin-left:auto;">-${promo.tauxReduction}%</span>` : '';

    return `
      <div class="meal-card" data-cat="${r.categorie}">
        <div>
          <span class="meal-emoji">${emojiForCat(r.categorie)}</span>
          <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:4px;">
            <span class="meal-badge">${r.categorie}</span>
            ${badgeHtml}
          </div>
          <div class="meal-title">${r.nom}</div>
          <div class="meal-desc">${r.description || ''}</div>
        </div>
        <div class="meal-footer">
          <span class="meal-price">${coutFinal} cr.</span>
          <button class="btn btn-primary btn-sm" onclick="addRepasToCart(${r.idRepas})">+ Ajouter</button>
        </div>
      </div>`;
  }).join('');
}

function addRepasToCart(idRepas) {
  if (!currentCmdMenu) return;
  const repas = currentCmdMenu.repas.find((r) => r.idRepas === idRepas);
  if (!repas) return;

  const promo = activePromotions.find((p) => p.idRepas === idRepas || p.idRepas === null);
  const coutFinal = promo ? Math.ceil(repas.coutCredits * (100 - promo.tauxReduction) / 100.0) : repas.coutCredits;

  if (cart[idRepas]) {
    cart[idRepas].quantite += 1;
  } else {
    cart[idRepas] = { repas, quantite: 1, coutUnitaire: coutFinal, promo };
  }
  updateCartUI();
}

function removeRepasFromCart(idRepas) {
  if (cart[idRepas]) {
    cart[idRepas].quantite -= 1;
    if (cart[idRepas].quantite <= 0) delete cart[idRepas];
  }
  updateCartUI();
}

function updateCartBadge() {
  const total = Object.values(cart).reduce((s, i) => s + i.quantite, 0);

  // 1. Badge dans la barre latérale (Sidebar)
  const navBadge = document.getElementById('cartBadge');
  if (navBadge) {
    if (total > 0) {
      navBadge.textContent = total;
      navBadge.style.display = 'inline-flex';
    } else {
      navBadge.textContent = '0';
      navBadge.style.display = 'none';
    }
  }

  // 2. Badge dans le titre "Ma sélection"
  const countHeader = document.getElementById('cartCountHeader');
  if (countHeader) {
    if (total > 0) {
      countHeader.textContent = `${total} plat${total > 1 ? 's' : ''}`;
      countHeader.style.display = 'inline-flex';
    } else {
      countHeader.textContent = '0';
      countHeader.style.display = 'none';
    }
  }
}

function updateCartUI() {
  const container = document.getElementById('cmdCartList');
  const items = Object.values(cart);

  // Mise à jour immédiate et synchrone de tous les compteurs (badge sidebar + titre)
  updateCartBadge();

  if (items.length === 0) {
    container.innerHTML = `
      <p style="color:var(--text-muted); font-size:13px; text-align:center; padding-top:30px;">
        Aucun repas sélectionné.<br>Cliquez sur "+ Ajouter" pour composer votre plateau.
      </p>`;
    document.getElementById('cmdTotalVal').textContent = '0 cr.';
    document.getElementById('cmdSoldeApresVal').textContent = `${currentUser?.soldeCredits ?? 0} cr.`;
    const btnConfirm = document.getElementById('btnConfirmerCommande');
    if (btnConfirm) {
      btnConfirm.disabled = true;
      btnConfirm.textContent = '✓ Confirmer mon plateau';
    }
    return;
  }

  let total = 0;
  container.innerHTML = items.map((item) => {
    const subtotal = item.coutUnitaire * item.quantite;
    total += subtotal;
    return `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
        <div>
          <div style="font-weight:700; font-size:14px;">${emojiForCat(item.repas.categorie)} ${item.repas.nom}</div>
          <div style="font-size:12px; color:var(--text-muted);">${item.coutUnitaire} cr. × ${item.quantite}</div>
        </div>
        <div style="display:flex; align-items:center; gap:6px;">
          <span style="font-weight:700;">${subtotal} cr.</span>
          <button class="btn btn-secondary btn-sm" style="padding:2px 8px;" onclick="removeRepasFromCart(${item.repas.idRepas})">−</button>
          <button class="btn btn-secondary btn-sm" style="padding:2px 8px;" onclick="addRepasToCart(${item.repas.idRepas})">+</button>
        </div>
      </div>`;
  }).join('');

  const soldeApres = (currentUser?.soldeCredits ?? 0) - total;
  document.getElementById('cmdTotalVal').textContent = `${total} cr.`;
  const soldeApresEl = document.getElementById('cmdSoldeApresVal');
  soldeApresEl.textContent = `${soldeApres} cr.`;

  const btnConfirm = document.getElementById('btnConfirmerCommande');
  if (soldeApres < 0) {
    soldeApresEl.style.color = 'var(--danger)';
    btnConfirm.disabled = true;
    btnConfirm.textContent = '⚠️ Solde insuffisant';
  } else {
    soldeApresEl.style.color = 'var(--success-dark)';
    btnConfirm.disabled = false;
    btnConfirm.textContent = '✓ Confirmer mon plateau';
  }
}

/* ==========================================================================
   Modal de confirmation (Reçu avant validation)
   ========================================================================== */

function showConfirmationModal() {
  const items = Object.values(cart);
  if (items.length === 0 || !currentCmdMenu) {
    UI.toast('Votre panier est vide. Veuillez ajouter des repas.', 'warning');
    return;
  }

  // Réinitialisation SYSTÉMATIQUE des boutons pour éviter qu'ils restent bloqués
  const finalBtn = document.getElementById('btnFinalConfirm');
  if (finalBtn) {
    finalBtn.disabled = false;
    finalBtn.textContent = '✓ Valider la commande';
  }
  const btn = document.getElementById('btnConfirmerCommande');
  if (btn) {
    btn.disabled = false;
    btn.textContent = '✓ Confirmer mon plateau';
  }

  let total = 0;
  const rows = items.map((item) => {
    const sub = item.coutUnitaire * item.quantite;
    total += sub;
    return `
      <div class="receipt-item">
        <span>${emojiForCat(item.repas.categorie)} ${item.repas.nom} × ${item.quantite}</span>
        <span style="font-weight:700;">${sub} cr.</span>
      </div>`;
  }).join('');

  const dateLabel = currentCmdMenu.dateMenu;
  const serviceLabel = currentCmdMenu.service === 'DEJEUNER' ? '☀️ Déjeuner' : '🌙 Dîner';
  const soldeApres = (currentUser?.soldeCredits ?? 0) - total;

  document.getElementById('confirmModalBody').innerHTML = `
    <div style="background:var(--surface-alt); border-radius:var(--radius-md); padding:14px; margin-bottom:16px; font-size:13px; color:var(--text-muted);">
      📅 ${dateLabel} — ${serviceLabel}
    </div>
    ${rows}
    <div class="receipt-total">
      <span>Total à débiter</span>
      <span style="color:var(--primary);">${total} crédits</span>
    </div>
    <div style="display:flex; justify-content:space-between; font-size:13px; margin-top:10px; color:var(--text-muted);">
      <span>Solde restant après commande</span>
      <span style="font-weight:700; color:${soldeApres < 0 ? 'var(--danger)' : 'var(--success-dark)'};">${soldeApres} crédits</span>
    </div>
  `;

  document.getElementById('confirmModal').classList.add('show');
}

function closeConfirmModal() {
  document.getElementById('confirmModal').classList.remove('show');

  // Rétablissement propre des boutons
  const finalBtn = document.getElementById('btnFinalConfirm');
  if (finalBtn) {
    finalBtn.disabled = false;
    finalBtn.textContent = '✓ Valider la commande';
  }
  const btn = document.getElementById('btnConfirmerCommande');
  if (btn) {
    btn.disabled = Object.keys(cart).length === 0;
    btn.textContent = '✓ Confirmer mon plateau';
  }
}

function closeReceiptModal() {
  document.getElementById('receiptModal').classList.remove('show');
}

async function confirmerCommande() {
  if (!currentCmdMenu || Object.keys(cart).length === 0) return;

  const btn = document.getElementById('btnConfirmerCommande');
  const finalBtn = document.getElementById('btnFinalConfirm');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Confirmation...'; }
  if (finalBtn) { finalBtn.disabled = true; finalBtn.textContent = '⏳ Envoi en cours...'; }

  const repasMap = {};
  for (const [id, item] of Object.entries(cart)) repasMap[id] = item.quantite;

  // Sauvegarde des articles du plateau avant réinitialisation
  const items = Object.values(cart);
  let total = 0;
  const rows = items.map((item) => {
    const sub = item.coutUnitaire * item.quantite;
    total += sub;
    return `<div class="receipt-item"><span>${emojiForCat(item.repas.categorie)} ${item.repas.nom} × ${item.quantite}</span><span style="font-weight:700;">${sub} cr.</span></div>`;
  }).join('');

  try {
    const cmd = await API.passerCommande(currentCmdMenu.idMenu, repasMap);

    // Fermeture de la modale de confirmation
    closeConfirmModal();

    // Affichage de la modale du reçu
    document.getElementById('receiptModalBody').innerHTML = `
      <div style="text-align:center; margin-bottom:20px;">
        <div style="font-size:48px; margin-bottom:8px;">🎉</div>
        <div style="font-size:14px; color:var(--text-muted);">Commande <strong>#${cmd.idCommande}</strong> confirmée !</div>
      </div>
      ${rows}
      <div class="receipt-total">
        <span>Total débité</span>
        <span style="color:var(--primary);">${total} crédits</span>
      </div>
    `;
    document.getElementById('receiptModal').classList.add('show');

    // Réinitialisation du panier
    cart = {};
    updateCartUI(); // Réinitialise l'affichage et synchronise les badges
    await refreshUserData();
  } catch (err) {
    UI.toast(err.message, 'error');
  } finally {
    // Garantit que le bouton "Envoi..." ne reste JAMAIS bloqué, même en cas d'erreur réseau
    if (finalBtn) {
      finalBtn.disabled = false;
      finalBtn.textContent = '✓ Valider la commande';
    }
    if (btn) {
      btn.disabled = Object.keys(cart).length === 0;
      btn.textContent = '✓ Confirmer mon plateau';
    }
  }
}

/* ==========================================================================
   3. HISTORIQUE DES CRÉDITS
   ========================================================================== */

async function loadHistoriqueCredits() {
  const tbody = document.getElementById('creditsTableBody');
  tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">⏳ Chargement...</td></tr>';

  try {
    const list = await API.getHistoriqueCredits();
    if (!list || list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">Aucune transaction enregistrée</td></tr>';
      return;
    }

    tbody.innerHTML = list.map((tx) => {
      const isPositive   = tx.montant > 0;
      const badgeClass   = tx.typeOperation === 'AJOUT' ? 'badge-success' : tx.typeOperation === 'REMBOURSEMENT' ? 'badge-primary' : 'badge-danger';
      const montantAffiche = isPositive ? `+${tx.montant}` : `${tx.montant}`;
      const montantColor   = isPositive ? 'var(--success-dark)' : 'var(--danger)';

      return `
        <tr>
          <td>${UI.formatDateTime(tx.dateOperation)}</td>
          <td><span class="badge ${badgeClass}">${tx.typeOperation}</span></td>
          <td>${tx.motif || '-'}</td>
          <td style="text-align:right; font-weight:700; color:${montantColor}; font-feature-settings:'tnum';">${montantAffiche} cr.</td>
          <td style="text-align:right; font-weight:700; font-feature-settings:'tnum';">${tx.soldeApres} cr.</td>
        </tr>`;
    }).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--danger);">${err.message}</td></tr>`;
  }
}

/* ==========================================================================
   4. HISTORIQUE DES COMMANDES DE REPAS
   ========================================================================== */

async function loadHistoriqueCommandes() {
  const tbody = document.getElementById('commandesTableBody');
  tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">⏳ Chargement...</td></tr>';

  try {
    const list = await API.getHistoriqueRepas();
    if (!list || list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">Aucune commande passée</td></tr>';
      return;
    }

    tbody.innerHTML = list.map((cmd) => {
      const statusBadge = cmd.statut === 'CONFIRMEE'
        ? '<span class="badge badge-success">✓ Confirmée</span>'
        : '<span class="badge badge-danger">✕ Annulée</span>';

      const lignesTexte = cmd.lignes && cmd.lignes.length > 0
        ? cmd.lignes.map((l) => `${l.repas ? l.repas.nom : 'Repas'} ×${l.quantite}`).join(', ')
        : 'Plateau repas';

      let cancelBtn = '-';
      if (cmd.statut === 'CONFIRMEE') {
        cancelBtn = `<button class="btn btn-danger btn-sm" onclick="annulerCommande(${cmd.idCommande})">Annuler</button>`;
      }

      return `
        <tr>
          <td><strong>#${cmd.idCommande}</strong></td>
          <td>${UI.formatDateTime(cmd.dateCommande)}</td>
          <td style="max-width:200px; white-space:normal; font-size:13px;">${lignesTexte}</td>
          <td style="text-align:right; font-weight:700;">${cmd.totalCredits} cr.</td>
          <td>${statusBadge}</td>
          <td style="text-align:center;">${cancelBtn}</td>
        </tr>`;
    }).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--danger);">${err.message}</td></tr>`;
  }
}

async function annulerCommande(id) {
  if (!confirm(`Êtes-vous sûr de vouloir annuler la commande #${id} ?\nLes crédits seront automatiquement remboursés sur votre solde.`)) return;

  try {
    await API.annulerCommande(id);
    UI.toast('Commande annulée et crédits remboursés !', 'success');
    await refreshUserData();
    loadHistoriqueCommandes();
  } catch (err) {
    UI.toast(err.message, 'error');
  }
}

/* ==========================================================================
   5. PROMOTIONS & ÉVÉNEMENTS
   ========================================================================== */

async function loadPromosAndEvents() {
  const promosGrid = document.getElementById('studentPromosGrid');
  const eventsGrid = document.getElementById('studentEventsGrid');

  try {
    const promos = await API.getPromotions(false);
    if (promos.length === 0) {
      promosGrid.innerHTML = `<div class="empty-state"><span class="empty-icon">🏷️</span><h4>Aucune promotion active</h4><p>Revenez bientôt pour des offres spéciales !</p></div>`;
    } else {
      promosGrid.innerHTML = promos.map((p) => `
        <div class="card" style="border-left:4px solid var(--accent);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <h4 style="font-size:16px; font-weight:700;">${p.titre}</h4>
            <span class="badge badge-promo">-${p.tauxReduction}%</span>
          </div>
          <p style="font-size:13px; color:var(--text-muted); margin-bottom:12px;">${p.description || ''}</p>
          <div style="font-size:12px; color:var(--text-muted);">
            📅 Valable du ${UI.formatDate(p.dateDebut)} au ${UI.formatDate(p.dateFin)}
          </div>
        </div>
      `).join('');
    }

    const events = await API.getEvenements(false);
    if (events.length === 0) {
      eventsGrid.innerHTML = `<div class="empty-state"><span class="empty-icon">🎉</span><h4>Aucun événement programmé</h4><p>Des événements seront annoncés prochainement.</p></div>`;
    } else {
      eventsGrid.innerHTML = events.map((ev) => `
        <div class="card" style="border-left:4px solid var(--primary);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <h4 style="font-size:16px; font-weight:700;">${ev.titre}</h4>
            <span class="badge badge-primary">Campus</span>
          </div>
          <p style="font-size:13px; color:var(--text-muted); margin-bottom:12px;">${ev.description || ''}</p>
          <div style="font-size:12px; color:var(--text-muted); display:flex; gap:16px;">
            <span>📍 ${ev.lieu || 'Restaurant universitaire'}</span>
            <span>📅 ${UI.formatDateTime(ev.dateEvenement)}</span>
          </div>
        </div>
      `).join('');
    }
  } catch (err) { console.error(err); }
}

/* ==========================================================================
   6. PARAMÈTRES DU PROFIL
   ========================================================================== */

function loadProfilForm() {
  if (!currentUser) return;
  document.getElementById('profilNom').value    = currentUser.nom    || '';
  document.getElementById('profilPrenom').value = currentUser.prenom || '';
  document.getElementById('profilEmail').value  = currentUser.email  || '';
}

async function handleUpdateName(e) {
  e.preventDefault();
  const nom    = document.getElementById('profilNom').value.trim();
  const prenom = document.getElementById('profilPrenom').value.trim();
  try {
    await API.changerNom(nom, prenom);
    currentUser.nom = nom; currentUser.prenom = prenom;
    updateTopBar();
    UI.toast('Nom et prénom mis à jour !', 'success');
  } catch (err) { UI.toast(err.message, 'error'); }
}

async function handleUpdatePassword(e) {
  e.preventDefault();
  const ancien  = document.getElementById('profilAncienMdp').value;
  const nouveau = document.getElementById('profilNouveauMdp').value;
  try {
    await API.changerMotDePasse(ancien, nouveau);
    document.getElementById('profilAncienMdp').value  = '';
    document.getElementById('profilNouveauMdp').value = '';
    UI.toast('Mot de passe changé avec succès !', 'success');
  } catch (err) { UI.toast(err.message, 'error'); }
}

async function logout() {
  try { await API.logout(); } catch {}
  sessionStorage.removeItem('uniresto_user');
  window.location.href = '../index.html';
}
