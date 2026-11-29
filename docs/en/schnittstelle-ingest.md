# Interface for collectors (`/ingest/v1`)

[Deutsch](../schnittstelle-ingest.md) · English

This description is for everyone who runs or secures the reception or wants to build a client of their own. The nucheck collector is the reference. Operation and proxy examples: [betrieb.md](betrieb.md), section 5.

## 1. Overview

A collector (at the customer) reads from Prism Central and delivers the result as an **encrypted file** (`.ntxhc`) to a Health Check in service provider mode. The collector only opens connections **outwards**. The interface is built so that nothing can be read or forged on the way:

| Goal | Means |
|---|---|
| Confidentiality | The file is **end-to-end** encrypted for the import key of the receiver. A proxy, a log or a backup of the proxy sees only ciphertext. TLS is added |
| Authenticity of the delivery | Every request is **signed** with the key of the collector. The signature covers identifier, sequence number, time, checksum and length |
| Authenticity of the answer | The receiver **signs receipts and policies** with its receipt key. A proxy cannot fake “received” |
| Replay | Sequence number per collector (must increase), unique delivery ID, narrow time window |
| Trust anchor | The **connection code** contains address, import key and receipt key of the receiver. There is no pinning of the TLS certificate |

Reception runs on a **second listener** (`HC_INGEST_LISTEN`) that serves exclusively `/ingest/v1/…`: no interface, no cookies. Everything else answers `404`.

## 2. Connection code

A string `NTXHC-ENROLL1.<base64url JSON>`, shown once:

```json
{ "v": 1, "url": "https://hc.example.com", "name": "Example Service Provider",
  "importKey": "NTXHC-IMPORT1.…", "receiptKey": "<public key, base64>",
  "token": "<single-use token>", "expires": "2026-11-27T12:00:00Z", "ca": "<PEM, optional>" }
```

- `url` is the freely chosen public address of the service provider. The path is always `/ingest/v1/`.
- `ca` is optional: an additional CA for internal certificate authorities.
- The receiver stores only the **hash** of the token. The code works once and expires (default 7 days, 1 hour to 30 days).
- Plain `http://` is only allowed for loopback.

## 3. Endpoints

All answers are JSON with `Cache-Control: no-store`. Times are UTC in `RFC 3339` format to the second (`2026-11-20T12:00:00Z`).

| Method and path | Authentication | Purpose |
|---|---|---|
| `GET /ingest/v1/info` | none | `{"protocol":1}`, nothing else |
| `POST /ingest/v1/enroll` | single-use token in the body | Registration |
| `POST /ingest/v1/deliveries` | signature (delivery) | Send a file, body = `.ntxhc` |
| `GET /ingest/v1/deliveries/{id}` | signature (request) | Query the state of a delivery |
| `POST /ingest/v1/ping` | signature (request) | Sign of life, returns the policy |
| `POST /ingest/v1/deregister` | signature (request) | The customer signs the collector off |

### 3.1 Registration

Request: `{"token":"…","publicKey":"<public key, base64>","version":"0.1.0","name":"…"}`.
Answer `200`: `{"collectorId":"<UUID>","receipt":"<signature>","policy":"<JSON as a string>","policySig":"<signature>"}`.
The client **must** verify `receipt` (text `enrolled` over the identifier and the checksum of the public key) and `policySig` with the receipt key from the connection code. Error cases look the **same** to the caller (`401`): an unknown, expired, used or revoked token.

### 3.2 Delivery

Headers:

| Header | Content |
|---|---|
| `Authorization` | `NTXHC-SIG1 id=<collectorId>, sig=<base64>` (strict: exactly these two fields, once each) |
| `X-NTXHC-Delivery` | Delivery ID (UUID, created by the collector, idempotency key) |
| `X-NTXHC-Seq` | Sequence number, increasing; gaps are allowed |
| `X-NTXHC-Time` | Time of the signature |
| `X-NTXHC-SHA256` | Checksum of the file (hex) |
| `Content-Length` | Length of the file (mandatory, no chunked) |

