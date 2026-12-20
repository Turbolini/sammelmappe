/* Sammelmappe – Erkennungsregeln für Bescheide, Verträge und Belege (Rechtsstand Dezember 2026)
   Umsetzung des Regelwerks: 1 Dokumenttyp · 2 Themenbereich · 3 Extraktion · 4 Datum und Fristen ·
   5 Zahlungsrichtung, Status, Markierungen · 6 Zugehörigkeit · 7 Bewertung und Konfliktregeln.
   Reine Funktionen ohne Oberfläche; alles läuft auf dem Gerät. */
'use strict';

/* =========================================================================
   Text, Beträge, Datum
   ========================================================================= */
function norm(s) {
  return String(s || '').toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[ \s]+/g, ' ').trim();
}
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function parseAmount(s) {
  if (s == null || s === '') return null;
  if (typeof s === 'number') return s;
  s = String(s).replace(/€|eur/gi, '').replace(/\s/g, '').replace(/−/g, '-');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = parseFloat(s);
  return isNaN(n) ? null : Math.round(n * 100) / 100;
}
const pad = (n) => String(n).padStart(2, '0');
const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
let RX_TODAY = null; // nur für Tests
const today = () => RX_TODAY || isoOf(new Date());
const fmtDate = (s) => { if (!s) return ''; const [y, m, d] = s.split('-'); return `${d}.${m}.${y}`; };
function addDays(s, n) { const d = fromIso(s); d.setDate(d.getDate() + n); return isoOf(d); }
function addMonths(s, n) { // § 188 Abs. 2, 3 BGB: gleicher Tag im Zielmonat, sonst Monatsletzter
  const d = fromIso(s); const day = d.getDate();
  const t = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  t.setDate(Math.min(day, last)); return isoOf(t);
}
const lastOfMonth = (s) => { const d = fromIso(s); return isoOf(new Date(d.getFullYear(), d.getMonth() + 1, 0)); };
const daysUntil = (s) => Math.round((fromIso(s) - fromIso(today())) / 86400000);
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  return isoOf(new Date(y, mo - 1, da));
}
/* Feiertage nach Bundesland (§ 193 BGB). Nur landesweit geltende Feiertage; Feiertage einzelner Gemeinden
   (z. B. Mariä Himmelfahrt in Bayern, Fronleichnam in Teilen Sachsens/Thüringens) bleiben unberücksichtigt –
   das ergibt im Zweifel die frühere, also sichere Frist. */
const LAENDER = { '': 'Nur bundesweite Feiertage', BW: 'Baden-Württemberg', BY: 'Bayern', BE: 'Berlin', BB: 'Brandenburg', HB: 'Bremen', HH: 'Hamburg', HE: 'Hessen', MV: 'Mecklenburg-Vorpommern', NI: 'Niedersachsen', NW: 'Nordrhein-Westfalen', RP: 'Rheinland-Pfalz', SL: 'Saarland', SN: 'Sachsen', ST: 'Sachsen-Anhalt', SH: 'Schleswig-Holstein', TH: 'Thüringen' };
let RX_LAND = '';
function setLand(l) { RX_LAND = Object.prototype.hasOwnProperty.call(LAENDER, l || '') ? (l || '') : ''; }
function bussUndBettag(y) { const d = new Date(y, 10, 22); while (d.getDay() !== 3) d.setDate(d.getDate() - 1); return isoOf(d); }
const holCache = {};
function holidays(y, land = RX_LAND) {
  const key = y + land; if (holCache[key]) return holCache[key];
  const e = easter(y);
  const s = new Set([`${y}-01-01`, addDays(e, -2), addDays(e, 1), `${y}-05-01`, addDays(e, 39), addDays(e, 50), `${y}-10-03`, `${y}-12-25`, `${y}-12-26`]);
  const add = (...l) => l.forEach((x) => s.add(x));
  const fron = addDays(e, 60), ref = `${y}-10-31`, allh = `${y}-11-01`, h3k = `${y}-01-06`;
  switch (land) {
    case 'BW': case 'BY': add(h3k, fron, allh); break;
    case 'BE': add(`${y}-03-08`); break;
    case 'BB': case 'HB': case 'HH': case 'NI': case 'SH': add(ref); break;
    case 'HE': add(fron); break;
    case 'MV': add(`${y}-03-08`, ref); break;
    case 'NW': case 'RP': add(fron, allh); break;
    case 'SL': add(fron, `${y}-08-15`, allh); break;
    case 'SN': add(ref, bussUndBettag(y)); break;
    case 'ST': add(h3k, ref); break;
    case 'TH': add(`${y}-09-20`, ref); break;
  }
  return (holCache[key] = s);
}
function isWorkday(s) { const d = fromIso(s), w = d.getDay(); return w !== 0 && w !== 6 && !holidays(d.getFullYear()).has(s); }
function nextWorkday(s) { let i = 0; while (!isWorkday(s) && i++ < 10) s = addDays(s, 1); return s; }
function prevWorkday(s) { let i = 0; while (!isWorkday(s) && i++ < 10) s = addDays(s, -1); return s; }
/* Alte Schnittstelle: Bescheid nach AO */
function appealDeadline(dateIso) { return dateIso ? nextWorkday(addMonths(nextWorkday(addDays(dateIso, 4)), 1)) : null; }
/* Fristampel relativ zu heute (Abschnitt 4) */
function rxAmpel(days) {
  if (days < 0) return { cls: 'bad', label: 'überfällig' };
  if (days <= 3) return { cls: 'rose', label: 'dringend' };
  if (days <= 14) return { cls: 'warn', label: 'bald fällig' };
  return { cls: 'grey', label: 'offen' };
}

/* =========================================================================
   Schlüsselwörter: Normalisierung, Verneinung, unscharfer Vergleich (Abschnitt 7, OCR-Robustheit)
   Schreibweise in den Tabellen: Wortanfang (Standard) · =ganzes Wort · ~irgendwo im Wort · !ohne Unschärfe · re:Regex
   ========================================================================= */
const NEG = new Set(['kein', 'keine', 'keinen', 'keiner', 'keinem', 'keines', 'nicht', 'ohne']);
const KWC = new Map();
const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function kwc(spec) {
  let k = KWC.get(spec); if (k) return k;
  if (spec.startsWith('re:')) k = { spec, label: spec.slice(3), n: null, re: new RegExp(spec.slice(3), 'g'), fz: false };
  else {
    let s = spec, whole = false, cont = false, nofz = false;
    for (;;) { if (s[0] === '=') whole = true; else if (s[0] === '~') cont = true; else if (s[0] === '!') nofz = true; else break; s = s.slice(1); }
    const n = norm(s);
    k = { spec, label: s, n, whole, cont, re: new RegExp((cont ? '' : '(?:^|[^a-z0-9])') + reEsc(n) + (whole ? '(?=$|[^a-z0-9])' : ''), 'g'), fz: !nofz && !cont && /^[a-z]{6,}$/.test(n) };
  }
  KWC.set(spec, k); return k;
}
function negated(t, idx) {
  const pre = t.slice(Math.max(0, idx - 48), idx).split(/[^a-z0-9]+/).filter(Boolean).slice(-3);
  return pre.some((w) => NEG.has(w));
}
function lev1(a, b) {
  if (a === b) return true; const la = a.length, lb = b.length; if (Math.abs(la - lb) > 1) return false;
  let i = 0; while (i < la && i < lb && a[i] === b[i]) i++;
  if (la === lb) return a.slice(i + 1) === b.slice(i + 1);
  return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}
function kwHit(P, spec) {
  const k = kwc(spec); const t = P.ntk; k.re.lastIndex = 0; let m;
  while ((m = k.re.exec(t))) {
    const idx = k.n ? m.index + m[0].length - k.n.length : m.index;
    if (!negated(t, idx)) return k;
    if (!m[0].length) k.re.lastIndex++;
  }
  if (k.fz && P.words) {
    const L = k.n.length;
    for (const w of P.words) {
      if (w.length < L - 1 || w[0] !== k.n[0] && w[1] !== k.n[1]) continue;
      let ok = Math.abs(w.length - L) <= 1 && lev1(w, k.n);
      if (!ok && !k.whole && w.length > L + 1) ok = lev1(w.slice(0, L), k.n) || lev1(w.slice(0, L + 1), k.n) || lev1(w.slice(0, L - 1), k.n);
      if (ok) { const idx = t.indexOf(w); if (idx < 0 || !negated(t, idx)) return { ...k, fuzzy: true }; }
    }
  }
  return null;
}
function rxPrep(text) {
  let raw = String(text || '').replace(/\r/g, '');
  raw = raw.replace(/([a-zäöüß])-\n\s*(?!(?:und|oder|bzw|sowie)\b)([a-zäöüß])/g, '$1$2'); // Silbentrennung auflösen
  raw = raw.replace(/(\d)[Oo](?=\d)/g, '$10').replace(/(\d)[Oo](?=\d)/g, '$10'); // „O“ in Ziffernfolgen
  const lines = raw.split('\n');
  const nt = norm(raw);
  /* Aufbau nach DIN 5008: Briefkopf + Anschriftfeld + Informationsblock | Betreff | Anrede + Text | Gruß | Fußzeile.
     Kopf und Betreff sagen, worum es geht; die Fußzeile (Bankverbindung, Steuernummer, Handelsregister …) wird ignoriert. */
  const nl = lines.map((l) => norm(l));
  const n = lines.length;
  let sal = nl.findIndex((l) => /^(sehr geehrte|guten tag|hallo|liebe[rs]? |lieber |sg )/.test(l));
  let clo = -1; for (let i = n - 1; i >= 0; i--) if (/(mit freundlichen gruessen|freundliche gruesse|mit freundlichem gruss|hochachtungsvoll|viele gruesse|ihr .{0,40}team$)/.test(nl[i])) { clo = i; break; }
  let foot = n; const fstart = Math.max(sal + 1, Math.floor(n * 0.6));
  for (let i = fstart; i < n; i++) if (/(bankverbindung|geschaeftsfuehr|registergericht|handelsregister|sitz der gesellschaft|ust-?id|umsatzsteuer-?id|vorstand:|aufsichtsrat|amtsgericht .{0,30}hr[ab]|^iban\b|\biban:|\bbic\b)/.test(nl[i])) { foot = i; break; }
  if (clo > 0 && clo < foot) foot = Math.min(foot, n);
  const headEnd = sal > 0 ? sal : Math.max(8, Math.ceil(n * 0.35));
  let subject = '';
  if (sal > 0) for (let i = sal - 1; i >= Math.max(0, sal - 4); i--) { const l = lines[i].trim(); if (l.length >= 5 && l.length <= 140 && !/^\d{1,2}\.\d{1,2}\.\d{2,4}$/.test(l) && !/^(datum|seite|ihr zeichen|unser zeichen)/i.test(l)) { subject = l.replace(/^(betreff|betr\.?|betrifft)\s*:?\s*/i, ''); break; } }
  const bodyLines = lines.slice(0, foot);
  const ntk0 = norm(bodyLines.join('\n'));
  // Registerangaben („Amtsgericht Dresden HRB 1234“) sind kein Hinweis auf ein Gericht
  const ntk = ntk0.replace(/(?:registergericht|handelsregister|amtsgericht|sitz der gesellschaft)[^.;]{0,50}?\b(?:hrb|hra|vr|gnr|pr)\s?\d+/g, ' ');
  const words = new Set(); for (const w of ntk.split(/[^a-z]+/)) if (w.length >= 5 && w.length <= 40) words.add(w);
  const nonEmpty = lines.slice(0, headEnd).map((l) => l.trim()).filter(Boolean);
  const headLines = nonEmpty.length >= 3 ? nonEmpty : lines.map((l) => l.trim()).filter(Boolean).slice(0, 8);
  const hnt = norm(headLines.join('\n'));
  const hsn = norm(headLines.join('\n') + '\n' + subject);
  return { raw, lines, nt, ntk, words: [...words], headLines, subject, footStart: foot, H: { ntk: hnt, words: null }, HS: { ntk: hsn, words: null } };
}

/* =========================================================================
   1 Dokumenttyp (stark +3, unterstützend +1, Ausschluss −5, Kennnummer +2)
   fam = Grobart für Ablage und Geldfunktionen: bescheid | rechnung | vertrag | dok
   ========================================================================= */
