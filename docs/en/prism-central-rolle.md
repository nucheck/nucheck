# User and role in Prism Central

[Deutsch](../prism-central-rolle.md) · English

The Health Check and the collector sign in to Prism Central with **one user**. This user needs **read rights** only.

## Recommendation

1. Create a **dedicated service user** (for example `svc_healthcheck`), not the account of a person and not `admin`. A local user is enough; a directory user works just as well.
2. Assign it the built-in role **Prism Viewer** (called **Viewer** in some versions) on all clusters and entities, and in addition the small **extra role for recovery plans** from the next section. If you want to see **all** data you need **Super Admin** (see below). Role names differ by version.
3. Choose a **long, random password** and enter it only in the Health Check or in the collector. It is stored encrypted there and is never shown, never logged and never delivered.
4. If possible, restrict the **sign-in of the account to the address** of the collector or Health Check (firewall or access list in Prism Central).
5. In the interface enter the address of Prism Central, **verify the certificate** (fingerprint or your own CA) and test the connection.

## Which role for which scope

| Scope | Roles of the service user | What you get |
|---|---|---|
| Standard (recommended) | **Prism Viewer** and the **extra role for recovery plans** (together, never the extra role alone) | All checks, except the four security checks per cluster (table below) |
| Prism Viewer only | **Prism Viewer** | Like standard, but test runs of recovery plans are not readable: if no job at all is readable, “Test failover” is “not checkable”; if some are readable, a tested plan can show as “never tested”. The state of real failovers is missing |
| All data | **Super Admin** | Everything, including the four security checks per cluster |

**Extra role for recovery plans** (a role of its own, any name, for example `nucheck-recovery-test`): eight permissions in two groups.

- **Test runs readable** (test failover): `Validate_Recovery_Plan`, `Validate_Recovery_Plan_Config`, `Test_Recovery_Plan`, `Test_Failover_Recovery_Plan_Config`.
- **Real failovers readable** (failover, migrate, witness failover): `Planned_Failover_Recovery_Plan`, `Planned_Failover_Recovery_Plan_Config`, `Unplanned_Failover_Recovery_Plan`, `Unplanned_Failover_Recovery_Plan_Config`. Without them the Health Check sees the test failovers only: the check “Last recovery plan job” then misses failed real failovers and migrations, and “Test failover” cannot name the real failover of a plan.

**Important for security:** Prism Central does not separate reading from triggering for these jobs. The permissions make the jobs readable, but **technically also allow the account to start a test failover, a failover or a migration**. The Health Check and the collector never do that (they only read). If you do not want to carry that risk for the account, use only the first group (then `lastJobStatus` is missing) or leave the extra role out and accept the limitation in the row “Prism Viewer only”. The extra role must be assigned **in addition** to Prism Viewer: a role of its own, even with all read permissions, is rejected for the calls to the clusters.

## Nutanix Files

**Prism Viewer** is sufficient for the checks of Nutanix Files (Files module): file servers, shares, statistics, quotas, directory service and alerts are readable. It is recommended to assign the service user **the role Files Viewer in addition** (on the file servers or all entities). It is not required for reading, but it covers the case that the Files interfaces demand a read permission of their own, depending on version or configuration. No further permissions are needed. A permanent collector collects the file servers of a Prism Central along with the rest; the license at the central instance (number of file servers) decides which of them are evaluated.

## Nutanix Objects

**Prism Viewer alone is not sufficient** for the checks of Nutanix Objects (Objects module): the Objects interface then returns an empty list and refuses access to object stores, buckets and storage backends with 403. The service user needs **the role Objects Viewer in addition** (on the object stores or all entities); object stores, buckets, replication, certificates, storage backends, statistics, version and alerts are then readable. No further permissions are needed, the role changes nothing.

If the role is missing, the connection test shows the object stores of the Prism Central with a warning (“without read access to Objects”), and their checks appear as “not checkable”.

The collector reads the **certificate** of the object store directly on the client address of the object store (first public IP, port 443); the interface names neither issuer nor expiry date. The machine with the collector (or the central instance, with a direct connection) must be able to reach this address. If it cannot, the two certificate checks appear as “not checkable”. Only the certificate is read, no data.

A permanent collector collects the object stores of a Prism Central along with the rest; the license at the central instance (number of object stores) decides which of them are evaluated.

## What is missing with Prism Viewer only

This data comes **only with Super Admin**. With Prism Viewer (also with the extra role) the checks show as “not checkable with Prism Viewer (by design)”, and the “Sources” tab shows a 403 on Prism Element.

**Super Admin is not required in permanent operation:** an inspecting tool should not hold a permanent administrator account per cluster. “Not checkable” is neither “fine” nor a finding and **does not lower the score**. If you need the four checks anyway, you can enter a Super Admin user (see the note below); this is not recommended.

| Check | Data that is missing | What would otherwise be visible |
|---|---|---|
| `sec.directory-ldaps` | Directory services per cluster: name, URL, LDAP or LDAPS | Unencrypted LDAP on a cluster (action required) would stay invisible |
| `sec.directory-secondary` | Directory services per cluster: secondary URL | A missing second server (needs improvement) would stay invisible |
| `sec.local-users` | Local users per cluster: name, active, roles in the cluster | Number of local accounts and accounts with an admin role (information) |
| `sec.client-auth` | Client authentication per cluster: active, CRL, OCSP | Setting of the client authentication (information) |

Why: these calls go through Prism Central to **Prism Element** (v1 and v2.0 of the API). Prism Viewer, Prism Admin, a role of its own with all read permissions, a service account with an API key and Cluster Admin are rejected with 403, only Super Admin gets through. There is no role between Prism Viewer and Super Admin that allows this. The v4 interface of Prism Central delivers for these checks only the data of Prism Central, not that of the clusters.

**Note on Super Admin:** the role may change everything. The collector only reads and changes nothing. In permanent mode the password is stored encrypted. Use Super Admin only as an exception, if you absolutely need the four security checks, with a service user of its own, a long password and a restricted sign-in (see Recommendation, point 4).

## What the user actually needs

Clusters, hosts, VMs, storage, networks, security and data protection settings, user management, certificates and tasks are read. A **list of the areas** is in [gesammelte-daten.md](gesammelte-daten.md).

If the user lacks a right, **nothing breaks**: the affected check shows as “not checkable”, and the “Sources” tab of the Health Check tells which query was not allowed. Over time this shows exactly what the chosen role cannot see.

## A note on `POST`

Some **read** queries of the Nutanix API are technically `POST` calls, for example the lists of the v3 API (`…/vms/list`, `…/groups`). They change nothing. The tool calls no endpoints that create, change or delete configuration. The only exception is the **optional NCC run** (next section).

## Optional: NCC run

With the option “start a fresh NCC run” the tool starts a check on the cluster (takes about 10 to 30 minutes). The minimum role is **Prism Viewer**. Prism Admin and Super Admin may start NCC as well. The run uses the connection user; a separate NCC user is not needed. Without this option the existing NCC results are read.

## When something changes

- **Change the password:** in Prism Central and then enter it again in the interface of the Health Check or of the collector. For a collector in permanent mode under “Connection”.
- **Block or delete the account:** the collector reports an error at the next run and delivers nothing any more. No data is lost.
- **Withdraw access:** block the account in Prism Central. The service provider can then read nothing; data already delivered stays with the service provider (deletion: see [betrieb.md](betrieb.md), “Retention and deletion”).
