-- ============================================================
-- UniResto — Base de données MySQL 8
-- Script de création des tables (10 tables InnoDB)
-- ============================================================

CREATE DATABASE IF NOT EXISTS uniresto
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE uniresto;

-- -----------------------------------------------------------
-- 1. UTILISATEUR (table mère pour étudiants et admins)
-- -----------------------------------------------------------
CREATE TABLE utilisateur (
  id_utilisateur    INT AUTO_INCREMENT PRIMARY KEY,
  nom               VARCHAR(60)  NOT NULL,
  prenom            VARCHAR(60)  NOT NULL,
  email             VARCHAR(120) NOT NULL UNIQUE,
  mot_de_passe_hash VARCHAR(255) NOT NULL,
  role              ENUM('ETUDIANT','ADMIN') NOT NULL,
  statut            ENUM('ACTIF','SUSPENDU') NOT NULL DEFAULT 'ACTIF',
  photo_path        VARCHAR(255) NULL,
  date_creation     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- -----------------------------------------------------------
-- 2. ETUDIANT (spécialisation de UTILISATEUR)
-- -----------------------------------------------------------
CREATE TABLE etudiant (
  id_utilisateur INT PRIMARY KEY,
  matricule      VARCHAR(20) NOT NULL UNIQUE,
  solde_credits  INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_etudiant_user FOREIGN KEY (id_utilisateur)
      REFERENCES utilisateur(id_utilisateur) ON DELETE CASCADE,
  CONSTRAINT ck_solde CHECK (solde_credits >= 0)
) ENGINE=InnoDB;

-- -----------------------------------------------------------
-- 3. REPAS
-- -----------------------------------------------------------
CREATE TABLE repas (
  id_repas     INT AUTO_INCREMENT PRIMARY KEY,
  nom          VARCHAR(100) NOT NULL,
  description  VARCHAR(255),
  categorie    ENUM('ENTREE','PLAT','DESSERT','BOISSON') NOT NULL,
  cout_credits INT NOT NULL,
  image_path   VARCHAR(255),
  actif        BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT ck_cout CHECK (cout_credits > 0)
) ENGINE=InnoDB;

-- -----------------------------------------------------------
-- 4. MENU (un menu = un jour + un service)
-- -----------------------------------------------------------
CREATE TABLE menu (
  id_menu   INT AUTO_INCREMENT PRIMARY KEY,
  date_menu DATE NOT NULL,
  service   ENUM('DEJEUNER','DINER') NOT NULL,
  UNIQUE KEY uq_menu (date_menu, service)
) ENGINE=InnoDB;

-- -----------------------------------------------------------
-- 5. MENU_REPAS (association N:N entre MENU et REPAS)
-- -----------------------------------------------------------
CREATE TABLE menu_repas (
  id_menu  INT NOT NULL,
  id_repas INT NOT NULL,
  PRIMARY KEY (id_menu, id_repas),
  FOREIGN KEY (id_menu)  REFERENCES menu(id_menu)   ON DELETE CASCADE,
  FOREIGN KEY (id_repas) REFERENCES repas(id_repas)
) ENGINE=InnoDB;

-- -----------------------------------------------------------
-- 6. PROMOTION
-- -----------------------------------------------------------
CREATE TABLE promotion (
  id_promotion   INT AUTO_INCREMENT PRIMARY KEY,
  titre          VARCHAR(100) NOT NULL,
  description    VARCHAR(255),
  taux_reduction TINYINT UNSIGNED NOT NULL,
  date_debut     DATE NOT NULL,
  date_fin       DATE NOT NULL,
  id_repas       INT NULL,
  actif          BOOLEAN NOT NULL DEFAULT TRUE,
  FOREIGN KEY (id_repas) REFERENCES repas(id_repas) ON DELETE CASCADE,
  CONSTRAINT ck_taux  CHECK (taux_reduction BETWEEN 1 AND 100),
  CONSTRAINT ck_dates CHECK (date_fin >= date_debut)
) ENGINE=InnoDB;

-- -----------------------------------------------------------
-- 7. EVENEMENT
-- -----------------------------------------------------------
CREATE TABLE evenement (
  id_evenement   INT AUTO_INCREMENT PRIMARY KEY,
  titre          VARCHAR(120) NOT NULL,
  description    TEXT,
  date_evenement DATETIME NOT NULL,
  lieu           VARCHAR(120),
  image_path     VARCHAR(255)
) ENGINE=InnoDB;

-- -----------------------------------------------------------
-- 8. COMMANDE
-- -----------------------------------------------------------
CREATE TABLE commande (
  id_commande   INT AUTO_INCREMENT PRIMARY KEY,
  id_etudiant   INT NOT NULL,
  id_menu       INT NOT NULL,
  date_commande DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  total_credits INT NOT NULL,
  statut        ENUM('CONFIRMEE','ANNULEE') NOT NULL DEFAULT 'CONFIRMEE',
  FOREIGN KEY (id_etudiant) REFERENCES etudiant(id_utilisateur),
  FOREIGN KEY (id_menu)     REFERENCES menu(id_menu)
) ENGINE=InnoDB;

-- -----------------------------------------------------------
-- 9. LIGNE_COMMANDE
-- -----------------------------------------------------------
CREATE TABLE ligne_commande (
  id_ligne      INT AUTO_INCREMENT PRIMARY KEY,
  id_commande   INT NOT NULL,
  id_repas      INT NOT NULL,
  id_promotion  INT NULL,
  quantite      INT NOT NULL DEFAULT 1,
  cout_unitaire INT NOT NULL,
  FOREIGN KEY (id_commande)  REFERENCES commande(id_commande) ON DELETE CASCADE,
  FOREIGN KEY (id_repas)     REFERENCES repas(id_repas),
  FOREIGN KEY (id_promotion) REFERENCES promotion(id_promotion),
  CONSTRAINT ck_qte CHECK (quantite >= 1)
) ENGINE=InnoDB;

-- -----------------------------------------------------------
-- 10. TRANSACTION_CREDIT
-- -----------------------------------------------------------
CREATE TABLE transaction_credit (
  id_transaction INT AUTO_INCREMENT PRIMARY KEY,
  id_etudiant    INT NOT NULL,
  type_operation ENUM('AJOUT','RETRAIT','REPAS','REMBOURSEMENT') NOT NULL,
  montant        INT NOT NULL,
  solde_apres    INT NOT NULL,
  date_operation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  motif          VARCHAR(200),
  id_admin       INT NULL,
  id_commande    INT NULL,
  FOREIGN KEY (id_etudiant) REFERENCES etudiant(id_utilisateur),
  FOREIGN KEY (id_admin)    REFERENCES utilisateur(id_utilisateur),
  FOREIGN KEY (id_commande) REFERENCES commande(id_commande),
  INDEX idx_tx_etudiant (id_etudiant, date_operation)
) ENGINE=InnoDB;
