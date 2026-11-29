# Changes

[Deutsch](CHANGELOG.md) · English

The main changes per version, newest first. Versions `0.1.0` to `0.1.6` are summarized here.

## 0.1.7

Catalog `2026.11.28` (207 checks).

- **Adjust checks in the result:** In the result, “Adjust parameters & rules …” opens the same window as the check catalog, with the current cluster, environment and customer already selected.
- **Exclude VMs from the NGT check** (`vm.ngt`): The affected objects show a checkbox per VM. The exception applies per cluster (default) or more broadly.
- **Internal volume groups** (created by Nutanix or integrations such as Kubernetes CSI) no longer count in `vm.unattached-vgs` and `vm.iscsi-no-chap`.
- **Collector:** The list of deliveries can be collapsed from more than 5 entries. “Next collection” shows exactly the time set in the schedule.
- Note: Whether a volume group is internal is reported by the collector. Raise the central and the collectors to `0.1.7`.

## 0.1.0 to 0.1.6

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
