package tn.uniresto.dao;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.List;
import tn.uniresto.model.TransactionCredit;

public interface TransactionCreditDAO {

    void insert(Connection cn, TransactionCredit t) throws SQLException;

    List<TransactionCredit> findByEtudiant(int idEtudiant) throws SQLException;

    List<TransactionCredit> findAll() throws SQLException;
}
