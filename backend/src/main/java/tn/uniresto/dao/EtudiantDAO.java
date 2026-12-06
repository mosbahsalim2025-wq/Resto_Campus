package tn.uniresto.dao;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.List;
import tn.uniresto.model.Etudiant;
import tn.uniresto.model.Utilisateur;
import tn.uniresto.model.enums.StatutCompte;

public interface EtudiantDAO {

    Etudiant findById(int id) throws SQLException;

    Etudiant findByIdForUpdate(Connection cn, int id) throws SQLException;

    List<Etudiant> findAll() throws SQLException;

    List<Etudiant> search(String motCle, StatutCompte statut) throws SQLException;

    int insert(Connection cn, Utilisateur u, String matricule) throws SQLException;

    void update(Etudiant e) throws SQLException;

    void updateSolde(Connection cn, int id, int nouveauSolde) throws SQLException;

    boolean existeHistorique(int id) throws SQLException;
}
