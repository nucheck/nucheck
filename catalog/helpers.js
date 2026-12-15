// Hilfsfunktionen für Check-Ausdrücke. Wird von Container (goja) und Mac-App (JavaScriptCore)
// identisch geladen. Nur ES5.1 verwenden (keine Arrow-Functions, kein let/const).
// Erwartet die globalen Variablen `now` (ISO-Zeitstempel der Erfassung) und `lang` ("de" | "en").
//
// Zweisprachigkeit: Jede Auswertung läuft einmal mit lang = "de" und einmal mit lang = "en". Texte, die ein
// Check erzeugt (Werte, Begründungen, Bezeichnungen betroffener Objekte), werden mit tr(de, en) gebaut –
// nie als nackter deutscher Text. Ein Test (i18n_test.go) findet deutsche Literale außerhalb von tr().

// Text in der Sprache der aktuellen Auswertung.
function tr(de, en) { return lang === "en" ? en : de; }

function _t(iso) { var t = Date.parse(iso); return isNaN(t) ? null : t; }

// Tage seit einem Zeitpunkt (null, wenn unbekannt).
function daysSince(iso) {
  if (iso === null || iso === undefined || iso === "") return null;
  var a = _t(now), b = _t(iso);
  return (a === null || b === null) ? null : Math.floor((a - b) / 86400000);
}

// Tage bis zu einem Zeitpunkt (negativ = bereits vorbei; null, wenn unbekannt).
function daysUntil(iso) {
  var d = daysSince(iso);
  return d === null ? null : -d;
}

// Versionsvergleich: -1 (a<b), 0, 1. Nicht-numerische Teile werden ignoriert ("el9-7.6.0.8" → 7.6.0.8).
function verCmp(a, b) {
  function parts(v) {
    var m = String(v === null || v === undefined ? "" : v).match(/\d+(\.\d+)*/);
    return m ? m[0].split(".").map(Number) : [];
  }
  var x = parts(a), y = parts(b), n = Math.max(x.length, y.length);
  for (var i = 0; i < n; i++) {
    var p = x[i] || 0, q = y[i] || 0;
    if (p < q) return -1;
    if (p > q) return 1;
  }
  return 0;
}

// Prozent a von b (gerundet auf 1 Nachkommastelle; null bei b = 0/unbekannt).
function pct(a, b) {
  if (a === null || a === undefined || !b) return null;
  return Math.round(a / b * 1000) / 10;
}

// Lesbare Bytes (binär, 1 KiB = 1024).
function bytes(n) {
  if (n === null || n === undefined) return "–";
  var u = ["B", "KiB", "MiB", "GiB", "TiB", "PiB"], i = 0;
  while (Math.abs(n) >= 1024 && i < u.length - 1) { n = n / 1024; i++; }
  return (i === 0 ? n : n.toFixed(1)) + " " + u[i];
}

// len(): null, wenn die Liste fehlt (Quelle nicht lesbar) → Check wird „nicht prüfbar“ statt fälschlich 0.
function len(x) { return (x === null || x === undefined) ? null : (x.length === undefined ? Object.keys(x).length : x.length); }
function isEmpty(x) { return len(x) === 0; }

function uniq(list) {
  var seen = {}, out = [];
  for (var i = 0; i < (len(list) || 0); i++) {
    var k = JSON.stringify(list[i]);
    if (!seen[k]) { seen[k] = true; out.push(list[i]); }
  }
  return out;
}

// has(obj, "a.b.c"): true, wenn der Pfad existiert und nicht null ist.
function has(obj, path) {
  var cur = obj, p = String(path).split(".");
  for (var i = 0; i < p.length; i++) {
    if (cur === null || cur === undefined) return false;
    cur = cur[p[i]];
  }
  return cur !== null && cur !== undefined;
}

// Liste lesbar verbinden (max. n Einträge).
function join(list, n) {
  if (!list) return "–";
  var l = n ? list.slice(0, n) : list;
  return l.join(", ") + (n && list.length > n ? " … (+" + (list.length - n) + ")" : "");
}

