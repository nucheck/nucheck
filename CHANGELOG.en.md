# Changes

[Deutsch](CHANGELOG.md) · English

The changes per version, newest first. They match the texts of the release pages.

## 0.1.17

**Fixed**
- Statistics requests to Prism Central: Prism Central limits requests and answers heavy statistics requests partly after about 30 seconds with an error or an empty reply. The result was “not checkable” for CPU, RAM and storage usage, latency, storage runway, RAM headroom, CPU ready and the load of the Prism Central VM. Statistics requests now run one after another, the VM statistics are requested per metric, and an empty reply without data is repeated. If a single metric is missing, the others are kept.
- Load of the Prism Central VM (CPU, memory, storage): if the values are missing, the result says “Value not available” instead of a script error message.
- Duplicate VLAN subnets: the same VLAN ID once managed (with IP address management) and once unmanaged is no longer counted as a duplicate. Two or more managed or two or more unmanaged subnets with the same VLAN ID on the same vSwitch are reported; the finding names the kind.

**Changed**
- “Sources” tab: error messages of the API requests are stored in full (they were cut after 200 characters) and can be expanded with the arrow next to the message.

**Notes**
- A run takes a little longer in large environments, because the statistics requests no longer run at the same time.

## 0.1.16

**New**
- Files, Smart Tiering: two new checks. “Tiering target without certificate verification” reports targets for which certificate verification is turned off. “Shares without tiering” shows shares that are not part of the tiering configuration (information). Keys and address of the target are not collected.
- New module **Objects**: the health check evaluates Nutanix Objects stores (state, worker VMs and their load, update, certificate, storage backend, buckets with versioning, replication, static website, CORS, NFS access and object lock). 22 checks in four categories (with end of maintenance and support from the EOL list and the number of buckets against the configuration maximums of the version of the object store); the checks per bucket can be excluded per bucket. Each object store counts once against the license (Objects module and number). The user in Prism Central needs the role Objects Viewer in addition to Prism Viewer; if it is missing, the connection test warns. The certificate is read directly on the object store, which must be reachable from the machine of the health check or collector.
- License check per cluster: three new checks show which cluster runs without a license, which assigned license has expired or will expire soon, and whether the license quantity covers the cluster (capacity violation as reported by Nutanix). They are based on the license assignment per cluster at Prism Central. A check of the NUS license is added: the used capacity of Files and Objects together is compared with the licensed TiB (warning from 90 %, above that a license violation), together with the report of Nutanix.

**Fixed**
- Configuration maximums for Files and Objects: the table is chosen by the exact version (the table “5.3.1” for 5.3.1.2 instead of the table “5.3”); if there is no table for the version, the check names the one used instead.
- Files, checks “shares per file server” and “connections per FSVM”: the limits of the table depend on the size of the FSVMs (vCPUs and memory) and the kind of share. The checks used to pick any matching value, a different one from run to run. Now the limit of the size of the FSVMs applies, for standard shares as the sum of the FSVMs, for distributed shares the limit per file server.
- License list: if the license API of Prism Central reports no license although some are installed, the collector reads them from the license view of Prism Central. The check of the license expiry at Prism Central was therefore “not checkable” in such environments.
- Recovery plan jobs: if Prism Central delivers the jobs only through the v4 interface, a successful test failover did not count, because it reports success as “SUCCEEDED” instead of “COMPLETED”. Both spellings now count as success.

**Changed**
- Reference data: in the EOL/EOS lists Files and Objects no longer carry the note “for later modules”, because the checks of both modules evaluate the lists. In the product field of the configuration maximums the group is called “Add-on modules” instead of “Modules (for later)”. Move and Flow Network Controller keep the note as long as no check uses the list.
- Files, check “Tiering target reachable”: it is now called “Tiering service reachable”. It checks the partner server, that is the tiering service of the file server, and not the object store as the target; title, description and recommendation say so.
- The manual check “Immutable snapshots (WORM)” is removed: WORM cannot be turned on for recovery points of the protection policies, and the check had no data it could evaluate.
- Documentation: for Files the role Files Viewer is recommended in addition to Prism Viewer (not required); Objects needs the role Objects Viewer in addition.

**Notes**
- Only a collector of this version or newer collects object stores; older collectors keep delivering, without object stores.
- Licenses with the Objects module name a number of object stores; without a number the module has no place (the Systemhaus license is unlimited). A central instance before this version does not evaluate them.

## 0.1.15

**New**
- License, unlimited numbers: a customer license can name the number of Prism Centrals, Prism Elements and file servers each on its own as “unlimited”. The receiver evaluates it without a limit; the display under Settings → License and when creating an environment shows “unlimited”.

**Notes**
- A receiver from before this version reads an unlimited number as the scope without a license (one Prism Central, one Prism Element) and, for Files, as no place. Update the receiver to this version before using licenses with unlimited numbers.

## 0.1.14

