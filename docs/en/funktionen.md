# Features

[Deutsch](../funktionen.md) · English

This page lists every feature of the health check, grouped by task, and says where to try each one. If you do not run the health check yet, start with the section “Try it out” at the end. Operation in detail is covered by the in-app help, the technical background by the linked documents.

A feature marked “service provider” exists only in service-provider mode ([systemhaus.md](systemhaus.md)); a mark “license” is needed for more than one Prism Central and one Prism Element ([lizenz.md](lizenz.md)).

## Collecting data

| Feature | What it does |
|---|---|
| Read-only | The health check reads through the APIs of Prism Central and Prism Element. Nothing is changed on clusters, hosts or VMs. The only exception is the optional NCC run |
| Direct access | The health check reaches Prism Central itself (port 9440) and collects clusters, hosts, VMs, storage, network, data protection, security and licenses |
| Confirm the certificate | Self-signed certificates show their fingerprint, which you confirm once. A custom CA or full verification is possible as well |
| Test the connection | Reachability, certificate and sign-in are checked before the first run |
| Exclude clusters | Individual clusters of an environment can be excluded from the run |
| Fresh NCC run | On request the health check starts NCC on all clusters first (10 to 30 minutes); otherwise the latest existing NCC results are read |
| Live progress | The progress of a run is visible in the interface, the result opens afterwards |
| Nothing is guessed | If a permission or an API is missing, the check appears as “not checkable” and the “Sources” tab gives the reason |

## Checking

The check catalog contains 211 checks in 21 categories, all bilingual. A check only evaluates what exists and is in use: if you do not use Active Directory you get no finding about it.

| Area | Count | Examples |
|---|---|---|
| Capacity | 13 | CPU and RAM utilisation, storage runway, overcommit, data reduction, latency |
| Data protection | 21 | unprotected VMs (including backup evidence from the recovery points of the backup software), backup freshness, missing off-site copy, RPO violation, old recovery points, replication, recovery plans, test failover, last job per recovery plan |
| Hardware | 8 | disks, SSD wear, IPMI, homogeneous hardware, platform EOL |
| Licensing | 5 | violations, support status, clusters without a license, license expiry and capacity violations per cluster (compliance, expiry per Prism Central and NUS usage by Files and Objects belong to Prism Central) |
| Limits | 6 | configuration maximums of AHV and AOS |
| Monitoring | 12 | SMTP, alert emails, unacknowledged alerts, syslog, SNMP, Pulse, failed tasks |
| NCC | 3 | failed checks, warnings, age of the last run |
| Network | 11 | DNS, NTP, bond modes, MTU, LLDP, IP pools, segmentation |
| Resilience | 15 | fault tolerance, HA reservation, rebuild capacity, VMs that cannot be migrated |
| Security | 21 | lockdown, default passwords, certificates, encryption at rest, LDAPS, STIG, known vulnerabilities |
| Software | 18 | versions and lifecycle of AOS, AHV, NCC, Foundation, LCM (per cluster), firmware |
| Storage | 7 | compression, deduplication, replication factor, NFS allowlists |
| VM hygiene | 15 | old snapshots, guest tools, VirtIO, mounted ISOs, CPU ready, oversized VMs |
| Prism Central | 56 | health, services, software, license, limits, security, data protection, operations in eight categories of their own |

| Feature | What it does |
|---|---|
| Reference data from Nutanix | The health check downloads lifecycle (EOL/EOS) and configuration maximums itself, optionally through a proxy, or you upload them as CSV ([reference-data.md](reference-data.md)) |
| Adjust thresholds | Thresholds and severity can be overridden, per organisation or customer, environment or cluster. The narrowest scope wins |
| Exclude entries from a check | Many checks with single results (VMs, shares, buckets, accounts, networks, rules and more) let single entries be excluded, for example “Nutanix Guest Tools (NGT)” or “Snapshot freshness”. In the check result you tick the affected entries for this. A **reason is required**. The exclusion applies to the cluster or file server, the environment, the customer or globally; names may contain `*` as wildcard. Under “Excluded” in the result the exclusions are visible with their reason and can be removed, under “Adjust parameters & rules” they can be edited as a table. Excluded entries count neither as a deviation nor in the total. The report lists them in the chapter “Exclusions from checks” with the reason |
| Browse the catalog | The catalog shows every check with description, recommendation, sources and overrides |
| Lifecycle Manager per cluster | The update source, auto inventory with time, auto update for NCC and uploaded bundles are read per cluster. What does not apply to a dark site (for example the https connection with direct upload) is shown as “not applicable” |
| Additional modules | Flow, Files and Objects can be licensed one by one. Their checks run only with a license |