const DT = [
  { id: 'bescheid', label: 'Bescheid', fam: 'bescheid', s: ['~bescheid', 'rechtsbehelfsbelehrung', 'gegen diesen bescheid', 'einspruch', 'widerspruch', 'festgesetzt', 'festsetzung'], w: ['aktenzeichen', 'behörde', '=amt', '=kasse', 'bewilligt', 'abgelehnt', 'wird hiermit'], n: ['steuernummer', 'aktenzeichen', 'kassenzeichen', 'geschaeftszeichen'] },
  { id: 'aenderung', label: 'Änderungsbescheid', fam: 'bescheid', s: ['~geändert', '~änderungsbescheid', 'ändert den bescheid vom', 'berichtigung nach § 129 ao', 'ersetzt den bescheid'], w: ['bisher festgesetzt', 'differenz'] },
  { id: 'vorlaeufig', label: 'Vorläufiger Bescheid', fam: 'bescheid', s: ['=vorläufig', 're:§\\s?165\\b', 'vorbehalt der nachprüfung', 're:§\\s?164\\b'], w: ['bis zur entscheidung'] },
  { id: 'vertrag', label: 'Vertrag / Vertragsbestätigung', fam: 'vertrag', s: ['=vertrag', 'vertragsnummer', 'laufzeit', 'mindestlaufzeit', 'kündigungsfrist', 'vertragsbeginn', 'vertragsbestätigung', 'vertragszusammenfassung'], w: ['vertragspartner', '=agb', '=tarif', 'verlängert sich', 'unterschrift'], n: ['vertragsnummer'] },
  { id: 'kuendigung', label: 'Kündigung / Kündigungsbestätigung', fam: 'dok', s: ['=kündigung', 'kündige ich', 'kündigungsbestätigung', 'vertragsende zum', 'ihre kündigung', 'bestätigen wir die kündigung'], w: ['bedauern', 'rückgewinnung'] },
  { id: 'police', label: 'Versicherungsschein', fam: 'vertrag', s: ['versicherungsschein', '=police', 'nachtrag zum versicherungsschein', 'versicherungsnummer', 'versicherungsnehmer'], w: ['hauptfälligkeit', 'selbstbeteiligung', 'deckungssumme', '=beitrag'], x: ['rentenversicherung', 'krankenkasse', 'renteninformation'], n: ['versicherungsnummer'] },
  { id: 'rechnung', label: 'Rechnung', fam: 'rechnung', s: ['rechnung', 'rechnungsnummer', 'rechnungsdatum', 'rechnungsbetrag', 'liquidation', 'privatrechnung'], w: ['=ust', '=mwst', '=netto', '=brutto', 'leistungsdatum', 'zahlbar bis', 'zahlungsziel', '=iban'], x: ['dies ist keine rechnung', 'proforma', 'pro-forma'], n: ['rechnungsnummer'] },
  { id: 'mahnung', label: 'Mahnung / Zahlungserinnerung', fam: 'rechnung', s: ['zahlungserinnerung', '=mahnung', '1. mahnung', '2. mahnung', 'letzte mahnung', 'mahngebühr', 'verzugszinsen', 'zahlungsaufforderung'], w: ['offener betrag', 'offenen betrag', 'rückstand', 'unverzüglich', 'inkasso'], n: ['rechnungsnummer'] },
  { id: 'mahnbescheid', label: 'Gerichtlicher Mahnbescheid', fam: 'bescheid', s: ['mahnbescheid', 'mahngericht', 'amtsgericht'], w: ['geschäftsnummer', 'antragsgegner', 'widerspruch'], n: ['geschaeftsnummer'] },
  { id: 'vollstreckung', label: 'Vollstreckungsbescheid', fam: 'bescheid', s: ['vollstreckungsbescheid', 'versäumnisurteil', 'einspruch', 'mahngericht'], w: ['geschäftsnummer', 'zwangsvollstreckung', 'antragsgegner'], n: ['geschaeftsnummer'] },
  { id: 'kassenbon', label: 'Kaufbeleg / Kassenbon', fam: 'rechnung', s: ['=summe', '=bar', 'barzahlung', 'kartenzahlung', '=ec', 'ec-karte', 'girocard', '=tse', 'transaktionsnummer', '=kasse'], w: ['bon-nr', 'bonnr', 'rückgeld', 'mwst a', '=filiale', 'kassenbon', 'beleg-nr'] },
  { id: 'gutschrift', label: 'Gutschrift / Erstattung', fam: 'rechnung', s: ['gutschrift', 'erstattung', '=guthaben', 'erstatten wir', 'wird überwiesen', 'wird ihnen überwiesen'], w: ['auszahlung', 'rückzahlung'] },
  { id: 'abrechnung', label: 'Abrechnung', fam: 'rechnung', s: ['abrechnung', 'abrechnungszeitraum', 'jahresabrechnung', 'nachzahlung', '=abschlag', '~nebenkostenabrechnung', '~betriebskostenabrechnung', '~heizkostenabrechnung', '~verbrauchsabrechnung'], w: ['zählerstand', 'verbrauch', 'neuer abschlag', 'abschläge'] },
  { id: 'lohn', label: 'Lohn-/Gehaltsabrechnung (Entgeltbescheinigung)', fam: 'dok', s: ['entgeltbescheinigung', 'entgeltabrechnung', 'lohnabrechnung', 'gehaltsabrechnung', 'verdienstabrechnung', 'bezügemitteilung', 'abrechnung der brutto', 'bescheinigung nach § 108', 'gesamtbrutto', 'auszahlungsbetrag', 'nettobezüge', 'nettoentgelt', 'nettoverdienst', 'bruttobezüge', 'abrechnung der bezüge', 'gehaltsmitteilung', 'bezügeabrechnung', 'besoldungsmitteilung', 'brutto/netto-abrechnung', 'brutto-netto-abrechnung', 'gesetzliches netto', 'gesamt-brutto', 'netto-verdienst', 'mitteilung über die bezüge', 'vergütungsmitteilung', 'mitteilung ihrer vergütung', 'vergütungsabrechnung', 'vergütungsbestandteile', 'tabellenentgelt'], w: ['entgeltgruppe', 'summe vergütung', 'gutschrift auf konto', 'überweisungsbetrag', 'grundgehalt', 'familienzuschlag', 'besoldungsgruppe', 'kv-brutto', 'rv-brutto', 'stpfl. brutto', 'lohnsteuer laufend', 'steuerklasse', '=lohnsteuer', 'sv-brutto', 'steuerbrutto', 'beitragsgruppe', 'steuertage', 'sv-tage', 'eintritt', 'personalnummer', 'urlaubsanspruch'], n: ['personalnummer'] },
  { id: 'bescheinigung', label: 'Bescheinigung / Nachweis', fam: 'dok', s: ['~bescheinigung', 'lohnsteuerbescheinigung', 'jahressteuerbescheinigung', 'zuwendungsbestätigung', 'mitgliedsbescheinigung', 'spendenquittung', 'renteninformation', 'rentenauskunft', 'versorgungsauskunft'], w: ['für das jahr', 'zur vorlage beim finanzamt', 'versicherungsverlauf'] },
  { id: 'kontoauszug', label: 'Kontoauszug', fam: 'dok', s: ['kontoauszug', '=saldo', 'alter kontostand', 'neuer kontostand', 'buchungstag', 'wertstellung'], w: ['auszugsnummer', '=blatt'] },
  { id: 'termin', label: 'Termin / Einladung', fam: 'dok', s: ['termin', 'terminbestätigung', 'einladung', 'erscheinen sie'], w: ['uhrzeit', '=raum', 'praxis'] },
  { id: 'bussgeld', label: 'Bußgeldbescheid', fam: 'bescheid', s: ['bußgeldbescheid', 'ordnungswidrigkeit', 'verwarnungsgeld', 'tatvorwurf', '=bußgeld'], w: ['tatzeit', 'tatort', 'kennzeichen', '=punkte', 'fahreignungsregister'] },
  { id: 'anhoerung', label: 'Anhörungsbogen', fam: 'dok', s: ['anhörungsbogen', 'anhörung im bußgeldverfahren', 'zeugenfragebogen'], w: ['tatzeit', 'tatort', 'kennzeichen', 'ordnungswidrigkeit'] },
  { id: 'preisaenderung', label: 'Preis- oder Beitragsänderung', fam: 'dok', s: ['preisanpassung', 'preiserhöhung', 'beitragsanpassung', 'zusatzbeitrag', 'änderung ihrer vertragsbedingungen', 'sonderkündigungsrecht', 'beitragserhöhung', 'neue preise'], w: ['gilt ab', '=ab dem', 'neuer preis', 'bisheriger preis', 'neuer beitrag', 'bisheriger beitrag'] },
  { id: 'mieterhoehung', label: 'Mieterhöhung', fam: 'dok', s: ['mieterhöhungsverlangen', 'zustimmung zur mieterhöhung', 'ortsübliche vergleichsmiete', 'mietspiegel', 'modernisierungsmieterhöhung', 'mieterhöhung'], w: ['nettokaltmiete', 'kappungsgrenze', 'vergleichswohnungen'] },
  { id: 'bestellung', label: 'Bestellbestätigung (Online-Kauf)', fam: 'dok', s: ['bestellbestätigung', 'widerrufsbelehrung', 'widerrufsrecht', 'muster-widerrufsformular', 'ihre bestellung'], w: ['sendungsnummer', 'lieferdatum', 'versandbestätigung', 'bestellnummer'] },
  { id: 'inkasso', label: 'Inkasso / Zwangsvollstreckung', fam: 'rechnung', s: ['inkasso', 'forderungsaufstellung', 'gerichtsvollzieher', 'vermögensauskunft', 'pfändung', 'pfändungs- und überweisungsbeschluss'], w: ['hauptforderung', 'inkassokosten', '=titel', 'ratenzahlungsvereinbarung'] },
  { id: 'antrag', label: 'Antrag / Eingangsbestätigung', fam: 'dok', s: ['ihr antrag vom', 'eingangsbestätigung', 'unterlagen nachreichen', 'mitwirkung', '=anhörung', 'ihren antrag'], w: ['vorgangsnummer', 'einreichen'] },
  { id: 'ausweis', label: 'Ausweis / Fahrerlaubnis / Urkunde', fam: 'dok', s: ['personalausweis', 'reisepass', 'führerschein', 'aufenthaltstitel', 'gültig bis', '~urkunde'], w: ['ausstellungsdatum', 'ausstellende behörde', 'dokumentennummer'] },
  { id: 'ticket', label: 'Benachrichtigung / Ticket', fam: 'dok', s: ['benachrichtigung', '=abholung', 'packstation', 'fahrkarte', 'buchungsbestätigung', 'wahlbenachrichtigung', 'flugticket', 'reisebestätigung'], w: ['abholfrist', 'sendungsnummer', 'abfahrt', 'buchungsnummer'] },
  { id: 'werbung', label: 'Werbung / Information', fam: 'dok', s: ['newsletter', '=angebot', '!=aktion', 'unverbindlich', 'jetzt sichern'], w: ['rabatt', 'gutscheincode'] },
  { id: 'schreiben', label: 'Behördenschreiben', fam: 'dok' },
  { id: 'dok', label: 'Schreiben / Sonstiges', fam: 'dok' },
];
const DTM = Object.fromEntries(DT.map((t) => [t.id, t]));
const dtLabel = (id) => (DTM[id] ? DTM[id].label : 'Dokument');
const dtFam = (id) => (DTM[id] ? DTM[id].fam : 'dok');
/* Kernbegriffe für die Rangfolge der Zahlungsdokumente (Konfliktregel 2) */
const CHAIN = [
  ['vollstreckung', ['vollstreckungsbescheid', 'versäumnisurteil'], 3],
  ['mahnbescheid', ['mahnbescheid', 'mahngericht'], 3],
  ['inkasso', null, 6],
  ['mahnung', ['zahlungserinnerung', 'mahnung', '1. mahnung', '2. mahnung', 'letzte mahnung', 'zahlungsaufforderung'], 3],
];
const ID_N = { steuernummer: 'Steuernummer', steuerid: 'Steuer-ID', versichertennummer: 'Versichertennummer', rvnr: 'Rentenversicherungsnummer', kennzeichen: 'Kennzeichen', aktenzeichen: 'Aktenzeichen', geschaeftszeichen: 'Geschäftszeichen', kassenzeichen: 'Kassenzeichen', kundennummer: 'Kundennummer', vertragsnummer: 'Vertragsnummer', versicherungsnummer: 'Versicherungsnummer', rechnungsnummer: 'Rechnungsnummer', mitgliedsnummer: 'Mitgliedsnummer', beitragsnummer: 'Beitragsnummer', personalnummer: 'Personalnummer', geschaeftsnummer: 'Geschäftsnummer', buchungsnummer: 'Buchungsnummer', sendungsnummer: 'Sendungsnummer', kindergeldnummer: 'Kindergeldnummer', zaehlernummer: 'Zählernummer', vorgangsnummer: 'Vorgangsnummer', bestellnummer: 'Bestellnummer', seriennummer: 'Seriennummer', artikelnummer: 'Artikelnummer', iban: 'IBAN', glaeubigerid: 'Gläubiger-ID', mandatsref: 'Mandatsreferenz' };

function rxScore(P, def, ids, snd) {
  let S = 0, strong = 0; const hits = [];
  const lab = (h) => cap1(h.label) + (h.fuzzy ? ' (unscharf)' : '');
  for (const sp of def.s || []) { const h = kwHit(P, sp); if (h) { S += 3; strong++; if (P.HS && kwHit(P.HS, sp)) { S += 2; hits.push(lab(h) + ' (Kopf/Betreff)'); } else hits.push(lab(h)); } }
  for (const sp of def.w || []) { const h = kwHit(P, sp); if (h) { S += 1; hits.push(lab(h)); } }
  for (const sp of def.x || []) { const h = kwHit(P, sp); if (h) { S -= 5; hits.push('Ausschluss: ' + h.label); } }
  if (def.n && ids) { const k = def.n.find((x) => ids[x]); if (k) { S += 2; hits.push('Kennnummer: ' + (ID_N[k] || k)); } }
  if (snd) { S += 5; hits.unshift('Absender: ' + cap1(snd)); }
  return { S, strong, hits };
}
function rxTypes(P, X, hint = {}) {
  const sc = {};
  for (const t of DT) if (t.s) sc[t.id] = rxScore(P, t, X.ids);
  for (const [ty, c] of Object.entries(hint.senderType || {})) if (sc[ty]) { sc[ty].S += Math.min(4, 2 + c); sc[ty].hits.push('Gelernt: Absender schickt meist ' + dtLabel(ty)); }
  const order = () => Object.keys(sc).sort((a, b) => sc[b].S - sc[a].S);
  const core = (id, list) => sc[id] && sc[id].hits.some((h) => list.some((l) => norm(h.replace(/ \((Kopf\/Betreff|unscharf)\)/g, '')) === norm(l)));
  let pick = order()[0]; const rules = []; let ruled = false;
  const flags = {};
  // Regel 1: Ausschlussformulierungen – Stempel „Kopie“, „Duplikat“, „Entwurf“, „Muster“
  for (const l of P.lines) {
    const n = norm(l).replace(/[^a-z ]/g, '').trim();
    if (/^(kopie|duplikat|zweitschrift|rechnungskopie|rechnungsduplikat)$/.test(n)) flags.copy = true;
    if (/^(entwurf|muster)$/.test(n)) flags.draft = true;
  }
  // Regel 2: Vollstreckungsbescheid vor Mahnbescheid vor Inkasso vor Mahnung vor Rechnung
  for (const [id, words, min] of CHAIN) {
    const ok = words ? core(id, words) && sc[id].S >= min : sc[id].S >= min || (X.sender && /inkasso/i.test(X.sender));
    if (ok) { if (pick !== id) { rules.push('Rangfolge Zahlungsdokumente'); ruled = true; } pick = id; break; }
  }
  // Lohn-/Gehaltsabrechnung (Entgeltbescheinigung nach § 108 GewO) vor Bescheinigung/Abrechnung
  if (sc.lohn && sc.lohn.strong >= 2 && !/lohnsteuerbescheinigung|elektronischen lohnsteuer/.test(P.nt) && ['bescheinigung', 'abrechnung', 'rechnung', 'dok', 'schreiben', 'bescheid', 'gutschrift', 'kontoauszug'].includes(pick)) { pick = 'lohn'; ruled = true; }
  // Bußgeldbescheid / Anhörungsbogen
  if (['bussgeld', 'anhoerung', 'bescheid', 'schreiben'].includes(pick) || sc.bussgeld.S >= 6 || sc.anhoerung.S >= 3) {
    if (core('bussgeld', ['bußgeldbescheid'])) { pick = 'bussgeld'; ruled = true; }
    else if (sc.anhoerung.strong) { pick = 'anhoerung'; ruled = true; }
  }
  // Kündigung, Preisänderung, Mieterhöhung vor allgemeinem Vertrag/Schreiben
  if (['vertrag', 'police', 'dok', 'schreiben', 'bescheinigung'].includes(pick) && core('kuendigung', ['kündigungsbestätigung', 'kündige ich', 'vertragsende zum', 'ihre kündigung', 'bestätigen wir die kündigung'])) { pick = 'kuendigung'; ruled = true; }
  if (['vertrag', 'police', 'dok', 'schreiben', 'rechnung', 'werbung'].includes(pick) && core('preisaenderung', ['preisanpassung', 'preiserhöhung', 'beitragsanpassung', 'beitragserhöhung', 'sonderkündigungsrecht', 'änderung ihrer vertragsbedingungen', 'neue preise'])) { pick = 'preisaenderung'; ruled = true; }
  if (sc.mieterhoehung.strong && ['vertrag', 'dok', 'schreiben', 'preisaenderung', 'abrechnung', 'werbung'].includes(pick)) { pick = 'mieterhoehung'; ruled = true; }
  // Bestellbestätigung mit Rechnungsnummer ist zusätzlich Rechnung (Widerrufsfrist bleibt erhalten)
  if (pick === 'bestellung' && X.ids.rechnungsnummer) { pick = 'rechnung'; flags.widerruf = true; }
  if (sc.bestellung.hits.some((h) => /widerruf/i.test(h))) flags.widerruf = true;
  // Regel 4: Änderungsbescheid vor Bescheid, wenn „Bescheid vom“ mit früherem Datum oder ausdrücklich genannt
  const famB = ['bescheid', 'aenderung', 'vorlaeufig'];
  const changeProof = core('aenderung', ['änderungsbescheid', 'ändert den bescheid vom', 'berichtigung nach § 129 ao', 'ersetzt den bescheid']) || (X.prevBescheid && (!X.date || X.prevBescheid < X.date));
  if (famB.includes(pick)) {
    if (changeProof && sc.bescheid.S + sc.aenderung.S >= 6) { pick = 'aenderung'; rules.push('Änderungsbescheid'); ruled = true; }
    else if (pick !== 'bescheid') pick = sc.bescheid.S >= 3 ? 'bescheid' : order().find((id) => !famB.includes(id)) || 'dok';
  }
  if (famB.includes(pick) && sc.vorlaeufig.strong) flags.provisional = true;
  // Regel 3: ohne Rechtsbehelfsbelehrung und ohne „Bescheid“ eher Behördenschreiben
  if (pick === 'bescheid' && !core('bescheid', ['rechtsbehelfsbelehrung', 'bescheid', 'gegen diesen bescheid', 'einspruch', 'widerspruch'])) pick = 'schreiben';
  // Regel 5: Gutschrift vor Rechnung bei negativem Gesamtbetrag
  if (pick === 'rechnung' && X.amountSign < 0) { pick = 'gutschrift'; rules.push('negativer Gesamtbetrag'); }
  // Regel 6: Werbung nur ohne starkes Merkmal eines anderen Typs
  if (pick === 'werbung') { const o = order().find((id) => id !== 'werbung' && sc[id].strong > 0); if (o) pick = o; }
  // Mindestpunktzahl
  if (pick !== 'schreiben' && (!sc[pick] || sc[pick].S < 3)) pick = 'dok';
  const fam2 = pick === 'schreiben' || pick === 'aenderung' ? ['bescheid', 'aenderung', 'vorlaeufig'] : [pick];
  const S1 = pick === 'dok' ? 0 : pick === 'aenderung' ? sc.bescheid.S + sc.aenderung.S : pick === 'schreiben' ? sc.bescheid.S : sc[pick].S;
  const S2 = Math.max(0, ...Object.keys(sc).filter((id) => !fam2.includes(id)).map((id) => sc[id].S));
  let conf = S1 > 0 ? S1 / (S1 + S2) : 0;
  if (ruled && conf < 0.8) conf = 0.8; // eindeutige Konfliktregel
  const hits = pick === 'schreiben' ? sc.bescheid.hits : pick === 'aenderung' ? [...sc.aenderung.hits, ...sc.bescheid.hits] : sc[pick] ? sc[pick].hits : [];
  return { dtype: pick, conf, score: S1, hits, rules, flags, scores: Object.fromEntries(Object.entries(sc).map(([k, v]) => [k, v.S])) };
}

