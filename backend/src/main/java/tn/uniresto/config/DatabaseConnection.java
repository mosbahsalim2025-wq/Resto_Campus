package tn.uniresto.config;

import java.io.IOException;
import java.io.InputStream;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.Properties;

public class DatabaseConnection {

    private static final String URL;
    private static final String USER;
    private static final String PASSWORD;

    static {
        Properties props = new Properties();
        try (InputStream is = DatabaseConnection.class.getClassLoader()
                .getResourceAsStream("config.properties")) {
            if (is == null) {
                throw new ExceptionInInitializerError(
                        "config.properties introuvable dans le classpath");
            }
            props.load(is);
            URL = props.getProperty("db.url");
            USER = props.getProperty("db.user");
            PASSWORD = props.getProperty("db.password");
        } catch (IOException e) {
            throw new ExceptionInInitializerError(e);
        }
    }

    private DatabaseConnection() {
        // Utility class — no instantiation
    }

    /**
     * Returns a new JDBC connection using the properties loaded from
     * {@code config.properties}. Forces utf8mb4 character set to ensure
     * proper handling of all Unicode characters (including Arabic, special chars).
     */
    public static Connection getConnection() throws SQLException {
        Connection conn = DriverManager.getConnection(URL, USER, PASSWORD);
        try (Statement st = conn.createStatement()) {
            st.execute("SET NAMES 'utf8mb4' COLLATE 'utf8mb4_unicode_ci'");
        }
        return conn;
    }
}