## Results and assessment

| Feature | What it does |
|---|---|
| Nine statuses | OK, needs improvement, action required, information, not applicable, not checkable, manual review, accepted, disabled |
| Score | A value from 0 to 100, weighted by severity (low 1, medium 2, high 3, critical 5), plus a score per category |
| Guest VMs only | VM checks count only guest VMs, not the Prism Central VM, file server and agent VMs. Values say what was counted (for example “3 critical of 10 open alerts”). A check that needs manual review can carry a hint without setting the status |
| Details | Actual value, reason, affected objects, recommendation and the API calls the result is based on |
| History chart | For checks on CPU, memory, storage usage, latency, data reduction, content cache, the load of the Prism Central VM and some VM values the details can show the daily values of the last 30 days as a chart, with threshold lines. The chart is off by default and can be shown or hidden at any time |
| Category display | The category bars show either a traffic light based on the score or, like the main bar, the distribution of the statuses |
| Assess manually | You can set the status yourself and justify it with a note |
| Accept a deviation | With a required reason, optionally with an expiry date, selectable for environment, cluster or organisation (customer in service-provider mode). The check then no longer counts in the score |
| Disable a check | A check can be switched off for a scope. All overrides are visible in the catalog and can be deleted there |
| Re-evaluated at once | Changes apply to existing runs without collecting again |

## Compare and trend

| Feature | What it does |
|---|---|
| Trend | The score over time |
| Compare two runs | Shows which results got better or worse |
| Matrix | All runs side by side |
| Drift | Shows which facts changed. Facts are kept in a stable order, so a different sorting by the API does not count as a change |
| Baseline | A run can be marked as the target state, the deviation from it is shown |

## Reports

| Feature | What it does |
|---|---|
| PDF | Designed report with cover page, overview, findings and recommendations |
| Markdown | The same content for further processing |
| Choose the scope | The whole environment or just one system (Prism Central or one cluster) with its own score |
| Separate by system | Findings per Prism Central and cluster in sections of their own |
| Changes since the last run | A chapter of its own compares with the previous health check |
| Branding | Logo, issuer, footer and accent colour, in service-provider mode additionally a logo per customer |
| Bilingual | The report follows the language of the interface, including the actual values |

## Collector

The collector is a small container of its own for environments the health check cannot reach directly ([deployment.md](deployment.md)).

| Feature | What it does |
|---|---|
| One-off | The customer starts the collector with the import key, collects and sends an encrypted file that the service provider imports |
| Permanent mode | The collector collects on a schedule (default quarterly) and delivers to the receiver by itself |
| Outbound only | Nothing has to be reachable from outside at the customer |
| Connection code | Registration uses a code that is valid once and expires after 7 days. Before confirming, the customer sees where deliveries go |
| Pause and sign off | The customer can stop sending at any time and sign off; the “Data processing” page explains this without sign-in |
| Buffer | If the receiver is unreachable, the latest 4 deliveries are kept and sent later |
| Retry | Failed deliveries are retried with growing pauses (1 minute to 6 hours) |
| Sign of life | The collector reports daily and on changes, at most every 5 minutes. The receiver shows offline and overdue |
| Table of contents | The customer sees what was delivered for each delivery, without passwords |
| Update notice | If the receiver demands a newer version, the collector shows “Update required”. A newer published version is reported by the collector itself (asks GitHub at every login) as a pop-up; footer “Check for updates” |
| Hardened container | Unprivileged user, read-only file system, no extra privileges |

