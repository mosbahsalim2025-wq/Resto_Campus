package tn.uniresto.exception;

public class CommandeDejaExistanteException extends BusinessException {

    public CommandeDejaExistanteException() {
        super("Une commande confirmée existe déjà pour ce menu.");
    }
}
