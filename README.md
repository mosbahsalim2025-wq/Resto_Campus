# 🍽️ UniResto — Gestion de Restaurant Universitaire

Application web de gestion d'un restaurant universitaire en Tunisie.  
Les étudiants choisissent leurs repas et paient avec un **solde de crédits** géré par l'administration.

## Technologies

| Couche | Stack |
|--------|-------|
| **Backend** | Java 17, Servlets (Tomcat 10), JDBC, MySQL 8 |
| **Frontend** | HTML5, CSS3, JavaScript (vanilla) |
| **Sécurité** | BCrypt (jBCrypt), PreparedStatement, Sessions HTTP |
| **Build** | Maven 3.9 |

## Prérequis

- **JDK 17** — [adoptium.net](https://adoptium.net/)
- **Maven 3.9+** — [maven.apache.org](https://maven.apache.org/download.cgi)
- **MySQL 8.0** — [mysql.com](https://dev.mysql.com/downloads/installer/)
- **Apache Tomcat 10.1** — [tomcat.apache.org](https://tomcat.apache.org/download-10.cgi)

## Installation

### 1. Base de données

```bash
mysql -u root -p < sql/schema.sql
mysql -u root -p < sql/data.sql
```

Créer l'utilisateur dédié :
```sql
CREATE USER 'uniresto_app'@'localhost' IDENTIFIED BY 'UniResto2026!';
GRANT SELECT, INSERT, UPDATE, DELETE ON uniresto.* TO 'uniresto_app'@'localhost';
FLUSH PRIVILEGES;
```

### 2. Configuration

Copier le fichier de configuration :
```bash
cp backend/src/main/resources/config.properties.example backend/src/main/resources/config.properties
```
Modifier les identifiants MySQL dans `config.properties`.

### 3. Build & Déploiement

```bash
cd backend
mvn clean package
```

Copier `backend/target/uniresto.war` dans le dossier `webapps/` de Tomcat, puis démarrer Tomcat.

### 4. Frontend

Ouvrir `frontend/index.html` dans un navigateur, ou servir le dossier `frontend/` depuis Tomcat.

## Comptes de test

| Rôle | Email | Mot de passe |
|------|-------|-------------|
| Admin | admin@uniresto.tn | admin123 |
| Étudiant | sami.trabelsi@etudiant.tn | password |
| Étudiant (suspendu) | youssef.khelifi@etudiant.tn | password |

## Structure du projet

```
Resto_Campus_Project/
├── sql/              # Scripts SQL (schema + données de test)
├── backend/          # API REST Java (Maven WAR)
└── frontend/         # Interface web (HTML/CSS/JS)
```

## Auteurs

- Membre 1 : Prénom NOM
- Membre 2 : Prénom NOM
- Membre 3 : Prénom NOM
