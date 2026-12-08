-- Java 12: mbrojtje e fundit në databazë. Ekzekuto vetëm në databazën tënde të laboratorit.
-- Rregulli i saktë mbetet në pranoKerkesen() (kushti u.vende > 0 në të njëjtën deklaratë me uljen).
-- Ky CHECK vetëm siguron që asnjë gabim tjetër në kod të mos ruajë vende negative.
ALTER TABLE udhetimet DROP CONSTRAINT IF EXISTS udhetimet_vende_jo_negative;
ALTER TABLE udhetimet ADD CONSTRAINT udhetimet_vende_jo_negative CHECK (vende >= 0);

-- Udhëtim fiktiv për Rastin 3: 1 vend, pronar shoferi i laboratorit.
INSERT INTO udhetimet (id, nisja, destinacioni, ora, vendtakimi, vende, shofer_id)
VALUES ('6', 'Ferizaj', 'AAB', '08:15', 'Te sheshi i qytetit', 1, '118921097')
ON CONFLICT (id) DO NOTHING;

-- Rivendos para një prove të re (vetëm të dhëna fiktive):
-- DELETE FROM kerkesat WHERE udhetimi_id IN ('4', '6');   -- njoftimet fshihen me CASCADE
-- UPDATE udhetimet SET vende = 2 WHERE id = '4';
-- UPDATE udhetimet SET vende = 1 WHERE id = '6';

-- Kontrolli pas provës: për udhëtimin 6 duhet 1 'pranuar', 1 'ne_pritje' dhe vende = 0.
SELECT u.id, u.vende, k.id AS kerkesa, k.udhetar_id, k.statusi, k.ndryshuar
FROM udhetimet u LEFT JOIN kerkesat k ON k.udhetimi_id = u.id
WHERE u.id IN ('4', '6') ORDER BY u.id, k.id;
