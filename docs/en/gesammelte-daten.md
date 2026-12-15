# What the Health Check collects

[Deutsch](../gesammelte-daten.md) · English

This page describes for customers and data protection officers what is read, what is delivered to the service provider and what is never collected. It applies to the collector (one-off and permanent mode) and to the direct access of the Health Check to Prism Central.

## Principle

- It is **read-only**. Nothing is changed on clusters, hosts and VMs. The only exception is the **optional NCC run**, which starts a check on the cluster on request.
- What is collected is **configuration and state data** of the Nutanix environment, **no contents** of VMs (no files, no databases, no mails).
- Passwords, tokens and keys are **not** stored or delivered. Answers are cleaned of secrets before they are stored (fields with `password`, `secret`, `token`, `key` and similar are replaced by `***`).

## Which data is read

Through the API of Prism Central (v4, v3, v2 and v1 via the proxy) these areas are read:

| Area | Examples |
|---|---|
| Clusters | Name, AOS version, hypervisor, number of nodes, redundancy, time zone, update state |
| Hosts and hardware | Host names, model, firmware, state, maintenance state, drives, NICs |
| Storage | Storage containers (names, capacity, compression, deduplication, encryption), utilisation |
| Trends | Daily values of the last 30 days for CPU, memory, storage usage, latency, data reduction and content cache per cluster, for the load of the Prism Central VM and for the most conspicuous VMs (up to 20 per metric and cluster). Plain number series without names |
| Network | Subnets, VLANs, vSwitches, bond modes |
| VMs | **Name**, vCPU, memory, operating system as reported by guest tools, power state, categories, protection policy, replication state |
| Data protection | Protection policies, recovery plans, snapshots (age, count), replication, time and number of the recovery points of a backup software per VM |
| Security and operations | User management (see below), directory services (name, URL, LDAPS yes/no), SNMP (enabled, v3, number of users), SMTP state, Pulse, SSH keys (**count**, not the keys), hardening settings (SCMA), certificates (expiry) |
| License and lifecycle | License state (licenses with type, quantity and expiry, assignment of the licenses to the clusters, violations and enforcement level as reported by Nutanix), product versions, expiry dates, LCM settings per cluster (automatic inventory with time, automatic NCC update, source of the updates), uploaded update bundles (name, type, size, date) |
| Operational events | Tasks of the recent past, settings for alert e-mails, results of NCC checks |
| Nutanix Objects (only with the Objects module and a place in the license) | Object stores (name, version, state, worker VMs with CPU and memory load, storage backends with capacity, certificate with issuer and expiry date, update state), buckets (**name**, versioning, object lock, CORS, static website, NFS access, usage, replication with target and backlog), alerts. The owner of a bucket is not taken over |
| Nutanix Files (only with the Files module and a place in the license) | File servers (name, version, size, FSVMs with CPU and memory load, update state), shares (**name**, protocol, limit, usage, file count, snapshots, properties such as encryption, WORM, squash), quotas (kind and limit, without names), directory service (domain, domain controller), DNS records, replication, antivirus, Smart Tiering (profile with target type, retention and certificate verification, and configuration with cool-off period, minimum size, time windows and included shares; without keys and address of the target), alerts. Names of users, groups and service accounts are not taken over |

## Personal data

The Health Check aims at technology, but individual fields may relate to people:

- **User accounts** in Prism Central: user name, type (local, LDAP, SAML), state, last login, creation date. No passwords.
- **Names** of VMs, hosts, clusters, subnets, categories, file servers, object stores and shares as well as buckets. They are chosen freely and may contain, for example, names of people or customers.
- **Addresses** (IP, host names) of Prism Central, hosts and services.
- **E-mail addresses** in alert settings may appear in the raw data.

If this is not needed for the purpose, we recommend: check meaningful names beforehand, or use a user without access to areas you do not want to deliver. Missing rights only mean that the affected check shows as “not checkable”.

## What a delivery contains

A delivery is **one encrypted file** with:

- **Facts**: the normalised values the checks work on (schema: [../../catalog/facts-schema.md](../../catalog/facts-schema.md)),
- **Provenance and coverage**: from which API source and version a value comes, which areas could not be read,
- **Raw data**: the cleaned API answers (secrets replaced by `***`),
- a **table of contents** (time, clusters, duration, number of errors).

The file is encrypted for the key of the service provider. On the way and in intermediate stores (proxy, logs) nothing is readable. The collector shows the customer the table of contents of every delivery.

## What is never delivered

- Credentials for Prism Central (stored only encrypted in the collector),
- Keys, tokens, passwords from the API answers,
- Contents of VMs and disks,
- Data of systems outside the configured Prism Central environment.

## Where the data goes

- **One-off collector:** the customer downloads the file and hands it over themselves.
- **Permanent collector:** the collector delivers automatically on a schedule (quarterly by default) to the address from the connection code. It is shown to the customer **before registration**. The customer can **pause** sending and **sign off** at any time.
- At the service provider facts and raw data are stored **encrypted** (key only with the operator). Raw data is deleted automatically after **12 months**, assessment and report stay. When a customer is deleted, raw data and deliveries disappear too. Details: [betrieb.md](betrieb.md), “Retention and deletion”.
- **The vendor of the software receives no data.** There is no telemetry. The Health Check fetches public reference data (lifecycle lists and configuration maximums) from Nutanix pages and uploads nothing about customers.
- **Update notice:** the Health Check asks the public list of releases (GitHub, project `nucheck/nucheck`) for the newest version once a day. The request contains no information about the installation (no version, no identifier); the other side only sees the address of the server or the proxy. The permanent collector asks GitHub itself, at every login and once a day, and shows a newer version as a pop-up; the receiver plays no part. Errors stay quiet (shown under Settings → About). Switch off: the box “Ask for new versions” in the interface (health check: Settings → About, administrator; collector: footer “Check for updates”) or `HC_UPDATE_CHECK=off`.

## Rights in Prism Central

Which role the user needs: [prism-central-rolle.md](prism-central-rolle.md).
