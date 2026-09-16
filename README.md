# AI Ecommerce Web Application

Express and PostgreSQL backend for an ecommerce application.

## Run locally

1. Install dependencies:

   ```powershell
   cd server
   npm install
   ```

2. Copy `server/config/config.env.example` to `server/config/config.env` and fill in your local credentials.

3. Start the API:

   ```powershell
   npm start
   ```

The API listens on the configured `PORT` (default `4000`).

## Publishing

GitHub stores the source code and version history. It does not run this Express API or provide the PostgreSQL database. Deploy the server and database to a Node.js-compatible hosting provider, then set the provider's environment variables from `server/config/config.env.example`.

Never commit `server/config/config.env`, API keys, passwords, or other secrets.