/* =========================================================================
   2 Themenbereich (Absender +5, stark +3, schwach +1, Kennnummer +2)
   ========================================================================= */
const AREAS = [
  { id: 'steuern', name: 'Steuern', snd: ['finanzamt', 'bundeszentralamt für steuern', 'steuerberater', 'lohnsteuerhilfeverein'], s: ['einkommensteuer', 'steuerbescheid', 'steuernummer', 'steuer-id', 'steueridentifikationsnummer', 'identifikationsnummer', 'veranlagungszeitraum', 'festgesetzte steuer', 'solidaritätszuschlag', 'kirchensteuer', 'erstattungsbetrag'], w: ['elster', 'vorauszahlung', 'werbungskosten', 'sonderausgaben'], n: ['steuernummer', 'steuerid'] },
  { id: 'lohn', name: 'Besoldung / Lohn', snd: ['landesamt für finanzen', 'landesamt für steuern und finanzen', 'bezügestelle', 'besoldungsstelle', 'personalstelle', 'dienstherr', 'personalabteilung', 'lohnbüro', 'arbeitgeber'], s: ['bezügemitteilung', 'besoldung', 'grundgehalt', 'besoldungsgruppe', 'erfahrungsstufe', 'familienzuschlag', 'entgeltabrechnung', 'bruttolohn', 'tarifgruppe', 'gehaltsabrechnung', 'lohnabrechnung', 'verdienstabrechnung', 'versorgungsbezüge', 'entgeltbescheinigung', 'abrechnung der brutto', 'bescheinigung nach § 108', 'gesamtbrutto', 'nettoentgelt', 'nettobezüge', 'bruttobezüge'], w: ['auszahlungsbetrag', 'nettobezüge', '=abzüge', 'lohnsteuerklasse', 'steuerklasse', 'personalnummer'], n: ['personalnummer'] },
  { id: 'kv', name: 'Krankenversicherung / Beihilfe', snd: ['krankenkasse', '=aok', 'aok plus', 'barmer', 'techniker krankenkasse', '=tk', 'dak-gesundheit', '=ikk', '=bkk', 'knappschaft', '=hkk', 'beihilfestelle', 'private krankenversicherung', 'die gesundheitskasse'], s: ['krankenversicherung', 'versichertennummer', 'beitragsbescheid', 'zusatzbeitrag', 'pauschale beihilfe', 'beihilfebescheid', 'leistungsabrechnung', '=beihilfe'], w: ['mitgliedschaft', 'familienversicherung', 'krankengeld', 'bonusprogramm', 'gesundheitskarte', 'zuzahlungsbefreiung', 'belastungsgrenze'], n: ['versichertennummer'] },
  { id: 'rente', name: 'Rente / Versorgung', snd: ['deutsche rentenversicherung', 'rentenversicherung', 'versorgungsstelle', 'zusatzversorgungskasse', '=vbl', 'renten service'], s: ['rentenversicherungsnummer', 'renteninformation', 'rentenauskunft', 'versorgungsauskunft', 'ruhegehaltfähige dienstzeit', 'versicherungsverlauf', 'kontenklärung', 'rentenbescheid', 'rentenanpassung'], w: ['entgeltpunkte', 'regelaltersgrenze'], n: ['rvnr'] },
  { id: 'versicherung', name: 'Versicherungen', snd: ['re:versicherung(?:s)?[ -]?(?:ag|se|gmbh|verein|vvag|a\\. ?g\\.)', '~versicherungen', 'allianz', '=huk', 'huk-coburg', '=ergo', '=axa', 'generali', 'r+v', '=devk', 'gothaer', 'signal iduna', '=lvm', 'provinzial', '=wgv', 'debeka', 'makler'], s: ['versicherungsschein', '=police', 'versicherungsnummer', 'schadennummer', 'haftpflicht', 'hausrat', 'rechtsschutz', 'berufsunfähigkeit', 'dienstunfähigkeit', 'kfz-haftpflicht', 'teilkasko', 'vollkasko', 'unfallversicherung'], w: ['beitragsanpassung', 'hauptfälligkeit', 'selbstbeteiligung', 'schadenfreiheitsklasse'], n: ['versicherungsnummer'] },
  { id: 'bank', name: 'Bank / Finanzen / Depot', snd: ['=bank', 'sparkasse', 'volksbank', 'raiffeisenbank', 'commerzbank', 'deutsche bank', 'postbank', '=ing', '=dkb', 'comdirect', 'consorsbank', 'trade republic', 'scalable capital', 'bausparkasse', 'targobank', '=n26', 'broker'], s: ['kontoauszug', 'depotauszug', 'jahressteuerbescheinigung', 'freistellungsauftrag', 'kreditvertrag', '=tilgung', 'sparplan', 'wertpapierabrechnung'], w: ['=iban', '=saldo', 'dividende', 'erträgnisaufstellung', 'entgeltinformation'] },
  { id: 'wohnen', name: 'Wohnen', snd: ['vermieter', 'hausverwaltung', 'stadtwerke', 'energieversorger', 'beitragsservice', 'ard zdf deutschlandradio', 'wohnungsbaugenossenschaft', 'wohnungsgenossenschaft', 'vonovia', '=e.on', 'vattenfall', '=enbw', 'envia', 'sachsenenergie', 'drewag'], s: ['mietvertrag', 'mieterhöhung', 'nebenkostenabrechnung', 'betriebskosten', '=kaution', 'grundsteuer', 'rundfunkbeitrag', 'beitragsnummer', 'zählernummer', 'jahresverbrauchsabrechnung', 'heizkostenabrechnung', 'betriebskostenabrechnung'], w: ['=abschlag', '=kwh', 'heizkosten', 'wohneinheit', '=miete', 'nettokaltmiete'], n: ['zaehlernummer', 'beitragsnummer'] },
  { id: 'auto', name: 'Auto', snd: ['hauptzollamt', 'zulassungsstelle', 'kfz-zulassung', 'werkstatt', '=tüv', 'dekra', '=gtü', 'autohaus', '=aral', '=shell', '=esso', 'totalenergies', '=jet', '=agip', '=avia', '=orlen'], s: ['kraftfahrzeugsteuer', 'kfz-steuer', 'kennzeichen', 'fahrzeug-identifizierungsnummer', 'fahrzeugidentifizierungsnummer', 'hauptuntersuchung', 'prüfbericht', 'inspektion', 'tankbeleg', 'zapfsäule', 'kraftstoff'], w: ['=liter', '=super', 'super e10', '=diesel', 'kilometerstand', 'zulassungsbescheinigung'], n: ['kennzeichen'] },
  { id: 'kauf', name: 'Kaufbelege / Garantie', snd: ['amazon', 'mediamarkt', 'media markt', '=saturn', '=otto', '=ikea', '=ebay', 'zalando', '=obi', 'bauhaus', 'hornbach', '=lidl', '=aldi', '=rewe', '=edeka', 'kaufland', 'rossmann', '=dm', 'cyberport', 'notebooksbilliger'], s: ['kaufbeleg', 'bestellnummer', 'artikelnummer', 'garantie', 'gewährleistung', 'seriennummer', 'lieferschein'], w: ['=versand', 'retoure', '=menge', 'stückpreis', 'einzelpreis'] },
  { id: 'abo', name: 'Abos / Verträge', snd: ['telekom', 'vodafone', '=o2', 'telefónica', 'telefonica', '1&1', 'congstar', 'freenet', 'netflix', 'spotify', '=sky', 'fitnessstudio', 'mcfit', '=verein'], s: ['mindestvertragslaufzeit', 'mindestlaufzeit', 'kündigungsfrist', 'vertragsverlängerung', '=monatlich', '=tarif', 'kundennummer', 'abonnement'], w: ['vertragszusammenfassung', 'preisanpassung', 'datenvolumen'], n: ['vertragsnummer', 'kundennummer'] },
  { id: 'arzt', name: 'Gesundheit / Arzt', snd: ['arztpraxis', '=praxis', 'gemeinschaftspraxis', 'zahnarzt', 'krankenhaus', '=klinik', 'klinikum', 'apotheke', 'abrechnungsstelle', '=pvs', 'dr. med', '=mvz'], s: ['privatrechnung', '=goä', '=goz', 'behandlungsdatum', 'diagnose', 'rezept', 'heil- und kostenplan', 'eigenanteil', '=zuzahlung', 'liquidation'], w: ['praxis', 'patient', 'patientin', 'termin'] },
  { id: 'behoerde', name: 'Behörden / Sonstiges', snd: ['=stadt', 'landeshauptstadt', 'stadtverwaltung', 'gemeinde', 'bürgeramt', 'bußgeldstelle', 'ordnungsamt', 'landratsamt', 'amtsgericht', 'polizeidirektion', 'bezirksamt'], s: ['bußgeldbescheid', 'verwarnungsgeld', 'anhörungsbogen', 'gebührenbescheid', 'melderegister'], w: ['kassenzeichen', 'geschäftszeichen'] },
  { id: 'familie', name: 'Familie / Kinder', snd: ['familienkasse', 'elterngeldstelle', 'jugendamt', '=kita', 'kindertagesstätte', 'grundschule', '=schule'], s: ['kindergeld', 'kindergeldnummer', 'elterngeld', 'kinderzuschlag', 'elternbeitrag', 'betreuungsvertrag'], w: ['schulbescheinigung', 'geburtsurkunde', 'kinderfreibetrag'], n: ['kindergeldnummer'] },
  { id: 'pflege', name: 'Pflege', snd: ['pflegekasse', 'medizinischer dienst', '=mdk'], s: ['pflegegrad', 'pflegegeld', 'begutachtung', 'pflegesachleistung', 'entlastungsbetrag'], w: ['pflegeberatung', 'verhinderungspflege'] },
  { id: 'behinderung', name: 'Behinderung / Teilhabe', snd: ['versorgungsamt', 'landesamt für soziales', 'integrationsamt', 'kommunaler sozialverband'], s: ['grad der behinderung', '=gdb', 'schwerbehindertenausweis', 'merkzeichen', 'feststellungsbescheid'], w: ['nachteilsausgleich', 'gleichstellung'] },
  { id: 'sozial', name: 'Arbeit / Sozialleistungen', snd: ['agentur für arbeit', 'bundesagentur für arbeit', 'jobcenter', 'sozialamt', 'wohngeldstelle'], s: ['arbeitslosengeld', 'bürgergeld', 'wohngeld', 'bewilligungsbescheid', 'aufhebungsbescheid', 'bedarfsgemeinschaft', 'weiterbewilligungsantrag'], w: ['leistungszeitraum', 'mitwirkungspflicht', 'meldeaufforderung'] },
  { id: 'bafoeg', name: 'Ausbildung / BAföG', snd: ['bundesverwaltungsamt', 'amt für ausbildungsförderung', 'studierendenwerk', 'studentenwerk', 'hochschule', 'universität'], s: ['=bafög', '=darlehen', 'rückzahlungsbescheid', 'förderungshöchstdauer', 'immatrikulationsbescheinigung'], w: ['matrikelnummer', 'semesterbeitrag', 'zeugnis'] },
  { id: 'kommunal', name: 'Kommunale Abgaben', snd: ['stadtkasse', 'gemeindekasse', 'abfallwirtschaft', 'zweckverband', 'stadtentwässerung', 'kämmerei'], s: ['abfallgebühren', 'müllgebühren', 'wassergebühren', 'abwassergebühren', 'hundesteuer', 'zweitwohnungsteuer', 'zweitwohnungssteuer', 'straßenreinigung', 'grundbesitzabgaben', 'grundsteuer'], w: ['kassenzeichen', 'veranlagung', '=behälter'] },
  { id: 'avfoerd', name: 'Altersvorsorge-Förderung', snd: ['zentrale zulagenstelle', 'zulagenstelle'], s: ['altersvorsorgezulage', 'zulagenantrag', '=riester', 'grundzulage', 'kinderzulage', 'vermögenswirksame leistungen', 'arbeitnehmersparzulage'], w: ['dauerzulageantrag', 'mindesteigenbeitrag'] },
  { id: 'dienst', name: 'Dienstrecht (Beamte)', snd: ['dienstherr', 'personalstelle', 'dienststelle', 'staatsministerium', 'ministerium'], s: ['ernennungsurkunde', '=beförderung', '!versetzung', 'abordnung', 'dienstunfall', '=beurteilung', 'trennungsgeld', 'reisekostenabrechnung', 'umzugskostenvergütung'], w: ['dienstposten', 'planstelle', 'amtsbezeichnung'] },
  { id: 'ausweise', name: 'Ausweise und Dokumente', snd: ['bürgeramt', 'bürgerbüro', 'fahrerlaubnisbehörde', 'ausländerbehörde', 'standesamt'], s: ['personalausweis', 'reisepass', 'führerschein', 'fahrerlaubnis', 'aufenthaltstitel', 'gültig bis'], w: ['=abholung', '=gebühr', 'dokumentennummer'] },
  { id: 'inkasso', name: 'Inkasso / Vollstreckung', snd: ['inkasso', 'gerichtsvollzieher', 'vollstreckungsgericht', 'rechtsanwalt', 'rechtsanwälte', 'kanzlei', 'creditreform', 'infoscore', 'riverty', '=paigo', 'intrum'], s: ['inkasso', 'vollstreckungsbescheid', 'gerichtsvollzieher', 'pfändung', 'vermögensauskunft', 'mahnbescheid'], w: ['hauptforderung', '=titel', 'ratenzahlung'] },
  { id: 'reisen', name: 'Reisen / Mobilität', snd: ['deutsche bahn', 'db fernverkehr', 'lufthansa', 'eurowings', 'ryanair', 'condor', '=tui', 'reiseveranstalter', 'verkehrsverbund', 'flixbus'], s: ['fahrkarte', 'flugticket', 'buchungsbestätigung', 'reisebestätigung', 'deutschlandticket', 'fahrgastrechte'], w: ['buchungsnummer', 'abfahrt', 'sitzplatz', 'verspätung'] },
];
const AREAM = Object.fromEntries(AREAS.map((a) => [a.id, a]));
function rxAreas(P, X) {
  const H = { ntk: P.H.ntk + ' \n ' + norm(X.sender || ''), words: null };
  const out = [];
  for (const a of AREAS) {
    let snd = null;
    for (const sp of a.snd || []) { const h = kwHit(H, sp); if (h) { snd = h.label.replace(/^re:.*/, 'Versicherer'); break; } }
    const r = rxScore(P, a, X.ids, snd);
    if (a.id === 'lohn' && X.lohnCtx) { r.S += 8; r.hits.unshift('Lohn-/Gehaltsabrechnung erkannt'); }
    if (a.id === 'steuern' && X.lohnCtx) r.S = Math.max(0, r.S - 6); // Steuer-ID/Steuerklasse auf der Lohnabrechnung sind kein Steuerbescheid
    if (['kv', 'rente', 'pflege'].includes(a.id) && X.lohnCtx) r.S = Math.max(0, r.S - 12); // Krankenkasse/RV-Beiträge stehen auf jeder Lohnabrechnung
    if (r.S > 0) out.push({ id: a.id, ...r });
  }
  return out.sort((x, y) => y.S - x.S);
}
/* Rechtsgebiet für die Einspruchs-/Widerspruchsfrist eines Bescheids */
function rxLaw(rid, P, dtype) {
  if (dtype === 'mahnbescheid') return 'zpo692'; if (dtype === 'vollstreckung') return 'zpo700'; if (dtype === 'bussgeld') return 'owig';
  const t = P ? P.nt : '';
  if (rid === 'steuern' || (rid === 'familie' && /kindergeld|familienkasse/.test(t)) || /hauptzollamt|kraftfahrzeugsteuer/.test(t)) return 'ao';
  if (/beihilfe/.test(t) && rid === 'kv' && !/krankenkasse|aok|versichertennummer/.test(t)) return 'vwvfg';
  if (['kv', 'pflege', 'rente', 'behinderung', 'sozial'].includes(rid) || (rid === 'familie' && /elterngeld/.test(t))) return 'sgb';
  return 'vwvfg';
}
const LAWS = { ao: 'Abgabenordnung (Finanzamt, Familienkasse, Zoll)', sgb: 'Sozialrecht (Kranken-, Pflege-, Rentenversicherung, Jobcenter …)', vwvfg: 'Verwaltungsrecht (Gebühren, Beitragsservice, BAföG, Besoldung …)', zpo692: 'Gerichtlicher Mahnbescheid', zpo700: 'Vollstreckungsbescheid', owig: 'Bußgeldbescheid' };
/* Branche für Sonderkündigungsrechte */
function rxSector(rid, P) {
  const t = P ? P.nt : '';
  if (/zusatzbeitrag/.test(t) && (rid === 'kv' || /krankenkasse|aok/.test(t))) return 'sgbv';
  if (rid === 'versicherung' || /versicherungsschein|versicherungsnummer|beitragsanpassung|beitragserhoehung/.test(t) && !/krankenkasse/.test(t)) return 'vvg';
  if (/\bstrom|\bgas\b|erdgas|energieliefer|arbeitspreis|grundpreis|kwh/.test(t)) return 'enwg';
  if (/mobilfunk|internet|festnetz|dsl|glasfaser|telekommunikation|rufnummer|datenvolumen|telekom|vodafone|o2|1&1/.test(t)) return 'tkg';
  return null;
}

