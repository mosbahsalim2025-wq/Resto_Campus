package tn.uniresto.exception;

public class RepasHorsMenuException extends BusinessException {

    public RepasHorsMenuException(String nomRepas) {
        super("Le repas '" + nomRepas + "' ne fait pas partie de ce menu.");
    }
}
