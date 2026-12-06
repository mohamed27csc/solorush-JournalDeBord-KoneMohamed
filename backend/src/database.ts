import mysql from "mysql2/promise";
import { config } from "dotenv";

config();

// Les heures déjà enregistrées dans la table sont des heures de Paris.
process.env.TZ = "Europe/Paris";

const database = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "solorush",
  dateStrings: ["DATETIME"],
});

export default database;
