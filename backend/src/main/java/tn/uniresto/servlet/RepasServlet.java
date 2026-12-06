package tn.uniresto.servlet;

import com.google.gson.JsonObject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tn.uniresto.exception.BusinessException;
import tn.uniresto.model.Repas;
import tn.uniresto.model.enums.Categorie;
import tn.uniresto.service.RepasService;
import tn.uniresto.util.JsonResponse;
import tn.uniresto.util.Session;

import java.io.IOException;
import java.sql.SQLException;
import java.util.List;

@WebServlet("/api/repas/*")
public class RepasServlet extends HttpServlet {

    private final RepasService repasService = new RepasService();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        String path = req.getPathInfo();
        try {
            if (path == null || path.equals("/") || path.isBlank()) {
                List<Repas> list = repasService.lister();
                JsonResponse.success(resp, list);
            } else {
                int id = getIdFromPath(path);
                Repas r = repasService.trouverParId(id);
                JsonResponse.success(resp, r);
            }
        } catch (BusinessException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_NOT_FOUND, e.getMessage());
        } catch (SQLException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Erreur base de données : " + e.getMessage());
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        if (!Session.isAdmin(req)) {
            JsonResponse.error(resp, HttpServletResponse.SC_FORBIDDEN, "Accès réservé aux administrateurs");
            return;
        }

        try {
            JsonObject json = JsonResponse.getGson().fromJson(req.getReader(), JsonObject.class);
            if (json == null) {
                JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "Données manquantes");
                return;
            }

            Repas r = new Repas();
            r.setNom(json.has("nom") ? json.get("nom").getAsString() : "");
            r.setDescription(json.has("description") ? json.get("description").getAsString() : "");
            r.setCategorie(Categorie.valueOf(json.get("categorie").getAsString().toUpperCase()));
            r.setCoutCredits(json.get("coutCredits").getAsInt());
            r.setImagePath(json.has("imagePath") ? json.get("imagePath").getAsString() : null);
            r.setActif(true);

            Repas created = repasService.creer(r);
            JsonResponse.success(resp, created, "Repas créé avec succès");
        } catch (BusinessException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, e.getMessage());
        } catch (SQLException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Erreur base de données : " + e.getMessage());
        }
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        if (!Session.isAdmin(req)) {
            JsonResponse.error(resp, HttpServletResponse.SC_FORBIDDEN, "Accès réservé aux administrateurs");
            return;
        }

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
            int id = Integer.parseInt(parts[1]);
            String action = parts.length >= 3 ? parts[2] : "";

            if ("activer".equalsIgnoreCase(action)) {
                repasService.activer(id);
                JsonResponse.success(resp, null, "Repas activé");
            } else if ("desactiver".equalsIgnoreCase(action)) {
                repasService.desactiver(id);
                JsonResponse.success(resp, null, "Repas désactivé");
            } else {
                JsonObject json = JsonResponse.getGson().fromJson(req.getReader(), JsonObject.class);
                Repas r = repasService.trouverParId(id);
                if (json.has("nom")) r.setNom(json.get("nom").getAsString());
                if (json.has("description")) r.setDescription(json.get("description").getAsString());
                if (json.has("categorie")) r.setCategorie(Categorie.valueOf(json.get("categorie").getAsString().toUpperCase()));
                if (json.has("coutCredits")) r.setCoutCredits(json.get("coutCredits").getAsInt());
                if (json.has("imagePath")) r.setImagePath(json.get("imagePath").getAsString());
                if (json.has("actif")) r.setActif(json.get("actif").getAsBoolean());

                repasService.modifier(r);
                JsonResponse.success(resp, r, "Repas modifié avec succès");
            }
        } catch (NumberFormatException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "ID invalide");
        } catch (BusinessException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, e.getMessage());
        } catch (SQLException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Erreur base de données : " + e.getMessage());
        }
    }

    private int getIdFromPath(String path) {
        if (path == null) return -1;
        String[] parts = path.split("/");
        if (parts.length >= 2) {
            try { return Integer.parseInt(parts[1]); } catch (NumberFormatException ignored) {}
        }
        return -1;
    }
}
