# Fakten-Schema v1

Vertrag zwischen den **Collectors**, die API-Antworten normalisieren, und den **Checks** im Katalog. Container und Mac-App müssen
dieselbe Struktur erzeugen. Die Check-Ausdrücke im Katalog greifen ausschließlich auf diese Felder zu.

## Konventionen
- **Namen:** camelCase.
- **Einheiten:** Bytes (`…Bytes`), Prozent 0–100 (`…Pct`), Millisekunden (`…Ms`), Sekunden (`…Secs`).
- **Zeitpunkte:** ISO-8601-Strings (UTC).
- **Unbekannt bzw. nicht abfragbar:** Das Feld fehlt oder ist `null`, es wird **nie** durch einen Default ersetzt.
  Der Check meldet dann „nicht prüfbar“ statt eines falschen OK.
- **Listen:** Leere Listen sind `[]`. Fehlt eine Liste, war die Quelle nicht lesbar.
- **Herkunft:** Pro Fakt wird separat gespeichert, aus welcher Quelle und Version es stammt (`provenance`, nicht Teil dieses Schemas).

## Normalisierte Werte (verbindlich für Collectors)
Die Collectors übersetzen API-Varianten in diese Werte, damit Checks unabhängig von der API-Version bleiben:

| Feld | Werte | Rohwerte (Beispiele aus der Inventur) |
|---|---|---|
| `network.hostNics[].status` | `"UP"` \| `"DOWN"` | v4 `interfaceStatus` 1/0 |
| `network.vswitches[].bondMode` | `ACTIVE_BACKUP` \| `BALANCE_SLB` \| `BALANCE_TCP` \| `NONE` | v4 networking `bondMode` |
| `hosts[].status` | `"NORMAL"` \| andere Werte unverändert | v4 `nodeStatus` NORMAL, v1 `state` NORMAL |
| `hosts[].maintenance` | `"normal"` = nicht in Wartung | v4 `maintenanceState` |
| `hosts[].metadataStatus` | enthält „normal“ wenn ok | v1 `metadataStoreStatus` kNormalMode |
| `ha.reservationType` | Rohwert | v2 `NoReservations` |
| `security.scma.sshSecurityLevel` | `"DEFAULT"` = nicht gehärtet | v1/v2 |
| `smtp.lastStatus` | `null` = nie getestet, sonst Rohwert (beginnt mit SUCCESS/OK bei Erfolg) | v2 `email_status` |
| `pulse.connectionStatus` | Rohwert (`SUCCESS` = ok, `DISABLED`) | v1 pulse |
| `vms[].powerState` | `"ON"` \| `"OFF"` | v4 vmm |
| Zeitstempel | ISO-8601 UTC | µs-Epoch (v1/v2) werden umgerechnet |
| Prozent | 0–100 | ppm (v4 stats) / 10000 |

## Kontext in Check-Ausdrücken
| Variable | Inhalt |
|---|---|
| `c` | aktueller Cluster (Scope `cluster`) |
| `f` | aktueller File Server (Scope `files`); `c` ist dann der Cluster, auf dem er läuft (kann `null` sein) |
| `pc` | Prism Central (Scope `pc`; bei Scope `cluster` ebenfalls verfügbar, kann `null` sein) |
| `x` | aktuelles Element bei `entities`-Checks |
| `p` | effektive Parameter des Checks (nach Overrides) |
| `env` | Bewertungskontext des Kunden (kein Fakt), z. B. `env.backupSoftware` |
| `now` | Zeitpunkt der Erfassung (ISO) |

**Hilfsfunktionen:** `vmProtection(vm, cluster)` (Schutzschichten: level NONE|LOCAL|ASYNC|NEARSYNC|SYNC, rpoSecs, policies, plans, pds, metro, backup (Nachweis je VM: Recovery Points der Backup-Software), backupDeclared (Backup-Software beim Kunden hinterlegt), paused, replicated = Replikation über Policy oder Legacy-Protection-Domain, policyReplicated = Replikation über eine Policy, nur dafür gibt es Recovery Plans), `protectionText(p)`, `daysSince(iso)`, `daysUntil(iso)`, `verCmp(a, b)` (−1/0/1), `pct(a, b)`, `bytes(n)` (lesbar), `len(x)`, `uniq(list)`, `isEmpty(x)`, `has(obj, "a.b.c")`.

---