// Verfügbare LCM-Updates eines Clusters oder von Prism Central (l = lcm der Fakten): Status mit der Liste der
// Komponenten "Name Version → neue Version" (doppelte Einträge zusammengefasst). Ohne Status: nicht prüfbar.
function lcmUpdatesStatus(l) {
  if (!l || l.upgradesAvailable === undefined || l.upgradesAvailable === null) return { status: "unknown", reason: tr("LCM-Status nicht verfügbar", "LCM status not available") };
  var seen = {}, list = [];
  (l.entities || []).filter(function (e) { return e.available; }).forEach(function (e) {
    var k = (e.model || e.type) + " " + e.version + " → " + e.available;
    if (!seen[k]) { seen[k] = true; list.push(k); }
  });
  if (!l.upgradesAvailable && !list.length) return { status: "ok", value: tr("keine", "none") };
  return { status: "warn", value: list.length ? list.length + tr(" Komponente(n): ", " component(s): ") + join(list, 5) : tr("ja", "yes"), affected: list };
}

// ---------------------------------------------------------------- Data Protection
// Schutzstufen in aufsteigender Reihenfolge.
var PROTECTION_LEVELS = ["NONE", "LOCAL", "ASYNC", "NEARSYNC", "SYNC"];
// Die Texte hängen von der Sprache der Auswertung ab: Eigenschaften mit Getter statt fester Werte.
var PROTECTION_LABEL = {};
(function () {
  function def(k, text) { Object.defineProperty(PROTECTION_LABEL, k, { get: text, enumerable: true }); }
  def("NONE", function () { return tr("kein Schutz", "no protection"); });
  def("LOCAL", function () { return tr("nur lokale Snapshots", "local snapshots only"); });
  def("ASYNC", function () { return "Async"; });
  def("NEARSYNC", function () { return "NearSync"; });
  def("SYNC", function () { return "Sync/Metro"; });
})();

function _set(list) { var s = {}; for (var i = 0; i < len(list || []); i++) s[list[i]] = true; return s; }
function _better(a, b) { return PROTECTION_LEVELS.indexOf(a) >= PROTECTION_LEVELS.indexOf(b) ? a : b; }

// Backup-Nachweis: Recovery Points der Backup-Software (Name „third_party_backup_snapshot_…“) an der VM.
function vmHasBackup(vm) { return !!(vm && vm.thirdPartyBackup && vm.thirdPartyBackup.count > 0); }
// Hinterlässt die Backup-Software im Cluster überhaupt Spuren? Nur dann lässt sich „VM ohne Backup“ beurteilen.
function backupMarks(cl) { return guestVms(cl).some(vmHasBackup); }

// vmProtection(vm, cluster): Schutzschichten einer VM aus der Kette
//   VM ─Kategorien/Policy-ID─► Protection Policies (Regeln: LOCAL/ASYNC/NEARSYNC/SYNC)
//   VM ─Kategorien/VM-ID────► Recovery Plans
//   VM ─VM-ID───────────────► Legacy Protection Domains (Remote Sites, Metro)
//   Backup: Nachweis je VM (Recovery Points der Backup-Software, vm.thirdPartyBackup); env.backupSoftware ist nur die Angabe des Kunden
// Liefert null, wenn weder Policy- noch PD-Daten vorliegen (→ Check „nicht prüfbar“).
function vmProtection(vm, cl) {
  var dp = pc ? pc.dataProtection : null;
  var pds = cl && cl.legacyDr ? cl.legacyDr.protectionDomains : null;
  var havePolicies = !!(dp && dp.policies);
  if (!havePolicies && !pds && vm.protectionType === undefined && vm.protected === undefined) return null;
  var cats = _set(vm.categoryIds);
  // replicated: an Replikation irgendwie beteiligt (Policy oder Legacy-Protection-Domain);
  // policyReplicated: die Replikation kommt von einer Protection Policy (nur dafür gibt es Recovery Plans)
  var r = { level: "NONE", rpoSecs: null, policies: [], plans: [], pds: [], paused: false, metro: false,
            backup: vmHasBackup(vm), backupDeclared: !!(typeof env !== "undefined" && env && env.backupSoftware), replicated: false, policyReplicated: false, known: havePolicies || !!pds };
  if (havePolicies) {
    dp.policies.forEach(function (p) {
      var byCat = (p.categoryIds || []).some(function (c) { return cats[c]; });
      if (!byCat && !(vm.policyId && vm.policyId === p.id)) return;
      r.policies.push(p.name);
      (p.rules || []).forEach(function (rule) {
        r.level = _better(rule.mode, r.level);
        if (rule.mode !== "LOCAL") {
          r.replicated = true;
          r.policyReplicated = true;
          if (rule.rpoSecs !== undefined && rule.rpoSecs !== null && (r.rpoSecs === null || rule.rpoSecs < r.rpoSecs)) r.rpoSecs = rule.rpoSecs;
        }
        if (rule.paused) r.paused = true;
      });
      if (!len(p.rules)) r.level = _better(p.hasRemote ? "ASYNC" : "LOCAL", r.level);
    });
  }
  if (r.level === "NONE" && (vm.protectionType === "RULE_PROTECTED" || vm.protected === true)) r.level = "LOCAL";
  if (pds) {
    pds.forEach(function (pd) {
      if (!pd.vmIds || pd.vmIds.indexOf(vm.id) < 0) return;
      r.pds.push(pd.name);
      if (pd.metro && pd.metro.status) { r.metro = true; r.level = _better("SYNC", r.level); r.replicated = true; }
      else if (len(pd.remoteSites) > 0) { r.level = _better("ASYNC", r.level); r.replicated = true; }
      else r.level = _better("LOCAL", r.level);
    });
  }
  if (dp && dp.recoveryPlans) {
    dp.recoveryPlans.forEach(function (rp) {
      var byCat = (rp.categoryIds || []).some(function (c) { return cats[c]; });
      if (byCat || (rp.vmIds && rp.vmIds.indexOf(vm.id) >= 0)) r.plans.push(rp.name);
    });
  }
  return r;
}

