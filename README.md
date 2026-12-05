# worst-UI

🎥 **[Watch Demo Video](https://drive.google.com/file/d/1GeOugkTjwQaIN9jZISTEyvffjF97mrO6/view?usp=sharing)**

Spotifail™ — a satirical "worst UI" authentication and music player web app with a React + Vite frontend and an Express + SQLite backend.

## Project Structure

- `frontend/` — React + Vite UI (`Home`, hostile `Login` / `Signup` flows, and `MusicPlayer`)
- `backend/` — Express authentication API (`/api/auth/*`, `/api/health`) backed by SQLite and JWT

## Setup

1. **Backend**
   ```bash
   cd backend
   cp .env.example .env
   npm install
   npm run dev
   ```

2. **Frontend**
   ```bash
   cd frontend
   cp .env.example .env
   npm install
   npm run dev
   ```

## Scripts

- Backend: `npm start`, `npm run dev`, `npm test`
- Frontend: `npm run dev`, `npm run build`, `npm run lint`, `npm run preview`
# worst-UI
