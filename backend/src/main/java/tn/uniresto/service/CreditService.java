package tn.uniresto.service;

import tn.uniresto.config.DatabaseConnection;
import tn.uniresto.dao.EtudiantDAO;
import tn.uniresto.dao.TransactionCreditDAO;
import tn.uniresto.dao.impl.EtudiantDAOImpl;
import tn.uniresto.dao.impl.TransactionCreditDAOImpl;
import tn.uniresto.exception.CreditInvalideException;
import tn.uniresto.model.Etudiant;
import tn.uniresto.model.TransactionCredit;
import tn.uniresto.model.enums.TypeOperation;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.List;

public class CreditService {

    private final EtudiantDAO etudiantDAO;
    private final TransactionCreditDAO transactionDAO;

    public CreditService() {
        this.etudiantDAO = new EtudiantDAOImpl();
        this.transactionDAO = new TransactionCreditDAOImpl();
    }

    public int ajusterCredits(int idEtudiant, int montant, String motif, int idAdmin) throws SQLException {
        if (montant == 0) {
            throw new CreditInvalideException("Le montant doit être différent de 0.");
        }
        if (motif == null || motif.isBlank()) {
            throw new CreditInvalideException("Le motif est obligatoire.");
        }

        try (Connection cn = DatabaseConnection.getConnection()) {
            cn.setAutoCommit(false);
            try {
                Etudiant e = etudiantDAO.findByIdForUpdate(cn, idEtudiant);
                int nouveau = e.getSoldeCredits() + montant;
                if (nouveau < 0) {
                    throw new CreditInvalideException("Le solde ne peut pas devenir négatif.");
                }
                etudiantDAO.updateSolde(cn, idEtudiant, nouveau);
                TypeOperation type = (montant > 0) ? TypeOperation.AJOUT : TypeOperation.RETRAIT;
                transactionDAO.insert(cn, new TransactionCredit(
                        idEtudiant, type, montant, nouveau, motif.trim(), idAdmin, null
                ));
                cn.commit();
                return nouveau;
            } catch (SQLException | RuntimeException ex) {
                cn.rollback();
                throw ex;
            }
        }
    }

    public List<TransactionCredit> historique(int idEtudiant) throws SQLException {
        return transactionDAO.findByEtudiant(idEtudiant);
    }
}
