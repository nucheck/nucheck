# Nutanix Health Check

[Deutsch](README.md) · English

API-based health check for Nutanix environments (Prism Central and Prism Element): collect data, evaluate it against a catalog of checks, produce a report as PDF or Markdown. This repository holds the files to run the two containers: compose files, templates, documentation and the check catalog.

| Container | Purpose | Image |
|---|---|---|
| **Health Check** | Evaluation, reports, interface | `ghcr.io/nucheck/nc-core` |
| **Collector** | Reads in a remote environment and produces an encrypted file for the import. No evaluation logic | `ghcr.io/nucheck/nc-collector` |

For service providers who look after several customers there is also a **service provider variant** (with a license). It is described in [docs/en/systemhaus.md](docs/en/systemhaus.md).

## What it does

- **Collect:** reads through the APIs of Prism Central and Prism Element, read-only. Either directly from the Health Check or with the collector that runs at the customer (one-off with a file, or permanently on a schedule).
- **Evaluate:** rates the facts against the catalog of checks, with findings and recommendations. Only what exists and is in use is rated.
- **Report:** report as PDF or Markdown, comparison between runs, interface and help in German and English.
- **Scope:** Without a license one Prism Central and one Prism Element are included. A license names the allowed number (in steps of one) and unlocks additional modules one by one, see [docs/en/lizenz.md](docs/en/lizenz.md).
- **Privacy:** stored data is encrypted, raw data is deleted after 12 months. There is no telemetry: the vendor of the software receives no data. The collector only opens outgoing connections.
- **Reference data maintained by itself:** The health check regularly fetches lifecycle (EOL, EOM, EOSL) and configuration maximums from the Nutanix portal with strict validation, also as CSV without internet ([details](docs/en/funktionen.md#highlights-in-detail)).
- **Collectors register with a one-time code:** One connection code is enough, key change without a visit to the customer ([docs/en/schnittstelle-ingest.md](docs/en/schnittstelle-ingest.md)).
- **End-to-end encrypted handover:** Deliveries are encrypted for the receiver and signed, and stored encrypted again.

All features, grouped by task and with notes on how to try them: [docs/en/funktionen.md](docs/en/funktionen.md).

## Quick start

**Fastest way** (no license, one container):

```sh
mkdir nucheck && cd nucheck
curl -fsSLO https://raw.githubusercontent.com/nucheck/nucheck/main/docker-compose.community.yml
printf 'HC_MASTER_KEY=%s\nHC_ADMIN_PASSWORD=%s\n' "$(openssl rand -base64 32)" "$(openssl rand -base64 18)" > .env
chmod 600 .env
docker compose -f docker-compose.community.yml up -d
```

Then `https://localhost:8443`, user `admin`, the password is in `.env`. More in [docs/en/deployment.md](docs/en/deployment.md).

**Health Check** (customer deployment). The files `docker-compose.yml` and `.env.example` from this repository, plus Docker with Compose. In `.env.prod` enter the master key `HC_MASTER_KEY` (`openssl rand -base64 32`, keep it safe, without it the data is unreadable) and the password `HC_ADMIN_PASSWORD`:

```sh
cp .env.example .env.prod
docker compose -p prod --env-file .env.prod pull
docker compose -p prod --env-file .env.prod up -d      # https://localhost:8443
```

**One-off collector** (with the import key of the service provider):

```sh
docker run --rm -p 8443:8443 -e HC_IMPORT_KEY='NTXHC-IMPORT1.…' ghcr.io/nucheck/nc-collector
```

Step by step, with certificate, update, backup and permanent operation of the collector: [docs/en/deployment.md](docs/en/deployment.md).

## Documentation

| Document | Content |
|---|---|
| [docs/en/funktionen.md](docs/en/funktionen.md) | All features at a glance, grouped by task, with notes on how to try them |
| [docs/en/deployment.md](docs/en/deployment.md) | Deploying the containers: prerequisites, configuration from the templates, start, certificate, update, collector, troubleshooting |
| [docs/en/lizenz.md](docs/en/lizenz.md) | License and scope: one Prism Central and one Prism Element without a license, allowed number, additional modules, expiry |
| [docs/en/systemhaus.md](docs/en/systemhaus.md) | Service provider variant: license, reception for collectors, managing customers and collectors |
| [docs/en/betrieb.md](docs/en/betrieb.md) | Reference: all variables, keys, reverse proxy (nginx, Traefik, Caddy), key change, backup, encryption, retention |
| [docs/en/schnittstelle-ingest.md](docs/en/schnittstelle-ingest.md) | Protocol `/ingest/v1`: endpoints, signatures, errors, limits, key change, file format |
| [docs/en/gesammelte-daten.md](docs/en/gesammelte-daten.md) | What is read, delivered and never collected; personal data |
| [docs/en/prism-central-rolle.md](docs/en/prism-central-rolle.md) | User and role in Prism Central |
| [docs/en/reference-data.md](docs/en/reference-data.md), [docs/en/lifecycle-data.md](docs/en/lifecycle-data.md) | Reference data (EOL, limits) |
| [catalog/](catalog/) | Check catalog (YAML) and facts schema ([catalog/facts-schema.md](catalog/facts-schema.md)) |
| [CHANGELOG.en.md](CHANGELOG.en.md) | Changes per version |
| In the application: Help | Operation, separate for service provider and customer deployment (bilingual) |

## License and security

Notice of use: [LICENSE.md](LICENSE.md). Report a vulnerability: [SECURITY.md](SECURITY.md).
