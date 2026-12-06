package tn.uniresto.service;

import tn.uniresto.dao.RepasDAO;
import tn.uniresto.dao.impl.RepasDAOImpl;
import tn.uniresto.exception.BusinessException;
import tn.uniresto.model.Repas;
import tn.uniresto.util.Validator;

import java.sql.SQLException;
import java.util.List;

public class RepasService {

    private final RepasDAO repasDAO;

    public RepasService() {
        this.repasDAO = new RepasDAOImpl();
    }

    public Repas creer(Repas r) throws SQLException {
        if (!Validator.isValidName(r.getNom())) {
            throw new BusinessException("Le nom du repas est invalide.");
        }
        if (!Validator.isPositive(r.getCoutCredits())) {
            throw new BusinessException("Le coût en crédits doit être strictement supérieur à 0.");
        }
        int id = repasDAO.insert(r);
        return repasDAO.findById(id);
    }

    public void modifier(Repas r) throws SQLException {
        if (!Validator.isValidName(r.getNom())) {
            throw new BusinessException("Le nom du repas est invalide.");
        }
        if (!Validator.isPositive(r.getCoutCredits())) {
            throw new BusinessException("Le coût en crédits doit être strictement supérieur à 0.");
        }
        repasDAO.update(r);
    }

    public void desactiver(int id) throws SQLException {
        repasDAO.setActif(id, false);
    }

    public void activer(int id) throws SQLException {
        repasDAO.setActif(id, true);
    }

    public List<Repas> lister() throws SQLException {
        return repasDAO.findAll();
    }

    public Repas trouverParId(int id) throws SQLException {
        return repasDAO.findById(id);
    }
}
