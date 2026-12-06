package tn.uniresto.servlet;

import com.google.gson.JsonObject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tn.uniresto.exception.AuthException;
import tn.uniresto.model.Etudiant;
import tn.uniresto.model.Utilisateur;
import tn.uniresto.model.enums.Role;
import tn.uniresto.service.AuthService;
import tn.uniresto.service.EtudiantService;
import tn.uniresto.util.JsonResponse;
import tn.uniresto.util.Session;

import java.io.IOException;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.Map;

@WebServlet("/api/auth/*")
public class AuthServlet extends HttpServlet {

    private final AuthService authService = new AuthService();
    private final EtudiantService etudiantService = new EtudiantService();

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        String path = req.getPathInfo();
        if (path == null) path = "";

        if (path.equals("/login")) {
            handleLogin(req, resp);
        } else if (path.equals("/logout")) {
            handleLogout(req, resp);
        } else {
            JsonResponse.error(resp, HttpServletResponse.SC_NOT_FOUND, "Action non trouvée");
        }
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        String path = req.getPathInfo();
        if (path == null) path = "";

        if (path.equals("/me")) {
            handleMe(req, resp);
        } else {
            JsonResponse.error(resp, HttpServletResponse.SC_NOT_FOUND, "Action non trouvée");
        }
    }

    private void handleLogin(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        try {
            JsonObject json = JsonResponse.getGson().fromJson(req.getReader(), JsonObject.class);
            if (json == null || !json.has("email") || !json.has("motDePasse") || !json.has("role")) {
                JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "Paramètres manquants : email, motDePasse, role requis.");
                return;
            }

            String email = json.get("email").getAsString();
            String motDePasse = json.get("motDePasse").getAsString();
            Role role = Role.valueOf(json.get("role").getAsString().toUpperCase());

            Utilisateur u = authService.authentifier(email, motDePasse, role);
            Session.setUtilisateur(req, u);

            Map<String, Object> userData = buildUserData(u);
            JsonResponse.success(resp, userData, "Connexion réussie");
        } catch (AuthException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_UNAUTHORIZED, e.getMessage());
        } catch (IllegalArgumentException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "Rôle invalide (doit être ETUDIANT ou ADMIN).");
        } catch (SQLException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Erreur base de données : " + e.getMessage());
        }
    }

    private void handleLogout(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        Session.clear(req);
        JsonResponse.success(resp, null, "Déconnexion réussie");
    }

    private void handleMe(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        Utilisateur u = Session.getUtilisateur(req);
        if (u == null) {
            JsonResponse.error(resp, HttpServletResponse.SC_UNAUTHORIZED, "Non authentifié");
            return;
        }

        try {
            Map<String, Object> userData = buildUserData(u);
            JsonResponse.success(resp, userData);
        } catch (SQLException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Erreur base de données : " + e.getMessage());
        }
    }

    private Map<String, Object> buildUserData(Utilisateur u) throws SQLException {
        Map<String, Object> data = new HashMap<>();
        data.put("idUtilisateur", u.getIdUtilisateur());
        data.put("nom", u.getNom());
        data.put("prenom", u.getPrenom());
        data.put("email", u.getEmail());
        data.put("role", u.getRole().name());
        data.put("statut", u.getStatut().name());
        data.put("photoPath", u.getPhotoPath());

        if (u.getRole() == Role.ETUDIANT) {
            Etudiant etu = etudiantService.trouverParId(u.getIdUtilisateur());
            if (etu != null) {
                data.put("matricule", etu.getMatricule());
                data.put("soldeCredits", etu.getSoldeCredits());
            }
        }
        return data;
    }
}
