package tn.uniresto.exception;

public class MenuExpireException extends BusinessException {

    public MenuExpireException() {
        super("Ce menu a expiré (date passée).");
    }
}
