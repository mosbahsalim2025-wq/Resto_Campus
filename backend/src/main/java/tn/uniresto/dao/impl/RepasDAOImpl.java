package tn.uniresto.dao.impl;

import tn.uniresto.config.DatabaseConnection;
import tn.uniresto.dao.RepasDAO;
import tn.uniresto.exception.EntiteIntrouvableException;
import tn.uniresto.model.Repas;
import tn.uniresto.model.enums.Categorie;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class RepasDAOImpl implements RepasDAO {

    @Override
    public Repas findById(int id) throws SQLException {
        try (Connection cn = DatabaseConnection.getConnection()) {
            return findById(cn, id);
        }
    }

    @Override
    public Repas findById(Connection cn, int id) throws SQLException {
        String sql = "SELECT * FROM repas WHERE id_repas = ?";
        try (PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setInt(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapRepas(rs);
                }
                throw new EntiteIntrouvableException("Repas " + id);
            }
        }
    }

    @Override
    public List<Repas> findAll() throws SQLException {
        String sql = "SELECT * FROM repas ORDER BY categorie, nom";
        List<Repas> list = new ArrayList<>();
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                list.add(mapRepas(rs));
            }
        }
        return list;
    }

    @Override
    public List<Repas> findByMenu(int idMenu) throws SQLException {
        String sql = "SELECT r.* FROM repas r "
                   + "JOIN menu_repas mr ON mr.id_repas = r.id_repas "
                   + "WHERE mr.id_menu = ? AND r.actif = TRUE "
                   + "ORDER BY r.categorie, r.nom";
        List<Repas> list = new ArrayList<>();
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setInt(1, idMenu);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapRepas(rs));
                }
            }
        }
        return list;
    }

    @Override
    public int insert(Repas r) throws SQLException {
        String sql = "INSERT INTO repas (nom, description, categorie, cout_credits, image_path, actif) VALUES (?, ?, ?, ?, ?, ?)";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, r.getNom());
            ps.setString(2, r.getDescription());
            ps.setString(3, r.getCategorie().name());
            ps.setInt(4, r.getCoutCredits());
            ps.setString(5, r.getImagePath());
            ps.setBoolean(6, r.isActif());
            ps.executeUpdate();
            try (ResultSet rs = ps.getGeneratedKeys()) {
                if (rs.next()) {
                    int id = rs.getInt(1);
                    r.setIdRepas(id);
                    return id;
                }
                throw new SQLException("Échec génération ID pour le repas");
            }
        }
    }

    @Override
    public void update(Repas r) throws SQLException {
        String sql = "UPDATE repas SET nom = ?, description = ?, categorie = ?, cout_credits = ?, image_path = ?, actif = ? WHERE id_repas = ?";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setString(1, r.getNom());
            ps.setString(2, r.getDescription());
            ps.setString(3, r.getCategorie().name());
            ps.setInt(4, r.getCoutCredits());
            ps.setString(5, r.getImagePath());
            ps.setBoolean(6, r.isActif());
            ps.setInt(7, r.getIdRepas());
            ps.executeUpdate();
        }
    }

    @Override
    public void setActif(int id, boolean actif) throws SQLException {
        String sql = "UPDATE repas SET actif = ? WHERE id_repas = ?";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setBoolean(1, actif);
            ps.setInt(2, id);
            ps.executeUpdate();
        }
    }

    private Repas mapRepas(ResultSet rs) throws SQLException {
        return new Repas(
                rs.getInt("id_repas"),
                rs.getString("nom"),
                rs.getString("description"),
                Categorie.valueOf(rs.getString("categorie")),
                rs.getInt("cout_credits"),
                rs.getString("image_path"),
                rs.getBoolean("actif")
        );
    }
}
