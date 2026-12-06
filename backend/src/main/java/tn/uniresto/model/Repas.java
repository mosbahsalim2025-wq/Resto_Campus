package tn.uniresto.model;

import tn.uniresto.model.enums.Categorie;

public class Repas {

    private int idRepas;
    private String nom;
    private String description;
    private Categorie categorie;
    private int coutCredits;
    private String imagePath;
    private boolean actif;

    public Repas() {
    }

    public Repas(int idRepas, String nom, String description, Categorie categorie,
                 int coutCredits, String imagePath, boolean actif) {
        this.idRepas = idRepas;
        this.nom = nom;
        this.description = description;
        this.categorie = categorie;
        this.coutCredits = coutCredits;
        this.imagePath = imagePath;
        this.actif = actif;
    }

    public int getIdRepas() {
        return idRepas;
    }

    public void setIdRepas(int idRepas) {
        this.idRepas = idRepas;
    }

    public String getNom() {
        return nom;
    }

    public void setNom(String nom) {
        this.nom = nom;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Categorie getCategorie() {
        return categorie;
    }

    public void setCategorie(Categorie categorie) {
        this.categorie = categorie;
    }

    public int getCoutCredits() {
        return coutCredits;
    }

    public void setCoutCredits(int coutCredits) {
        this.coutCredits = coutCredits;
    }

    public String getImagePath() {
        return imagePath;
    }

    public void setImagePath(String imagePath) {
        this.imagePath = imagePath;
    }

    public boolean isActif() {
        return actif;
    }

    public void setActif(boolean actif) {
        this.actif = actif;
    }
}
