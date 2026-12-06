package tn.uniresto.service;

import tn.uniresto.dao.UtilisateurDAO;
import tn.uniresto.dao.impl.UtilisateurDAOImpl;
import tn.uniresto.exception.AuthException;
import tn.uniresto.model.Utilisateur;
import tn.uniresto.model.enums.Role;
import tn.uniresto.model.enums.StatutCompte;
import tn.uniresto.util.PasswordUtil;

import java.sql.SQLException;

public class AuthService {

    private final UtilisateurDAO utilisateurDAO;

    public AuthService() {
        this.utilisateurDAO = new UtilisateurDAOImpl();
    }

    public AuthService(UtilisateurDAO utilisateurDAO) {
        this.utilisateurDAO = utilisateurDAO;
    }

    public Utilisateur authentifier(String email, String motDePasse, Role roleChoisi) throws SQLException {
        if (email == null || email.isBlank() || motDePasse == null || motDePasse.isBlank()) {
            throw new AuthException("E-mail ou mot de passe incorrect.");
        }

        Utilisateur u = utilisateurDAO.findByEmail(email.trim().toLowerCase());
        if (u == null || !PasswordUtil.verify(motDePasse, u.getMotDePasseHash())) {
            throw new AuthException("E-mail ou mot de passe incorrect.");
        }

        if (u.getRole() != roleChoisi) {
            throw new AuthException("Ce compte n'a pas le rôle sélectionné.");
        }

        if (u.getStatut() == StatutCompte.SUSPENDU) {
            throw new AuthException("Votre compte est suspendu. Contactez l'administration.");
        }

        return u;
    }
}
