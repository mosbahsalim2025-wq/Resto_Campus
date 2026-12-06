package tn.uniresto.dao.impl;

import tn.uniresto.config.DatabaseConnection;
import tn.uniresto.dao.CommandeDAO;
import tn.uniresto.dao.RepasDAO;
import tn.uniresto.exception.EntiteIntrouvableException;
import tn.uniresto.model.Commande;
import tn.uniresto.model.LigneCommande;
import tn.uniresto.model.enums.StatutCommande;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class CommandeDAOImpl implements CommandeDAO {

    private final RepasDAO repasDAO = new RepasDAOImpl();

    @Override
    public int insert(Connection cn, Commande c) throws SQLException {
        String sqlCmd = "INSERT INTO commande (id_etudiant, id_menu, total_credits, statut) VALUES (?, ?, ?, ?)";
        int idCommande;
        try (PreparedStatement ps = cn.prepareStatement(sqlCmd, Statement.RETURN_GENERATED_KEYS)) {
            ps.setInt(1, c.getIdEtudiant());
            ps.setInt(2, c.getIdMenu());
            ps.setInt(3, c.getTotalCredits());
            ps.setString(4, c.getStatut() != null ? c.getStatut().name() : StatutCommande.CONFIRMEE.name());
            ps.executeUpdate();
            try (ResultSet rs = ps.getGeneratedKeys()) {
                if (rs.next()) {
                    idCommande = rs.getInt(1);
                    c.setIdCommande(idCommande);
                } else {
                    throw new SQLException("Échec génération ID commande");
                }
            }
        }

        String sqlLigne = "INSERT INTO ligne_commande (id_commande, id_repas, id_promotion, quantite, cout_unitaire) VALUES (?, ?, ?, ?, ?)";
        try (PreparedStatement ps = cn.prepareStatement(sqlLigne, Statement.RETURN_GENERATED_KEYS)) {
            for (LigneCommande l : c.getLignes()) {
                ps.setInt(1, idCommande);
                ps.setInt(2, l.getIdRepas());
                if (l.getIdPromotion() != null) {
                    ps.setInt(3, l.getIdPromotion());
                } else {
                    ps.setNull(3, Types.INTEGER);
                }
                ps.setInt(4, l.getQuantite());
                ps.setInt(5, l.getCoutUnitaire());
                ps.executeUpdate();
                try (ResultSet rs = ps.getGeneratedKeys()) {
                    if (rs.next()) {
                        l.setIdLigne(rs.getInt(1));
                    }
                }
            }
        }
        return idCommande;
    }

    @Override
    public Commande findById(int id) throws SQLException {
        String sql = "SELECT * FROM commande WHERE id_commande = ?";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setInt(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    Commande c = mapCommande(rs);
                    c.setLignes(findLignes(cn, id));
                    return c;
                }
                throw new EntiteIntrouvableException("Commande " + id);
            }
        }
    }

    @Override
    public List<Commande> findByEtudiant(int idEtudiant) throws SQLException {
        String sql = "SELECT * FROM commande WHERE id_etudiant = ? ORDER BY date_commande DESC";
        List<Commande> list = new ArrayList<>();
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setInt(1, idEtudiant);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Commande c = mapCommande(rs);
                    list.add(c);
                }
            }
            for (Commande c : list) {
                c.setLignes(findLignes(cn, c.getIdCommande()));
            }
        }
        return list;
    }

    @Override
    public boolean existeActive(Connection cn, int idEtudiant, int idMenu) throws SQLException {
        String sql = "SELECT COUNT(*) FROM commande WHERE id_etudiant = ? AND id_menu = ? AND statut = 'CONFIRMEE'";
        try (PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setInt(1, idEtudiant);
            ps.setInt(2, idMenu);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() && rs.getInt(1) > 0;
            }
        }
    }

    @Override
    public void updateStatut(Connection cn, int id, StatutCommande statut) throws SQLException {
        String sql = "UPDATE commande SET statut = ? WHERE id_commande = ?";
        try (PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setString(1, statut.name());
            ps.setInt(2, id);
            ps.executeUpdate();
        }
    }

    private List<LigneCommande> findLignes(Connection cn, int idCommande) throws SQLException {
        String sql = "SELECT lc.*, r.nom as repas_nom, r.description as repas_desc, r.categorie as repas_cat, "
                   + "r.cout_credits as repas_cout, r.image_path as repas_img, r.actif as repas_actif "
                   + "FROM ligne_commande lc "
                   + "JOIN repas r ON r.id_repas = lc.id_repas "
                   + "WHERE lc.id_commande = ?";
        List<LigneCommande> list = new ArrayList<>();
        try (PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setInt(1, idCommande);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    LigneCommande lc = new LigneCommande();
                    lc.setIdLigne(rs.getInt("id_ligne"));
                    lc.setIdCommande(rs.getInt("id_commande"));
                    lc.setIdRepas(rs.getInt("id_repas"));
                    int idPromo = rs.getInt("id_promotion");
                    lc.setIdPromotion(rs.wasNull() ? null : idPromo);
                    lc.setQuantite(rs.getInt("quantite"));
                    lc.setCoutUnitaire(rs.getInt("cout_unitaire"));
                    lc.setRepas(repasDAO.findById(cn, lc.getIdRepas()));
                    list.add(lc);
                }
            }
        }
        return list;
    }

    private Commande mapCommande(ResultSet rs) throws SQLException {
        Timestamp ts = rs.getTimestamp("date_commande");
        return new Commande(
                rs.getInt("id_commande"),
                rs.getInt("id_etudiant"),
                rs.getInt("id_menu"),
                ts != null ? ts.toLocalDateTime() : null,
                rs.getInt("total_credits"),
                StatutCommande.valueOf(rs.getString("statut")),
                new ArrayList<>()
        );
    }
}
