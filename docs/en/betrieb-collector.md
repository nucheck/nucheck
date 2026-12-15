# Operating the collector

[Deutsch](../betrieb-collector.md) · English

This is the **reference** for operating and configuring the **collector** (image `nc-collector`). The **health check** has a document of its own: [betrieb.md](betrieb.md). The way from an empty machine to a running collector is described in [deployment.md](deployment.md), section 4.

## 1. Modes

The collector **reads** at the customer and delivers the data encrypted to a Health Check in service provider mode. One image, two modes (`HC_COLLECTOR_MODE`):

| Mode | Purpose | Credentials |
|---|---|---|
| **`once`** (default) | One-off: collect, download the file, throw the container away. The service provider imports the file by hand | only in memory, never on disk |
| **`service`** | Permanent: registers at the Health Check, collects on a schedule and delivers **automatically** | stored encrypted, key from outside |

## 2. One-off (`once`)

The customer starts the container, opens the interface with the access link from the log, enters the Prism Central address and credentials and downloads an encrypted file (`.ntxhc`).

`docker run --rm -p 8443:8443 -e HC_IMPORT_KEY='NTXHC-IMPORT1.…' ghcr.io/nucheck/nc-collector`

## 3. Permanent (`service`)

**Prerequisites:** a Health Check in service provider mode with reception switched on ([Operating the health check](betrieb.md), section 5) and a **connection code** that the service provider creates when adding the collector.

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

**What the customer sees and can do:** status, last deliveries with a table of contents (areas, clusters, size; the summary line counts Prism Central, Prism Element, Files and Objects, for example “1× Prism Central, 3× Prism Element, 1× Files, 1× Objects”, **no passwords**; with more than 5 deliveries the list shows the last 3 and the older ones can be expanded), “Send now”, edit or delete the connection, **pause** (with the note that the service provider then receives no data and the health check is not evaluated) and **sign off**. The service provider learns about a pause and a sign-off with the next sign of life. The installed version is shown in the footer: in permanent mode also before the login, in one-shot mode once the access link has been opened.

**Behaviour on problems:** failed deliveries are repeated with a growing pause (1 minute to 6 hours). As long as the receiver cannot be reached (or its license has expired), the last 4 deliveries (at most 256 MiB) stay in the buffer and are sent automatically afterwards. If the collector is revoked or the registration is unknown, it stops and shows a note. If the receiver demands a newer version, it shows “Update required”; updating is done with `docker pull`, there is no self-update. If the answers of the receiver are not signed with the known key (the receiver changed its keys with a forced change), it says so and asks for a new connection code, see “Key change of the receiver” below.

**Security:** the collector only opens **outgoing** connections. Every delivery is signed and end-to-end encrypted for the receiver, receipts and policies of the receiver are verified. Credentials and keys appear in no log.

**Updating:** a collector does not update itself. A newer receiver also accepts deliveries of older collector versions and evaluates what they supply. What only a newer version collects (for example Nutanix Files, the backup evidence per VM or the history charts) is then missing in the results: the checks concerned show as “not checkable” with the note “Not delivered by the collector” (with the versions), and the health check of the delivery shows a note on what the older collector does not deliver yet. It is therefore recommended to keep the collector up to date automatically: use the image with `:latest` (as in the example above) and pull a new image regularly, outside the collection time of the schedule, for example weekly by cron on the Docker host:

```sh
cd /path/to/collector && docker compose pull && docker compose up -d
```

Alternatively a tool for automatic container updates (for example Watchtower) updates the image by itself. Credentials, registration and schedule live in the volume and are kept. The version of the collector is shown in the footer of its interface, and it reports a newer published version as a pop-up after the login (footer “Check for updates”). In the receiver the version overview shows the version of every collector, broken down by customer.

## 4. Variables

| Variable | Applies to | Required | Default | Effect |
|---|---|---|---|---|
| `HC_COLLECTOR_MODE` | Collector | no | `once` | `once` (one-off collection) or `service` (permanent) |
| `HC_ACCEPT_TERMS` | Collector | no | `false` | `true`: the operator accepts the terms of use by configuration and the interface does not ask for it. Otherwise the collector asks once per browser in one-off mode. In permanent mode the acceptance of one signed-in user is enough, once per installation: the collector remembers it (and asks again when the terms change) |
| `HC_UPDATE_CHECK` | Collector, permanent | no | `on` | Permanent mode only: at every login and once a day ask the public list of releases (GitHub) for a newer version, without any information about the collector, and show a newer version as a pop-up. The receiver plays no part. `off` switches request and notice off for good; otherwise the box “Ask for new versions” in the “Check for updates” dialog (footer) decides (default on) |
| `HC_COLLECTOR_KEY` | Collector, permanent | in permanent mode | – | Key for stored credentials, base64 of exactly 32 bytes (`openssl rand -base64 32`) |
| `HC_COLLECTOR_KEY_FILE` | Collector, permanent | alternatively | – | File with this key (Docker secret). If `HC_COLLECTOR_KEY` has no value, the file is read |
| `HC_CONNECTION_CODE` | Collector, permanent | no | – | Connection code for an automatic registration at the first start (rollout without the interface) |
| `HC_TARGET_URL` | Collector, permanent | no | – | Alternative to the code: address of the receiver (together with the next three) |
| `HC_TARGET_TOKEN` | Collector, permanent | no | – | Registration token of the receiver |
| `HC_TARGET_IMPORT_KEY` | Collector, permanent | no | – | Import key of the receiver (`NTXHC-IMPORT1.…`) |
| `HC_TARGET_RECEIPT_KEY` | Collector, permanent | no | – | Receipt key of the receiver (base64) |
| `HC_TARGET_CA` | Collector, permanent | no | – | Optional: PEM of the certificate authority of the receiver (internal CA). Works only together with `HC_TARGET_URL`; with `HC_CONNECTION_CODE` it is not read, because the code does not contain a certificate authority. A receiver with a self-signed or internal certificate is therefore connected with the individual values and this variable |
| `HC_IMPORT_KEY` | Collector, one-off | no | – | `once` only: import key of the service provider (`NTXHC-IMPORT1.…`). Empty: enter it in the interface |
| `HC_ACCESS_TOKEN` | Collector, one-off | no | random at every start | `once` only: access token for the interface |
| `HC_PASSWORD` | Collector, command line | command line only | – | Password for `hccollector collect` (instead of entering it in the interface) |
| `HC_LISTEN` | Collector | no | `:8443` | Address and port of the interface in the container |
| `HC_DATA_DIR` | Collector | no | `/data` | Data directory (mount it as a volume in permanent mode) |
| `HC_TLS` | Collector | no | `auto` | `auto` (self-signed certificate) or `off` (behind a reverse proxy) |
| `HC_TLS_CERT` | Collector | no | – | PEM certificate |
| `HC_TLS_KEY` | Collector | no | – | PEM key |
| `HC_PUBLIC_URL` | Collector | no | – | Only for the link in the log (e.g. `https://collector.example.com`) |
| `HC_PUBLIC_PORT` | Collector | no | `HC_PORT` | Only for the link in the log |
| `HTTPS_PROXY`, `NO_PROXY` | Collector | no | – | Outgoing proxy for the connection to the receiver |
| `HC_PORT` | Collector | no | `8443` | Compose only: published port |
| `HC_CONTAINER_NAME` | Collector | no | `nc-collector` | Compose only: container name |
| `HC_IMAGE` | Collector | no | `ghcr.io/nucheck/nc-collector:latest` | Compose only: image and version (prefer a fixed version) |
