package tn.uniresto.config;

import java.io.IOException;
import java.io.InputStream;
import java.util.Properties;

public class AppConfig {

    private static final Properties PROPS = new Properties();

    static {
        try (InputStream is = AppConfig.class.getClassLoader()
                .getResourceAsStream("config.properties")) {
            if (is == null) {
                throw new ExceptionInInitializerError(
                        "config.properties introuvable dans le classpath");
            }
            PROPS.load(is);
        } catch (IOException e) {
            throw new ExceptionInInitializerError(e);
        }
    }

    private AppConfig() {
        // Utility class — no instantiation
    }

    /**
     * Directory where uploaded files (photos, etc.) are stored.
     */
    public static String getUploadDir() {
        return PROPS.getProperty("app.upload.dir", "uploads");
    }

    /**
     * Maximum allowed size (in bytes) for an uploaded photo.
     */
    public static long getPhotoMaxSize() {
        return Long.parseLong(
                PROPS.getProperty("app.photo.max.size", "2097152")); // 2 MB default
    }
}
