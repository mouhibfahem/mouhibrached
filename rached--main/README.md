# made by rached ilahi :)

## Quick start (Windows) 🔧

1. Copy `.env.example` to `.env` and fill values if needed.
2. Install dependencies:
   - `npm install`
3. Start MongoDB locally (or ensure an accessible MongoDB URI):
   - If you have MongoDB installed: run `mongod` in a separate terminal, or start the MongoDB Windows service.
4. Start the app in development without running `mongod` from scripts (use this if you started MongoDB separately):
   - `npm run dev:local`

This project expects `MONGODB_URI` and `SECRET_TOKEN` environment variables to be set (see `.env.example`).
