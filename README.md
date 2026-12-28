# TMLogistx

Staff movement and fleet management platform, made up of a web portal, a bilingual mobile app and a real-time API.

## Features

- **Movement requests** — staff request trips and follow them through approval and dispatch
- **Dispatch and scheduling** — assign drivers and vehicles to trips
- **Live fleet tracking** — vehicle positions on a map through Socket.IO
- **Fleet records** — vehicles, drivers, fuel, expenses and accidents
- **Master data** — projects, sites, countries and policies
- **Reports and audit logs**
- **Bilingual mobile app** — English and Amharic, with staff and driver screens
- **Role-based access** — roles include system admin, logistics coordinator, movement officer, master person, staff and driver

## Tech Stack

| Layer | Technology |
|---|---|
| Web portal | React 18, Vite, Redux Toolkit, Leaflet |
| Mobile app | Expo 57, React Native 0.86 |
| API | Node.js, Express, Socket.IO, JWT |
| Database | PostgreSQL (Neon) |
| Services | Cloudinary, Brevo, Mapbox / Google Maps |

## Project Structure

```
├── server/       # Node.js API
├── web-app/      # Logistics and admin portal
├── mobile-app/   # Staff and driver app
├── scripts/      # User-guide tooling
└── docs/         # User guides
```

## Getting Started

### Prerequisites

Node.js 20+ and a PostgreSQL database.

### 1. API

```bash
cd server
cp .env.example .env    # set DATABASE_URL, JWT_SECRET, etc.
npm install
npm run db:init         # create the schema
npm run db:seed         # optional sample data
npm run dev             # http://localhost:5000
```

### 2. Web portal

```bash
cd web-app
cp .env.example .env
npm install
npm run dev             # http://localhost:5173
```

### 3. Mobile app

```bash
cd mobile-app
cp .env.example .env
npm install
npx expo start
```

Every variable is listed in the `.env.example` file of each part.

> `npm run db:reset` in `server/` resets the database. Do not run it against production.

## API Overview

| Domain | Base paths under `/api` |
|---|---|
| Access | `auth`, `users`, `audit-logs` |
| Operations | `requests`, `dispatch`, `schedules`, `tracking`, `geo` |
| Fleet | `vehicles`, `drivers`, `fuel`, `personal-fuel`, `accidents` |
| Finance and reporting | `expenses`, `reports` |
| Master data | `projects`, `sites`, `countries`, `policies` |

## Android Release

| File | Version | Android `versionCode` |
|---|---|---|
| `TMLogistx-1.0.5-v6.apk` | 1.0.5 | 6 |

Build and refresh the preview APK (EAS preview profile, production API on Render):

```bash
cd mobile-app && npm run build:android:root
```

Or bump `version` and `android.versionCode` in `mobile-app/app.json`, then run `npm run prebuild:android:preview`.

## User Guide

`TMLogistx-User-Guide-All-Roles.docx` in the repository root is a plain-language guide for every role. Edit its text in `scripts/user-guide-content.js`, then rebuild:

```bash
cd scripts && npm install && cd .. && node scripts/build-user-guide-docx.mjs
```
