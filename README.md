# Env Version Matcher

Save versions of a project's `.env` file and compare any two of them: which keys were added, which were removed, and which values changed.

- Many projects, each with its own versions
- Give a project several tags, and filter the list by one or more of them
- Put projects into groups. A project is in one group at most; adding it to another moves it.
- Name a version yourself, or leave it blank to get `v1`, `v2`, `v3`…
- Mark any version as the default. Compare starts from it.
- Email and password login. Users see only their own projects.
- Env content is encrypted in the database, and values stay hidden on screen until you show them.

## Run it with Docker

You only need Docker.

```bash
cp .env.example .env         # then fill in the two secrets, as the file explains
docker compose up -d --build --wait
```

Open http://localhost:3000 and create an account. Run the same `docker compose` command again after changing the code or `.env`. `docker compose down` stops everything and keeps your data; adding `-v` deletes the data.

Back up `ENV_ENCRYPTION_KEY`. If it is lost or changed, saved versions cannot be read again.

## Develop

You also need Node 26 (LTS). Docker runs only the database here:

```bash
nvm use
npm install
docker compose stop app      # frees port 3000 if the app runs in Docker
docker compose up -d --wait mongo
npm run dev
```

Both ways use the same `.env` and the same database.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build`, `npm start` | Production build and server |
| `npm test` | Tests. The database must be running; they use a temporary database |
| `npm run lint`, `npm run typecheck` | Code checks |

## Good to know

- **Saved content cannot be edited.** Use "New version from this" to make a changed copy.
- **The sidebar folds to icons** with its button or Ctrl/Cmd+B.
- **Env files are read with `dotenv`.** Quotes, comments and key order do not count as changes. If a key is repeated, the last value is used.
- **Passwords cannot be reset**, because no email service is connected.
- **Anyone who can open the app can create an account.** Keep that in mind before hosting it. Hosting also needs HTTPS, `BETTER_AUTH_URL` set to the public address, and a MongoDB that requires a login.
- **MongoDB does not start, and its log mentions the Linux kernel?** MongoDB 8 does not run on kernels 6.19 to 7.0.13. Update Docker Desktop to get kernel 7.0.14 or later.
- **"Invalid origin" when signing in?** The address in your browser does not match `BETTER_AUTH_URL` in `.env`. Fix it there and run the `docker compose up` command again. `localhost` and `127.0.0.1` both work.
- **Port 3000 or 27018 is taken?** Change `APP_PORT` or `MONGO_PORT` in `.env`, and the address next to it that uses that port.

## Where things are

- `src/lib/env-diff.ts`: parsing and comparing
- `src/lib/crypto.ts`: encryption
- `src/lib/data.ts`: all database reads and writes, always limited to the signed-in user
- `src/lib/actions.ts`: server actions, with login and input checks
- `src/app`, `src/components`: pages and UI
