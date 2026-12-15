# Reference data from the Nutanix portal

[Deutsch](../reference-data.md) · English

Several checks compare the actual values of a customer with data that does **not come from the clusters** but from the Nutanix support portal:

| Reference data | Checks | Description |
|---|---|---|
| **EOL/EOS lists** | `sw.aos.eol`, `pc.software.eol`, `hw.platform-eol` | End of maintenance and support of AOS, Prism Central and hardware. See [lifecycle-data.md](lifecycle-data.md). |
| **Configuration maximums** | `lim.*`, `pc.limits.*` | Limits per product and version, for example hosts per cluster or VMs per Prism Central. |

Both are **loaded per installation** (Settings → Reference data) and not shipped with the app.

## State of the reference data (Settings → Reference data)

The page shows at the top whether all sources are present and readable. Every source has one of four states:

| State | Meaning |
|---|---|
| **OK** | The last fetch or upload succeeded, the data is younger than 90 days. |
| **older than 90 days** | The data is there but has not been updated for a long time. |
| **Error** | The last fetch or upload failed, or the answer could not be read. If data was there before, **it is kept and still used**. The display says so explicitly. |
| **not loaded** | No data has ever been loaded. |

When there is a problem the page shows:
- a message with the affected source, the error text and the time of the last success,
- the note **“Please inform the developer”** with a **diagnostic block** (app version, time, source, error) that you can copy or send by e-mail,
- a banner on all other pages as long as a problem exists.

**An error when loading or reading usually means that Nutanix changed the format in the portal.** That can only be fixed in the program, which is why the developer should be informed.

The contact for the note is configurable: environment variable `HC_SUPPORT_CONTACT` (for example an e-mail address). If it contains an `@`, the button “Send by e-mail” appears as well.

### What happens to the checks when data is missing
Checks that depend on missing or faulty reference data are **“not checkable”**, with the reason and a pointer to the data source. They never wrongly report “OK”. If only a single limit is missing because an old version does not know it, the check names the limit.

## How the data is checked

When fetching, every answer is checked strictly. A violation is an **error**, never “no limits”:

- The answer is valid JSON and not empty.
- Mandatory entries are present (for example “Guest VMs” for Prism Central, “Hosts per cluster” for AHV). If one is missing, the format has changed.
- **EOL lists:** in a list with at least three rows at least one date must be readable.
- **Decrease:** a table or list with fewer than half of the previous entries is **not taken over**, the old data stays and the error is reported.
- An error with one product or version does not affect the others.

Older versions have fewer or differently named entries (for example AHV has no “Powered on VMs per cluster” for AOS 6.5). This counts as a valid state of the data and not as a format error.

## Configuration maximums

### Source
The public interface of the portal (without a login), the same one the page https://portal.nutanix.com/page/documents/configuration-maximum/list uses:

- `GET /api/v1/config_max/products`: products and versions
- `GET /api/v1/config_max/config_maximum?product_name=…&firmware_version=…`: limits of one version

### All products
Platform **and modules** are loaded and stored. There are checks for Files and Objects (by the version of the file server or object store), none for Flow yet, but the data is ready as soon as the module is built. The table of a module version is chosen by the **exact version**: the table “5.3.1” applies to 5.3.1.2, the more specific table first, a table “5.4” to 5.4.0.1. If there is no table for the version, the check names the older table used instead.

| Key | Product in the portal | Used for |
|---|---|---|
| `pc` | Prism Central | checks `pc.limits.*` |
| `aos` | AOS Storage | checks `lim.aos.*` |
| `ahv` | AHV | checks `lim.ahv.*` |
| `dr` | Nutanix Disaster Recovery | check `pc.limits.dr-policy-vms` |
| `drpd` | Disaster Recovery - Protection Domain | no check |
| `files` | Nutanix Files | module, checks `files.capacity.*` |
| `objects` | Nutanix Objects | module, check `objects.capacity.buckets-per-store` |
| `fns` | Flow Network Security | module |
| `fns-ng` | Flow Network Security Next-Gen | module |
| `fvn` | Flow Virtual Networking | module |
| `flow` | FLOW (Flow Controller) | module |

### Loaded products and versions
**Only versions from AOS 6.5** and the matching versions of the other products are loaded:

| Product | Versions |
|---|---|
| AOS Storage, Nutanix Disaster Recovery, DR Protection Domain | from 6.5 |
| Prism Central | from pc.2022.6 and the line pc.7.x |
| AHV | all versions that belong to AOS from 6.5 |
| Files, Objects, Flow products | all versions that were released **after AOS 6.5 appeared (25.07.2022)**. The modules have version numbers of their own, so the date applies here. |