**Before reading the body** the receiver checks: size, identity, signature, time window, sequence number. Only then is the file written to the spool and compared with the signed checksum. Answer `202`:

```json
{ "deliveryId": "<UUID>", "status": "accepted" }
```

with the header `X-NTXHC-Receipt` (signature over delivery ID, status and checksum). The client may discard its copy only after a **valid** receipt. Processing continues asynchronously; `GET /deliveries/{id}` returns the state:

| Status | Meaning |
|---|---|
| `accepted` | lies in the spool, will be processed (also while being processed) |
| `processed` | a health check was created |
| `held` | waits for a decision at the service provider (for example a cluster belongs to another customer). The reason is **not** told to the collector, it would name other customers |
| `rejected` | rejected after acceptance, `code` gives the reason (e.g. `unsupported_version`, `key_unknown`, `malformed`) |
| `failed` | processing failed |

Sending the same delivery ID again: answer with the original state and the same receipt, **no second health check**.

### 3.3 Sign of life

`POST /ingest/v1/ping` with `{"version","state":"ok|paused|error","lastSuccess","nextDue","intervalSecs","buffered","receiptKeyId","importKeyId"}`. `receiptKeyId` (16 hex characters) and `importKeyId` (`XXXX-XXXX-XXXX`) are the **identifiers** of the receiver keys the collector uses, never the keys themselves. They are optional (older collectors do not send them). The receiver remembers state, version, key identifiers and the next planned delivery (basis for “overdue”, “offline”, “paused” and for showing whether a collector uses the current keys) and answers with the signed policy:

```json
{ "policy": "{\"minVersion\":\"0.1.0\",\"latestVersion\":\"0.3.0\",\"maxBytes\":67108864,\"serverTime\":\"…\",\"rollover\":{…}}", "policySig": "<signature>" }
```

`policy` is a **string**: the signature is over exactly these bytes. If `minVersion` demands a newer version, the receiver answers deliveries with `422 unsupported_version`.

### 3.4 Sign-off

`POST /ingest/v1/deregister` (signed, empty body). The state of the collector becomes “signed off by the customer”. No data is deleted.

## 4. Signatures

All signatures apply to a fixed text of lines separated by `\n`. Every value is checked strictly beforehand (UUID, 64 hex, no line break) so that two different messages never produce the same text. The prefixes distinguish the kinds of message, a signature is never valid for another one. Signature and keys are base64 (standard alphabet).

