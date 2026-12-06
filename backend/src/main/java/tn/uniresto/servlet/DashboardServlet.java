package tn.uniresto.servlet;

import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tn.uniresto.service.DashboardService;
import tn.uniresto.util.JsonResponse;
import tn.uniresto.util.Session;

import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;

@WebServlet("/api/dashboard")
public class DashboardServlet extends HttpServlet {

    private final DashboardService dashboardService = new DashboardService();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        if (!Session.isAdmin(req)) {
            JsonResponse.error(resp, HttpServletResponse.SC_FORBIDDEN, "Accès réservé aux administrateurs");
            return;
        }

        try {
            Map<String, Object> stats = dashboardService.getStatistiques();
            JsonResponse.success(resp, stats);
        } catch (SQLException e) {
            JsonResponse.error(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Erreur base de données : " + e.getMessage());
        }
    }
}
