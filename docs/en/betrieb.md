# Operating the containers

[Deutsch](../betrieb.md) · English

This is the **reference** for operating and configuring the containers. The way from an empty machine to a running container is described in [deployment.md](deployment.md), the variant for service providers with several customers in [systemhaus.md](systemhaus.md). The containers are started, configured and backed up as described here. It applies to the two containers Health Check and collector. The license register has its own guide.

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

| Variable | Required | Default | Effect |
|---|---|---|---|
| `HC_MASTER_KEY` | yes | – | Master key, see section 1 |
| `HC_ADMIN_USER` | no | `admin` | Name of the first administrator (only at the very first start, while no user exists) |
| `HC_ADMIN_PASSWORD` | at the first start | – | Password of the first administrator |
| `HC_MODE` | no | customer mode | `single` (customer deployment) or `msp` (service provider, only with a valid `HC_LICENSE`). Only applied at the first start, afterwards in the settings |
| `HC_MODE_LOCKED` | no | `false` | `true`: the mode cannot be changed in the interface (customer delivery) |
| `HC_ORG_NAME` | no | – | Name of the organisation in customer mode |
| `HC_LICENSE` | no | – | License code, unlocks the service provider mode |
| `HC_INGEST_LISTEN` | no | off | Address of the **second listener** for collector deliveries, e.g. `:8444`. It serves **only** `/ingest/v1/…` (no interface, no cookies). Only active in service provider mode with a license and with reception switched on. See section 5 |
| `HC_PUBLIC_URL` | no | – | Start value of the public address at which collectors deliver (e.g. `https://hc.example.com`). The setting in the interface takes precedence |
| `HC_INGEST_TRUST_PROXY` | no | `false` | `true`: the client address for the limits is taken from `X-Forwarded-For` (only behind a reverse proxy that sets and overwrites the header) |
| `HC_ACCEPT_TERMS` | no | `false` | `true`: the operator accepts the terms of use by configuration and the interface does not ask for it (automated installations). Otherwise an administrator confirms the terms of use at the first sign-in |
| `HC_ENCRYPT_EXISTING` | no | `false` | `true`: at the start the **existing** health checks are encrypted (new data is always encrypted). Make a backup first. Alternatively in the settings with a confirmation. See section 6 |
| `HC_UPDATE_CHECK` | no | `on` | `off`: no request for a newer version, **for good**: the box in the interface is then locked. Otherwise the box “Ask for new versions” decides (Settings → About, administrator; default on): the public list of releases is asked once a day (without any information about the installation), administrators see the notice in the sidebar |
| `HC_SUPPORT_CONTACT` | no | – | Contact shown when there are problems with the reference data (e.g. e-mail) |
| `HC_LISTEN` | no | `:8080` (image: `:8443`) | Address and port in the container |
| `HC_DATA_DIR` | no | `/data` | Data directory in the container |
| `HC_TLS` | no | `auto` | `auto`: HTTPS, self-signed certificate at the first start. `off`: plain HTTP, only behind a reverse proxy |
| `HC_TLS_CERT` | no | – | PEM certificate (instead of self-signed), path in the container |
| `HC_TLS_KEY` | no | – | PEM key for it |
| `HC_SECURE_COOKIES` | no | `true` | `false` only for plain HTTP in development |
| `HC_DEV` | no | `false` | `true`: verbose logs and CORS for the development server. **Not in production** |
| `HC_TYPST` | no | set in the image | Path to Typst for the PDF export |
| `HTTPS_PROXY`, `NO_PROXY` | no | – | Outgoing proxy, e.g. for the EOL lists from the Nutanix portal |
| `HC_PORT` | no | `8443` | Compose only: published port on the host |
| `HC_CONTAINER_NAME` | no | `nc-core` | Compose only: container name |
| `HC_IMAGE` | no | `ghcr.io/nucheck/nc-core:latest` | Compose only: image and version (prefer a fixed version) |
| `HC_INGEST_PORT` | no | `8445` | Compose only, with `docker-compose.ingest.yml`: published port of the receiver |

## 3. Collector

The collector **reads** at the customer and delivers the data encrypted to a Health Check in service provider mode. One image, two modes (`HC_COLLECTOR_MODE`):

