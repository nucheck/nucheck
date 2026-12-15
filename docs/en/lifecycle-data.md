# Maintaining lifecycle data (EOL/EOS)

[Deutsch](../lifecycle-data.md) · English

The EOL checks assess whether maintenance and support of a version or hardware are still running:
- `sw.aos.eol`: AOS
- `pc.software.eol`: Prism Central
- `files.health.version-supported`: Nutanix Files (per file server, only with the Files module)
- `objects.health.version-supported`: Nutanix Objects (per object store, only with the Objects module)
- `hw.platform-eol`: hardware platform of the hosts

The data comes from the **end-of-life lists in the Nutanix support portal**. It is **loaded per installation**: automatically from the portal or by CSV upload. It is not shipped with the app, because Nutanix marks it as confidential reference data.

## Automatically from the Nutanix portal (default)

The EOL lists are **public, without a login**. The portal delivers them as JSON via
`https://portal.nutanix.com/api/v1/eol/find?type=<NOS|PC|PLATFORM|FILES|OBJECTS-SERVICE|MOVE|ATLAS_CONTROLLER>`, with the same data as the CSV downloads.

- **Settings → Lifecycle data:**
  - “Update now” loads all lists at once.
  - Automatic updating is set to **weekly** by default; daily or off can be chosen too.
  - The first fetch runs about a minute after the start.
- **Errors:** if a list fails, its previous data is kept. The error is shown in **Settings → Reference data**, with a note to inform the developer (see [reference-data.md](reference-data.md)). That page also describes how the lists are checked: readable data, no strong decrease in entries, at least one readable date.
- **“Latest Version”:** the API does not deliver it. Like the portal, the app forms it per release line (major.minor), e.g. 7.6 → 7.6.0.11.
- **Proxy:** set `HTTPS_PROXY` and, if needed, `NO_PROXY` in the container. Both variables are prepared in `docker-compose.yml`.
- **Note:** the interface is not officially documented. If Nutanix changes it, the fetch fails with an error message. Use the CSV upload then.

## Without internet access: CSV upload

**Prerequisite:** none, the pages can be reached without a login.

| List | Portal page | File name (download) | Used for |
|---|---|---|---|
| AOS | https://portal.nutanix.com/page/documents/eol/list?type=aos | `NOS_EOL_information_list.csv` | check `sw.aos.eol` |
| Prism Central | https://portal.nutanix.com/page/documents/eol/list?type=pc | `PC_EOL_information_list.csv` | check `pc.software.eol` |
| Hardware platforms | https://portal.nutanix.com/page/documents/eol/list?type=platform | `PLATFORM_EOL_information_list.csv` | check `hw.platform-eol` |
| Files | https://portal.nutanix.com/page/documents/eol/list?type=files | `FILES_EOL_information_list.csv` | Check `files.health.version-supported` |
| Objects | https://portal.nutanix.com/page/documents/eol/list?type=objects | `OBJECTS-SERVICE_EOL_information_list.csv` | check `objects.health.version-supported` |
| Move | https://portal.nutanix.com/page/documents/eol/list?type=move | `MOVE_EOL_information_list.csv` | stored |
| Flow Network Controller | https://portal.nutanix.com/page/documents/eol/list?type=atlas_controller | `ATLAS_CONTROLLER_EOL_information_list.csv` | stored |

**How to upload them:**
1. Open Settings → Lifecycle data and click “No internet access? Upload CSV files manually”. Only administrators may upload.
2. Drag the files into the field. You can upload several files at once.
   - The product is recognised by the header row.
   - The data of this product is replaced.

**Applies to both ways:**
- Update health checks that are still in review with **“Re-evaluate”**. Completed health checks stay unchanged.
- For every list the app remembers the source, the time, who loaded it and the number of entries.
- If a list is **older than 90 days**, the app marks it as outdated.

## Assessment

**Versions (AOS, Prism Central):**
1. The app first looks for the exact version.
2. If it is missing, it takes the release line, e.g. `7.6.0.8` → `7.6`.
3. The “Latest Version” of the line appears in the result as an upgrade hint.

| Status | Condition |
|---|---|
| Action required | The end of support (EOSL) has passed. |
| Needs improvement | The end of maintenance (EOM) has been reached, there are no patches any more. |
| OK | Maintenance is running. EOM and EOSL are still shown in the actual value. |
| Info | Nutanix has not published dates yet. |
| Not checkable | The list was not uploaded, or the version or model is not in it. |

**Hardware:**
- The app compares the model of every host with the column “Platform”. Upper/lower case and hyphens do not matter.
- If a model exists with several processor generations, the app derives the generation from the CPU model, e.g. Xeon Gold 62xxR → “Cascade Lake Refresh”.
- If the generation is not clear, the **earliest** end of support applies. The result then says “CPU generation unclear”.
- Hosts whose model is not in the list appear as a note, e.g. uncertified hardware.

## Not included

For AHV, NCC, Foundation and LCM there are no EOL lists of their own. Their version checks continue to run through LCM and the version thresholds in the catalog.
