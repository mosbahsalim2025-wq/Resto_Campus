package tn.uniresto.dao;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.List;
import tn.uniresto.model.Commande;
import tn.uniresto.model.enums.StatutCommande;

public interface CommandeDAO {

    int insert(Connection cn, Commande c) throws SQLException;

    Commande findById(int id) throws SQLException;

    List<Commande> findByEtudiant(int idEtudiant) throws SQLException;

    boolean existeActive(Connection cn, int idEtudiant, int idMenu) throws SQLException;

    void updateStatut(Connection cn, int id, StatutCommande statut) throws SQLException;
}
