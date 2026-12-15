CREATE DATABASE IF NOT EXISTS smart_traffic_db;
USE smart_traffic_db;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('user','admin') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS traffic_signals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  signal_name VARCHAR(120) NOT NULL,
  location VARCHAR(180) NOT NULL,
  status ENUM('RED','YELLOW','GREEN') NOT NULL DEFAULT 'RED',
  seconds_remaining INT NOT NULL DEFAULT 30,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS traffic_reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_name VARCHAR(100) NOT NULL,
  location VARCHAR(180) NOT NULL,
  issue_type ENUM('Traffic congestion','Road accident','Damaged road','Broken traffic signal','Illegal parking') NOT NULL,
  description TEXT NOT NULL,
  image_name VARCHAR(255),
  status ENUM('Open','In Progress','Resolved') NOT NULL DEFAULT 'Open',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  subject VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO traffic_signals (signal_name, location, status, seconds_remaining)
SELECT * FROM (
  SELECT 'Signal 01 - Main Junction' AS signal_name, 'Main Road Junction' AS location, 'GREEN' AS status, 24 AS seconds_remaining
  UNION ALL SELECT 'Signal 02 - City Centre', 'City Centre', 'RED', 18
  UNION ALL SELECT 'Signal 03 - Bus Station', 'Central Bus Station', 'YELLOW', 5
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM traffic_signals);
