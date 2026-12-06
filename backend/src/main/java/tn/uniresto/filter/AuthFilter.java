package tn.uniresto.filter;

import jakarta.servlet.*;
import jakarta.servlet.annotation.WebFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import tn.uniresto.util.JsonResponse;
import tn.uniresto.util.Session;

import java.io.IOException;

@WebFilter("/api/*")
public class AuthFilter implements Filter {

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest req = (HttpServletRequest) request;
        HttpServletResponse resp = (HttpServletResponse) response;

        if ("OPTIONS".equalsIgnoreCase(req.getMethod())) {
            chain.doFilter(request, response);
            return;
        }

        String path = req.getRequestURI();
        // Allow public authentication endpoints
        if (path.endsWith("/api/auth/login") || path.endsWith("/api/auth/logout")) {
            chain.doFilter(request, response);
            return;
        }

        // For all other /api/* endpoints, verify session
        if (!Session.isAuthenticated(req)) {
            JsonResponse.error(resp, HttpServletResponse.SC_UNAUTHORIZED, "Veuillez vous connecter pour accéder à cette ressource.");
            return;
        }

        chain.doFilter(request, response);
    }
}
