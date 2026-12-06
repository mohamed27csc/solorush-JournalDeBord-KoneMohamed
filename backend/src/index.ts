import express from "express";
import { config } from "dotenv";
import cors from "cors";
import database from "./database.js";

config();

const PORT = Number(process.env.API_PORT || 3000);

const app = express();

app.use(cors());

app.get("/", (req, res) => {
  res.json({
    message: "Bienvenue sur l'API SoloRush !",
  });
});

app.get("/sleep-logs", async (req, res) => {
  try {
    const [rows] = await database.query("SELECT * FROM sleep_logs");
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur serveur" });
  }
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(`API available on http://localhost:${PORT} !`);
});