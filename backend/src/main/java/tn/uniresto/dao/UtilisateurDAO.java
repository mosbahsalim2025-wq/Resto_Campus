package tn.uniresto.dao;

import java.sql.SQLException;
import tn.uniresto.model.Utilisateur;
import tn.uniresto.model.enums.StatutCompte;

public interface UtilisateurDAO {

    Utilisateur findByEmail(String email) throws SQLException;

    Utilisateur findById(int id) throws SQLException;

    int insert(Utilisateur u) throws SQLException;

    void update(Utilisateur u) throws SQLException;

    void updatePassword(int id, String newHash) throws SQLException;

    void updatePhoto(int id, String photoPath) throws SQLException;

    void updateStatut(int id, StatutCompte statut) throws SQLException;
}
