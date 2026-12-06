package tn.uniresto.dao.impl;

import tn.uniresto.config.DatabaseConnection;
import tn.uniresto.dao.PromotionDAO;
import tn.uniresto.model.Promotion;

import java.sql.*;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

public class PromotionDAOImpl implements PromotionDAO {

    @Override
    public List<Promotion> findAll() throws SQLException {
        String sql = "SELECT * FROM promotion ORDER BY date_debut DESC";
        List<Promotion> list = new ArrayList<>();
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                list.add(mapPromotion(rs));
            }
        }
        return list;
    }

    @Override
    public List<Promotion> findActives(LocalDate date) throws SQLException {
        String sql = "SELECT * FROM promotion WHERE actif = TRUE AND ? BETWEEN date_debut AND date_fin ORDER BY taux_reduction DESC";
        List<Promotion> list = new ArrayList<>();
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setDate(1, Date.valueOf(date));
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapPromotion(rs));
                }
            }
        }
        return list;
    }

    @Override
    public Promotion findActivePour(Connection cn, int idRepas, LocalDate date) throws SQLException {
        // Find promotion targeting this specific meal, OR general promotion targeting all meals (id_repas IS NULL)
        String sql = "SELECT * FROM promotion WHERE actif = TRUE AND ? BETWEEN date_debut AND date_fin "
                   + "AND (id_repas = ? OR id_repas IS NULL) "
                   + "ORDER BY (id_repas IS NOT NULL) DESC, taux_reduction DESC LIMIT 1";
        try (PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setDate(1, Date.valueOf(date));
            ps.setInt(2, idRepas);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapPromotion(rs);
                }
                return null;
            }
        }
    }

    @Override
    public int insert(Promotion p) throws SQLException {
        String sql = "INSERT INTO promotion (titre, description, taux_reduction, date_debut, date_fin, id_repas, actif) VALUES (?, ?, ?, ?, ?, ?, ?)";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, p.getTitre());
            ps.setString(2, p.getDescription());
            ps.setInt(3, p.getTauxReduction());
            ps.setDate(4, Date.valueOf(p.getDateDebut()));
            ps.setDate(5, Date.valueOf(p.getDateFin()));
            if (p.getIdRepas() != null) {
                ps.setInt(6, p.getIdRepas());
            } else {
                ps.setNull(6, Types.INTEGER);
            }
            ps.setBoolean(7, p.isActif());
            ps.executeUpdate();
            try (ResultSet rs = ps.getGeneratedKeys()) {
                if (rs.next()) {
                    int id = rs.getInt(1);
                    p.setIdPromotion(id);
                    return id;
                }
                throw new SQLException("Échec génération ID promotion");
            }
        }
    }

    @Override
    public void update(Promotion p) throws SQLException {
        String sql = "UPDATE promotion SET titre = ?, description = ?, taux_reduction = ?, date_debut = ?, date_fin = ?, id_repas = ?, actif = ? WHERE id_promotion = ?";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setString(1, p.getTitre());
            ps.setString(2, p.getDescription());
            ps.setInt(3, p.getTauxReduction());
            ps.setDate(4, Date.valueOf(p.getDateDebut()));
            ps.setDate(5, Date.valueOf(p.getDateFin()));
            if (p.getIdRepas() != null) {
                ps.setInt(6, p.getIdRepas());
            } else {
                ps.setNull(6, Types.INTEGER);
            }
            ps.setBoolean(7, p.isActif());
            ps.setInt(8, p.getIdPromotion());
            ps.executeUpdate();
        }
    }

    @Override
    public void delete(int id) throws SQLException {
        String sql = "DELETE FROM promotion WHERE id_promotion = ?";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setInt(1, id);
            ps.executeUpdate();
        }
    }

    private Promotion mapPromotion(ResultSet rs) throws SQLException {
        int idRepas = rs.getInt("id_repas");
        Integer idRepasObj = rs.wasNull() ? null : idRepas;
        return new Promotion(
                rs.getInt("id_promotion"),
                rs.getString("titre"),
                rs.getString("description"),
                rs.getInt("taux_reduction"),
                rs.getDate("date_debut").toLocalDate(),
                rs.getDate("date_fin").toLocalDate(),
                idRepasObj,
                rs.getBoolean("actif")
        );
    }
}