**AHV** delivers the values differently from the other products: they are not directly in the answer but nested per matching AOS version (`compatibility_config` → `AOS` → release). The app therefore queries AHV with `compatible_product=AOS` and assigns the table through the **AOS version of the cluster**.

### Choice of the table
The limits depend on the version (for example 2000 volume groups in AOS 7.5, 4000 in AOS 7.6). Therefore:

- **Cluster:** the table of the AOS release line of the cluster (7.5.1.13 → 7.5), for AHV the matching AHV table.
- **Prism Central:** the table of the PC version (`pc.7.6.0.8` → `pc.7.6`) and in it the section for the **size** (`pc.size`) and kind (`pc.scaleOut`: single instance or scale-out).
- **If the table of the exact version is missing,** the **newest older one** is used and explicitly named in the result (“Limits from table … – none of its own for this version”).
- **Cannot be assigned:** if, for example, a Prism Central size cannot be assigned to a section, the check is “not checkable” with this reason.

### Checks

Assessment in percent of the limit: **ok** below 70 %, **info** from 70 %, **warning** from 80 %, **critical** from 100 %. The thresholds can be overridden per check with the parameters `x_info_from`, `x_warn_from` and `x_crit_from`.

| Check | Comparison | Source |
|---|---|---|
| `lim.ahv.hosts` | hosts per cluster | AHV |
| `lim.ahv.vms-per-cluster` | powered-on VMs per cluster | AHV |
| `lim.ahv.ngt-vms` | VMs with Nutanix Guest Tools per cluster | AHV |
| `lim.ahv.vms-per-host` | powered-on VMs per host (the highest host is named) | AHV |
| `lim.aos.containers` | storage containers per cluster (without internal ones) | AOS Storage |
| `lim.aos.volume-groups` | volume groups per cluster | AOS Storage |
| `pc.limits.vms` | VMs that Prism Central manages | Prism Central |
| `pc.limits.clusters` | registered clusters | Prism Central |
| `pc.limits.nodes` | nodes of all clusters | Prism Central |
| `pc.limits.categories` | user-defined categories | Prism Central |
| `pc.limits.dr-policy-vms` | VMs per protection policy with replication, by kind (async, NearSync, synchronous) | Nutanix DR |

Notes:
- For smaller Prism Central sizes the portal gives two cluster limits (without and with portfolio services such as NCM). The higher one is assessed, the other one is in the result.
- For `pc.limits.dr-policy-vms`, the assignment of the replication kind follows the RPO of the policy (0 = synchronous, up to 15 minutes = NearSync, otherwise async). Several categories of a policy are added up, a VM in two categories counts twice.
- The Prism Central size is delivered by the API as text (`SMALL`, `LARGE`, `EXTRALARGE`). `X-Small` and `X-Large` are derived from the names. If a value does not fit, the check reports “size … cannot be assigned” and does not guess.

## Manual upload (without internet access)

Settings → Reference data → Configuration maximums → “No internet access? Upload CSV files manually”.

1. In the Nutanix portal choose product and version and click “Download CSV”.
2. In the app choose **“What kind of file is this?”** (product) and **“Which version?”**, select the file, upload.

The CSV names neither product nor version, so you choose both. **Several versions of each product** can be stored side by side (one table per product and version, in the database of the app).

- **Choice of version:** the versions come from the **EOL lists** (AOS and Prism Central), from the versions the portal reported at the last fetch and from the tables already loaded. A ✓ marks which version is already loaded (it will be replaced). If a version is missing there is “Enter another version”. Without loaded EOL lists the page points this out.
- **AHV:** AHV has no EOL list. You choose the **AOS version** that the AHV version belongs to (the choice names the assignment, for example “AHV-11.2 (AOS 7.6)”). One AHV table per AOS version.
- **Checks:** the file is checked like a portal download (columns, mandatory entries). Uploading a Prism Central file as “AOS Storage” therefore fails with a clear message. Errors also appear in the status display.
- **Questions:** if the file name names another version than the chosen one (“… 7.6.csv” for 7.5), or the file has fewer than half of the values of the existing table, the app asks before taking it over.
- **Order:** the table loaded last for a version applies. A later portal fetch therefore replaces a manual upload of the same version. Without internet access this does not happen.
- **Removing:** the trash can per table deletes it.

## Updating

- **Automatically:** weekly (adjustable to daily or off). The first fetch runs about a minute after the start. The fetch updates EOL lists and configuration maximums together.
- **Manually:** Settings → Reference data → “Update now” (EOL lists and configuration maximums together) or the button in the card of the configuration maximums (only these). Update health checks that are in review afterwards with “Re-evaluate”.
- **Proxy:** set `HTTPS_PROXY` and `NO_PROXY` for the container, as for the EOL lists.
- **Without internet access:** CSV upload for the EOL lists and for the configuration maximums (see above). Without loaded tables the limit checks are “not checkable”.
