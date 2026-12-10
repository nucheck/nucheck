# Deploying the containers

[Deutsch](../deployment.md) · English

This guide takes you step by step from an empty machine to a running container. It uses the published images and the configuration templates. All variables are listed in [betrieb.md](betrieb.md), the variant for service providers with several customers is described in [systemhaus.md](systemhaus.md).

## 1. Prerequisites

- A machine with **Docker and Docker Compose v2** that can reach `ghcr.io` (behind a proxy set `HTTPS_PROXY`).
- For the health check: access to the Prism Central of the environment (port 9440) and a user with read permissions, see [prism-central-rolle.md](prism-central-rolle.md).
- The files `docker-compose.yml`, `.env.example` (health check) and `docker-compose.collector.yml`, `.env.collector.example` (collector) from GitHub (project `nucheck`).

| Container | Image | Purpose | Port |
|---|---|---|---|
| **Health check** | `ghcr.io/nucheck/nc-core` | Evaluation, reports, interface | 8443 |
| **Collector** | `ghcr.io/nucheck/nc-collector` | Collects in a remote environment and produces an encrypted file | 8443 |

## 2. Fastest way (no license)

To get started, one container and the file `docker-compose.community.yml` are enough. It contains only what is needed: one container, one volume, no further settings. Without a license, one Prism Central and one Prism Element are included.

```sh
mkdir nucheck && cd nucheck
curl -fsSLO https://raw.githubusercontent.com/nucheck/nucheck/main/docker-compose.community.yml
printf 'HC_MASTER_KEY=%s\nHC_ADMIN_PASSWORD=%s\n' "$(openssl rand -base64 32)" "$(openssl rand -base64 18)" > .env
chmod 600 .env
docker compose -f docker-compose.community.yml up -d
```

Then open `https://localhost:8443` (the certificate is self-signed on first start) and log in as `admin`. The password is in the `.env` file (`grep HC_ADMIN_PASSWORD .env`). The master key `HC_MASTER_KEY` in the same file should also go into a password manager: without it all stored data is unreadable.

Certificate, reverse proxy, several instances and the service provider variant are covered in the rest of this guide.

## 3. Health check

### 3.1 Prepare

Copy the template and fill it in. Required are the master key `HC_MASTER_KEY` and the password `HC_ADMIN_PASSWORD` of the first administrator (together with `HC_ADMIN_USER`).

```sh
cp .env.example .env.prod
chmod 600 .env.prod
openssl rand -base64 32      # enter the output as HC_MASTER_KEY in .env.prod
```

Also keep the master key in a password manager. **Without it all stored data is unreadable**, backups included. The file `.env.prod` never belongs in a repository.

### 3.2 Start and log in

```sh
docker compose -p prod --env-file .env.prod pull
docker compose -p prod --env-file .env.prod up -d
docker compose -p prod logs -f
```

Then open `https://<host>:8443` (port adjustable with `HC_PORT`). On the first start the certificate is self-signed and the browser warns about it. Log in with the user and password from `.env.prod`, create the connection to the Prism Central in the interface and start the first health check. The help in the application explains how to use it.

Several instances on one host: each with its own project name (`-p`), its own `.env` file with a different `HC_PORT` and a different `HC_CONTAINER_NAME`.

### 3.3 Own certificate or reverse proxy

With an **own certificate**: put the files in a folder `certs`, mount it in `docker-compose.override.yml` (next to `docker-compose.yml`) and set the paths `HC_TLS_CERT` and `HC_TLS_KEY` in `.env.prod` (`/certs/fullchain.pem`, `/certs/privkey.pem`).

```yaml
services:
  healthcheck:
    volumes:
      - ./certs:/certs:ro
```

The container runs as an unprivileged user (UID 65532). The key file must be readable for it: `chown 65532:65532 certs/privkey.pem && chmod 400 certs/privkey.pem`.

Behind a **reverse proxy** (nginx, Traefik, Caddy) work with `HC_TLS=off`; the certificate then lives at the proxy. Examples are in [betrieb.md](betrieb.md), section 5.

### 3.4 Update and backup

For operation choose a fixed version instead of `latest`: `HC_IMAGE=ghcr.io/nucheck/nc-core:<version>` in `.env.prod`. An update is a new pull and a restart, the data stays in the volume:

```sh
docker compose -p prod --env-file .env.prod pull
docker compose -p prod --env-file .env.prod up -d
```

The data lives in the volume `<project name>_hc-data` (here `prod_hc-data`). Back up the volume **and, separately,** the master key. Details on backup, retention and encryption are in [betrieb.md](betrieb.md), section 6.

## 4. Collector

The collector runs at the customer, only reads, and delivers encrypted to a health check in service provider mode. It only opens connections to the outside; nothing at the customer has to be reachable from outside.

### 4.1 One-time

The service provider gives the customer an **import key** (`NTXHC-IMPORT1.…`). The customer starts the container, opens the link from the log, enters the Prism Central address and credentials, downloads the encrypted file and sends it to the service provider. Then the container is discarded; the credentials were only in memory.

```sh
docker run --rm -p 8443:8443 -e HC_IMPORT_KEY='NTXHC-IMPORT1.…' ghcr.io/nucheck/nc-collector
```

The link with the access token is in the container log. Alternatively with Compose: `docker compose -f docker-compose.collector.yml up`.

### 4.2 Permanent operation

The collector collects on a schedule (quarterly by default) and delivers by itself. It needs a **connection code** from the service provider and a **key** that comes from outside and does not live in the data volume.

```sh
cp .env.collector.example .env
chmod 600 .env
openssl rand -base64 32      # enter as HC_COLLECTOR_KEY in .env, also keep it in a password manager
# in .env: HC_COLLECTOR_MODE=service
docker compose -f docker-compose.collector.yml pull
docker compose -f docker-compose.collector.yml up -d
docker compose -f docker-compose.collector.yml logs      # setup link (…/?setup=…)
```

1. Open the **setup link** from the log and set a local password (at least 12 characters).
2. Paste the **connection code** of the service provider. It is valid once and expires after 7 days.
3. Enter the **connection to the Prism Central** (user with read permissions). The first delivery starts immediately.

Safer than the key in `.env` is a Docker secret with `HC_COLLECTOR_KEY_FILE`; an example and the rights of the key file are in [betrieb-collector.md](betrieb-collector.md), section 3. On the “Data processing” page of the collector the customer sees what is read and sent, and can pause sending or sign off.

## 5. Troubleshooting

| Symptom | Cause and remedy |
|---|---|
| `pull access denied` or a timeout when pulling | `ghcr.io` cannot be reached. Behind a proxy set `HTTPS_PROXY` for Docker (see section 1) and check the name and version of the image |
| `HC_MASTER_KEY must be base64 of exactly 32 bytes` | The key is too short or encoded differently. Generate it with `openssl rand -base64 32` |
| `HC_MASTER_KEY does not match the stored data` | Wrong key for the existing volume. The container changes nothing, enter the correct key |
| The browser warns about the certificate | Normal with `HC_TLS=auto` (self-signed). Use an own certificate (section 3.3) or a reverse proxy |
| Restart loop with “permission denied” on a key or certificate file | The container runs as UID 65532: `chown 65532:65532 <file> && chmod 400 <file>` |
| “TLS handshake timeout” when registering the collector | The MTU of the Docker host is smaller than 1500. Remedy in [betrieb-collector.md](betrieb-collector.md), section 3 |
