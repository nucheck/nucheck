# Operating the health check

[Deutsch](../betrieb.md) · English

This is the **reference** for operating and configuring the **health check** (image `nc-core`). The **collector** has a document of its own: [betrieb-collector.md](betrieb-collector.md). The way from an empty machine to a running container is described in [deployment.md](deployment.md), the variant for service providers with several customers in [systemhaus.md](systemhaus.md). The license management has its own guide.

| Container | Image | Purpose | Default port |
|---|---|---|---|
| **Health Check** | `nc-core` | Evaluation, reports. Service provider mode by license | 8443 |
| **Collector** | `nc-collector` | Collects in a remote environment and produces an encrypted file | 8443 |

## 1. Generate a key (`HC_MASTER_KEY`)

In the Health Check the master key encrypts the stored credentials **and all collected data** (facts, provenance, coverage, conflicts, raw data, the actual values and affected objects of the results, NCC state and the origin of an import); in the license register it encrypts the signing key. It must be **base64 of exactly 32 random bytes**.

```sh
openssl rand -base64 32
```

Alternatively, if the image is already there: `docker run --rm ghcr.io/nucheck/nc-core genkey`.

Important:

- **Keep it safe** (password manager). Without the key, stored credentials are unreadable and have to be entered again.
- **Do not store it in the same volume as the data** and do not check it into a repository. An `.env` file with the key belongs in `.gitignore`.
- A key that is too short or encoded differently prevents the start with the message `HC_MASTER_KEY must be base64 of exactly 32 bytes`.
- **A wrong key prevents the start** before anything is written (`HC_MASTER_KEY does not match the stored data`). On the first start an encrypted check value is stored for this.
- **If the key is lost, all results are unreadable too,** not only the credentials. The backup therefore has to include the key (see section 6).

## 2. Health Check

Start with Compose: `docker compose -p <name> --env-file .env.<name> pull`, then `up -d`. The template of the variables is `.env.example`; [deployment.md](deployment.md) describes the procedure step by step. Several instances in parallel: each with its own project name, `HC_PORT` and `HC_CONTAINER_NAME`.

Data lives in the volume `/data` (database, raw data, TLS certificate). The file system of the container is read-only, it runs as an unprivileged user without additional rights.

| Variable | Applies to | Required | Default | Effect |
|---|---|---|---|---|
| `HC_MASTER_KEY` | Health check | yes | – | Master key, see section 1 |
| `HC_ADMIN_USER` | Health check | no | `admin` | Name of the first administrator (only at the very first start, while no user exists) |
| `HC_ADMIN_PASSWORD` | Health check | at the first start | – | Password of the first administrator |
| `HC_MODE` | Health check | no | customer mode | `single` (customer deployment) or `msp` (service provider, only with a valid `HC_LICENSE`). Only applied at the first start, afterwards in the settings |
| `HC_MODE_LOCKED` | Health check | no | `false` | `true`: the mode cannot be changed in the interface (customer delivery) |
| `HC_ORG_NAME` | Health check | no | – | Name of the organisation in customer mode |
| `HC_LICENSE` | Health check | no | – | License code, unlocks the service provider mode |
| `HC_INGEST_LISTEN` | Health check | no | off | Address of the **second listener** for collector deliveries, e.g. `:8444`. It serves **only** `/ingest/v1/…` (no interface, no cookies). Only active in service provider mode with a license and with reception switched on. See section 5 |
| `HC_PUBLIC_URL` | Health check | no | – | Start value of the public address at which collectors deliver (e.g. `https://hc.example.com`). The setting in the interface takes precedence |
| `HC_INGEST_TRUST_PROXY` | Health check | no | `false` | `true`: the client address for the limits is taken from `X-Forwarded-For` (only behind a reverse proxy that sets and overwrites the header) |
| `HC_ACCEPT_TERMS` | Health check | no | `false` | `true`: the operator accepts the terms of use by configuration and the interface does not ask for it (automated installations). Otherwise an administrator confirms the terms of use at the first sign-in |
| `HC_ENCRYPT_EXISTING` | Health check | no | `false` | `true`: at the start the **existing** health checks are encrypted (new data is always encrypted). Make a backup first. Alternatively in the settings with a confirmation. See section 6 |
| `HC_UPDATE_CHECK` | Health check | no | `on` | `off`: no request for a newer version, **for good**: the box in the interface is then locked. Otherwise the box “Ask for new versions” decides (Settings → About, administrator; default on): the public list of releases is asked once a day (without any information about the installation), administrators see the notice in the sidebar |
| `HC_SUPPORT_CONTACT` | Health check | no | – | Contact shown when there are problems with the reference data (e.g. e-mail) |
| `HC_LISTEN` | Health check | no | `:8080` (image: `:8443`) | Address and port in the container |
| `HC_DATA_DIR` | Health check | no | `/data` | Data directory in the container |
| `HC_TLS` | Health check | no | `auto` | `auto`: HTTPS, self-signed certificate at the first start. `off`: plain HTTP, only behind a reverse proxy |
| `HC_TLS_CERT` | Health check | no | – | PEM certificate (instead of self-signed), path in the container |
| `HC_TLS_KEY` | Health check | no | – | PEM key for it |
| `HC_SECURE_COOKIES` | Health check | no | `true` | `false` only for plain HTTP in development |
| `HC_DEV` | Health check | no | `false` | `true`: verbose logs and CORS for the development server. **Not in production** |
| `HC_TYPST` | Health check | no | set in the image | Path to Typst for the PDF export |
| `HTTPS_PROXY`, `NO_PROXY` | Health check | no | – | Outgoing proxy, e.g. for the EOL lists from the Nutanix portal |
| `HC_PORT` | Health check | no | `8443` | Compose only: published port on the host |
| `HC_CONTAINER_NAME` | Health check | no | `nc-core` | Compose only: container name |
| `HC_IMAGE` | Health check | no | `ghcr.io/nucheck/nc-core:latest` | Compose only: image and version (prefer a fixed version) |
| `HC_INGEST_PORT` | Health check | no | `8445` | Compose only, with `docker-compose.ingest.yml`: published port of the receiver |

