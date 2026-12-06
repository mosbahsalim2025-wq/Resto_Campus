package tn.uniresto.servlet;

import com.google.gson.JsonObject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tn.uniresto.exception.BusinessException;
import tn.uniresto.model.TransactionCredit;
import tn.uniresto.model.Utilisateur;
import tn.uniresto.model.enums.Role;
import tn.uniresto.service.CreditService;
import tn.uniresto.util.JsonResponse;
import tn.uniresto.util.Session;

import java.io.IOException;
import java.sql.SQLException;
import java.util.List;

@WebServlet("/api/credits/*")
public class CreditServlet extends HttpServlet {

    private final CreditService creditService = new CreditService();

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        if (!Session.isAdmin(req)) {
            JsonResponse.error(resp, HttpServletResponse.SC_FORBIDDEN, "Seul un administrateur peut modifier les crédits.");
            return;
        }

        try {
            JsonObject json = JsonResponse.getGson().fromJson(req.getReader(), JsonObject.class);
            if (json == null || !json.has("idEtudiant") || !json.has("montant") || !json.has("motif")) {
                JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "Paramètres requis : idEtudiant, montant, motif");
                return;
            }

            int idEtudiant = json.get("idEtudiant").getAsInt();
            int montant = json.get("montant").getAsInt();
            String motif = json.get("motif").getAsString();
            Utilisateur admin = Session.getUtilisateur(req);

            int nouveauSolde = creditService.ajusterCredits(idEtudiant, montant, motif, admin.getIdUtilisateur());
            JsonResponse.success(resp, nouveauSolde, "Crédits ajustés avec succès. Nouveau solde : " + nouveauSolde);
        } catch (BusinessException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, e.getMessage());
        } catch (SQLException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Erreur base de données : " + e.getMessage());
        }
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        Utilisateur current = Session.getUtilisateur(req);
        String path = req.getPathInfo();
        int targetEtudiantId;

        if (path == null || path.equals("/") || path.isBlank()) {
            if (current.getRole() == Role.ETUDIANT) {
                targetEtudiantId = current.getIdUtilisateur();
            } else {
                JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "Spécifiez l'identifiant étudiant : /api/credits/{id}");
                return;
            }
        } else {
            String[] parts = path.split("/");
            try {
                targetEtudiantId = Integer.parseInt(parts[1]);
            } catch (Exception e) {
                JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "ID invalide");
                return;
            }
            if (current.getRole() == Role.ETUDIANT && targetEtudiantId != current.getIdUtilisateur()) {
                JsonResponse.error(resp, HttpServletResponse.SC_FORBIDDEN, "Vous ne pouvez consulter que votre propre historique");
                return;
            }
        }

        try {
            List<TransactionCredit> list = creditService.historique(targetEtudiantId);
            JsonResponse.success(resp, list);
        } catch (SQLException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Erreur base de données : " + e.getMessage());
        }
    }
}
