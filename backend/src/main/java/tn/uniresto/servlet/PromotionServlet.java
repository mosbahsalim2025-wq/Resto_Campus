package tn.uniresto.servlet;

import com.google.gson.JsonObject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tn.uniresto.exception.BusinessException;
import tn.uniresto.model.Promotion;
import tn.uniresto.service.PromotionService;
import tn.uniresto.util.JsonResponse;
import tn.uniresto.util.Session;

import java.io.IOException;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;

@WebServlet("/api/promotions/*")
public class PromotionServlet extends HttpServlet {

    private final PromotionService promotionService = new PromotionService();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        String allParam = req.getParameter("all");
        try {
            List<Promotion> list;
            if ("true".equalsIgnoreCase(allParam) && Session.isAdmin(req)) {
                list = promotionService.listerToutes();
            } else {
                list = promotionService.promotionsActives(LocalDate.now());
            }
            JsonResponse.success(resp, list);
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
            if (json == null || !json.has("titre") || !json.has("tauxReduction") || !json.has("dateDebut") || !json.has("dateFin")) {
                JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "Champs requis : titre, tauxReduction, dateDebut, dateFin");
                return;
            }

            Promotion p = new Promotion();
            p.setTitre(json.get("titre").getAsString());
            p.setDescription(json.has("description") ? json.get("description").getAsString() : null);
            p.setTauxReduction(json.get("tauxReduction").getAsInt());
            p.setDateDebut(LocalDate.parse(json.get("dateDebut").getAsString()));
            p.setDateFin(LocalDate.parse(json.get("dateFin").getAsString()));
            if (json.has("idRepas") && !json.get("idRepas").isJsonNull() && json.get("idRepas").getAsInt() > 0) {
                p.setIdRepas(json.get("idRepas").getAsInt());
            } else {
                p.setIdRepas(null);
            }
            p.setActif(true);

            Promotion created = promotionService.creer(p);
            JsonResponse.success(resp, created, "Promotion créée avec succès");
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
        int id = getIdFromPath(path);
        if (id <= 0) {
            JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "ID invalide");
            return;
        }

        try {
            JsonObject json = JsonResponse.getGson().fromJson(req.getReader(), JsonObject.class);
            Promotion p = new Promotion();
            p.setIdPromotion(id);
            if (json.has("titre")) p.setTitre(json.get("titre").getAsString());
            if (json.has("description")) p.setDescription(json.get("description").getAsString());
            if (json.has("tauxReduction")) p.setTauxReduction(json.get("tauxReduction").getAsInt());
            if (json.has("dateDebut")) p.setDateDebut(LocalDate.parse(json.get("dateDebut").getAsString()));
            if (json.has("dateFin")) p.setDateFin(LocalDate.parse(json.get("dateFin").getAsString()));
            if (json.has("idRepas")) {
                if (json.get("idRepas").isJsonNull() || json.get("idRepas").getAsInt() <= 0) {
                    p.setIdRepas(null);
                } else {
                    p.setIdRepas(json.get("idRepas").getAsInt());
                }
            }
            if (json.has("actif")) p.setActif(json.get("actif").getAsBoolean());

            promotionService.modifier(p);
            JsonResponse.success(resp, p, "Promotion modifiée avec succès");
        } catch (BusinessException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, e.getMessage());
        } catch (SQLException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Erreur base de données : " + e.getMessage());
        }
    }

    @Override
    protected void doDelete(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        if (!Session.isAdmin(req)) {
            JsonResponse.error(resp, HttpServletResponse.SC_FORBIDDEN, "Accès réservé aux administrateurs");
            return;
        }

        int id = getIdFromPath(req.getPathInfo());
        if (id <= 0) {
            JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "ID promotion invalide");
            return;
        }

        try {
            promotionService.supprimer(id);
            JsonResponse.success(resp, null, "Promotion supprimée");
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
