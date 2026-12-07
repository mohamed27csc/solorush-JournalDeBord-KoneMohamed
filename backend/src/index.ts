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
  const format = /^[1-9]\d{3}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?$/;
  if (typeof valeur !== "string" || !format.test(valeur)) return null;
  const date = new Date(valeur.replace(" ", "T"));
  // JavaScript décale un 31 avril ou une heure sautée en mars.
  if (date.getDate() !== Number(valeur.slice(8, 10)) || date.getHours() !== Number(valeur.slice(11, 13))) {
    return null;
  }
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
  if (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647) {
    return res.status(400).json({ message: "Identifiant de nuit invalide." });
  }
  next();
});

app.get("/", (req, res) => {
  res.json({ message: "Bienvenue sur l'API SoloRush !" });
});

app.get("/sleep-logs", async (req, res, next) => {
  try {
    const [nuits] = await database.query<RowDataPacket[]>(
      "SELECT * FROM sleep_logs ORDER BY bedtime DESC, id DESC"
    );
    res.json(nuits.map(avecDuree));
  } catch (error) {
    next(error);
  }
});

app.get("/sleep-logs/:id", async (req, res, next) => {
  try {
    const [nuits] = await database.execute<RowDataPacket[]>(
      "SELECT * FROM sleep_logs WHERE id = ?", [req.params.id]
    );
    if (!nuits[0]) {
      return res.status(404).json({ message: "Nuit introuvable." });
    }
    res.json(avecDuree(nuits[0]));
  } catch (error) {
    next(error);
  }
});

app.post("/sleep-logs", verifierNuit, async (req, res, next) => {
  const { bedtime, wakeup_time, quality, notes } = req.body;
  try {
    const [resultat] = await database.execute<ResultSetHeader>(
      "INSERT INTO sleep_logs (bedtime, wakeup_time, quality, notes) VALUES (?, ?, ?, ?)",
      [bedtime, wakeup_time, quality, notes ?? null]
    );
    res.status(201).json({ id: resultat.insertId });
  } catch (error) {
    next(error);
  }
});

app.put("/sleep-logs/:id", verifierNuit, async (req, res, next) => {
  const { bedtime, wakeup_time, quality, notes } = req.body;
  try {
    const [resultat] = await database.execute<ResultSetHeader>(
      "UPDATE sleep_logs SET bedtime = ?, wakeup_time = ?, quality = ?, notes = ? WHERE id = ?",
      [bedtime, wakeup_time, quality, notes ?? null, req.params.id]
    );
    if (resultat.affectedRows === 0) {
      return res.status(404).json({ message: "Nuit introuvable." });
    }
    res.json({ message: "Nuit modifiée." });
  } catch (error) {
    next(error);
  }
});

app.delete("/sleep-logs/:id", async (req, res, next) => {
  try {
    const [resultat] = await database.execute<ResultSetHeader>(
      "DELETE FROM sleep_logs WHERE id = ?", [req.params.id]
    );
    if (resultat.affectedRows === 0) {
      return res.status(404).json({ message: "Nuit introuvable." });
    }
    res.status(204).end();
  } catch (error) {
    next(error);
  }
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
