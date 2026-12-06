package tn.uniresto;

import org.apache.catalina.Context;
import org.apache.catalina.LifecycleException;
import org.apache.catalina.loader.WebappLoader;
import org.apache.catalina.startup.Tomcat;
import org.apache.catalina.webresources.DirResourceSet;
import org.apache.catalina.webresources.StandardRoot;
import org.apache.tomcat.util.descriptor.web.FilterDef;
import org.apache.tomcat.util.descriptor.web.FilterMap;

import java.io.File;

/**
 * Lanceur autonome du serveur Tomcat embarqué pour UniResto.
 * Utilise addContext() (pas addWebapp()) pour éviter le parsing du web.xml.
 * Enregistre toutes les servlets et filtres programmatiquement.
 */
public class AppServer {

    public static void main(String[] args) throws LifecycleException {
        int port = 8080;
        String portEnv = System.getenv("PORT");
        if (portEnv != null && !portEnv.isBlank()) {
            try { port = Integer.parseInt(portEnv); } catch (NumberFormatException ignored) {}
        }

        Tomcat tomcat = new Tomcat();
        tomcat.setPort(port);
        tomcat.getConnector();

        File tempDir = new File(System.getProperty("java.io.tmpdir"), "uniresto-tomcat-" + System.currentTimeMillis());
        tempDir.mkdirs();
        tomcat.setBaseDir(tempDir.getAbsolutePath());

        // ── Contexte sans web.xml (addContext au lieu de addWebapp) ──────────
        Context ctx = tomcat.addContext("/uniresto", tempDir.getAbsolutePath());
        ctx.setParentClassLoader(AppServer.class.getClassLoader());
        WebappLoader loader = new WebappLoader();
        loader.setDelegate(true);
        ctx.setLoader(loader);

        // ── Ajout des classes compilées ───────────────────────────────────────
        File classesDir = new File("backend/target/classes");
        if (!classesDir.exists()) classesDir = new File("target/classes");

        if (classesDir.exists()) {
            StandardRoot resources = new StandardRoot(ctx);
            resources.addPreResources(new DirResourceSet(resources, "/WEB-INF/classes",
                    classesDir.getAbsolutePath(), "/"));
            ctx.setResources(resources);
        }

        // ── Filtres ───────────────────────────────────────────────────────────
        addFilter(ctx, "CorsFilter",  "tn.uniresto.filter.CorsFilter",  "/api/*");
        addFilter(ctx, "AuthFilter",  "tn.uniresto.filter.AuthFilter",  "/api/*");

        // ── Servlets ──────────────────────────────────────────────────────────
        addServlet(tomcat, ctx, "AuthServlet",      "tn.uniresto.servlet.AuthServlet",      "/api/auth/*");
        addServlet(tomcat, ctx, "EtudiantServlet",  "tn.uniresto.servlet.EtudiantServlet",  "/api/etudiants/*");
        addServlet(tomcat, ctx, "CreditServlet",    "tn.uniresto.servlet.CreditServlet",    "/api/credits/*");
        addServlet(tomcat, ctx, "CommandeServlet",  "tn.uniresto.servlet.CommandeServlet",  "/api/commandes/*");
        addServlet(tomcat, ctx, "RepasServlet",     "tn.uniresto.servlet.RepasServlet",     "/api/repas/*");
        addServlet(tomcat, ctx, "MenuServlet",      "tn.uniresto.servlet.MenuServlet",      "/api/menus/*");
        addServlet(tomcat, ctx, "PromotionServlet", "tn.uniresto.servlet.PromotionServlet", "/api/promotions/*");
        addServlet(tomcat, ctx, "EvenementServlet", "tn.uniresto.servlet.EvenementServlet", "/api/evenements/*");
        addServlet(tomcat, ctx, "ProfilServlet",    "tn.uniresto.servlet.ProfilServlet",    "/api/profil/*");
        addServlet(tomcat, ctx, "DashboardServlet", "tn.uniresto.servlet.DashboardServlet", "/api/dashboard");

        System.out.println("===============================================================");
        System.out.println("  UniResto Backend démarré sur : http://localhost:" + port + "/uniresto");
        System.out.println("  API REST accessible sur     : http://localhost:" + port + "/uniresto/api");
        System.out.println("===============================================================");

        tomcat.start();
        tomcat.getServer().await();
    }

    private static void addFilter(Context ctx, String name, String className, String urlPattern) {
        FilterDef fd = new FilterDef();
        fd.setFilterName(name);
        fd.setFilterClass(className);
        ctx.addFilterDef(fd);

        FilterMap fm = new FilterMap();
        fm.setFilterName(name);
        fm.addURLPattern(urlPattern);
        ctx.addFilterMap(fm);
    }

    private static void addServlet(Tomcat tomcat, Context ctx, String name, String className, String urlPattern) {
        tomcat.addServlet(ctx.getPath(), name, className);
        ctx.addServletMappingDecoded(urlPattern, name);
    }
}