| Mode | Purpose | Credentials |
|---|---|---|
| **`once`** (default) | One-off: collect, download the file, throw the container away. The service provider imports the file by hand | only in memory, never on disk |
| **`service`** | Permanent: registers at the Health Check, collects on a schedule and delivers **automatically** | stored encrypted, key from outside |

### 3.1 One-off (`once`)

The customer starts the container, opens the interface with the access link from the log, enters the Prism Central address and credentials and downloads an encrypted file (`.ntxhc`).

`docker run --rm -p 8443:8443 -e HC_IMPORT_KEY='NTXHC-IMPORT1.…' ghcr.io/nucheck/nc-collector`

### 3.2 Permanent (`service`)

**Prerequisites:** a Health Check in service provider mode with reception switched on (section 5) and a **connection code** that the service provider creates when adding the collector.

**Generate a key.** The collector encrypts credentials and signing key with a key that comes **from outside** and is never stored in the same volume as the data. **Without a key the permanent mode does not start.** Generate a key:

```sh
openssl rand -base64 32          # or: docker run --rm ghcr.io/nucheck/nc-collector genkey
```

Keep the key safe (password manager). If it is lost, the connection and the registration have to be set up again. A **wrong** key prevents the start and changes nothing.

**Start (Compose):**

```yaml
services:
  collector:
    image: ghcr.io/nucheck/nc-collector:latest
    restart: unless-stopped
    ports: ["8443:8443"]
    environment:
      HC_COLLECTOR_MODE: service
      HC_COLLECTOR_KEY_FILE: /run/secrets/collector_key     # or HC_COLLECTOR_KEY
      # HTTPS_PROXY: http://proxy.customer.example:3128     # if internet access goes through a proxy
    secrets: [collector_key]
    volumes: [collector-data:/data]
    read_only: true
    security_opt: ["no-new-privileges:true"]
    cap_drop: [ALL]
secrets:
  collector_key:
    file: ./collector.key
volumes:
  collector-data:
```

**Rights of the key file:** the container runs as an unprivileged user (UID 65532). A Compose secret file keeps the rights of the host; a `chmod 600` for root makes it unreadable in the container (“permission denied”, the container restarts in a loop). Therefore: `chown 65532:65532 collector.key && chmod 400 collector.key`.

**“TLS handshake timeout” at registration although `curl` works on the host:** if the network card of the Docker host has a smaller MTU than Docker (default 1500), for example 1442 on VPN or cloud networks, large TLS packets are lost. `curl` in the container then only works sometimes. Fix: lower the network in the Compose file, e.g. `networks: { default: { driver_opts: { com.docker.network.driver.mtu: "1400" } } }`, and recreate with `docker compose down && docker compose up -d`. `ip link` shows the MTU of the host.

**Setting up (once):**

1. At the first start the container log shows a **setup link** (`…/?setup=…`). With it the customer sets a local **password** (at least 12 characters), then signs in with that password.
2. Paste the **connection code** of the service provider. Before confirming, the collector shows **where** it will deliver (address, name of the organisation, key identifier). The code works once and expires after 7 days. Alternatively the single values or the environment variables below.
3. Enter the **connection to Prism Central** (a user with read rights) and test it. The first delivery starts at once.
4. Check the **schedule**: quarterly by default, adjustable from weekly to yearly, with weekday, time and time zone. Every delivery additionally starts 0 to 30 minutes later at random.

**“Data processing” page:** the collector has a page of its own (`/privacy`, linked in the header, at the bottom and at registration and connection). It explains to the customer what is read, what is sent and what is never sent, where deliveries go (name and address of the recipient once registered), how to pause, sign off and withdraw access, and how long the service provider keeps data. It needs no sign-in and is available in both modes. It deliberately contains no legal statements (controller, processing on behalf): those belong in the agreement between customer and service provider.

**What the customer sees and can do:** status, last deliveries with a table of contents (areas, clusters, size, **no passwords**; with more than 5 deliveries the list shows the last 3 and the older ones can be expanded), “Send now”, edit or delete the connection, **pause** (with the note that the service provider then receives no data and the health check is not evaluated) and **sign off**. The service provider learns about a pause and a sign-off with the next sign of life. The installed version is shown in the footer: in permanent mode also before the login, in one-shot mode once the access link has been opened.

