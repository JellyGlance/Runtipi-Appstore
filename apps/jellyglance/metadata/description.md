# JellyGlance

A self-hosted dashboard for **Jellyfin** and **Emby**: live sessions, watch history, statistics, requests, downloads and the apps around your media server, in one place.

JellyGlance connects to your Jellyfin or Emby server and keeps its own PostgreSQL history of what's played, by whom and on what. It's free, with no ads, subscriptions or paid tiers. Try the read-only [live demo](https://demo.jellyglance.com/) first if you like.

## Features

- **Jellyfin and Emby.** Pick the server type during setup or let JellyGlance detect it. Jellystat, Tautulli and Emby Playback Reporting history can be imported.
- **Live sessions.** User, device, client, codec, bitrate and progress for everything playing now.
- **A home dashboard you arrange.** Drag-and-drop sections, presets, themes, kiosk mode and alert rules.
- **Statistics and recaps.** Top titles, libraries, clients and users, watch-time trends, heatmaps, and weekly, monthly and yearly recaps.
- **Requests, calendar and downloads.** Jellyseerr and Overseerr requests, upcoming releases from the \*arr apps and your download client queues.
- **Notifications.** Webhooks, Discord and Gotify, plus email newsletters.
- **Sign-in options.** Local accounts, Jellyfin Quick Connect and OIDC single sign-on, with roles and an admin audit trail.
- **Backups.** Export and restore from the Backup page.

## First run

Open JellyGlance and follow the setup wizard: create an admin account, then enter your Jellyfin or Emby URL and an API key (Jellyfin: **Dashboard → API Keys**).

The database password and JWT secret are generated for you when you install. Your settings, backups and database live in this app's data folder.

## Links

- [Documentation](https://docs.jellyglance.com/)
- [Source code](https://github.com/JellyGlance/Server)
- [Discord](https://discord.gg/dMGhv8j2kx)