## Wurzel
```
schemaVersion: 1
collectedAt: ISO
pc: PrismCentral | null        # null bei einzelnem Prism Element
clusters: [Cluster]
files: [FileServer] | fehlt       # Nutanix Files, je File Server ein Eintrag; nur mit lizenziertem Modul und Platz (fehlt sonst, [] = keiner vorhanden)
```

## Cluster
```
id, name, aosVersion, aosFullVersion, isLts: bool, hypervisor: "AHV"|"ESXi"|"HyperV",
numNodes, redundancyFactor, timezone, upgradeInProgress: bool

ft:                                   # Fault Tolerance / Resilienz
  current, desired: int               # aktuelle / gewünschte FT
  domainAwareness: "NODE"|"BLOCK"|"RACK"
  components: [{ type, domain, failuresTolerable }]   # v2 domain_fault_tolerance_status
  underReplicatedBytes, nonFaultTolerantEntries
ha: { reservationType, failoverEnabled: bool, hostFailuresToTolerate }
rebuildReservation: bool              # v2.0 enable_rebuild_reservation (Legacy-Schalter; ab AOS 7.x durch resiliencyPreference abgelöst)
resiliencyPreference: "Smart"|"High"|…   # v2.0 cluster_resiliency_preference.current_resiliency_preference (AOS 7.x)
highResiliency: bool                  # v2.0 high_resiliency_enabled (AOS 7.6)
rebuildCapacityBytes                  # v1: Kapazität für Rebuild nach Node-Ausfall
degradedNodeMonitoring: bool          # true = aktiv (invertiert aus isDegradedNodeMonitoringDisabled)

network:
  externalIp, fqdn, dataServicesIp
  dnsServers: [str], ntpServers: [str]
  backplaneSegmentation: bool, lldpEnabled: bool
  vswitches: [{ name, bondMode, mtu, hasDeploymentError, hasUpdateInProgress }]
  hostNics:  [{ host, name, isUplink, status, linkSpeedKbps, mtu, switchId, switchPort, driverVersion, firmwareVersion }]
  subnets:   [{ name, vlanId, type, ipamEnabled, ipUsagePct, hasDns }]

smtp:       { configured: bool, server, port, secureMode, fromAddress, lastStatus }
alertEmail: { enabled: bool, recipients: [str], nutanixDefault: bool, digest: bool }
syslog:     { servers: [{ name, address, port, protocol }] }
snmp:       { enabled: bool, v3Only: bool, users: int, traps: int }
pulse:      { enabled: bool, connectionStatus, remoteSupportEnabled: bool, remoteSupportTunnel: bool }
proxy:      { configured: bool }

security:
  lockdown: bool, passwordRemoteLogin: bool,
  sshKeys: int                       # alle autorisierten Keys (v4), auch die internen von Nutanix
  sshKeysUser: int, sshKeysInternal: int   # vom Benutzer hinterlegt (v2.0 cluster/public_keys) / intern (nutanix@…-cvm je CVM, root@phoenix je Host); fehlt, wenn die v2.0-Liste nicht lesbar ist
  defaultPasswordChanged: bool
  systemPasswords: [{ user, systemType, status: "SECURE"|"DEFAULT"|"EXPIRED", expiresAt, hostIp (nur AHV), changedAt (fehlt = laut Prism nie geändert) }]
                    # AHV-Root: Prism kennt nur Änderungen über Prism; ein Passwort per passwd am Host bleibt dort „DEFAULT“. Verlässlich ist NCC default_password_check
  scma:   { aide, banner, highStrengthPassword, kernelMitigations, processorMitigations, fapolicy, coreDumps: bool, sshSecurityLevel, schedule }
  hypervisorScma: { aide, banner, highStrengthPassword, schedule }
  securityProfile
  logForwarding: bool, consentBanner: bool
  secureBootHosts: int, hostCount: int
  stig: { passed, failed, notApplicable, high, medium, low: int,          # high/medium/low = offene Regeln je Severity
          items: [{ ruleId, title, severity: "HIGH"|"MEDIUM"|"LOW", status: "APPLICABLE"|"NEEDS_REVIEW"|"NOT_APPLICABLE" }] }  # APPLICABLE = offen
  cves: { count: int, items: [{ cveIds: [str], software, installedVersion, fixVersions: [str], severity }] }
  dare: { enabled: bool, kmsType, selfEncryptingDrives: bool }
  dataInTransitEncryption: bool
  ipWhitelist: [str]                  # leer = keine Einschränkung; ipRestriction: "NORMAL" | … (v1 cluster securityComplianceConfig.ipRestrictionType)
  nfsWhitelist: [str]
  certificate: { subject, issuer, selfSigned: bool, isNutanixDefault: bool, notAfter, keyAlgorithm, keySize: int, signatureAlgorithm }
  directories: [{ name, url, ldaps: bool, secondaryUrls: [str] }]
  localUsers: [{ username, enabled: bool, roles: [str], lastLogin }]
  clientAuth: { enabled: bool, crl: bool, ocsp: bool }

software:
  ahvVersion, nccVersion, foundationVersion
  lcm: { version, frameworkUpdateAvailable: bool, lastInventory, lastInventoryOk: bool, inventoryIncomplete: bool,
         connectivity (connectivityType der LCM-Konfiguration, z. B. CONNECTED_SITE, DARKSITE_DIRECT_UPLOAD), autoInventory: bool, autoInventorySchedule (nur bei aktivem Auto-Inventory), autoUpdateNcc: bool (Haken „Enable Auto Update for NCC“, je Cluster), https: bool, darkSite: bool, upgradesAvailable: bool,
         uploadedBundles: [{ name, type, sizeBytes, createdAt }] (per Direct Upload gespeicherte Bundles dieses Clusters bzw. Prism Centrals, ohne das Kompatibilitäts-Bundle; leere Liste = keine),
         entities: [{ type, model, version, targetVersion, host, releaseDate }], deprecated: [{ type, version }] }

hosts: [{ name, serial, blockSerial, model, cpuModel, cores, threads, memoryBytes, status, isDegraded: bool,
          maintenance, maintenanceReason, rebootPending: bool, metadataStatus, bootTime, secureBoot: bool,
          biosVersion, bmcVersion, hbaFirmware: [str], gpuDriver, ipmiIp, numVms }]
disks: [{ serial, host, tier, sizeBytes, online: bool, unhealthy: bool, suspectedUnhealthy: bool, underDiagnosis: bool,
          errorInLog: bool, ssdLowEndurance: bool, status }]
containers: [{ name, internal: bool, rf, compression: bool, compressionDelaySecs, onDiskDedup, cacheDedup,
               erasureCode: bool, inlineEc: bool, reservedBytes, advertisedBytes, usedBytes, potentialSavingsPct,
               markedForRemoval: bool, encrypted: bool, nfsWhitelist: [str], nfsWhitelistInherited: bool (Eintrag stammt aus der globalen Whitelist) }]
rf1Enabled: bool

capacity:
  storageCapacityBytes, storageUsedBytes, storageUsedPct
  resilientWarnPct                    # Nutanix Resilient-Capacity-Schwelle
  reservedFreeBytes, overprovisioningCautionPct
  usageWarnPct, usageCritPct          # Cluster-Alert-Schwellen
  runwayDays                          # aiops oder Trend
  cpuAvgPct, cpuPeakPct, memAvgPct, memPeakPct      # 30 Tage
  series: { days: ["YYYY-MM-DD"], cpuAvgPct, cpuMaxPct, memAvgPct, memMaxPct, latReadMs, latWriteMs, storageUsedPct, dataReductionRatio, contentCacheHitPct: [Zahl|null] }   # Tageswerte (30 Tage), gleiche Länge wie days; nur für die optionalen Diagramme
  vcpuToThreadRatio
  memHeadroomAfterLargestNodeBytes    # vom Collector berechnet (N+1)
  latencyReadMs, latencyWriteMs       # Ø 7 Tage
  healthScore                         # Nutanix healthCheckScore
  dataReductionRatio, recycleBinBytes, recycleBinTtlSecs, snapshotReclaimableBytes, contentCacheHitPct
vmEfficiency: { total, bully, constrained, inactive, overprovisioned }

vms: [{ id, name, categoryIds: [str], policyId, powerState: "ON"|"OFF", vcpus, memoryBytes, guestOs, isAgentVm: bool, vmType (Prism Element v1: "kGuestVM", "kPCVM" …; fehlt, wenn die Antwort fehlt; Datenschutz-Checks zählen nur kGuestVM), haPriority,
        ngt: { installed: bool, enabled: bool (in Prism aktiviert; kann fehlen), version, availableVersion, reachable: bool } | null,
        virtioVersion, isoMounted: bool, bootType: "UEFI"|"LEGACY"|"SECURE_BOOT", vtpm: bool,
        protected: bool, protectionType: "RULE_PROTECTED"|"PD_PROTECTED"|"UNPROTECTED", lastRecoveryPoint, rpoSecs,
        thirdPartyBackup: { count, last } (Recovery Points der Backup-Software, Name „third_party_backup_snapshot_…“; count 0 = keine; fehlt, wenn die Recovery Points nicht lesbar waren; zählen nicht zu lastRecoveryPoint),
        replicationStatus: "SYNCED"|"OUT_OF_SYNC"|… (nur synchron replizierte VMs, v3), policyCompliance: "COMPLIANT"|… (v3),
        affinityViolation: bool,
        liveMigratable: bool, cpuPassthrough: bool, vcpuHardPinning: bool, memoryOvercommit: bool,
        lastBoot, updateTime, cpuReadyPct, cpuPeakPct, memUsagePct, swapActivity: bool, swapDays, oldestSnapshot,
        series: { days, cpuReadyPct, memUsagePct, cpuAvgPct, cpuMaxPct } (nur bei den auffälligsten VMs je Cluster: je Kennzahl bis zu 20) }]
volumeGroups: [{ name, attached: bool, chap: bool, external: bool, internal: bool }]   # internal = usageType INTERNAL (von Nutanix oder Integrationen angelegt, z. B. Kubernetes-CSI)
images: [{ name, sizeBytes, inUse: bool }]

alerts: [{ title, severity: "CRITICAL"|"WARNING"|"INFO", createdAt, lastOccurredAt, acknowledged: bool,
           resolved: bool, entity, kbArticles: [str], rootCause }]       # nur ungelöste
ncc: { lastRun, lastRunStarted, runStatus (PASS|WARN|FAIL|…), triggered (vom Health Check gestartet), checks, pass, info, warn, fail, err,
       failed: [{ checkId, name, severity, message, kb, entity }], warnings: [… WARN/ERR], infos: [… INFO], defaultPasswordCheck: "PASS"|"FAIL"|"WARN"|"INFO"|"ERR" (fehlt = der Check war nicht Teil des Laufs, zum Beispiel bei einem Teillauf) }
       # Quelle bevorzugt: echter NCC-Lauf v1 ncc/<taskUuid> (gestarteter oder letzter HealthCheck-Task aus v2.0 tasks/list);
       # Fallback: v1 ncc/run_summary (Health-Zustand der Entitäten, ohne lastRun/Meldungen)
healthChecks: { disabled: [{ id, name }], modified: [{ id, name, param, value, default, by }] }
tasksFailed30d: [{ operation, entity, time, error }]
alertPolicies: int, playbooks: int
licensing: { violations: [str], nonCompliantFeatures: bool }        # PE-Sicht (v1 license)
legacyDr: { remoteSites: [{ name, status, connected: bool (Identität des Remote-Clusters bekannt), latencyUsecs }],
          protectionDomains: [{ name, active: bool, lastSnapshot, remoteSites: [str], vmIds: [str],
                                 metro: { role, status, remoteSite, failureHandling } }] }
```