/* =========================================================================
   3 Inhalte extrahieren
   ========================================================================= */
const ORG = /eigenbetrieb|zweckverband|landratsamt|landkreis|klinikum|krankenhaus|ministerium|direktion|behörde|gmbh|\bag\b|\bkg\b|e\.\s?v\.|praxis|\bdr\.|stadtwerke|versicherung|bank|sparkasse|amt\b|kasse|verwaltung|service|zentrum|klinik|hochschule|universit|landes|bundes|stadt |gemeinde|kreis|rechtsanw|kanzlei|werke\b|telekom|vodafone|\bsteuerberat|inkasso|gericht/i;
const PAYROLL_RX = /(Landesamt für Steuern und Finanzen|Landesamt für Finanzen|Landesamt für Besoldung und Versorgung(?: [A-ZÄÖÜ][\wäöüß-]+(?:-[A-ZÄÖÜ][\wäöüß]+)?)?|Niedersächsisches Landesamt für Bezüge und Versorgung|Landesamt für Bezüge und Versorgung|Landesbesoldungsamt|Bundesverwaltungsamt|Zentrale Besoldungs- und Versorgungsstelle|Bezügestelle(?: [A-ZÄÖÜ][\wäöüß-]+)?|Kommunaler Versorgungsverband(?: [A-ZÄÖÜ][\wäöüß-]+)*|Oberfinanzdirektion(?: [A-ZÄÖÜ][\wäöüß-]+)?|Zentrale Gehaltsstelle)/;
/* Sozialversicherungsträger, Finanzamt usw. stehen auf jeder Lohnabrechnung (Krankenkasse, Betriebsstättenfinanzamt) – sie sind dort nie der Absender */
const SV_RX = /\b(aok|barmer|techniker|tk|dak|ikk|bkk|knappschaft|hkk|krankenkasse|krankenversicherung|pflegekasse|rentenversicherung|drv|bundesagentur|agentur fuer arbeit|finanzamt|zusatzversorgung|vbl|beihilfe|minijob-zentrale|berufsgenossenschaft)\b/;
const KNOWN_SENDERS = ['AOK PLUS', 'Techniker Krankenkasse', 'BARMER', 'DAK-Gesundheit', 'Deutsche Rentenversicherung Bund', 'Deutsche Rentenversicherung', 'ARD ZDF Deutschlandradio Beitragsservice', 'Familienkasse', 'Bundesagentur für Arbeit', 'Jobcenter', 'Hauptzollamt', 'Landesamt für Steuern und Finanzen', 'Bundeszentralamt für Steuern', 'Zentrale Zulagenstelle für Altersvermögen', 'Deutsche Telekom', 'Telekom Deutschland', 'Vodafone', 'Telefónica Germany', '1&1', 'Amazon', 'Deutsche Bahn', 'DB Fernverkehr', 'Zentrales Mahngericht', 'Bundesverwaltungsamt'];
const FUEL_BRANDS = [['aral', 'Aral'], ['shell', 'Shell'], ['esso', 'Esso'], ['totalenergies', 'TotalEnergies'], ['total', 'TotalEnergies'], ['jet', 'JET'], ['star', 'star'], ['agip', 'Agip'], ['eni', 'Eni'], ['avia', 'AVIA'], ['hem', 'HEM'], ['orlen', 'ORLEN'], ['bft', 'BFT'], ['raiffeisen', 'Raiffeisen'], ['westfalen', 'Westfalen'], ['omv', 'OMV'], ['q1', 'Q1'], ['tamoil', 'Tamoil'], ['oil!', 'OIL!']];
const NUMW = { ein: 1, eine: 1, einem: 1, einer: 1, zwei: 2, drei: 3, vier: 4, fuenf: 5, sechs: 6, sieben: 7, acht: 8, zehn: 10, zwoelf: 12, vierzehn: 14, einundzwanzig: 21, dreissig: 30 };
const MONTHS = { januar: 1, februar: 2, maerz: 3, april: 4, mai: 5, juni: 6, juli: 7, august: 8, september: 9, oktober: 10, november: 11, dezember: 12 };
const MONTH_RE = 'januar|februar|maerz|april|mai|juni|juli|august|september|oktober|november|dezember';
const hasWord = (t, k) => new RegExp('(^|[^a-z0-9])' + reEsc(norm(k)) + '($|[^a-z0-9])').test(t);
const ID_GENERIC = [
  ['aktenzeichen', /\b(?:aktenzeichen|az\.)/i], ['geschaeftszeichen', /gesch(?:ä|ae)ftszeichen/i], ['kassenzeichen', /kassenzeichen/i],
  ['rechnungsnummer', /rechnungs-?\s?(?:nummer|nr\.?)|rechnung\s(?:nr\.?|nummer)|beleg-?\s?nr\.?|bon-?\s?nr\.?/i], ['kundennummer', /kunden-?\s?(?:nummer|nr\.?)/i], ['vertragsnummer', /vertrags-?\s?(?:nummer|nr\.?|konto)/i],
  ['versicherungsnummer', /versicherungs(?:schein)?-?\s?(?:nummer|nr\.?)/i], ['mitgliedsnummer', /mitglieds-?\s?(?:nummer|nr\.?)/i], ['beitragsnummer', /beitrags-?\s?(?:nummer|nr\.?)/i],
  ['personalnummer', /personal-?\s?(?:nummer|nr\.?)/i], ['geschaeftsnummer', /gesch(?:ä|ae)fts-?\s?(?:nummer|nr\.?)/i], ['buchungsnummer', /buchungs-?\s?(?:nummer|nr\.?|code)/i],
  ['sendungsnummer', /sendungs-?\s?(?:nummer|nr\.?)/i], ['kindergeldnummer', /kindergeld-?\s?(?:nummer|nr\.?)/i], ['zaehlernummer', /z(?:ä|ae)hler-?\s?(?:nummer|nr\.?)/i],
  ['vorgangsnummer', /vorgangs-?\s?(?:nummer|nr\.?)/i], ['bestellnummer', /bestell-?\s?(?:nummer|nr\.?)/i], ['seriennummer', /serien-?\s?(?:nummer|nr\.?)/i], ['artikelnummer', /artikel-?\s?(?:nummer|nr\.?)/i],
];
function cleanIdVal(s) {
  const toks = String(s || '').trim().split(/\s+/); const keep = [];
  for (const tk of toks) { if (/[a-zäöü]{2,}/.test(tk) || keep.length >= 4 || /^\d{1,2}\.\d{1,2}\.\d{2,4}$/.test(tk)) break; keep.push(tk); }
  const v = keep.join(' ').replace(/[.,;:\-\/]+$/, '');
  return v.length >= 4 && /\d/.test(v) ? v : '';
}
function rxIds(raw) {
  const ids = {};
  const lines = raw.split('\n');
  const findAfter = (labelRe, valRe) => {
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(labelRe); if (!m) continue;
      const rest = lines[i].slice(m.index + m[0].length).replace(/^[\s:.#]+/, '');
      const v = valRe ? (rest.match(valRe) || (lines[i + 1] || '').match(valRe) || [])[0] : cleanIdVal(rest) || (rest.trim() ? '' : cleanIdVal(lines[i + 1] || ''));
      if (v) return v.trim();
    }
    return '';
  };
  const sn = findAfter(/steuer-?\s?(?:nummer|nr\.?)|st\.?\s?-?nr\.?/i, /\d{2,3}\s?\/\s?\d{3,4}\s?\/\s?\d{4,5}/) || (raw.match(/\b\d{2,3}\/\d{3,4}\/\d{4,5}\b/) || [])[0];
  if (sn) ids.steuernummer = sn.replace(/\s/g, '');
  const sid = findAfter(/identifikationsnummer|steuer-?\s?id\b|idnr\.?/i, /\b\d{2}\s?\d{3}\s?\d{3}\s?\d{3}\b/); if (sid) ids.steuerid = sid.replace(/\s/g, '');
  const kv = findAfter(/(?:kranken)?versicherten-?\s?(?:nummer|nr\.?)/i, /\b[A-Z]\s?\d{9}\b/); if (kv) ids.versichertennummer = kv.replace(/\s/g, '');
  const rv = raw.match(/\b\d{2}\s?\d{6}\s?[A-Z]\s?\d{3}\b/); if (rv && /rentenversicherung|versicherungsnummer/i.test(raw)) ids.rvnr = rv[0].replace(/\s/g, '');
  const kz = findAfter(/(?:amtl(?:iches|\.)?\s*)?(?:kfz-?\s?)?kennzeichen/i, /\b[A-ZÄÖÜ]{1,3}[- ][A-Z]{1,2}\s?\d{1,4}[EH]?\b/); if (kz) ids.kennzeichen = kz;
  for (const [k, re] of ID_GENERIC) { if (ids[k]) continue; const v = findAfter(re); if (v) ids[k] = v; }
  if (ids.versicherungsnummer && /^\d{2}\s?\d{6}\s?[A-Z]\s?\d{3}$/.test(ids.versicherungsnummer)) { ids.rvnr = ids.versicherungsnummer.replace(/\s/g, ''); delete ids.versicherungsnummer; }
  const iban = raw.match(/\bDE\s?\d{2}(?:\s?\d{4}){4}\s?\d{2}\b/); if (iban) ids.iban = iban[0].replace(/\s/g, '');
  const gl = raw.match(/\bDE\d{2}\s?ZZZ\s?\d{8,11}\b/i); if (gl) ids.glaeubigerid = gl[0].replace(/\s/g, '').toUpperCase();
  const mr = raw.match(/mandatsreferenz(?:nummer)?\s*[:.]?\s*([A-Z0-9][A-Z0-9\-\/]{3,34})/i); if (mr) ids.mandatsref = mr[1];
  return ids;
}
const REF_ORDER = {
  rechnung: ['rechnungsnummer', 'kundennummer', 'vertragsnummer', 'aktenzeichen'],
  bescheid: ['steuernummer', 'aktenzeichen', 'kassenzeichen', 'geschaeftszeichen', 'geschaeftsnummer', 'versichertennummer', 'rvnr', 'kindergeldnummer', 'personalnummer', 'beitragsnummer'],
  vertrag: ['vertragsnummer', 'versicherungsnummer', 'kundennummer', 'mitgliedsnummer'],
  dok: ['aktenzeichen', 'geschaeftszeichen', 'vorgangsnummer', 'buchungsnummer', 'bestellnummer', 'kundennummer', 'vertragsnummer', 'versicherungsnummer', 'mitgliedsnummer', 'rechnungsnummer', 'steuernummer', 'personalnummer', 'sendungsnummer'],
};
function rxRef(ids, dtype) {
  const order = REF_ORDER[dtFam(dtype)] || REF_ORDER.dok;
  for (const k of [...order, ...REF_ORDER.dok]) if (ids[k]) return ids[k];
  return '';
}
/* Identifikationsnummern maskiert anzeigen (Abschnitt 3) */
function rxMask(k, v) {
  v = String(v || '');
  if (k === 'iban') { const c = v.replace(/\s/g, ''); return `${c.slice(0, 4)} •••• ${c.slice(-4)}`; }
  if (k === 'steuerid') return `${v.slice(0, 2)} ••• ••• ${v.slice(-3)}`;
  if (k === 'versichertennummer' || k === 'rvnr') return v.slice(0, 1) + '•'.repeat(Math.max(3, v.length - 5)) + v.slice(-4);
  return v;
}
const MASKED = new Set(['iban', 'steuerid', 'versichertennummer', 'rvnr']);
/* Datumswerte mit Rolle (Abschnitt 4) */
function rxDates(raw) {
  const out = []; const now = new Date(); const maxY = now.getFullYear() + 12;
  const push = (i, len, d, mo, y) => {
    y = +y; if (y < 100) y += 2000; d = +d; mo = +mo;
    if (mo < 1 || mo > 12 || d < 1 || d > 31 || y < 1950 || y > maxY) return;
    out.push({ s: `${y}-${pad(mo)}-${pad(d)}`, i, len });
  };
  let m;
  const reN = /(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4}|\d{2})(?!\d)/g; while ((m = reN.exec(raw))) push(m.index, m[0].length, m[1], m[2], m[3]);
  const reW = /(\d{1,2})\.\s?(Januar|Februar|März|Maerz|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\s+(\d{4})/gi;
  while ((m = reW.exec(raw))) push(m.index, m[0].length, m[1], MONTHS[norm(m[2])], m[3]);
  const reI = /\b(\d{4})-(\d{2})-(\d{2})\b/g; while ((m = reI.exec(raw))) push(m.index, m[0].length, m[3], m[2], m[1]);
  out.sort((a, b) => a.i - b.i);
  for (const x of out) {
    const pre = norm(raw.slice(Math.max(0, x.i - 46), x.i)).replace(/[^a-z0-9 .,:\/-]/g, ' ').replace(/\s+/g, ' ');
    const post = norm(raw.slice(x.i + x.len, x.i + x.len + 30));
    let r = 'none';
    const ls = raw.lastIndexOf('\n', x.i) + 1, le = raw.indexOf('\n', x.i); const line = norm(raw.slice(ls, le < 0 ? raw.length : le));
    const prevLine = norm(raw.slice(raw.lastIndexOf('\n', Math.max(0, ls - 2)) + 1, Math.max(0, ls - 1)));
    const y0 = +x.s.slice(0, 4);
    if (/(geboren|geb\.|geb-|geb |geburtsdatum|geburtstag)\s*(am|datum)?\s*:?\s*$/.test(pre) || /geb(urts|\.|-|oren)/.test(line) && !/(datum|vom)\s*:?\s*$/.test(pre) || y0 < new Date().getFullYear() - 18) r = 'birth';
    else if (/(eintritt|eintrittsdatum|beschaeftigt seit|beschaeftigungsbeginn|beginn der beschaeftigung|austritt|austrittsdatum|ende der beschaeftigung|betriebszugehoerigkeit)\s*(am|seit|zum)?\s*:?\s*$/.test(pre) || /eintritt|austritt|beschaeftigungsbeginn/.test(line)) r = 'employ';
    else if (/geburtsdatum|eintritt/.test(prevLine) && !/datum\s*:?\s*$/.test(pre)) r = 'birth';
    else if (/(ihr(e|em|en|es)?|unser(e|em|er)?) (schreiben|antrag|nachricht|anfrage|e-mail|email|mail|brief|telefonat|gespraech|bestellung|auftrag) vom\s*:?\s*$/.test(pre) || /rechnung(?:snummer| nr\.?)?\s?[\w\-\/.]{0,20} vom\s*:?\s*$/.test(pre)) r = 'refdate';
    else if (/bescheid(es|e)? vom\s*:?\s*$/.test(pre)) r = 'prevb';
    else if (/(abbuchung|einzug|abgebucht|lastschrifteinzug|belastung|buchen wir|ziehen wir)\s*(am|zum|ab)?\s*(dem)?\s*:?\s*$/.test(pre) || /^\s*(von ihrem konto )?(abgebucht|eingezogen)/.test(post)) r = 'debit';
    else if (/(faellig|zahlbar|spaetestens|bis zum|bis spaetestens|einzureichen bis|vorzulegen bis|zahlungsziel|bitte bis|ueberweisen sie bis|zahlen sie bis)\s*(am|bis|zum)?\s*:?\s*$/.test(pre)) r = 'due';
    else if (/(gueltig bis|ablaufdatum|gueltigkeit|gueltig)\s*:?\s*$/.test(pre)) r = 'valid';
    else if (/(ausgestellt|ausstellungsdatum|ausgestellt am|erteilt am)\s*(am)?\s*:?\s*$/.test(pre)) r = 'issued';
    else if (/(lieferdatum|liefertermin|geliefert am|zugestellt am|voraussichtliche lieferung|lieferung)\s*(am|bis)?\s*:?\s*$/.test(pre)) r = 'delivery';
    else if (/(vertragsbeginn|versicherungsbeginn|laufzeitbeginn|beginn der laufzeit|mitglied seit|vertragsstart|beginn)\s*(am|zum|ab)?\s*:?\s*$/.test(pre)) r = 'start';
    else if (/(laufzeit bis|vertragsende|ende der (mindest)?(vertrags)?laufzeit|ablauf|endet am|endet zum|laeuft bis|mindestlaufzeit bis|vertragslaufzeit bis|vertrag endet|beendet zum|kuendigung zum|wirksam zum|vertragsende zum)\s*(am|zum)?\s*:?\s*$/.test(pre)) r = 'end';
    else if (/(gilt ab|gelten ab|ab dem|wirksam ab|mit wirkung (vom|zum|ab)|gueltig ab|erhoeht sich (ab|zum)|aendert sich (ab|zum)|ab)\s*:?\s*$/.test(pre)) r = 'effective';
    else if (/(datum|vom|den|stand|erstellt am|druckdatum|bescheiddatum|rechnungsdatum|belegdatum|ausstellungsdatum|schreiben vom)\s*:?\s*$/.test(pre)) r = 'doc';
    x.role = r; x.pre = pre;
  }
  return out;
}
/* Werte einer Lohn-/Bezügeabrechnung lesen.
   Aufbau nach DATEV-Brutto/Netto-Abrechnung, KIDICAP-Bezügemitteilung (LSF Sachsen), Bezügemitteilung LfF Bayern:
   Gesamtbrutto → gesetzliche Abzüge → Netto (Nettobezüge / gesetzliches Netto / Netto-Verdienst) → persönliche Abzüge → Auszahlungsbetrag → Überweisungsbetrag.
   Jahreswerte (Verdienstbescheinigung, Lohnkonto, kumuliert) und Spalte „Vormonate“ werden nicht als Monatswert genommen. */
const LOHN_F = {
  payout: [[/ueberweisungsbetrag|gesamtbetrag ?\/ ?ueberweisung/, 5, 'Überweisungsbetrag'], [/auszahlungsbetrag|auszahlbetrag|ausgezahlter betrag|auszahlung netto|zahlbetrag/, 4, 'Auszahlungsbetrag'], [/(?:^|[^a-z-])ueberweisung(?![a-z])/, 3, 'Überweisung'], [/gutschrift auf (?:ihr )?konto|auszahlung auf (?:ihr )?konto/, 3, 'Gutschrift auf Konto'], [/(?:^|[^a-z-])auszahlung(?![a-z])/, 2, 'Auszahlung']],
  netto: [[/gesetzliches netto|nettobezuege(?! ?\/)|netto-bezuege(?! ?\/)|nettoverdienst|netto-verdienst|nettoentgelt|nettolohn|nettogehalt|nettobetrag/, 2, 'Netto'], [/(?:^|[^a-z\/-])netto(?![a-z\/-])/, 0, 'Netto']],
  brutto: [[/gesamtbrutto|gesamt-brutto|gesamt brutto|brutto gesamt|summe (?:der )?brutto(?:bezuege)?|bruttobezuege gesamt|summe (?:der )?verguetung|summe (?:der )?bezuege/, 3, 'Gesamtbrutto'], [/bruttobezuege|brutto-bezuege|bruttoverdienst|brutto-verdienst|bruttoentgelt|bruttogehalt|bruttolohn/, 2, 'Brutto'], [/steuerbrutto|steuer-brutto|stpfl\.? ?brutto|steuerpflichtiges brutto/, 1, 'Steuerbrutto'], [/(?:^|[^a-z\/-])brutto(?![a-z\/-])/, 0, 'Brutto']],
};
const LOHN_NOPAY = /vb[ -]?ueberweisung|vl[ -]?ueberweisung|vermoegenswirks|ueberweisung (?:an|der) (?:vb|vl)|bausparkasse|zahlung erfolgt|auszahlung erfolgt/;
const LOHN_YEAR = /jahreswerte|jahressumme|verdienstbescheinigung|aufgelaufene|kumuliert|lohnkonto|seit jahresbeginn|jahresbetraeg|bisherige werte|^jahreswert/;
function lohnValues(lines) {
  const N = lines.map((l) => norm(l)); const AM = /(^|[^\d.,])([-−]\s?)?(\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2})(?![\d%]|\s?%)/g;
  const amts = (str) => [...str.matchAll(AM)].map((m) => ({ v: parseAmount(m[3]), neg: !!m[2], at: m.index + m[1].length })).filter((x) => x.v != null);
  const allLab = new RegExp(Object.values(LOHN_F).flat().map((x) => x[0].source).join('|'));
  const C = { payout: [], netto: [], brutto: [] };
  let yr = 0;
  for (let i = 0; i < N.length; i++) {
    const n = N[i]; if (/^\[spaltenwerte\]/.test(n)) yr = 0;
    if (LOHN_YEAR.test(n)) yr = 7; const isYear = yr > 0 || /^jahreswert/.test(n); if (yr > 0) yr--;
    for (const [f, defs] of Object.entries(LOHN_F)) for (const [re, pri, lab] of defs) {
      const g = new RegExp(re.source, 'g'); let m;
      while ((m = g.exec(n))) {
        if (f === 'payout' && LOHN_NOPAY.test(n)) continue;
        const rest = n.slice(m.index + m[0].length); const nextLab = rest.search(allLab);
        let a = amts(rest).filter((x) => nextLab < 0 || x.at < nextLab);
        // Wert in der nächsten Zeile (Bezeichnung über dem Betrag, eine Spalte)
        if (!a.length && !/[a-z]{3}/.test(rest.replace(/eur|euro|monat|lfd|laufend/g, ''))) {
          for (let j = i + 1; j <= i + 2 && j < N.length; j++) { if (!N[j].trim()) continue; const nn = N[j]; if (/[a-z]{4}/.test(nn.replace(/eur|euro/g, ''))) break; const b = amts(nn); if (b.length === 1) a = b; break; }
        }
        if (a.length && !a[0].neg && a[0].v > 0) C[f].push({ v: a[0].v, pri, lab, i, year: isYear });
      }
    }
    // Tabellenzeile: mehrere Bezeichnungen nebeneinander, Beträge in der Zeile darunter (Zuordnung nach Reihenfolge)
    const segs = lines[i].split(/\s{2,}|\t|\s\|\s/).map((x) => x.trim()).filter(Boolean);
    if (segs.length >= 2 && !amts(n).length && segs.some((x) => allLab.test(norm(x)))) {
      const j = N.findIndex((x, k) => k > i && x.trim()); if (j > 0 && j <= i + 2) {
        const vs = lines[j].split(/\s{2,}|\t|\s\|\s/).map((x) => x.trim()).filter(Boolean);
        if (vs.length === segs.length && vs.every((x) => /^[-−]?\s?\d[\d.]*,\d{2}\s*(?:€|eur)?$/i.test(x))) segs.forEach((sg, k) => {
          const ns = norm(sg); for (const [f, defs] of Object.entries(LOHN_F)) for (const [re, pri, lab] of defs) if (re.test(ns) && !(f === 'payout' && LOHN_NOPAY.test(ns))) { const v = parseAmount(vs[k].replace(/[^\d.,]/g, '')); if (v > 0 && !/^[-−]/.test(vs[k])) C[f].push({ v, pri, lab, i, year: isYear || /^jahres/.test(ns) }); }
        });
      }
    }
  }
  const order = (list) => [...list].sort((a, b) => b.pri - a.pri || (a.year - b.year) || a.i - b.i);
  const why = {};
  const pickF = (f, ok) => { for (const c of order(C[f])) if (!c.year && ok(c.v)) { why[f] = c.lab; return c.v; } for (const c of order(C[f])) if (ok(c.v)) { why[f] = c.lab; return c.v; } return null; };
  let payout = pickF('payout', () => true);
  let brutto = pickF('brutto', (v) => !payout || (v >= payout * 0.98 && v <= payout * 4));
  // Plausibel: Netto liegt zwischen Auszahlung und Brutto
  let netto = pickF('netto', (v) => (!brutto || v <= brutto * 1.001) && (!payout || v >= payout * 0.6));
  if (!payout && netto) { payout = netto; why.payout = why.netto; }
  if (!brutto) brutto = pickF('brutto', (v) => !payout || v >= payout * 0.98);
  if (payout && brutto && payout > brutto * 1.5) brutto = null; // Brutto vermutlich aus Jahreswerten
  return { payout, netto, brutto, why };
}
function rxExtract(P, ctx = {}) {
  const X = { ids: {}, flags: {}, contract: {}, warnings: [] };
  const raw = P.raw, t = P.nt, lines = P.lines;
  if (raw.replace(/\s/g, '').length < 15) { X.empty = true; return X; }

  // Lohn-/Bezügeabrechnung? (Bezeichnungen nach § 1 EBV und den Mustern von DATEV, LSF Sachsen, LfF Bayern, LBV NRW, NLBV)
  const lohnCtx = /entgeltbescheinigung|entgeltabrechnung|lohnabrechnung|gehaltsabrechnung|verdienstabrechnung|bezuegemitteilung|bezuegeabrechnung|gehaltsmitteilung|besoldungsmitteilung|mitteilung ueber (?:die|ihre) bezuege|verguetungsmitteilung|mitteilung (?:ihrer|ueber ihre|der) verguetung|verguetungsabrechnung|verguetungsbestandteile|tabellenentgelt|abrechnung der (brutto|bezuege)|brutto ?[\/-] ?netto-abrechnung|auszahlungsbetrag|nettobezuege|nettoentgelt|gesamt-?brutto|netto-?verdienst|gesetzliches netto/.test(t)
    && !/lohnsteuerbescheinigung|elektronischen lohnsteuer/.test(t.slice(0, 400));
  X.lohnCtx = lohnCtx;
  // ---------- Absender ----------
  const headRaw = P.headLines.join('\n');
  if (lohnCtx) {
    // Abrechnung: Absender ist die abrechnende Stelle bzw. der Arbeitgeber – nie Krankenkasse, Rentenversicherung oder Finanzamt
    const lab = lines.map((l) => l.trim()).map((l) => l.match(/^(?:arbeitgeber|firma|absender)\s*[:.]?\s+([^\d·|]{3,60})$/i)).find(Boolean);
    const po = raw.match(PAYROLL_RX);
    // Rücksendezeile „Firma · Straße · PLZ Ort“ → nur der erste Teil
    const head = lines.map((l) => l.trim().split(/\s[·|•\-–]\s(?=.*\d{5})/)[0].trim()).filter(Boolean).slice(0, 10);
    const org = head.find((l) => l.length >= 4 && l.length <= 60 && !/^\d/.test(l) && !SV_RX.test(norm(l)) && !/datum|seite|telefon|e-mail|www\.|straße|str\.|postfach|\d{5}\s|bankverbindung|iban|abrechnung|bescheinigung|mitteilung|personal/i.test(l) && ORG.test(l));
    const kn = [...(ctx.senders || []), ...KNOWN_SENDERS].filter((x) => norm(x).length >= 5 && !SV_RX.test(norm(x))).sort((a, b) => b.length - a.length).find((x) => hasWord(P.H.ntk, x));
    // sonst: erste Zeile des Briefkopfs, wenn sie wie ein Name aussieht (nicht Anrede/Adresse/Abrechnungstitel)
    const first = head.find((l) => l.length >= 5 && l.length <= 60 && /^[A-ZÄÖÜ]/.test(l) && /[a-zäöüß]{3}/.test(l) && !/\d/.test(l) && !SV_RX.test(norm(l)) && !/^(herrn?|frau|familie|an\b|seite)/i.test(l) && !/abrechnung|bescheinigung|mitteilung|verdienst|vergütung|bezüge|entgelt/i.test(l));
    const pick = po ? po[1] : lab ? lab[1] : org || kn || first;
    if (pick) X.sender = pick.replace(/[,;:·|]+$/, '').trim();
  }
  const fa = lohnCtx ? null : headRaw.match(/Finanzamt\s+([A-ZÄÖÜ][\wäöüß\-]+(?:[ -][A-ZÄÖÜ][\wäöüß]+)?)/) || raw.match(/Finanzamt\s+([A-ZÄÖÜ][\wäöüß\-]+(?:[ -][A-ZÄÖÜ][\wäöüß]+)?)/);
  if (fa && !/^(Steuernummer|Steuer|Datum|Telefon|Postfach|Bitte)$/.test(fa[1])) X.sender = 'Finanzamt ' + fa[1];
  else if (!lohnCtx) {
    const cands = [...(ctx.senders || []), ...KNOWN_SENDERS].filter((s) => norm(s).length >= 5);
    cands.sort((x, y) => y.length - x.length);
    // Reihenfolge nach DIN 5008: bekannter Absender im Briefkopf → Firmenzeile im Briefkopf → bekannter Absender im Text (nie aus der Fußzeile)
    const hn = P.H.ntk;
    for (const s of cands) { if (hasWord(hn, s)) { X.sender = s; break; } }
    const head = lines.map((l) => l.trim()).filter(Boolean).slice(0, 8);
    const orgLine = head.find((l) => l.length >= 4 && l.length <= 50 && /[A-Za-zÄÖÜäöü]{3}/.test(l) && !/^\d/.test(l) && !/datum|seite|telefon|e-mail|www\.|straße|str\.|postfach|\d{5}\s|bankverbindung|iban/i.test(l) && ORG.test(l));
    if (orgLine && (!X.sender || norm(orgLine).includes(norm(X.sender)))) X.sender = orgLine.replace(/[,;:·|]+$/, '').trim();
    if (!X.sender) for (const s of cands) { if (hasWord(P.ntk, s)) { X.sender = s; break; } }
    if (!X.sender) { const rs = head.find((l) => /[·|•,-]\s*.{2,40}\s*[·|•,-]\s*\d{5}\s+[A-ZÄÖÜ]/.test(l)); if (rs) { const nm = rs.split(/\s[·|•,-]\s|\s*[·|•]\s*/)[0].trim(); if (nm.length >= 4 && !/\d{5}/.test(nm)) X.sender = nm; } }
  }

  // ---------- Betreff ----------
  const bt = raw.match(/(?:^|\n)\s*(?:betreff|betr\.|betrifft)\s*[:.]?\s*([^\n]{4,90})/i);
  if (bt) X.subject = bt[1].trim();
  else if (P.subject) X.subject = P.subject;
  else {
    const sl = lines.slice(0, Math.max(10, Math.ceil(lines.length * 0.45))).map((l) => l.trim())
      .find((l) => l.length >= 8 && l.length <= 90 && /bescheid|rechnung|abrechnung|mitteilung|bescheinigung|vertrag|kündigung|mahnung|erinnerung|einladung|bestätigung|information|auskunft|anpassung|erhöhung|beitrag|police|versicherungsschein/i.test(l) && !/^(sehr|bitte|mit freundlichen)/i.test(l) && !/:\s*\S/.test(l.slice(0, 20)));
    if (sl) X.subject = sl;
  }

  // ---------- Kennnummern ----------
  X.ids = rxIds(raw);

  // ---------- Datumswerte ----------
  const D = rxDates(raw); X.dates = D;
  const maxIso = addDays(today(), 7);
  // Zeiträume
  let m;
  const reP = /(\d{1,2}\.\d{1,2}\.(?:\d{4}|\d{2}))\s*(?:-|–|—|bis(?:\s+zum|\s+einschl(?:ie(?:ß|ss)lich|\.))?)\s*(\d{1,2}\.\d{1,2}\.(?:\d{4}|\d{2}))/gi;
  const toIso = (s) => { const [d, mo, y] = s.split('.').map(Number); const yy = y < 100 ? 2000 + y : y; return mo >= 1 && mo <= 12 && d >= 1 && d <= 31 ? `${yy}-${pad(mo)}-${pad(d)}` : null; };
  const periods = [];
  while ((m = reP.exec(raw))) {
    const a = toIso(m[1]), b = toIso(m[2]); if (!a || !b || a >= b || (fromIso(b) - fromIso(a)) / 86400000 > 800) continue;
    const pre = norm(raw.slice(Math.max(0, m.index - 50), m.index));
    periods.push({ from: a, to: b, i: m.index, len: m[0].length, lab: /zeitraum|abrechnungszeitraum|leistungszeitraum|veranlagungszeitraum|vom\s*$|periode|fuer die zeit/.test(pre) });
  }
  const per = periods.find((p) => p.lab) || periods[0];
  const inPeriod = (x) => periods.some((p) => x.i >= p.i && x.i < p.i + p.len);
  if (per) X.period = { from: per.from, to: per.to };
  const yr = t.match(/fuer (?:das |den )?(?:kalenderjahr |steuerjahr |jahr |veranlagungszeitraum |abrechnungsjahr |beitragsjahr )?(20\d\d)\b/) || t.match(/veranlagungszeitraum:? (20\d\d)/) || t.match(/einkommensteuer (20\d\d)\b/) || t.match(/(?:kosten|neben|heiz|jahres|verbrauchs)abrechnung(?: fuer)?(?: das jahr)? (20\d\d)\b/) || t.match(/(?:abrechnungsjahr|kalenderjahr|steuerjahr|beitragsjahr):? (20\d\d)\b/);
  // Monat (Lohn, Bezüge, Abschläge): „Abrechnungsmonat Januar 2026“, „für Januar 2026“, „Monat/Jahr 01/2026“, „Periode 2026/01“
  const MA = '(?:fuer den monat|abrechnungsmonat|abr\\.? ?-?monat|abrechnungsperiode|lohnzeitraum|gehaltsmonat|zahlungsmonat|abrechnungszeitraum|monat\\/jahr|monat|periode|bezuege(?: fuer)?|bezuegemitteilung(?: fuer)?|entgeltbescheinigung(?: fuer)?|entgeltabrechnung(?: fuer)?|gehaltsabrechnung(?: fuer)?|lohnabrechnung(?: fuer)?|verdienstabrechnung(?: fuer)?|abrechnung(?: der [a-z\\/ -]{3,30})? fuer|zeitraum)';
  let mm = t.match(new RegExp(`${MA}\\s*:?\\s*(?:den monat\\s*)?(${MONTH_RE})\\s*(20\\d\\d)`));
  if (mm) mm = [mm[0], MONTHS[mm[1]], mm[2]];
  if (!mm) { const m2 = t.match(new RegExp(`${MA}\\s*:?\\s*(0?[1-9]|1[0-2])\\s?[\\/.-]\\s?(20\\d\\d)\\b`)); if (m2) mm = [m2[0], +m2[1], m2[2]]; }
  if (!mm) { const m3 = t.match(new RegExp(`${MA}\\s*:?\\s*(20\\d\\d)\\s?[\\/.-]\\s?(0?[1-9]|1[0-2])\\b`)); if (m3) mm = [m3[0], +m3[2], m3[1]]; }
  if (!mm && lohnCtx) { const hm = norm(P.headLines.join(' ')).match(new RegExp(`(?:^|[^0-9.])(${MONTH_RE})\\s*(20\\d\\d)`)); if (hm) mm = [hm[0], MONTHS[hm[1]], hm[2]]; }
  if (!mm && lohnCtx) { // „Okt/26“, „Okt. 2026“, „Dez 26“
    const MA2 = { jan: 1, feb: 2, mar: 3, maer: 3, apr: 4, mai: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, okt: 10, nov: 11, dez: 12 };
    const top0 = norm(lines.slice(0, Math.max(12, Math.ceil(lines.length * 0.45))).join(' '));
    const am = top0.match(/(?:zeitraum|monat|periode|fuer|bezuege)\s*:?\s*(jan|feb|maer|mar|apr|mai|jun|jul|aug|sept|sep|okt|nov|dez)[a-z]*\.?\s?[\/.'-]?\s?(20\d\d|\d\d)(?![\d.])/);
    if (am) mm = [am[0], MA2[am[1]], am[2].length === 2 ? '20' + am[2] : am[2]];
  }
  if (!mm && lohnCtx) { const top = lines.slice(0, Math.max(12, Math.ceil(lines.length * 0.45))).join('\n'); const lm = top.match(/(?<![\d.\/])(0?[1-9]|1[0-2])\s?[\/.]\s?(20\d\d)(?![\d.\/])/); if (lm) mm = [lm[0], +lm[1], lm[2]]; }
  const monthPer = mm ? (() => { const from = `${mm[2]}-${pad(mm[1])}-01`; return { from, to: lastOfMonth(from) }; })() : null;
  if (lohnCtx && monthPer && (!X.period || (fromIso(X.period.to) - fromIso(X.period.from)) / 86400000 > 40)) X.period = monthPer;
  if (!X.period && yr) X.period = { from: `${yr[1]}-01-01`, to: `${yr[1]}-12-31` };
  if (!X.period && monthPer) X.period = monthPer;
  // Dokumentdatum
  const cut = Math.ceil(raw.length * 0.6), top = Math.ceil(raw.length * 0.4);
  const docC = D.filter((x) => !inPeriod(x) && x.s <= maxIso && !['birth', 'employ', 'refdate', 'prevb', 'valid', 'start', 'end', 'due', 'debit', 'delivery', 'effective', 'issued'].includes(x.role));
  const pick = docC.find((x) => x.role === 'doc' && x.i < cut) || docC.find((x) => x.role === 'none' && x.i < top) || docC.find((x) => x.role === 'doc') || docC.find((x) => x.role === 'none');
  if (pick) X.date = pick.s;
  const role = (r, after) => D.filter((x) => x.role === r && (!after || x.s >= after));
  const prevB = role('prevb')[0]; if (prevB) X.prevBescheid = prevB.s;
  const vd = role('valid')[0]; if (vd) X.validUntil = vd.s;
  const isd = role('issued')[0]; if (isd) X.issued = isd.s;
  const dl = role('delivery')[0]; if (dl) X.delivery = dl.s;
  // Jahr des Ordners = Bezugszeitraum (Mehrheit der Tage), sonst Dokumentdatum
  if (X.period) {
    const a = fromIso(X.period.from), b = fromIso(X.period.to); const ya = a.getFullYear(), yb = b.getFullYear();
    if (ya === yb) X.year = ya; else { const split = new Date(yb, 0, 1); X.year = (split - a) > (b - split) ? ya : yb; }
  } else if (X.date) X.year = +X.date.slice(0, 4);

  // ---------- Betrag & Richtung (Abschnitt 3 und 5) ----------
  const AMT = /([-−]\s?)?(\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2})(\s?[-−](?!\s?\d))?\s*(?:€|eur)?/gi;
  const keys = [
    ['verbleibende erstattung', 'credit'], ['erstattungsbetrag', 'credit'], ['wird erstattet', 'credit'], ['zu erstatten', 'credit'], ['erstatten wir', 'credit'], ['ihr guthaben', 'credit'],
    ['zu ihren gunsten', 'credit'], ['ueberweisen wir', 'credit'], ['wird ihnen ueberwiesen', 'credit'], ['rueckzahlung', 'credit'], ['gutschrift', 'credit'], ['auszahlungsbetrag', 'credit'], ['nettobezuege', 'credit'], ['erstattung', 'credit'], ['guthaben', 'credit'],
    ['nachzahlung', 'pay'], ['abschlusszahlung', 'pay'], ['geldbusse', 'pay'], ['verwarnungsgeld', 'pay'], ['zu zahlender betrag', 'pay'], ['zu zahlen', 'pay'], ['zahlbetrag', 'pay'], ['offener betrag', 'pay'], ['gesamtforderung', 'pay'], ['forderungsbetrag', 'pay'], ['rechnungsbetrag', 'pay'], ['gesamtbetrag', 'pay'], ['endbetrag', 'pay'], ['bitte ueberweisen', 'pay'], ['zahlbar', 'pay'], ['summe', 'pay', true], ['gesamt', 'pay', true], ['betrag', null],
  ];
  outer: for (const [k, mode, last] of keys) {
    const idx = [...lines.keys()]; if (last) idx.reverse();
    for (const i of idx) {
      const nl = norm(lines[i]); if (!nl.includes(k)) continue;
      if (k === 'gesamt' && /gesamtzahl|insgesamt \d+ seiten/.test(nl)) continue;
      const cand = [...(lines[i] + ' ' + (lines[i + 1] || '')).matchAll(AMT)];
      for (const c of cand) {
        const a = parseAmount(c[2]); if (a == null || a === 0) continue;
        const neg = !!(c[1] || c[3]);
        X.amount = Math.abs(a); X.amountSign = neg ? -1 : 1;
        if (nl.includes('nachzahlung') && nl.includes('guthaben')) { if (neg) X.mode = 'credit'; else X.mode = 'pay'; }
        else if (mode) X.mode = mode;
        if (neg && mode === 'pay' && /rechnung|gesamt|summe|betrag/.test(k)) X.mode = 'credit'; // Vorzeichenregel
        X.amountAnchor = k;
        break outer;
      }
    }
  }
  // Lohn-/Gehaltsabrechnung: Gesamtbrutto, Netto und Auszahlungs-/Überweisungsbetrag (§ 1 Abs. 2 EBV)
  if (lohnCtx) {
    const L = lohnValues(lines);
    X.lohn = { brutto: L.brutto, netto: L.netto, payout: L.payout, why: L.why };
    X.lohnTitle = /bezuegemitteilung|bezuegeabrechnung|mitteilung ueber (die|ihre) bezuege|versorgungsbezuege|gehaltsmitteilung|besoldungsmitteilung/.test(t) ? 'Bezügemitteilung' : /verguetung/.test(t) ? 'Vergütungsmitteilung' : 'Gehaltsabrechnung';
    if (L.payout) { X.amount = L.payout; X.mode = 'credit'; X.amountSign = 1; X.amountAnchor = L.why.payout || 'auszahlungsbetrag'; X.paid = true; }
  }
  // Lastschrift, Verrechnung, Barzahlung
  const ls = /sepa-lastschrift|lastschriftverfahren|per lastschrift|wird (?:von ihrem konto )?abgebucht|werden (?:von ihrem konto )?abgebucht|buchen wir .{0,40}ab\b|ziehen wir .{0,40}ein\b|wird .{0,30}eingezogen|mandatsreferenz|lastschrifteinzug|im lastschrift/;
  const lsm = t.match(ls);
  if (lsm && !negated(t, lsm.index) && !/bitte ueberweisen sie|ueberweisen sie bitte/.test(t)) {
    X.lastschrift = true; const dd = role('debit')[0]; if (dd) X.debitDate = dd.s;
  }
  if (/wird (?:mit .{0,40})?verrechnet|mit dem naechsten abschlag|umbuchung/.test(t)) X.verrechnung = true;
  if (/(^|[^a-z])(bar|barzahlung|bar bezahlt|bargeld)([^a-z]|$)|betrag dankend erhalten/.test(t)) X.cash = true;
  if (/betrag dankend erhalten|bereits (bezahlt|beglichen)|ist bezahlt|zahlung erhalten/.test(t)) X.paid = true;

  // ---------- Fälligkeit (fest / relativ) ----------
  const dd = role('due').find((x) => !X.date || x.s >= X.date);
  if (dd) X.due = dd.s;
  if (!X.due) {
    const mo = t.match(/(?:faellig|zahlbar|spaetestens|bis zum|bis spaetestens|einzureichen bis|vorzulegen bis)\s*(?:am|bis|bis zum|zum)?\s*:?\s*(\d{1,2})\.(\d{1,2})\.(?!\d)/);
    if (mo) { const base = X.date || today(); let y = +base.slice(0, 4); let s = `${y}-${pad(+mo[2])}-${pad(+mo[1])}`; if (s < base) s = `${y + 1}-${pad(+mo[2])}-${pad(+mo[1])}`; X.due = s; X.dueNote = 'Datum ohne Jahr: nächstes Vorkommen ab Dokumentdatum'; }
  }
  if (!X.due) {
    const reR = /(?:innerhalb|binnen|zahlbar in|zahlungsziel:?|spaetestens in|in den naechsten|netto)\s+(?:von\s+)?(?:den\s+)?(\d{1,3}|[a-z]+)\s+(tag|tage|tagen|woche|wochen|monat|monate|monaten|monats)\b(.{0,30})/g;
    let mr;
    while ((mr = reR.exec(t))) {
      const pre = t.slice(Math.max(0, mr.index - 80), mr.index);
      if (/nach (bekanntgabe|zugang|zustellung)/.test(mr[3]) || /einspruch|widerspruch|widerruf|klage|rechtsbehelf/.test(pre + mr[3])) continue;
      const n = /^\d+$/.test(mr[1]) ? +mr[1] : NUMW[mr[1]] || (mr[1] === 'eines' ? 1 : 0);
      if (!n || n > 365) continue;
      const base = X.date || today(); const u = mr[2];
      X.due = u.startsWith('tag') ? addDays(base, n) : u.startsWith('woche') ? addDays(base, 7 * n) : addMonths(base, n);
      X.dueNote = `${n} ${u.startsWith('tag') ? (n === 1 ? 'Tag' : 'Tage') : u.startsWith('woche') ? (n === 1 ? 'Woche' : 'Wochen') : (n === 1 ? 'Monat' : 'Monate')} ab ${X.date ? 'Dokumentdatum ' + fmtDate(X.date) : 'heute'}`;
      break;
    }
  }
  // Ausdrückliche Rechtsbehelfsfrist im Dokument hat Vorrang
  const ap = t.match(/(?:einspruch|widerspruch)[^.]{0,120}?(?:bis (?:zum |spaetestens )?|spaetestens (?:am |bis )?)(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  if (ap) X.appealDue = `${ap[3]}-${pad(+ap[2])}-${pad(+ap[1])}`;
  X.hasRbb = /rechtsbehelfsbelehrung|gegen diesen bescheid|(einspruch|widerspruch) (eingelegt|einlegen|erhoben|erheben)|kann (innerhalb|binnen)/.test(t);

  // ---------- Mehrere Zahltermine ----------
  if (/vorauszahlung|\braten?\b|abschlag|abschlaege|zahlungstermin|faelligkeit|teilbetrag|zahlungsplan|faellig am|ratenzahlung/.test(t)) {
    const inst = []; const seen = new Set();
    for (const line of lines) {
      const dm = line.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/); if (!dm) continue;
      const after = line.slice(dm.index + dm[0].length);
      const am = after.match(/(\d{1,3}(?:\.\d{3})*,\d{2})/) || line.slice(0, dm.index).match(/(\d{1,3}(?:\.\d{3})*,\d{2})\s*(?:€|eur)?\s*$/i);
      if (!am) continue;
      const ds = `${dm[3]}-${pad(dm[2])}-${pad(dm[1])}`;
      if ((X.date && ds <= X.date) || seen.has(ds)) continue;
      const a = parseAmount(am[1]); if (!a) continue;
      seen.add(ds); inst.push({ date: ds, amount: a });
    }
    inst.sort((a, b) => a.date.localeCompare(b.date));
    if (inst.length >= 2 && inst.every((i) => i.amount === inst[0].amount)) {
      // regelmäßige Raten: Zeilen mit gleichem Betrag, aber unlesbarem Datum (z. B. „101212027“) ergänzen
      const m1 = +inst[0].date.slice(5, 7), m2 = +inst[1].date.slice(5, 7); const step = ((m2 - m1) + 12) % 12 || 12;
      for (const line of lines) {
        if (/\d{1,2}\.\d{1,2}\.\d{4}/.test(line)) continue;
        const am = line.match(/(\d{1,3}(?:\.\d{3})*,\d{2})/); if (!am || parseAmount(am[1]) !== inst[0].amount) continue;
        const tok = (line.slice(0, am.index).match(/[\d.,]{7,}/) || [])[0]; if (!tok) continue;
        const next = addMonths(inst[inst.length - 1].date, step); const digits = tok.replace(/\D/g, '');
        if (digits.startsWith(next.slice(8, 10)) && digits.endsWith(next.slice(0, 4))) inst.push({ date: next, amount: inst[0].amount });
      }
    }
    if (inst.length >= 2) X.installments = inst.slice(0, 24);
  }

  // ---------- Termin (Datum + Uhrzeit) ----------
  const T = raw.replace(/\s+/g, ' ');
  const GOOD = /termin|vorsprache|untersuchung|sprechstunde|besichtigung|ablesung|einladung|vorstellung|gespraech|anhoerung|beratung|erscheinen|laden wir|bitten wir sie|treffen|abholung|montage|wartung|ortstermin|sitzung|verhandlung|behandlung|impfung|pruefung|kontrolle|vorsorge/;
  const BAD = /stand|erstellt|gedruckt|druckdatum|gesendet|versand|eingegangen|eingang|zeitstempel|uhrzeit:/;
  const fixYear = (d, mo, y) => {
    let yy = y ? +y : null; if (yy && yy < 100) yy += 2000;
    if (!yy) { yy = X.date ? +X.date.slice(0, 4) : new Date().getFullYear(); const s0 = `${yy}-${pad(mo)}-${pad(d)}`; if (s0 < (X.date || today())) yy++; }
    return `${yy}-${pad(mo)}-${pad(d)}`;
  };
  const tryAppt = (idx, d, mo, y, hh, mi, hasUm) => {
    d = +d; mo = +mo; hh = +hh; mi = +mi;
    if (mo < 1 || mo > 12 || d < 1 || d > 31 || hh > 23 || mi > 59) return false;
    const pre = norm(T.slice(Math.max(0, idx - 100), idx)), post = norm(T.slice(idx, idx + 70));
    if (BAD.test(pre.slice(-35))) return false;
    if (!GOOD.test(pre + ' ' + post) && !hasUm) return false;
    const ds = fixYear(d, mo, y); if (X.date && ds < X.date) return false;
    X.apptDate = ds; X.apptTime = `${pad(hh)}:${pad(mi)}`; return true;
  };
  const reA = /(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4}|\d{2})?\s*,?\s*(um|ab|von)?\s*(\d{1,2})[:.](\d{2})\s*(?:uhr|h\b)/gi;
  while ((m = reA.exec(T))) if (tryAppt(m.index, m[1], m[2], m[3], m[5], m[6], !!m[4])) break;
  if (!X.apptDate) {
    const reB = /(?:um\s+)?(\d{1,2})[:.](\d{2})\s*uhr\s*,?\s*(?:am\s+)?(?:[A-Za-zäöü]+,?\s+)?(?:den\s+)?(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4}|\d{2})?/gi;
    while ((m = reB.exec(T))) if (tryAppt(m.index, m[3], m[4], m[5], m[1], m[2], /^um/i.test(m[0]))) break;
  }
  if (!X.apptDate) {
    const mt = t.match(/termin(?:\s+am|\s*:)\s*(?:[a-z]+,?\s+)?(?:den\s+)?(\d{1,2})\.(\d{1,2})\.(\d{4})?/);
    if (mt) { const ds = fixYear(+mt[1], +mt[2], mt[3]); if (!X.date || ds >= X.date) X.apptDate = ds; }
  }

  // ---------- Tankbeleg ----------
  const isFuel = /tankstelle|kraftstoff|zapfs|super e ?10|super e ?5|super plus|superplus|\bdiesel\b|\bbenzin\b|adblue|ladesaeule|ladevorgang/.test(t) && /(\d[.,]\d{2,3})\s*(?:l|ltr|liter)\b|eur ?\/ ?l|€ ?\/ ?l|liter|\bltr\b/.test(t);
  if (isFuel) {
    const fuel = {};
    const ml = raw.match(/(\d{1,3}[.,]\d{2,3})\s*(?:[IlL|1]{1,2}|ltr\.?|liter)\s*[x×*]/i) || raw.match(/(\d{1,3}[.,]\d{2,3})\s*(?:l|ltr\.?|liter)\b/i); if (ml) fuel.liters = parseAmount(ml[1].replace(/(\d)[.,](\d{2,3})$/, '$1,$2'));
    const mp = raw.match(/(\d[.,]\d{3})\s*(?:€|eur)?\s*\/\s*l\b/i) || raw.match(/(?:eur|€)\s*\/\s*l(?:iter)?\s*:?\s*(\d[.,]\d{3})/i); if (mp) fuel.ppl = parseFloat(mp[1].replace(',', '.'));
    const mk = t.match(/super ?e ?10|super ?e ?5|super ?plus|superplus|diesel|adblue|ultimate \w+|v-power \w+|strom/); if (mk) fuel.type = mk[0].replace(/\b\w/g, (c) => c.toUpperCase());
    let total = null;
    for (const k of ['zu zahlen', 'summe', 'gesamt', 'total', 'betrag', 'girocard', 'ec-karte', 'kartenzahlung', 'bar']) {
      for (let i = 0; i < lines.length && total == null; i++) { if (!norm(lines[i]).includes(k)) continue; const am = lines[i].match(/(\d{1,4}[.,]\d{2})(?!\d)/g); if (am) { const v = parseAmount(am[am.length - 1]); if (v && v > 1) total = v; } }
      if (total != null) break;
    }
    if (total == null && fuel.liters && fuel.ppl) total = Math.round(fuel.liters * fuel.ppl * 100) / 100;
    if (fuel.liters == null && total && fuel.ppl) fuel.liters = Math.round(total / fuel.ppl * 100) / 100;
    if (total != null) { X.amount = total; X.mode = 'pay'; X.amountSign = 1; }
    X.paid = true; X.fuel = fuel;
    for (const [k, name] of FUEL_BRANDS) if (new RegExp('(^|[^a-z0-9])' + reEsc(k) + '($|[^a-z0-9])').test(t)) { X.sender = name; break; }
    delete X.installments; delete X.due; delete X.apptDate; delete X.apptTime;
  }

  // ---------- Vertragsdaten ----------
  const C = X.contract;
  const st = role('start')[0]; if (st) C.start = st.s;
  const en = role('end')[0]; if (en) C.end = en.s;
  const ml = t.match(/mindest(?:vertrags)?laufzeit\s*:?\s*(?:von\s*)?(\d{1,2})\s*monat/);
  if (!C.end && C.start && ml) C.end = addDays(addMonths(C.start, +ml[1]), -1);
  const kf = t.match(/kuendigungsfrist\s*(?:von|betraegt|:)?\s*(?:jeweils\s*)?(\d{1,2}|ein(?:en|er)?|zwei|drei|vier|sechs|zwoelf)\s*(woche|wochen|monat|monate|monaten)/);
  if (kf) { const n = /^\d+$/.test(kf[1]) ? +kf[1] : ({ ein: 1, einen: 1, einer: 1, zwei: 2, drei: 3, vier: 4, sechs: 6, zwoelf: 12 })[kf[1]]; const u = kf[2].startsWith('woche') ? 'w' : 'm'; if (n) C.notice = n + u; }
  if (/jederzeit kuendbar|monatlich kuendbar|taeglich kuendbar/.test(t)) C.notice = '0';
  if (/verlaengert sich (?:automatisch |stillschweigend |jeweils )?(?:um|auf)/.test(t)) C.autoRenew = true;
  const cc = t.match(/(monatlich(?:er| zu zahlender)?(?: grund)?(?:preis|beitrag|betrag)?|mtl\.|pro monat|monatsbeitrag|grundgebuehr|jahresbeitrag|jaehrlich(?:er)?(?: beitrag)?|pro jahr|vierteljaehrlich|neuer beitrag|neuer preis)\s*(?:von|betraegt|:)?\s*(?:ab [^\d]{0,20})?(\d{1,3}(?:\.\d{3})*,\d{2})/);
  if (cc) { C.cost = parseAmount(cc[2]); C.interval = /jahr|jaehrlich/.test(cc[1]) ? 'y' : /viertel/.test(cc[1]) ? 'q' : 'm'; }
  // Wirksamkeit (Preis-/Beitragsänderung, Mieterhöhung, Kündigungsbestätigung)
  const ef = role('effective', X.date || '0000')[0] || D.find((x) => x.role === 'end' && /kuendigung zum|wirksam zum|vertragsende zum|endet zum|beendet zum/.test(x.pre));
  if (ef) X.effective = ef.s;
  else { const ew = t.match(new RegExp(`(?:ab|zum|gilt ab) (?:dem )?(?:1\\.|ersten) (${MONTH_RE}) (20\\d\\d)`)); if (ew) X.effective = `${ew[2]}-${pad(MONTHS[ew[1]])}-01`; }
  return X;
}

