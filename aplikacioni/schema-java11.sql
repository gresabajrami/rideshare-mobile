-- Java 11: njoftimet brenda aplikacionit. Ekzekuto vetëm në databazën tënde të laboratorit.
-- Një rresht = një përgjigje e shoferit për një kërkesë, për marrësin e saj (udhëtarin).
-- Çelësi unik (kerkesa_id, lloji): e njëjta përgjigje s'krijon njoftim të dytë.
-- Teksti nuk ruhet: ndërtohet gjatë leximit nga lloji dhe emri i shoferit.
CREATE TABLE IF NOT EXISTS njoftimet (
  id BIGSERIAL PRIMARY KEY,
  marresi_id TEXT NOT NULL REFERENCES profilet(github_id) ON DELETE CASCADE,
  kerkesa_id BIGINT NOT NULL REFERENCES kerkesat(id) ON DELETE CASCADE,
  lloji TEXT NOT NULL CHECK (lloji IN ('pranuar')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at TIMESTAMPTZ NULL,
  UNIQUE (kerkesa_id, lloji)
);

-- Leximi i listës dhe i numrit të palexuarave filtrohet sipas marrësit.
CREATE INDEX IF NOT EXISTS njoftimet_marresi ON njoftimet (marresi_id, id DESC);

-- Rivendos udhëtimet fiktive para një prove të re (vetëm të dhëna fiktive):
-- DELETE FROM kerkesat WHERE udhetimi_id IN ('4', '5');   -- njoftimet fshihen me CASCADE
-- UPDATE udhetimet SET vende = 2 WHERE id IN ('4', '5');

-- Kontrolli: çdo kërkesë e pranuar ka të shumtën një njoftim.
SELECT k.id AS kerkesa, k.udhetimi_id, k.statusi, n.id AS njoftimi, n.marresi_id, n.created_at, n.read_at
FROM kerkesat k LEFT JOIN njoftimet n ON n.kerkesa_id = k.id
WHERE k.udhetimi_id IN ('4', '5') ORDER BY k.id;
