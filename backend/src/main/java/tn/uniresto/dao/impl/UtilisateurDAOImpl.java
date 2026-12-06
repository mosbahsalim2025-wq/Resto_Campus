package tn.uniresto.dao.impl;

import tn.uniresto.config.DatabaseConnection;
import tn.uniresto.dao.UtilisateurDAO;
import tn.uniresto.exception.EntiteIntrouvableException;
import tn.uniresto.model.Utilisateur;
import tn.uniresto.model.enums.Role;
import tn.uniresto.model.enums.StatutCompte;

import java.sql.*;

public class UtilisateurDAOImpl implements UtilisateurDAO {

    @Override
    public Utilisateur findByEmail(String email) throws SQLException {
        String sql = "SELECT * FROM utilisateur WHERE LOWER(email) = LOWER(?)";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setString(1, email.trim());
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapUtilisateur(rs);
                }
                return null;
            }
        }
    }

    @Override
    public Utilisateur findById(int id) throws SQLException {
        String sql = "SELECT * FROM utilisateur WHERE id_utilisateur = ?";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setInt(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapUtilisateur(rs);
                }
                throw new EntiteIntrouvableException("Utilisateur " + id);
            }
        }
    }

    @Override
    public int insert(Utilisateur u) throws SQLException {
        String sql = "INSERT INTO utilisateur (nom, prenom, email, mot_de_passe_hash, role, statut, photo_path) VALUES (?, ?, ?, ?, ?, ?, ?)";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, u.getNom());
            ps.setString(2, u.getPrenom());
            ps.setString(3, u.getEmail().trim().toLowerCase());
            ps.setString(4, u.getMotDePasseHash());
            ps.setString(5, u.getRole().name());
            ps.setString(6, u.getStatut() != null ? u.getStatut().name() : StatutCompte.ACTIF.name());
            ps.setString(7, u.getPhotoPath());
            ps.executeUpdate();
            try (ResultSet rs = ps.getGeneratedKeys()) {
                if (rs.next()) {
                    int id = rs.getInt(1);
                    u.setIdUtilisateur(id);
                    return id;
                }
                throw new SQLException("Échec de la récupération de l'ID généré pour l'utilisateur");
            }
        }
    }

    @Override
    public void update(Utilisateur u) throws SQLException {
        String sql = "UPDATE utilisateur SET nom = ?, prenom = ?, email = ? WHERE id_utilisateur = ?";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setString(1, u.getNom());
            ps.setString(2, u.getPrenom());
            ps.setString(3, u.getEmail().trim().toLowerCase());
            ps.setInt(4, u.getIdUtilisateur());
            ps.executeUpdate();
        }
    }

    @Override
    public void updatePassword(int id, String newHash) throws SQLException {
        String sql = "UPDATE utilisateur SET mot_de_passe_hash = ? WHERE id_utilisateur = ?";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setString(1, newHash);
            ps.setInt(2, id);
            ps.executeUpdate();
        }
    }

    @Override
    public void updatePhoto(int id, String photoPath) throws SQLException {
        String sql = "UPDATE utilisateur SET photo_path = ? WHERE id_utilisateur = ?";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setString(1, photoPath);
            ps.setInt(2, id);
            ps.executeUpdate();
        }
    }

    @Override
    public void updateStatut(int id, StatutCompte statut) throws SQLException {
        String sql = "UPDATE utilisateur SET statut = ? WHERE id_utilisateur = ?";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setString(1, statut.name());
            ps.setInt(2, id);
            ps.executeUpdate();
        }
    }

    private Utilisateur mapUtilisateur(ResultSet rs) throws SQLException {
        Timestamp ts = rs.getTimestamp("date_creation");
        return new Utilisateur(
                rs.getInt("id_utilisateur"),
                rs.getString("nom"),
                rs.getString("prenom"),
                rs.getString("email"),
                rs.getString("mot_de_passe_hash"),
                Role.valueOf(rs.getString("role")),
                StatutCompte.valueOf(rs.getString("statut")),
                rs.getString("photo_path"),
                ts != null ? ts.toLocalDateTime() : null
        );
    }
}