// Kurzbeschreibung für Labels, z. B. "NearSync (RPO 15 min), Recovery Plan: RP-Prod"
function protectionText(p) {
  if (!p) return tr("unbekannt", "unknown");
  var t = PROTECTION_LABEL[p.level] + (p.rpoSecs !== null && p.level !== "LOCAL" && p.level !== "SYNC" ? " (RPO " + Math.round(p.rpoSecs / 60) + " min)" : "");
  if (p.plans.length) t += tr(", Recovery Plan: ", ", recovery plan: ") + p.plans.join("/");
  if (p.backup) t += ", Backup";
  if (p.paused) t += tr(", pausiert", ", paused");
  return t;
}

// ---- Lebenszyklus (EOL/EOS) aus den Nutanix-Portal-Listen (env.lifecycle) ----
// Ist die Liste eines Produkts hochgeladen? (product: aos | pc | platform | files | objects | move)
function lcLoaded(product) { return !!(env && env.lifecycle && env.lifecycle.products && env.lifecycle.products[product]); }
// Eintrag zu einer Version (aos/pc) bzw. zu Modell+CPU (platform); null = nicht in der Liste.
function lcRelease(product, version) { var m = env && env.lifecycle && env.lifecycle[product]; return (m && version && m[version]) || null; }
function lcPlatform(model, cpu) { var m = env && env.lifecycle && env.lifecycle.platform; return (m && model && m[model + "|" + (cpu || "")]) || null; }
function _d(iso) { if (!iso) return "–"; var p = String(iso).substr(0, 10).split("-"); return p.length === 3 ? p[2] + "." + p[1] + "." + p[0] : iso; }
// Bewertung eines Lebenszyklus-Eintrags (ohne Vorwarnzeit): crit = Support-Ende (EOSL) erreicht;
// warn = Wartungsende (EOM) erreicht; ok = Wartung läuft. Ohne veröffentlichte Termine = info.
function lcRate(e) {
  if (!e) return null;
  var eom = e.eom ? daysUntil(e.eom) : null, eosl = e.eosl ? daysUntil(e.eosl) : null;
  if (eosl !== null && eosl < 0) return { status: "crit", text: tr("Support-Ende erreicht (EOSL ", "End of support reached (EOSL ") + _d(e.eosl) + ")" };
  if (eom !== null && eom < 0) return { status: "warn", text: tr("Wartungsende erreicht (EOM ", "End of maintenance reached (EOM ") + _d(e.eom) + tr("), Support bis ", "), support until ") + _d(e.eosl) };
  if (eom === null && eosl === null) return { status: "info", text: tr("noch keine EOM/EOSL-Daten veröffentlicht", "no EOM/EOSL dates published yet") };
  return { status: "ok", text: tr("Wartung bis ", "Maintenance until ") + _d(e.eom) + tr(", Support bis ", ", support until ") + _d(e.eosl) };
}

