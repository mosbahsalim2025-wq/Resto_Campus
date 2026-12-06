-- ============================================================
-- UniResto — Jeu de données de test
-- Exécuter APRÈS schema.sql
-- Mots de passe : "password" hashé en BCrypt (coût 12)
-- ============================================================

USE uniresto;

-- -----------------------------------------------------------
-- Administrateur initial
-- Mot de passe : admin123 (BCrypt hash)
-- -----------------------------------------------------------
INSERT INTO utilisateur (nom, prenom, email, mot_de_passe_hash, role, statut)
VALUES ('Ben Salem', 'Ahmed', 'admin@uniresto.tn',
        '$2a$12$NgkX9.eiO9FZ2Lk7FkUoue1nTxhpVsnJaZ.iOJevXykSmC2x/D3.a',
        'ADMIN', 'ACTIF');

-- -----------------------------------------------------------
-- 5 Étudiants
-- Mot de passe pour tous : password (BCrypt hash)
-- -----------------------------------------------------------
INSERT INTO utilisateur (nom, prenom, email, mot_de_passe_hash, role, statut) VALUES
('Trabelsi', 'Sami',   'sami.trabelsi@etudiant.tn',   '$2a$12$MoR2/dLvDihfMhYDJWihP.lukQIgyGY2Q0RE6t2t4WbIuhFDvjHqC', 'ETUDIANT', 'ACTIF'),
('Bouazizi', 'Fatma',  'fatma.bouazizi@etudiant.tn',   '$2a$12$MoR2/dLvDihfMhYDJWihP.lukQIgyGY2Q0RE6t2t4WbIuhFDvjHqC', 'ETUDIANT', 'ACTIF'),
('Jebali',   'Mohamed','mohamed.jebali@etudiant.tn',   '$2a$12$MoR2/dLvDihfMhYDJWihP.lukQIgyGY2Q0RE6t2t4WbIuhFDvjHqC', 'ETUDIANT', 'ACTIF'),
('Mansouri', 'Ines',   'ines.mansouri@etudiant.tn',    '$2a$12$MoR2/dLvDihfMhYDJWihP.lukQIgyGY2Q0RE6t2t4WbIuhFDvjHqC', 'ETUDIANT', 'ACTIF'),
('Khelifi',  'Youssef','youssef.khelifi@etudiant.tn',  '$2a$12$MoR2/dLvDihfMhYDJWihP.lukQIgyGY2Q0RE6t2t4WbIuhFDvjHqC', 'ETUDIANT', 'SUSPENDU');

INSERT INTO etudiant (id_utilisateur, matricule, solde_credits) VALUES
(2, 'ETU-2024-001', 42),
(3, 'ETU-2024-002', 30),
(4, 'ETU-2024-003', 15),
(5, 'ETU-2024-004', 100),
(6, 'ETU-2024-005', 0);

-- -----------------------------------------------------------
-- 10 Repas
-- -----------------------------------------------------------
INSERT INTO repas (nom, description, categorie, cout_credits, actif) VALUES
('Salade Mechouia',      'Salade tunisienne grillee aux poivrons et tomates',   'ENTREE',  2, TRUE),
('Chorba Frik',          'Soupe traditionnelle au ble vert concasse',           'ENTREE',  2, TRUE),
('Couscous au Poisson',  'Couscous tunisien avec poisson frais et legumes',     'PLAT',    5, TRUE),
('Ojja aux Merguez',     'Oeufs poches dans une sauce tomate epicee',           'PLAT',    4, TRUE),
('Lablabi',              'Soupe de pois chiches au cumin et harissa',           'PLAT',    3, TRUE),
('Makroudh',             'Patisserie aux dattes frite et enrobee de miel',      'DESSERT', 2, TRUE),
('Bambalouni',           'Beignet tunisien saupoudre de sucre',                 'DESSERT', 1, TRUE),
('The a la Menthe',      'The vert a la menthe fraiche avec pignons',          'BOISSON', 1, TRUE),
('Citronnade Maison',    'Jus de citron frais sucre',                           'BOISSON', 1, TRUE),
('Fricasse',             'Petit pain frit farci au thon, olives et harissa',    'PLAT',    3, FALSE);

