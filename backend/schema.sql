-- Première installation de SoloRush. Une table existante garde ses nuits.
CREATE DATABASE IF NOT EXISTS solorush CHARACTER SET utf8mb4;
USE solorush;

CREATE TABLE IF NOT EXISTS sleep_logs (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  bedtime DATETIME NOT NULL,
  wakeup_time DATETIME NOT NULL,
  quality INT DEFAULT NULL,
  notes TEXT,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
