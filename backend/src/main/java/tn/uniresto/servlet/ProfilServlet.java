package tn.uniresto.servlet;

import com.google.gson.JsonObject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tn.uniresto.exception.AuthException;
import tn.uniresto.exception.BusinessException;
import tn.uniresto.model.Etudiant;
import tn.uniresto.model.Utilisateur;
import tn.uniresto.model.enums.Role;
import tn.uniresto.service.EtudiantService;
import tn.uniresto.service.ProfilService;
import tn.uniresto.util.JsonResponse;
import tn.uniresto.util.Session;

import java.io.IOException;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.Map;

@WebServlet("/api/profil/*")
public class ProfilServlet extends HttpServlet {

    private final ProfilService profilService = new ProfilService();
    private final EtudiantService etudiantService = new EtudiantService();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        Utilisateur u = Session.getUtilisateur(req);
        if (u == null) {
            JsonResponse.error(resp, HttpServletResponse.SC_UNAUTHORIZED, "Non authentifié");
            return;
        }

        Map<String, Object> data = new HashMap<>();
        data.put("idUtilisateur", u.getIdUtilisateur());
        data.put("nom", u.getNom());
        data.put("prenom", u.getPrenom());
        data.put("email", u.getEmail());
        data.put("role", u.getRole().name());
        data.put("statut", u.getStatut().name());
        data.put("photoPath", u.getPhotoPath());

        try {
            if (u.getRole() == Role.ETUDIANT) {
                Etudiant e = etudiantService.trouverParId(u.getIdUtilisateur());
                if (e != null) {
                    data.put("matricule", e.getMatricule());
                    data.put("soldeCredits", e.getSoldeCredits());
                }
            }
            JsonResponse.success(resp, data);
        } catch (SQLException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Erreur base de données : " + e.getMessage());
        }
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        Utilisateur u = Session.getUtilisateur(req);
        String path = req.getPathInfo();
        if (path == null) path = "";

        try {
            JsonObject json = JsonResponse.getGson().fromJson(req.getReader(), JsonObject.class);

            if (path.equals("/nom")) {
                if (json == null || !json.has("nom") || !json.has("prenom")) {
                    JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "Nom et prénom requis");
                    return;
                }
                String nom = json.get("nom").getAsString();
                String prenom = json.get("prenom").getAsString();
                profilService.changerNom(u.getIdUtilisateur(), nom, prenom);
                u.setNom(nom);
                u.setPrenom(prenom);
                Session.setUtilisateur(req, u);
                JsonResponse.success(resp, null, "Nom et prénom mis à jour avec succès");

            } else if (path.equals("/motdepasse")) {
                if (json == null || !json.has("ancienMotDePasse") || !json.has("nouveauMotDePasse")) {
                    JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "Ancien et nouveau mot de passe requis");
                    return;
                }
                String ancien = json.get("ancienMotDePasse").getAsString();
                String nouveau = json.get("nouveauMotDePasse").getAsString();
                profilService.changerMotDePasse(u.getIdUtilisateur(), ancien, nouveau);
                JsonResponse.success(resp, null, "Mot de passe changé avec succès");

            } else if (path.equals("/photo")) {
                if (json == null || !json.has("photoPath")) {
                    JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "Chemin photo requis");
                    return;
                }
                String photoPath = json.get("photoPath").getAsString();
                profilService.changerPhoto(u.getIdUtilisateur(), photoPath);
                u.setPhotoPath(photoPath);
                Session.setUtilisateur(req, u);
                JsonResponse.success(resp, null, "Photo mise à jour avec succès");

            } else {
                JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, "Action non reconnue : " + path);
            }
        } catch (AuthException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_UNAUTHORIZED, e.getMessage());
        } catch (BusinessException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_BAD_REQUEST, e.getMessage());
        } catch (SQLException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Erreur base de données : " + e.getMessage());
        }
    }
}