// ---- Cluster-Eigenschaften ----
// Community Edition (z. B. verschachtelt/Lab): keine IPMI/BMC, keine Hardware-Firmware über LCM.
function isCE(cl) { return !!(cl && cl.hosts && cl.hosts.length && cl.hosts.every(function (h) { return /communityedition/i.test(h.model || ""); })); }
// Gast-VM: keine Agent-VM, und wenn Prism Element den Typ liefert (vmType), nur kGuestVM (nicht die Prism-Central-VM,
// nicht Dateiserver- oder andere Dienst-VMs). Ohne Typ (Antwort von Prism Element fehlt) zählt die VM wie bisher.
function isGuestVm(v) { return !v.isAgentVm && (v.vmType === undefined || v.vmType === null || v.vmType === "kGuestVM"); }
// Ausnahmeliste aus einem Parameter: Namen getrennt durch Komma, Semikolon oder Zeilenumbruch, ohne Groß-/Kleinschreibung,
// "*" steht für beliebig viele Zeichen ("test-*", "*-lab"). Leere oder fehlende Liste trifft nie.
function nameListed(list, name) {
  var n = String(name === undefined || name === null ? "" : name).toLowerCase();
  return String(list === undefined || list === null ? "" : list).split(/[,;\n]/).some(function (e) {
    e = e.trim().toLowerCase();
    if (!e) return false;
    if (e.indexOf("*") < 0) return e === n;
    return new RegExp("^" + e.split("*").map(function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join(".*") + "$").test(n);
  });
}
function guestVms(cl) { return (cl && cl.vms ? cl.vms : []).filter(isGuestVm); }
// Lesbarer Name aus einem Prism-Bezeichner: "FLOW_NETWORK_SECURITY" → "Flow Network Security" (kurze Wörter bleiben groß: "NCM").
function prettyName(s) {
  return String(s).split("_").map(function (w) { return w.length <= 3 ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(); }).join(" ");
}
// Fehlgeschlagene Tasks nach Art zusammenfassen (Entität und IDs im Namen weggelassen), häufigste Art zuerst.
function taskGroups(list) {
  var by = {}, out = [];
  (list || []).forEach(function (x) {
    var k = String(x.operation || "?").replace(/ for entity .*$/, "").replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, "").replace(/\s+$/, "");
    if (!by[k]) { by[k] = { op: k, n: 0, error: x.error || "" }; out.push(by[k]); }
    by[k].n++;
  });
  out.sort(function (a, b) { return b.n - a.n || (a.op < b.op ? -1 : 1); });
  return out;
}
// Wert für fehlgeschlagene Tasks: Anzahl, häufigste Art, letzter Zeitpunkt.
function taskText(list, groups) {
  if (!list.length) return tr("keine fehlgeschlagen in 30 Tagen", "none failed in 30 days");
  var last = null;
  list.forEach(function (x) { if (x.time && (last === null || x.time > last)) last = x.time; });
  return list.length + tr(" fehlgeschlagen in 30 Tagen (häufigster Fehler: ", " failed in 30 days (most frequent: ") + groups[0].n + "× " + groups[0].op + (last ? tr("; zuletzt ", "; latest ") + ageAgo(last) : "") + ")";
}
function taskGroupLabel(g) { return g.n + "× " + g.op + (g.error ? ": " + (g.error.length > 110 ? g.error.slice(0, 110) + "…" : g.error) : ""); }
// Zeitspanne seit einem Zeitpunkt als Text: "vor 12 Min." / "12 min ago" (Minuten, Stunden oder Tage).
function ageAgo(iso) {
  var t = _t(iso), n = _t(now);
  if (t === null || n === null) return "";
  var m = Math.max(0, Math.floor((n - t) / 60000));
  if (m < 120) return tr("vor " + m + " Min.", m + " min ago");
  if (m < 2880) { var h = Math.floor(m / 60); return tr("vor " + h + " Std.", h + " h ago"); }
  var d = Math.floor(m / 1440);
  return tr("vor " + d + " Tagen", d + " days ago");
}
// Dauer in Sekunden als kurzer Text: "30 min", "4 h", "2 Tage" / "2 days".
function secsText(secs) {
  var m = Math.round(secs / 60);
  if (m < 120) return m + " min";
  if (m < 2880) return Math.round(m / 60) + " h";
  var d = Math.round(m / 1440);
  return tr(d + " Tage", d + " days");
}
// Recovery-Plan-Jobs: Art und Status als Text
function jobActionText(a) {
  switch (a) {
    case "TEST_FAILOVER": return tr("Test-Failover", "test failover");
    case "FAILOVER": return tr("Failover", "failover");
    case "MIGRATE": return tr("Migration", "migration");
    case "PLANNED_FAILOVER": return tr("geplanter Failover", "planned failover");
    case "UNPLANNED_FAILOVER": return tr("ungeplanter Failover", "unplanned failover");
    default: return String(a || "");
  }
}
function jobStatusText(s) {
  switch (s) {
    case "COMPLETED": return tr("abgeschlossen", "completed");
    case "COMPLETED_WITH_WARNING": return tr("mit Warnung abgeschlossen", "completed with warning");
    case "FAILED": return tr("fehlgeschlagen", "failed");
    case "FAILED_WITH_WARNING": return tr("fehlgeschlagen mit Warnung", "failed with warning");
    case "ABORTED": return tr("abgebrochen", "aborted");
    case "SUCCEEDED": return tr("erfolgreich", "succeeded");
    case "SUCCEEDED_WITH_VALIDATION_WARNING": return tr("erfolgreich mit Validierungswarnung", "succeeded with validation warning");
    case "RUNNING": return tr("läuft", "running");
    case "QUEUED": return tr("wartet", "queued");
    default: return String(s || "");
  }
}
// Test-Zustand eines Recovery Plans für die Anzeige im Check "Test-Failover"
function planTestText(x) {
  if (x.lastTestFailover) return ageAgo(x.lastTestFailover);
  if (x.lastTestAttempt) return tr("letzter Test fehlgeschlagen ", "last test failed ") + ageAgo(x.lastTestAttempt);
  if (x.lastRealJobAt) return tr("nie getestet, ", "never tested, ") + jobActionText(x.lastRealJobAction) + " " + ageAgo(x.lastRealJobAt) + " (" + jobStatusText(x.lastRealJobStatus) + ")";
  return tr("nie getestet", "never tested");
}
// Gehört die Protection Policy zu diesem Cluster? Über die Ziel-Cluster der Regeln oder über Gast-VMs des Clusters, die ihr
// per Kategorie oder Policy-Zuordnung angehören.
function policyOnCluster(p, cl) {
  var rules = p.rules || [], i;
  for (i = 0; i < rules.length; i++) { if ((rules[i].targetClusters || []).indexOf(cl.id) >= 0) return true; }
  var cats = p.categoryIds || [];
  return guestVms(cl).some(function (v) {
    return (v.policyId && v.policyId === p.id) || (v.categoryIds || []).some(function (c) { return cats.indexOf(c) >= 0; });
  });
}
// Präfixlänge eines Netzes: "10.0.0.0/8", "10.0.0.0/255.0.0.0" (Netzmaske) oder ohne Maske (Einzelhost = 32); null, wenn nicht lesbar.
function cidrPrefix(e) {
  var m = String(e).match(/\/(.+)$/);
  if (!m) return 32;
  if (/^\d+$/.test(m[1])) return Number(m[1]);
  var o = m[1].split(".");
  if (o.length !== 4) return null;
  var bits = 0;
  o.forEach(function (x) { var n = Number(x); while (n > 0) { bits += n & 1; n = n >> 1; } });
  return bits;
}
// CVE-Meldung eines Clusters: Fix-Versionen nach Komponente. Prism nennt sie gemischt: ohne Präfix AOS, "pc." Prism Central,
// "AHV-" der Hypervisor.
function cveFixes(x) {
  var r = { aos: [], ahv: [], pc: [] };
  (x.fixVersions || []).forEach(function (f) {
    var s = String(f);
    if (/^pc\./i.test(s)) r.pc.push(s); else if (/^AHV-/i.test(s)) r.ahv.push(s); else r.aos.push(s);
  });
  return r;
}
// Veraltete Meldung: der Scan nennt eine andere installierte AOS-Version als die heutige (Upgrade nach dem Scan).
function cveStale(x, cl) { return x.software === "AOS" && !!cl.aosVersion && !!x.installedVersion && x.installedVersion !== cl.aosVersion; }
// eingeschaltete Gast-VMs
function vmsOn(cl) { return guestVms(cl).filter(function (v) { return v.powerState === "ON"; }); }
// HA-Werte von Prism lesbar machen; unbekannte Werte bleiben unverändert.
function haText(v) {
  var k = String(v).toLowerCase().replace(/[^a-z]/g, "");
  if (/^noreservation$/.test(k)) return tr("keine Reservierung", "no reservation");
  if (/^reservehosts?$/.test(k)) return tr("Host-Reservierung", "host reservation");
  if (/^reservesegments$/.test(k)) return tr("Reserve-Segmente", "reserve segments");
  if (/^highlyavailable$/.test(k)) return tr("hochverfügbar", "highly available");
  if (/^besteffort/.test(k)) return tr("Best Effort", "best effort");
  return String(v);
}


