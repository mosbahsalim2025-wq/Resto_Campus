package tn.uniresto.service;

import tn.uniresto.dao.UtilisateurDAO;
import tn.uniresto.dao.impl.UtilisateurDAOImpl;
import tn.uniresto.exception.AuthException;
import tn.uniresto.exception.BusinessException;
import tn.uniresto.model.Utilisateur;
import tn.uniresto.util.PasswordUtil;
import tn.uniresto.util.Validator;

import java.sql.SQLException;

public class ProfilService {

    private final UtilisateurDAO utilisateurDAO;

    public ProfilService() {
        this.utilisateurDAO = new UtilisateurDAOImpl();
    }

    public void changerNom(int idUtilisateur, String nom, String prenom) throws SQLException {
        if (!Validator.isValidName(nom) || !Validator.isValidName(prenom)) {
            throw new BusinessException("Nom ou prénom invalide (1 à 60 caractères).");
        }
        Utilisateur u = utilisateurDAO.findById(idUtilisateur);
        u.setNom(nom.trim());
        u.setPrenom(prenom.trim());
        utilisateurDAO.update(u);
    }

    public void changerMotDePasse(int idUtilisateur, String ancienMdp, String nouveauMdp) throws SQLException {
        if (ancienMdp == null || nouveauMdp == null) {
            throw new BusinessException("Mots de passe requis.");
        }
        if (!Validator.isValidPassword(nouveauMdp)) {
            throw new BusinessException("Le nouveau mot de passe doit comporter au moins 8 caractères.");
        }

        Utilisateur u = utilisateurDAO.findById(idUtilisateur);
        if (!PasswordUtil.verify(ancienMdp, u.getMotDePasseHash())) {
            throw new AuthException("L'ancien mot de passe est incorrect.");
        }

        String nouveauHash = PasswordUtil.hash(nouveauMdp);
        utilisateurDAO.updatePassword(idUtilisateur, nouveauHash);
    }

    public void changerPhoto(int idUtilisateur, String photoPath) throws SQLException {
        utilisateurDAO.updatePhoto(idUtilisateur, photoPath);
    }
}
