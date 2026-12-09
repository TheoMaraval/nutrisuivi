-- Aliments de départ (valeurs pour 100 g, approximations d'après Ciqual / ANSES).
-- Les liquides sont exprimés en grammes (1 ml ≈ 1 g).
insert into public.food_catalog
  (name, category, kcal, protein, fat, carbs, fiber, sugars, salt, sat_fat, default_portion_g)
values
  -- Féculents et céréales
  ('Flocons d''avoine', 'feculents', 367, 13.5, 7.0, 59.0, 10.0, 1.1, 0.0, 1.3, 40),
  ('Riz blanc cuit', 'feculents', 130, 2.7, 0.3, 28.6, 0.4, 0.1, 0.0, 0.1, 150),
  ('Riz complet cuit', 'feculents', 140, 3.0, 1.0, 29.0, 1.8, 0.4, 0.0, 0.2, 150),
  ('Pâtes cuites', 'feculents', 147, 5.0, 0.9, 29.7, 1.8, 0.5, 0.0, 0.2, 180),
  ('Pâtes complètes cuites', 'feculents', 141, 5.5, 1.1, 26.0, 4.0, 0.8, 0.0, 0.2, 180),
  ('Pain baguette', 'feculents', 270, 9.0, 1.2, 55.0, 2.7, 2.5, 1.3, 0.3, 60),
  ('Pain complet', 'feculents', 245, 9.5, 2.5, 44.0, 7.0, 3.0, 1.1, 0.5, 40),
  ('Pomme de terre cuite à l''eau', 'feculents', 80, 2.0, 0.1, 17.0, 1.8, 0.8, 0.0, 0.0, 200),
  ('Patate douce cuite', 'feculents', 90, 1.6, 0.1, 20.0, 3.0, 6.5, 0.1, 0.0, 200),
  ('Quinoa cuit', 'feculents', 120, 4.4, 1.9, 19.7, 2.8, 0.9, 0.0, 0.2, 150),
  ('Semoule cuite', 'feculents', 112, 3.8, 0.2, 23.2, 1.3, 0.1, 0.0, 0.0, 150),
  ('Galettes de riz', 'feculents', 387, 8.0, 2.8, 81.0, 3.0, 0.5, 0.1, 0.6, 10),
  ('Muesli sans sucres ajoutés', 'feculents', 360, 10.0, 6.5, 60.0, 8.5, 15.0, 0.1, 1.0, 45),
  -- Protéines animales
  ('Blanc de poulet cuit', 'proteines', 150, 29.0, 3.6, 0.0, 0.0, 0.0, 0.2, 1.0, 120),
  ('Escalope de dinde cuite', 'proteines', 110, 24.0, 1.5, 0.0, 0.0, 0.0, 0.2, 0.5, 120),
  ('Bœuf haché 5 % MG', 'proteines', 125, 21.0, 5.0, 0.0, 0.0, 0.0, 0.2, 2.1, 125),
  ('Steak haché 15 % MG', 'proteines', 215, 19.0, 15.0, 0.0, 0.0, 0.0, 0.2, 6.5, 100),
  ('Jambon blanc découenné', 'proteines', 115, 21.0, 3.0, 1.0, 0.0, 0.8, 1.9, 1.1, 45),
  ('Saumon cuit', 'proteines', 206, 22.0, 13.0, 0.0, 0.0, 0.0, 0.1, 2.5, 125),
  ('Cabillaud cuit', 'proteines', 105, 23.0, 1.0, 0.0, 0.0, 0.0, 0.3, 0.2, 150),
  ('Thon au naturel égoutté', 'proteines', 116, 26.0, 1.0, 0.0, 0.0, 0.0, 0.9, 0.3, 100),
  ('Crevettes cuites', 'proteines', 95, 21.0, 1.0, 0.5, 0.0, 0.0, 1.0, 0.2, 100),
  ('Œuf entier', 'proteines', 140, 12.7, 9.8, 0.3, 0.0, 0.3, 0.3, 2.7, 50),
  -- Produits laitiers et alternatives
  ('Lait demi-écrémé', 'laitiers', 46, 3.3, 1.6, 4.7, 0.0, 4.7, 0.1, 1.0, 250),
  ('Boisson au soja nature', 'laitiers', 39, 3.3, 2.0, 1.8, 0.6, 0.5, 0.1, 0.3, 250),
  ('Skyr nature', 'laitiers', 63, 11.0, 0.2, 4.0, 0.0, 4.0, 0.1, 0.1, 150),
  ('Fromage blanc 0 %', 'laitiers', 47, 7.5, 0.2, 4.0, 0.0, 4.0, 0.1, 0.1, 100),
  ('Fromage blanc 3 %', 'laitiers', 73, 7.0, 3.2, 3.8, 0.0, 3.8, 0.1, 2.1, 100),
  ('Yaourt nature', 'laitiers', 56, 4.3, 1.8, 5.6, 0.0, 5.6, 0.1, 1.2, 125),
  ('Emmental', 'laitiers', 380, 28.0, 29.5, 0.5, 0.0, 0.5, 0.6, 18.5, 30),
  ('Comté', 'laitiers', 415, 27.0, 34.0, 0.5, 0.0, 0.5, 0.8, 21.5, 30),
  ('Mozzarella', 'laitiers', 250, 18.0, 19.5, 1.0, 0.0, 1.0, 0.5, 13.0, 60),
  -- Légumineuses et soja
  ('Lentilles cuites', 'legumineuses', 120, 9.0, 0.5, 16.5, 6.5, 0.5, 0.0, 0.1, 150),
  ('Pois chiches cuits', 'legumineuses', 140, 8.3, 2.6, 17.0, 7.6, 0.8, 0.0, 0.3, 150),
  ('Haricots rouges cuits', 'legumineuses', 115, 8.0, 0.5, 15.5, 7.5, 0.5, 0.0, 0.1, 150),
  ('Tofu nature', 'legumineuses', 120, 12.0, 7.0, 1.5, 1.0, 0.5, 0.0, 1.1, 100),
  -- Légumes
  ('Brocoli cuit', 'legumes', 30, 2.5, 0.4, 2.5, 2.9, 1.5, 0.0, 0.1, 150),
  ('Courgette cuite', 'legumes', 18, 1.0, 0.3, 2.0, 1.4, 1.8, 0.0, 0.1, 150),
  ('Carotte crue', 'legumes', 36, 0.8, 0.3, 6.6, 2.6, 5.6, 0.1, 0.1, 80),
  ('Tomate', 'legumes', 19, 0.9, 0.3, 2.5, 1.2, 2.5, 0.0, 0.1, 120),
  ('Salade verte', 'legumes', 15, 1.3, 0.2, 1.4, 1.3, 1.0, 0.0, 0.0, 50),
  ('Haricots verts cuits', 'legumes', 29, 1.8, 0.2, 3.6, 3.5, 1.5, 0.0, 0.0, 150),
  ('Épinards cuits', 'legumes', 26, 3.0, 0.5, 1.1, 2.4, 0.4, 0.2, 0.1, 150),
  ('Poivron rouge', 'legumes', 31, 0.9, 0.3, 5.3, 1.9, 4.2, 0.0, 0.0, 100),
  ('Concombre', 'legumes', 13, 0.6, 0.1, 2.0, 0.5, 1.7, 0.0, 0.0, 100),
  ('Champignons de Paris', 'legumes', 22, 3.0, 0.3, 0.7, 2.0, 0.3, 0.0, 0.1, 100),
  -- Fruits
  ('Banane', 'fruits', 92, 1.1, 0.3, 20.5, 2.0, 15.5, 0.0, 0.1, 120),
  ('Pomme', 'fruits', 53, 0.3, 0.2, 11.6, 1.4, 9.4, 0.0, 0.0, 150),
  ('Orange', 'fruits', 45, 0.9, 0.2, 8.5, 2.2, 8.0, 0.0, 0.0, 150),
  ('Kiwi', 'fruits', 58, 1.1, 0.5, 11.0, 2.5, 9.5, 0.0, 0.1, 80),
  ('Fruits rouges', 'fruits', 44, 1.0, 0.4, 7.0, 4.0, 6.0, 0.0, 0.0, 100),
  ('Avocat', 'fruits', 205, 1.6, 20.6, 0.8, 6.7, 0.4, 0.0, 4.1, 80),
  -- Matières grasses et oléagineux
  ('Huile d''olive', 'matieres_grasses', 900, 0.0, 100.0, 0.0, 0.0, 0.0, 0.0, 14.5, 10),
  ('Beurre doux', 'matieres_grasses', 745, 0.7, 82.0, 0.7, 0.0, 0.7, 0.0, 54.0, 10),
  ('Crème fraîche épaisse 30 %', 'matieres_grasses', 290, 2.4, 30.0, 2.8, 0.0, 2.8, 0.1, 20.0, 30),
  ('Amandes', 'matieres_grasses', 615, 21.0, 53.0, 8.0, 12.5, 4.5, 0.0, 4.0, 30),
  ('Noix', 'matieres_grasses', 690, 15.0, 65.0, 7.0, 6.5, 2.6, 0.0, 6.0, 30),
  ('Beurre de cacahuète', 'matieres_grasses', 620, 25.0, 50.0, 13.0, 7.0, 6.0, 0.9, 9.5, 15),
  -- Divers
  ('Chocolat noir 70 %', 'divers', 575, 9.1, 43.0, 30.6, 11.4, 26.0, 0.0, 26.0, 20),
  ('Miel', 'divers', 328, 0.4, 0.0, 81.0, 0.2, 81.0, 0.0, 0.0, 15),
  ('Confiture', 'divers', 245, 0.4, 0.1, 60.0, 1.0, 58.0, 0.0, 0.0, 20),
  ('Compote sans sucres ajoutés', 'divers', 57, 0.3, 0.2, 12.5, 1.6, 11.0, 0.0, 0.0, 100),
  ('Sucre blanc', 'divers', 400, 0.0, 0.0, 100.0, 0.0, 100.0, 0.0, 0.0, 5)
on conflict (name) do nothing;
