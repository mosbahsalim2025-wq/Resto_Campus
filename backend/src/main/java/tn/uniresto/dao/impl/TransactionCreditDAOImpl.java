package tn.uniresto.dao.impl;

import tn.uniresto.config.DatabaseConnection;
import tn.uniresto.dao.TransactionCreditDAO;
import tn.uniresto.model.TransactionCredit;
import tn.uniresto.model.enums.TypeOperation;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class TransactionCreditDAOImpl implements TransactionCreditDAO {

    @Override
    public void insert(Connection cn, TransactionCredit t) throws SQLException {
        String sql = "INSERT INTO transaction_credit (id_etudiant, type_operation, montant, solde_apres, motif, id_admin, id_commande) "
                   + "VALUES (?, ?, ?, ?, ?, ?, ?)";
        try (PreparedStatement ps = cn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setInt(1, t.getIdEtudiant());
            ps.setString(2, t.getTypeOperation().name());
            ps.setInt(3, t.getMontant());
            ps.setInt(4, t.getSoldeApres());
            ps.setString(5, t.getMotif());
            if (t.getIdAdmin() != null) {
                ps.setInt(6, t.getIdAdmin());
            } else {
                ps.setNull(6, Types.INTEGER);
            }
            if (t.getIdCommande() != null) {
                ps.setInt(7, t.getIdCommande());
            } else {
                ps.setNull(7, Types.INTEGER);
            }
            ps.executeUpdate();
            try (ResultSet rs = ps.getGeneratedKeys()) {
                if (rs.next()) {
                    t.setIdTransaction(rs.getInt(1));
                }
            }
        }
    }

    @Override
    public List<TransactionCredit> findByEtudiant(int idEtudiant) throws SQLException {
        String sql = "SELECT * FROM transaction_credit WHERE id_etudiant = ? ORDER BY date_operation DESC";
        List<TransactionCredit> list = new ArrayList<>();
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            ps.setInt(1, idEtudiant);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapTransaction(rs));
                }
            }
        }
        return list;
    }

    @Override
    public List<TransactionCredit> findAll() throws SQLException {
        String sql = "SELECT * FROM transaction_credit ORDER BY date_operation DESC";
        List<TransactionCredit> list = new ArrayList<>();
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                list.add(mapTransaction(rs));
            }
        }
        return list;
    }

    private TransactionCredit mapTransaction(ResultSet rs) throws SQLException {
        Timestamp ts = rs.getTimestamp("date_operation");
        int idAdmin = rs.getInt("id_admin");
        Integer idAdminObj = rs.wasNull() ? null : idAdmin;
        int idCmd = rs.getInt("id_commande");
        Integer idCmdObj = rs.wasNull() ? null : idCmd;

        return new TransactionCredit(
                rs.getInt("id_transaction"),
                rs.getInt("id_etudiant"),
                TypeOperation.valueOf(rs.getString("type_operation")),
                rs.getInt("montant"),
                rs.getInt("solde_apres"),
                ts != null ? ts.toLocalDateTime() : null,
                rs.getString("motif"),
                idAdminObj,
                idCmdObj
        );
    }
}