-- -----------------------------------------------------------
-- Menus de la semaine courante (du 24 au 30 novembre 2026)
-- -----------------------------------------------------------
INSERT INTO menu (id_menu, date_menu, service) VALUES
(6,  '2026-11-24', 'DEJEUNER'),
(7,  '2026-11-24', 'DINER'),
(8,  '2026-11-25', 'DEJEUNER'),
(9,  '2026-11-25', 'DINER'),
(10, '2026-11-26', 'DEJEUNER'),
(11, '2026-11-26', 'DINER'),
(12, '2026-11-27', 'DEJEUNER'),
(13, '2026-11-27', 'DINER'),
(14, '2026-11-28', 'DEJEUNER'),
(15, '2026-11-28', 'DINER');

INSERT INTO menu_repas (id_menu, id_repas) VALUES
(6, 1), (6, 3), (6, 6), (6, 8),
(7, 2), (7, 4), (7, 7), (7, 9),
(8, 1), (8, 5), (8, 6), (8, 9),
(9, 2), (9, 3), (9, 7), (9, 8),
(10, 1), (10, 4), (10, 6), (10, 8),
(11, 2), (11, 5), (11, 7), (11, 9),
(12, 1), (12, 3), (12, 6), (12, 9),
(13, 2), (13, 4), (13, 7), (13, 8),
(14, 1), (14, 2), (14, 3), (14, 4), (14, 7), (14, 8), (14, 9),
(15, 2), (15, 4), (15, 5), (15, 6), (15, 9);

-- -----------------------------------------------------------
-- Menus semaine suivante (du 1er au 3 décembre 2026)
-- -----------------------------------------------------------
INSERT INTO menu (id_menu, date_menu, service) VALUES
(1, '2026-12-01', 'DEJEUNER'),
(2, '2026-12-01', 'DINER'),
(3, '2026-12-02', 'DEJEUNER'),
(4, '2026-12-02', 'DINER'),
(5, '2026-12-03', 'DEJEUNER');

INSERT INTO menu_repas (id_menu, id_repas) VALUES
(1, 1), (1, 3), (1, 6), (1, 8),
(2, 2), (2, 4), (2, 7), (2, 9),
(3, 1), (3, 5), (3, 6), (3, 9),
(4, 2), (4, 3), (4, 7), (4, 8),
(5, 1), (5, 4), (5, 6), (5, 8);

-- -----------------------------------------------------------
-- 2 Promotions
-- -----------------------------------------------------------
INSERT INTO promotion (titre, description, taux_reduction, date_debut, date_fin, id_repas, actif) VALUES
('Promo Couscous',     'Reduction sur le Couscous au Poisson',       20, '2026-11-20', '2026-12-07', 3, TRUE),
('Semaine de Bienvenue','10% de reduction sur tous les repas',        10, '2026-11-20', '2026-12-05', NULL, TRUE);

-- -----------------------------------------------------------
-- 2 Événements
-- -----------------------------------------------------------
INSERT INTO evenement (titre, description, date_evenement, lieu) VALUES
('Journee Gastronomique Tunisienne',
 'Decouvrez les specialites regionales de la Tunisie : couscous au poisson de Sfax, Lablabi de Tunis et patisseries de Kairouan.',
 '2026-12-10 12:00:00',
 'Salle principale du restaurant universitaire'),
('Soiree Ramadan Kareem',
 'Buffet special Iftar avec une selection de soupes, plats traditionnels et patisseries orientales.',
 '2027-03-15 18:30:00',
 'Grande cour du campus');

-- -----------------------------------------------------------
-- 1 Commande de test (Sami — Lundi Déjeuner)
-- -----------------------------------------------------------
INSERT INTO commande (id_commande, id_etudiant, id_menu, total_credits, statut)
VALUES (1, 2, 1, 8, 'CONFIRMEE');

INSERT INTO ligne_commande (id_commande, id_repas, id_promotion, quantite, cout_unitaire) VALUES
(1, 1, NULL, 1, 2),   -- Salade Mechouia : 2 credits
(1, 3, NULL, 1, 5),   -- Couscous au Poisson : 5 credits
(1, 8, NULL, 1, 1);   -- The a la Menthe : 1 credit

-- Transaction de crédit correspondante
INSERT INTO transaction_credit (id_etudiant, type_operation, montant, solde_apres, motif, id_commande)
VALUES (2, 'REPAS', -8, 42, 'Commande #1 — Lundi Dejeuner', 1);

-- Crédits ajoutés par l'admin à Fatma
INSERT INTO transaction_credit (id_etudiant, type_operation, montant, solde_apres, motif, id_admin)
VALUES (3, 'AJOUT', 30, 30, 'Credit initial semestre 1', 1);
