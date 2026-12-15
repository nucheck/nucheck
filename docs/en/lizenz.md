# License and scope

[Deutsch](../lizenz.md) · English

The health check can be used without a license for **one Prism Central and one Prism Element**. A license names the allowed number and unlocks additional modules. The license is checked **offline**: the license code is signed and verified in the container against a built-in key. There is no connection to the vendor and no telemetry.

## 1. What is included without a license

| Feature | Without a license | With a license |
|---|---|---|
| Checks for Prism Central and Prism Element | included | included |
| Prism Central | one | the number the license names, in steps of one, or unlimited |
| Prism Element (a monitored cluster) | one | the number the license names, in steps of one, or unlimited |
| Additional modules Flow, Files, Objects | not included | the modules the license names, each one separately |
| File servers (Nutanix Files, Files module) | none | the number the license names, in steps of one, or unlimited; always unlimited with a service provider license |
| Object stores (Nutanix Objects, Objects module) | none | the number the license names, in steps of one, or unlimited; always unlimited with a service provider license |
| Service provider mode (several customers, receiver for collectors) | not available | with a service provider license, unlimited there and with all modules |

A **Prism Element** is a monitored cluster, whether it is registered at a Prism Central or connected on its own. The Prism Central itself does not count as a Prism Element. The additional modules do **not** change the number of Prism Centrals and Prism Elements: a license with modules only leaves it at one Prism Central and one Prism Element.

A **file server** is a Nutanix Files server of a Prism Central, however many file server VMs it has, and counts once. The Files module has **no free place**: the license names the number of file servers together with the module. Without the module or without a number no file server is evaluated or shown, not even without a license.

An **object store** is a Nutanix Objects store of a Prism Central, however many worker VMs it has, and counts once. The Objects module follows the same rules as Files: the license names the number of object stores together with the module, there is no free place, and without the module or without a number no object store is evaluated or shown.

The checks of a module without a license are **not executed**. They appear neither in the results nor in the report.

## 2. Entering a license

The license code (`NTXHC1.…`) is entered in the interface under *Settings → License*. The scope (connected and allowed) and the expiry date are shown there as well. Alternatively it can be set at start with the variable `HC_LICENSE`, for example in the `.env` file of the container:

```sh
HC_LICENSE=NTXHC1.…
```

The vendor issues the license. It names the licensee, the number of Prism Centrals and Prism Elements, the modules and optionally an expiry date. Example: one Prism Central with three Prism Elements, plus the Files module.

## 3. More clusters than allowed Prism Elements

A Prism Central can manage several clusters. The health check monitors as many of them as Prism Elements are allowed (one without a license). After the connection test the first clusters stay on and the others are off. You can choose which clusters are monitored: switch an active one off, then another one can be switched on. The Prism Central itself is always included.

A single Prism Element is an environment with exactly one cluster and counts as one Prism Element.

File servers behave the same way: after the connection test the first file servers stay on, as many as the license allows, and the others are off. Switch an active one off, then another one can be switched on. New places from a license with a higher number do not switch file servers on by themselves. Object stores behave the same way.

## 4. When the license runs out

- The scope without a license applies again. Existing results and reports stay readable.
- If more is connected than allowed, **new runs do not start** until it fits again or the license has been renewed. Nothing is deleted.
- Checks of modules that are no longer licensed are not executed in new runs. Older results are kept.
- In service provider mode the number is never limited. If the service provider license runs out, the receiver accepts no more deliveries (the collectors buffer and deliver after the renewal), and new customers cannot be created.

## 5. Terms of use

Without a license anyone may use the software for their own organization, privately or in their own company. Services for third parties, for example health checks for customers, count as commercial use and need the service provider license. Passing it on, selling, renting and modifying it are not permitted. The container images may be mirrored unchanged to your own registries for your own use. The full text is in the file `LICENSE.md` in the repository and in the application (sidebar “License”, sign-in page, Settings → About, in the collector in the footer). At the first sign-in an administrator confirms the terms of use, and again when the text changes. The collector asks once per browser. Anyone who does not want to answer the prompt in the interface sets `HC_ACCEPT_TERMS=true` (the operator then accepts by configuration). The licenses of the included third-party components are in `THIRD-PARTY-NOTICES.md` and in the image under `/licenses`.