/* =========================================================================
   5 Markierungen (werden in der Jahresübersicht gesammelt)
   ========================================================================= */
const MARKS = {
  handwerker: { label: 'Steuer: Handwerker / haushaltsnah', tax: true, kw: ['arbeitskosten', 'lohnanteil', 'montage', 'wartung', 'reparatur', 'schornsteinfeger', 'gartenpflege', 'reinigung', 'hausmeister', 'handwerkerleistung', 'haushaltsnahe'], types: ['rechnung', 'kassenbon', 'abrechnung'], notAreas: ['auto'] },
  werbungskosten: { label: 'Steuer: Werbungskosten', tax: true, kw: ['fachliteratur', 'arbeitsmittel', 'fortbildung', 'lehrgang', 'dienstreise', 'fahrtkosten', 'gewerkschaft', 'berufsverband'], types: ['rechnung', 'kassenbon', 'bescheinigung', 'dok', 'gutschrift'], notAreas: ['lohn', 'dienst', 'steuern'] },
  sonderausgaben: { label: 'Steuer: Sonderausgaben / Vorsorge', tax: true, kw: ['zuwendungsbestätigung', '=spende', 'spendenquittung', 'mitgliedsbeitrag', 'kirchensteuer', '=riester', 'haftpflicht', 'berufsunfähigkeit', 'kinderbetreuung'], types: ['rechnung', 'kassenbon', 'bescheinigung', 'police', 'vertrag', 'dok', 'gutschrift'], notAreas: ['lohn', 'steuern'] },
  krankheit: { label: 'Steuer: Krankheitskosten', tax: true, kw: ['eigenanteil', 'zuzahlung', '=brille', 'zahnersatz', 'heil- und kostenplan', 'privatrechnung', 'liquidation'], types: ['rechnung', 'kassenbon', 'abrechnung', 'bescheinigung', 'dok'], notAreas: [] },
  zuzahlung: { label: 'Zuzahlung', tax: false, kw: ['=zuzahlung', '=zuzahlungen', '=eigenanteil', 'quittung apotheke', 'gesetzliche zuzahlung'], types: ['rechnung', 'kassenbon', 'bescheinigung', 'dok'], notAreas: [] },
  sonderkuendigung: { label: 'Sonderkündigungsrecht', tax: false, kw: ['preisanpassung', 'beitragsanpassung', 'zusatzbeitrag', 'mieterhöhung', 'kündigungsrecht', 'preiserhöhung', 'beitragserhöhung'], types: ['preisaenderung', 'mieterhoehung', 'dok', 'schreiben', 'vertrag', 'police', 'rechnung'], notAreas: [] },
  guthaben: { label: 'Guthaben / positiver Bescheid', tax: false, kw: ['erstattung', 'guthaben', 'bewilligt', 'wird überwiesen'], types: null, notAreas: [], credit: true },
  steuer: { label: 'Steuer: Bescheinigung', tax: true, kw: ['lohnsteuerbescheinigung', 'jahressteuerbescheinigung', 'rentenbezugsmitteilung', 'zur vorlage beim finanzamt'], types: ['bescheinigung', 'dok'], notAreas: [] },
  vorlaeufig: { label: 'Vorläufig / unter Vorbehalt', tax: false, kw: [], types: [], notAreas: [] },
};
function rxMarks(P, dtype, rid, X, mode) {
  const out = [];
  for (const [k, mk] of Object.entries(MARKS)) {
    if (!mk.kw.length) continue;
    if (mk.types && !mk.types.includes(dtype)) { if (!(k === 'sonderkuendigung' && kwHit(P, 'sonderkündigungsrecht'))) continue; }
    if (mk.notAreas.includes(rid)) continue;
    if (mk.credit && mode !== 'credit') continue;
    if (mk.kw.some((sp) => kwHit(P, sp))) out.push(k);
  }
  if (X.flags && X.flags.provisional) out.push('vorlaeufig');
  return out;
}
const marksTax = (marks) => (marks || []).some((k) => MARKS[k] && MARKS[k].tax);

