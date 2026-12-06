package tn.uniresto.model;

import java.time.LocalDate;

public class Promotion {

    private int idPromotion;
    private String titre;
    private String description;
    private int tauxReduction;
    private LocalDate dateDebut;
    private LocalDate dateFin;
    private Integer idRepas;
    private boolean actif;

    public Promotion() {
    }

    public Promotion(int idPromotion, String titre, String description, int tauxReduction,
                     LocalDate dateDebut, LocalDate dateFin, Integer idRepas, boolean actif) {
        this.idPromotion = idPromotion;
        this.titre = titre;
        this.description = description;
        this.tauxReduction = tauxReduction;
        this.dateDebut = dateDebut;
        this.dateFin = dateFin;
        this.idRepas = idRepas;
        this.actif = actif;
    }

    public boolean estActive(LocalDate d) {
        return actif && !d.isBefore(dateDebut) && !d.isAfter(dateFin);
    }

    public int appliquer(int cout) {
        return (int) Math.ceil(cout * (100 - tauxReduction) / 100.0);
    }

    public int getIdPromotion() {
        return idPromotion;
    }

    public void setIdPromotion(int idPromotion) {
        this.idPromotion = idPromotion;
    }

    public String getTitre() {
        return titre;
    }

    public void setTitre(String titre) {
        this.titre = titre;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public int getTauxReduction() {
        return tauxReduction;
    }

    public void setTauxReduction(int tauxReduction) {
        this.tauxReduction = tauxReduction;
    }

    public LocalDate getDateDebut() {
        return dateDebut;
    }

    public void setDateDebut(LocalDate dateDebut) {
        this.dateDebut = dateDebut;
    }

    public LocalDate getDateFin() {
        return dateFin;
    }

    public void setDateFin(LocalDate dateFin) {
        this.dateFin = dateFin;
    }

    public Integer getIdRepas() {
        return idRepas;
    }

    public void setIdRepas(Integer idRepas) {
        this.idRepas = idRepas;
    }

    public boolean isActif() {
        return actif;
    }

    public void setActif(boolean actif) {
        this.actif = actif;
    }
}
