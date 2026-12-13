# Service provider variant

[Deutsch](../systemhaus.md) · English

This document is for service providers who look after several customers. The health check then runs in **service provider mode**: one instance manages any number of customers with their own environments and receives data from collectors that run at the customers. The mode is unlocked with a **license code**. Whoever uses the health check only for their own environment does not need this document, see [deployment.md](deployment.md).

## 1. Overview

```
 Customer                                        Service provider
┌────────────────────┐   encrypted file         ┌─────────────────────────┐
│ Prism Central      │   (.ntxhc, signed,       │ Health check            │
│   ▲ read-only      │    end-to-end)           │ (service provider mode) │
│ Collector ─────────┼─────────────────────────▶│  receiver /ingest/v1/   │
│ one-time or        │   outbound only, HTTPS   │  evaluation, reports    │
│ permanent          │                          │  several customers      │
└────────────────────┘                          └─────────────────────────┘
```

- **Direct:** The health check reaches the customer's Prism Central itself (VPN, leased line) and collects, evaluates and reports.
- **Collector one-time:** The customer collects with the collector container and hands over the encrypted file. The service provider imports it.
- **Collector permanent:** The collector delivers automatically on a schedule (quarterly by default). Nothing at the customer has to be reachable from outside.

## 2. Prerequisites

- A **license code** for service provider mode. The manufacturer issues it.
- For the receiver a **public address with a valid certificate** and a reverse proxy. The address is freely selectable; only the path `/ingest/v1/` becomes public.
- The interface of the health check stays **internal**, behind a VPN or an IP filter. It does not belong on the open internet.
- The basics (images, keys, Compose) are in [deployment.md](deployment.md).

## 3. Start the health check in service provider mode

In `.env.prod` (created following [deployment.md](deployment.md), section 3.1) enter the mode and the license:

```sh
HC_MODE=msp
HC_LICENSE=<license code>
HC_PUBLIC_URL=https://hc.example.com
```

Then start with the additional file for the receiver. It switches on a second listener that serves **only** `/ingest/v1/` (no interface, no cookies):

```sh
docker compose -p prod --env-file .env.prod -f docker-compose.yml -f docker-compose.ingest.yml pull
docker compose -p prod --env-file .env.prod -f docker-compose.yml -f docker-compose.ingest.yml up -d
```

`HC_MODE` is only applied at the very first start; afterwards the setting in the interface applies. The license code can also be entered there (Settings → License). With `HC_MODE_LOCKED=true` the mode cannot be changed in the interface. Without a valid license service provider mode stays off.

## 4. Set up the receiver for collectors

1. **Reverse proxy:** Forward only the path `/ingest/v1/` to the ingest port of the container (port `8444` in the container, on the host `HC_INGEST_PORT`, default `8445`). Ready-made examples for nginx, Traefik and Caddy are in [betrieb.md](betrieb.md), section 5. Set `HC_INGEST_TRUST_PROXY=true` only behind a proxy that overwrites `X-Forwarded-For`.
2. **Enter the address:** In the interface under *Settings → Interface for collectors* enter the public address and switch on the receiver. The fixed path and the keys are shown there as well.
3. **Check:** The ingest path must answer `401`, everything else `404`.

```sh
curl -i -X POST https://hc.example.com/ingest/v1/ping     # expected: 401
curl -i https://hc.example.com/                           # expected: 404
```

If the license ends, the receiver answers with `503`. The collectors buffer their deliveries and catch up by themselves after the renewal.

**Certificate of the receiver:** Collectors check the certificate of the public address against the usual public certificate authorities. They do not accept a self-signed certificate (the container alone, without a proxy in front) or one from an internal CA; registration then fails with “certificate signed by unknown authority”. The normal case is a reverse proxy with a public certificate. Whoever uses an internal CA does not register the collector with the connection code but with the individual values `HC_TARGET_URL`, `HC_TARGET_TOKEN`, `HC_TARGET_IMPORT_KEY` and `HC_TARGET_RECEIPT_KEY` together with the PEM of the CA in `HC_TARGET_CA` (variables see [betrieb-collector.md](betrieb-collector.md), section 4). The individual values are inside the connection code (base64-encoded JSON after `NTXHC-ENROLL1.`); the interface does not show them one by one. In the `.env` file of the collector the PEM is in quotes, line breaks written as `\n`.

## 5. Customers and collectors

### 5.1 One-time collector

Under *Settings → Collector import* you find the **import key** of this instance (`NTXHC-IMPORT1.…`) with a ready-made `docker run` command. The customer starts the collector with `HC_IMPORT_KEY`, collects and sends the file. On the customer you import it with “Import health check”. A file is only accepted for the instance it was created for.

### 5.2 Collector in permanent operation

1. On the customer page choose **“Add collector”**, optionally fix the environment. The **connection code** is shown **once**, is valid once and expires after 7 days.
2. Hand the code to the customer. They enter it in the collector and add the credentials for their Prism Central there, see [deployment.md](deployment.md), section 4.2.
3. Deliveries land in the environment that matches the clusters. If there is none, it is created. If a cluster already belongs to another customer, **nothing is assigned**: the delivery waits, you assign or discard it (automatically after 30 days).

States in the list: “Overdue” means the planned delivery is 7 days late, “Offline” that the collector has sent no sign of life for 3 days. If the customer pauses sending, that is shown explicitly and does not count as overdue. The receiver learns about the pause with the next sign of life (at most one per 5 minutes), so after up to 5 minutes.

## 6. Operation and maintenance

| Task | Where and how |
|---|---|
| Change the keys of the receiver | *Settings → Interface for collectors*. Normal change with a 90-day transition, forced change without. Procedure in [betrieb.md](betrieb.md), “Key change of the receiver” |
| Renew the license | *Settings → License*. Until then the collectors buffer |
| Check collector versions | Page *Collector versions* in the sidebar: per customer the version of every collector and whether it is older than the receiver. Filters for customer, version and state, search, plus “CSV” and “Copy” including the contact, to write to customers with older collectors. Older collectors keep delivering, only what a newer version collects is missing. Recommendation for customers: update automatically, see [betrieb-collector.md](betrieb-collector.md), “Updating” |
| Revoke a collector | On the customer page. A revoked collector no longer delivers, the customer sees the reason |
| Delete a collector | Only waiting, revoked and signed-off ones. An active one has to be revoked first. Health checks from its deliveries are kept |
| Backup | Back up the volume and the master key separately, see [betrieb.md](betrieb.md), section 6 |

## 7. Security

- Every delivery is **signed** by the collector and **end-to-end encrypted**; a proxy only sees ciphertext. Receipts are signed.
- At most 64 MiB per delivery, at most 3 deliveries per hour and collector. Failed logins cannot be told apart by the caller.
- Stored data is encrypted, raw data is deleted after 12 months. There is no telemetry. What is read and what never, is described in [gesammelte-daten.md](gesammelte-daten.md).
- The protocol in detail is in [schnittstelle-ingest.md](schnittstelle-ingest.md).
