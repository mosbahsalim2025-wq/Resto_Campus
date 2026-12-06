package tn.uniresto.servlet;

import com.google.gson.JsonObject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tn.uniresto.exception.BusinessException;
import tn.uniresto.model.Evenement;
import tn.uniresto.service.EvenementService;
import tn.uniresto.util.JsonResponse;
import tn.uniresto.util.Session;

import java.io.IOException;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@WebServlet("/api/evenements/*")
public class EvenementServlet extends HttpServlet {

    private final EvenementService evenementService = new EvenementService();
    private static final DateTimeFormatter FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        String allParam = req.getParameter("all");
        try {
            List<Evenement> list;
            if ("true".equalsIgnoreCase(allParam) && Session.isAdmin(req)) {
                list = evenementService.listerTous();
            } else {
                list = evenementService.evenementsAVenir();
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
            if (json == null || !json.has("titre") || !json.has("dateEvenement")) {
                JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "Paramètres requis : titre, dateEvenement");
                return;
            }

            Evenement e = new Evenement();
            e.setTitre(json.get("titre").getAsString());
            e.setDescription(json.has("description") ? json.get("description").getAsString() : null);
            String dateStr = json.get("dateEvenement").getAsString();
            if (dateStr.length() == 16) dateStr += ":00"; // handle "yyyy-MM-ddTHH:mm"
            dateStr = dateStr.replace("T", " ");
            e.setDateEvenement(LocalDateTime.parse(dateStr, FORMATTER));
            e.setLieu(json.has("lieu") ? json.get("lieu").getAsString() : null);
            e.setImagePath(json.has("imagePath") ? json.get("imagePath").getAsString() : null);

            Evenement created = evenementService.creer(e);
            JsonResponse.success(resp, created, "Événement créé avec succès");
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

        int id = getIdFromPath(req.getPathInfo());
        if (id <= 0) {
            JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "ID invalide");
            return;
        }

        try {
            JsonObject json = JsonResponse.getGson().fromJson(req.getReader(), JsonObject.class);
            Evenement e = new Evenement();
            e.setIdEvenement(id);
            if (json.has("titre")) e.setTitre(json.get("titre").getAsString());
            if (json.has("description")) e.setDescription(json.get("description").getAsString());
            if (json.has("dateEvenement")) {
                String dateStr = json.get("dateEvenement").getAsString();
                if (dateStr.length() == 16) dateStr += ":00";
                dateStr = dateStr.replace("T", " ");
                e.setDateEvenement(LocalDateTime.parse(dateStr, FORMATTER));
            }
            if (json.has("lieu")) e.setLieu(json.get("lieu").getAsString());
            if (json.has("imagePath")) e.setImagePath(json.get("imagePath").getAsString());

            evenementService.modifier(e);
            JsonResponse.success(resp, e, "Événement modifié avec succès");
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
            JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "ID événement invalide");
            return;
        }

        try {
            evenementService.supprimer(id);
            JsonResponse.success(resp, null, "Événement supprimé");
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