**New**
- Collector, update check: a newer version appears as a pop-up “New version available”, once per login and version. The collector checks at every login and still once a day, asking the public list of releases (GitHub) itself, without any information about the installation.
- Collector, “Check for updates”: after login the footer leads to a dialog that asks for a new version at once and shows the last check. The check can also be switched on and off there.
- Collector versions (service provider): the new page “Collector versions” shows per customer the version of every collector and whether it is older than the receiver. Filters for customer, version and state, search, “CSV” and “Copy” (including the contact) for writing to the customers.
- Older collectors: the health check of a delivery from an older collector shows the notice “Older collector” with what is missing (Nutanix Files, backup evidence per VM, history charts). Checks whose data the collector does not deliver yet show as “not checkable” with “Not delivered by the collector (collector v0.1.12, needs v0.1.13 or later)” instead of “not applicable”.
- Collector, deliveries: the summary line counts the collected systems (“1× Prism Central, 3× Prism Element, 1× Files”). In the expanded table of contents Files shows the version, the note NUS and the number of file server VMs (“Files 5.4.0.1 · NUS · 1 FSVM”), like version, hypervisor and nodes for Prism Element.

**Changed**
- The collector no longer takes the newest version from the receiver but asks itself. The update card and the blue notice on the start page are gone. “Update required” (minimum version of the receiver) stays as it was.
- Display “1 Node” instead of “1 Nodes”.

**Notes**
- Older collector versions keep delivering to a newer receiver; only what a newer version collects is missing. It is recommended to keep the collector up to date automatically (see the operating guide of the collector).
- `HC_UPDATE_CHECK=off` still switches the collector's check off for good. The health check (receiver) is unchanged.

## 0.1.13

**New**
- Nutanix Files (module “files”): the file server is checked as a system of its own, with 42 checks on health (FSVMs, alerts, DNS, version and end of support, partner servers), data protection (snapshots, replication, previous versions), security (virus scan, ransomware protection, NFS and SMB settings, permissions, WORM, directory service) and capacity (fill level, quotas, shares, latency). The file servers of an environment are discovered and can be switched on and off individually. The collector collects them too, and the receiver enforces the license on import. Result view, export and report show the file server as a system of its own (a table of its own in the report).
- License: the module “files” also needs a number of licensed file servers; the Systemhaus license contains the module without limit. When the number is exceeded the oldest file server stays active.
- Exclusions for single results: for 60 checks with several results (VMs, shares, accounts, networks, rules, CVEs and more) single entries can be left out of the check, in the result by tick box or in the window “Adjust parameters & rules” as a table. A reason is required. The exclusion applies to the cluster or file server, the environment, the customer or globally. Excluded entries count neither as a deviation nor in the total, are visible in the result under “Excluded” (with the reason, removable) and appear in the report in the chapter “Exclusions from checks”.
- Backup evidence: recovery points of a backup software (name “third_party_backup_snapshot_…”) count per VM as evidence of a backup. New is the check “Backup freshness (backup software)” with a limit of 8 days (adjustable); only guest VMs are rated. VMs with a backup count as protected in “VMs without any protection” and “VMs without a copy outside the cluster”.
- Lists of affected objects first show five entries; “Show all” opens the whole list for scrolling.
- The texts of the Files checks give the result as a sentence (“3 of 3 FSVMs powered on”) instead of “0 of 3”.

**Changed**
- “VMs without any protection” and “VMs without a copy outside the cluster” stay informational only if a backup software is recorded for the customer but no recovery points of it can be found in the cluster. If the evidence is found, VMs without a backup are a finding.
- Recovery points of a backup software no longer count as recovery points of the Nutanix protection (age, RPO).
- The collector takes no names of users, groups or service accounts from Files.
- Existing exclusion lists without a reason stay effective, show “no reason recorded” and can only be saved again with a reason.

**Notes**
- Some Files checks are marked “not yet verified with customer data”.
- A read role is enough for the file servers; notes on the permissions are in the documentation.

## 0.1.12

**New**
- History charts: for checks on CPU, memory, storage usage, latency, data reduction, content cache, the load of the Prism Central VM and some VM values, the details can show the daily values of the last 30 days as a chart, with lines for warning and critical. The chart is off by default (“Show history” and “Hide”), and the browser remembers the choice. For VM checks up to five VMs with the highest values appear. Runs from older versions and imports have no history, the section is missing there.
- Categories: the bars can be switched between “Traffic light” (colour by score) and “Distribution” (shares of critical, warning, information and grey like the main bar).
- Connection test: on success the result is collapsed and shows only a summary (for example “14 of 14 APIs reachable”). APIs with problems always stay visible at the top.

**Changed**
- The dedicated NCC user is gone. The NCC run always uses the connection user; the role Prism Viewer is enough, and the results match those with Super Admin. NCC users stored so far are deleted, including their passwords, when updating; NCC then runs as the connection user.
- The collection stores additional daily series for the charts (about 4 KB per cluster, plus up to 20 VMs per metric and cluster). The collector delivers them as well.

**Notes**
- Some environments show only the current value for data reduction; no chart appears there.

## 0.1.11