## 3. Collector

The collector has a document of its own: [Operating the collector](betrieb-collector.md) (modes, setup in one-off and permanent mode, all variables).

## 4. Developer tools

| Variable | Applies to | Effect |
|---|---|---|
| `HC_LOGO` | Tools | Logo file for `hcreport` (reports on the command line) |

## 5. Reception for collectors and reverse proxy

The Health Check in **service provider mode** can receive deliveries from permanent collectors. For this there is a **second listener** that serves exclusively `/ingest/v1/…`. The user interface is not reachable there.

1. Switch on the second listener and publish its port. With Compose the additional file is enough: `docker compose -p <name> --env-file .env.<name> -f docker-compose.yml -f docker-compose.ingest.yml up -d`. It sets `HC_INGEST_LISTEN=:8444` and publishes the port as `HC_INGEST_PORT` (default `8445`) on the host. Without Compose: set `HC_INGEST_LISTEN` and publish the port yourself.
2. In the interface under *Settings → Interface for collectors* enter the **public address** (or set `HC_PUBLIC_URL`) and switch on reception. It only runs with a valid service provider license. If the license ends, reception answers with `503`, the collectors buffer and deliver automatically after the renewal.
3. At the customer under *Collectors* add a new collector. The **connection code** is shown once (default: valid for 7 days, usable once). The customer enters it in the collector.

The domain is **not built in**: every service provider enters their own address. The path is always `/ingest/v1/`.

### Make only the ingest path public

The interface (port `HC_LISTEN`) does **not** belong on the open internet: internal only, through a VPN (e.g. Netbird) or with an IP filter. Only the path `/ingest/v1/` is forwarded publicly to the ingest port.

nginx (certificates and TLS at the proxy, container with `HC_TLS=off`):

```nginx
server {
    listen 443 ssl;
    server_name hc.example.com;
    # ssl_certificate / ssl_certificate_key …

    # public: only the reception for collectors
    location /ingest/v1/ {
        client_max_body_size 64m;                 # like the limit per delivery
        proxy_request_buffering off;              # do not buffer deliveries in the proxy first
        proxy_set_header X-Forwarded-For $remote_addr;   # overwrite, do not append
        proxy_pass http://healthcheck:8444;
    }

    # everything else: not public
    location / { return 404; }
}
```

