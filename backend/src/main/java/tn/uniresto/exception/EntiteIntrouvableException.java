package tn.uniresto.exception;

public class EntiteIntrouvableException extends BusinessException {

    public EntiteIntrouvableException(String entite) {
        super("Entité introuvable : " + entite);
    }
}
