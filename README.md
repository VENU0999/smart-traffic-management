# Smart Traffic Management System

A responsive college-project prototype with a web frontend, Express/Node.js backend and MySQL database.

## Features

- Home page, dashboard, traffic rules, about and contact sections
- Interactive OpenStreetMap map using Leaflet
- Clearly labelled simulated traffic points and sample vehicle/chart data
- Traffic signal status display
- Public traffic issue reporting stored in MySQL
- Contact form stored in MySQL
- User registration and login API
- Admin-only signal updates and issue-report review/status updates
- Responsive layout for desktop and mobile

## Requirements

- Node.js 18+
- MySQL 8+
- Internet connection for CDN assets, Google Fonts and OpenStreetMap map tiles

## Setup

1. Extract the ZIP and open this folder in VS Code.
2. Create the database and tables by running `database/schema.sql` in MySQL Workbench.
3. Open a terminal in this project folder and run:

   ```bash
   npm install
   ```

4. Copy `.env.example` to `.env` and update your MySQL password and JWT secret.
5. Start the server:

   ```bash
   npm start
   ```

6. Open `http://localhost:5000`.

## Create an admin account

Registration creates a normal user account. To promote an account to admin:

1. Register through the API or use the registration endpoint:

   `POST http://localhost:5000/api/auth/register`

   JSON body:

   ```json
   {"name":"Project Admin","email":"admin@example.com","password":"admin123"}
   ```

2. Run this SQL in MySQL Workbench:

   ```sql
   USE smart_traffic_db;
   UPDATE users SET role='admin' WHERE email='admin@example.com';
   ```

3. Log in using the Admin Login button on the website.

For security, use a strong password and change the JWT secret before deployment. Do not expose `.env` or database credentials.

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Login and receive JWT |
| GET | `/api/dashboard` | Dashboard summary |
| GET | `/api/signals` | List traffic signals |
| PATCH | `/api/signals/:id` | Admin: update signal |
| POST | `/api/reports` | Submit traffic issue |
| GET | `/api/reports` | Admin: list issue reports |
| PATCH | `/api/reports/:id` | Admin: update report status |
| POST | `/api/contact` | Save contact message |
| GET | `/api/health` | Server health check |

## Important project limitations

- The map uses real OpenStreetMap base tiles, but the traffic markers, congestion labels, vehicle totals and chart are **simulated demonstration data**. This project does not receive live traffic feeds.
- Signal changes are database-backed admin controls for a demonstration dashboard. They do not control physical traffic lights.
- The report form includes an image-upload field for UI demonstration, but image storage is not enabled in this starter version.
- The registration/login API is implemented. A public registration screen is not included; users can register using the API endpoint.
- This is an educational starter project. Add HTTPS, rate limiting, stronger validation, secure deployment configuration and operational monitoring before any public deployment.

## Project structure

```text
smart-traffic-management/
├── database/
│   └── schema.sql
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── .env.example
├── package.json
├── server.js
└── README.md
```