/* =========================================================================
   4 Fristen je Dokument (gesetzliche und vertragliche)
   d: dtype, date, received, served, law, sector, appealDue, appealWatch, reviewed, noRbb, cStart, cEnd, cNotice,
      cActive, autoRenew, cancelled, effective, validUntil, issued, delivery, nk, widerruf, fam, area, rid, kaufbeleg
   ========================================================================= */
function noticeBefore(end, notice) { const n = parseInt(notice, 10); return /w$/.test(notice) ? addDays(end, -7 * n) : addMonths(end, -n); }
function rxAppeal(d) {
  const dt = d.dtype; const z = d.served || d.date;
  if (dt === 'mahnbescheid' && z) return { type: 'Widerspruch / Zahlung bis', date: nextWorkday(addDays(z, 14)), basis: '§ 692 Abs. 1 Nr. 3 ZPO', note: d.served ? '2 Wochen ab Zustellung' : '2 Wochen; ohne Zustelldatum konservativ ab Dokumentdatum', start: z };
  if (dt === 'vollstreckung' && z) return { type: 'Einspruch bis', date: nextWorkday(addDays(z, 14)), basis: '§ 700 Abs. 1, § 339 Abs. 1 ZPO (Notfrist)', note: d.served ? '2 Wochen ab Zustellung' : '2 Wochen; ohne Zustelldatum konservativ ab Dokumentdatum', start: z };
  if (dt === 'bussgeld' && z) return { type: 'Einspruch bis', date: nextWorkday(addDays(z, 14)), basis: '§ 67 Abs. 1 OWiG', note: 'Eingang bei der Behörde zählt' + (d.served ? '' : '; ohne Zustelldatum konservativ ab Dokumentdatum'), start: z };
  if (!['bescheid', 'aenderung', 'vorlaeufig'].includes(dt) && dtFam(dt) !== 'bescheid') return null;
  if (d.appealDue) return { type: 'Einspruch/Widerspruch bis', date: d.appealDue, basis: 'laut Bescheid', note: 'Frist aus dem Dokument', manual: true };
  if (!d.date) return null;
  const law = d.law || 'vwvfg'; const months = d.noRbb ? 12 : 1;
  let bek = addDays(d.date, 4);
  if (law === 'ao') bek = nextWorkday(bek); // § 108 Abs. 3 AO; bei SGB X und VwVfG keine Verschiebung (konservativ)
  const end = nextWorkday(addMonths(bek, months));
  const basis = law === 'ao' ? '§ 122 Abs. 2, § 355 Abs. 1' + (months === 12 ? ', § 356 Abs. 2' : '') + ' AO' : law === 'sgb' ? '§ 37 Abs. 2 SGB X, § 84 Abs. 1' + (months === 12 ? ', § 66 Abs. 2' : '') + ' SGG' : '§ 41 Abs. 2 VwVfG, § 70 VwGO' + (months === 12 ? ', § 58 Abs. 2 VwGO' : '');
  return { type: 'Einspruch/Widerspruch bis', date: end, basis, start: bek, note: `Bekanntgabe ${fmtDate(bek)} (4. Tag nach Aufgabe zur Post${law === 'ao' && bek !== addDays(d.date, 4) ? ', auf Werktag verschoben' : ''}) + ${months === 12 ? '1 Jahr (ohne Rechtsbehelfsbelehrung)' : '1 Monat'}` };
}
function rxCancel(d) {
  if (d.cActive === false || d.cancelled || !d.cEnd || !d.cNotice || d.cNotice === '0') return null;
  const raw = noticeBefore(d.cEnd, d.cNotice); const date = prevWorkday(raw);
  return { type: 'Kündigen bis', date, basis: 'Vertrag' + (date !== raw ? '; Stichtag auf vorherigen Werktag vorgezogen' : ''), note: `Laufzeitende ${fmtDate(d.cEnd)} − Kündigungsfrist` };
}
function fuehrerscheinFrist(issued) {
  if (!issued || issued >= '2013-01-19') return null;
  const y = +issued.slice(0, 4);
  if (y < 2002) return { date: null, note: 'Ältere Führerscheine sind bereits umtauschpflichtig (Ausnahme: Geburtsjahr vor 1953 → bis 19.01.2033)' };
  const map = y <= 2004 ? 2027 : y <= 2007 ? 2028 : y === 2008 ? 2029 : y === 2009 ? 2030 : y === 2010 ? 2031 : y === 2011 ? 2032 : 2033;
  return { date: `${map}-01-19`, note: `ausgestellt ${y}` };
}
function rxLegal(d) {
  const out = []; const dt = d.dtype || ''; const fam = dtFam(dt);
  const push = (x) => { if (x && x.date) out.push({ task: true, ...x }); };
  const z = d.received || d.date;
  push(rxAppeal(d));
  if (fam === 'vertrag' || dt === 'vertrag' || dt === 'police') {
    push(rxCancel(d));
    if (d.autoRenew && d.cEnd && d.cEnd < today() && d.cActive !== false && (!d.cStart || d.cStart >= '2022-03-01')) out.push({ type: 'Kündbar mit 1 Monat', date: null, basis: '§ 309 Nr. 9 BGB', note: 'Nach stillschweigender Verlängerung jederzeit mit einem Monat kündbar (Verträge ab 01.03.2022)', task: false });
  }
  if (dt === 'preisaenderung' || (d.marks || []).includes('sonderkuendigung')) {
    const sec = d.sector;
    if (sec === 'vvg' && z) push({ type: 'Sonderkündigung bis', date: prevWorkday(addMonths(z, 1)), basis: '§ 40 Abs. 1 VVG', note: '1 Monat ab Zugang der Mitteilung, frühestens zum Wirksamwerden der Erhöhung' });
    else if (sec === 'sgbv' && d.effective) push({ type: 'Sonderkündigung bis', date: prevWorkday(lastOfMonth(d.effective)), basis: '§ 175 Abs. 4 SGB V', note: 'bis Ende des Monats, ab dem der neue Zusatzbeitrag gilt; Wechsel zum Ablauf des übernächsten Kalendermonats' });
    else if (sec === 'enwg' && d.effective) push({ type: 'Sonderkündigung bis', date: prevWorkday(addDays(d.effective, -1)), basis: '§ 41 Abs. 5 EnWG', note: 'Kündigung muss vor dem Wirksamwerden zugehen' });
    else if (sec === 'tkg' && z) push({ type: 'Sonderkündigung bis', date: prevWorkday(addMonths(z, 3)), basis: '§ 57 Abs. 1 TKG', note: '3 Monate ab Zugang der Mitteilung, frühestens zum Wirksamwerden' });
    else if (d.effective && dt === 'preisaenderung') push({ type: 'Sonderkündigung prüfen bis', date: prevWorkday(addDays(d.effective, -1)), basis: 'Vertrag', note: 'vor Wirksamwerden der Änderung' });
  }
  if (dt === 'mieterhoehung' && z) {
    const end = lastOfMonth(addMonths(z.slice(0, 8) + '01', 2));
    push({ type: 'Zustimmung bis', date: end, basis: '§ 558b Abs. 2 BGB', note: 'Ablauf des zweiten Kalendermonats nach Zugang' });
    push({ type: 'Sonderkündigung bis', date: prevWorkday(end), basis: '§ 561 Abs. 1 BGB', note: 'zum Ablauf des übernächsten Monats' });
  }
  if (d.nk && z) push({ type: 'Einwendungen bis', date: lastOfMonth(addMonths(z.slice(0, 8) + '01', 12)), basis: '§ 556 Abs. 3 BGB', note: 'Ablauf des 12. Monats nach Zugang der Abrechnung' });
  if ((dt === 'bestellung' || d.widerruf) && (d.delivery || z)) {
    const base = d.delivery || z;
    push({ type: 'Widerruf bis', date: nextWorkday(addDays(base, 14)), basis: '§ 355 Abs. 1, 2, § 356 Abs. 2 Nr. 1 BGB', note: `14 Tage ab Erhalt der Ware${d.delivery ? '' : ' (ohne Lieferdatum ab Dokumentdatum)'}; rechtzeitige Absendung genügt` });
  }
  if ((dt === 'kassenbon' || d.kaufbeleg) && d.date && !d.fuel) out.push({ type: 'Gewährleistung bis', date: addMonths(d.date, 24), basis: '§ 438 BGB', note: '2 Jahre ab Kauf bzw. Lieferung', task: false });
  if (dt === 'ausweis') {
    if (d.validUntil) push({ type: 'Ausweis erneuern', date: addMonths(d.validUntil, -3), basis: '§ 6 PAuswG, § 5 PassG', note: `gültig bis ${fmtDate(d.validUntil)}; Erinnerung 3 Monate vorher` });
    if (d.fs) { const f = fuehrerscheinFrist(d.issued); if (f && f.date) push({ type: 'Führerschein umtauschen bis', date: f.date, basis: 'Fahrerlaubnis-Verordnung', note: f.note }); }
  }
  return out;
}