// ---- Konfigurations-Maximums aus dem Nutanix-Portal (env.configmax) ----
// Sind Tabellen eines Produkts geladen? (product: pc | aos | ahv | dr | drpd)
function cmLoaded(product) { return !!(env && env.configmax && env.configmax.products && env.configmax.products[product]); }
// Tabelle eines Clusters (product: aos | ahv), gewählt über die AOS-Version des Clusters; null = keine.
function cmCluster(product, cl) { var m = env && env.configmax && env.configmax[product]; return (m && cl && cl.aosVersion && m[cl.aosVersion]) || null; }
// Tabelle eines File Servers (Nutanix Files), gewählt über seine Version; null = keine.
function cmObjects(o) { var m = env && env.configmax && env.configmax.objects; return (m && o && o.version && m[o.version]) || null; }
function cmFiles(fs) { var m = env && env.configmax && env.configmax.files; return (m && fs && fs.version && m[fs.version]) || null; }
// Grenzwert einer Tabelle, dessen Name alle Wörter (Kleinschreibung) enthält; null = keiner (die Namen der Tabellen sind Portaltexte).
function cmFind(entry, words) {
  if (!entry || !entry.limits) return null;
  // sortiert: die Grenzwerte kommen als Go-Map, deren Reihenfolge zufällig ist; ohne Sortierung wäre die Wahl bei mehreren Treffern von Lauf zu Lauf eine andere
  var keys = [];
  for (var key in entry.limits) keys.push(key);
  keys.sort();
  for (var j = 0; j < keys.length; j++) {
    var k = keys[j];
    var n = k.toLowerCase(), ok = true;
    for (var i = 0; i < words.length; i++) { if (n.indexOf(words[i]) < 0) { ok = false; break; } }
    if (ok && typeof entry.limits[k] === "number") return { name: k, value: entry.limits[k] };
  }
  return null;
}
// Größe einer FSVM im Namen eines Grenzwerts der Tabelle ("… 4 vCPU/12 GB memory", "… 8+ vCPU/24+ GB", "… 12 vCPU/64 - 96 GB"):
// die kleinste vCPU- und RAM-Zahl, ab der der Grenzwert gilt; null, wenn der Name keine Größe nennt.
function cmSize(name) { var m = /(\d+)\s*\+?\s*vcpu\s*\/\s*(\d+)/i.exec(name); return m ? { vcpu: +m[1], gb: +m[2] } : null; }
// Grenzwert je FSVM nach ihrer Größe: unter den Zeilen, deren Name alle Wörter enthält und eine Größe nennt, die die FSVM erreicht
// (vCPUs und RAM mindestens so groß), gilt die größte; null = keine passende Zeile (die FSVM ist kleiner als jede Zeile).
function cmFsvmFind(entry, words, vcpus, memBytes) {
  if (!entry || !entry.limits || !(vcpus > 0) || !(memBytes > 0)) return null;
  var gb = memBytes / 1073741824, keys = [];
  for (var key in entry.limits) keys.push(key);
  keys.sort();
  var best = null;
  for (var j = 0; j < keys.length; j++) {
    var k = keys[j], n = k.toLowerCase(), ok = true;
    for (var i = 0; i < words.length; i++) { if (n.indexOf(words[i]) < 0) { ok = false; break; } }
    var sz = cmSize(k);
    if (!ok || !sz || typeof entry.limits[k] !== "number" || sz.vcpu > vcpus || sz.gb > gb + 0.001) continue;
    if (!best || sz.vcpu > best.vcpu || (sz.vcpu === best.vcpu && sz.gb > best.gb)) best = { name: k, value: entry.limits[k], vcpu: sz.vcpu, gb: sz.gb };
  }
  return best ? { name: best.name, value: best.value } : null;
}
// Größe einer FSVM: ihre eigenen Werte, sonst die der Konfiguration des File Servers (je FSVM gleich; die Einzelwerte fehlen,
// wenn die Schnittstelle sie nicht liefert, so im Labor beim Arbeitsspeicher).
function fsvmSize(f, x) {
  var c = (f && f.config) || {};
  return { vcpus: x.vcpus > 0 ? x.vcpus : c.vcpus, mem: x.memoryBytes > 0 ? x.memoryBytes : c.memoryBytes };
}
// Schlechtester Status mehrerer limitStatus-Ergebnisse; „nicht prüfbar“ hat Vorrang (dann ist nichts zu beurteilen).
function worstStatus(list) {
  var rank = { ok: 0, info: 1, warn: 2, crit: 3 }, w = null;
  for (var i = 0; i < list.length; i++) {
    if (list[i].status === "unknown") return list[i];
    if (!w || rank[list[i].status] > rank[w.status]) w = list[i];
  }
  return w;
}
// Warum es keinen Grenzwert gibt – Begründung für „nicht prüfbar“ (nennt die Datenquelle).
function cmWhy(product, entry, what) {
  var names = { pc: "Prism Central", aos: "AOS Storage", ahv: "AHV", dr: "Disaster Recovery", files: "Files", objects: "Objects" };
  if (!cmLoaded(product)) return tr("Referenzdaten „Konfigurations-Maximums ", "Reference data “Configuration maximums ") + (names[product] || product) + tr("“ nicht geladen (Einstellungen → Referenzdaten)", "” not loaded (Settings → Reference data)");
  // entry.reason / entry.reasonEn: Begründung der Go-Seite (keine Tabelle, Größe nicht zuzuordnen)
  if (entry && entry.reason) return tr(entry.reason, entry.reasonEn || entry.reason);
  return tr("keine Grenzwerte für ", "no limits for ") + (what || tr("diese Version", "this version")) + tr(" in den Referenzdaten", " in the reference data");
}
// Auslastung gegen einen Grenzwert in Prozent: ok < x_info_from, info < x_warn_from, warn < x_crit_from, crit ab x_crit_from.
// entry: Tabelle der Referenzdaten (Hinweis, wenn ersatzweise genutzt: exact === false); name: Name des Grenzwerts für die Begründung.
function limitStatus(actual, limit, p, entry, name) {
  if (typeof limit !== "number" || !(limit > 0)) return { status: "unknown", reason: name ? tr("Grenzwert „", "Limit “") + name + tr("“ ist für diese Version in den Referenzdaten nicht angegeben", "” is not specified for this version in the reference data") : tr("Grenzwert nicht verfügbar", "limit not available") };
  if (actual === null || actual === undefined) return { status: "unknown", reason: tr("Ist-Wert nicht verfügbar", "actual value not available") };
  var pct = actual / limit * 100;
  var st = pct >= p.x_crit_from ? "crit" : pct >= p.x_warn_from ? "warn" : pct >= p.x_info_from ? "info" : "ok";
  var note = entry && entry.exact === false ? tr(" – Grenzwerte aus Tabelle ", " – limits from table ") + entry.table + tr(" (für diese Version keine eigene)", " (none of its own for this version)") : "";
  return { status: st, value: actual + " / " + limit + " (" + (Math.round(pct * 10) / 10) + " %)" + note };
}

