package tn.uniresto.exception;

public class CompteSuspenduException extends BusinessException {

    public CompteSuspenduException() {
        super("Ce compte est suspendu.");
    }
}