Also set `HC_INGEST_TRUST_PROXY=true` at the Health Check so that the limits see the address of the client and not that of the proxy. **Set this only behind a proxy that overwrites `X-Forwarded-For`,** otherwise an attacker can get around the limits.

**Backend with or without TLS:** if the container runs with `HC_TLS=auto` (default), the ingest port also speaks TLS with a self-signed certificate. The proxy must then use `https://` towards the backend and **not verify** the certificate (the connection stays on the host or in the Docker network). With `HC_TLS=off` the ingest port speaks plain text (`http://`). Towards the collector the public certificate of the proxy always applies.

Traefik (Docker labels on the Health Check container; certificate through the existing resolver, here `letsencrypt`):

```yaml
services:
  healthcheck:
    labels:
      traefik.enable: "true"
      traefik.docker.network: traefik-public
      traefik.http.routers.hc-ingest.rule: "Host(`hc.example.com`) && PathPrefix(`/ingest/v1/`)"
      traefik.http.routers.hc-ingest.entrypoints: websecure
      traefik.http.routers.hc-ingest.tls.certresolver: letsencrypt
      traefik.http.services.hc-ingest.loadbalancer.server.port: "8444"
      traefik.http.services.hc-ingest.loadbalancer.server.scheme: https
      traefik.http.services.hc-ingest.loadbalancer.serversTransport: hc-insecure@file
```

In addition, in the dynamic Traefik configuration (file) a transport for the self-signed backend certificate:

```yaml
http:
  serversTransports:
    hc-insecure:
      insecureSkipVerify: true
```

There is deliberately **no** middleware for redirects or path rewriting, and the interface (port 8443) gets **no** route. Check: `curl -i -X POST https://hc.example.com/ingest/v1/ping` must return `401`, `https://hc.example.com/` must return `404`.

Caddy:

```caddyfile
hc.example.com {
    handle /ingest/v1/* {
        reverse_proxy https://healthcheck:8444 {
            transport http { tls_insecure_skip_verify }
        }
    }
    handle { respond 404 }
}
```

Size limit: a delivery can be up to 64 MiB. Proxies with a lower limit (nginx default 1 MB) reject it with `413`, and the collector then shows “too large”. Traefik and Caddy have no limit by default.

The interface runs in a second server block or on another host that is only reachable internally. With Netbird or another VPN it is enough to publish the interface port only in the VPN and the ingest path through the public proxy.

### Protection of the interface

- Every delivery is **signed** by the collector and **end-to-end encrypted**; a proxy sees only ciphertext. Receipts are signed.
- Size limit 64 MiB per delivery, at most 3 deliveries per hour and collector, limiting of wrong requests per address.
- Failed authentications always look the same to the caller (an unknown collector and a wrong signature cannot be told apart).
- Incoming files lie in the directory `spool` under `/data` until they are processed, then they are deleted. Held deliveries (a cluster already belongs to another customer) are never assigned automatically and are discarded after 30 days.

### Key change of the receiver

The receiver has two keys that collectors know: the **receipt key** (signature of the answers) and the **import key** (encryption of the files). Both are in the connection code. They are changed together, in the interface under *Settings → Interface for collectors → Keys and capacity*.

**How a collector learns about the change:** the receiver cannot push anything to a collector, which only opens outgoing connections. But it sends a **sign of life** at least daily. After a change the answer to it contains the new keys, **signed with the old receipt key**: the collector verifies this with the key it already has and then adopts the new ones. A third party cannot slip in keys of their own. Nothing has to be done at the customer.

**Normal change (“Change keys”):**
- The **old keys stay valid for 90 days** so that a collector that happened to be offline is not cut off. During this time files for the old import key are still readable.
- The interface shows for each collector whether it uses the **current keys** (“Keys current”), has **not adopted** the change yet (“Keys still old”, at the latest after a day), uses **outdated** keys (“Keys outdated”) or has not reported anything yet (“unknown”, for example an older collector). The collector only reports the **identifiers** of its keys for this, never the keys.
- A second normal change is only possible after the transition period.

**End the transition now:** as soon as all active collectors show “current”, the old keys can be discarded at once. If collectors still show “still old” or “unknown”, the interface names the number and asks for a confirmation: these collectors need a new connection code afterwards.

