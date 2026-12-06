package tn.uniresto.servlet;

import com.google.gson.JsonObject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tn.uniresto.exception.BusinessException;
import tn.uniresto.model.Etudiant;
import tn.uniresto.model.enums.StatutCompte;
import tn.uniresto.service.EtudiantService;
import tn.uniresto.util.JsonResponse;
import tn.uniresto.util.Session;

import java.io.IOException;
import java.sql.SQLException;
import java.util.List;

@WebServlet("/api/etudiants/*")
public class EtudiantServlet extends HttpServlet {

    private final EtudiantService etudiantService = new EtudiantService();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        if (!Session.isAdmin(req)) {
            JsonResponse.error(resp, HttpServletResponse.SC_FORBIDDEN, "Accès réservé aux administrateurs");
            return;
        }

        String path = req.getPathInfo();
        try {
            if (path == null || path.equals("/") || path.isBlank()) {
                String q = req.getParameter("q");
                String statutParam = req.getParameter("statut");
                StatutCompte statut = null;
                if (statutParam != null && !statutParam.isBlank()) {
                    try { statut = StatutCompte.valueOf(statutParam.toUpperCase()); } catch (Exception ignored) {}
                }

                List<Etudiant> list;
                if ((q != null && !q.isBlank()) || statut != null) {
                    list = etudiantService.rechercher(q, statut);
                } else {
                    list = etudiantService.listerTous();
                }
                JsonResponse.success(resp, list);
            } else {
                int id = getIdFromPath(path);
                if (id <= 0) {
                    JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "ID invalide");
                    return;
                }
                Etudiant e = etudiantService.trouverParId(id);
                JsonResponse.success(resp, e);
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

            String nom = json.has("nom") ? json.get("nom").getAsString() : "";
            String prenom = json.has("prenom") ? json.get("prenom").getAsString() : "";
            String email = json.has("email") ? json.get("email").getAsString() : "";
            String motDePasse = json.has("motDePasse") ? json.get("motDePasse").getAsString() : "password";
            String matricule = json.has("matricule") ? json.get("matricule").getAsString() : "";

            Etudiant created = etudiantService.creer(nom, prenom, email, motDePasse, matricule);
            JsonResponse.success(resp, created, "Étudiant créé avec succès");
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

            if ("suspendre".equalsIgnoreCase(action)) {
                etudiantService.suspendre(id);
                JsonResponse.success(resp, null, "Compte étudiant suspendu");
            } else if ("reactiver".equalsIgnoreCase(action)) {
                etudiantService.reactiver(id);
                JsonResponse.success(resp, null, "Compte étudiant réactivé");
            } else {
                JsonObject json = JsonResponse.getGson().fromJson(req.getReader(), JsonObject.class);
                Etudiant e = etudiantService.trouverParId(id);
                if (json.has("nom")) e.setNom(json.get("nom").getAsString());
                if (json.has("prenom")) e.setPrenom(json.get("prenom").getAsString());
                if (json.has("email")) e.setEmail(json.get("email").getAsString());

                etudiantService.modifier(e);
                JsonResponse.success(resp, e, "Étudiant modifié avec succès");
            }
        } catch (NumberFormatException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "ID invalide");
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
            JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "ID manquant ou invalide");
            return;
        }

        try {
            etudiantService.supprimerOuDesactiver(id);
            JsonResponse.success(resp, null, "Étudiant désactivé/suspendu");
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