// Datum aus einem ISO-Zeitpunkt: "09.01.2027" / "2027-01-09".
function dateText(iso) { var s = String(iso); return tr(s.slice(8, 10) + "." + s.slice(5, 7) + "." + s.slice(0, 4), s.slice(0, 10)); }

// ---- Legacy Protection Domains (v2.0): Replikation, Remote Sites ----
// Sekunden seit einem Zeitpunkt (null, wenn unbekannt).
function secsSince(iso) {
  if (iso === null || iso === undefined || iso === "") return null;
  var a = _t(now), b = _t(iso);
  return (a === null || b === null) ? null : Math.floor((a - b) / 1000);
}
// "vor 5 Tagen" / "7 h ago": Alter in der Sprache der Auswertung (ab 2 Tagen in Tagen, sonst in Stunden)
function agoText(secs) {
  var d = Math.floor(secs / 86400), h = Math.floor(secs / 3600);
  return secs >= 2 * 86400 ? tr("vor " + d + " Tagen", d + " days ago") : tr("vor " + h + " Std.", h + " h ago");
}
// Wird die Remote Site von einer Protection Domain dieses Clusters genutzt? Ein Rest nach dem Rückbau
// (keine Domain verweist darauf) ist kein Befund.
function lpdSiteUsed(cl, name) {
  var l = (cl.legacyDr && cl.legacyDr.protectionDomains) || [];
  return l.some(function (pd) { return pd.remoteSites && pd.remoteSites.indexOf(name) >= 0; });
}
// Replikation einer aktiven Legacy-Domain mit VMs: null = in Ordnung, sonst { sev: "warn"|"crit", text }.
// Maßstab ist der Zeitplan: die letzte erfolgreiche Replikation darf höchstens x_warn_factor Intervalle zurückliegen
// (ab x_crit_factor kritisch). Ohne Remote Site wird nicht repliziert und nichts erwartet.
function lpdProblem(pd, p) {
  if (!pd.remoteSites || !pd.remoteSites.length) return null;
  if (pd.schedulesSuspended) return { sev: "warn", text: tr("Zeitplan ausgesetzt", "schedule suspended") };
  if (!pd.hasSchedule) return { sev: "warn", text: tr("kein Zeitplan", "no schedule") };
  var iv = pd.intervalSecs;
  if (!iv) return null;
  var age = secsSince(pd.lastReplication);
  if (age === null) {
    // noch nie erfolgreich repliziert: erst melden, wenn der erste Snapshot länger als ein Intervall zurückliegt
    var snap = secsSince(pd.lastSnapshot);
    return snap !== null && snap > iv ? { sev: "warn", text: tr("noch keine erfolgreiche Replikation", "no successful replication yet") } : null;
  }
  var pend = pd.pendingReplications > 0 && !(pd.ongoingReplications > 0) ? tr(", Replikation ausstehend", ", replication pending") : "";
  var text = tr("letzte Replikation ", "last replication ") + agoText(age) + pend;
  if (age > iv * p.x_crit_factor) return { sev: "crit", text: text };
  if (age > iv * p.x_warn_factor) return { sev: "warn", text: text };
  return null;
}

