package tn.uniresto.dao.impl;

import tn.uniresto.config.DatabaseConnection;
import tn.uniresto.dao.EtudiantDAO;
import tn.uniresto.exception.EntiteIntrouvableException;
import tn.uniresto.model.Etudiant;
import tn.uniresto.model.Utilisateur;
import tn.uniresto.model.enums.Role;
import tn.uniresto.model.enums.StatutCompte;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class EtudiantDAOImpl implements EtudiantDAO {

    @Override
    public Etudiant findById(int id) throws SQLException {
        String sql = "SELECT u.*, e.matricule, e.solde_credits FROM utilisateur u "
                   + "JOIN etudiant e ON e.id_utilisateur = u.id_utilisateur "
                   + "WHERE u.id_utilisateur = ?";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setInt(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapEtudiant(rs);
                }
                throw new EntiteIntrouvableException("Étudiant " + id);
            }
        }
    }

    @Override
    public Etudiant findByIdForUpdate(Connection cn, int id) throws SQLException {
        String sql = "SELECT u.*, e.matricule, e.solde_credits FROM utilisateur u "
                   + "JOIN etudiant e ON e.id_utilisateur = u.id_utilisateur "
                   + "WHERE u.id_utilisateur = ? FOR UPDATE";
        try (PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setInt(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapEtudiant(rs);
                }
                throw new EntiteIntrouvableException("Étudiant " + id);
            }
        }
    }

    @Override
    public List<Etudiant> findAll() throws SQLException {
        String sql = "SELECT u.*, e.matricule, e.solde_credits FROM utilisateur u "
                   + "JOIN etudiant e ON e.id_utilisateur = u.id_utilisateur "
                   + "ORDER BY u.nom, u.prenom";
        List<Etudiant> list = new ArrayList<>();
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                list.add(mapEtudiant(rs));
            }
        }
        return list;
    }

    @Override
    public List<Etudiant> search(String motCle, StatutCompte statut) throws SQLException {
        StringBuilder sql = new StringBuilder(
                "SELECT u.*, e.matricule, e.solde_credits FROM utilisateur u "
              + "JOIN etudiant e ON e.id_utilisateur = u.id_utilisateur WHERE 1=1 ");

        List<Object> params = new ArrayList<>();
        if (motCle != null && !motCle.isBlank()) {
            sql.append("AND (LOWER(u.nom) LIKE ? OR LOWER(u.prenom) LIKE ? OR LOWER(e.matricule) LIKE ? OR LOWER(u.email) LIKE ?) ");
            String pattern = "%" + motCle.trim().toLowerCase() + "%";
            params.add(pattern);
            params.add(pattern);
            params.add(pattern);
            params.add(pattern);
        }
        if (statut != null) {
            sql.append("AND u.statut = ? ");
            params.add(statut.name());
        }
        sql.append("ORDER BY u.nom, u.prenom");

        List<Etudiant> list = new ArrayList<>();
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                ps.setObject(i + 1, params.get(i));
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapEtudiant(rs));
                }
            }
        }
        return list;
    }

    @Override
    public int insert(Connection cn, Utilisateur u, String matricule) throws SQLException {
        String sqlUser = "INSERT INTO utilisateur (nom, prenom, email, mot_de_passe_hash, role, statut, photo_path) VALUES (?, ?, ?, ?, ?, ?, ?)";
        int userId;
        try (PreparedStatement psUser = cn.prepareStatement(sqlUser, Statement.RETURN_GENERATED_KEYS)) {
            psUser.setString(1, u.getNom());
            psUser.setString(2, u.getPrenom());
            psUser.setString(3, u.getEmail().trim().toLowerCase());
            psUser.setString(4, u.getMotDePasseHash());
            psUser.setString(5, Role.ETUDIANT.name());
            psUser.setString(6, u.getStatut() != null ? u.getStatut().name() : StatutCompte.ACTIF.name());
            psUser.setString(7, u.getPhotoPath());
            psUser.executeUpdate();
            try (ResultSet rs = psUser.getGeneratedKeys()) {
                if (rs.next()) {
                    userId = rs.getInt(1);
                    u.setIdUtilisateur(userId);
                } else {
                    throw new SQLException("Échec génération ID utilisateur pour étudiant");
                }
            }
        }

        String sqlEtu = "INSERT INTO etudiant (id_utilisateur, matricule, solde_credits) VALUES (?, ?, ?)";
        try (PreparedStatement psEtu = cn.prepareStatement(sqlEtu)) {
            psEtu.setInt(1, userId);
            psEtu.setString(2, matricule);
            psEtu.setInt(3, 0);
            psEtu.executeUpdate();
        }
        return userId;
    }

    @Override
    public void update(Etudiant e) throws SQLException {
        String sqlUser = "UPDATE utilisateur SET nom = ?, prenom = ?, email = ? WHERE id_utilisateur = ?";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sqlUser)) {
            ps.setString(1, e.getNom());
            ps.setString(2, e.getPrenom());
            ps.setString(3, e.getEmail().trim().toLowerCase());
            ps.setInt(4, e.getIdUtilisateur());
            ps.executeUpdate();
        }
    }

    @Override
    public void updateSolde(Connection cn, int id, int nouveauSolde) throws SQLException {
        String sql = "UPDATE etudiant SET solde_credits = ? WHERE id_utilisateur = ?";
        try (PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setInt(1, nouveauSolde);
            ps.setInt(2, id);
            ps.executeUpdate();
        }
    }

    @Override
    public boolean existeHistorique(int id) throws SQLException {
        String sqlCmd = "SELECT COUNT(*) FROM commande WHERE id_etudiant = ?";
        String sqlTx = "SELECT COUNT(*) FROM transaction_credit WHERE id_etudiant = ?";
        try (Connection cn = DatabaseConnection.getConnection()) {
            try (PreparedStatement ps = cn.prepareStatement(sqlCmd)) {
                ps.setInt(1, id);
                try (ResultSet rs = ps.executeQuery()) {
                    if (rs.next() && rs.getInt(1) > 0) return true;
                }
            }
            try (PreparedStatement ps = cn.prepareStatement(sqlTx)) {
                ps.setInt(1, id);
                try (ResultSet rs = ps.executeQuery()) {
                    if (rs.next() && rs.getInt(1) > 0) return true;
                }
            }
        }
        return false;
    }

    private Etudiant mapEtudiant(ResultSet rs) throws SQLException {
        Timestamp ts = rs.getTimestamp("date_creation");
        return new Etudiant(
                rs.getInt("id_utilisateur"),
                rs.getString("nom"),
                rs.getString("prenom"),
                rs.getString("email"),
                rs.getString("mot_de_passe_hash"),
                Role.valueOf(rs.getString("role")),
                StatutCompte.valueOf(rs.getString("statut")),
                rs.getString("photo_path"),
                ts != null ? ts.toLocalDateTime() : null,
                rs.getString("matricule"),
                rs.getInt("solde_credits")
        );
    }
}
