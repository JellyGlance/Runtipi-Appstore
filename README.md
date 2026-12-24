<p align="center">
  <img src="https://raw.githubusercontent.com/JellyGlance/Server/main/.github/assets/full-logo-transparent.png" alt="JellyGlance" width="280">
</p>

<p align="center">
  <strong>The official <a href="https://runtipi.io">Runtipi</a> app store for JellyGlance.</strong>
</p>

<p align="center">
  <a href="https://github.com/JellyGlance/Runtipi-Appstore/actions/workflows/ci.yml">
    <img alt="CI" src="https://img.shields.io/github/actions/workflow/status/JellyGlance/Runtipi-Appstore/ci.yml?style=for-the-badge&logo=githubactions&logoColor=white&label=CI&color=3FB950&labelColor=16111f">
  </a>
  <a href="https://github.com/JellyGlance/Runtipi-Appstore/blob/main/LICENSE">
    <img alt="License" src="https://img.shields.io/github/license/JellyGlance/Runtipi-Appstore?style=for-the-badge&logo=opensourceinitiative&logoColor=white&label=License&color=aa5cc3&labelColor=16111f">
  </a>
</p>

<p align="center">
  <a href="https://jellyglance.com/"><strong>Website</strong></a>
  ·
  <a href="https://docs.jellyglance.com/"><strong>Documentation</strong></a>
  ·
  <a href="https://github.com/JellyGlance/Server"><strong>JellyGlance</strong></a>
  ·
  <a href="https://discord.gg/dMGhv8j2kx"><strong>Discord</strong></a>
</p>

## Add the store to Runtipi

1. In Runtipi, open **Settings → App stores** and choose **Add app store**.
2. Paste this URL and save:

   ```text
   https://github.com/JellyGlance/Runtipi-Appstore
   ```

3. Open the **App store**, find **JellyGlance** and select **Install**.

The database password and JWT secret are generated during install. When it's running, open JellyGlance and follow the setup wizard to connect your Jellyfin or Emby server.

## Apps

| App | Name | Description |
| :-: | ---- | ----------- |
| <img src="apps/jellyglance/metadata/logo.jpg" width="32"> | [JellyGlance](https://github.com/JellyGlance/Server) | Dashboard and statistics for Jellyfin and Emby. |

## Updates

New JellyGlance releases are picked up automatically. Renovate opens a pull request with the new image tag, [`sync-app-version.yml`](.github/workflows/sync-app-version.yml) bumps the app's `version` and `tipi_version`, CI installs the new version, and the PR merges once every check passes. Auto-merge only happens when every commit is a verified Security Bot commit touching dependency files; major updates always wait for a person. Runtipi then offers the update on the app page.

Postgres stays on major version 18. Moving to a new major needs a dump and restore, so it will always be a separate, documented change.

## Data

Everything lives in the app's data folder under Runtipi (`app-data/jellyglance/data/`):

| Folder | Contents |
| ------ | -------- |
| `config/` | JellyGlance settings |
| `backups/` | Backups made from the Backup page |
| `postgres/` | The PostgreSQL database |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Problems with JellyGlance itself belong in [JellyGlance/Server](https://github.com/JellyGlance/Server/issues).
