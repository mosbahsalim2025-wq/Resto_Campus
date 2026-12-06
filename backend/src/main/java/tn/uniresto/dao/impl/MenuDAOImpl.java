package tn.uniresto.dao.impl;

import tn.uniresto.config.DatabaseConnection;
import tn.uniresto.dao.MenuDAO;
import tn.uniresto.dao.RepasDAO;
import tn.uniresto.exception.EntiteIntrouvableException;
import tn.uniresto.model.Menu;
import tn.uniresto.model.Repas;
import tn.uniresto.model.enums.TypeService;

import java.sql.*;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

public class MenuDAOImpl implements MenuDAO {

    private final RepasDAO repasDAO = new RepasDAOImpl();

    @Override
    public Menu findById(int id) throws SQLException {
        try (Connection cn = DatabaseConnection.getConnection()) {
            return findById(cn, id);
        }
    }

    @Override
    public Menu findById(Connection cn, int id) throws SQLException {
        String sql = "SELECT * FROM menu WHERE id_menu = ?";
        try (PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setInt(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    Menu m = mapMenu(rs);
                    m.setRepas(repasDAO.findByMenu(id));
                    return m;
                }
                throw new EntiteIntrouvableException("Menu " + id);
            }
        }
    }

    @Override
    public List<Menu> findByWeek(LocalDate lundi) throws SQLException {
        LocalDate dimanche = lundi.plusDays(6);
        String sql = "SELECT * FROM menu WHERE date_menu BETWEEN ? AND ? ORDER BY date_menu, service";
        List<Menu> list = new ArrayList<>();
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setDate(1, Date.valueOf(lundi));
            ps.setDate(2, Date.valueOf(dimanche));
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Menu m = mapMenu(rs);
                    m.setRepas(repasDAO.findByMenu(m.getIdMenu()));
                    list.add(m);
                }
            }
        }
        return list;
    }

    @Override
    public int insert(Menu m) throws SQLException {
        String sql = "INSERT INTO menu (date_menu, service) VALUES (?, ?)";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setDate(1, Date.valueOf(m.getDateMenu()));
            ps.setString(2, m.getService().name());
            ps.executeUpdate();
            try (ResultSet rs = ps.getGeneratedKeys()) {
                if (rs.next()) {
                    int id = rs.getInt(1);
                    m.setIdMenu(id);
                    if (m.getRepas() != null) {
                        for (Repas r : m.getRepas()) {
                            addRepas(id, r.getIdRepas());
                        }
                    }
                    return id;
                }
                throw new SQLException("Échec génération ID menu");
            }
        }
    }

    @Override
    public void delete(int id) throws SQLException {
        String sql = "DELETE FROM menu WHERE id_menu = ?";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setInt(1, id);
            ps.executeUpdate();
        }
    }

    @Override
    public void addRepas(int idMenu, int idRepas) throws SQLException {
        String sql = "INSERT IGNORE INTO menu_repas (id_menu, id_repas) VALUES (?, ?)";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setInt(1, idMenu);
            ps.setInt(2, idRepas);
            ps.executeUpdate();
        }
    }

    @Override
    public void removeRepas(int idMenu, int idRepas) throws SQLException {
        String sql = "DELETE FROM menu_repas WHERE id_menu = ? AND id_repas = ?";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setInt(1, idMenu);
            ps.setInt(2, idRepas);
            ps.executeUpdate();
        }
    }

    @Override
    public boolean contientRepas(Connection cn, int idMenu, int idRepas) throws SQLException {
        String sql = "SELECT COUNT(*) FROM menu_repas WHERE id_menu = ? AND id_repas = ?";
        try (PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setInt(1, idMenu);
            ps.setInt(2, idRepas);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() && rs.getInt(1) > 0;
            }
        }
    }

    private Menu mapMenu(ResultSet rs) throws SQLException {
        return new Menu(
                rs.getInt("id_menu"),
                rs.getDate("date_menu").toLocalDate(),
                TypeService.valueOf(rs.getString("service")),
                new ArrayList<>()
        );
    }
}