**Changed**
- Collector in permanent mode: the collector remembers the acceptance of the terms of use. A signed-in user confirms them once per installation, and further browsers and sessions do not ask again. If the terms change, the collector asks again. In one-off mode it still asks once per browser, and `HC_ACCEPT_TERMS=true` still skips the prompt.
- Documentation: operation is split into two documents, “Operating the health check” and “Operating the collector”. The variable tables have a new column “Applies to”.

**Notes**
- The central instance and the collectors can be updated independently of each other. You update by pulling the image again and restarting, the data stays in the volume.

## 0.1.10

**New**
- Update notice: the health check asks the public list of releases (GitHub, project `nucheck/nucheck`) for the newest version once a day. If it is newer, administrators see “Update available” in the sidebar with a link to the release page. Under Settings → About you find the newest version, the time of the last check and the “Check now” button. Nothing is updated automatically, and the request contains no information about the installation.
- Switching off: the box “Ask for new versions” under Settings → About (administrator) or on the start page of the collector; `HC_UPDATE_CHECK=off` switches the request off for good. Without internet access the notice stays quiet.
- Receiver and collector: the receiver announces its own version as the newest to the collectors, and the collector list shows “update available” for older collectors. A collector registered at a receiver asks nobody else; without registration the permanent collector asks itself. The one-off collector never asks.

**Changed**
- Dependencies of the interface updated.

## 0.1.9

**Changed**
- `HC_ACCEPT_TERMS=true` now also applies to the collector (one-off and permanent mode): the interface then does not ask for the terms of use. Until now the variable only worked in the health check.
- The images name the terms of use as their license.

## 0.1.8

**New**
- **Terms of use and third-party licenses in the application:** Health check and collector show them under “License” (sidebar, sign-in page, Settings → About, collector footer), in German and English. The texts are also available as `LICENSE.md` and `THIRD-PARTY-NOTICES.md` in the repository and in the images under `/licenses`.
- **Acceptance at the first sign-in:** An administrator confirms the terms of use once per installation, and again when the text changes. The collector asks once per browser. With `HC_ACCEPT_TERMS=true` the operator accepts by configuration (for automated installations).
- **Author notice** “© 2026 nucheck” in the health check and the collector.

**Clarified**
- Without a license anyone may use the software for their own organization. Services for third parties, for example health checks for customers, need the service provider license. Passing it on, selling and modifying it is not permitted.

**Notes**
- After the update the prompt for the terms of use appears at the first sign-in. It affects only the interface: the deliveries of the collectors continue.
- The central and the collectors can be updated independently of each other.

## 0.1.7

Catalog `2026.11.28` (207 checks).

- **Adjust checks in the result:** In the result, “Adjust parameters & rules …” opens the same window as the check catalog, with the current cluster, environment and customer already selected.
- **Exclude VMs from the NGT check** (`vm.ngt`): The affected objects show a checkbox per VM. The exception applies per cluster (default) or more broadly.
- **Internal volume groups** (created by Nutanix or integrations such as Kubernetes CSI) no longer count in `vm.unattached-vgs` and `vm.iscsi-no-chap`.
- **Collector:** The list of deliveries can be collapsed from more than 5 entries. “Next collection” shows exactly the time set in the schedule.
- Note: Whether a volume group is internal is reported by the collector. Raise the central and the collectors to `0.1.7`.

## 0.1.0 to 0.1.6

Summary of versions `0.1.0` to `0.1.6`.

### Health check
- Check catalog with runs, scoring, comparison between runs and PDF or Markdown report. Interface, help and reports in German and English.
- The version is shown at the bottom left of the sidebar and under Settings → About.
- Catalog review (`2026.11.24`): All checks were reviewed individually against a test environment; the catalog has 207 checks.
  - **New:** default password of the Prism Central accounts (critical), last job of a recovery plan (test, failover, migration).
  - **Changed:** VM checks count only guest VMs. For CPU and RAM the 30-day average decides on “critical”, a peak alone is at most a warning. Checks without statistics report “no data” instead of “ok”. Values explain what was counted.
  - **Removed:** duplicate license checks and two outdated checks.
- Four security checks per cluster (LDAPS, secondary directory, local users, client authentication) need the Super Admin role. With Prism Viewer they appear as “not checkable” (intended).
- LCM per cluster: update source (Nutanix portal, dark site, web server), auto inventory and NCC auto update.

### Collector
- One-time or permanent mode on a schedule, delivery encrypted and signed, registration with a connection code.
- Setup page `/setup` (bilingual, no sign-in): recommended roles for the connection user in Prism Central.
- The version is shown in the footer.
- **Fixed:** minimum pause of 5 minutes between heartbeats, VirtIO version and last start, VM statistics (CPU ready, RAM) in larger environments, LCM updates with status `RECOMMENDED`, user groups in authorization policies, NFS whitelist, IP whitelist, NGT “installed” instead of “activated”.

### Documentation and operation
- Feature overview for users, guide to the user and role in Prism Central, deployment guide.
- Images for `amd64` and `arm64`.
