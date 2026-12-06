package tn.uniresto.dao;

import java.sql.SQLException;
import java.util.List;
import tn.uniresto.model.Evenement;

public interface EvenementDAO {

    List<Evenement> findAll() throws SQLException;

    List<Evenement> findUpcoming() throws SQLException;

    Evenement findById(int id) throws SQLException;

    int insert(Evenement e) throws SQLException;

    void update(Evenement e) throws SQLException;

    void delete(int id) throws SQLException;
}
