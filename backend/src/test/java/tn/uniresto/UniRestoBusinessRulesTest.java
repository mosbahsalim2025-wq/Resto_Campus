package tn.uniresto;

import org.junit.jupiter.api.Test;
import tn.uniresto.model.Commande;
import tn.uniresto.model.LigneCommande;
import tn.uniresto.model.Promotion;
import tn.uniresto.model.Repas;
import tn.uniresto.model.enums.Categorie;
import tn.uniresto.util.PasswordUtil;
import tn.uniresto.util.Validator;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;

public class UniRestoBusinessRulesTest {

    // RG-11 : Test promotion & arrondi à l'entier supérieur
    @Test
    void testPromotionReductionArrondiSuperieur() {
        Promotion promo20 = new Promotion();
        promo20.setTauxReduction(20);
        promo20.setDateDebut(LocalDate.now().minusDays(1));
        promo20.setDateFin(LocalDate.now().plusDays(1));
        promo20.setActif(true);

        // Repas à 5 crédits avec -20% -> 5 * 0.8 = 4.0 -> 4 crédits
        assertEquals(4, promo20.appliquer(5));

        // Repas à 3 crédits avec -20% -> 3 * 0.8 = 2.4 -> arrondi supérieur -> 3 crédits
        assertEquals(3, promo20.appliquer(3));

        // Repas à 7 crédits avec -25% -> 7 * 0.75 = 5.25 -> arrondi supérieur -> 6 crédits
        Promotion promo25 = new Promotion();
        promo25.setTauxReduction(25);
        assertEquals(6, promo25.appliquer(7));
    }

    // RG-06 : Total de la commande = somme(coût unitaire * quantité)
    @Test
    void testCalculTotalCommande() {
        Commande c = new Commande(2, 1);
        Repas r1 = new Repas(1, "Salade Mechouia", "Desc", Categorie.ENTREE, 2, null, true);
        Repas r2 = new Repas(2, "Couscous", "Desc", Categorie.PLAT, 5, null, true);
        Repas r3 = new Repas(3, "Thé à la menthe", "Desc", Categorie.BOISSON, 1, null, true);

        c.ajouterLigne(new LigneCommande(r1, 1, 2, null));
        c.ajouterLigne(new LigneCommande(r2, 2, 5, null)); // 2 x 5 = 10
        c.ajouterLigne(new LigneCommande(r3, 3, 1, null)); // 3 x 1 = 3

        // Total = 2 + 10 + 3 = 15
        assertEquals(15, c.calculerTotal());
    }

    // RG-02 & RG-16 : Hachage BCrypt salé et vérification
    @Test
    void testPasswordBCryptSecurity() {
        String rawPassword = "MonSuperMotDePasse123!";
        String hash = PasswordUtil.hash(rawPassword);

        assertNotNull(hash);
        assertTrue(hash.startsWith("$2a$12$"));
        assertTrue(PasswordUtil.verify(rawPassword, hash));
        assertFalse(PasswordUtil.verify("MauvaisMotDePasse", hash));
    }

    // Validation des données saisies (7.8 de la spécification)
    @Test
    void testValidationSaisies() {
        // Email
        assertTrue(Validator.isValidEmail("etudiant@univ.tn"));
        assertTrue(Validator.isValidEmail("admin.resto@domaine.com"));
        assertFalse(Validator.isValidEmail("invalid-email"));
        assertFalse(Validator.isValidEmail(""));

        // Mot de passe (min 8 car)
        assertTrue(Validator.isValidPassword("12345678"));
        assertFalse(Validator.isValidPassword("1234567"));

        // Nom (non vide, max 60)
        assertTrue(Validator.isValidName("Ben Salah"));
        assertFalse(Validator.isValidName(""));
        assertFalse(Validator.isValidName("A".repeat(65)));

        // Coût repas (strictement positif)
        assertTrue(Validator.isPositive(1));
        assertFalse(Validator.isPositive(0));
        assertFalse(Validator.isPositive(-5));
    }
}
