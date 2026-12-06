package tn.uniresto.dao;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.List;
import tn.uniresto.model.Repas;

public interface RepasDAO {

    Repas findById(int id) throws SQLException;

    Repas findById(Connection cn, int id) throws SQLException;

    List<Repas> findAll() throws SQLException;

    List<Repas> findByMenu(int idMenu) throws SQLException;

    int insert(Repas r) throws SQLException;

    void update(Repas r) throws SQLException;

    void setActif(int id, boolean actif) throws SQLException;
}