## Service provider

| Feature | What it does |
|---|---|
| Several customers | One instance manages any number of customers with their own environments (service-provider license) |
| Three ways to the data | Direct access, collector one-off, collector in permanent mode |
| Receiver for collectors | A listener of its own serves only the delivery path, without interface and cookies |
| Assignment | Deliveries land in the matching environment; on a conflict the delivery waits for a decision (discarded automatically after 30 days) |
| States | Overdue, offline, paused and revoked for each collector in one list |
| Revoke and delete | Collectors can be revoked and deleted, the customer sees the reason |
| Key change | The receiver changes its keys with a 90-day transition, immediately on request. Each collector shows whether it uses the current ones |
| Retention per customer | Raw data is deleted after 12 months, the period can be set per customer. A customer can be deleted with all its data |
| Audit log | Deletions are noted without keeping contents |

## License and scope

| Feature | What it does |
|---|---|
| Without a license | One Prism Central and one Prism Element, with all checks for them |
| With a license | Number in steps of 1, modules one by one |
| Checked offline | The license is signed and verified without any connection to the vendor |
| More clusters than allowed | You choose which clusters are monitored |
| Expiry | Results stay readable, new runs start again only within the allowed scope, nothing is deleted |

## Security and privacy

| Feature | What it does |
|---|---|
| No telemetry | The vendor receives no data |
| Update notice | A newer version is shown (public list once a day, without information about the installation), can be switched off in the interface (health check and collector) or with `HC_UPDATE_CHECK=off` |
| Stored encrypted | Results, raw data, NCC output and imported files are stored encrypted; a wrong key prevents the start instead of damaging data |
| End to end | Every delivery is signed and encrypted for the receiver, a proxy sees only ciphertext |
| Passwords | User passwords are stored only as a hash, credentials for Prism Central encrypted |
| Sign-in | Sessions last 12 hours, with protection against forged requests. Roles: viewer, consultant, administrator |
| TLS | The interface runs with TLS 1.2 or higher, by default with its own certificate, behind a reverse proxy also without |
| Hide secrets | Fields such as password, token and key are replaced by asterisks in collected data |
| Hardened containers | Distroless, unprivileged, no extra privileges |
| Supply chain | Regular check of the dependencies and the published images for known vulnerabilities |

## Operations

| Feature | What it does |
|---|---|
| Two languages | Interface, help, report, messages and documentation in German and English |
| Light and dark | The colour scheme is selectable |
| Help in the application | Separate for service provider and customer deployment |
| Installed version | Sidebar bottom left, Settings “About” and the footer of the collector |
| Images for both platforms | amd64 and arm64 |
| One volume | All data lives in one directory, the backup consists of the directory and the master key ([betrieb.md](betrieb.md)) |

## Highlights in detail

Three building blocks that set the health check apart from a script with a checklist.

### Reference data: EOL, EOM and configuration maximums

Whether a version is still maintained or a cluster is reaching its limits is not written in the cluster but at the vendor. The health check fetches this information **by itself and regularly** from the Nutanix support portal, without login and without anyone maintaining lists.

* **Lifecycle (EOL, EOM, EOSL):** Seven lists (AOS, Prism Central, hardware platforms, Files, Objects, Move, Flow Network Controller) are loaded weekly, selectable daily or off. The first fetch runs shortly after the start.
* **Configuration maximums:** For eleven products and all versions from AOS 6.5 (platform and modules) the limits are loaded, including the AHV tables per AOS version. The values were compared with the portal's CSV downloads and are identical.
* **The matching table:** A cluster is compared with the table of its AOS line, a Prism Central with the table of its version and within it its size and form (single instance or scale-out). If the exact version is missing, the newest older one applies, and the result says so explicitly.
* **Strictly validated:** Every response is checked. If mandatory entries are missing, no date is readable or a table shrinks to less than half, it is **not adopted**. The old data stays in use and the error is reported. An error in one product does not affect the others.
* **Honest about problems:** The “Reference data” page shows the state of each source and, on an error, the cause, the time of the last success and a diagnostic block to pass on. Affected checks become “not checkable”, never falsely “OK”.
* **Without internet as well:** The data can be uploaded as CSV files, per product and version, with a plausibility check and a confirmation prompt for anything unusual.
* **Assessment:** An exceeded end of support is action required, a reached end of maintenance needs improvement. For hardware the model and, where necessary, the processor generation are matched against the list. Limits are rated in percent (info from 70, warning from 80, critical from 100), and the thresholds can be changed per check.