// ---- Anzeige (Sicherheit) ----
// Wahrheitswert als ja/nein bzw. yes/no ("–" wenn unbekannt)
function yn(b) { return b === true ? tr("ja", "yes") : b === false ? tr("nein", "no") : "–"; }
// SSH-Keys eines Clusters: vom Benutzer hinterlegte und interne (von Nutanix gesetzte) getrennt;
// ohne die Aufteilung die Gesamtzahl mit Hinweis, dass interne Keys mitgezählt sind
function sshKeysText(sec) {
  if (!sec) return "–";
  if (sec.sshKeysUser !== undefined && sec.sshKeysUser !== null && sec.sshKeysInternal !== undefined && sec.sshKeysInternal !== null)
    return sec.sshKeysUser + tr(" hinterlegt, ", " added, ") + sec.sshKeysInternal + tr(" intern", " internal");
  if (sec.sshKeys === undefined || sec.sshKeys === null) return "–";
  return sec.sshKeys + tr(" (einschließlich interner Keys)", " (including internal keys)");
}

// ---- Nutanix Files (Scope files) ----
// Höchstes erwartetes Alter (Tage) des neuesten Snapshots nach dem häufigsten Zeitplan (HOURLY, DAILY, WEEKLY, MONTHLY) plus Toleranz.
function filesSnapshotLimitDays(schedules) {
  var days = { HOURLY: 1, DAILY: 2, WEEKLY: 8, MONTHLY: 32 }, best = null;
  for (var i = 0; i < (schedules || []).length; i++) {
    var d = days[schedules[i].type];
    if (d !== undefined && (best === null || d < best)) best = d;
  }
  return best === null ? 32 : best;
}
