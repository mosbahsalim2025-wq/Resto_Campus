package tn.uniresto.model;

import tn.uniresto.model.enums.TypeOperation;

import java.time.LocalDateTime;

public class TransactionCredit {

    private int idTransaction;
    private int idEtudiant;
    private TypeOperation typeOperation;
    private int montant;
    private int soldeApres;
    private LocalDateTime dateOperation;
    private String motif;
    private Integer idAdmin;
    private Integer idCommande;

    public TransactionCredit() {
    }

    public TransactionCredit(int idTransaction, int idEtudiant, TypeOperation typeOperation,
                             int montant, int soldeApres, LocalDateTime dateOperation,
                             String motif, Integer idAdmin, Integer idCommande) {
        this.idTransaction = idTransaction;
        this.idEtudiant = idEtudiant;
        this.typeOperation = typeOperation;
        this.montant = montant;
        this.soldeApres = soldeApres;
        this.dateOperation = dateOperation;
        this.motif = motif;
        this.idAdmin = idAdmin;
        this.idCommande = idCommande;
    }

    /**
     * Constructor for creating new transactions (without id and date).
     */
    public TransactionCredit(int idEtudiant, TypeOperation typeOperation, int montant,
                             int soldeApres, String motif, Integer idAdmin, Integer idCommande) {
        this.idEtudiant = idEtudiant;
        this.typeOperation = typeOperation;
        this.montant = montant;
        this.soldeApres = soldeApres;
        this.motif = motif;
        this.idAdmin = idAdmin;
        this.idCommande = idCommande;
    }

    public int getIdTransaction() {
        return idTransaction;
    }

    public void setIdTransaction(int idTransaction) {
        this.idTransaction = idTransaction;
    }

    public int getIdEtudiant() {
        return idEtudiant;
    }

    public void setIdEtudiant(int idEtudiant) {
        this.idEtudiant = idEtudiant;
    }

    public TypeOperation getTypeOperation() {
        return typeOperation;
    }

    public void setTypeOperation(TypeOperation typeOperation) {
        this.typeOperation = typeOperation;
    }

    public int getMontant() {
        return montant;
    }

    public void setMontant(int montant) {
        this.montant = montant;
    }

    public int getSoldeApres() {
        return soldeApres;
    }

    public void setSoldeApres(int soldeApres) {
        this.soldeApres = soldeApres;
    }

    public LocalDateTime getDateOperation() {
        return dateOperation;
    }

    public void setDateOperation(LocalDateTime dateOperation) {
        this.dateOperation = dateOperation;
    }

    public String getMotif() {
        return motif;
    }

    public void setMotif(String motif) {
        this.motif = motif;
    }

    public Integer getIdAdmin() {
        return idAdmin;
    }

    public void setIdAdmin(Integer idAdmin) {
        this.idAdmin = idAdmin;
    }

    public Integer getIdCommande() {
        return idCommande;
    }

    public void setIdCommande(Integer idCommande) {
        this.idCommande = idCommande;
    }
}
