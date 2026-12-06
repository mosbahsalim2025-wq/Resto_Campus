package tn.uniresto.service;

import tn.uniresto.config.DatabaseConnection;
import tn.uniresto.dao.*;
import tn.uniresto.dao.impl.*;
import tn.uniresto.exception.*;
import tn.uniresto.model.*;
import tn.uniresto.model.enums.StatutCommande;
import tn.uniresto.model.enums.StatutCompte;
import tn.uniresto.model.enums.TypeOperation;

import java.sql.Connection;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public class CommandeService {

    private final CommandeDAO commandeDAO;
    private final EtudiantDAO etudiantDAO;
    private final RepasDAO repasDAO;
    private final MenuDAO menuDAO;
    private final PromotionDAO promotionDAO;
    private final TransactionCreditDAO transactionDAO;

    public CommandeService() {
        this.commandeDAO = new CommandeDAOImpl();
        this.etudiantDAO = new EtudiantDAOImpl();
        this.repasDAO = new RepasDAOImpl();
        this.menuDAO = new MenuDAOImpl();
        this.promotionDAO = new PromotionDAOImpl();
        this.transactionDAO = new TransactionCreditDAOImpl();
    }

    public Commande passerCommande(int idEtudiant, int idMenu, Map<Integer, Integer> repasQuantites)
            throws SQLException {
        if (repasQuantites == null || repasQuantites.isEmpty()) {
            throw new BusinessException("Veuillez sélectionner au moins un repas.");
        }

        try (Connection cn = DatabaseConnection.getConnection()) {
            cn.setAutoCommit(false);
            try {
                Etudiant e = etudiantDAO.findByIdForUpdate(cn, idEtudiant);
                if (e.getStatut() != StatutCompte.ACTIF) {
                    throw new CompteSuspenduException();
                }

                Menu menu = menuDAO.findById(cn, idMenu);
                if (menu.getDateMenu().isBefore(LocalDate.now())) {
                    throw new MenuExpireException();
                }

                if (commandeDAO.existeActive(cn, idEtudiant, idMenu)) {
                    throw new CommandeDejaExistanteException();
                }

                Commande c = new Commande(idEtudiant, idMenu);
                for (Map.Entry<Integer, Integer> ligne : repasQuantites.entrySet()) {
                    int idRepas = ligne.getKey();
                    int qte = ligne.getValue();
                    if (qte <= 0) continue;

                    Repas r = repasDAO.findById(cn, idRepas);
                    if (!menuDAO.contientRepas(cn, idMenu, r.getIdRepas())) {
                        throw new RepasHorsMenuException(r.getNom());
                    }

                    Promotion promo = promotionDAO.findActivePour(cn, r.getIdRepas(), LocalDate.now());
                    int cout = (promo == null) ? r.getCoutCredits() : promo.appliquer(r.getCoutCredits());
                    c.ajouterLigne(new LigneCommande(r, qte, cout, promo));
                }

                int total = c.calculerTotal();
                c.setTotalCredits(total);

                if (e.getSoldeCredits() < total) {
                    throw new SoldeInsuffisantException(e.getSoldeCredits(), total);
                }

                commandeDAO.insert(cn, c);
                int nouveauSolde = e.getSoldeCredits() - total;
                etudiantDAO.updateSolde(cn, idEtudiant, nouveauSolde);

                transactionDAO.insert(cn, new TransactionCredit(
                        idEtudiant,
                        TypeOperation.REPAS,
                        -total,
                        nouveauSolde,
                        "Commande #" + c.getIdCommande(),
                        null,
                        c.getIdCommande()
                ));

                cn.commit();
                return c;
            } catch (SQLException | RuntimeException ex) {
                cn.rollback();
                throw ex;
            }
        }
    }

    public void annulerCommande(int idCommande) throws SQLException {
        try (Connection cn = DatabaseConnection.getConnection()) {
            cn.setAutoCommit(false);
            try {
                Commande c = commandeDAO.findById(idCommande);
                if (c.getStatut() != StatutCommande.CONFIRMEE) {
                    throw new BusinessException("Seule une commande confirmée peut être annulée.");
                }

                Menu m = menuDAO.findById(cn, c.getIdMenu());
                // RG-10 : Une commande peut être annulée jusqu'à la veille du service
                if (!m.getDateMenu().isAfter(LocalDate.now())) {
                    throw new BusinessException("Impossible d'annuler : le délai est dépassé (annulation permise jusqu'à la veille).");
                }

                Etudiant e = etudiantDAO.findByIdForUpdate(cn, c.getIdEtudiant());
                int nouveauSolde = e.getSoldeCredits() + c.getTotalCredits();

                commandeDAO.updateStatut(cn, idCommande, StatutCommande.ANNULEE);
                etudiantDAO.updateSolde(cn, c.getIdEtudiant(), nouveauSolde);

                transactionDAO.insert(cn, new TransactionCredit(
                        c.getIdEtudiant(),
                        TypeOperation.REMBOURSEMENT,
                        c.getTotalCredits(),
                        nouveauSolde,
                        "Remboursement Commande #" + idCommande,
                        null,
                        idCommande
                ));

                cn.commit();
            } catch (SQLException | RuntimeException ex) {
                cn.rollback();
                throw ex;
            }
        }
    }

    public List<Commande> historiqueRepas(int idEtudiant) throws SQLException {
        return commandeDAO.findByEtudiant(idEtudiant);
    }
}
