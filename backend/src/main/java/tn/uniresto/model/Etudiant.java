package tn.uniresto.model;

import tn.uniresto.model.enums.Role;
import tn.uniresto.model.enums.StatutCompte;

import java.time.LocalDateTime;

public class Etudiant extends Utilisateur {

    private String matricule;
    private int soldeCredits;

    public Etudiant() {
        super();
    }

    public Etudiant(int idUtilisateur, String nom, String prenom, String email,
                    String motDePasseHash, Role role, StatutCompte statut,
                    String photoPath, LocalDateTime dateCreation,
                    String matricule, int soldeCredits) {
        super(idUtilisateur, nom, prenom, email, motDePasseHash, role, statut, photoPath, dateCreation);
        this.matricule = matricule;
        this.soldeCredits = soldeCredits;
    }

    public String getMatricule() {
        return matricule;
    }

    public void setMatricule(String matricule) {
        this.matricule = matricule;
    }

    public int getSoldeCredits() {
        return soldeCredits;
    }

    public void setSoldeCredits(int soldeCredits) {
        this.soldeCredits = soldeCredits;
    }
}