**Force a change now** (keys possibly exposed):
- New keys apply at once and the old ones stop at once, also during a running change. There is **no transition period and no announcement**: an announcement signed with a possibly exposed key could be forged.
- **Every collector needs a new connection code afterwards.** Until then it delivers nothing, collected deliveries stay stored there. It shows: “The receiver's answers are not signed with the known key” with the hint to ask for a new code (it does not stop trying, because it cannot tell a key rotation from a forgery).
- New code: add a new collector and enter the code in the collector under “Registration”, then delete the old collector at the receiver.

**Otherwise:**
- A collector that has not heard from the receiver for more than 90 days no longer knows the new key and needs a new connection code.
- Connection codes created before the change keep working: the answer to the registration contains the announcement (not with a forced change).
- Without registered collectors the import key is replaced at once (one-off collector files for the old key can then no longer be imported).

### Deleting collectors

A collector that is **waiting** (code never used), **revoked** or **signed off by the customer** can be deleted on the customer page. An active collector has to be revoked first (protection against mistakes). The collector, its delivery entries and files in the spool that are not yet processed are deleted. **Health checks that came from its deliveries stay** (they belong to the environment). A deleted collector is unknown to the receiver; its connection code is worthless.

## 6. Backup and updates

- **Back up:** the volume `/data` (e.g. `docker run --rm -v <volume>:/data -v $PWD:/backup busybox tar czf /backup/hc-data.tgz -C /data .`) **and, separately,** the master key. Without the key the backup is worthless because credentials and results are encrypted.
- **Update:** pull the new image and recreate the container (`docker compose pull && docker compose up -d`). The database is migrated at the start. Back up first.
- **Update notice:** the health check asks the public list of releases for the newest version once a day and shows administrators “Update available” with a link to the release page (Settings → About shows the version, the time and “Check now”). Nothing is updated automatically. Without internet access the notice stays quiet (no banner, only shown under Settings → About). Switch off with the box “Ask for new versions” (Settings → About, administrator) or for good with `HC_UPDATE_CHECK=off`. Collector and receiver should have the same version number: the receiver announces its own version as the newest to the collectors, and the collector list shows “update available” for older collectors.
- **Health check:** `/healthz` (set up as `HEALTHCHECK` in the image).

### Retention and deletion

- **Raw data** (the archive of the API answers of a health check) is deleted automatically after **12 months**, counted from the start of the health check. The check runs hourly. **Facts, results, score and report stay** permanently.
- The period can be set **per customer** (customer page → Edit, in days; empty = 12 months, `0` = unlimited). In customer mode it applies to the organisation.
- **Deletion on request:** if a **customer** is deleted, the application removes all its health checks including the raw data on disk, its collectors and all deliveries still in the spool. The same applies to an **environment** and its health checks. A running health check prevents the deletion (message, try again later). The audit log keeps only the note with a count, no contents.
- Accepted deliveries lie in the spool only until they are processed. Afterwards facts and raw data are stored encrypted in the health check. Held deliveries are discarded after 30 days.
- Backups still contain deleted data until they are deleted themselves. This also applies to deletion requests of customers.

### Encrypting the existing data (update to a version with encryption)

From this version on, newly collected data is **always** stored encrypted. Health checks from older versions stay readable in plain text at first and are only converted after your confirmation:

1. **Make a backup** (volume `/data` and master key, see above).
2. Start the conversion: either set `HC_ENCRYPT_EXISTING=true` (conversion at the start, visible in the log) or confirm in the settings that a backup exists.
3. The conversion runs **per health check and can be stopped at any time**: afterwards every health check is either completely in the old or completely in the new format. Before replacing, every new value is read back and compared with the original; on an error the original stays unchanged and the others are converted anyway. A restart continues where it stopped. Health checks that are being collected are skipped.
4. Until the conversion, the log shows a warning at the start saying how many health checks are still in plain text.

**Not encrypted** remain management data that needs lists, search, sorting and uniqueness in readable form: the **names of customers, environments and clusters** in the management, title, summary and notes of a health check, the change log, and status, severity and category per result (for filters and histories). Whoever wants to protect this data on disk too, encrypts the **volume or the disk of the host** (e.g. LUKS, BitLocker, encrypted disks of the virtualisation). This complements the encryption of the application and does not replace it.