Details: [lifecycle-data.md](lifecycle-data.md) and [reference-data.md](reference-data.md).

### Registering collectors

A new collector should register without preparation at the customer and without open ports, and the receiver should be able to trust or distrust each collector individually.

* **A connection code instead of credentials:** The service provider creates the collector and gives the customer **one** code. It holds the receiver's address and public keys, a one-time token and the expiry date. The receiver stores only the hash of the token; the code is shown once, is valid once and expires after 7 days.
* **The customer sees where:** Before confirming, the collector shows the target address. Only then does it register.
* **A key of its own per collector:** The collector generates its key pair itself, the private part never leaves it. The receiver knows only the public part.
* **Both sides prove themselves:** The receiver answers with a signed receipt. The collector verifies it with the key from the connection code, so a man in the middle cannot fake a registration. Every further request of the collector is signed.
* **No hint for attackers:** An unknown, expired, used or revoked token looks the same from outside.
* **Managing instead of trusting:** The receiver can revoke and delete collectors, the customer pauses and signs off by themselves. Signs of life show who is offline or overdue.
* **Key change without a visit to the customer:** The receiver can renew its keys. Collectors follow the signed chain by themselves, the old keys stay valid for 90 days. Anyone who thinks keys were exposed forces an immediate change.

Details: sections 2, 3 and 7 in [schnittstelle-ingest.md](schnittstelle-ingest.md).

### Data handover and encryption

A customer's data is sensitive, and the way to the service provider crosses networks and proxies that need not be trusted.

```text
Prism Central  →  Collector  →  Receiver  →  Database
   (read-only)  encrypts and    checks, opens,  re-encrypted with
                signs           stores          the master key
```

* **End to end:** Every delivery is encrypted on the collector for the receiver's key. A proxy, a log or a backup sees only ciphertext, and the file can be handed over by email or data carrier.
* **Signed and not replayable:** Deliveries carry a signature over identifier, sequence number, time, checksum and length. The receiver verifies it before touching the content. Replaying, altering and substituting are noticed.
* **The file decides nothing:** Which customer a delivery belongs to follows from the collector, never from the content of the file. If a cluster already belongs to another customer, the delivery is held.
* **Nothing gets lost:** The collector buffers deliveries and retries with growing pauses. Receipts are signed, so an “arrived” cannot be faked.
* **Encrypted at rest as well:** The receiver stores everything re-encrypted, every value is bound to its run and field and cannot be copied elsewhere. The collector also encrypts its state with a key from outside. A wrong key prevents the start instead of damaging data.
* **Secrets stay out:** Passwords, tokens and keys are redacted before storing and delivering. Credentials for Prism Central exist only encrypted in the collector.
* **Honest limits:** The master key cannot be rotated, a man in the middle sees size and times, and whoever loses the master key loses the data. The documentation says so openly.

Details on the interface: [schnittstelle-ingest.md](schnittstelle-ingest.md).

## Try it out

1. Get the files `docker-compose.yml` and `.env.example` from the `nucheck` project on GitHub and start as in the [quick start](../../README.en.md#quick-start).
2. Open the interface at `https://localhost:8443` and sign in. The help explains each step.
3. Under “Environments” enter a Prism Central, test the connection and start a run. The Prism Central account needs read permissions only ([prism-central-rolle.md](prism-central-rolle.md)).
4. Without an environment of your own you can still look at the interface, catalog, help and settings. The catalog shows all 211 checks with description and recommendation.
5. The collector is a second image ([deployment.md](deployment.md)). Service-provider mode needs a license ([systemhaus.md](systemhaus.md)).
