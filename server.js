require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "smart_traffic_db",
  waitForConnections: true,
  connectionLimit: 10
});

const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function auth(requiredRole) {
  return (req, res, next) => {
    const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!token) return res.status(401).json({ message: "Please log in first." });
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET || "development_secret_change_me");
      if (requiredRole && req.user.role !== requiredRole) return res.status(403).json({ message: "Admin access required." });
      next();
    } catch {
      return res.status(401).json({ message: "Invalid or expired login. Please log in again." });
    }
  };
}

app.get("/api/health", (req, res) => res.json({ status: "ok", mode: "MySQL-backed demo" }));

app.post("/api/auth/register", asyncRoute(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password || password.length < 6) return res.status(400).json({ message: "Enter name, valid email and password (minimum 6 characters)." });
  const hash = await bcrypt.hash(password, 10);
  try {
    const [result] = await pool.execute("INSERT INTO users (name,email,password_hash) VALUES (?,?,?)", [name.trim(), email.toLowerCase().trim(), hash]);
    res.status(201).json({ message: "Registration successful. You can now log in.", userId: result.insertId });
  } catch (e) {
    if (e.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "This email is already registered." });
    throw e;
  }
}));

app.post("/api/auth/login", asyncRoute(async (req, res) => {
  const { email, password } = req.body;
  const [rows] = await pool.execute("SELECT id,name,email,password_hash,role FROM users WHERE email=?", [(email || "").toLowerCase().trim()]);
  if (!rows.length || !(await bcrypt.compare(password || "", rows[0].password_hash))) return res.status(401).json({ message: "Incorrect email or password." });
  const user = rows[0];
  const token = jwt.sign({ id: user.id, name: user.name, email: user.email, role: user.role }, process.env.JWT_SECRET || "development_secret_change_me", { expiresIn: "8h" });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
}));

app.get("/api/dashboard", asyncRoute(async (req, res) => {
  const [[reports]] = await pool.query("SELECT COUNT(*) total, SUM(issue_type='Road accident') accidents, SUM(status='Open') open_reports FROM traffic_reports");
  const [[signals]] = await pool.query("SELECT COUNT(*) total FROM traffic_signals");
  res.json({
    totalVehicles: 12480, activeSignals: signals.total,
    congestionAreas: 4, reportedAccidents: Number(reports.accidents || 0),
    totalReports: Number(reports.total || 0), openReports: Number(reports.open_reports || 0),
    trafficMode: "DEMO DATA"
  });
}));

app.get("/api/signals", asyncRoute(async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM traffic_signals ORDER BY id");
  res.json(rows);
}));

app.patch("/api/signals/:id", auth("admin"), asyncRoute(async (req, res) => {
  const { status, seconds_remaining } = req.body;
  if (!["RED", "YELLOW", "GREEN"].includes(status)) return res.status(400).json({ message: "Invalid signal status." });
  await pool.execute("UPDATE traffic_signals SET status=?, seconds_remaining=? WHERE id=?", [status, Math.max(0, Number(seconds_remaining) || 0), req.params.id]);
  res.json({ message: "Signal updated." });
}));

app.post("/api/reports", asyncRoute(async (req, res) => {
  const { user_name, location, issue_type, description } = req.body;
  const allowed = ["Traffic congestion","Road accident","Damaged road","Broken traffic signal","Illegal parking"];
  if (!user_name || !location || !allowed.includes(issue_type) || !description) return res.status(400).json({ message: "Please complete all required report fields." });
  const [result] = await pool.execute("INSERT INTO traffic_reports (user_name,location,issue_type,description) VALUES (?,?,?,?)", [user_name.trim(), location.trim(), issue_type, description.trim()]);
  res.status(201).json({ message: "Issue report submitted successfully.", id: result.insertId });
}));

app.get("/api/reports", auth("admin"), asyncRoute(async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM traffic_reports ORDER BY created_at DESC LIMIT 100");
  res.json(rows);
}));

app.patch("/api/reports/:id", auth("admin"), asyncRoute(async (req, res) => {
  const allowed = ["Open","In Progress","Resolved"];
  if (!allowed.includes(req.body.status)) return res.status(400).json({ message: "Invalid report status." });
  await pool.execute("UPDATE traffic_reports SET status=? WHERE id=?", [req.body.status, req.params.id]);
  res.json({ message: "Report status updated." });
}));

app.post("/api/contact", asyncRoute(async (req, res) => {
  const { name, email, subject, message } = req.body;
  if (!name || !email || !subject || !message) return res.status(400).json({ message: "Please complete all contact fields." });
  await pool.execute("INSERT INTO contact_messages (name,email,subject,message) VALUES (?,?,?,?)", [name,email,subject,message]);
  res.status(201).json({ message: "Your message has been received." });
}));

app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Server error. Check MySQL configuration and server logs." });
});

const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`Smart Traffic Management running at http://localhost:${port}`));
