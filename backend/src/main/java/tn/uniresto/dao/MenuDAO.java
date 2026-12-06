package tn.uniresto.dao;

import java.sql.Connection;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;
import tn.uniresto.model.Menu;

public interface MenuDAO {

    Menu findById(int id) throws SQLException;

    Menu findById(Connection cn, int id) throws SQLException;

    List<Menu> findByWeek(LocalDate lundi) throws SQLException;

    int insert(Menu m) throws SQLException;

    void delete(int id) throws SQLException;

    void addRepas(int idMenu, int idRepas) throws SQLException;

    void removeRepas(int idMenu, int idRepas) throws SQLException;

    boolean contientRepas(Connection cn, int idMenu, int idRepas) throws SQLException;
}
