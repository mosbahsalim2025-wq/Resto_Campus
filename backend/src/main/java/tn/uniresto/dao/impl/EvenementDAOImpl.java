package tn.uniresto.dao.impl;

import tn.uniresto.config.DatabaseConnection;
import tn.uniresto.dao.EvenementDAO;
import tn.uniresto.exception.EntiteIntrouvableException;
import tn.uniresto.model.Evenement;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class EvenementDAOImpl implements EvenementDAO {

    @Override
    public List<Evenement> findAll() throws SQLException {
        String sql = "SELECT * FROM evenement ORDER BY date_evenement DESC";
        List<Evenement> list = new ArrayList<>();
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                list.add(mapEvenement(rs));
            }
        }
        return list;
    }

    @Override
    public List<Evenement> findUpcoming() throws SQLException {
        String sql = "SELECT * FROM evenement WHERE date_evenement >= NOW() ORDER BY date_evenement ASC";
        List<Evenement> list = new ArrayList<>();
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                list.add(mapEvenement(rs));
            }
        }
        return list;
    }

    @Override
    public Evenement findById(int id) throws SQLException {
        String sql = "SELECT * FROM evenement WHERE id_evenement = ?";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setInt(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapEvenement(rs);
                }
                throw new EntiteIntrouvableException("Événement " + id);
            }
        }
    }

    @Override
    public int insert(Evenement e) throws SQLException {
        String sql = "INSERT INTO evenement (titre, description, date_evenement, lieu, image_path) VALUES (?, ?, ?, ?, ?)";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, e.getTitre());
            ps.setString(2, e.getDescription());
            ps.setTimestamp(3, Timestamp.valueOf(e.getDateEvenement()));
            ps.setString(4, e.getLieu());
            ps.setString(5, e.getImagePath());
            ps.executeUpdate();
            try (ResultSet rs = ps.getGeneratedKeys()) {
                if (rs.next()) {
                    int id = rs.getInt(1);
                    e.setIdEvenement(id);
                    return id;
                }
                throw new SQLException("Échec génération ID événement");
            }
        }
    }

    @Override
    public void update(Evenement e) throws SQLException {
        String sql = "UPDATE evenement SET titre = ?, description = ?, date_evenement = ?, lieu = ?, image_path = ? WHERE id_evenement = ?";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setString(1, e.getTitre());
            ps.setString(2, e.getDescription());
            ps.setTimestamp(3, Timestamp.valueOf(e.getDateEvenement()));
            ps.setString(4, e.getLieu());
            ps.setString(5, e.getImagePath());
            ps.setInt(6, e.getIdEvenement());
            ps.executeUpdate();
        }
    }

    @Override
    public void delete(int id) throws SQLException {
        String sql = "DELETE FROM evenement WHERE id_evenement = ?";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setInt(1, id);
            ps.executeUpdate();
        }
    }

    private Evenement mapEvenement(ResultSet rs) throws SQLException {
        Timestamp ts = rs.getTimestamp("date_evenement");
        return new Evenement(
                rs.getInt("id_evenement"),
                rs.getString("titre"),
                rs.getString("description"),
                ts != null ? ts.toLocalDateTime() : null,
                rs.getString("lieu"),
                rs.getString("image_path")
        );
    }
}
