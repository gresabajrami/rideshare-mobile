-- Java 10: kërkesat për vend. Ekzekuto vetëm në databazën tënde të laboratorit.
-- Një rresht = një kërkesë e një udhëtari për një udhëtim.
-- Çelësi unik (udhetimi_id, udhetar_id): i njëjti udhëtar s'mund të dërgojë dy kërkesa.
CREATE TABLE IF NOT EXISTS kerkesat (
  id BIGSERIAL PRIMARY KEY,
  udhetimi_id TEXT NOT NULL REFERENCES udhetimet(id) ON DELETE CASCADE,
  udhetar_id TEXT NOT NULL REFERENCES profilet(github_id) ON DELETE CASCADE,
  statusi TEXT NOT NULL DEFAULT 'ne_pritje' CHECK (statusi IN ('ne_pritje', 'pranuar')),
  krijuar TIMESTAMPTZ NOT NULL DEFAULT now(),
  ndryshuar TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (udhetimi_id, udhetar_id)
);

-- Dy udhëtime fiktive me 2 vende, pronar shoferi i laboratorit.
-- 4 për Rastin 1–2, 5 për Rastin 3 (rilidhja).
INSERT INTO udhetimet (id, nisja, destinacioni, ora, vendtakimi, vende, shofer_id)
VALUES
  ('4', 'Ferizaj', 'AAB', '08:15', 'Te sheshi i qytetit', 2, '118921097'),
  ('5', 'Ferizaj', 'AAB', '09:00', 'Te sheshi i qytetit', 2, '118921097')
ON CONFLICT (id) DO NOTHING;

-- Rivendos një udhëtim prove para një prove të re (vetëm të dhëna fiktive):
-- DELETE FROM kerkesat WHERE udhetimi_id = '4';
-- UPDATE udhetimet SET vende = 2 WHERE id = '4';

-- Kontrolli: çdo kërkesë e pranuar duhet të ketë ulur vendet vetëm një herë.
SELECT u.id, u.vende, k.id AS kerkesa, k.udhetar_id, k.statusi
FROM udhetimet u LEFT JOIN kerkesat k ON k.udhetimi_id = u.id
WHERE u.id IN ('4', '5') ORDER BY u.id, k.id;
