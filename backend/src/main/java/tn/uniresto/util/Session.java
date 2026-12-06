package tn.uniresto.util;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import tn.uniresto.model.Utilisateur;
import tn.uniresto.model.enums.Role;

public class Session {

    private static final String USER_KEY = "utilisateur";

    private Session() {
        // Utility class — no instantiation
    }

    /**
     * Stores the authenticated user in the HTTP session.
     */
    public static void setUtilisateur(HttpServletRequest req, Utilisateur u) {
        req.getSession(true).setAttribute(USER_KEY, u);
    }

    /**
     * Retrieves the authenticated user from the HTTP session, or {@code null}
     * if no user is logged in.
     */
    public static Utilisateur getUtilisateur(HttpServletRequest req) {
        HttpSession session = req.getSession(false);
        if (session == null) {
            return null;
        }
        return (Utilisateur) session.getAttribute(USER_KEY);
    }

    /**
     * Returns {@code true} if a user is currently authenticated.
     */
    public static boolean isAuthenticated(HttpServletRequest req) {
        return getUtilisateur(req) != null;
    }

    /**
     * Returns {@code true} if the authenticated user has the
     * {@link Role#ADMIN} role.
     */
    public static boolean isAdmin(HttpServletRequest req) {
        Utilisateur u = getUtilisateur(req);
        return u != null && u.getRole() == Role.ADMIN;
    }

    /**
     * Invalidates the current HTTP session, effectively logging the user out.
     */
    public static void clear(HttpServletRequest req) {
        HttpSession session = req.getSession(false);
        if (session != null) {
            session.invalidate();
        }
    }
}
