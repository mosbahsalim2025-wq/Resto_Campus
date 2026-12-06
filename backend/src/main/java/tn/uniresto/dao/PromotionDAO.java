package tn.uniresto.dao;

import java.sql.Connection;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;
import tn.uniresto.model.Promotion;

public interface PromotionDAO {

    List<Promotion> findAll() throws SQLException;

    List<Promotion> findActives(LocalDate date) throws SQLException;

    Promotion findActivePour(Connection cn, int idRepas, LocalDate date) throws SQLException;

    int insert(Promotion p) throws SQLException;

    void update(Promotion p) throws SQLException;

    void delete(int id) throws SQLException;
}
