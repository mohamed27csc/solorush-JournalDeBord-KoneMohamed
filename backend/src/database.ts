import mysql from "mysql2/promise";
import { config } from "dotenv";

config();

const database = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "solorush",
});

export default database;