/* =========================================================================
   Aufbewahrung: Pflicht bzw. Empfehlung; die App schlägt das Löschen nur vor
   ========================================================================= */
function rxRetention(d, ctx = {}) {
  const dt = d.dtype || ''; const fam = dtFam(dt); const y = d.date ? +d.date.slice(0, 4) : null; const c = [];
  if (ctx.forever) return { forever: true, basis: 'dauerhaft aufbewahren (Empfehlung)' };
  if ((d.marks || []).includes('handwerker') && y) c.push({ until: `${y + 2}-12-31`, art: 'Pflicht', basis: '§ 14b Abs. 1 UStG', label: 'Handwerker- oder Bauleistung am Grundstück' });
  if (['termin', 'ticket'].includes(dt)) { const ev = d.apptDate || d.date; if (ev) c.push({ until: addMonths(ev, 6), art: 'App-Regel', basis: '6 Monate nach dem Ereignis', label: 'Termine, Benachrichtigungen, Tickets' }); }
  if ((dt === 'kassenbon' || d.kaufbeleg) && d.date) { let u = addMonths(d.date, 24); if (d.warranty && d.warranty > u) u = d.warranty; c.push({ until: u, art: 'Empfehlung', basis: '§ 438 BGB', label: 'Kaufbeleg: Ende der Gewährleistung bzw. Garantie' }); }
  if (fam === 'vertrag' && d.cActive === false && d.cEnd) c.push({ until: addMonths(d.cEnd, 36), art: 'Empfehlung', basis: '3 Jahre nach Vertragsende', label: 'Verträge, Policen' });
  if (d.nk && (d.received || d.date)) c.push({ until: addMonths(d.received || d.date, 12), art: 'Empfehlung', basis: '§ 556 Abs. 3 BGB', label: 'Nebenkostenabrechnung (besser bis zur nächsten Abrechnung)' });
  if (d.tax && ctx.taxFinal) c.push({ until: ctx.taxFinal, art: 'Empfehlung', basis: 'bis der Steuerbescheid bestandskräftig ist', label: 'Beleg zur Steuererklärung' });
  if (['rechnung', 'mahnung', 'gutschrift', 'abrechnung', 'inkasso'].includes(dt) && y && !(dt === 'kassenbon')) c.push({ until: `${y + 3}-12-31`, art: 'Empfehlung', basis: '§§ 195, 199 BGB', label: 'Rechnung / Zahlungsnachweis: Ende der Verjährung' });
  if (!c.length) return null;
  const best = c.sort((a, b) => b.until.localeCompare(a.until))[0];
  if (d.tax && !ctx.taxFinal) return { ...best, pending: `bis der Steuerbescheid${y ? ' für ' + y : ''} bestandskräftig ist (Beleg zur Steuererklärung)` };
  return best;
}

/* Für Tests in Node */
if (typeof module !== 'undefined') module.exports = { lohnValues, SV_RX, PAYROLL_RX, norm, parseAmount, addDays, addMonths, nextWorkday, prevWorkday, isWorkday, holidays, setLand, rxPrep, rxExtract, rxTypes, rxAreas, rxLaw, rxSector, rxMarks, rxLegal, rxAppeal, rxCancel, rxRetention, rxAmpel, rxMask, rxRef, rxIds, rxDates, dtLabel, dtFam, DT, AREAS, fuehrerscheinFrist, setToday: (s) => { RX_TODAY = s; } };
