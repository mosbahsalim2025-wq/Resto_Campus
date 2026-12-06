package tn.uniresto.model;

import tn.uniresto.model.enums.StatutCommande;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class Commande {

    private int idCommande;
    private int idEtudiant;
    private int idMenu;
    private LocalDateTime dateCommande;
    private int totalCredits;
    private StatutCommande statut;
    private List<LigneCommande> lignes;

    public Commande() {
        this.lignes = new ArrayList<>();
    }

    public Commande(int idEtudiant, int idMenu) {
        this.idEtudiant = idEtudiant;
        this.idMenu = idMenu;
        this.statut = StatutCommande.CONFIRMEE;
        this.dateCommande = LocalDateTime.now();
        this.lignes = new ArrayList<>();
    }

    public Commande(int idCommande, int idEtudiant, int idMenu, LocalDateTime dateCommande,
                    int totalCredits, StatutCommande statut, List<LigneCommande> lignes) {
        this.idCommande = idCommande;
        this.idEtudiant = idEtudiant;
        this.idMenu = idMenu;
        this.dateCommande = dateCommande;
        this.totalCredits = totalCredits;
        this.statut = statut;
        this.lignes = lignes != null ? lignes : new ArrayList<>();
    }

    public void ajouterLigne(LigneCommande l) {
        this.lignes.add(l);
    }

    public int calculerTotal() {
        int total = 0;
        for (LigneCommande l : lignes) {
            total += l.getCoutUnitaire() * l.getQuantite();
        }
        return total;
    }

    public int getIdCommande() {
        return idCommande;
    }

    public void setIdCommande(int idCommande) {
        this.idCommande = idCommande;
    }

    public int getIdEtudiant() {
        return idEtudiant;
    }

    public void setIdEtudiant(int idEtudiant) {
        this.idEtudiant = idEtudiant;
    }

    public int getIdMenu() {
        return idMenu;
    }

    public void setIdMenu(int idMenu) {
        this.idMenu = idMenu;
    }

    public LocalDateTime getDateCommande() {
        return dateCommande;
    }

    public void setDateCommande(LocalDateTime dateCommande) {
        this.dateCommande = dateCommande;
    }

    public int getTotalCredits() {
        return totalCredits;
    }

    public void setTotalCredits(int totalCredits) {
        this.totalCredits = totalCredits;
    }

    public StatutCommande getStatut() {
        return statut;
    }

    public void setStatut(StatutCommande statut) {
        this.statut = statut;
    }

    public List<LigneCommande> getLignes() {
        return lignes;
    }

    public void setLignes(List<LigneCommande> lignes) {
        this.lignes = lignes;
    }
}
