package tn.uniresto.service;

import tn.uniresto.config.DatabaseConnection;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class DashboardService {

    public Map<String, Object> getStatistiques() throws SQLException {
        Map<String, Object> stats = new HashMap<>();

        try (Connection cn = DatabaseConnection.getConnection()) {
            // 1. Total étudiants
            try (PreparedStatement ps = cn.prepareStatement("SELECT COUNT(*) FROM etudiant");
                 ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    stats.put("totalEtudiants", rs.getInt(1));
                }
            }

            // 2. Total crédits distribués (somme des montants positifs = AJOUT)
            try (PreparedStatement ps = cn.prepareStatement("SELECT COALESCE(SUM(montant), 0) FROM transaction_credit WHERE type_operation = 'AJOUT'");
                 ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    stats.put("totalCreditsDistribues", rs.getInt(1));
                }
            }

            // 3. Total commandes confirmées
            try (PreparedStatement ps = cn.prepareStatement("SELECT COUNT(*) FROM commande WHERE statut = 'CONFIRMEE'");
                 ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    stats.put("totalCommandes", rs.getInt(1));
                }
            }

            // 4. Total repas actifs
            try (PreparedStatement ps = cn.prepareStatement("SELECT COUNT(*) FROM repas WHERE actif = TRUE");
                 ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    stats.put("totalRepasActifs", rs.getInt(1));
                }
            }

            // 5. Repas les plus populaires (top 5)
            String sqlTop = "SELECT r.nom, r.categorie, SUM(lc.quantite) as total_choix "
                          + "FROM ligne_commande lc "
                          + "JOIN repas r ON r.id_repas = lc.id_repas "
                          + "JOIN commande c ON c.id_commande = lc.id_commande "
                          + "WHERE c.statut = 'CONFIRMEE' "
                          + "GROUP BY r.id_repas, r.nom, r.categorie "
                          + "ORDER BY total_choix DESC LIMIT 5";
            List<Map<String, Object>> topRepas = new ArrayList<>();
            try (PreparedStatement ps = cn.prepareStatement(sqlTop);
                 ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> item = new HashMap<>();
                    item.put("nom", rs.getString("nom"));
                    item.put("categorie", rs.getString("categorie"));
                    item.put("totalChoix", rs.getInt("total_choix"));
                    topRepas.add(item);
                }
            }
            stats.put("repasPopulaires", topRepas);
        }

        return stats;
    }
}