**Behaviour on problems:** failed deliveries are repeated with a growing pause (1 minute to 6 hours). As long as the receiver cannot be reached (or its license has expired), the last 4 deliveries (at most 256 MiB) stay in the buffer and are sent automatically afterwards. If the collector is revoked or the registration is unknown, it stops and shows a note. If the receiver demands a newer version, it shows “Update required”; updating is done with `docker pull`, there is no self-update. If the answers of the receiver are not signed with the known key (the receiver changed its keys with a forced change), it says so and asks for a new connection code, see “Key change of the receiver” below.

**Security:** the collector only opens **outgoing** connections. Every delivery is signed and end-to-end encrypted for the receiver, receipts and policies of the receiver are verified. Credentials and keys appear in no log.

### 3.3 Variables

| Variable | Required | Default | Effect |
|---|---|---|---|
| `HC_COLLECTOR_MODE` | no | `once` | `once` (one-off collection) or `service` (permanent) |
| `HC_ACCEPT_TERMS` | no | `false` | `true`: the operator accepts the terms of use by configuration and the interface does not ask for it. Otherwise the collector asks once per browser |
| `HC_UPDATE_CHECK` | no | `on` | Permanent mode without registration only: once a day ask the public list of releases for a newer version (without any information about the collector). Once registered, the notice comes from the receiver and nobody else is asked. `off` switches request and notice off for good; otherwise the box “Ask for new versions” on the collector start page decides (default on) |
| `HC_COLLECTOR_KEY` | in permanent mode | – | Key for stored credentials, base64 of exactly 32 bytes (`openssl rand -base64 32`) |
| `HC_COLLECTOR_KEY_FILE` | alternatively | – | File with this key (Docker secret). If `HC_COLLECTOR_KEY` has no value, the file is read |
| `HC_CONNECTION_CODE` | no | – | Connection code for an automatic registration at the first start (rollout without the interface) |
| `HC_TARGET_URL` | no | – | Alternative to the code: address of the receiver (together with the next three) |
| `HC_TARGET_TOKEN` | no | – | Registration token of the receiver |
| `HC_TARGET_IMPORT_KEY` | no | – | Import key of the receiver (`NTXHC-IMPORT1.…`) |
| `HC_TARGET_RECEIPT_KEY` | no | – | Receipt key of the receiver (base64) |
| `HC_TARGET_CA` | no | – | Optional: PEM of the certificate authority of the receiver (internal CA) |
| `HC_IMPORT_KEY` | no | – | `once` only: import key of the service provider (`NTXHC-IMPORT1.…`). Empty: enter it in the interface |
| `HC_ACCESS_TOKEN` | no | random at every start | `once` only: access token for the interface |
| `HC_PASSWORD` | command line only | – | Password for `hccollector collect` (instead of entering it in the interface) |
| `HC_LISTEN` | no | `:8443` | Address and port of the interface in the container |
| `HC_DATA_DIR` | no | `/data` | Data directory (mount it as a volume in permanent mode) |
| `HC_TLS` | no | `auto` | `auto` (self-signed certificate) or `off` (behind a reverse proxy) |
| `HC_TLS_CERT` | no | – | PEM certificate |
| `HC_TLS_KEY` | no | – | PEM key |
| `HC_PUBLIC_URL` | no | – | Only for the link in the log (e.g. `https://collector.example.com`) |
| `HC_PUBLIC_PORT` | no | `HC_PORT` | Only for the link in the log |
| `HTTPS_PROXY`, `NO_PROXY` | no | – | Outgoing proxy for the connection to the receiver |
| `HC_PORT` | no | `8443` | Compose only: published port |
| `HC_CONTAINER_NAME` | no | `nc-collector` | Compose only: container name |
| `HC_IMAGE` | no | `ghcr.io/nucheck/nc-collector:latest` | Compose only: image and version (prefer a fixed version) |

## 4. Developer tools

| Variable | Effect |
|---|---|
| `HC_LOGO` | Logo file for `hcreport` (reports on the command line) |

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
