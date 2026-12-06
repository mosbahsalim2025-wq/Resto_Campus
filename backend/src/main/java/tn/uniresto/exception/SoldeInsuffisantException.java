package tn.uniresto.exception;

public class SoldeInsuffisantException extends BusinessException {

    public SoldeInsuffisantException(int soldeActuel, int totalDemande) {
        super("Solde insuffisant (solde : " + soldeActuel + ", total : " + totalDemande + ")");
    }
}
