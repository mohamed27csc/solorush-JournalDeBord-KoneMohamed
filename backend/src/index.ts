import express from "express";
import type { Request, Response, NextFunction } from "express";
import cors from "cors";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import database from "./database.js";

const app = express();
const port = Number(process.env.API_PORT || 3000);
app.use(cors({ origin: ["http://127.0.0.1:5173", "http://localhost:5173"] }));
app.use(express.json());

function lireDate(valeur: unknown) {
  if (typeof valeur !== "string" || (valeur.length !== 16 && valeur.length !== 19)) return null;
  if (valeur[4] !== "-" || valeur[7] !== "-" || (valeur[10] !== "T" && valeur[10] !== " ")
    || valeur[13] !== ":" || (valeur.length === 19 && valeur[16] !== ":")) return null;
  const morceaux = [
    valeur.slice(0, 4), valeur.slice(5, 7), valeur.slice(8, 10),
    valeur.slice(11, 13), valeur.slice(14, 16), valeur.slice(17, 19) || "00"
  ];
  for (let i = 0; i < morceaux.length; i++) {
    const morceau = morceaux[i];
    if (!morceau || morceau.length !== (i === 0 ? 4 : 2) || Number.isNaN(Number(morceau))) return null;
  }
  const date = new Date(valeur.replace(" ", "T"));
  if (date.getDate() !== Number(morceaux[2]) || date.getHours() !== Number(morceaux[3])) return null;
  return date;
}

function verifierNuit(req: Request, res: Response, next: NextFunction) {
  const { bedtime, wakeup_time, quality, notes } = req.body || {};
  const coucher = lireDate(bedtime);
  const reveil = lireDate(wakeup_time);
  if (!coucher || !reveil) {
    return res.status(400).json({ message: "Indique deux dates et heures valides en heure de Paris." });
  }
  if (reveil <= coucher) {
    return res.status(400).json({ message: "Le réveil doit être après le coucher." });
  }
  if (!Number.isInteger(quality) || quality < 1 || quality > 10) {
    return res.status(400).json({ message: "La qualité doit être un nombre entier entre 1 et 10." });
  }
  if (notes != null && (typeof notes !== "string" || Buffer.byteLength(notes) > 65535)) {
    return res.status(400).json({ message: "Le commentaire doit être un texte qui tient dans le champ MySQL." });
  }
  next();
}

function avecDuree(nuit: RowDataPacket) {
  const coucher = new Date(nuit.bedtime.replace(" ", "T"));
  const reveil = new Date(nuit.wakeup_time.replace(" ", "T"));
  const duree_minutes = Math.round((reveil.getTime() - coucher.getTime()) / 60000);
  return { ...nuit, duree_minutes };
}

app.param("id", (req, res, next, id) => {
  const nombre = Number(id);
  if (!Number.isInteger(nombre) || nombre < 1 || nombre > 2147483647) {
    return res.status(400).json({ message: "Identifiant de nuit invalide." });
  }
  next();
});

app.get("/", (req, res) => {
  res.json({ message: "Bienvenue sur l'API SoloRush !" });
});

app.get("/sleep-logs", async (req, res) => {
  const [nuits] = await database.query<RowDataPacket[]>(
    "SELECT * FROM sleep_logs ORDER BY bedtime DESC, id DESC"
  );
  res.json(nuits.map(avecDuree));
});

app.get("/sleep-logs/:id", async (req, res) => {
  const [nuits] = await database.execute<RowDataPacket[]>(
    "SELECT * FROM sleep_logs WHERE id = ?", [req.params.id]
  );
  if (!nuits[0]) {
    return res.status(404).json({ message: "Nuit introuvable." });
  }
  res.json(avecDuree(nuits[0]));
});

app.post("/sleep-logs", verifierNuit, async (req, res) => {
  const { bedtime, wakeup_time, quality, notes } = req.body;
  const [resultat] = await database.execute<ResultSetHeader>(
    "INSERT INTO sleep_logs (bedtime, wakeup_time, quality, notes) VALUES (?, ?, ?, ?)",
    [bedtime, wakeup_time, quality, notes ?? null]
  );
  res.status(201).json({ id: resultat.insertId });
});

app.put("/sleep-logs/:id", verifierNuit, async (req, res) => {
  const { bedtime, wakeup_time, quality, notes } = req.body;
  const [resultat] = await database.execute<ResultSetHeader>(
    "UPDATE sleep_logs SET bedtime = ?, wakeup_time = ?, quality = ?, notes = ? WHERE id = ?",
    [bedtime, wakeup_time, quality, notes ?? null, req.params.id]
  );
  if (resultat.affectedRows === 0) {
    return res.status(404).json({ message: "Nuit introuvable." });
  }
  res.json({ message: "Nuit modifiée." });
});

app.delete("/sleep-logs/:id", async (req, res) => {
  const [resultat] = await database.execute<ResultSetHeader>(
    "DELETE FROM sleep_logs WHERE id = ?", [req.params.id]
  );
  if (resultat.affectedRows === 0) {
    return res.status(404).json({ message: "Nuit introuvable." });
  }
  res.status(204).end();
});

app.use((error: Error & { status?: number }, req: Request, res: Response, _next: NextFunction) => {
  if (error.status === 400 || error.status === 413) {
    return res.status(error.status).json({ message: "Le contenu de la requête est invalide ou trop long." });
  }
  console.error(error.message);
  res.status(500).json({ message: "Impossible de consulter ou d’enregistrer les nuits." });
});

app.listen(port, "127.0.0.1", (error) => {
  if (error) {
    console.error(`Impossible de démarrer l’API sur le port ${port}.`, error.message);
    process.exit(1);
  }
  console.log(`API SoloRush sur http://127.0.0.1:${port}`);
});