| Prefix | Signed by | Text (lines) |
|---|---|---|
| `NTXHC-DELIVERY1` | collector | collector ID, delivery ID, `seq`, time, checksum of the file, length |
| `NTXHC-REQUEST1` | collector | collector ID, method (`GET`/`POST`), path, time, checksum of the body (empty body: checksum of the empty string) |
| `NTXHC-RECEIPT1` | receiver | delivery ID, status, checksum of the file (at registration: collector ID, `enrolled`, checksum of the collector's public key) |
| `NTXHC-POLICY1` | receiver | checksum of the policy bytes |
| `NTXHC-ROLLOVER1` | receiver (old key) | new receipt key, new import key, expiry time of the old ones |

**Time window:** `X-NTXHC-Time` may differ by at most **10 minutes** from the clock of the receiver. Otherwise `409 clock` with the time of the receiver; a collector with a wrong clock shows this.

## 5. Errors

Errors are `{"code":"…","message":"…"}`; depending on the code `lastSeq`, `serverTime` or `minVersion` are added. The collector acts on the `code`, not on the text.

| Code | HTTP | Reaction of the collector |
|---|---|---|
| `malformed` | 400 | do not retry, show a note |
| `unauthorized` | 401 | an unknown collector and a wrong signature are **indistinguishable**; the collector stops, note “register again” |
| `revoked` | 403 | only reported after a valid signature; the collector stops |
| `stale_sequence` | 409 | sign again with `lastSeq + 1` and retry once (for example after the receiver was restored from a backup) |
| `clock` | 409 | retry later, check the clock |
| `too_large` | 413 | this delivery fails, do not retry |
| `unsupported_version`, `key_unknown` | 422 | do not retry: update the collector or enter a new connection code |
| `rate_limited` | 429 | after `Retry-After` |
| `unavailable` | 503 | retry later: reception off, license expired, spool or queue full, internal error |

Retries: pause 1 minute, doubled up to at most 6 hours; `Retry-After` takes precedence. As long as the receiver does not accept anything, the last 4 deliveries (at most 256 MiB) stay in the buffer of the collector.

## 6. Limits (defaults)

| Limit | Value |
|---|---|
| Size of a delivery | 64 MiB |
| unpacked content | 256 MiB (protection against zip bombs) |
| Deliveries per collector | 3 per hour |
| Sign of life | at most one per 5 minutes (otherwise `429 rate_limited`); the collector sends daily and on changes, and a change shortly after the last sign of life waits until the 5 minutes are over |
| Registrations per address | 10 per hour |
| Requests without a valid signature per address | 30 per minute |
| Spool | 2 GiB; held deliveries per customer: 20 |
| waiting deliveries | 1000 |
| held deliveries | are discarded after 30 days |
| Delay of the delivery | 0 to 30 minutes at random after the planned time |

## 7. Key change

**Normal change:** the signed policy contains a `rollover` with the new receipt and import key, **signed by the old receipt key**. The client first verifies this signature with the key it already has and then the policy with the new one. Only the verified chain is adopted. The old keys stay valid for **90 days**. The announcement is also in the answer to a registration with an older connection code. With every sign of life the collector reports the identifiers of its keys; the receiver then classifies it: `current` (current keys), `previous` (still the keys that the running change replaces), `stale` (keys that are no longer accepted) or `unknown` (nothing reported).

**End the transition:** the receiver discards the old keys at once. Collectors that had not adopted the change yet become `stale`.

**Forced change:** new keys, old ones invalid at once, **without** `rollover` (an announcement with the old, possibly exposed key could be forged). A client recognises this because the policy is not signed with the known key. It keeps its keys, tells the user (not as a network error) and waits for a new connection code. It must not take this as proof of a forgery or of a rotation: both look the same.

A client that has not heard from the receiver for more than 90 days needs a new connection code. A further normal change is not possible during the transition period (`409` in the administration).

## 8. File format `.ntxhc`

```
"NTXHC-BUNDLE1\n"
{"v":1,"kid":"<identifier of the recipient key>","epk":"<base64, ephemeral public key>","nonce":"<base64>"}\n
Ciphertext of a ZIP archive
```

The key of the file is derived from a shared secret of the ephemeral key and the import key of the receiver. The header line is authenticated as additional data. The ZIP contains `manifest.json`, `facts.json`, `provenance.json`, `coverage.json`, `conflicts.json`, `area-errors.json` and `raw.zip` (the API answers, secrets blanked out). It contains **no credentials**. What is collected: [gesammelte-daten.md](gesammelte-daten.md). The facts schema: [../../catalog/facts-schema.md](../../catalog/facts-schema.md).

At the door the receiver only checks the header line (format, key identifier). Decrypting, unpacking (with a size limit) and evaluating happen afterwards in the background; damaged files are rejected there (`malformed`) and not retried.

## 9. The receiver at work

1. **Assignment:** clusters and Prism Central of the file are compared with the known environments of the customer. The file can **never** determine the customer: the customer results from the collector.
2. If an environment of the customer matches, the delivery becomes a new health check in it (the history is kept). If there is none, one is created.
3. If a cluster already belongs to **another** customer, nothing is assigned: the delivery is held (`held`) and waits for a decision at the service provider.
4. Facts and raw data are stored encrypted, the file in the spool is deleted.

## 10. Administration (not part of the collector protocol)

The interface of the service provider uses endpoints of its own under `/api/v1` (signed in, with roles): add, revoke and delete collectors per customer, manage deliveries and held deliveries, settings of the interface, key change (`POST /settings/import-key/rotate` with `{"mode":"force","confirm":true}` for the forced change, `POST /settings/import-key/end-transition`). They are **not** reachable through the ingest port.
