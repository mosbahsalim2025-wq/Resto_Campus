package tn.uniresto.model;

public class LigneCommande {

    private int idLigne;
    private int idCommande;
    private int idRepas;
    private Integer idPromotion;
    private int quantite;
    private int coutUnitaire;
    private Repas repas;
    private Promotion promotion;

    public LigneCommande() {
    }

    public LigneCommande(Repas repas, int quantite, int coutUnitaire, Promotion promo) {
        this.repas = repas;
        this.idRepas = repas != null ? repas.getIdRepas() : 0;
        this.quantite = quantite;
        this.coutUnitaire = coutUnitaire;
        this.promotion = promo;
        this.idPromotion = promo != null ? promo.getIdPromotion() : null;
    }

    public int getIdLigne() {
        return idLigne;
    }

    public void setIdLigne(int idLigne) {
        this.idLigne = idLigne;
    }

    public int getIdCommande() {
        return idCommande;
    }

    public void setIdCommande(int idCommande) {
        this.idCommande = idCommande;
    }

    public int getIdRepas() {
        return idRepas;
    }

    public void setIdRepas(int idRepas) {
        this.idRepas = idRepas;
    }

    public Integer getIdPromotion() {
        return idPromotion;
    }

    public void setIdPromotion(Integer idPromotion) {
        this.idPromotion = idPromotion;
    }

    public int getQuantite() {
        return quantite;
    }

    public void setQuantite(int quantite) {
        this.quantite = quantite;
    }

    public int getCoutUnitaire() {
        return coutUnitaire;
    }

    public void setCoutUnitaire(int coutUnitaire) {
        this.coutUnitaire = coutUnitaire;
    }

    public Repas getRepas() {
        return repas;
    }

    public void setRepas(Repas repas) {
        this.repas = repas;
    }

    public Promotion getPromotion() {
        return promotion;
    }

    public void setPromotion(Promotion promotion) {
        this.promotion = promotion;
    }
}
