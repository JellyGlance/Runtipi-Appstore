# Contributing

Thanks for helping out! This repository only holds the Runtipi packaging for JellyGlance. Features and bugs in the app itself belong in [JellyGlance/Server](https://github.com/JellyGlance/Server).

## Layout

```text
apps/<id>/
  config.json            Runtipi app info (name, port, version, tipi_version, form fields)
  docker-compose.json    Runtipi dynamic compose (schemaVersion 2)
  metadata/
    description.md       Shown on the app page
    logo.jpg             200x200 JPEG
scripts/
  validate.mjs           Everything CI checks, runnable locally
  sync.mjs               Sets version from the image tag and bumps tipi_version
  render-compose.mjs     Renders a plain Compose file for the CI install test
```

## Making a change

1. `npm ci`
2. Edit the app's files.
3. `npm run sync`: sets `version` to the main image tag, bumps `tipi_version` and `updated_at` when the app changed since `origin/main`, and normalises the JSON layout.
4. `npm run validate`: Runtipi schemas, ports, `${VARIABLES}`, logo size, and the `tipi_version` bump.
5. Optional: run the install test the way CI does:

   ```bash
   node scripts/render-compose.mjs jellyglance /tmp/jg-test 18790
   docker compose -f /tmp/jg-test/docker-compose.json --env-file /tmp/jg-test/.env up -d --wait
   ```

Every change to an app needs a higher `tipi_version`, or installed users are never offered it.

## Pull requests

- Titles follow Conventional Commits (`feat:`, `fix:`, `chore:` …).
- One focused change per PR, with the *why* in the description.
- No secrets, tokens or personal data in files, logs or screenshots.
