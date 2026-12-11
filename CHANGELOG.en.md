# Changes

[Deutsch](CHANGELOG.md) · English

The changes per version, newest first. They match the texts of the release pages.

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
