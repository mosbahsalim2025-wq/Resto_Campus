package tn.uniresto.service;

import tn.uniresto.dao.MenuDAO;
import tn.uniresto.dao.RepasDAO;
import tn.uniresto.dao.impl.MenuDAOImpl;
import tn.uniresto.dao.impl.RepasDAOImpl;
import tn.uniresto.exception.BusinessException;
import tn.uniresto.model.Menu;
import tn.uniresto.model.Repas;
import tn.uniresto.model.enums.TypeService;

import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

public class MenuService {

    private final MenuDAO menuDAO;
    private final RepasDAO repasDAO;

    public MenuService() {
        this.menuDAO = new MenuDAOImpl();
        this.repasDAO = new RepasDAOImpl();
    }

    public Menu composerMenu(LocalDate date, TypeService service, List<Integer> idsRepas) throws SQLException {
        if (date == null || service == null) {
            throw new BusinessException("Date et service sont obligatoires.");
        }

        List<Repas> repasSelectionnes = new ArrayList<>();
        if (idsRepas != null) {
            for (int idRepas : idsRepas) {
                repasSelectionnes.add(repasDAO.findById(idRepas));
            }
        }

        Menu m = new Menu(0, date, service, repasSelectionnes);
        int id = menuDAO.insert(m);
        return menuDAO.findById(id);
    }

    public List<Menu> menuDeLaSemaine(LocalDate lundi) throws SQLException {
        if (lundi == null) {
            lundi = LocalDate.now();
        }
        return menuDAO.findByWeek(lundi);
    }

    public void supprimerMenu(int id) throws SQLException {
        menuDAO.delete(id);
    }

    public Menu trouverParId(int id) throws SQLException {
        return menuDAO.findById(id);
    }
}
