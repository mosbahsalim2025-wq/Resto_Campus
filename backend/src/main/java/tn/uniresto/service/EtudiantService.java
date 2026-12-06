package tn.uniresto.service;

import tn.uniresto.config.DatabaseConnection;
import tn.uniresto.dao.EtudiantDAO;
import tn.uniresto.dao.UtilisateurDAO;
import tn.uniresto.dao.impl.EtudiantDAOImpl;
import tn.uniresto.dao.impl.UtilisateurDAOImpl;
import tn.uniresto.exception.BusinessException;
import tn.uniresto.model.Etudiant;
import tn.uniresto.model.Utilisateur;
import tn.uniresto.model.enums.Role;
import tn.uniresto.model.enums.StatutCompte;
import tn.uniresto.util.PasswordUtil;
import tn.uniresto.util.Validator;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.List;

public class EtudiantService {

    private final EtudiantDAO etudiantDAO;
    private final UtilisateurDAO utilisateurDAO;

    public EtudiantService() {
        this.etudiantDAO = new EtudiantDAOImpl();
        this.utilisateurDAO = new UtilisateurDAOImpl();
    }

    public Etudiant creer(String nom, String prenom, String email, String motDePasse, String matricule) throws SQLException {
        if (!Validator.isValidName(nom) || !Validator.isValidName(prenom)) {
            throw new BusinessException("Nom ou prénom invalide (1 à 60 caractères).");
        }
        if (!Validator.isValidEmail(email)) {
            throw new BusinessException("Adresse e-mail invalide.");
        }
        if (!Validator.isValidPassword(motDePasse)) {
            throw new BusinessException("Le mot de passe doit comporter au moins 8 caractères.");
        }
        if (!Validator.isNotBlank(matricule)) {
            throw new BusinessException("Le matricule est obligatoire.");
        }

        if (utilisateurDAO.findByEmail(email) != null) {
            throw new BusinessException("Adresse e-mail déjà utilisée.");
        }

        String hash = PasswordUtil.hash(motDePasse);
        Utilisateur u = new Utilisateur();
        u.setNom(nom.trim());
        u.setPrenom(prenom.trim());
        u.setEmail(email.trim().toLowerCase());
        u.setMotDePasseHash(hash);
        u.setRole(Role.ETUDIANT);
        u.setStatut(StatutCompte.ACTIF);

        try (Connection cn = DatabaseConnection.getConnection()) {
            cn.setAutoCommit(false);
            try {
                int id = etudiantDAO.insert(cn, u, matricule.trim());
                cn.commit();
                return etudiantDAO.findById(id);
            } catch (SQLException ex) {
                cn.rollback();
                throw ex;
            }
        }
    }

    public void modifier(Etudiant e) throws SQLException {
        if (!Validator.isValidName(e.getNom()) || !Validator.isValidName(e.getPrenom())) {
            throw new BusinessException("Nom ou prénom invalide (1 à 60 caractères).");
        }
        if (!Validator.isValidEmail(e.getEmail())) {
            throw new BusinessException("Adresse e-mail invalide.");
        }
        etudiantDAO.update(e);
    }

    public List<Etudiant> rechercher(String motCle, StatutCompte statut) throws SQLException {
        return etudiantDAO.search(motCle, statut);
    }

    public List<Etudiant> listerTous() throws SQLException {
        return etudiantDAO.findAll();
    }

    public void suspendre(int id) throws SQLException {
        utilisateurDAO.updateStatut(id, StatutCompte.SUSPENDU);
    }

    public void reactiver(int id) throws SQLException {
        utilisateurDAO.updateStatut(id, StatutCompte.ACTIF);
    }

    public void supprimerOuDesactiver(int id) throws SQLException {
        if (etudiantDAO.existeHistorique(id)) {
            utilisateurDAO.updateStatut(id, StatutCompte.SUSPENDU);
        } else {
            utilisateurDAO.updateStatut(id, StatutCompte.SUSPENDU);
        }
    }

    public Etudiant trouverParId(int id) throws SQLException {
        return etudiantDAO.findById(id);
    }
}
