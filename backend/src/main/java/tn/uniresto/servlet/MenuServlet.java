package tn.uniresto.servlet;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tn.uniresto.exception.BusinessException;
import tn.uniresto.model.Menu;
import tn.uniresto.model.enums.TypeService;
import tn.uniresto.service.MenuService;
import tn.uniresto.util.JsonResponse;
import tn.uniresto.util.Session;

import java.io.IOException;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@WebServlet("/api/menus/*")
public class MenuServlet extends HttpServlet {

    private final MenuService menuService = new MenuService();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        String path = req.getPathInfo();
        try {
            if (path == null || path.equals("/") || path.equals("/semaine")) {
                String lundiParam = req.getParameter("lundi");
                LocalDate lundi = (lundiParam != null && !lundiParam.isBlank())
                        ? LocalDate.parse(lundiParam)
                        : LocalDate.now();
                List<Menu> list = menuService.menuDeLaSemaine(lundi);
                JsonResponse.success(resp, list);
            } else {
                int id = getIdFromPath(path);
                Menu m = menuService.trouverParId(id);
                JsonResponse.success(resp, m);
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
            if (json == null || !json.has("dateMenu") || !json.has("service")) {
                JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "Paramètres requis : dateMenu, service, idsRepas");
                return;
            }

            LocalDate date = LocalDate.parse(json.get("dateMenu").getAsString());
            TypeService service = TypeService.valueOf(json.get("service").getAsString().toUpperCase());

            List<Integer> idsRepas = new ArrayList<>();
            if (json.has("idsRepas")) {
                JsonArray arr = json.getAsJsonArray("idsRepas");
                for (JsonElement el : arr) {
                    idsRepas.add(el.getAsInt());
                }
            }

            Menu m = menuService.composerMenu(date, service, idsRepas);
            JsonResponse.success(resp, m, "Menu enregistré avec succès");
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

        String path = req.getPathInfo();
        int id = getIdFromPath(path);
        if (id <= 0) {
            JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "ID de menu manquant ou invalide");
            return;
        }

        try {
            menuService.supprimerMenu(id);
            JsonResponse.success(resp, null, "Menu supprimé avec succès");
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
