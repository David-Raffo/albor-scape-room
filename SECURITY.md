# Security Policy

## Supported versions

Only the latest version on the `main` branch receives security fixes.

## Reporting a vulnerability

Please do not open a public issue for security problems. Report them privately through
[GitHub Security Advisories](https://github.com/David-Raffo/albor-scape-room/security/advisories/new).

You can expect an initial response within a few days.

## Notes

- The game has no server side: progress is stored in the browser and nothing is sent anywhere.
- The container runs without root, with no capabilities and a read-only filesystem. By default it binds to `127.0.0.1`, so expose it through a TLS reverse proxy.
