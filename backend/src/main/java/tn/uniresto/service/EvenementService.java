package tn.uniresto.service;

import tn.uniresto.dao.EvenementDAO;
import tn.uniresto.dao.impl.EvenementDAOImpl;
import tn.uniresto.exception.BusinessException;
import tn.uniresto.model.Evenement;
import tn.uniresto.util.Validator;

import java.sql.SQLException;
import java.util.List;

public class EvenementService {

    private final EvenementDAO evenementDAO;

    public EvenementService() {
        this.evenementDAO = new EvenementDAOImpl();
    }

    public Evenement creer(Evenement e) throws SQLException {
        if (!Validator.isNotBlank(e.getTitre())) {
            throw new BusinessException("Le titre de l'événement est obligatoire.");
        }
        if (e.getDateEvenement() == null) {
            throw new BusinessException("La date de l'événement est obligatoire.");
        }
        int id = evenementDAO.insert(e);
        return evenementDAO.findById(id);
    }

    public void modifier(Evenement e) throws SQLException {
        if (!Validator.isNotBlank(e.getTitre())) {
            throw new BusinessException("Le titre de l'événement est obligatoire.");
        }
        evenementDAO.update(e);
    }

    public void supprimer(int id) throws SQLException {
        evenementDAO.delete(id);
    }

    public List<Evenement> evenementsAVenir() throws SQLException {
        return evenementDAO.findUpcoming();
    }

    public List<Evenement> listerTous() throws SQLException {
        return evenementDAO.findAll();
    }
}