## PrismCentral
```
name, version, isLts: bool, endOfSupport, size: "SMALL"|"LARGE"|"XLARGE"|…, scaleOut: bool, numNodes, numVms
services: [{ name, status }]                          # MSP/PC-Dienste
compatibility: [{ cluster, aosVersion, compatible: bool }]
software: { lcm }                                     # wie Cluster.software.lcm
pulse: { enabled: bool, connectionStatus }
products: [{ name, enabled: bool }]
registrations: [{ cluster, connected: bool }]
backup: { targets: [{ name, paused: bool, lastSync }] }
network: { dnsServers, ntpServers }, smtp, proxy, alertEmail      # wie Cluster
resources: { cpuPct, memPct, diskPct, series: { days, cpuPct, memPct, diskPct } }   # series: Tageswerte (30 Tage, je Tag der höchste Wert der PC-VMs), nur für die optionalen Diagramme
security: { certificate, systemPasswords, stig, cves, securityProfile, approvalPolicies: int }   # wie Cluster
iam:
  users:       [{ username, type: "LOCAL"|"LDAP"|"SAML", status, lastLogin, forceResetPassword: bool, createdAt }]
  apiKeys:     [{ user, name, status, createdAt, expiresAt, lastUsed }]
  policies:    [{ name, role, isSuperAdmin: bool, principals: [str], systemDefined: bool }]
  directories: [{ name, url, ldaps: bool, secondaryUrls: [str] }]
  samlIdps:    [{ name, signedRequests: bool, certNotAfter }]
licensing:
  licenses:   [{ name, type, category, expiresAt }]
  compliance: [{ service, compliant: bool, enforcement }]
  earliestExpiry, hasViolations: bool, nonCompliantFeatures: bool, trialEnded: bool
dataProtection:
  policies:      [{ id, name, categoryIds: [str], categories: [str], rpoSecs, hasRemote: bool, paused: bool, retentionLocal, retentionRemote,
                    consistency, wormProtected: bool, compressed: bool, encrypted: bool,
                    rules: [{ mode: "LOCAL"|"ASYNC"|"NEARSYNC"|"SYNC", source, target, targetClusters: [str], crossPC: bool,
                              rpoSecs, paused: bool, retentionLocal, retentionRemote, consistency, autoSuspendSecs }] }]
                    # mode: Ziel = Quelle/leer → LOCAL; RPO 0 → SYNC (Metro); < 3600 s → NEARSYNC; sonst ASYNC
  # policies[] und recoveryPlans[] zusätzlich: categoryVmCounts: [int] (PC-weite VM-Anzahl je categoryIds-Eintrag, aus v4 categories associations)
  recoveryPlans: [{ id, name, state, lastTestFailover (letzter erfolgreicher Test), lastJobStatus, lastJobAction, lastJobAt (neuester Job jeder Art), lastTestStatus, lastTestAttempt (neuester Test, auch fehlgeschlagen), lastRealJobAction, lastRealJobAt, lastRealJobStatus (neuester Failover/Migrate; ohne Failover-Rechte nicht lesbar), stages: int, categoryIds: [str], categories: ["key:value"], vmIds: [str],
                    networkMappings: int (Mappings mit Recovery-Netz für jede Availability Zone),
                    primaryLocation: { pc, clusters }, recoveryLocation: { pc, clusters }, witness: { configured: bool, timeoutSecs } }]
                    # Quelle: v3 recovery_plans (verifiziert 19.11.2026 mit Sync/Metro; v4 datapolicies/recovery-plans lieferte 0 Pläne), v4 nur Fallback
flow:     { policies: [{ name, state: "ENFORCE"|"MONITOR"|"SAVE", lastUpdate, hitLog: bool, allowAll: bool }] }
aiops:    { scenarios: int }
categories: { userDefined: int, unused: int }
alerts, ncc, tasksFailed30d                                      # wie Cluster
```

