import mysql from "mysql2/promise";
import "dotenv/config";

process.env.TZ = "Europe/Paris";
export default mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "solorush",
  dateStrings: ["DATETIME"],
});
