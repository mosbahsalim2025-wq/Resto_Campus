package tn.uniresto.servlet;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tn.uniresto.exception.BusinessException;
import tn.uniresto.model.Commande;
import tn.uniresto.model.Utilisateur;
import tn.uniresto.model.enums.Role;
import tn.uniresto.service.CommandeService;
import tn.uniresto.util.JsonResponse;
import tn.uniresto.util.Session;

import java.io.IOException;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@WebServlet("/api/commandes/*")
public class CommandeServlet extends HttpServlet {

    private final CommandeService commandeService = new CommandeService();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        Utilisateur current = Session.getUtilisateur(req);
        int idEtudiant = current.getIdUtilisateur();

        String etuParam = req.getParameter("idEtudiant");
        if (etuParam != null && !etuParam.isBlank()) {
            if (current.getRole() == Role.ADMIN) {
                idEtudiant = Integer.parseInt(etuParam);
            } else if (Integer.parseInt(etuParam) != current.getIdUtilisateur()) {
                JsonResponse.error(resp, HttpServletResponse.SC_FORBIDDEN, "Accès refusé");
                return;
            }
        }

        try {
            List<Commande> list = commandeService.historiqueRepas(idEtudiant);
            JsonResponse.success(resp, list);
        } catch (SQLException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Erreur base de données : " + e.getMessage());
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        Utilisateur current = Session.getUtilisateur(req);
        if (current.getRole() != Role.ETUDIANT) {
            JsonResponse.error(resp, HttpServletResponse.SC_FORBIDDEN, "Seul un étudiant peut commander des repas.");
            return;
        }

        try {
            JsonObject json = JsonResponse.getGson().fromJson(req.getReader(), JsonObject.class);
            if (json == null || !json.has("idMenu") || !json.has("repas")) {
                JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "Paramètres requis : idMenu, repas (map repasId: quantite)");
                return;
            }

            int idMenu = json.get("idMenu").getAsInt();
            JsonObject repasJson = json.getAsJsonObject("repas");
            Map<Integer, Integer> repasMap = new HashMap<>();
            for (Map.Entry<String, JsonElement> entry : repasJson.entrySet()) {
                int idRepas = Integer.parseInt(entry.getKey());
                int qte = entry.getValue().getAsInt();
                repasMap.put(idRepas, qte);
            }

            Commande c = commandeService.passerCommande(current.getIdUtilisateur(), idMenu, repasMap);
            JsonResponse.success(resp, c, "Commande confirmée ! Votre solde a été débité.");
        } catch (BusinessException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, e.getMessage());
        } catch (SQLException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Erreur technique : " + e.getMessage());
        }
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        String path = req.getPathInfo();
        if (path == null) {
            JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "URL invalide");
            return;
        }

        String[] parts = path.split("/");
        if (parts.length < 2) {
            JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "ID manquant");
            return;
        }

        try {
            int idCommande = Integer.parseInt(parts[1]);
            String action = parts.length >= 3 ? parts[2] : "";

            if ("annuler".equalsIgnoreCase(action)) {
                commandeService.annulerCommande(idCommande);
                JsonResponse.success(resp, null, "Commande annulée. Vos crédits ont été remboursés.");
            } else {
                JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "Action non supportée");
            }
        } catch (NumberFormatException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "ID commande invalide");
        } catch (BusinessException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, e.getMessage());
        } catch (SQLException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Erreur base de données : " + e.getMessage());
        }
    }
}