## FileServer
Ein File Server ist eine eigene Einheit (wie ein Cluster), egal ob er eine oder mehrere FSVMs hat. Er zählt einmal gegen die Lizenz.
```
id, name, version (afs_version), clusterId, clusterName, isPcManaged: bool, createdAt

lcm: { version, targetVersion, available (neueste verfügbare Version | null), updateAvailable: bool, inventoryFailed: bool }
                    # LCM-Entität "Core Cluster / File Server" (deviceId = Name des File Servers, clusterExtId = Cluster)
config: { sizeClass, vcpus, memoryBytes, fsvmCount, tiering: bool, metro: bool, compression: bool, dnsDomain, dnsServers: [str], ntpServers: [str],
          virtualIp, clientNetwork, storageNetwork, containerName }   # interne API v4.0.a6; fehlt ganz, wenn sie nicht erreichbar ist
fsvms: [{ id, name, ip, powerState: "ON"|"OFF", vcpus, memoryBytes, cpuPct, memPct (Ø der letzten 2 Stunden), host }]   # id, name, ip, vcpus, memoryBytes aus v4.0.a6; powerState, host, Last aus vmm
dns: [{ fqdn, ptr (Adresse oder Name des PTR-Eintrags), isVerified: bool }]
directory: { domain | null (ohne Domäne), preferredDc, protocol, localDomain, nfsDomain, nfsVersion,
             tls: { enabled: bool, ktls: bool, version } } | null (Verzeichnisdienste nicht lesbar)
partners: [{ name, type, vendor, serverType, address, connectionStatus: "OK"|"NOT_REACHABLE"|"NOT_TESTED" }]   # enthält auch interne Dienste (Tiering-DB, 127.0.0.1)
snapshotSchedules: [{ type: "HOURLY"|"DAILY"|"WEEKLY"|"MONTHLY"|…, maxRetentionCount }]
ransomware: { configured: bool, extensions: [str] }
antivirus: { servers: [{ name, address, connectionStatus }], policies: [{ id, shareId, enabled: bool, scanOnRead: bool, scanOnWrite: bool, blockAccessOnError: bool }],
             infectedFiles: [{ shareId, path, threat, quarantined: bool, scannedAt }] }
notificationPolicies: [{ name, mode: "BLOCK_LIST"|"ALLOW_LIST"|…, extensions: [str], protocols: [str], operations: [str], allShares: bool }]
replication: { policies: [{ id, name, type, status: "ENABLED"|"DISABLED"|"PARTIALLY_ENABLED" }] (nur Richtlinien, die diesen File Server nennen), jobs: [{ policyId, status, startedAt, endedAt, filesFailed }] (jeweils der neueste je Richtlinie),
               pairs: [{ status, peerStatus }] }
tiering: { configurations: int, objectStoreProfiles: int }
recommendations: int
alerts: [{ title, severity, createdAt, lastOccurredAt, acknowledged: bool, kbArticles: [str] }]   # offene Alarme mit sourceEntity.type = file_server und extId = id
stats:  { usedBytes, capacityBytes, usedPct, clusterAvailableBytes, physicalUsedBytes, snapshotBytes, tieredBytes, files, connections,
          latencyReadUs, latencyWriteUs, latencyMetadataUs, iops, throughputBps }
series: { days: ["YYYY-MM-DD"], connections, files, latencyUs: [Zahl|null] }   # nur für die optionalen Diagramme

shares: [{ id, name, protocol: "SMB"|"NFS", secondaryProtocol, type: "STANDARD"|"DISTRIBUTED"|…, workload, state, status, markedForDeletion: bool,
           path, readOnly: bool, maxSizeBytes (0 = ohne Limit), compression: bool, previousVersions: bool, longNames: bool,
           worm: { type: "SHARE_LEVEL"|…, retentionSecs, cooloffSecs, compliance: bool, legalHold: bool } | null (kein WORM: `wormSpec` fehlt in der Antwort),
           smb: { abe: bool, ca: bool, encryption: bool, aclEntries: int, everyoneFull: bool } | null (nur SMB; Namen und SIDs der Berechtigten werden nicht übernommen),
           nfs: { access, squash, auth, tls, v4Acl: bool, anonymousUid, anonymousGid } | null (nur NFS),
           usedBytes, physicalUsedBytes, snapshotBytes, tieredBytes, files, usedPct (nur mit Limit, sonst fehlt),
           snapshots: { count, newest, oldest, totalBytes, reclaimableBytes },
           quotas: { defaultBytes (0 = ohne Limit), defaultEnforcement, entries: [{ principalType, sizeBytes, enforcement: "SOFT"|"HARD" }] } | null (nicht lesbar) }]
```
**Statistikwerte:** Die Statistik-API liefert Reihen im Fünf-Minuten-Raster, der Speicher aber nur alle zehn Minuten; der Wert dazwischen ist `-1` (nicht geliefert). Der Collector fragt ein Fenster von 2 Stunden ab und nimmt je Kennzahl den **neuesten Wert ≥ 0**. Gibt es keinen, fehlt der Fakt („nicht prüfbar“), er wird nie zu 0.
**Kapazität:** `capacityBytes` ist die Größe des File Servers selbst (v4.0.a6 `sizeGiBytes`; ohne diese Quelle `fsUsedSpaceBytes` + `freeSpaceBytes`), `usedBytes` der belegte Teil (`fsUsedSpaceBytes`) und `usedPct` daraus. `clusterAvailableBytes` ist `totalAvailableSpaceBytes` (Platz des Clusters, kein Füllstand des File Servers).
**Quotas:** `entries` enthält nur Einträge, die nicht `_default` heißen; der Standardeintrag steht in `defaultBytes` und `defaultEnforcement`.
**Platzhalter:** Fehlt ein Teil (zum Beispiel `antivirus` ohne Antivirus-Server), ist er `[]` bzw. `{ servers: [], … }`, wenn die Quelle lesbar war, und fehlt ganz, wenn sie nicht lesbar war.
