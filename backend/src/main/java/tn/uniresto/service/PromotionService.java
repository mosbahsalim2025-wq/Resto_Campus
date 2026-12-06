package tn.uniresto.service;

import tn.uniresto.dao.PromotionDAO;
import tn.uniresto.dao.impl.PromotionDAOImpl;
import tn.uniresto.exception.BusinessException;
import tn.uniresto.model.Promotion;

import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;

public class PromotionService {

    private final PromotionDAO promotionDAO;

    public PromotionService() {
        this.promotionDAO = new PromotionDAOImpl();
    }

    public Promotion creer(Promotion p) throws SQLException {
        if (p.getTauxReduction() < 1 || p.getTauxReduction() > 100) {
            throw new BusinessException("Le taux de réduction doit être compris entre 1 et 100.");
        }
        if (p.getDateDebut() == null || p.getDateFin() == null) {
            throw new BusinessException("Les dates de début et de fin sont obligatoires.");
        }
        if (p.getDateFin().isBefore(p.getDateDebut())) {
            throw new BusinessException("La date de fin doit être postérieure ou égale à la date de début.");
        }
        int id = promotionDAO.insert(p);
        p.setIdPromotion(id);
        return p;
    }

    public void modifier(Promotion p) throws SQLException {
        if (p.getTauxReduction() < 1 || p.getTauxReduction() > 100) {
            throw new BusinessException("Le taux de réduction doit être compris entre 1 et 100.");
        }
        if (p.getDateFin().isBefore(p.getDateDebut())) {
            throw new BusinessException("La date de fin doit être postérieure ou égale à la date de début.");
        }
        promotionDAO.update(p);
    }

    public void supprimer(int id) throws SQLException {
        promotionDAO.delete(id);
    }

    public List<Promotion> promotionsActives(LocalDate date) throws SQLException {
        if (date == null) date = LocalDate.now();
        return promotionDAO.findActives(date);
    }

    public List<Promotion> listerToutes() throws SQLException {
        return promotionDAO.findAll();
    }
}
