/* Sammelmappe – persönliche Dokumentenablage (läuft vollständig auf dem Gerät) */
'use strict';
const VERSION = '1.4.0';

/* =========================================================================
   Hilfsfunktionen
   ========================================================================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2));
const sid = () => Math.random().toString(36).slice(2, 10);
const clone = (o) => JSON.parse(JSON.stringify(o));
const abs = (p) => new URL(p, location.href).href;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function norm(s) {
  return String(s || '').toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[ \s]+/g, ' ').trim();
}
const eurFmt = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const eur = (n) => (n == null || n === '' || isNaN(n)) ? '' : eurFmt.format(n);
function parseAmount(s) {
  if (s == null || s === '') return null;
  if (typeof s === 'number') return s;
  s = String(s).replace(/€|eur/gi, '').replace(/\s/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = parseFloat(s);
  return isNaN(n) ? null : Math.round(n * 100) / 100;
}
const amtStr = (n) => (n == null || isNaN(n)) ? '' : n.toFixed(2).replace('.', ',');
const pad = (n) => String(n).padStart(2, '0');
const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => isoOf(new Date());
const fmtDate = (s) => { if (!s) return ''; const [y, m, d] = s.split('-'); return `${d}.${m}.${y}`; };
function addDays(s, n) { const d = fromIso(s); d.setDate(d.getDate() + n); return isoOf(d); }
function addMonths(s, n) { // § 188 Abs. 2, 3 BGB
  const d = fromIso(s); const day = d.getDate();
  const t = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  t.setDate(Math.min(day, last)); return isoOf(t);
}
const daysUntil = (s) => Math.round((fromIso(s) - fromIso(today())) / 86400000);
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  return isoOf(new Date(y, mo - 1, da));
}
const holCache = {};
function holidays(y) { // bundeseinheitliche Feiertage
  if (holCache[y]) return holCache[y];
  const e = easter(y);
  return (holCache[y] = new Set([`${y}-01-01`, addDays(e, -2), addDays(e, 1), `${y}-05-01`, addDays(e, 39), addDays(e, 50), `${y}-10-03`, `${y}-12-25`, `${y}-12-26`]));
}
function isWorkday(s) { const d = fromIso(s), w = d.getDay(); return w !== 0 && w !== 6 && !holidays(d.getFullYear()).has(s); }
function nextWorkday(s) { let i = 0; while (!isWorkday(s) && i++ < 10) s = addDays(s, 1); return s; }
/* Bekanntgabe am 4. Tag nach Aufgabe zur Post (§ 122 Abs. 2 Nr. 1 AO, § 41 Abs. 2 VwVfG, Fassung ab 2025),
   Monatsfrist (§ 355 AO / § 70 VwGO / § 84 SGG); Fristende am Wochenende/Feiertag -> nächster Werktag. */
function appealDeadline(dateIso) {
  if (!dateIso) return null;
  const bekannt = nextWorkday(addDays(dateIso, 4));
  return nextWorkday(addMonths(bekannt, 1));
}

/* =========================================================================
   Symbole
   ========================================================================= */
const ICONS = {
  landmark: '<path d="M3 21h18"/><path d="M5 21V10M9.5 21V10M14.5 21V10M19 21V10"/><path d="M2.5 10 12 3.5 21.5 10z"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8.5 7V5.5A2 2 0 0 1 10.5 3.5h3a2 2 0 0 1 2 2V7"/><path d="M3 13h18"/>',
  wallet: '<path d="M19 7.5V5.5a1 1 0 0 0-1-1H5.5a2.5 2.5 0 0 0 0 5H20a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5.5A2.5 2.5 0 0 1 3 17V7"/><circle cx="16.5" cy="14.5" r="1.2"/>',
  heart: '<path d="M20.5 8.8c0 5.5-8.5 11.2-8.5 11.2S3.5 14.3 3.5 8.8A4.6 4.6 0 0 1 12 6.2a4.6 4.6 0 0 1 8.5 2.6z"/><path d="M6.5 12.5h3l1.5-2.5 2 4.5 1.5-2h3"/>',
  sprout: '<path d="M12 21v-8.5"/><path d="M12 12.5C12 8.5 9 5.5 4 5.5c0 4 3 7 8 7z"/><path d="M12 14.5c0-4 3-7 8-7 0 4-3 7-8 7z"/>',
  shield: '<path d="M12 3 4.5 6v5.8c0 4.7 3.2 7.8 7.5 9.2 4.3-1.4 7.5-4.5 7.5-9.2V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  home: '<path d="M3.5 10.5 12 3.5l8.5 7"/><path d="M5.5 9v11.5h13V9"/><path d="M10 20.5v-6h4v6"/>',
  car: '<path d="M5 16.5H3.5V12l2-5.5h13l2 5.5v4.5H19"/><circle cx="7.5" cy="16.5" r="2"/><circle cx="16.5" cy="16.5" r="2"/><path d="M9.5 16.5h5M3.5 12h17"/>',
  contract: '<path d="M14 3H6.5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8.5z"/><path d="M14 3v5.5h5.5"/><path d="M8.5 13h7M8.5 17h4"/>',
  receipt: '<path d="M5.5 3h13v18l-2.2-1.4-2.1 1.4-2.2-1.4-2.2 1.4-2.1-1.4-2.2 1.4z"/><path d="M9 8h6M9 11.5h6M9 15h3.5"/>',
  idcard: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="11" r="2"/><path d="M5.8 16c.6-1.4 1.8-2 3.2-2s2.6.6 3.2 2"/><path d="M15 10h3.5M15 13.5h3.5"/>',
  grad: '<path d="m2 9.5 10-5 10 5-10 5z"/><path d="M6 11.5v4.8c3.5 2.3 8.5 2.3 12 0v-4.8"/><path d="M22 9.5v5"/>',
  box: '<path d="M20.5 7.8 12 3.3 3.5 7.8v8.4l8.5 4.5 8.5-4.5z"/><path d="m3.5 7.8 8.5 4.6 8.5-4.6M12 12.4v8.3"/>',
  folder: '<path d="M3 7.5a2 2 0 0 1 2-2h4l2 2.2h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  folderFill: '<path d="M3 7.5a2 2 0 0 1 2-2h4l2 2.2h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="currentColor" fill-opacity=".18"/><path d="M3 10h18"/>',
  zap: '<path d="M13 2.5 4.5 13.5h7l-1 8 8.5-11h-7z"/>',
  phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18h3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1-3.8 3.9-5.8 7.5-5.8s6.5 2 7.5 5.8"/>',
  repeat: '<path d="m17 2.5 3.5 3.5L17 9.5"/><path d="M3.5 11V9.5a3.5 3.5 0 0 1 3.5-3.5h13.5"/><path d="m7 21.5-3.5-3.5L7 14.5"/><path d="M20.5 13v1.5a3.5 3.5 0 0 1-3.5 3.5H3.5"/>',
  tag: '<path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l9 9-8.7 8.7z"/><circle cx="8" cy="8" r="1.5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  euro: '<circle cx="12" cy="12" r="9"/><path d="M15.2 8.6a4.3 4.3 0 1 0 0 6.8"/><path d="M7.5 10.6h5.5M7.5 13.4h5.5"/>',
  building: '<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M9 7h1.5M13.5 7H15M9 11h1.5M13.5 11H15M9 15h1.5M13.5 15H15"/><path d="M10.5 21v-3h3v3"/>',
  plane: '<path d="M10.5 13.3 3.5 11l1.4-1.4 7.3.8 3.9-4.2c.9-.9 2.4-1.5 2.9-1s-.1 2-1 2.9l-4.2 3.9.8 7.3-1.4 1.4-2.3-7z"/>',
  star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.9l-5.3 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
  gift: '<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8.5h14V12M12 8v12.5"/><path d="M12 8C10 8 7.5 7 7.5 5.2 7.5 3.5 10.5 3.5 12 8zM12 8c2 0 4.5-1 4.5-2.8 0-1.7-3-1.7-4.5 2.8z"/>',
  paw: '<circle cx="7" cy="10" r="1.8"/><circle cx="11" cy="6.5" r="1.8"/><circle cx="15.5" cy="7" r="1.8"/><circle cx="18" cy="11" r="1.8"/><path d="M8.5 17.5c0-2.5 2-4.5 4-4.5s4 2 3.5 4.5c-.4 2-2.3 2.5-3.5 2-1.4-.5-1.6-.5-2.5 0-1 .5-1.5-.5-1.5-2z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
  camera: '<path d="M4 8h3.2l1.8-2.8h6l1.8 2.8H20a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.6"/>',
  image: '<rect x="3" y="3.5" width="18" height="17" rx="2.5"/><circle cx="8.5" cy="9" r="1.6"/><path d="m20.5 15.5-4.8-4.8L5 20.5"/>',
  file: '<path d="M14 3H6.5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8.5z"/><path d="M14 3v5.5h5.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chevR: '<path d="m9.5 6 6 6-6 6"/>',
  chevL: '<path d="m14.5 6-6 6 6 6"/>',
  sliders: '<path d="M4 6.5h9M17 6.5h3M4 12h3M11 12h9M4 17.5h11M19 17.5h1"/><circle cx="15" cy="6.5" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17.5" r="2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  edit: '<path d="M4 20h4L19.5 8.5l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  rotate: '<path d="M20 11.5a8 8 0 1 0-2.3 5.7"/><path d="M20 4.5V11h-6.5"/>',
  share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 16V5M7 9.5l5-5 5 5M5 20h14"/>',
  alert: '<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.5v.3"/>',
  chart: '<path d="M4 20V11M10 20V5M16 20v-7M2.5 20.5h19"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  text: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  more: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
  archive: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  sparkle: '<path d="M12 3.5c.6 4.2 2.3 5.9 6.5 6.5-4.2.6-5.9 2.3-6.5 6.5-.6-4.2-2.3-5.9-6.5-6.5 4.2-.6 5.9-2.3 6.5-6.5z"/><path d="M19 15.5c.3 1.8 1 2.5 2.5 2.8-1.5.3-2.2 1-2.5 2.7-.3-1.7-1-2.4-2.5-2.7 1.5-.3 2.2-1 2.5-2.8z"/>',
  list: '<path d="M8.5 6.5h12M8.5 12h12M8.5 17.5h12"/><circle cx="4.5" cy="6.5" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="17.5" r="1"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8v.2"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
};
const icon = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ICONS.folder}</svg>`;
const ICON_CHOICES = ['landmark', 'briefcase', 'wallet', 'euro', 'heart', 'sprout', 'shield', 'home', 'building', 'car', 'contract', 'receipt', 'idcard', 'grad', 'zap', 'phone', 'repeat', 'user', 'plane', 'paw', 'gift', 'star', 'tag', 'box'];
const COLORS = { lavender: 1, blue: 1, mint: 1, peach: 1, rose: 1, teal: 1, sand: 1, slate: 1 };
const cvars = (c) => { const k = COLORS[c] ? c : 'lavender'; return `--c-bg:var(--k-${k}-bg);--c-fg:var(--k-${k}-fg)`; };

/* =========================================================================
   Vorlagen (Struktur beim ersten Start – alles änderbar)
   ========================================================================= */
const FUEL_SUB = ['Tankbelege', 'tankstelle, kraftstoff, super e10, super e5, super plus, diesel, benzin, zapfsäule, adblue, ladesäule, ladevorgang', 'Tankbeleg'];
const FUEL_FIELDS = [{ name: 'Liter', type: 'number' }, { name: 'Kilometerstand', type: 'number' }];
const FUEL_BRANDS = [['aral', 'Aral'], ['shell', 'Shell'], ['esso', 'Esso'], ['totalenergies', 'TotalEnergies'], ['total', 'TotalEnergies'], ['jet', 'JET'], ['star', 'star'], ['agip', 'Agip'], ['eni', 'Eni'], ['avia', 'AVIA'], ['hem', 'HEM'], ['orlen', 'ORLEN'], ['bft', 'BFT'], ['raiffeisen', 'Raiffeisen'], ['westfalen', 'Westfalen'], ['omv', 'OMV'], ['q1', 'Q1'], ['tamoil', 'Tamoil'], ['oil!', 'OIL!']];
const PRESET = [
  { name: 'Steuern & Finanzen', color: 'blue', icon: 'landmark', areas: [
    { key: 'finanzamt', name: 'Finanzamt', icon: 'landmark', kw: 'finanzamt, steuernummer, einkommensteuer, steuerbescheid, veranlagung, elster, steuer-id, identifikationsnummer, solidaritätszuschlag, kirchensteuer',
      senders: 'Finanzamt', subs: [
        ['Steuerbescheide', 'bescheid für, einkommensteuerbescheid, bescheid über einkommensteuer, festsetzung, festgesetzt, erstattung', 'Einkommensteuerbescheid'],
        ['Steuererklärung', 'steuererklärung, übermittlungsprotokoll, elster, anlage n', 'Steuererklärung'],
        ['Vorauszahlungen', 'vorauszahlung, vorauszahlungsbescheid, einkommensteuer-vorauszahlungen, vorauszahlungen werden, festsetzung der vorauszahlungen', 'Vorauszahlungsbescheid'],
        ['Einspruch & Schriftverkehr', 'einspruch, rückfrage, anhörung, erläuterung, bitte reichen sie', 'Schreiben Finanzamt'],
        ['Belege Werbungskosten', 'arbeitsmittel, fachliteratur, fortbildung, fahrtkosten, arbeitszimmer, homeoffice', 'Beleg Werbungskosten'],
        ['Sonderausgaben & Spenden', 'zuwendungsbestätigung, spende, spendenquittung, mitgliedsbeitrag', 'Spendenquittung'],
        ['Haushaltsnahe Dienste & Handwerker', 'handwerkerleistung, haushaltsnahe, arbeitskosten, lohnanteil, § 35a', 'Handwerkerrechnung'],
      ] },
    { key: 'income-beamter', name: 'Besoldung & Dienstherr', icon: 'briefcase', kw: 'bezügemitteilung, besoldung, bezüge, dienstherr, personalnummer, erfahrungsstufe, beamter, beamtin, ernennung, besoldungsgruppe, dienstbezüge',
      senders: 'Bezügestelle, Personalstelle, Dienststelle', subs: [
        ['Bezügemitteilungen', 'bezügemitteilung, mitteilung über die bezüge, abrechnung der bezüge, gehaltsmitteilung', 'Bezügemitteilung', true],
        ['Lohnsteuerbescheinigung', 'lohnsteuerbescheinigung, ausdruck der elektronischen lohnsteuerbescheinigung', 'Lohnsteuerbescheinigung'],
        ['Besoldungsfestsetzung & Stufen', 'erfahrungsstufe, stufenaufstieg, festsetzung, grundgehalt, besoldungsgruppe', 'Festsetzung Besoldung'],
        ['Zulagen & Familienzuschlag', 'familienzuschlag, zulage, kindergeld, familienkasse', 'Familienzuschlag'],
        ['Reisekosten & Trennungsgeld', 'reisekosten, trennungsgeld, dienstreise, umzugskosten, reisekostenabrechnung', 'Reisekostenabrechnung'],
        ['Ernennung & Personalakte', 'ernennung, ernennungsurkunde, beurteilung, versetzung, abordnung, dienstzeugnis', 'Schreiben Dienstherr'],
      ] },
    { name: 'Bank & Depot', icon: 'wallet', kw: 'kontoauszug, depot, sparkasse, volksbank, kapitalerträge, freistellungsauftrag, wertpapier, girokonto, kontostand',
      senders: 'Bank, Sparkasse, Volksbank, Depotbank', subs: [
        ['Kontoauszüge & Abschlüsse', 'kontoauszug, rechnungsabschluss, kontoabschluss', 'Kontoauszug'],
        ['Jahressteuerbescheinigung', 'jahressteuerbescheinigung, steuerbescheinigung, kapitalerträge, verlustbescheinigung', 'Jahressteuerbescheinigung'],
        ['Depot & Wertpapierabrechnungen', 'wertpapierabrechnung, depotauszug, dividende, ertragsgutschrift, vorabpauschale, sparplan', 'Wertpapierabrechnung'],
        ['Freistellungsaufträge', 'freistellungsauftrag', 'Freistellungsauftrag'],
        ['Kredite & Darlehen', 'darlehen, kredit, tilgung, zinsbindung', 'Darlehensvertrag'],
        ['Konto & Bedingungen', 'preis- und leistungsverzeichnis, bedingungen, kontoeröffnung, entgelt', 'Bankschreiben'],
      ] },
  ] },
  { name: 'Gesundheit & Vorsorge', color: 'mint', icon: 'heart', areas: [
    { key: 'health', name: 'Krankenkasse & Beihilfe', icon: 'heart', kw: 'aok, krankenkasse, krankenversicherung, versichertennummer, beihilfe, pflegeversicherung, bonusprogramm, gesundheitskarte',
      senders: 'AOK PLUS, Beihilfestelle', subs: [
        ['Beitragsbescheide', 'beitragsbescheid, beitragssatz, zusatzbeitrag, beitragsbemessung, beitrag', 'Beitragsbescheid'],
        ['Beihilfe-Bescheide', 'beihilfe, pauschale beihilfe, beihilfebescheid, beihilfeantrag', 'Beihilfebescheid', false, 'beihilfe'],
        ['Arzt- & Zahnarztrechnungen', 'arztrechnung, liquidation, zahnarzt, goä, goz, privatrechnung, igel', 'Arztrechnung'],
        ['Erstattungen & Anträge', 'erstattung, kostenübernahme, heil- und kostenplan, kostenerstattung, antrag', 'Erstattungsantrag'],
        ['Bonusprogramm', 'bonusprogramm, bonus, prämie, gesundheitskurs', 'Bonusprogramm'],
        ['Zuzahlungen & Befreiung', 'zuzahlung, befreiung, belastungsgrenze', 'Zuzahlungsbefreiung'],
        ['Mitgliedschaft & Nachweise', 'mitgliedsbescheinigung, versicherungsbescheinigung, gesundheitskarte, mitgliedschaft', 'Mitgliedsbescheinigung'],
      ] },
    { name: 'Arzttermine', icon: 'calendar', retain: 6, appt: true, kw: 'praxis, arztpraxis, patient, patientin, sprechstunde, terminbestätigung, terminerinnerung, terminvereinbarung, dr. med, kontrolltermin, impftermin, recall, behandlungstermin, untersuchungstermin, vorsorgeuntersuchung',
      senders: '', subs: [
        ['Hausarzt', 'allgemeinmedizin, hausarzt, hausärztlich, internist, innere medizin', 'Termin Hausarzt'],
        ['Zahnarzt', 'zahnarzt, zahnarztpraxis, zahnärztlich, prophylaxe, zahnreinigung, kieferorthopäd', 'Termin Zahnarzt'],
        ['Fachärzte', 'facharzt, orthopäd, dermatolog, augenarzt, augenärzt, radiolog, kardiolog, gynäkolog, frauenarzt, urolog, neurolog, hno-', 'Termin Facharzt'],
        ['Therapie', 'physiotherapie, krankengymnastik, ergotherapie, massage, logopädie, osteopath', 'Termin Therapie'],
        ['Sonstige Termine', '', 'Termin'],
      ] },
    { key: 'altersvorsorge', name: 'Rente & Altersvorsorge', icon: 'sprout', kw: 'rentenversicherung, renteninformation, rentenauskunft, versorgungsauskunft, ruhegehalt, versorgung, riester, rürup, altersvorsorge, versicherungsverlauf',
      senders: 'Deutsche Rentenversicherung Bund, Deutsche Rentenversicherung, Versorgungsstelle', subs: [
        ['Renteninformation & Rentenauskunft', 'renteninformation, rentenauskunft', 'Renteninformation'],
        ['Versorgungsauskunft (Beamte)', 'versorgungsauskunft, ruhegehalt, ruhegehaltfähig, versorgungsbezüge', 'Versorgungsauskunft', false, 'versorgungsauskunft'],
        ['Versicherungsverlauf & Kontenklärung', 'versicherungsverlauf, kontenklärung, versicherungskonto, nachversicherung', 'Versicherungsverlauf'],
        ['Private Vorsorge', 'riester, rürup, private rentenversicherung, betriebliche altersversorgung, standmitteilung, vertragsstand', 'Standmitteilung'],
        ['Zulagen & Bescheinigungen', 'zulage, zulagenantrag, altersvorsorgezulage, bescheinigung nach § 92', 'Zulagenbescheid'],
      ] },
    { name: 'Versicherungen', icon: 'shield', kw: 'versicherungsschein, police, versicherungsnummer, beitragsrechnung, schadennummer, versicherungsnehmer, versicherungsbeginn',
      senders: '', subs: [
        ['Haftpflicht & Diensthaftpflicht', 'haftpflicht, diensthaftpflicht, amtshaftpflicht', 'Haftpflichtversicherung'],
        ['Hausrat', 'hausrat', 'Hausratversicherung'],
        ['Dienst- & Berufsunfähigkeit', 'dienstunfähigkeit, berufsunfähigkeit, bu-versicherung', 'Dienstunfähigkeitsversicherung'],
        ['Unfall', 'unfallversicherung', 'Unfallversicherung'],
        ['Rechtsschutz', 'rechtsschutz', 'Rechtsschutzversicherung'],
        ['Reise & Sonstige', 'reiseversicherung, auslandskranken, reiserücktritt', 'Versicherung'],
        ['Schadensfälle', 'schadenmeldung, schadennummer, schadensfall, regulierung', 'Schadensmeldung'],
      ] },
  ] },
  { name: 'Wohnen & Mobilität', color: 'peach', icon: 'home', areas: [
    { name: 'Wohnen', icon: 'home', kw: 'mietvertrag, vermieter, nebenkosten, betriebskosten, wohnung, miete, hausverwaltung, heizkosten, rundfunkbeitrag',
      senders: 'Vermieter, Hausverwaltung, Stadtwerke, ARD ZDF Deutschlandradio Beitragsservice', subs: [
        ['Mietvertrag & Übergabe', 'mietvertrag, übergabeprotokoll, kaution, wohnungsgeberbestätigung', 'Mietvertrag'],
        ['Nebenkostenabrechnung', 'nebenkostenabrechnung, betriebskostenabrechnung, heizkostenabrechnung, nachzahlung, guthaben', 'Nebenkostenabrechnung'],
        ['Miete & Mieterhöhung', 'mieterhöhung, mietanpassung, indexmiete', 'Mieterhöhung'],
        ['Strom- & Gasabrechnungen', 'jahresabrechnung, verbrauchsabrechnung, kwh, abschlag, zählerstand', 'Jahresabrechnung Strom'],
        ['Rundfunkbeitrag', 'rundfunkbeitrag, beitragsservice, beitragsnummer', 'Rundfunkbeitrag'],
        ['Schriftverkehr', 'mitteilung, schreiben, ankündigung', 'Schreiben Vermieter'],
      ] },
    { name: 'Auto & Mobilität', icon: 'car', kw: 'kfz, fahrzeug, kennzeichen, zulassung, tüv, hauptuntersuchung, kraftfahrzeugsteuer, werkstatt, fahrzeugschein, tankstelle, kraftstoff, zapfsäule',
      senders: 'Hauptzollamt, Zulassungsstelle, Werkstatt, TÜV, DEKRA, Aral, Shell, Esso, TotalEnergies, JET', fields: [{ name: 'Kennzeichen', type: 'text' }, ...FUEL_FIELDS], subs: [
        FUEL_SUB,
        ['Zulassung & Fahrzeugpapiere', 'zulassungsbescheinigung, fahrzeugschein, fahrzeugbrief, zulassung', 'Zulassung'],
        ['Kfz-Versicherung', 'kfz-versicherung, kfz-haftpflicht, teilkasko, vollkasko, schadenfreiheitsklasse', 'Kfz-Versicherung'],
        ['Kfz-Steuer', 'kraftfahrzeugsteuer, kfz-steuer, hauptzollamt', 'Kfz-Steuerbescheid'],
        ['TÜV & HU', 'hauptuntersuchung, prüfbericht, tüv, dekra, abgasuntersuchung', 'Prüfbericht HU'],
        ['Werkstatt & Reparaturen', 'werkstatt, reparatur, inspektion, reifenwechsel', 'Werkstattrechnung'],
        ['Kauf & Finanzierung', 'kaufvertrag, finanzierung, leasing', 'Kaufvertrag Fahrzeug'],
        ['Bußgeld & Parken', 'bußgeld, verwarnungsgeld, anhörungsbogen, parkverstoß', 'Bußgeldbescheid'],
      ] },
  ] },
  { name: 'Verträge & Rechnungen', color: 'lavender', icon: 'contract', areas: [
    { name: 'Verträge', icon: 'contract', kw: 'vertrag, vertragsnummer, laufzeit, mindestlaufzeit, kündigung, auftragsbestätigung, vertragsbestätigung, tarif',
      senders: 'Telekom, Vodafone, O2 Telefónica, 1&1, Stadtwerke', subs: [
        ['Mobilfunk', 'mobilfunk, sim, handyvertrag, rufnummer', 'Mobilfunkvertrag'],
        ['Internet & Festnetz', 'dsl, glasfaser, internet, festnetz, router', 'Internetvertrag'],
        ['Strom & Gas', 'stromliefervertrag, gasliefervertrag, energieliefervertrag, stromvertrag', 'Stromvertrag'],
        ['Mitgliedschaften', 'mitgliedschaft, verein, fitnessstudio, mitgliedsnummer', 'Mitgliedschaft'],
        ['Kündigungen', 'kündigung, kündigungsbestätigung', 'Kündigungsbestätigung'],
        ['Sonstige Verträge', '', 'Vertrag'],
      ] },
    { name: 'Rechnungen & Garantien', icon: 'receipt', kw: 'rechnung, rechnungsnummer, rechnungsdatum, quittung, kassenbon, garantie, gewährleistung, lieferschein, bestellnummer',
      senders: 'Amazon, MediaMarkt, Saturn, OTTO', fields: [{ name: 'Garantie bis', type: 'date' }], subs: [
        ['Elektronik', 'smartphone, laptop, notebook, fernseher, tablet, kopfhörer', 'Rechnung Elektronik'],
        ['Haushalt & Möbel', 'möbel, küche, haushaltsgerät, waschmaschine', 'Rechnung Haushalt'],
        ['Handwerker & Dienstleister', 'handwerker, montage, dienstleistung, arbeitszeit', 'Handwerkerrechnung'],
        ['Online-Käufe', 'bestellung, bestellnummer, online, versand', 'Online-Bestellung'],
        ['Garantie & Gewährleistung', 'garantie, garantiekarte, gewährleistung, garantieschein', 'Garantieschein'],
        ['Sonstige Rechnungen', '', 'Rechnung'],
      ] },
  ] },
  { name: 'Persönliches', color: 'rose', icon: 'user', areas: [
    { name: 'Urkunden & Ausweise', icon: 'idcard', noYears: true, kw: 'urkunde, geburtsurkunde, personalausweis, reisepass, führerschein, meldebescheinigung, standesamt',
      senders: 'Standesamt, Bürgeramt, Fahrerlaubnisbehörde', subs: [
        ['Ausweise (Kopien)', 'personalausweis, reisepass', 'Personalausweis (Kopie)'],
        ['Urkunden', 'geburtsurkunde, urkunde, standesamt, heiratsurkunde', 'Urkunde'],
        ['Führerschein', 'führerschein, fahrerlaubnis', 'Führerschein (Kopie)'],
        ['Meldebescheinigung', 'meldebescheinigung, anmeldung, wohnsitz', 'Meldebescheinigung'],
      ] },
    { name: 'Zeugnisse & Abschlüsse', icon: 'grad', noYears: true, kw: 'zeugnis, abschluss, bachelor, master, immatrikulation, exmatrikulation, zertifikat, teilnahmebescheinigung',
      senders: 'Hochschule, Schule', subs: [
        ['Schul- & Hochschulzeugnisse', 'zeugnis, bachelor, abschlusszeugnis, urkunde, diploma supplement, transcript', 'Zeugnis'],
        ['Arbeitszeugnisse & Beurteilungen', 'arbeitszeugnis, dienstliche beurteilung, beurteilung', 'Arbeitszeugnis'],
        ['Zertifikate & Fortbildungen', 'zertifikat, teilnahmebescheinigung, fortbildung, lehrgang', 'Zertifikat'],
      ] },
    { name: 'Sonstiges', icon: 'box', kw: '', senders: '', subs: [['Allgemein', '', 'Dokument']] },
  ] },
];
const TAG_PRESETS = ['wichtig', 'Original aufbewahren', 'Widerspruch eingelegt', 'nachreichen', 'Kopie', 'digital erhalten'];
const KIND = { dok: 'Dokument', bescheid: 'Bescheid', rechnung: 'Rechnung', vertrag: 'Vertrag' };
const KIND_ICON = { dok: 'file', bescheid: 'landmark', rechnung: 'receipt', vertrag: 'contract' };
const MODE = { none: 'Kein Geld', pay: 'Ich zahle', refund: 'Erstattung beantragen', credit: 'Ich bekomme Geld' };
const MODE_SHORT = { none: 'Ohne', pay: 'Zahlung', refund: 'Erstattung', credit: 'Gutschrift' };
const STATUS = {
  pay: [['offen', 'Offen'], ['bezahlt', 'Bezahlt'], ['widerspruch', 'Einspruch/Widerspruch'], ['erledigt', 'Erledigt']],
  refund: [['offen', 'Noch einreichen'], ['eingereicht', 'Eingereicht'], ['teilweise', 'Teilweise erstattet'], ['erstattet', 'Erstattet'], ['abgelehnt', 'Abgelehnt']],
  credit: [['erwartet', 'Erwartet'], ['erhalten', 'Erhalten'], ['widerspruch', 'Einspruch/Widerspruch']],
};
const OPEN_STATES = { pay: ['offen', 'widerspruch'], refund: ['offen', 'eingereicht'], credit: ['erwartet', 'widerspruch'] };
const STATUS_CLS = { offen: 'warn', eingereicht: 'info', erwartet: 'info', widerspruch: 'rose', bezahlt: 'ok', erstattet: 'ok', erhalten: 'ok', erledigt: 'ok', teilweise: 'pur', abgelehnt: 'bad' };
const NOTICE = { '': '–', '0': 'jederzeit / keine', '2w': '2 Wochen', '1m': '1 Monat', '3m': '3 Monate', '6m': '6 Monate', '12m': '12 Monate' };
const INTERVAL = { m: ['monatlich', 1], q: ['vierteljährlich', 3], h: ['halbjährlich', 6], y: ['jährlich', 12], once: ['einmalig', 0] };
const SUGG_LABEL = { title: 'Titel', sender: 'Absender', ref: 'Aktenzeichen / Nummer', tag: 'Schlagwörter' };

const splitList = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const buildSub = ([name, kw, t, monthly, key]) => ({ id: sid(), name, keywords: splitList(kw), t: t || '', monthly: !!monthly, key: key || '' });
function buildArea(a) {
  return { id: sid(), key: a.key || '', name: a.name, icon: a.icon, useYears: !a.noYears, retainMonths: a.retain || 0, appt: !!a.appt,
    keywords: splitList(a.kw), senders: splitList(a.senders), fields: clone(a.fields || []), subs: a.subs.map(buildSub) };
}
function seedStructure() {
  return { v: 3, groups: PRESET.map((g) => ({ id: sid(), name: g.name, color: g.color, icon: g.icon, areas: g.areas.map(buildArea) })) };
}

/* =========================================================================
   Lebenssituation (Profile): passende Bereiche, alte bleiben als Archiv
   ========================================================================= */
const PROFILES = {
  beamter: { label: 'Verbeamtet', icon: 'landmark', desc: 'Besoldung, Beihilfe, Versorgungsauskunft' },
  angestellt: { label: 'Angestellt', icon: 'briefcase', desc: 'Gehaltsabrechnung, Arbeitsvertrag, Sozialversicherung' },
  selbst: { label: 'Selbstständig', icon: 'receipt', desc: 'Eigene Rechnungen, Umsatzsteuer, Gewerbe' },
  rente: { label: 'In Rente', icon: 'sprout', desc: 'Rentenbescheide, Rentenanpassung, Krankenversicherung der Rentner' },
  pension: { label: 'Im Ruhestand (Pension)', icon: 'sun', desc: 'Versorgungsbezüge, Beihilfe' },
};
const INCOME_AREAS = {
  angestellt: { key: 'income-angestellt', name: 'Gehalt & Arbeitgeber', icon: 'briefcase', kw: 'gehaltsabrechnung, entgeltabrechnung, lohnabrechnung, verdienstabrechnung, arbeitgeber, arbeitsvertrag, personalabteilung, sozialversicherung, bruttoentgelt, lohnsteuerbescheinigung',
    senders: 'Arbeitgeber, Personalabteilung', subs: [
      ['Gehaltsabrechnungen', 'gehaltsabrechnung, entgeltabrechnung, lohnabrechnung, verdienstabrechnung, abrechnung der brutto', 'Gehaltsabrechnung', true],
      ['Lohnsteuerbescheinigung', 'lohnsteuerbescheinigung, ausdruck der elektronischen lohnsteuerbescheinigung', 'Lohnsteuerbescheinigung'],
      ['Arbeitsvertrag & Änderungen', 'arbeitsvertrag, änderungsvertrag, zusatzvereinbarung, gehaltserhöhung, befristung', 'Arbeitsvertrag'],
      ['Sozialversicherung', 'meldebescheinigung zur sozialversicherung, sozialversicherungsausweis, sozialversicherungsnummer', 'Meldebescheinigung Sozialversicherung'],
      ['Bescheinigungen & Zeugnisse', 'arbeitgeberbescheinigung, verdienstbescheinigung, arbeitsbescheinigung, zwischenzeugnis', 'Arbeitgeberbescheinigung'],
      ['Reisekosten & Spesen', 'reisekosten, spesen, dienstreise, fahrtkostenerstattung', 'Reisekostenabrechnung'],
    ] },
  selbst: { key: 'income-selbst', name: 'Selbstständigkeit', icon: 'receipt', kw: 'umsatzsteuer, umsatzsteuer-voranmeldung, gewerbe, gewerbeanmeldung, ihk, handwerkskammer, kleinunternehmer, ust-idnr, betriebsausgaben, honorar',
    senders: 'IHK, Handwerkskammer, Gewerbeamt', subs: [
      ['Ausgangsrechnungen', 'rechnung an, honorarrechnung, leistungszeitraum, zahlbar an', 'Ausgangsrechnung'],
      ['Eingangsrechnungen & Belege', 'rechnung, quittung, beleg, betriebsausgabe', 'Betriebsausgabe'],
      ['Umsatzsteuer', 'umsatzsteuer-voranmeldung, umsatzsteuererklärung, vorsteuer, umsatzsteuerbescheid', 'Umsatzsteuer'],
      ['Gewerbe & Kammer', 'gewerbeanmeldung, gewerbesteuer, ihk-beitrag, handwerkskammer, kammerbeitrag', 'Gewerbe'],
      ['Buchhaltung & Gewinnermittlung', 'einnahmen-überschuss-rechnung, eür, gewinnermittlung, jahresabschluss, buchhaltung, steuerberater', 'Gewinnermittlung'],
      ['Kundenverträge & Aufträge', 'auftrag, angebot, auftragsbestätigung, rahmenvertrag', 'Auftrag'],
    ] },
  rente: { key: 'income-rente', name: 'Rente', icon: 'sprout', kw: 'rentenbescheid, rentenanpassung, rentenbezug, rentenzahlung, renten service, rentenversicherung, rentnerin, rentner, krankenversicherung der rentner, rentenbezugsmitteilung',
    senders: 'Deutsche Rentenversicherung, Renten Service der Deutschen Post', subs: [
      ['Rentenbescheide', 'rentenbescheid, bescheid über, rente wegen alters, altersrente, witwenrente, hinterbliebenenrente', 'Rentenbescheid'],
      ['Rentenanpassung', 'rentenanpassung, anpassung der rente, mitteilung über die anpassung', 'Rentenanpassung'],
      ['Rentenbezugsmitteilung (Steuer)', 'rentenbezugsmitteilung, mitteilung nach § 22a, bescheinigung für das finanzamt', 'Rentenbezugsmitteilung'],
      ['Betriebs- & Zusatzrenten', 'betriebsrente, zusatzversorgung, vbl, betriebliche altersversorgung, zusatzrente', 'Betriebsrente'],
      ['Kranken- & Pflegeversicherung der Rentner', 'krankenversicherung der rentner, kvdr, beitragszuschuss, pflegeversicherung', 'KVdR'],
    ] },
  pension: { key: 'income-pension', name: 'Versorgung & Pension', icon: 'sun', kw: 'versorgungsbezüge, ruhegehalt, versorgungsempfänger, festsetzung der versorgungsbezüge, ruhestand, pension, versorgungsstelle',
    senders: 'Versorgungsstelle, Bezügestelle', subs: [
      ['Mitteilungen Versorgungsbezüge', 'mitteilung über die versorgungsbezüge, bezügemitteilung, versorgungsbezüge', 'Mitteilung Versorgungsbezüge', true],
      ['Festsetzung Ruhegehalt', 'festsetzung, ruhegehalt, ruhegehaltssatz, ruhegehaltfähige dienstzeit', 'Festsetzung Ruhegehalt'],
      ['Lohnsteuerbescheinigung', 'lohnsteuerbescheinigung, ausdruck der elektronischen lohnsteuerbescheinigung', 'Lohnsteuerbescheinigung'],
      ['Anpassungen & Änderungen', 'anpassung der versorgungsbezüge, änderungsmitteilung, familienzuschlag', 'Anpassung Versorgungsbezüge'],
    ] },
};
const BEIHILFE_PROFILES = ['beamter', 'pension'];
const WORK_PROFILES = ['beamter', 'angestellt', 'selbst'];
const allAreas = () => groups().flatMap((g) => g.areas.map((a) => ({ area: a, group: g })));
const areaByKey = (k) => allAreas().find((x) => x.area.key === k) || null;
const profileLabel = (list) => (list || []).map((p) => PROFILES[p] ? PROFILES[p].label : p).join(' + ');
function profilePlan(list) { // Vorschau, was ein Wechsel bewirkt
  const add = [], archive = [], remove = [], reactivate = [];
  for (const p of list) { const ex = areaByKey('income-' + p); if (!ex) add.push(p === 'beamter' ? 'Besoldung & Dienstherr' : INCOME_AREAS[p].name); else if (ex.area.archived) reactivate.push(ex.area.name); }
  for (const { area } of allAreas()) {
    if (!area.key || !area.key.startsWith('income-') || area.archived) continue;
    if (list.includes(area.key.slice(7))) continue;
    const n = docsOfArea(area.id).length; if (n) archive.push(`${area.name} (${nDok(n)})`); else remove.push(area.name);
  }
  return { add, archive, remove, reactivate };
}
async function applyProfiles(list) {
  const st = S.structure; const old = st.profiles || [];
  const since = (st.profileSince ||= {});
  // 1) Einkommens-Bereiche
  for (const g of groups()) {
    for (const a of [...g.areas]) {
      if (!a.key || !a.key.startsWith('income-')) continue;
      const p = a.key.slice(7);
      if (list.includes(p)) { if (a.archived) { a.archived = false; delete a.archivedInfo; } continue; }
      if (a.archived) continue;
      if (docsOfArea(a.id).length) { a.archived = true; a.archivedInfo = `${PROFILES[p] ? PROFILES[p].label : p} · bis ${today().slice(5, 7)}/${today().slice(0, 4)}`; }
      else g.areas = g.areas.filter((x) => x.id !== a.id);
    }
  }
  const fin = areaByKey('finanzamt'); const tg = fin ? fin.group : groups()[0];
  for (const p of list) {
    if (areaByKey('income-' + p)) continue;
    const def = p === 'beamter' ? PRESET.flatMap((g) => g.areas).find((a) => a.key === 'income-beamter') : INCOME_AREAS[p];
    const idx = fin && fin.group === tg ? tg.areas.indexOf(fin.area) + 1 : tg.areas.length;
    tg.areas.splice(idx, 0, buildArea(def));
  }
  for (const p of list) if (!old.includes(p)) since[p] = today();
  // 2) Krankenversicherung (mit / ohne Beihilfe)
  const beih = list.some((p) => BEIHILFE_PROFILES.includes(p));
  const h = areaByKey('health');
  if (h) {
    const a = h.area;
    if (['Krankenkasse & Beihilfe', 'Krankenkasse'].includes(a.name)) a.name = beih ? 'Krankenkasse & Beihilfe' : 'Krankenkasse';
    const sb = a.subs.find((x) => x.key === 'beihilfe');
    if (beih && !sb) a.subs.splice(1, 0, buildSub(['Beihilfe-Bescheide', 'beihilfe, pauschale beihilfe, beihilfebescheid, beihilfeantrag', 'Beihilfebescheid', false, 'beihilfe']));
    if (!beih && sb && !docsOfArea(a.id).some((d) => d.subId === sb.id)) a.subs = a.subs.filter((x) => x !== sb);
    a.senders = a.senders.filter((x) => x !== 'Beihilfestelle'); if (beih) a.senders.push('Beihilfestelle');
  }
  // 3) Altersvorsorge
  const av = areaByKey('altersvorsorge');
  if (av) {
    const a = av.area; const retired = list.length && !list.some((p) => WORK_PROFILES.includes(p));
    if (['Rente & Altersvorsorge', 'Altersvorsorge'].includes(a.name)) a.name = retired ? 'Altersvorsorge' : 'Rente & Altersvorsorge';
    const sv = a.subs.find((x) => x.key === 'versorgungsauskunft');
    if (list.includes('beamter') && !sv) a.subs.splice(1, 0, buildSub(['Versorgungsauskunft (Beamte)', 'versorgungsauskunft, ruhegehalt, ruhegehaltfähig, versorgungsbezüge', 'Versorgungsauskunft', false, 'versorgungsauskunft']));
    if (!list.includes('beamter') && sv && !docsOfArea(a.id).some((d) => d.subId === sv.id)) a.subs = a.subs.filter((x) => x !== sv);
  }
  st.profiles = [...list];
  (st.profileLog ||= []).push({ date: today(), profiles: [...list] });
  await saveStructure();
}

/* Ergänzungen für bereits eingerichtete Apps (eigene Änderungen bleiben erhalten) */
async function migrateStructure() {
  const st = S.structure; let changed = false;
  if ((st.v || 1) < 2) {
    for (const g of st.groups) for (const a of g.areas) {
      if (a.icon !== 'car' && !/auto/i.test(a.name)) continue;
      if (!a.subs.some((x) => x.name === 'Tankbelege')) a.subs.splice(0, 0, { id: sid(), name: FUEL_SUB[0], keywords: FUEL_SUB[1].split(',').map((x) => x.trim()), t: FUEL_SUB[2] });
      a.fields ||= []; for (const f of FUEL_FIELDS) if (!a.fields.some((x) => x.name === f.name)) a.fields.push({ ...f });
      for (const k of ['tankstelle', 'kraftstoff', 'zapfsäule']) if (!a.keywords.includes(k)) a.keywords.push(k);
      break;
    }
    st.v = 2; changed = true;
  }
  if ((st.v || 1) < 3) {
    const map = { 'Finanzamt': 'finanzamt', 'Besoldung & Dienstherr': 'income-beamter', 'Krankenkasse & Beihilfe': 'health', 'Krankenkasse': 'health', 'Rente & Altersvorsorge': 'altersvorsorge', 'Altersvorsorge': 'altersvorsorge' };
    for (const g of st.groups) for (const a of g.areas) {
      if (!a.key && map[a.name] && !st.groups.some((g2) => g2.areas.some((x) => x.key === map[a.name]))) a.key = map[a.name];
      for (const sb of a.subs) { if (!sb.key && sb.name === 'Beihilfe-Bescheide') sb.key = 'beihilfe'; if (!sb.key && sb.name === 'Versorgungsauskunft (Beamte)') sb.key = 'versorgungsauskunft'; }
    }
    st.v = 3; changed = true;
  }
  if (changed) await saveStructure();
}

/* =========================================================================
   Datenbank (IndexedDB – alles bleibt auf dem Gerät)
   ========================================================================= */
const DB = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('sammelmappe', 1);
      r.onupgradeneeded = () => {
        const db = r.result;
        db.createObjectStore('kv');
        db.createObjectStore('docs', { keyPath: 'id' });
        db.createObjectStore('files', { keyPath: 'id' }).createIndex('docId', 'docId');
        db.createObjectStore('reports', { keyPath: 'id' });
      };
      r.onsuccess = () => { this.db = r.result; res(); };
      r.onerror = () => rej(r.error);
    });
  },
  run(store, mode, fn) {
    return new Promise((res, rej) => {
      const tx = this.db.transaction(store, mode);
      const rq = fn(tx.objectStore(store));
      tx.oncomplete = () => res(rq ? rq.result : undefined);
      tx.onerror = () => rej(tx.error);
      tx.onabort = () => rej(tx.error || new Error('Abgebrochen'));
    });
  },
  get(s, k) { return this.run(s, 'readonly', (st) => st.get(k)); },
  put(s, v, k) { return this.run(s, 'readwrite', (st) => (k === undefined ? st.put(v) : st.put(v, k))); },
  del(s, k) { return this.run(s, 'readwrite', (st) => st.delete(k)); },
  all(s) { return this.run(s, 'readonly', (st) => st.getAll()); },
  clear(s) { return this.run(s, 'readwrite', (st) => st.clear()); },
};

/* =========================================================================
   Zustand
   ========================================================================= */
const S = { structure: null, docs: [], trash: [], sugg: {}, settings: {}, learn: { s: {}, w: {}, n: {} } };
let F = null; // aktueller Entwurf im Formular
const isPreview = window.self !== window.top || /claude|anthropic/i.test(location.hostname);

const groups = () => S.structure.groups;
function areaById(id) {
  if (!id) return null;
  for (const g of groups()) for (const a of g.areas) if (a.id === id) return { area: a, group: g };
  return null;
}
const groupById = (id) => groups().find((g) => g.id === id) || null;
const subOf = (area, sid_) => (area && sid_ ? area.subs.find((s) => s.id === sid_) : null);
function docYear(d) {
  const ar = areaById(d.areaId);
  if (ar && !ar.area.useYears) return null;
  if (d.year) return +d.year;
  return d.date ? +d.date.slice(0, 4) : null;
}
const mainOpen = (d) => !!(d.mode && d.mode !== 'none' && (OPEN_STATES[d.mode] || []).includes(d.status));
const instOpen = (d) => (d.installments || []).filter((i) => !i.paid);
const isOpen = (d) => mainOpen(d) || instOpen(d).length > 0;
const statusLabel = (d) => { const l = (STATUS[d.mode] || []).find((x) => x[0] === d.status); return l ? l[1] : ''; };
const nDok = (n) => `${n} Dokument${n === 1 ? '' : 'e'}`;
const docsOfArea = (aid) => S.docs.filter((d) => d.areaId === aid);
const byDateDesc = (a, b) => (b.date || '').localeCompare(a.date || '') || (b.created || 0) - (a.created || 0);
function cancelBy(d) {
  if (d.kind !== 'vertrag' || !d.cEnd || !d.cNotice || d.cNotice === '0') return null;
  const n = parseInt(d.cNotice, 10);
  return d.cNotice.endsWith('w') ? addDays(d.cEnd, -7 * n) : addMonths(d.cEnd, -n);
}
function monthlyCost(d) {
  if (d.cCost == null) return null;
  const iv = INTERVAL[d.cInterval || 'm'];
  return iv && iv[1] ? d.cCost / iv[1] : null;
}
function appealOf(d) {
  if (d.kind !== 'bescheid' || d.appealWatch === false) return null;
  return d.appealDue || appealDeadline(d.date);
}

/* =========================================================================
   Vorschläge (lernen aus Eingaben)
   ========================================================================= */
function learn(key, val) {
  if (val == null) return;
  val = String(val).trim();
  if (!val || val.length > 120) return;
  const m = (S.sugg[key] ||= {});
  m[val] = (m[val] || 0) + 1;
}
function suggestions(key, presets = []) {
  const learned = Object.entries(S.sugg[key] || {}).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
  const seen = new Set(); const out = [];
  for (const v of [...presets, ...learned]) { const k = v.toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push(v); } }
  return out.slice(0, 60);
}
const saveSugg = () => DB.put('kv', S.sugg, 'sugg');
const saveSettings = () => DB.put('kv', S.settings, 'settings');
const saveStructure = () => DB.put('kv', S.structure, 'structure');

/* =========================================================================
   Dokumente speichern
   ========================================================================= */
async function saveDoc(d) {
  delete d._hay;
  d.updated = Date.now();
  const rec = { ...d }; delete rec._hay;
  await DB.put('docs', rec);
  const i = S.docs.findIndex((x) => x.id === d.id);
  if (i >= 0) S.docs[i] = d; else S.docs.push(d);
}
/* Papierkorb: gelöschte und automatisch aussortierte Dokumente bleiben 30 Tage */
const TRASH_DAYS = 30;
async function trashDoc(d, auto) {
  d.trashed = Date.now(); d.trashAuto = !!auto;
  const rec = { ...d }; delete rec._hay; await DB.put('docs', rec);
  S.docs = S.docs.filter((x) => x.id !== d.id); S.trash.push(d);
  S.settings.changes = (S.settings.changes || 0) + 1; saveSettings();
}
async function restoreDoc(id) {
  const d = S.trash.find((x) => x.id === id); if (!d) return;
  if (d.trashAuto) d.keep = true; // sonst würde es beim nächsten Start wieder aussortiert
  delete d.trashed; delete d.trashAuto; S.trash = S.trash.filter((x) => x.id !== id); await saveDoc(d);
}
async function purgeDoc(id) {
  const d = S.trash.find((x) => x.id === id); if (!d) return;
  for (const fid of d.files || []) { await DB.del('files', fid); dropThumb(fid); }
  await DB.del('docs', id); S.trash = S.trash.filter((x) => x.id !== id);
}
function retentionOf(d) {
  const ar = areaById(d.areaId); const m = ar && ar.area.retainMonths;
  if (!m || d.keep) return null;
  const base = d.apptDate || d.date || isoOf(new Date(d.created));
  return { months: m, base, until: addMonths(base, m) };
}
async function housekeeping() {
  let moved = 0;
  for (const d of [...S.docs]) { const r = retentionOf(d); if (r && r.until < today() && !isOpen(d)) { await trashDoc(d, true); moved++; } }
  for (const d of [...S.trash]) if (Date.now() - d.trashed > TRASH_DAYS * 86400000) await purgeDoc(d.id);
  if (moved) { toast(`${moved} abgelaufene${moved === 1 ? 's Dokument' : ' Dokumente'} aussortiert (Papierkorb)`, { label: 'Ansehen', fn: () => go('#/trash') }); if (!location.hash || location.hash === '#/') render(); }
}
async function deleteDoc(id) {
  const d = S.docs.find((x) => x.id === id);
  if (!d) return;
  for (const fid of d.files || []) { await DB.del('files', fid); dropThumb(fid); }
  await DB.del('docs', id);
  S.docs = S.docs.filter((x) => x.id !== id);
  S.settings.changes = (S.settings.changes || 0) + 1; saveSettings();
}

/* =========================================================================
   Bilder, PDF, Vorschaubilder
   ========================================================================= */
const canvasBlob = (c, type = 'image/jpeg', q = 0.82) => new Promise((r) => c.toBlob(r, type, q));
async function makeThumb(src) {
  const w = src.width, h = src.height, sc = Math.min(1, 360 / Math.max(w, h));
  const c = document.createElement('canvas'); c.width = Math.round(w * sc); c.height = Math.round(h * sc);
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height);
  return canvasBlob(c, 'image/jpeg', 0.72);
}
function enhanceCanvas(c) { // „Scan-Optik“: Graustufen + Kontrast strecken, Papier wird weiß
  const ctx = c.getContext('2d'); const im = ctx.getImageData(0, 0, c.width, c.height); const d = im.data;
  const hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) { const y = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000 | 0; d[i] = y; hist[y]++; }
  const n = d.length / 4; let lo = 0, hi = 255, acc = 0;
  while (acc < n * 0.01 && lo < 254) acc += hist[lo++];
  acc = 0; while (acc < n * 0.25 && hi > lo + 10) acc += hist[hi--];
  const range = Math.max(1, hi - lo);
  for (let i = 0; i < d.length; i += 4) {
    let v = (d[i] - lo) * 255 / range; v = v < 0 ? 0 : v > 255 ? 255 : v;
    v = 255 * Math.pow(v / 255, 1.25);
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  ctx.putImageData(im, 0, 0);
}
async function processImage(src, rot = 0, enhance = false) {
  const bmp = await createImageBitmap(src);
  let w = bmp.width, h = bmp.height; const sc = Math.min(1, 2200 / Math.max(w, h));
  w = Math.round(w * sc); h = Math.round(h * sc);
  const r = ((rot % 360) + 360) % 360;
  const c = document.createElement('canvas');
  c.width = r % 180 ? h : w; c.height = r % 180 ? w : h;
  const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high';
  ctx.translate(c.width / 2, c.height / 2); ctx.rotate(r * Math.PI / 180); ctx.drawImage(bmp, -w / 2, -h / 2, w, h);
  if (bmp.close) bmp.close();
  if (enhance) enhanceCanvas(c);
  const blob = await canvasBlob(c, 'image/jpeg', 0.82);
  const thumb = await makeThumb(c);
  return { blob, thumb };
}
let pdfjsP = null;
function pdfjs() {
  return (pdfjsP ||= import(abs('pdf.min.mjs')).then((m) => { m.GlobalWorkerOptions.workerSrc = abs('pdf.worker.min.mjs'); return m; })
    .catch((e) => { pdfjsP = null; throw e; }));
}
async function pdfOpen(blob) { const lib = await pdfjs(); return lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise; }
async function pdfRenderPage(pdf, n, width) {
  const page = await pdf.getPage(n); const v1 = page.getViewport({ scale: 1 });
  const vp = page.getViewport({ scale: width / v1.width });
  const c = document.createElement('canvas'); c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
  const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  await page.render({ canvasContext: ctx, viewport: vp }).promise;
  return c;
}
async function pdfThumb(blob) {
  const pdf = await pdfOpen(blob);
  try { const c = await pdfRenderPage(pdf, 1, 360); return { thumb: await canvasBlob(c, 'image/jpeg', 0.75), pages: pdf.numPages }; }
  finally { pdf.destroy(); }
}
async function pdfText(blob) {
  const pdf = await pdfOpen(blob); const out = [];
  try {
    for (let i = 1; i <= Math.min(pdf.numPages, 30); i++) {
      const p = await pdf.getPage(i); const tc = await p.getTextContent();
      let t = tc.items.map((it) => it.str + (it.hasEOL ? '\n' : ' ')).join('');
      if (t.replace(/\s/g, '').length < 40 && i <= 10 && S.settings.ocr !== false) t = await ocrCanvas(await pdfRenderPage(pdf, i, 1800));
      out.push(t);
    }
  } finally { pdf.destroy(); }
  return out.join('\n\n');
}
const isPdf = (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '');
async function ingestFile(file) {
  if (isPdf(file)) {
    let t = { thumb: null, pages: 1 };
    try { t = await pdfThumb(file); } catch (e) { console.warn(e); }
    return { key: sid(), blob: file, src: file, type: 'application/pdf', name: file.name || 'Dokument.pdf', thumb: t.thumb, pages: t.pages, dirty: true };
  }
  if (/^image\//.test(file.type || '') || /\.(jpe?g|png|webp|gif|bmp)$/i.test(file.name || '')) {
    try {
      const r = await processImage(file);
      return { key: sid(), blob: r.blob, src: r.blob, rot: 0, enh: false, type: 'image/jpeg', name: (file.name || 'Seite').replace(/\.\w+$/, '') + '.jpg', thumb: r.thumb, dirty: true };
    } catch (e) { console.warn('Bild nicht lesbar, wird als Datei abgelegt', e); }
  }
  return { key: sid(), blob: file, src: file, type: file.type || 'application/octet-stream', name: file.name || 'Datei', thumb: null, generic: true, dirty: true };
}
const isImg = (t) => t === 'image/jpeg' || t === 'image/png';
const fileExt = (f) => (f.type === 'application/pdf' ? 'pdf' : f.type === 'image/jpeg' ? 'jpg' : ((f.name || '').match(/\.(\w{1,6})$/) || [])[1] || 'bin');
const thumbURL = new Map();
function dropThumb(id) { const u = thumbURL.get(id); if (u) { URL.revokeObjectURL(u); thumbURL.delete(id); } }
async function hydrateThumbs(root = document) {
  for (const img of $$('img[data-thumb]', root)) {
    const id = img.dataset.thumb; if (img.src) continue;
    let u = thumbURL.get(id);
    if (!u) { const rec = await DB.get('files', id); if (!rec || !rec.thumb) continue; u = URL.createObjectURL(rec.thumb); thumbURL.set(id, u); }
    img.src = u;
  }
}
let viewURLs = [];
function freeViewURLs() { viewURLs.forEach((u) => URL.revokeObjectURL(u)); viewURLs = []; }

/* =========================================================================
   Texterkennung (Tesseract, läuft lokal im Browser)
   ========================================================================= */
let ocrWorkerP = null;
const OCRQ = { q: [], busy: false, progress: 0 };
function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Laden fehlgeschlagen')); document.head.appendChild(s); });
}
function ocrWorker() {
  return (ocrWorkerP ||= (async () => {
    if (!window.Tesseract) await loadScript(abs('tesseract.min.js'));
    return Tesseract.createWorker('deu', 1, {
      workerPath: abs('worker.min.js'), corePath: abs('./').replace(/\/$/, ''), langPath: abs('./').replace(/\/$/, ''),
      gzip: true, workerBlobURL: false,
      logger: (m) => { if (m.status === 'recognizing text') { OCRQ.progress = m.progress; updateOcrUi(); } },
    });
  })().catch((e) => { ocrWorkerP = null; throw e; }));
}
async function ocrCanvas(c) { const w = await ocrWorker(); const { data } = await w.recognize(c); return data.text || ''; }
async function ocrImageBlob(blob) {
  const bmp = await createImageBitmap(blob); const sc = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); if (bmp.close) bmp.close();
  return ocrCanvas(c);
}
const textFor = (blob, type) => (type === 'application/pdf' ? pdfText(blob) : isImg(type) ? ocrImageBlob(blob) : /^text\//.test(type || '') ? blob.text() : Promise.resolve(''));
function ocrEnqueue(job) { OCRQ.q.push(job); updateOcrUi(); runOcrQueue(); }
async function runOcrQueue() {
  if (OCRQ.busy) return; OCRQ.busy = true;
  while (OCRQ.q.length) {
    const job = OCRQ.q.shift(); OCRQ.progress = 0; updateOcrUi();
    try { const t = await job.run(); await job.done(t); } catch (e) { console.warn('OCR', e); if (job.fail) job.fail(e); }
  }
  OCRQ.busy = false; updateOcrUi();
}
function updateOcrUi() {
  let el = $('#ocrpill');
  const n = OCRQ.q.length + (OCRQ.busy ? 1 : 0);
  if (!n) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'ocrpill'; el.className = 'ocrpill'; document.body.appendChild(el); }
  el.innerHTML = `<span class="spin"></span>Text wird erkannt${OCRQ.progress ? ' ' + Math.round(OCRQ.progress * 100) + ' %' : ' …'}${n > 1 ? ` · noch ${n}` : ''}`;
  const st = $('#ocrstate'); if (st) st.innerHTML = ocrStateHtml();
}
async function refreshDocOcr(docId, fillEmpty) {
  const d = S.docs.find((x) => x.id === docId); if (!d) return;
  const recs = await Promise.all((d.files || []).map((id) => DB.get('files', id)));
  d.ocr = recs.map((r) => (r && r.ocr) || '').join('\n\n').trim();
  d.ocrState = recs.every((r) => r && r.ocr != null) ? 'done' : 'pending';
  if (fillEmpty && d.ocrState === 'done' && d.ocr) {
    learnPlacement(d, true);
    const a = analyzeText(d.ocr);
    if (!d.sender && a.sender) d.sender = a.sender;
    if (!d.ref && a.ref) d.ref = a.ref;
    if (!d.date && a.date) d.date = a.date;
  }
  await saveDoc(d);
  if (location.hash === '#/d/' + docId) render();
}
async function resumePendingOcr() {
  if (S.settings.ocr === false) return;
  for (const d of S.docs.filter((x) => x.ocrState === 'pending')) {
    for (const fid of d.files || []) {
      const rec = await DB.get('files', fid);
      if (!rec || rec.ocr != null) continue;
      ocrEnqueue({
        run: async () => { const r = await DB.get('files', fid); return r ? textFor(r.blob, r.type) : ''; },
        done: async (t) => { const r = await DB.get('files', fid); if (r) { r.ocr = t; await DB.put('files', r); } await refreshDocOcr(d.id, true); },
      });
    }
  }
}

/* =========================================================================
   Automatische Erkennung aus dem Text
   ========================================================================= */
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const kwCache = new Map();
function hasKw(t, k) {
  const nk = norm(k); if (!nk) return false;
  if (nk.length >= 6) return t.includes(nk);
  let re = kwCache.get(nk); if (!re) { re = new RegExp('(^|[^a-z0-9])' + reEsc(nk) + '($|[^a-z0-9])'); kwCache.set(nk, re); }
  return re.test(t);
}
/* Lernen aus abgelegten Dokumenten: Absender und typische Wörter je Ablageort */
const STOP = new Set(('aber alle allem allen aller alles also andere anderen auch auf aus bei beim bereits bitte damit dann darf darum dass dein deine dem den denen denn der deren des dessen die dies diese diesem diesen dieser dieses doch dort durch eine einem einen einer eines einige euch euer fuer gegen gemaess hatte hatten hier hinter ihnen ihr ihre ihrem ihren ihrer ihres immer jede jedem jeden jeder jedes jetzt kann koennen kein keine keinem keinen keiner muss muessen nach neben nicht noch nur oder ohne seid sein seine seinem seinen seiner seit sich sie sind soll sollen sowie ueber unter unser unsere vom von vor waehrend war waren warum was weil welche wenn werden wieder wird wir wurde wurden zum zur zwischen sehr geehrte geehrter damen herren freundlichen gruessen telefon telefax email internet seite datum strasse postfach bankverbindung konto mail info hinweis hinweise unsere ihres koennten moechten erhalten mitteilen').split(' '));
function tokens(text) {
  const out = new Set();
  for (const w of norm(text).split(/[^a-z0-9]+/)) {
    if (w.length < 5 || w.length > 30 || /\d/.test(w) || STOP.has(w)) continue;
    out.add(w); if (out.size >= 160) break;
  }
  return [...out];
}
function learnPlacement(d, wordsOnly) {
  if (!d.areaId) return;
  const L = S.learn; const key = d.areaId + '|' + (d.subId || '');
  if (!wordsOnly) {
    L.n[key] = (L.n[key] || 0) + 1;
    if (d.sender) { const s = norm(d.sender); const m = (L.s[s] ||= {}); m[key] = (m[key] || 0) + 1; }
  }
  if (d.ocr) {
    const m = (L.w[key] ||= {}); for (const w of tokens(d.ocr)) m[w] = (m[w] || 0) + 1;
    const ent = Object.entries(m); if (ent.length > 700) { ent.sort((a, b) => b[1] - a[1]); L.w[key] = Object.fromEntries(ent.slice(0, 500)); }
  }
  DB.put('kv', S.learn, 'learn').catch(console.warn);
}
function learnedScores(text, t) {
  const L = S.learn; const res = {}; const why = {};
  const keys = Object.keys(L.n).filter((k) => areaById(k.split('|')[0]));
  if (!keys.length) return { res, why };
  // bekannte Absender im Text
  for (const [s, m] of Object.entries(L.s)) {
    if (s.length < 5 || !hasKw(t, s)) continue;
    const tot = Object.values(m).reduce((a, b) => a + b, 0);
    for (const [k, c] of Object.entries(m)) { if (!keys.includes(k)) continue; res[k] = (res[k] || 0) + 6 * c / tot + 2 * Math.log2(1 + c); (why[k] ||= []).push(`Absender schon ${c}× hier abgelegt`); }
  }
  // ähnlicher Inhalt
  const words = tokens(text); if (!words.length) return { res, why };
  const df = {}; for (const k of keys) { const m = L.w[k]; if (m) for (const w of words) if (m[w]) df[w] = (df[w] || 0) + 1; }
  for (const k of keys) {
    const m = L.w[k]; if (!m) continue; const n = L.n[k] || 1; let sc = 0, hits = 0;
    for (const w of words) { const c = m[w]; if (!c) continue; hits++; sc += (Math.min(c, n) / n) * Math.log(1 + keys.length / df[w]); }
    if (hits >= 4) { const v = Math.min(8, sc * 0.5); res[k] = (res[k] || 0) + v; if (v >= 2) (why[k] ||= []).push('ähnlich wie frühere Dokumente'); }
  }
  return { res, why };
}

const NUMW = { ein: 1, eine: 1, einem: 1, einer: 1, zwei: 2, drei: 3, vier: 4, fuenf: 5, sechs: 6, sieben: 7, acht: 8, zehn: 10, zwoelf: 12, vierzehn: 14, einundzwanzig: 21, dreissig: 30 };
const kwW = (k) => { const n = norm(k).length; return n >= 15 ? 4 : n > 8 ? 3 : 2; };
const ORG = /gmbh|\bag\b|\bkg\b|e\.\s?v\.|praxis|\bdr\.|stadtwerke|versicherung|bank|sparkasse|amt\b|kasse|verwaltung|service|zentrum|klinik|hochschule|universit|landes|bundes|stadt |gemeinde|kreis|rechtsanw|kanzlei|werke\b|telekom|vodafone|\bsteuerberat/i;
function analyzeText(text) {
  const out = { subByArea: {}, candidates: [] };
  if (!text || text.replace(/\s/g, '').length < 15) return out;
  const t = norm(text); const lines = text.split(/\n/);

  // ---------- Absender ----------
  const fa = text.match(/Finanzamt\s+([A-ZÄÖÜ][\wäöüß\-]+(?:[ -][A-ZÄÖÜ][\wäöüß]+)?)/);
  if (fa) out.sender = 'Finanzamt ' + fa[1];
  else {
    const cands = [];
    for (const g of groups()) for (const a of g.areas) for (const s of a.senders || []) cands.push(s);
    for (const s of Object.keys(S.sugg.sender || {})) cands.push(s);
    cands.sort((x, y) => y.length - x.length);
    for (const s of cands) { if (norm(s).length >= 5 && hasKw(t, s)) { out.sender = s; break; } }
    const head = lines.map((l) => l.trim()).filter(Boolean).slice(0, 8);
    const orgLine = head.find((l) => l.length >= 4 && l.length <= 50 && /[A-Za-zÄÖÜäöü]{3}/.test(l) && !/^\d/.test(l) && !/datum|seite|telefon|e-mail|www\.|straße|str\.|postfach|\d{5}\s/i.test(l) && ORG.test(l));
    if (orgLine && (!out.sender || norm(orgLine).includes(norm(out.sender)))) out.sender = orgLine.replace(/[,;:·|]+$/, '').trim();
  }

  // ---------- Ablageort (Stichwörter + Gelerntes) ----------
  const areaSc = {}, subSc = {}, reasons = {};
  for (const g of groups()) for (const a of g.areas) {
    let sc = 0; const hit = [];
    for (const k of a.keywords || []) if (hasKw(t, k)) { sc += kwW(k); hit.push(k); }
    for (const s of a.senders || []) if (norm(s).length >= 5 && hasKw(t, s)) { sc += 3; hit.push(s); }
    let bs = 0;
    for (const s of a.subs) { let ss = 0; for (const k of s.keywords || []) if (hasKw(t, k)) { ss += kwW(k); hit.push(k); } subSc[a.id + '|' + s.id] = ss; if (ss > bs) bs = ss; }
    areaSc[a.id] = sc + bs * 0.8;
    if (hit.length) reasons[a.id] = ['Stichwörter: ' + [...new Set(hit)].slice(0, 3).join(', ')];
  }
  const Ls = learnedScores(text, t);
  for (const [k, v] of Object.entries(Ls.res)) {
    const [aid, sId] = k.split('|');
    areaSc[aid] = (areaSc[aid] || 0) + v; if (sId) subSc[k] = (subSc[k] || 0) + v;
    reasons[aid] = [...(Ls.why[k] || []), ...(reasons[aid] || [])];
  }

  // ---------- Art ----------
  if (/bescheid|festsetzung/.test(t)) out.kind = 'bescheid';
  else if (/\brechnung\b|rechnungsnummer|rechnungsbetrag|liquidation|rechnungsdatum/.test(t)) out.kind = 'rechnung';
  else if (/\bvertrag\b|versicherungsschein|vertragsnummer|auftragsbestaetigung|vertragsbestaetigung/.test(t)) out.kind = 'vertrag';

  // ---------- Briefdatum ----------
  const now = new Date(); const maxIso = addDays(today(), 7); const dates = [];
  const reD = /(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4}|\d{2})(?!\d)/g; let m;
  while ((m = reD.exec(text))) {
    let [, d, mo, y] = m; y = +y; if (y < 100) y += 2000; d = +d; mo = +mo;
    if (mo < 1 || mo > 12 || d < 1 || d > 31 || y < 1950 || y > now.getFullYear() + 3) continue;
    const s = `${y}-${pad(mo)}-${pad(d)}`;
    const ctx = norm(text.slice(Math.max(0, m.index - 28), m.index));
    dates.push({ s, labeled: /datum|vom\b|den\b/.test(ctx), future: s > maxIso });
  }
  const pick = dates.find((x) => x.labeled && !x.future) || dates.find((x) => !x.future);
  if (pick) out.date = pick.s;

  // ---------- Bezugsjahr ----------
  const my = t.match(/fuer (?:das |den )?(?:kalenderjahr |steuerjahr |jahr |veranlagungszeitraum |abrechnungsjahr )?(20\d\d)\b/) || t.match(/veranlagungszeitraum:? (20\d\d)/) || t.match(/einkommensteuer (20\d\d)\b/) || t.match(/(?:kosten|neben|heiz|jahres|verbrauchs)abrechnung(?: fuer)?(?: das jahr)? (20\d\d)\b/) || t.match(/abrechnungsjahr:? (20\d\d)\b/);
  if (my) out.year = +my[1]; else if (out.date) out.year = +out.date.slice(0, 4);

  // ---------- Betrag & Richtung ----------
  const AMT = /(-?\d{1,3}(?:\.\d{3})*,\d{2}|-?\d+,\d{2})\s*(?:€|eur)?/gi;
  const keys = [
    ['verbleibende erstattung', 'credit'], ['erstattungsbetrag', 'credit'], ['wird erstattet', 'credit'], ['zu erstatten', 'credit'], ['erstatten wir', 'credit'], ['ihr guthaben', 'credit'],
    ['zu ihren gunsten', 'credit'], ['ueberweisen wir', 'credit'], ['rueckzahlung', 'credit'], ['gutschrift', 'credit'], ['auszahlungsbetrag', 'credit'], ['erstattung', 'credit'], ['guthaben', 'credit'],
    ['nachzahlung', 'pay'], ['zu zahlen', 'pay'], ['zahlbetrag', 'pay'], ['rechnungsbetrag', 'pay'], ['gesamtbetrag', 'pay'], ['endbetrag', 'pay'], ['bitte ueberweisen', 'pay'], ['zahlbar', 'pay'], ['summe', 'pay'], ['gesamt', 'pay'], ['betrag', null],
  ];
  outer: for (const [k, mode] of keys) {
    for (let i = 0; i < lines.length; i++) {
      const nl = norm(lines[i]); if (!nl.includes(k)) continue;
      const cand = (lines[i] + ' ' + (lines[i + 1] || '')).match(AMT);
      if (cand && cand.length) {
        const a = parseAmount(cand[0]); if (a == null || Math.abs(a) === 0) continue;
        out.amount = Math.abs(a);
        if (nl.includes('nachzahlung') && nl.includes('guthaben')) { if (a < 0 || /-\s*$/.test(cand[0])) out.mode = 'credit'; } // „Nachzahlung/Guthaben“: Vorzeichen entscheidet
        else if (mode) out.mode = mode;
        break outer;
      }
    }
  }
  if (out.amount != null && !out.mode && out.kind === 'rechnung') out.mode = 'pay';

  // ---------- Frist: festes Datum ----------
  const md = t.match(/(?:faellig|zahlbar|zu zahlen|ueberweisen sie|spaetestens|bis zum|bis spaetestens|einzureichen bis|vorzulegen bis)\s*(?:am|bis|bis zum|zum)?\s*:?\s*(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  if (md) { const s = `${md[3]}-${pad(md[2])}-${pad(md[1])}`; if (s >= (out.date || '0')) out.due = s; }
  // ---------- Frist: „innerhalb von 14 Tagen“ ----------
  if (!out.due) {
    const mr = t.match(/(?:innerhalb|binnen|zahlbar in|zahlungsziel:?|spaetestens in|in den naechsten|netto)\s+(?:von\s+)?(?:den\s+)?(\d{1,3}|[a-z]+)\s+(tag|tage|tagen|woche|wochen|monat|monate|monaten)\b/);
    if (mr) {
      const n = /^\d+$/.test(mr[1]) ? +mr[1] : NUMW[mr[1]];
      if (n && n <= 365) {
        const base = out.date || today(); const u = mr[2];
        out.due = u.startsWith('tag') ? addDays(base, n) : u.startsWith('woche') ? addDays(base, 7 * n) : addMonths(base, n);
        out.dueNote = `${n} ${u.startsWith('tag') ? (n === 1 ? 'Tag' : 'Tage') : u.startsWith('woche') ? (n === 1 ? 'Woche' : 'Wochen') : (n === 1 ? 'Monat' : 'Monate')} ab ${out.date ? 'Briefdatum ' + fmtDate(out.date) : 'heute'}`;
      }
    }
  }

  // ---------- Mehrere Zahltermine ----------
  if (/vorauszahlung|\braten?\b|abschlag|abschlaege|zahlungstermin|faelligkeit|teilbetrag|zahlungsplan|faellig am|ratenzahlung/.test(t)) {
    const inst = []; const seen = new Set();
    for (const line of lines) {
      const dm = line.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/); if (!dm) continue;
      const after = line.slice(dm.index + dm[0].length);
      const am = after.match(/(\d{1,3}(?:\.\d{3})*,\d{2})/) || line.slice(0, dm.index).match(/(\d{1,3}(?:\.\d{3})*,\d{2})\s*(?:€|eur)?\s*$/i);
      if (!am) continue;
      const ds = `${dm[3]}-${pad(dm[2])}-${pad(dm[1])}`;
      if ((out.date && ds <= out.date) || seen.has(ds)) continue;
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
    if (inst.length >= 2) out.installments = inst.slice(0, 24);
  }

  // ---------- Termin (Datum + Uhrzeit) ----------
  const T = text.replace(/\s+/g, ' ');
  const GOOD = /termin|vorsprache|untersuchung|sprechstunde|besichtigung|ablesung|einladung|vorstellung|gespraech|anhoerung|beratung|erscheinen|laden wir|bitten wir sie|treffen|abholung|montage|wartung|ortstermin|sitzung|verhandlung|behandlung|impfung|pruefung|kontrolle|vorsorge/;
  const BAD = /stand|erstellt|gedruckt|druckdatum|gesendet|versand|eingegangen|eingang|zeitstempel|uhrzeit:/;
  const fixYear = (d, mo, y) => {
    let yy = y ? +y : null; if (yy && yy < 100) yy += 2000;
    if (!yy) { yy = out.date ? +out.date.slice(0, 4) : now.getFullYear(); const s0 = `${yy}-${pad(mo)}-${pad(d)}`; if (s0 < (out.date || today())) yy++; }
    return `${yy}-${pad(mo)}-${pad(d)}`;
  };
  const tryAppt = (idx, d, mo, y, hh, mi, hasUm) => {
    d = +d; mo = +mo; hh = +hh; mi = +mi;
    if (mo < 1 || mo > 12 || d < 1 || d > 31 || hh > 23 || mi > 59) return false;
    const pre = norm(T.slice(Math.max(0, idx - 100), idx)), post = norm(T.slice(idx, idx + 70));
    if (BAD.test(pre.slice(-35))) return false;
    if (!GOOD.test(pre + ' ' + post) && !hasUm) return false;
    const ds = fixYear(d, mo, y); if (out.date && ds < out.date) return false;
    out.apptDate = ds; out.apptTime = `${pad(hh)}:${pad(mi)}`; return true;
  };
  const reA = /(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4}|\d{2})?\s*,?\s*(um|ab|von)?\s*(\d{1,2})[:.](\d{2})\s*(?:uhr|h\b)/gi;
  while ((m = reA.exec(T))) if (tryAppt(m.index, m[1], m[2], m[3], m[5], m[6], !!m[4])) break;
  if (!out.apptDate) {
    const reB = /(?:um\s+)?(\d{1,2})[:.](\d{2})\s*uhr\s*,?\s*(?:am\s+)?(?:[A-Za-zäöü]+,?\s+)?(?:den\s+)?(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4}|\d{2})?/gi;
    while ((m = reB.exec(T))) if (tryAppt(m.index, m[3], m[4], m[5], m[1], m[2], /^um/i.test(m[0]))) break;
  }
  if (!out.apptDate) {
    const mt = t.match(/termin(?:\s+am|\s*:)\s*(?:[a-z]+,?\s+)?(?:den\s+)?(\d{1,2})\.(\d{1,2})\.(\d{4})?/);
    if (mt) { const ds = fixYear(+mt[1], +mt[2], mt[3]); if (!out.date || ds >= out.date) out.apptDate = ds; }
  }

  // ---------- Tankbeleg ----------
  const isFuel = /tankstelle|kraftstoff|zapfs|super e ?10|super e ?5|super plus|superplus|\bdiesel\b|\bbenzin\b|adblue|ladesaeule|ladevorgang/.test(t) && /(\d[.,]\d{2,3})\s*(?:l|ltr|liter)\b|eur ?\/ ?l|€ ?\/ ?l|liter|\bltr\b/.test(t);
  if (isFuel) {
    const fuel = {};
    const ml = text.match(/(\d{1,3}[.,]\d{2,3})\s*(?:[IlL|1]{1,2}|ltr\.?|liter)\s*[x×*]/i) || text.match(/(\d{1,3}[.,]\d{2,3})\s*(?:l|ltr\.?|liter)\b/i); if (ml) fuel.liters = parseAmount(ml[1].replace(/(\d)[.,](\d{2,3})$/, '$1,$2'));
    const mp = text.match(/(\d[.,]\d{3})\s*(?:€|eur)?\s*\/\s*l\b/i) || text.match(/(?:eur|€)\s*\/\s*l(?:iter)?\s*:?\s*(\d[.,]\d{3})/i); if (mp) fuel.ppl = parseFloat(mp[1].replace(',', '.'));
    const mk = t.match(/super ?e ?10|super ?e ?5|super ?plus|superplus|diesel|adblue|ultimate \w+|v-power \w+|strom/); if (mk) fuel.type = mk[0].replace(/\b\w/g, (c) => c.toUpperCase());
    // Gesamtbetrag des Belegs
    let total = null;
    for (const k of ['zu zahlen', 'summe', 'gesamt', 'total', 'betrag', 'girocard', 'ec-karte', 'kartenzahlung', 'bar']) {
      for (let i = 0; i < lines.length && total == null; i++) { if (!norm(lines[i]).includes(k)) continue; const am = lines[i].match(/(\d{1,4}[.,]\d{2})(?!\d)/g); if (am) { const v = parseAmount(am[am.length - 1]); if (v && v > 1) total = v; } }
      if (total != null) break;
    }
    if (total == null && fuel.liters && fuel.ppl) total = Math.round(fuel.liters * fuel.ppl * 100) / 100;
    if (fuel.liters == null && total && fuel.ppl) fuel.liters = Math.round(total / fuel.ppl * 100) / 100;
    if (total != null) { out.amount = total; out.mode = 'pay'; }
    out.kind = 'rechnung'; out.paid = true; out.fuel = fuel;
    for (const [k, name] of FUEL_BRANDS) if (new RegExp('(^|[^a-z0-9])' + reEsc(k) + '($|[^a-z0-9])').test(t)) { out.sender = name; break; }
    for (const g of groups()) for (const a of g.areas) for (const s2 of a.subs) if (s2.name === 'Tankbelege') { areaSc[a.id] = (areaSc[a.id] || 0) + 8; subSc[a.id + '|' + s2.id] = (subSc[a.id + '|' + s2.id] || 0) + 8; reasons[a.id] = ['Tankbeleg erkannt', ...(reasons[a.id] || [])]; }
    delete out.installments; delete out.due; delete out.apptDate; delete out.apptTime;
  }
  // ---------- Ablageort festlegen (nach Termin-Erkennung) ----------
  if (out.apptDate) for (const g of groups()) for (const a of g.areas) if (a.appt && (areaSc[a.id] || 0) > 0) { areaSc[a.id] += 6; reasons[a.id] = ['Termin erkannt', ...(reasons[a.id] || [])]; }
  const bestSub = (aid) => { const a = areaById(aid).area; let b = null, bv = 0; for (const s of a.subs) { const v = subSc[aid + '|' + s.id] || 0; if (v > bv) { bv = v; b = s.id; } } return b; };
  for (const g of groups()) for (const a of g.areas) { const b = bestSub(a.id); if (b) out.subByArea[a.id] = b; }
  for (const aid of Object.keys(areaSc)) { const x = areaById(aid); if (x && x.area.archived) areaSc[aid] *= 0.6; }
  const ranked = Object.entries(areaSc).filter(([aid, v]) => v >= 2 && areaById(aid)).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const total = ranked.reduce((s, x) => s + x[1], 0);
  for (const [aid, v] of ranked) out.candidates.push({ areaId: aid, subId: out.subByArea[aid] || null, conf: v / total, reasons: [...new Set(reasons[aid] || [])].slice(0, 2) });
  if (out.candidates.length) { out.areaId = out.candidates[0].areaId; if (out.candidates[0].subId) out.subId = out.candidates[0].subId; }
  // ---------- Aktenzeichen / Nummer ----------
  const mr = text.match(/(Steuernummer|St\.?-?Nr\.?|Aktenzeichen|Az\.|Gesch(?:ä|ae)ftszeichen|Versicherungsnummer|Versichertennummer|Kundennummer|Kunden-Nr\.?|Vertragsnummer|Vertrags-Nr\.?|Rechnungsnummer|Rechnungs-Nr\.?|Mitgliedsnummer|Beitragsnummer|Personalnummer|Rentenversicherungsnummer)\s*[:.]?\s*([A-Za-z0-9][A-Za-z0-9\/\-\. ]{3,30})/i);
  if (mr) {
    const toks = mr[2].trim().split(/\s+/); const keep = [];
    for (const tk of toks) { if (/[a-zäöü]{2,}/.test(tk) || keep.length >= 4) break; keep.push(tk); }
    const v = keep.join(' ').replace(/[.\-\/]+$/, ''); if (v.length >= 4 && /\d/.test(v)) out.ref = v;
  }
  return out;
}

function suggestTitle(f) {
  const ar = areaById(f.areaId); if (!ar) return '';
  const s = subOf(ar.area, f.subId); if (!s) return '';
  let t = s.t || s.name;
  if (s.monthly && f.date) t += ' ' + f.date.slice(5, 7) + '/' + f.date.slice(0, 4);
  else if (ar.area.useYears && f.year) t += ' ' + f.year;
  return t;
}

/* =========================================================================
   Oberfläche: Toast, Sheets, Dialoge
   ========================================================================= */
let toastT = null;
function toast(msg, action) {
  const el = $('#toast'); el.innerHTML = `<span>${esc(msg)}</span>${action ? `<button id="toastbtn">${esc(action.label)}</button>` : ''}`;
  el.classList.add('show'); clearTimeout(toastT);
  if (action) $('#toastbtn').onclick = () => { el.classList.remove('show'); action.fn(); };
  toastT = setTimeout(() => el.classList.remove('show'), action ? 7000 : 2600);
}
function busy(msg) {
  let el = $('#busy');
  if (!msg) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'busy'; el.className = 'busy'; document.body.appendChild(el); }
  el.innerHTML = `<div><span class="spin"></span>${esc(msg)}</div>`;
}
let sheetCur = null;
function openSheet(inner, onClose) {
  closeSheet(true);
  const scrim = document.createElement('div'); scrim.className = 'scrim';
  const sh = document.createElement('div'); sh.className = 'sheet'; sh.innerHTML = `<div class="grab"></div>${inner}`;
  document.body.append(scrim, sh);
  requestAnimationFrame(() => { scrim.classList.add('show'); sh.classList.add('show'); });
  sheetCur = { scrim, sh, onClose };
  scrim.onclick = () => closeSheet();
  return sh;
}
function closeSheet(silent) {
  if (!sheetCur) return;
  const { scrim, sh, onClose } = sheetCur; sheetCur = null;
  scrim.classList.remove('show'); sh.classList.remove('show');
  setTimeout(() => { scrim.remove(); sh.remove(); }, 260);
  if (!silent && onClose) onClose();
}
function uiField(f) {
  const v = f.value ?? '';
  if (f.type === 'icon') return `<div class="fld"><span>${esc(f.label)}</span><div class="iconpick">${ICON_CHOICES.map((n) => `<label><input type="radio" name="${f.name}" value="${n}" ${n === v ? 'checked' : ''}>${icon(n)}</label>`).join('')}</div></div>`;
  if (f.type === 'color') return `<div class="fld"><span>${esc(f.label)}</span><div class="colorpick">${Object.keys(COLORS).map((c) => `<label style="${cvars(c)};background:var(--c-bg)"><input type="radio" name="${f.name}" value="${c}" ${c === v ? 'checked' : ''}></label>`).join('')}</div></div>`;
  if (f.type === 'check') return `<label class="toggle"><span class="tl">${esc(f.label)}${f.hint ? `<small>${esc(f.hint)}</small>` : ''}</span><span class="sw"><input type="checkbox" name="${f.name}" ${v ? 'checked' : ''}><i></i></span></label>`;
  if (f.type === 'select') return `<label class="fld"><span>${esc(f.label)}</span><select class="inp" name="${f.name}">${f.options.map(([k, l]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  if (f.type === 'textarea') return `<label class="fld"><span>${esc(f.label)}</span><textarea class="inp" name="${f.name}" placeholder="${esc(f.ph || '')}">${esc(v)}</textarea>${f.hint ? `<div class="small muted" style="margin-top:4px">${esc(f.hint)}</div>` : ''}</label>`;
  return `<label class="fld"><span>${esc(f.label)}</span><input class="inp" name="${f.name}" value="${esc(v)}" placeholder="${esc(f.ph || '')}" ${f.type === 'number' ? 'inputmode="numeric"' : ''} autocomplete="off"></label>`;
}
function uiForm({ title, text, fields = [], ok = 'Speichern', danger = null, okDanger = false }) {
  return new Promise((res) => {
    let done = false;
    const fin = (v) => { if (done) return; done = true; closeSheet(true); res(v); };
    const sh = openSheet(`<h2>${esc(title)}</h2>${text ? `<p>${text}</p>` : ''}<form>${fields.map(uiField).join('')}
      <div class="sheet-actions">${danger ? `<button type="button" class="btn danger" data-x="danger">${icon('trash')}${esc(danger)}</button>` : ''}
      <button type="button" class="btn" data-x="cancel">Abbrechen</button><button type="submit" class="btn ${okDanger ? 'danger' : 'primary'}">${esc(ok)}</button></div></form>`, () => fin(null));
    const form = $('form', sh);
    form.onsubmit = (e) => {
      e.preventDefault(); const o = {};
      for (const f of fields) {
        if (f.type === 'check') o[f.name] = form.elements[f.name].checked;
        else if (f.type === 'icon' || f.type === 'color') { const el = form.querySelector(`input[name="${f.name}"]:checked`); o[f.name] = el ? el.value : f.value; }
        else o[f.name] = form.elements[f.name].value.trim();
      }
      fin(o);
    };
    $('[data-x="cancel"]', sh).onclick = () => fin(null);
    const dz = $('[data-x="danger"]', sh); if (dz) dz.onclick = () => fin({ __danger: true });
    const first = $('input.inp', sh); if (first && !first.value) setTimeout(() => first.focus(), 280);
  });
}
const uiConfirm = (title, text, ok = 'OK', danger = false) => uiForm({ title, text, ok, okDanger: danger }).then((r) => !!r);

/* =========================================================================
   Darstellung (hell / dunkel)
   ========================================================================= */
const darkMQ = matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const t = S.settings.theme || 'dark';
  const mode = t === 'system' ? (darkMQ.matches ? 'dark' : 'light') : t;
  document.documentElement.dataset.mode = mode;
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = mode === 'dark' ? '#0F0F16' : '#F5F4FA';
}
darkMQ.addEventListener && darkMQ.addEventListener('change', () => { if ((S.settings.theme || 'dark') === 'system') applyTheme(); });

/* =========================================================================
   Router & Grundgerüst
   ========================================================================= */
let navCount = 0;
window.addEventListener('hashchange', () => { navCount++; render(); });
function parseRoute() {
  const h = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = h.split('?');
  return { parts: path.split('/').filter(Boolean).map(decodeURIComponent), q: new URLSearchParams(qs || '') };
}
function go(h, replace) { if (replace) { location.replace(h); } else location.hash = h; }
function goBack(fallback = '#/') { if (navCount > 0 && history.length > 1) history.back(); else go(fallback, true); }

function topbar(title, { sub = '', actions = '', ic = '', col = '', back = true, fallback = '#/' } = {}) {
  return `<header class="topbar">
    ${back ? `<button class="iconbtn" data-act="back" data-fb="${esc(fallback)}" aria-label="Zurück">${icon('chevL')}</button>` : ''}
    ${ic ? `<div class="tb-ic" style="${cvars(col)}">${icon(ic)}</div>` : ''}
    <div class="tb-title"><div class="tb-h">${esc(title)}</div>${sub ? `<div class="tb-sub">${esc(sub)}</div>` : ''}</div>
    <div class="tb-actions">${actions}</div></header>`;
}
function setTabs(active) {
  const tabs = { home: ['home', 'Start'], search: ['search', 'Suche'], fristen: ['clock', 'Fristen'], settings: ['sliders', 'Mehr'] };
  const dl = deadlines().filter((x) => x.days <= 14).length;
  for (const el of $$('#tabbar [data-tab]')) {
    const [ic, lb] = tabs[el.dataset.tab];
    el.classList.toggle('on', el.dataset.tab === active);
    el.innerHTML = `${icon(ic)}<span>${lb}</span>${el.dataset.tab === 'fristen' && dl ? `<span class="dot">${dl}</span>` : ''}`;
  }
  $('#tabbar .tab-scan').innerHTML = icon('camera');
}

async function render() {
  closeSheet(true); freeViewURLs();
  const { parts, q } = parseRoute();
  const app = $('#app'); let html = ''; let tab = ''; let after = null; let form = false; let welcome = false;
  const [p0, p1, p2, p3] = parts;
  try {
    if (!S.structure.profiles && p0 !== 'structure') { html = viewWelcome(); welcome = true; }
    else if (!p0) { html = viewHome(); tab = 'home'; }
    else if (p0 === 'g') html = viewGroup(p1);
    else if (p0 === 'a' && p2 === 'y') html = viewYear(p1, +p3);
    else if (p0 === 'a' && p2 === 's') html = viewSub(p1, p3);
    else if (p0 === 'a' && p2 === 'all') html = viewAreaAll(p1);
    else if (p0 === 'a') html = viewArea(p1);
    else if (p0 === 'd') { html = await viewDoc(p1); after = () => mountDoc(p1); }
    else if (p0 === 'new' || p0 === 'edit') { await ensureDraft(p0 === 'edit' ? p1 : null, q); html = viewForm(); form = true; after = mountForm; }
    else if (p0 === 'search') { html = viewSearch(q); tab = 'search'; after = mountSearch; }
    else if (p0 === 'open') html = viewOpen();
    else if (p0 === 'fristen') { html = viewDeadlines(); tab = 'fristen'; }
    else if (p0 === 'vertraege') html = viewContracts();
    else if (p0 === 'reports') html = await viewReports();
    else if (p0 === 'report') html = viewReport(+p1, p2 || null);
    else if (p0 === 'snap') html = await viewSnapshot(p1);
    else if (p0 === 'unsorted') html = viewUnsorted();
    else if (p0 === 'settings') { html = viewSettings(); tab = 'settings'; after = mountSettings; }
    else if (p0 === 'structure' && p1 === 'a') html = viewAreaEditor(p2);
    else if (p0 === 'structure') html = viewStructure();
    else if (p0 === 'sugg') html = viewSugg();
    else if (p0 === 'trash') html = viewTrash();
    else html = viewHome();
  } catch (e) {
    console.error(e);
    html = topbar('Fehler') + `<div class="section"><div class="card pad">Diese Seite konnte nicht geladen werden.<br><span class="small muted">${esc(e.message)}</span></div></div>`;
  }
  document.body.classList.toggle('formmode', form || welcome);
  app.innerHTML = html;
  setTabs(tab);
  if (form) window.scrollTo(0, 0); else if (p0 !== 'search') window.scrollTo(0, scrollMemory.get(location.hash) || 0);
  hydrateThumbs(app);
  if (after) after();
}
const scrollMemory = new Map();
window.addEventListener('scroll', () => { scrollMemory.set(location.hash, window.scrollY); }, { passive: true });

/* =========================================================================
   Bausteine
   ========================================================================= */
function statusPill(d) {
  if (d.mode && d.mode !== 'none' && d.status) return `<span class="pill ${STATUS_CLS[d.status] || 'grey'}">${esc(statusLabel(d))}</span>`;
  const io = instOpen(d).length; if (io) return `<span class="pill warn">${io} Rate${io === 1 ? '' : 'n'} offen</span>`;
  if (d.apptDate && d.apptDate >= today()) return `<span class="pill info">Termin ${fmtDate(d.apptDate).slice(0, 6)}</span>`;
  if (d.due && !d.dueDone && d.due >= addDays(today(), -30)) return `<span class="pill ${daysUntil(d.due) <= 7 ? 'warn' : 'grey'}">Frist ${fmtDate(d.due).slice(0, 6)}</span>`;
  return '';
}
function docRow(d, o = {}) {
  const ar = areaById(d.areaId);
  const meta = [d.date ? fmtDate(d.date) : '', o.showArea && ar ? ar.area.name : '', d.sender || ''].filter(Boolean).join(' · ');
  const th = d.files && d.files[0];
  return `<a class="doc" href="#/d/${d.id}"><div class="thumb">${th ? `<img data-thumb="${th}" alt="">` : icon(KIND_ICON[d.kind] || 'file')}</div>
    <div class="dmain"><div class="dtitle">${esc(d.title || 'Ohne Titel')}</div><div class="dmeta">${esc(meta || KIND[d.kind] || '')}</div>${o.snippet ? `<div class="snip">${o.snippet}</div>` : ''}</div>
    <div class="dright">${d.amount != null ? `<div class="amt ${d.mode === 'credit' ? 'pos' : ''}">${d.mode === 'credit' ? '+' : ''}${eur(d.amount)}</div>` : ''}${statusPill(d)}</div></a>`;
}
const docList = (docs, o) => (docs.length ? `<div class="card">${docs.map((d) => docRow(d, o)).join('')}</div>` : `<div class="card"><div class="empty">${icon('folder')}Noch keine Dokumente</div></div>`);
function sumBy(docs, fn) { return docs.reduce((s, d) => s + (fn(d) || 0), 0); }
function moneyStats(docs) {
  const pay = docs.filter((d) => d.mode === 'pay'), ref = docs.filter((d) => d.mode === 'refund'), cr = docs.filter((d) => d.mode === 'credit');
  const inst = docs.flatMap((d) => d.installments || []);
  return {
    instTotal: sumBy(inst, (i) => i.amount), instOpen: sumBy(inst.filter((i) => !i.paid), (i) => i.amount),
    payTotal: sumBy(pay, (d) => d.amount) + sumBy(inst, (i) => i.amount), payOpen: sumBy(pay.filter(mainOpen), (d) => d.amount) + sumBy(inst.filter((i) => !i.paid), (i) => i.amount),
    refTotal: sumBy(ref, (d) => d.amount), refGot: sumBy(ref, (d) => (d.status === 'erstattet' ? (d.refunded ?? d.amount) : d.status === 'teilweise' ? d.refunded : 0)),
    refOpen: sumBy(ref.filter(mainOpen), (d) => d.amount),
    crTotal: sumBy(cr, (d) => d.amount), crGot: sumBy(cr.filter((d) => d.status === 'erhalten'), (d) => d.amount), crOpen: sumBy(cr.filter(mainOpen), (d) => d.amount),
    open: docs.filter(isOpen).length,
  };
}

/* =========================================================================
   Ansicht: Start
   ========================================================================= */
function viewHome() {
  const openN = S.docs.filter(isOpen).length;
  const dl = deadlines(); const dlSoon = dl.filter((x) => x.days <= 30).length;
  const contracts = S.docs.filter((d) => d.kind === 'vertrag' && d.cActive !== false).length;
  const unsorted = S.docs.filter((d) => !areaById(d.areaId)).length;
  const lastYear = new Date().getFullYear() - 1;
  let banners = '';
  if (F && (F.pages.length || F.f.title) && !F.id) banners += `<a class="banner info" href="#/new">${'<div class="bi">' + icon('edit') + '</div>'}<div class="bt"><b>Unfertiger Eintrag</b>Tippen, um weiterzumachen</div>${icon('chevR')}</a>`;
  if (needsBackup()) banners += `<a class="banner" href="#/settings">${'<div class="bi">' + icon('archive') + '</div>'}<div class="bt"><b>Backup empfohlen</b>${S.settings.lastBackup ? 'Letztes Backup: ' + fmtDate(S.settings.lastBackup) : 'Es wurde noch kein Backup erstellt'}</div>${icon('chevR')}</a>`;
  const standalone = matchMedia('(display-mode: standalone)').matches;
  if (!standalone && !isPreview && !S.settings.hideInstall) banners += `<div class="banner info"><div class="bi">${icon('download')}</div><div class="bt"><b>Als App installieren</b>Chrome-Menü ⋮ → „App installieren“. Dann startet sie wie eine normale App und die Daten sind dauerhaft geschützt.</div><button class="iconbtn ghost" data-act="hideInstall" aria-label="Ausblenden">${icon('x')}</button></div>`;
  else if (standalone && navigator.storage && S.settings.persisted === false && S.docs.length) banners += `<div class="banner"><div class="bi">${icon('alert')}</div><div class="bt"><b>Speicher nicht dauerhaft geschützt</b>Unter „Mehr“ → Speicher prüfen und regelmäßig ein Backup erstellen.</div></div>`;
  const recent = [...S.docs].sort((a, b) => (b.created || 0) - (a.created || 0)).slice(0, 5);
  return `<section class="hero">
    <div class="hero-top"><div class="logo">${icon('folderFill')}</div><div><h1>Sammelmappe</h1><p>${S.docs.length ? `${S.docs.length} Dokument${S.docs.length === 1 ? '' : 'e'} sicher auf diesem Handy` : 'Alles Wichtige an einem Ort'}</p></div></div>
    <a class="searchbar" href="#/search">${icon('search')}<span>Dokumente durchsuchen …</span></a>
    ${banners}
  </section>
  <div class="chips">
    <a class="chip ${openN ? 'hot' : ''}" href="#/open">${icon('euro')}Offen<span class="n">${openN}</span></a>
    <a class="chip ${dlSoon ? 'hot' : ''}" href="#/fristen">${icon('clock')}Fristen<span class="n">${dlSoon}</span></a>
    <a class="chip" href="#/vertraege">${icon('contract')}Verträge<span class="n">${contracts}</span></a>
    <a class="chip" href="#/report/${lastYear}">${icon('chart')}Übersicht ${lastYear}</a>
    <a class="chip" href="#/reports">${icon('list')}Alle Übersichten</a>
    ${unsorted ? `<a class="chip hot" href="#/unsorted">${icon('box')}Unsortiert<span class="n">${unsorted}</span></a>` : ''}
  </div>
  <div class="section">
    <div class="sec-h"><span>Bereiche</span><a href="#/structure">Anpassen</a></div>
    ${groups().map((g) => {
      const docs = S.docs.filter((d) => g.areas.some((a) => a.id === d.areaId)); const op = docs.filter(isOpen).length;
      return `<a class="gcard" href="#/g/${g.id}" style="${cvars(g.color)}"><div class="gi">${icon(g.icon)}</div>
        <div class="gt"><div class="gn">${esc(g.name)}</div><div class="gs">${esc(g.areas.filter((a) => !a.archived).map((a) => a.name).join(' · ') || 'Noch keine Bereiche')}</div></div>
        ${op ? `<span class="cnt warn">${op} offen</span>` : docs.length ? `<span class="cnt">${docs.length}</span>` : ''}<div class="gside">${icon('chevR')}</div></a>`;
    }).join('')}
    <button class="addcard" data-act="addGroup">${icon('plus')}Hauptbereich hinzufügen</button>
    ${recent.length ? `<div class="sec-h"><span>Zuletzt hinzugefügt</span><a href="#/search">Alle</a></div>${docList(recent, { showArea: true })}` : ''}
  </div>`;
}
let profSel = null;
function profileCards(sel) {
  return Object.entries(PROFILES).map(([k, p]) => `<button class="opt prof ${sel.has(k) ? 'on' : ''}" data-act="toggleProf" data-p="${k}"><div class="ics">${icon(p.icon)}</div><div style="flex:1"><b>${esc(p.label)}</b><small>${esc(p.desc)}</small></div><span class="ck">${icon('check')}</span></button>`).join('');
}
function viewWelcome() {
  if (!profSel) profSel = new Set(S.docs.length && areaByKey('income-beamter') ? ['beamter'] : []);
  return `<section class="hero"><div class="hero-top"><div class="logo">${icon('folderFill')}</div><div><h1>Willkommen</h1><p>Sammelmappe einrichten</p></div></div></section>
  <div class="section"><div class="sec-h"><span>Was trifft auf dich zu?</span></div>
    <p class="small muted" style="margin:-4px 2px 12px">Mehrfachauswahl möglich, z. B. angestellt und nebenbei selbstständig. Die App richtet passende Bereiche ein (z. B. Gehalt, Besoldung oder Rente). Änderbar jederzeit unter Mehr → Lebenssituation.</p>
    <div id="profcards">${profileCards(profSel)}</div>
    <button class="btn primary block" data-act="welcomeDone" ${profSel.size ? '' : 'disabled'} style="margin-top:6px">${icon('check')}Weiter</button>
    <button class="btn block" data-act="restore" style="margin-top:10px">${icon('upload')}Stattdessen Backup wiederherstellen</button></div>`;
}
function openProfileSheet() {
  const cur = new Set(S.structure.profiles || []); const sel = new Set(cur);
  const sh = openSheet(`<h2>Lebenssituation</h2><p>Mehrfachauswahl möglich. Bereiche der bisherigen Situation, in denen schon Dokumente liegen, bleiben als <b>Archiv</b> mit allen Dokumenten erhalten.</p>
    <div id="profcards">${profileCards(sel)}</div><div id="profplan" class="small muted" style="margin:6px 2px 0"></div>
    <div class="sheet-actions"><button class="btn" data-x="cancel">Abbrechen</button><button class="btn primary" data-x="ok">Übernehmen</button></div>`);
  const upd = () => {
    $('#profcards', sh).innerHTML = profileCards(sel);
    const pl = profilePlan([...sel]); const parts = [];
    if (pl.add.length) parts.push(`<b>Neu:</b> ${esc(pl.add.join(', '))}`);
    if (pl.reactivate.length) parts.push(`<b>Wieder aktiv:</b> ${esc(pl.reactivate.join(', '))}`);
    if (pl.archive.length) parts.push(`<b>Ins Archiv (bleibt erhalten):</b> ${esc(pl.archive.join(', '))}`);
    if (pl.remove.length) parts.push(`<b>Entfällt (leer):</b> ${esc(pl.remove.join(', '))}`);
    $('#profplan', sh).innerHTML = parts.join('<br>'); $('[data-x="ok"]', sh).disabled = !sel.size;
  };
  sh.addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (!b) return; e.stopPropagation(); e.preventDefault(); const k = b.dataset.p; if (sel.has(k)) sel.delete(k); else sel.add(k); upd(); }, true);
  $('[data-x="cancel"]', sh).onclick = () => closeSheet(true);
  $('[data-x="ok"]', sh).onclick = async () => { closeSheet(true); await applyProfiles([...sel]); toast('Lebenssituation: ' + profileLabel([...sel])); render(); };
  upd();
}
function needsBackup() {
  const ch = S.settings.changes || 0; const iv = S.settings.backupDays ?? 14;
  if (!iv || !ch || !S.docs.length) return false;
  if (!S.settings.lastBackup) return S.docs.length >= 3;
  return daysUntil(S.settings.lastBackup) <= -iv;
}

/* ---------- Hauptbereich ---------- */
function areaCard(a) {
  const docs = docsOfArea(a.id); const op = docs.filter(isOpen).length;
  const yrs = [...new Set(docs.map(docYear).filter(Boolean))].sort((x, y) => y - x);
  return `<a class="acard ${a.archived ? 'arch' : ''}" href="#/a/${a.id}"><div class="ics">${icon(a.archived ? 'archive' : a.icon)}</div><div class="at"><div class="an">${esc(a.name)}</div>
    <div class="as">${a.archived ? esc('Archiv: ' + (a.archivedInfo || 'frühere Lebenssituation')) + ' · ' : ''}${nDok(docs.length)}${!a.archived && a.useYears && yrs.length ? ' · ' + yrs.slice(0, 3).join(', ') + (yrs.length > 3 ? ' …' : '') : ''}${!a.useYears ? ' · ohne Jahresordner' : ''}</div></div>
    ${op ? `<span class="pill warn">${op} offen</span>` : ''}${icon('chevR', 'chev')}</a>`;
}
function viewGroup(gid) {
  const g = groupById(gid); if (!g) return notFound();
  const all = S.docs.filter((d) => g.areas.some((a) => a.id === d.areaId));
  return topbar(g.name, { ic: g.icon, col: g.color, sub: `${g.areas.length} Bereich${g.areas.length === 1 ? '' : 'e'} · ${nDok(all.length)}${all.filter(isOpen).length ? ' · ' + all.filter(isOpen).length + ' offen' : ''}`, actions: `<button class="iconbtn" data-act="editGroup" data-g="${g.id}" aria-label="Bearbeiten">${icon('edit')}</button>` }) +
  `<div class="section" style="${cvars(g.color)}">
    <div class="sec-h"><span>Bereiche</span></div>
    ${g.areas.filter((a) => !a.archived).map(areaCard).join('')}
    <button class="addcard" data-act="addArea" data-g="${g.id}">${icon('plus')}Bereich hinzufügen</button>
    ${g.areas.some((a) => a.archived) ? `<div class="sec-h"><span>Archiv · frühere Lebenssituation</span></div>${g.areas.filter((a) => a.archived).map(areaCard).join('')}` : ''}
    ${all.length ? `<div class="sec-h"><span>Jahresübersichten</span></div><div class="hscroll">${[...new Set(all.map(docYear).filter(Boolean))].sort((a, b) => b - a).map((y) => `<a class="chip" href="#/report/${y}/g:${g.id}">${icon('chart')}${y}</a>`).join('') || '<span class="small muted">Keine Jahresdaten</span>'}</div>` : ''}
  </div>`;
}

/* ---------- Bereich ---------- */
function areaYears(a) {
  const docs = docsOfArea(a.id); const set = new Set(docs.map(docYear).filter(Boolean)); set.add(new Date().getFullYear());
  return [...set].sort((x, y) => y - x).map((y) => ({ y, n: docs.filter((d) => docYear(d) === y).length, open: docs.filter((d) => docYear(d) === y && isOpen(d)).length }));
}
function viewArea(aid) {
  const ar = areaById(aid); if (!ar) return notFound();
  const { area: a, group: g } = ar; const docs = docsOfArea(a.id);
  const head = topbar(a.name, { ic: a.icon, col: g.color, sub: `${g.name} · ${nDok(docs.length)}${docs.filter(isOpen).length ? ' · ' + docs.filter(isOpen).length + ' offen' : ''}`, fallback: '#/g/' + g.id, actions: `<button class="iconbtn" data-act="go" data-h="#/structure/a/${a.id}" aria-label="Bearbeiten">${icon('edit')}</button>` });
  const ph = '';
  const archNote = a.archived ? `<div class="banner" style="margin:4px 0 12px"><div class="bi">${icon('archive')}</div><div class="bt"><b>Archiv: ${esc(a.archivedInfo || 'frühere Lebenssituation')}</b>Alle Dokumente bleiben hier erhalten. Neue Dokumente kannst du weiterhin ablegen.</div></div>` : '';
  const addBtn = archNote + `<button class="btn soft block" data-act="capture" data-area="${a.id}" style="margin-top:4px">${icon('plus')}Dokument in „${esc(a.name)}“ ablegen</button>${a.retainMonths ? `<p class="small muted" style="margin:10px 2px 0">${icon('clock', 'tiny')} Wird ${a.retainMonths} Monate nach Termin bzw. Datum automatisch aussortiert (Papierkorb). Einzelne Dokumente kannst du dauerhaft behalten.</p>` : ''}`;
  if (!a.useYears) {
    return head + ph + `<div class="section" style="${cvars(g.color)}">${addBtn}<div class="sec-h"><span>Unterpunkte</span><button data-act="addSub" data-a="${a.id}">+ Neu</button></div>${subSections(a, docs, true)}</div>`;
  }
  const yrs = areaYears(a); const cy = new Date().getFullYear();
  return head + ph + `<div class="section" style="${cvars(g.color)}">${addBtn}
    <div class="sec-h"><span>Jahre</span><a href="#/a/${a.id}/all">Alle anzeigen</a></div>
    <div class="years">${yrs.map((x) => `<a class="ytile ${x.y === cy ? 'cur' : ''}" href="#/a/${a.id}/y/${x.y}">${icon('folderFill', 'fold')}<div class="yn">${x.y}</div><div class="yc">${x.n} Dok.${x.open ? ` · <b style="color:var(--warn)">${x.open} offen</b>` : ''}</div></a>`).join('')}</div>
    <div class="sec-h"><span>Jahresübersichten</span></div>
    <div class="hscroll">${yrs.filter((x) => x.n).map((x) => `<a class="chip" href="#/report/${x.y}/${a.id}">${icon('chart')}Übersicht ${x.y}</a>`).join('') || '<span class="small muted">Erscheint, sobald Dokumente abgelegt sind.</span>'}</div>
    <div class="sec-h"><span>Unterpunkte</span><button data-act="addSub" data-a="${a.id}">+ Neu</button></div>
    <div class="card">${a.subs.map((s) => { const n = docs.filter((d) => d.subId === s.id).length; return `<a class="row tap" href="#/a/${a.id}/s/${s.id}"><div class="ics">${icon('folder')}</div><div class="rt"><div class="rn">${esc(s.name)}</div><div class="rs">${n} Dokument${n === 1 ? '' : 'e'} · alle Jahre</div></div>${icon('chevR', 'chev')}</a>`; }).join('') || '<div class="empty">Keine Unterpunkte</div>'}</div>
  </div>`;
}
function subSections(a, docs, withEmpty) {
  const parts = [];
  for (const s of a.subs) {
    const list = docs.filter((d) => d.subId === s.id).sort(byDateDesc);
    if (!list.length && !withEmpty) continue;
    parts.push(`<div class="card"><div class="subh"><span>${esc(s.name)}</span><span class="c">${list.length}</span></div>${list.length ? list.map((d) => docRow(d)).join('') : '<div class="empty" style="padding:12px">Leer</div>'}</div>`);
  }
  const rest = docs.filter((d) => !subOf(a, d.subId)).sort(byDateDesc);
  if (rest.length) parts.push(`<div class="card"><div class="subh"><span>Ohne Unterpunkt</span><span class="c">${rest.length}</span></div>${rest.map((d) => docRow(d)).join('')}</div>`);
  return parts.join('') || `<div class="card"><div class="empty">${icon('folder')}Noch keine Dokumente</div></div>`;
}
function fuelStats(docs) {
  const num = (v) => parseAmount(v);
  const f = docs.filter((d) => d.custom && num(d.custom.Liter));
  if (!f.length) return null;
  const liters = sumBy(f, (d) => num(d.custom.Liter)); const cost = sumBy(f, (d) => d.amount);
  const withKm = f.filter((d) => num(d.custom.Kilometerstand)).sort((a, b) => num(a.custom.Kilometerstand) - num(b.custom.Kilometerstand));
  let dist = null, cons = null;
  if (withKm.length >= 2) {
    dist = num(withKm[withKm.length - 1].custom.Kilometerstand) - num(withKm[0].custom.Kilometerstand);
    if (dist > 0) cons = sumBy(withKm.slice(1), (d) => num(d.custom.Liter)) / dist * 100; // Vollbetankung vorausgesetzt
  }
  return { n: f.length, liters, cost, ppl: liters && cost ? cost / liters : null, dist, cons };
}
const num1 = (n, d = 1) => (n == null || isNaN(n) ? '–' : n.toFixed(d).replace('.', ','));
function statsCard(docs) {
  const m = moneyStats(docs);
  const cells = [[docs.length, 'Dokumente']];
  const fs = fuelStats(docs);
  if (fs) { cells.push([num1(fs.liters, 1) + ' l', `getankt (${fs.n}×)`], [fs.ppl ? num1(fs.ppl, 3) + ' €' : '–', 'Ø pro Liter']); if (fs.cons) cells.push([num1(fs.cons, 1) + ' l', 'Ø pro 100 km']); }
  if (m.payTotal) cells.push([eur(m.payTotal), 'Zahlungen'], [eur(m.payOpen), 'davon offen']);
  if (m.refTotal) cells.push([eur(m.refTotal), 'Erstattung beantragt'], [eur(m.refGot), 'erstattet'], [eur(m.refOpen), 'ausstehend']);
  if (m.crTotal) cells.push([eur(m.crTotal), 'Gutschriften'], [eur(m.crGot), 'erhalten']);
  return `<div class="card pad"><div class="stats">${cells.map(([b, s]) => `<div class="stat"><b>${b}</b><span>${s}</span></div>`).join('')}</div></div>`;
}
function viewYear(aid, y) {
  const ar = areaById(aid); if (!ar) return notFound();
  const { area: a, group: g } = ar; const docs = docsOfArea(a.id).filter((d) => docYear(d) === y);
  return topbar(`${a.name} · ${y}`, { sub: g.name, ic: 'folderFill', col: g.color, fallback: '#/a/' + a.id }) +
    `<div class="section" style="${cvars(g.color)}">${statsCard(docs)}
    <div class="actions" style="margin:0 0 6px"><a class="btn sm soft" href="#/report/${y}/${a.id}">${icon('chart')}Jahresübersicht ${y}</a><button class="btn sm" data-act="capture" data-area="${a.id}" data-year="${y}">${icon('plus')}Dokument</button></div>
    <div class="sec-h"><span>Unterpunkte</span></div>${subSections(a, docs, true)}</div>`;
}
function viewSub(aid, sId) {
  const ar = areaById(aid); if (!ar) return notFound();
  const { area: a, group: g } = ar; const s = subOf(a, sId); if (!s) return notFound();
  const docs = docsOfArea(a.id).filter((d) => d.subId === s.id).sort(byDateDesc);
  const byY = new Map(); for (const d of docs) { const y = docYear(d) || 'Ohne Jahr'; if (!byY.has(y)) byY.set(y, []); byY.get(y).push(d); }
  return topbar(s.name, { sub: a.name, ic: 'folder', col: g.color, fallback: '#/a/' + a.id, actions: `<button class="iconbtn" data-act="editSub" data-a="${a.id}" data-s="${s.id}" aria-label="Bearbeiten">${icon('edit')}</button>` }) +
    `<div class="section" style="${cvars(g.color)}"><button class="btn soft block" data-act="capture" data-area="${a.id}" data-sub="${s.id}">${icon('plus')}Dokument hinzufügen</button>
    ${docs.length ? [...byY.entries()].map(([y, list]) => `<div class="sec-h"><span>${y}</span><span>${list.length}</span></div>${docList(list)}`).join('') : `<div class="sec-h"></div>${docList([])}`}</div>`;
}
function viewAreaAll(aid) {
  const ar = areaById(aid); if (!ar) return notFound();
  const docs = docsOfArea(aid).sort(byDateDesc);
  return topbar('Alle Dokumente', { sub: ar.area.name, fallback: '#/a/' + aid }) + `<div class="section"><div class="sec-h"><span>${nDok(docs.length)}</span></div>${docList(docs)}</div>`;
}
function viewUnsorted() {
  const docs = S.docs.filter((d) => !areaById(d.areaId)).sort(byDateDesc);
  return topbar('Unsortiert') + `<div class="section"><p class="small muted">Dokumente ohne gültigen Bereich. Öffnen und über „Bearbeiten“ einsortieren.</p>${docList(docs)}</div>`;
}
const notFound = () => topbar('Nicht gefunden') + `<div class="section"><div class="card"><div class="empty">${icon('alert')}Dieser Eintrag existiert nicht mehr.</div></div></div>`;

/* ---------- Dokument ---------- */
async function viewDoc(id) {
  const d = S.docs.find((x) => x.id === id); if (!d) return notFound();
  const ar = areaById(d.areaId); const s = ar ? subOf(ar.area, d.subId) : null; const y = docYear(d);
  const col = ar ? ar.group.color : 'slate';
  const crumbs = ar ? `<div class="crumbs"><a href="#/g/${ar.group.id}">${esc(ar.group.name)}</a><a href="#/a/${ar.area.id}">${esc(ar.area.name)}</a>${y ? `<a href="#/a/${ar.area.id}/y/${y}">${y}</a>` : ''}${s ? `<a href="#/a/${ar.area.id}/s/${s.id}">${esc(s.name)}</a>` : ''}</div>` : `<div class="crumbs"><a href="#/unsorted">Unsortiert</a></div>`;
  const kv = [];
  kv.push(['Art', KIND[d.kind] || 'Dokument']);
  if (d.date) kv.push(['Datum', fmtDate(d.date)]);
  if (d.sender) kv.push(['Absender', esc(d.sender)]);
  if (d.ref) kv.push(['Aktenzeichen / Nr.', esc(d.ref)]);
  for (const [k, v] of Object.entries(d.custom || {})) if (v) kv.push([esc(k), /^\d{4}-\d\d-\d\d$/.test(v) ? fmtDate(v) : esc(v)]);
  if (d.tax) kv.push(['Steuererklärung', 'relevant']);
  let money = '';
  if (d.mode && d.mode !== 'none') {
    const qa = [];
    if (d.mode === 'pay' && d.status === 'offen') qa.push(['bezahlt', 'Als bezahlt markieren', 'check']);
    if (d.mode === 'refund' && d.status === 'offen') qa.push(['eingereicht', 'Als eingereicht markieren', 'upload']);
    if (d.mode === 'refund' && d.status === 'eingereicht') qa.push(['erstattet', 'Erstattet', 'check'], ['teilweise', 'Teilweise', 'euro'], ['abgelehnt', 'Abgelehnt', 'x']);
    if (d.mode === 'credit' && d.status === 'erwartet') qa.push(['erhalten', 'Geld erhalten', 'check']);
    const rows = [];
    if (d.due) rows.push([d.mode === 'refund' ? 'Einreichen bis' : 'Fällig', fmtDate(d.due) + dueHint(d.due, isOpen(d))]);
    if (d.submitted) rows.push(['Eingereicht am', fmtDate(d.submitted)]);
    if (d.mode === 'refund' && d.refunded != null) rows.push(['Erstattet', eur(d.refunded)]);
    if (d.doneDate) rows.push(['Erledigt am', fmtDate(d.doneDate)]);
    money = `<div class="card pad"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div><div class="small muted">${esc(MODE[d.mode])}</div><div class="bigamt ${d.mode === 'credit' ? 'pos' : ''}">${d.amount != null ? (d.mode === 'credit' ? '+' : '') + eur(d.amount) : '–'}</div></div>${statusPill(d)}</div>
      ${rows.length ? `<dl class="kv" style="margin-top:12px">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>` : ''}
      ${qa.length ? `<div class="actions">${qa.map(([v, l, ic]) => `<button class="btn sm ${v === 'abgelehnt' ? 'danger' : 'soft'}" data-act="quick" data-id="${d.id}" data-v="${v}">${icon(ic)}${l}</button>`).join('')}</div>` : ''}
      ${d.due && mainOpen(d) ? `<div class="actions">${calBtn(d, calType(d), d.due)}</div>` : ''}</div>`;
  }
  let appeal = '';
  const ap = appealOf(d);
  if (ap) {
    const dd = daysUntil(ap);
    appeal = `<div class="card pad"><div class="small muted">Einspruchs-/Widerspruchsfrist${d.appealDue ? '' : ' (berechnet)'}</div><div style="font-weight:800;font-size:19px;margin-top:2px">${fmtDate(ap)}${dd >= 0 ? ` <span class="pill ${dd <= 7 ? 'warn' : 'grey'}">${dd === 0 ? 'heute' : 'noch ' + dd + ' Tage'}</span>` : ' <span class="pill grey">abgelaufen</span>'}</div>
    ${d.appealDue ? '' : `<div class="rnote">Bescheiddatum + 4 Tage (Bekanntgabe, § 122 Abs. 2 Nr. 1 AO / § 41 Abs. 2 VwVfG) + 1 Monat; Wochenende und bundesweite Feiertage berücksichtigt. Maßgeblich ist die Rechtsbehelfsbelehrung im Bescheid.</div>`}
    ${dd >= 0 ? `<div class="actions">${calBtn(d, 'Einspruch/Widerspruch bis', ap)}</div>` : ''}</div>`;
  }
  let extra = '';
  if (d.apptDate) {
    const n = daysUntil(d.apptDate);
    extra += `<div class="card pad"><div class="cardh">${icon('calendar')}Termin</div><div class="big2">${weekday(d.apptDate)}, ${fmtDate(d.apptDate)}${d.apptTime ? ' · ' + d.apptTime + ' Uhr' : ''}</div>
      <div style="margin-top:6px">${n >= 0 ? `<span class="pill ${n <= 3 ? 'warn' : 'info'}">${n === 0 ? 'heute' : n === 1 ? 'morgen' : 'in ' + n + ' Tagen'}</span>` : '<span class="pill grey">vorbei</span>'}</div>
      ${n >= 0 ? `<div class="actions">${calBtn(d, 'Termin', d.apptDate, d.apptTime)}</div>` : ''}</div>`;
  }
  if ((!d.mode || d.mode === 'none') && d.due) {
    extra += `<div class="card pad"><div class="cardh">${icon('clock')}Frist</div><div class="big2">${fmtDate(d.due)} ${d.dueDone ? '<span class="pill ok">erledigt</span>' : dueHint(d.due, true)}</div>${d.dueNote ? `<div class="rnote">berechnet: ${esc(d.dueNote)}</div>` : ''}
      <div class="actions"><button class="btn sm ${d.dueDone ? '' : 'soft'}" data-act="dueDone" data-id="${d.id}">${icon(d.dueDone ? 'rotate' : 'check')}${d.dueDone ? 'Wieder öffnen' : 'Erledigt'}</button>${!d.dueDone && d.due >= today() ? calBtn(d, 'Frist', d.due) : ''}</div></div>`;
  }
  if ((d.installments || []).length) {
    const open = instOpen(d);
    extra += `<div class="card pad"><div class="cardh">${icon('euro')}Zahltermine · ${open.length ? `noch ${eur(sumBy(open, (i) => i.amount))} offen` : 'alle bezahlt'}</div><div class="instl">${d.installments.map((it, i) => `<div class="instr"><div class="d">${fmtDate(it.date) || '–'}${!it.paid ? dueHint(it.date, true) : ''}</div><div class="a">${eur(it.amount)}</div>
      <button class="btn sm ${it.paid ? '' : 'soft'}" data-act="instToggle" data-id="${d.id}" data-i="${i}">${it.paid ? icon('check') + 'bezahlt' : 'Bezahlt?'}</button></div>`).join('')}</div>
      ${open.filter((it) => it.date >= today()).length ? `<div class="actions">${calBtn(d, 'Rate fällig', open.find((it) => it.date >= today()).date, '', d.installments.indexOf(open.find((it) => it.date >= today())))}<span class="small muted" style="align-self:center">nächster Termin · alle über „Fristen“</span></div>` : ''}</div>`;
  }
  let contract = '';
  if (d.kind === 'vertrag') {
    const cb = cancelBy(d); const mc = monthlyCost(d);
    const rows = [];
    rows.push(['Status', d.cActive === false ? 'beendet' : 'läuft']);
    if (d.cStart) rows.push(['Beginn', fmtDate(d.cStart)]);
    if (d.cEnd) rows.push(['Laufzeit bis / Verlängerung', fmtDate(d.cEnd)]);
    if (d.cNotice) rows.push(['Kündigungsfrist', NOTICE[d.cNotice] || d.cNotice]);
    if (cb) rows.push(['Kündigen bis', `<b>${fmtDate(cb)}</b>${dueHint(cb, true)}`]);
    if (d.cCost != null) rows.push(['Kosten', `${eur(d.cCost)} ${INTERVAL[d.cInterval || 'm'][0]}${mc != null && d.cInterval && d.cInterval !== 'm' ? ` (≈ ${eur(mc)}/Monat)` : ''}`]);
    contract = `<div class="card pad"><div class="small muted" style="margin-bottom:8px">Vertrag</div><dl class="kv">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
    ${cb && cb >= today() && d.cActive !== false ? `<div class="actions">${calBtn(d, 'Kündigen bis', cb)}</div>` : ''}</div>`;
  }
  const pages = (d.files || []).map((fid, i) => `<div class="pg" data-file="${fid}" data-i="${i}"><span class="spin"></span></div>`).join('');
  return topbar(d.title || 'Dokument', { sub: KIND[d.kind] || '', fallback: ar ? '#/a/' + ar.area.id : '#/',
    actions: `<button class="iconbtn" data-act="go" data-h="#/edit/${d.id}" aria-label="Bearbeiten">${icon('edit')}</button><button class="iconbtn" data-act="docMenu" data-id="${d.id}" aria-label="Mehr">${icon('more')}</button>` }) +
    (pages ? `<div class="pager" id="pager">${pages}</div>` : '') +
    `<div class="section">
      <div class="card pad">${crumbs}<div style="font-weight:800;font-size:20px;margin:12px 0 10px;letter-spacing:-.01em">${esc(d.title || 'Ohne Titel')}</div><dl class="kv">${kv.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
      ${(d.tags || []).length ? `<div class="tags" style="margin:12px 0 0">${d.tags.map((t) => `<span class="tg plain">${esc(t)}</span>`).join('')}</div>` : ''}</div>
      ${money}${extra}${appeal}${contract}
      ${d.note ? `<div class="card pad"><div class="small muted" style="margin-bottom:6px">Notiz</div><div style="white-space:pre-wrap">${esc(d.note)}</div></div>` : ''}
      ${(d.files || []).length ? `<div class="card pad"><details class="ocr"><summary>${icon('text')}Erkannter Text <span class="small muted">${d.ocrState === 'pending' ? '(wird erkannt …)' : d.ocrState === 'off' ? '(Texterkennung aus)' : d.ocr ? '' : '(kein Text)'}</span></summary><pre>${esc(d.ocr || '–')}</pre>
        <div class="actions"><button class="btn sm" data-act="reocr" data-id="${d.id}">${icon('rotate')}Text neu erkennen</button></div></details></div>` : ''}
      ${(() => { const ar2 = areaById(d.areaId); if (!ar2 || !ar2.area.retainMonths) return ''; const r = retentionOf(d);
        return `<div class="card pad"><div class="cardh">${icon('clock')}Aufbewahrung</div><div style="font-weight:650">${r ? `Wird am ${fmtDate(r.until)} automatisch aussortiert` : 'Wird dauerhaft behalten'}</div>${r ? `<div class="rnote">${r.months} Monate nach ${d.apptDate ? 'dem Termin' : 'dem Datum'}; danach noch ${TRASH_DAYS} Tage im Papierkorb wiederherstellbar.</div>` : ''}
        <div class="actions"><button class="btn sm ${r ? 'soft' : ''}" data-act="keepDoc" data-id="${d.id}">${icon(r ? 'star' : 'clock')}${r ? 'Dauerhaft behalten' : 'Automatisch aussortieren'}</button></div></div>`; })()}
      <p class="small muted tc">Erstellt ${new Date(d.created).toLocaleDateString('de-DE')} · geändert ${new Date(d.updated || d.created).toLocaleDateString('de-DE')}</p>
    </div>`;
}
const calType = (d) => (d.mode === 'refund' ? 'Einreichen bis' : d.mode === 'credit' ? 'Gutschrift erwartet' : d.mode === 'pay' ? 'Zahlung fällig' : 'Frist');
function calBtn(d, type, date, time, i) {
  const key = type + '|' + date + (i != null ? '|' + i : ''); const done = d.cal && d.cal[key];
  return `<button class="btn sm ${done ? '' : ''}" data-act="cal" data-id="${d.id}" data-type="${esc(type)}" data-date="${date}" data-time="${time || ''}" data-key="${esc(key)}">${icon(done ? 'check' : 'calendar')}${done ? 'Im Kalender' : 'In Kalender eintragen'}</button>`;
}
const weekday = (s) => new Intl.DateTimeFormat('de-DE', { weekday: 'long' }).format(fromIso(s));
function dueHint(s, open) {
  if (!open) return '';
  const n = daysUntil(s);
  if (n < 0) return ` <span class="pill bad">${-n} Tage überfällig</span>`;
  if (n <= 14) return ` <span class="pill warn">${n === 0 ? 'heute' : 'in ' + n + ' Tagen'}</span>`;
  return '';
}
async function mountDoc(id) {
  const d = S.docs.find((x) => x.id === id); if (!d) return;
  const srcs = [];
  for (const el of $$('#pager .pg')) {
    const rec = await DB.get('files', el.dataset.file);
    if (!rec) { el.innerHTML = icon('alert'); continue; }
    if (rec.type === 'application/pdf') {
      try {
        const pdf = await pdfOpen(rec.blob); el.innerHTML = '';
        const n = Math.min(pdf.numPages, 25); let anchor = el;
        for (let i = 1; i <= n; i++) {
          const c = await pdfRenderPage(pdf, i, 1100); const b = await canvasBlob(c, 'image/jpeg', 0.85); const u = URL.createObjectURL(b); viewURLs.push(u);
          let box = el;
          if (i > 1) { box = document.createElement('div'); box.className = 'pg'; anchor.after(box); anchor = box; }
          box.innerHTML = `<img src="${u}" alt=""><span class="pn">PDF ${i}/${pdf.numPages}</span>`; box.dataset.v = srcs.length; srcs.push(u);
        }
        pdf.destroy();
      } catch (e) { el.innerHTML = `<div class="empty">${icon('file')}PDF<br><button class="btn sm" data-act="openfile" data-f="${rec.id}">Öffnen</button></div>`; }
    } else if (isImg(rec.type)) {
      const u = URL.createObjectURL(rec.blob); viewURLs.push(u);
      el.innerHTML = `<img src="${u}" alt=""><span class="pn">${+el.dataset.i + 1}/${d.files.length}</span>`; el.dataset.v = srcs.length; srcs.push(u);
    } else {
      el.innerHTML = `<div class="empty" style="padding:16px">${icon('file')}<b style="word-break:break-all">${esc(rec.name || 'Datei')}</b><br><span class="small">${fileExt(rec).toUpperCase()} · ${(rec.blob.size / 1024).toFixed(0)} KB</span><br><br><button class="btn sm soft" data-act="openfile" data-f="${rec.id}">${icon('ext')}Öffnen</button></div>`;
    }
  }
  const pager = $('#pager');
  if (pager) pager.onclick = (e) => { const pg = e.target.closest('.pg'); if (pg && pg.dataset.v != null) openViewer(srcs, +pg.dataset.v); };
}

/* ---------- Bildbetrachter mit Zoom ---------- */
function openViewer(srcs, start) {
  let i = start; const v = document.createElement('div'); v.className = 'viewer';
  v.innerHTML = `<div class="vbar"><button class="iconbtn" data-v="close">${icon('x')}</button><span id="vcount"></span><span style="width:42px"></span></div><img alt="">`;
  document.body.appendChild(v); const img = $('img', v);
  let sc = 1, tx = 0, ty = 0, base = 1; const pts = new Map(); let pinch = null, pan = null, lastTap = 0, swipeX = null;
  const apply = () => { img.style.transform = `translate(${tx}px,${ty}px) scale(${sc})`; };
  const fit = () => {
    const W = innerWidth, H = innerHeight, w = img.naturalWidth, h = img.naturalHeight; if (!w) return;
    base = Math.min(W / w, H / h); sc = base; tx = (W - w * sc) / 2; ty = (H - h * sc) / 2; apply();
  };
  const load = () => { img.onload = fit; img.src = srcs[i]; $('#vcount', v).textContent = srcs.length > 1 ? `${i + 1} / ${srcs.length}` : ''; };
  load();
  const close = () => { v.remove(); window.removeEventListener('popstate', onPop); };
  const onPop = () => close();
  history.pushState({ viewer: 1 }, ''); window.addEventListener('popstate', onPop);
  $('[data-v="close"]', v).onclick = () => history.back();
  v.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.vbar')) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); v.setPointerCapture(e.pointerId);
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), sc, tx, ty, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; pan = null; }
    else if (pts.size === 1) { pan = { x: e.clientX, y: e.clientY, tx, ty }; swipeX = e.clientX; }
  });
  v.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size === 2) {
      const [a, b] = [...pts.values()]; const nd = Math.hypot(a.x - b.x, a.y - b.y);
      const ns = Math.max(base, Math.min(base * 6, pinch.sc * nd / pinch.d)); const k = ns / pinch.sc;
      sc = ns; tx = pinch.cx - (pinch.cx - pinch.tx) * k; ty = pinch.cy - (pinch.cy - pinch.ty) * k; apply();
    } else if (pan && sc > base * 1.01) { tx = pan.tx + e.clientX - pan.x; ty = pan.ty + e.clientY - pan.y; apply(); }
  });
  const up = (e) => {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (pts.size === 0) {
      const now = Date.now();
      if (swipeX != null && sc <= base * 1.01 && Math.abs(e.clientX - swipeX) > 60 && srcs.length > 1) { i = (i + (e.clientX < swipeX ? 1 : -1) + srcs.length) % srcs.length; load(); }
      else if (now - lastTap < 280) { if (sc > base * 1.05) fit(); else { const k = 2.5; tx = e.clientX - (e.clientX - tx) * k; ty = e.clientY - (e.clientY - ty) * k; sc *= k; apply(); } }
      lastTap = now; pan = null; swipeX = null;
    }
  };
  v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up);
}

/* =========================================================================
   Formular (neu / bearbeiten)
   ========================================================================= */
function emptyFields() {
  return { areaId: '', subId: '', year: '', title: '', sender: '', date: '', ref: '', kind: 'dok', mode: 'none', amount: '', status: '', due: '', submitted: '', refunded: '', doneDate: '',
    appealWatch: true, appealDue: '', cStart: '', cEnd: '', cNotice: '', cCost: '', cInterval: 'm', cActive: true, tax: false, tags: [], note: '', custom: {},
    apptDate: '', apptTime: '', installments: [], dueDone: false, dueNote: '', keep: false };
}
function startDraft(ctx = {}) {
  if (F) for (const p of F.pages) if (p.url) URL.revokeObjectURL(p.url);
  F = { id: null, pages: [], f: emptyFields(), touched: new Set(), auto: new Set(), ctx: true };
  if (ctx.areaId && areaById(ctx.areaId)) { F.f.areaId = ctx.areaId; F.touched.add('areaId'); }
  if (ctx.subId) { F.f.subId = ctx.subId; F.touched.add('subId'); }
  if (ctx.year) { F.f.year = String(ctx.year); F.touched.add('year'); }
  saveDraftSoon();
}
async function ensureDraft(editId, q) {
  if (editId) {
    if (F && F.id === editId) return;
    const d = S.docs.find((x) => x.id === editId); if (!d) throw new Error('Dokument nicht gefunden');
    const f = { ...emptyFields(), ...clone(d) };
    for (const k of ['amount', 'refunded', 'cCost']) f[k] = d[k] != null ? amtStr(d[k]) : '';
    f.year = d.year ? String(d.year) : ''; f.custom = { ...(d.custom || {}) }; f.tags = [...(d.tags || [])];
    f.installments = (d.installments || []).map((i) => ({ date: i.date, amount: amtStr(i.amount), paid: !!i.paid, paidDate: i.paidDate || '' }));
    const pages = [];
    for (const fid of d.files || []) { const r = await DB.get('files', fid); if (r) pages.push({ key: sid(), fileId: r.id, blob: r.blob, src: r.blob, rot: 0, enh: false, type: r.type, name: r.name, thumb: r.thumb, pages: r.pages, ocr: r.ocr ?? undefined, dirty: false, saved: true, docId: d.id }); }
    if (F) for (const p of F.pages) if (p.url) URL.revokeObjectURL(p.url);
    F = { id: d.id, pages, f, touched: new Set(Object.keys(emptyFields())), auto: new Set() };
    return;
  }
  if (F && !F.id) return;
  const dr = await DB.get('kv', 'draft');
  if (dr && !dr.id) {
    F = { id: null, pages: dr.pages.map((p) => ({ ...p, key: p.key || sid() })), f: { ...emptyFields(), ...dr.f }, touched: new Set(dr.touched || []), auto: new Set(dr.auto || []), ocrAuto: !!dr.ocrAuto, cands: dr.cands || [] };
    for (const p of F.pages) if (p.ocr === undefined || p.ocr === null) { p.ocr = undefined; queuePageOcr(p); }
    return;
  }
  startDraft({ areaId: q.get('area'), year: q.get('year'), subId: q.get('sub') });
}
let draftT = null;
function saveDraftSoon() {
  clearTimeout(draftT);
  draftT = setTimeout(() => {
    if (!F || F.id) return;
    DB.put('kv', { id: null, f: F.f, touched: [...F.touched], auto: [...F.auto], ocrAuto: !!F.ocrAuto, cands: F.cands || [], pages: F.pages.map(({ url, ...p }) => p) }, 'draft').catch(console.warn);
  }, 500);
}
async function clearDraft() { clearTimeout(draftT); await DB.del('kv', 'draft'); }

function queuePageOcr(p) {
  if (S.settings.ocr === false) { p.ocr = undefined; return; }
  p.ocr = undefined; p.gen = (p.gen || 0) + 1; const gen = p.gen;
  ocrEnqueue({
    run: () => textFor(p.blob, p.type),
    done: async (t) => {
      if (p.gen !== gen) return;
      p.ocr = t;
      if (p.saved && p.fileId && p.docId && (!F || !F.pages.includes(p) || F.id)) {
        const r = await DB.get('files', p.fileId); if (r) { r.ocr = t; await DB.put('files', r); await refreshDocOcr(p.docId, true); }
      }
      if (F && F.pages.includes(p)) onFormOcr();
    },
    fail: () => { if (p.gen === gen) { p.ocr = ''; if (F && F.pages.includes(p)) onFormOcr(); } },
  });
}
function onFormOcr() {
  const text = F.pages.map((p) => p.ocr || '').join('\n');
  if (!F.id) { const o = analyzeText(text); F.cands = o.candidates; applyAuto(o); }
  saveDraftSoon();
  if (isFormRoute()) rerenderForm();
}
function applyAuto(o) {
  const f = F.f; const can = (k) => !F.touched.has(k) && (!f[k] || F.auto.has(k));
  const set = (k, v) => { if (v == null || v === '') return; if (can(k)) { f[k] = v; F.auto.add(k); F.ocrAuto = true; } };
  if (o.areaId || o.kind || o.date || o.sender) F.ocrAuto = true;
  if (o.areaId && can('areaId')) { f.areaId = o.areaId; F.auto.add('areaId'); if (!F.touched.has('subId')) { f.subId = ''; F.auto.delete('subId'); } }
  if (f.areaId && o.subByArea[f.areaId]) set('subId', o.subByArea[f.areaId]);
  if (o.kind && !F.touched.has('kind') && (f.kind === 'dok' || F.auto.has('kind'))) { f.kind = o.kind; F.auto.add('kind'); }
  set('date', o.date); set('sender', o.sender); set('ref', o.ref);
  const ar = areaById(f.areaId);
  if (ar && ar.area.useYears) set('year', o.year ? String(o.year) : '');
  if (o.amount != null) {
    if (!F.touched.has('mode') && (f.mode === 'none' || F.auto.has('mode')) && o.mode) { f.mode = o.mode; F.auto.add('mode'); if (!f.status || F.auto.has('status')) { f.status = o.paid && o.mode === 'pay' ? 'bezahlt' : STATUS[o.mode][0][0]; F.auto.add('status'); if (o.paid && !f.doneDate) f.doneDate = o.date || today(); } }
    set('amount', amtStr(o.amount));
  }
  if (o.due && can('due')) { f.due = o.due; F.auto.add('due'); f.dueNote = o.dueNote || ''; F.ocrAuto = true; }
  set('apptDate', o.apptDate); set('apptTime', o.apptTime);
  if (o.installments && !F.touched.has('installments') && (!f.installments.length || F.auto.has('installments'))) {
    f.installments = o.installments.map((i) => ({ date: i.date, amount: amtStr(i.amount), paid: false })); F.auto.add('installments'); F.ocrAuto = true;
  }
  if (o.fuel) {
    const ar2 = areaById(f.areaId);
    if (ar2 && (ar2.area.fields || []).some((x) => x.name === 'Liter') && o.fuel.liters != null && !F.touched.has('cf:Liter') && !f.custom.Liter) { f.custom.Liter = amtStr(o.fuel.liters); F.auto.add('cf:Liter'); }
    if (o.fuel.type && !f.note && !F.touched.has('note')) f.note = [o.fuel.type, o.fuel.liters != null ? amtStr(o.fuel.liters) + ' l' : '', o.fuel.ppl ? o.fuel.ppl.toFixed(3).replace('.', ',') + ' €/l' : ''].filter(Boolean).join(' · ');
  }
  if (can('title')) {
    let t = suggestTitle(f);
    if (o.fuel) t = `Tanken ${o.date ? fmtDate(o.date).slice(0, 6) : ''}${f.sender ? ' – ' + f.sender : ''}`.replace('  ', ' ');
    if (o.apptDate && (!o.kind || o.kind === 'dok')) t = `Termin ${fmtDate(o.apptDate).slice(0, 6)}${f.sender ? ' – ' + f.sender : ''}`;
    if (t) { f.title = t; F.auto.add('title'); }
  }
}
const isFormRoute = () => /^#\/(new|edit)/.test(location.hash);

function sel(name, options, value, extra = '') {
  return `<select class="inp ${F.auto.has(name) ? 'auto' : ''}" data-f="${name}" ${extra}>${options.map(([k, l]) => `<option value="${esc(k)}" ${String(k) === String(value) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
}
function inp(name, value, attrs = '') { return `<input class="inp ${F.auto.has(name) ? 'auto' : ''}" data-f="${name}" value="${esc(value ?? '')}" autocomplete="off" ${attrs}>`; }
function seg(name, opts, value) { return `<div class="seg">${opts.map(([k, l]) => `<button type="button" class="${k === value ? 'on' : ''}" data-act="seg" data-f="${name}" data-v="${k}">${esc(l)}</button>`).join('')}</div>`; }
function dl(id, list) { return `<datalist id="${id}">${list.map((v) => `<option value="${esc(v)}"></option>`).join('')}</datalist>`; }
function fld(label, html, hint = '') { return `<label class="fld"><span>${label}${hint ? `<em>${hint}</em>` : ''}</span>${html}</label>`; }
function ocrStateHtml() {
  if (!F || !F.pages.length) return '';
  if (S.settings.ocr === false) return `${icon('info')}Texterkennung ist ausgeschaltet`;
  const pend = F.pages.filter((p) => p.ocr === undefined).length;
  if (pend) return `<span class="spin"></span>Text wird erkannt${OCRQ.progress ? ' ' + Math.round(OCRQ.progress * 100) + ' %' : ' …'} – du kannst schon weiter ausfüllen oder speichern`;
  const len = F.pages.reduce((s, p) => s + (p.ocr || '').length, 0);
  return len ? `${icon('check')}Text erkannt – durchsuchbar` : `${icon('info')}Kein Text erkannt`;
}
function viewForm() {
  return topbar(F.id ? 'Bearbeiten' : 'Neues Dokument', { fallback: F.id ? '#/d/' + F.id : '#/', actions: F.id ? '' : `<button class="iconbtn" data-act="discard" aria-label="Verwerfen">${icon('trash')}</button>` }) +
    `<div class="section" id="form">${formInner()}</div>
    <div class="savebar"><div class="savebar-in"><button class="btn" data-act="cancelForm">Abbrechen</button><button class="btn primary" data-act="saveForm">${icon('check')}Speichern</button></div></div>`;
}
function formInner() {
  const f = F.f; const ar = areaById(f.areaId); const a = ar ? ar.area : null;
  let areaSel = `<select class="inp ${F.auto.has('areaId') ? 'auto' : ''}" data-f="areaId"><option value="">– Bereich wählen –</option>${groups().map((g) => `<optgroup label="${esc(g.name)}">${g.areas.filter((x) => !x.archived).map((x) => `<option value="${x.id}" ${x.id === f.areaId ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}${allAreas().some((x) => x.area.archived) ? `<optgroup label="Archiv (frühere Lebenssituation)">${allAreas().filter((x) => x.area.archived).map(({ area: x }) => `<option value="${x.id}" ${x.id === f.areaId ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>` : ''}<option value="__new">+ Neuer Bereich …</option></select>`;
  const subOpts = a ? [['', '– ohne –'], ...a.subs.map((s) => [s.id, s.name]), ['__new', '+ Neuer Unterpunkt …']] : [['', 'erst Bereich wählen']];
  const yrs = []; const cy = new Date().getFullYear(); for (let y = cy + 1; y >= cy - 15; y--) yrs.push(String(y));
  const senderPresets = [...(a ? a.senders : []), ...groups().flatMap((g) => g.areas.flatMap((x) => x.senders || []))];
  const titlePresets = a ? a.subs.map((s) => s.t || s.name) : [];
  const pagesHtml = F.pages.map((p, i) => {
    if (!p.url && p.thumb) p.url = URL.createObjectURL(p.thumb);
    const pdf = p.type === 'application/pdf'; const gen = !pdf && !isImg(p.type);
    return `<div class="page"><div class="pimg" data-act="pview" data-k="${p.key}">${p.url ? `<img src="${p.url}" alt="">` : `<div class="tc small" style="padding:6px;word-break:break-all">${icon(pdf ? 'file' : gen ? 'file' : 'image')}<br>${gen ? esc(p.name.slice(0, 28)) : ''}</div>`}<span class="badge">${pdf ? 'PDF' + (p.pages > 1 ? ' · ' + p.pages + ' S.' : '') : gen ? fileExt(p).toUpperCase() : 'S. ' + (i + 1)}</span></div>
      <div class="pact">${pdf || gen ? '' : `<button data-act="prot" data-k="${p.key}" aria-label="Drehen">${icon('rotate')}</button><button class="${p.enh ? 'on' : ''}" data-act="penh" data-k="${p.key}" aria-label="Scan-Optik">${icon('sun')}</button>`}${i > 0 ? `<button data-act="pleft" data-k="${p.key}" aria-label="Nach vorne">${icon('chevL')}</button>` : ''}<button data-act="pdel" data-k="${p.key}" aria-label="Entfernen">${icon('trash')}</button></div></div>`;
  }).join('');
  const autoBar = F.ocrAuto && F.auto.size && !F.id ? `<div class="autobar">${icon('sparkle')}<div><b>Automatisch ausgefüllt</b> – lila markierte Felder bitte kurz prüfen.</div></div>` : '';
  const cands = (F.cands || []).filter((c) => areaById(c.areaId));
  const suggCard = cands.length && !F.id ? `<div class="fcard"><h3>${icon('sparkle')}Vorschlag für die Ablage</h3>${cands.map((c, i) => {
    const ar2 = areaById(c.areaId); const s2 = subOf(ar2.area, c.subId); const on = c.areaId === f.areaId && (!c.subId || c.subId === f.subId);
    return `<button class="cand ${on ? 'on' : ''}" data-act="pickCand" data-i="${i}"><div class="ics" style="${cvars(ar2.group.color)}">${icon(ar2.area.icon)}</div>
      <div class="ct"><b>${esc(ar2.area.name)}${s2 ? ' › ' + esc(s2.name) : ''}</b><small>${esc(ar2.group.name)}${c.reasons.length ? ' · ' + esc(c.reasons.join(' · ')) : ''}</small></div>
      ${on ? `<span class="ok">${icon('check')}</span>` : `<span class="pct">${Math.round(c.conf * 100)} %</span>`}</button>`;
  }).join('')}<div class="small muted" style="margin-top:8px">Die App lernt mit: Je mehr du ablegst, desto genauer werden die Vorschläge (Absender und Inhalt).</div></div>` : '';
  const dueHintTxt = f.dueNote && F.auto.has('due') ? `<div class="hint">berechnet: ${esc(f.dueNote)}</div>` : '';
  const instRows = (f.installments || []).map((it, i) => `<div class="grid-inst"><input class="inp ${F.auto.has('installments') ? 'auto' : ''}" type="date" data-inst="${i}" data-k="date" value="${esc(it.date)}"><input class="inp ${F.auto.has('installments') ? 'auto' : ''}" inputmode="decimal" placeholder="0,00 €" data-inst="${i}" data-k="amount" value="${esc(it.amount)}"><button type="button" class="iconbtn ghost" data-act="rmInst" data-i="${i}" aria-label="Entfernen">${icon('trash')}</button></div>`).join('');
  const instSum = (f.installments || []).reduce((a, i) => a + (parseAmount(i.amount) || 0), 0);
  const instBlock = f.installments && f.installments.length ? `<div class="fld" style="margin-top:8px"><span>Zahltermine / Raten <em>${eur(instSum)}</em></span>${instRows}<button type="button" class="linkbtn" data-act="addInst">${icon('plus')}Weiterer Termin</button></div>` : `<button type="button" class="linkbtn" data-act="addInst" style="margin-top:6px">${icon('plus')}Mehrere Zahltermine / Raten</button>`;
  const showAppt = f.apptDate || F.showAppt;
  const apptBlock = showAppt ? `<div class="grid2">${fld('Termin am', inp('apptDate', f.apptDate, 'type="date"'))}${fld('Uhrzeit', inp('apptTime', f.apptTime, 'type="time"'))}</div>` : `<button type="button" class="linkbtn" data-act="showAppt">${icon('calendar')}Termin aus dem Brief hinzufügen</button>`;
  const freeDue = f.mode === 'none' ? fld('Frist (z. B. Unterlagen einreichen)', inp('due', f.due, 'type="date"')) + dueHintTxt : '';
  // Geld
  let money = '';
  if (f.mode !== 'none') {
    const st = STATUS[f.mode];
    money += `<div class="grid2">${fld('Betrag (€)', inp('amount', f.amount, 'inputmode="decimal" placeholder="0,00"'))}${fld('Status', sel('status', st, f.status || st[0][0]))}</div>`;
    money += `<div class="grid2">${fld(f.mode === 'refund' ? 'Einreichen bis' : f.mode === 'credit' ? 'Erwartet bis' : 'Fällig am', inp('due', f.due, 'type="date"'))}${f.mode === 'refund' ? fld('Eingereicht am', inp('submitted', f.submitted, 'type="date"')) : fld('Erledigt am', inp('doneDate', f.doneDate, 'type="date"'))}</div>${dueHintTxt}`;
    if (f.mode === 'refund') money += `<div class="grid2">${fld('Erstatteter Betrag (€)', inp('refunded', f.refunded, 'inputmode="decimal" placeholder="0,00"'))}${fld('Erledigt am', inp('doneDate', f.doneDate, 'type="date"'))}</div>`;
  }
  // Bescheid
  let bescheid = '';
  if (f.kind === 'bescheid') {
    const calc = appealDeadline(f.date);
    bescheid = `<div class="fcard"><h3>${icon('clock')}Einspruchs-/Widerspruchsfrist</h3>
      <label class="toggle"><span class="tl">Frist überwachen<small>Erscheint unter „Fristen“</small></span><span class="sw"><input type="checkbox" data-f="appealWatch" ${f.appealWatch !== false ? 'checked' : ''}><i></i></span></label>
      ${f.appealWatch !== false ? `${calc ? `<div class="calc">${icon('calendar')}<div>Berechnet aus dem Bescheiddatum: <b>${fmtDate(calc)}</b><br><span class="small muted">Datum + 4 Tage Bekanntgabe + 1 Monat. Abweichende Angabe im Bescheid unten eintragen.</span></div></div>` : '<div class="calc warn">Datum des Bescheids oben eintragen, dann wird die Frist berechnet.</div>'}
      ${fld('Abweichende Frist (optional)', inp('appealDue', f.appealDue, 'type="date"'))}` : ''}</div>`;
  }
  // Vertrag
  let vertrag = '';
  if (f.kind === 'vertrag') {
    const cb = cancelBy({ kind: 'vertrag', cEnd: f.cEnd, cNotice: f.cNotice });
    vertrag = `<div class="fcard"><h3>${icon('contract')}Vertrag</h3>
      <label class="toggle"><span class="tl">Vertrag läuft noch</span><span class="sw"><input type="checkbox" data-f="cActive" ${f.cActive !== false ? 'checked' : ''}><i></i></span></label>
      <div class="grid2">${fld('Beginn', inp('cStart', f.cStart, 'type="date"'))}${fld('Laufzeit bis', inp('cEnd', f.cEnd, 'type="date"'))}</div>
      ${fld('Kündigungsfrist', sel('cNotice', Object.entries(NOTICE), f.cNotice))}
      ${cb ? `<div class="calc">${icon('alert')}<div>Kündigen spätestens bis <b>${fmtDate(cb)}</b></div></div>` : ''}
      <div class="grid2">${fld('Kosten (€)', inp('cCost', f.cCost, 'inputmode="decimal" placeholder="0,00"'))}${fld('Intervall', sel('cInterval', Object.entries(INTERVAL).map(([k, v]) => [k, v[0]]), f.cInterval))}</div></div>`;
  }
  const cfId = (n) => 'dl-cf-' + n.replace(/[^\w]/g, '_');
  const custom = a && a.fields && a.fields.length ? a.fields.map((cf) => fld(esc(cf.name), `<input class="inp ${F.auto.has('cf:' + cf.name) ? 'auto' : ''}" data-f="cf:${esc(cf.name)}" value="${esc(f.custom[cf.name] || '')}" ${cf.type === 'date' ? 'type="date"' : cf.type === 'number' ? 'inputmode="decimal"' : `list="${cfId(cf.name)}"`} autocomplete="off">${cf.type === 'text' ? dl(cfId(cf.name), suggestions('cf:' + cf.name)) : ''}`)).join('') : '';
  return `${suggCard}${autoBar}
  <div class="fcard"><h3>${icon('image')}Seiten</h3>
    <div class="pages">${pagesHtml}
      <button class="addpage" data-act="addCam">${icon('camera')}Foto</button>
      <button class="addpage" data-act="addFile">${icon('image')}Galerie</button>
      <button class="addpage" data-act="addAny">${icon('upload')}Datei</button></div>
    <div class="ocrstate" id="ocrstate">${ocrStateHtml()}</div></div>
  <div class="fcard"><h3>${icon('folder')}Ablage</h3>
    ${fld('Bereich', areaSel)}
    <div class="${a && a.useYears ? 'grid-sy' : ''}">${fld('Unterpunkt', sel('subId', subOpts, f.subId))}${a && a.useYears ? fld('Jahr', inp('year', f.year, 'inputmode="numeric" list="dl-year" placeholder="' + cy + '"') + dl('dl-year', yrs)) : ''}</div></div>
  <div class="fcard"><h3>${icon('file')}Angaben</h3>
    ${seg('kind', Object.entries(KIND), f.kind)}
    ${fld('Titel', inp('title', f.title, 'list="dl-title" placeholder="z. B. Einkommensteuerbescheid 2025"') + dl('dl-title', suggestions('title', titlePresets)))}
    ${fld('Absender', inp('sender', f.sender, 'list="dl-sender" placeholder="z. B. Finanzamt"') + dl('dl-sender', suggestions('sender', senderPresets)))}
    <div class="grid2">${fld(f.kind === 'bescheid' ? 'Bescheiddatum' : 'Datum', inp('date', f.date, 'type="date"'))}${fld('Aktenzeichen / Nr.', inp('ref', f.ref, 'list="dl-ref"') + dl('dl-ref', suggestions('ref')))}</div>
    ${freeDue}${apptBlock}</div>
  <div class="fcard"><h3>${icon('euro')}Geld & Status</h3>${seg('mode', Object.entries(MODE_SHORT), f.mode)}<div class="small muted" style="margin:-4px 2px 12px">${f.mode === 'pay' ? 'Ich muss zahlen (Rechnung, Nachzahlung)' : f.mode === 'refund' ? 'Ich reiche ein und bekomme Geld zurück (z. B. Arztrechnung)' : f.mode === 'credit' ? 'Ich bekomme Geld (z. B. Steuererstattung, Guthaben)' : ''}</div>${money || '<div class="small muted">Für Rechnungen, Erstattungen oder Bescheide mit Betrag oben auswählen – dann gibt es den Status-Tracker.</div>'}${instBlock}</div>
  ${bescheid}${vertrag}
  <div class="fcard"><h3>${icon('tag')}Weiteres</h3>
    <label class="toggle"><span class="tl">Für Steuererklärung relevant<small>Wird in der Jahresübersicht gesammelt</small></span><span class="sw"><input type="checkbox" data-f="tax" ${f.tax ? 'checked' : ''}><i></i></span></label>
    <div class="fld"><span>Schlagwörter</span><div class="tags">${f.tags.map((t, i) => `<span class="tg">${esc(t)}<button type="button" data-act="rmtag" data-i="${i}" aria-label="Entfernen">${icon('x')}</button></span>`).join('')}</div>
      <input class="inp" id="taginp" list="dl-tag" placeholder="Schlagwort eingeben + Enter" autocomplete="off" enterkeyhint="done">${dl('dl-tag', suggestions('tag', TAG_PRESETS).filter((t) => !f.tags.includes(t)))}</div>
    ${a && a.retainMonths ? `<label class="toggle"><span class="tl">Dauerhaft behalten<small>Sonst ${a.retainMonths} Monate nach ${f.apptDate ? 'dem Termin' : 'dem Datum'} automatisch aussortiert</small></span><span class="sw"><input type="checkbox" data-f="keep" ${f.keep ? 'checked' : ''}><i></i></span></label>` : ''}
    ${custom}
    ${fld('Notiz', `<textarea class="inp" data-f="note" placeholder="Eigene Notizen …">${esc(f.note)}</textarea>`)}
    ${a ? `<button type="button" class="btn sm" data-act="addField" data-a="${a.id}" style="margin-top:4px">${icon('plus')}Eigenes Feld für „${esc(a.name)}“</button>` : ''}
  </div>
  ${F.id ? `<button class="btn danger block" data-act="delDoc" data-id="${F.id}">${icon('trash')}Dokument löschen</button>` : ''}`;
}
function rerenderForm() {
  const box = $('#form'); if (!box) return;
  const ae = document.activeElement; const key = ae && ae.dataset ? ae.dataset.f || (ae.id === 'taginp' ? '#taginp' : null) : null;
  const selS = ae && 'selectionStart' in ae ? (() => { try { return [ae.selectionStart, ae.selectionEnd]; } catch { return null; } })() : null;
  box.innerHTML = formInner();
  if (key) {
    const el = key === '#taginp' ? $('#taginp') : box.querySelector(`[data-f="${CSS.escape(key)}"]`);
    if (el && el.type !== 'date' && el.tagName !== 'SELECT') { el.focus({ preventScroll: true }); if (selS) try { el.setSelectionRange(selS[0], selS[1]); } catch { } }
  }
}
function mountForm() {
  const box = $('#form');
  box.addEventListener('input', (e) => { const el = e.target; if (el.dataset.f) setField(el.dataset.f, el.type === 'checkbox' ? el.checked : el.value, false, el); });
  box.addEventListener('input', (e) => { const el = e.target; if (el.dataset.inst == null) return; const it = F.f.installments[+el.dataset.inst]; if (!it) return; it[el.dataset.k] = el.value; F.touched.add('installments'); F.auto.delete('installments'); saveDraftSoon(); });
  box.addEventListener('change', (e) => { if (e.target.dataset.inst != null) rerenderForm(); });
  box.addEventListener('change', (e) => { const el = e.target; if (el.dataset.f) setField(el.dataset.f, el.type === 'checkbox' ? el.checked : el.value, true, el); });
  box.addEventListener('keydown', (e) => { if (e.target.id === 'taginp' && (e.key === 'Enter' || e.key === ',')) { e.preventDefault(); addTag(e.target.value); } });
  box.addEventListener('focusout', (e) => { if (e.target.id === 'taginp' && e.target.value.trim()) { const v = e.target.value; setTimeout(() => addTag(v, false), 0); } });
  box.addEventListener('input', (e) => { if (e.target.id === 'taginp' && e.inputType === 'insertReplacementText') addTag(e.target.value); });
}
function addTag(v, keepFocus = true) {
  v = String(v || '').replace(/,/g, ' ').trim(); if (!v || !F) return;
  if (!F.f.tags.includes(v)) F.f.tags.push(v);
  saveDraftSoon(); rerenderForm(); const t = $('#taginp'); if (t) { t.value = ''; if (keepFocus) t.focus({ preventScroll: true }); }
}
const RERENDER = new Set(['areaId', 'subId', 'kind', 'mode', 'status', 'date', 'cEnd', 'cNotice', 'appealWatch', 'cActive', 'year']);
async function setField(name, val, commit, el) {
  const f = F.f;
  if (name === 'areaId' && val === '__new') { el.value = f.areaId; const r = await promptNewArea(); if (r) val = r; else return; }
  if (name === 'subId' && val === '__new') { el.value = f.subId; const r = await promptNewSub(f.areaId); if (r) val = r; else return; }
  if (name.startsWith('cf:')) f.custom[name.slice(3)] = val; else f[name] = val;
  F.touched.add(name); F.auto.delete(name); if (el) el.classList.remove('auto');
  if (name === 'areaId') {
    const ar = areaById(val);
    if (ar && !subOf(ar.area, f.subId)) { f.subId = ''; F.auto.delete('subId'); F.touched.delete('subId'); const t = F.pages.map((p) => p.ocr || '').join('\n'); const o = analyzeText(t); if (o.subByArea[val]) { f.subId = o.subByArea[val]; F.auto.add('subId'); } }
    if (ar && ar.area.useYears && !f.year) { f.year = String(f.date ? f.date.slice(0, 4) : new Date().getFullYear()); F.auto.add('year'); }
  }
  if (name === 'mode' && val !== 'none' && !(STATUS[val] || []).some((s) => s[0] === f.status)) f.status = STATUS[val][0][0];
  if (name === 'date' && val && !F.touched.has('year') && !f.year) { f.year = val.slice(0, 4); F.auto.add('year'); }
  if (name === 'status') {
    if (val === 'eingereicht' && !f.submitted) f.submitted = today();
    if (['bezahlt', 'erstattet', 'erhalten', 'erledigt', 'abgelehnt', 'teilweise'].includes(val) && !f.doneDate) f.doneDate = today();
  }
  if (['areaId', 'subId', 'year', 'date'].includes(name) && (!f.title || F.auto.has('title')) && !F.touched.has('title')) { const t = suggestTitle(f); if (t) { f.title = t; F.auto.add('title'); } }
  if (name === 'title' && !val) F.touched.delete('title');
  saveDraftSoon();
  if (commit && (RERENDER.has(name))) rerenderForm();
}
async function promptNewArea(groupId) {
  const r = await uiForm({ title: 'Neuer Bereich', fields: [
    { name: 'name', label: 'Name', ph: 'z. B. Kindergeld' },
    { name: 'group', label: 'Hauptbereich', type: 'select', options: groups().map((g) => [g.id, g.name]), value: groupId || groups()[0]?.id },
    { name: 'useYears', label: 'Nach Jahren ordnen', type: 'check', value: true },
    { name: 'icon', label: 'Symbol', type: 'icon', value: 'folder' }] , ok: 'Anlegen' });
  if (!r || !r.name) return null;
  const g = groupById(r.group) || groups()[0];
  const a = { id: sid(), name: r.name, icon: r.icon || 'folder', useYears: r.useYears, keywords: [], senders: [], fields: [], subs: [{ id: sid(), name: 'Allgemein', keywords: [], t: '' }] };
  g.areas.push(a); await saveStructure(); toast(`Bereich „${r.name}“ angelegt`); return a.id;
}
async function promptNewSub(aid) {
  const ar = areaById(aid); if (!ar) { toast('Bitte zuerst einen Bereich wählen'); return null; }
  const r = await uiForm({ title: 'Neuer Unterpunkt', text: `in „${esc(ar.area.name)}“`, fields: [
    { name: 'name', label: 'Name', ph: 'z. B. Kfz-Steuer' },
    { name: 'kw', label: 'Erkennungswörter (optional)', type: 'textarea', ph: 'mit Komma getrennt', hint: 'Kommen diese Wörter im Brief vor, schlägt die App diesen Unterpunkt vor.' }], ok: 'Anlegen' });
  if (!r || !r.name) return null;
  const s = { id: sid(), name: r.name, keywords: r.kw.split(',').map((x) => x.trim()).filter(Boolean), t: '' };
  ar.area.subs.push(s); await saveStructure(); return s.id;
}
async function saveForm() {
  const f = F.f; const ar = areaById(f.areaId);
  if (!ar && !(await uiConfirm('Ohne Bereich speichern?', 'Das Dokument landet dann unter „Unsortiert“.', 'Trotzdem speichern'))) return;
  busy('Wird gespeichert …');
  try {
    const old = F.id ? S.docs.find((x) => x.id === F.id) : null;
    const id = F.id || uid(); const fileIds = [];
    for (const p of F.pages) {
      if (!p.fileId) p.fileId = uid();
      if (p.dirty || !old || !old.files.includes(p.fileId)) {
        await DB.put('files', { id: p.fileId, docId: id, type: p.type, name: p.name, blob: p.blob, thumb: p.thumb, pages: p.pages || 1, ocr: p.ocr === undefined ? null : p.ocr });
        dropThumb(p.fileId); p.dirty = false;
      } else if (p.ocr !== undefined) {
        const r = await DB.get('files', p.fileId); if (r && r.ocr !== p.ocr) { r.ocr = p.ocr; await DB.put('files', r); }
      }
      p.saved = true; p.docId = id; fileIds.push(p.fileId);
    }
    if (old) for (const fid of old.files || []) if (!fileIds.includes(fid)) { await DB.del('files', fid); dropThumb(fid); }
    const useYears = ar ? ar.area.useYears : false;
    const doc = {
      ...(old || {}), id, created: old ? old.created : Date.now(),
      areaId: ar ? f.areaId : null, subId: ar && subOf(ar.area, f.subId) ? f.subId : null,
      year: useYears ? (parseInt(f.year, 10) || (f.date ? +f.date.slice(0, 4) : new Date().getFullYear())) : null,
      title: String(f.title || '').trim() || suggestTitle(f) || (KIND[f.kind] || 'Dokument'), sender: String(f.sender || '').trim(), date: f.date || '', ref: String(f.ref || '').trim(),
      kind: f.kind, mode: f.mode, amount: f.mode !== 'none' ? parseAmount(f.amount) : null, status: f.mode !== 'none' ? f.status || STATUS[f.mode][0][0] : '',
      due: f.due || '', submitted: f.mode === 'refund' ? f.submitted : '', refunded: f.mode === 'refund' ? parseAmount(f.refunded) : null, doneDate: f.mode !== 'none' ? f.doneDate : '',
      appealWatch: f.appealWatch !== false, appealDue: f.kind === 'bescheid' ? f.appealDue : '',
      cStart: f.kind === 'vertrag' ? f.cStart : '', cEnd: f.kind === 'vertrag' ? f.cEnd : '', cNotice: f.kind === 'vertrag' ? f.cNotice : '',
      cCost: f.kind === 'vertrag' ? parseAmount(f.cCost) : null, cInterval: f.cInterval || 'm', cActive: f.cActive !== false,
      keep: !!f.keep, apptDate: f.apptDate || '', apptTime: f.apptDate ? f.apptTime || '' : '',
      dueDone: f.mode === 'none' ? !!f.dueDone : false, dueNote: f.due ? f.dueNote || '' : '',
      installments: (f.installments || []).filter((i) => i.date || i.amount).map((i) => ({ date: i.date || '', amount: parseAmount(i.amount), paid: !!i.paid, paidDate: i.paidDate || '' })).sort((a, b) => a.date.localeCompare(b.date)),
      tax: !!f.tax, tags: [...f.tags], note: f.note, custom: Object.fromEntries(Object.entries(f.custom).filter(([, v]) => v !== '' && v != null)),
      files: fileIds,
      ocr: F.pages.map((p) => p.ocr || '').join('\n\n').trim(),
      ocrState: !F.pages.length ? 'done' : F.pages.every((p) => p.ocr !== undefined) ? 'done' : S.settings.ocr === false ? 'off' : 'pending',
    };
    if (doc.status === 'erstattet' && doc.refunded == null) doc.refunded = doc.amount;
    learn('title', doc.title); learn('sender', doc.sender); learn('ref', doc.ref); doc.tags.forEach((t) => learn('tag', t));
    for (const [k, v] of Object.entries(doc.custom)) learn('cf:' + k, v);
    await saveSugg(); await saveDoc(doc);
    if (!old || old.areaId !== doc.areaId || old.subId !== doc.subId) learnPlacement(doc);
    S.settings.changes = (S.settings.changes || 0) + 1; await saveSettings();
    if (!F.id) await clearDraft();
    for (const p of F.pages) if (p.url) URL.revokeObjectURL(p.url);
    const wasNew = !F.id; F = null; requestPersist();
    busy(null); toast(wasNew ? 'Gespeichert' : 'Änderungen gespeichert');
    go('#/d/' + id, true);
  } catch (e) { busy(null); console.error(e); toast('Speichern fehlgeschlagen: ' + e.message); }
}
async function requestPersist() {
  if (!navigator.storage || !navigator.storage.persist) return;
  try { const ok = (await navigator.storage.persisted()) || (await navigator.storage.persist()); S.settings.persisted = ok; saveSettings(); } catch { }
}

/* =========================================================================
   Suche
   ========================================================================= */
function hayOf(d) {
  if (d._hay) return d._hay;
  const ar = areaById(d.areaId); const s = ar ? subOf(ar.area, d.subId) : null;
  return (d._hay = norm([d.title, d.sender, d.ref, d.note, (d.tags || []).join(' '), Object.values(d.custom || {}).join(' '), ar && ar.area.name, ar && ar.group.name, s && s.name,
    KIND[d.kind], d.year, d.date && fmtDate(d.date), d.apptDate && 'termin ' + fmtDate(d.apptDate), d.amount != null && amtStr(d.amount), d.amount != null && eur(d.amount), statusLabel(d), d.ocr].filter(Boolean).join(' \n ')));
}
const SFILTER = { all: ['Alle', () => true], open: ['Offen', isOpen], bescheid: ['Bescheide', (d) => d.kind === 'bescheid'], rechnung: ['Rechnungen', (d) => d.kind === 'rechnung'], vertrag: ['Verträge', (d) => d.kind === 'vertrag'], tax: ['Steuerrelevant', (d) => d.tax] };
let searchState = { q: '', f: 'all' };
function viewSearch(q) {
  if (q.get('q') != null) searchState.q = q.get('q');
  if (q.get('f')) searchState.f = q.get('f');
  return `<header class="topbar"><div class="tb-title"><div class="searchbar" style="margin:0;padding:10px 13px;color:var(--ink)">${icon('search')}<input id="sq" type="search" value="${esc(searchState.q)}" placeholder="Suchen …" style="border:0;outline:0;background:none;font:inherit;font-size:16px;flex:1;min-width:0" enterkeyhint="search" autocomplete="off"></div></div></header>
  <div class="chips" id="sf">${Object.entries(SFILTER).map(([k, [l]]) => `<button class="chip ${k === searchState.f ? 'on' : ''}" data-act="sfilter" data-v="${k}">${l}</button>`).join('')}</div>
  <div class="section" id="sres"></div>`;
}
function runSearch() {
  const q = searchState.q.trim(); const terms = norm(q).split(' ').filter(Boolean); const flt = SFILTER[searchState.f][1];
  let res = S.docs.filter(flt);
  if (terms.length) res = res.filter((d) => { const h = hayOf(d); return terms.every((t) => h.includes(t)); });
  res.sort(byDateDesc);
  const box = $('#sres'); if (!box) return;
  if (!terms.length && searchState.f === 'all') {
    const recent = [...S.docs].sort((a, b) => (b.created || 0) - (a.created || 0)).slice(0, 15);
    box.innerHTML = `<div class="sec-h"><span>Zuletzt hinzugefügt</span></div>${docList(recent, { showArea: true })}<p class="small muted tc">Durchsucht Titel, Absender, Nummern, Beträge, Schlagwörter, Notizen und den erkannten Text der Briefe.</p>`;
  } else {
    box.innerHTML = `<div class="sec-h"><span>${res.length} Treffer</span></div>` + (res.length ? `<div class="card">${res.slice(0, 200).map((d) => docRow(d, { showArea: true, snippet: snippetFor(d, q) })).join('')}</div>` : `<div class="card"><div class="empty">${icon('search')}Nichts gefunden</div></div>`);
  }
  hydrateThumbs(box);
}
function snippetFor(d, q) {
  if (!q || !d.ocr) return '';
  const words = q.trim().split(/\s+/).filter((w) => w.length > 1); if (!words.length) return '';
  const low = d.ocr.toLowerCase(); let idx = -1, w0 = '';
  for (const w of words) { const i = low.indexOf(w.toLowerCase()); if (i >= 0) { idx = i; w0 = w; break; } }
  if (idx < 0) return '';
  const st = Math.max(0, idx - 50), en = Math.min(d.ocr.length, idx + w0.length + 80);
  let s = esc(d.ocr.slice(st, en).replace(/\s+/g, ' '));
  for (const w of words) s = s.replace(new RegExp(esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), (m) => `<mark>${m}</mark>`);
  return (st > 0 ? '… ' : '') + s + (en < d.ocr.length ? ' …' : '');
}
function mountSearch() {
  const inpEl = $('#sq'); let t = null;
  inpEl.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { searchState.q = inpEl.value; runSearch(); }, 140); });
  runSearch();
  if (!searchState.q) setTimeout(() => inpEl.focus(), 50);
}

/* =========================================================================
   Offene Posten, Fristen, Verträge
   ========================================================================= */
function viewOpen() {
  const open = S.docs.filter(isOpen).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
  const grp = [['pay', 'Noch zu zahlen'], ['refund', 'Erstattungen ausstehend'], ['credit', 'Erwartete Gutschriften']];
  const instDocs = open.filter((d) => instOpen(d).length);
  return topbar('Offene Posten') + `<div class="section">${open.length ? grp.map(([m, l]) => {
    const list = open.filter((d) => d.mode === m && mainOpen(d)); if (!list.length) return '';
    return `<div class="sec-h"><span>${l}</span><span>${eur(sumBy(list, (d) => d.amount))}</span></div>${docList(list, { showArea: true })}`;
  }).join('') + (instDocs.length ? `<div class="sec-h"><span>Offene Raten / Zahltermine</span><span>${eur(sumBy(instDocs.flatMap(instOpen), (i) => i.amount))}</span></div>${docList(instDocs, { showArea: true })}` : '') : `<div class="card"><div class="empty">${icon('check')}Alles erledigt – keine offenen Posten</div></div>`}</div>`;
}
function deadlines() {
  const out = []; const t0 = today();
  for (const d of S.docs) {
    const push = (x) => out.push({ ...x, d, key: x.type + '|' + x.date + (x.i != null ? '|' + x.i : '') });
    if (mainOpen(d) && d.due) push({ date: d.due, type: calType(d), amount: d.amount });
    if ((!d.mode || d.mode === 'none') && d.due && !d.dueDone) push({ date: d.due, type: 'Frist' });
    (d.installments || []).forEach((it, i) => { if (!it.paid && it.date) push({ date: it.date, type: 'Rate fällig', amount: it.amount, i }); });
    if (d.apptDate && d.apptDate >= t0) push({ date: d.apptDate, time: d.apptTime, type: 'Termin' });
    const ap = appealOf(d); if (ap && ap >= t0) push({ date: ap, type: 'Einspruch/Widerspruch bis' });
    if (d.kind === 'vertrag' && d.cActive !== false) { const c = cancelBy(d); if (c && c >= t0) push({ date: c, type: 'Kündigen bis' }); }
    const ar = areaById(d.areaId);
    if (ar) for (const cf of ar.area.fields || []) if (cf.type === 'date') { const v = d.custom && d.custom[cf.name]; if (v && v >= t0) push({ date: v, type: cf.name }); }
  }
  for (const x of out) x.days = daysUntil(x.date);
  return out.sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
}
const DL_ICON = (t) => (t === 'Termin' ? 'calendar' : t.startsWith('Kündigen') ? 'contract' : t.startsWith('Einspruch') ? 'landmark' : /Rate|Zahlung|Gutschrift/.test(t) ? 'euro' : 'clock');
function viewDeadlines() {
  const all = deadlines();
  const blocks = [['Überfällig', all.filter((x) => x.days < 0)], ['Nächste 30 Tage', all.filter((x) => x.days >= 0 && x.days <= 30)], ['Später', all.filter((x) => x.days > 30)]];
  const row = (x) => `<a class="row tap" href="#/d/${x.d.id}"><div class="ics" style="${x.days < 0 ? '--c-bg:var(--bad-bg);--c-fg:var(--bad)' : x.days <= 7 ? '--c-bg:var(--warn-bg);--c-fg:var(--warn)' : x.type === 'Termin' ? '--c-bg:var(--info-bg);--c-fg:var(--info)' : ''}">${icon(DL_ICON(x.type))}</div>
    <div class="rt"><div class="rn">${esc(x.d.title || 'Ohne Titel')}</div><div class="rs">${esc(x.type)} · ${x.type === 'Termin' ? weekday(x.date).slice(0, 2) + ', ' : ''}${fmtDate(x.date)}${x.time ? ' ' + x.time + ' Uhr' : ''}${x.amount != null ? ' · ' + eur(x.amount) : ''}${x.d.cal && x.d.cal[x.key] ? ' · ✓ Kalender' : ''}</div></div>
    <span class="pill ${x.days < 0 ? 'bad' : x.days <= 7 ? 'warn' : 'grey'}">${x.days < 0 ? -x.days + ' T. drüber' : x.days === 0 ? 'heute' : x.days === 1 ? 'morgen' : 'in ' + x.days + ' T.'}</span></a>`;
  return topbar('Fristen & Termine', { back: false, actions: all.some((x) => x.days >= 0) ? `<button class="iconbtn" data-act="calAll" aria-label="In Kalender">${icon('calendar')}</button>` : '' }) + `<div class="section">${all.length ? blocks.filter(([, l]) => l.length).map(([h, l]) => `<div class="sec-h"><span>${h}</span><span>${l.length}</span></div><div class="card">${l.map(row).join('')}</div>`).join('') :
    `<div class="card"><div class="empty">${icon('clock')}Keine anstehenden Fristen oder Termine</div></div>`}
    ${all.some((x) => x.days >= 0) ? `<button class="btn soft block" data-act="calAll" style="margin-top:6px">${icon('calendar')}Fristen in den Google Kalender übernehmen</button>` : ''}
    <p class="small muted" style="margin-top:14px">Erfasst: Termine, Fälligkeiten offener Zahlungen, Raten und Erstattungen, allgemeine Fristen, berechnete Einspruchs-/Widerspruchsfristen, Kündigungsfristen und eigene Datumsfelder. Damit du auch bei geschlossener App erinnert wirst, übernimm die Einträge in deinen Kalender.</p></div>`;
}
function utcStamp(date, time, addMin = 0) { const [y, mo, d] = date.split('-').map(Number); const [h, mi] = (time || '00:00').split(':').map(Number); return new Date(y, mo - 1, d, h, mi + addMin).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''); }
const calDetails = (x) => [x.d.sender, x.d.ref, x.amount != null ? eur(x.amount) : x.d.amount != null ? eur(x.d.amount) : '', 'Aus der Sammelmappe'].filter(Boolean).join(' · ');
async function openCal(x) {
  window.open(calendarLink(`${x.type}: ${x.d.title || ''}`, x.date, calDetails(x), x.time), '_blank');
  (x.d.cal ||= {})[x.key] = true; await saveDoc(x.d);
}
function openCalSheet() {
  const items = deadlines().filter((x) => x.days >= 0);
  if (!items.length) { toast('Keine anstehenden Fristen'); return; }
  const done = (x) => x.d.cal && x.d.cal[x.key];
  const sh = openSheet(`<h2>In den Kalender übernehmen</h2><p>Eintrag antippen: Google Kalender öffnet sich mit fertig ausgefülltem Termin, dort nur noch speichern. Übernommene sind markiert.</p>
    <div class="card" style="box-shadow:none;background:var(--soft)">${items.map((x, i) => `<div class="row" style="background:transparent"><div class="ics">${icon(DL_ICON(x.type))}</div><div class="rt"><div class="rn">${esc(x.d.title || '')}</div><div class="rs">${esc(x.type)} · ${fmtDate(x.date)}${x.time ? ' ' + x.time + ' Uhr' : ''}</div></div>
      <button class="btn sm ${done(x) ? '' : 'soft'}" data-ci="${i}">${done(x) ? icon('check') + 'Drin' : icon('plus') + 'Eintragen'}</button></div>`).join('')}</div>
    <button class="opt" data-x="ics" style="margin-top:12px"><div class="ics">${icon('download')}</div><div><b>Alle als Kalenderdatei (.ics)</b><small>Für den PC (Google Kalender → Einstellungen → Importieren) oder andere Kalender-Apps</small></div></button>`);
  for (const b of $$('[data-ci]', sh)) b.onclick = () => { const x = items[+b.dataset.ci]; openCal(x); b.className = 'btn sm'; b.innerHTML = icon('check') + 'Drin'; };
  $('[data-x="ics"]', sh).onclick = () => exportIcs(items);
}
const icsEsc = (v) => String(v || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function buildIcs(items) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sammelmappe//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  for (const x of items) {
    L.push('BEGIN:VEVENT', `UID:${x.d.id}-${x.key.replace(/[^\w]/g, '')}@sammelmappe`, 'DTSTAMP:' + stamp);
    if (x.time) L.push('DTSTART:' + utcStamp(x.date, x.time), 'DTEND:' + utcStamp(x.date, x.time, 60));
    else L.push('DTSTART;VALUE=DATE:' + x.date.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + addDays(x.date, 1).replace(/-/g, ''));
    L.push('SUMMARY:' + icsEsc(`${x.type}: ${x.d.title || ''}`), 'DESCRIPTION:' + icsEsc(calDetails(x)), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(x.type), 'TRIGGER:' + (x.time ? '-PT2H' : '-P3D'), 'END:VALARM', 'END:VEVENT');
  }
  L.push('END:VCALENDAR'); return L.join('\r\n');
}
async function exportIcs(items) {
  const blob = new Blob([buildIcs(items)], { type: 'text/calendar' }); const name = `Sammelmappe-Fristen-${today()}.ics`;
  const file = new File([blob], name, { type: 'text/calendar' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
}
function viewContracts() {
  const all = S.docs.filter((d) => d.kind === 'vertrag');
  const act = all.filter((d) => d.cActive !== false).sort((a, b) => (cancelBy(a) || '9999').localeCompare(cancelBy(b) || '9999'));
  const ended = all.filter((d) => d.cActive === false);
  const total = sumBy(act, monthlyCost);
  const row = (d) => { const cb = cancelBy(d); const mc = monthlyCost(d); return `<a class="row tap" href="#/d/${d.id}"><div class="ics">${icon('contract')}</div><div class="rt"><div class="rn">${esc(d.title)}</div><div class="rs">${esc(d.sender || '')}${cb ? ' · kündigen bis ' + fmtDate(cb) : d.cNotice === '0' ? ' · jederzeit kündbar' : ''}</div></div>${mc != null ? `<span class="amt">${eur(mc)}/M.</span>` : ''}</a>`; };
  return topbar('Verträge') + `<div class="section">
    <div class="card pad"><div class="stats"><div class="stat"><b>${act.length}</b><span>laufend</span></div><div class="stat"><b>${eur(total)}</b><span>pro Monat</span></div><div class="stat"><b>${eur(total * 12)}</b><span>pro Jahr</span></div></div></div>
    <div class="sec-h"><span>Laufende Verträge</span></div>${act.length ? `<div class="card">${act.map(row).join('')}</div>` : `<div class="card"><div class="empty">${icon('contract')}Noch keine Verträge. Beim Erfassen „Vertrag“ wählen.</div></div>`}
    ${ended.length ? `<div class="sec-h"><span>Beendet</span></div><div class="card">${ended.map(row).join('')}</div>` : ''}</div>`;
}

/* =========================================================================
   Jahresübersicht
   ========================================================================= */
function reportScope(scope) {
  if (!scope) return { name: 'Alle Bereiche', test: () => true };
  if (scope.startsWith('g:')) { const g = groupById(scope.slice(2)); return g ? { name: g.name, test: (d) => g.areas.some((a) => a.id === d.areaId) } : null; }
  const ar = areaById(scope); return ar ? { name: ar.area.name, test: (d) => d.areaId === scope } : null;
}
function buildReport(year, scope) {
  const sc = reportScope(scope); if (!sc) return '<div class="empty">Bereich nicht gefunden</div>';
  const ys = `${year}-01-01`, ye = `${year}-12-31`;
  const docs = S.docs.filter((d) => sc.test(d) && docYear(d) === year).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  const m = moneyStats(docs);
  const contracts = S.docs.filter((d) => sc.test(d) && d.kind === 'vertrag' && (!d.cStart || d.cStart <= ye) && (d.cActive !== false || !d.cEnd || d.cEnd >= ys));
  const monthsIn = (d) => { const s = d.cStart && d.cStart > ys ? d.cStart : ys; const e = d.cActive === false && d.cEnd && d.cEnd < ye ? d.cEnd : ye; return Math.max(0, Math.round((fromIso(e) - fromIso(s)) / 86400000 / 30.44)); };
  const tr = (cells) => `<tr>${cells.map((c) => `<td class="${typeof c === 'object' && c && c.r ? 'r' : ''}">${typeof c === 'object' && c ? c.v : c}</td>`).join('')}</tr>`;
  const R = (v) => ({ r: true, v });
  const areaName = (d) => { const ar = areaById(d.areaId); return ar ? esc(ar.area.name) : 'Unsortiert'; };
  let h = `<div class="report"><h2>Jahresübersicht ${year}</h2><div class="rsub">${esc(sc.name)} · erstellt am ${fmtDate(today())}</div>
  <div class="kpis"><div class="kpi"><b>${docs.length}</b><span>Dokumente abgelegt</span></div><div class="kpi"><b>${docs.filter(isOpen).length}</b><span>noch offen</span></div>
  <div class="kpi"><b>${eur(m.payTotal)}</b><span>Zahlungen (davon offen ${eur(m.payOpen)})</span></div><div class="kpi"><b>${eur(m.refGot)}</b><span>erstattet von ${eur(m.refTotal)} beantragt</span></div>
  <div class="kpi"><b>${eur(m.crGot)}</b><span>Gutschriften erhalten${m.crOpen ? ` (offen ${eur(m.crOpen)})` : ''}</span></div><div class="kpi"><b>${eur(sumBy(docs.filter((d) => d.tax), (d) => d.amount))}</b><span>steuerrelevante Belege</span></div></div>`;
  if (!scope || scope.startsWith('g:')) {
    const rows = []; for (const g of groups()) for (const a of g.areas) { const l = docs.filter((d) => d.areaId === a.id); if (!l.length) continue; const ms = moneyStats(l); rows.push(tr([esc(a.name), R(l.length), R(eur(ms.payTotal) || '–'), R(eur(ms.refGot + ms.crGot) || '–'), R(l.filter(isOpen).length || '–')])); }
    if (rows.length) h += `<h4>Nach Bereichen</h4><table class="rt"><thead><tr><th>Bereich</th><th class="r">Dok.</th><th class="r">Gezahlt</th><th class="r">Erhalten</th><th class="r">Offen</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
  }
  const besch = docs.filter((d) => d.kind === 'bescheid');
  const sub = (t) => `<br><span class="small muted">${t}</span>`;
  if (besch.length) h += `<h4>Bescheide</h4><table class="rt"><thead><tr><th>Bescheid</th><th class="r">Betrag</th></tr></thead><tbody>${besch.map((d) => tr([`${esc(d.title)}${sub([fmtDate(d.date), esc(d.sender || areaName(d))].filter(Boolean).join(' · '))}`, R((d.amount != null ? (d.mode === 'credit' ? '+' : d.mode === 'pay' ? '−' : '') + eur(d.amount) : '–') + (statusLabel(d) ? sub(statusLabel(d)) : ''))])).join('')}</tbody></table>`;
  const ref = docs.filter((d) => d.mode === 'refund');
  if (ref.length) h += `<h4>Erstattungen</h4><table class="rt"><thead><tr><th>Beleg</th><th class="r">Betrag</th><th class="r">Erstattet</th></tr></thead><tbody>${ref.map((d) => tr([esc(d.title) + sub(statusLabel(d) + (d.submitted ? ' · eingereicht ' + fmtDate(d.submitted) : '')), R(eur(d.amount) || '–'), R(eur(d.status === 'erstattet' ? (d.refunded ?? d.amount) : d.refunded) || '–')])).join('')}</tbody>
    <tfoot>${tr(['Summe', R(eur(m.refTotal)), R(eur(m.refGot))])}</tfoot></table>`;
  const pay = docs.filter((d) => d.mode === 'pay');
  if (pay.length) h += `<h4>Zahlungen</h4><table class="rt"><thead><tr><th>Posten</th><th class="r">Betrag</th></tr></thead><tbody>${pay.map((d) => tr([esc(d.title) + sub([fmtDate(d.date), areaName(d)].filter(Boolean).join(' · ')), R((eur(d.amount) || '–') + sub(statusLabel(d)))])).join('')}</tbody><tfoot>${tr(['Summe', R(eur(m.payTotal))])}</tfoot></table>`;
  const fs = fuelStats(docs);
  if (fs) h += `<h4>Tanken ${year}</h4><table class="rt"><tbody>${[['Tankvorgänge', fs.n], ['Liter gesamt', num1(fs.liters, 2) + ' l'], ['Kosten gesamt', eur(fs.cost)], ['Ø Preis pro Liter', fs.ppl ? num1(fs.ppl, 3) + ' €' : '–'], ['Gefahrene Kilometer', fs.dist ? Math.round(fs.dist).toLocaleString('de-DE') + ' km' : '–'], ['Ø Verbrauch', fs.cons ? num1(fs.cons, 1) + ' l/100 km' : '–']].map(([k, v]) => tr([k, R(v)])).join('')}</tbody></table>${fs.cons ? '' : '<p class="rnote">Für den Verbrauch bei den Tankbelegen den Kilometerstand eintragen (mindestens zwei Belege, jeweils vollgetankt).</p>'}`;
  const instDocs = docs.filter((d) => (d.installments || []).length);
  if (instDocs.length) h += `<h4>Zahltermine / Raten</h4><table class="rt"><thead><tr><th>Termin</th><th class="r">Betrag</th></tr></thead><tbody>${instDocs.flatMap((d) => d.installments.map((it) => ({ d, it }))).sort((a, b) => a.it.date.localeCompare(b.it.date)).map(({ d, it }) => tr([fmtDate(it.date) + sub(esc(d.title) + ' · ' + (it.paid ? 'bezahlt' : 'offen')), R(eur(it.amount) || '–')])).join('')}</tbody><tfoot>${tr(['Summe (offen ' + eur(m.instOpen) + ')', R(eur(m.instTotal))])}</tfoot></table>`;
  const appts = S.docs.filter((d) => sc.test(d) && d.apptDate && d.apptDate.startsWith(String(year))).sort((a, b) => (a.apptDate + a.apptTime).localeCompare(b.apptDate + b.apptTime));
  if (appts.length) h += `<h4>Termine ${year}</h4><table class="rt"><tbody>${appts.map((d) => tr([fmtDate(d.apptDate) + (d.apptTime ? sub(d.apptTime + ' Uhr') : ''), esc(d.title) + sub(areaName(d))])).join('')}</tbody></table>`;
  const tax = docs.filter((d) => d.tax);
  if (tax.length) h += `<h4>Für die Steuererklärung ${year}</h4><table class="rt"><thead><tr><th>Beleg</th><th class="r">Betrag</th></tr></thead><tbody>${tax.map((d) => tr([esc(d.title) + sub([fmtDate(d.date), areaName(d)].filter(Boolean).join(' · ')), R(eur(d.amount) || '–')])).join('')}</tbody><tfoot>${tr(['Summe', R(eur(sumBy(tax, (d) => d.amount)))])}</tfoot></table>`;
  if (contracts.length) {
    const rows = contracts.map((d) => { const mc = monthlyCost(d); const mo = monthsIn(d); return { d, mc, mo, y: d.cInterval === 'once' ? (d.cStart && d.cStart.startsWith(String(year)) ? d.cCost : 0) : mc != null ? mc * mo : null }; });
    h += `<h4>Verträge im Jahr ${year}</h4><table class="rt"><thead><tr><th>Vertrag</th><th class="r">pro Monat</th><th class="r">im Jahr (ca.)</th></tr></thead><tbody>${rows.map((x) => tr([esc(x.d.title) + sub([x.d.cActive === false ? 'beendet' : '', cancelBy(x.d) ? 'kündigen bis ' + fmtDate(cancelBy(x.d)) : ''].filter(Boolean).join(' · ')), R(x.mc != null ? eur(x.mc) : '–'), R(x.y != null ? eur(x.y) : '–')])).join('')}</tbody><tfoot>${tr(['Summe', R(eur(sumBy(rows.filter((x) => x.d.cActive !== false), (x) => x.mc))), R(eur(sumBy(rows, (x) => x.y)))])}</tfoot></table>`;
  }
  const open = docs.filter(isOpen);
  if (open.length) h += `<h4>Noch offen</h4><table class="rt"><tbody>${open.map((d) => tr([esc(d.title) + sub(statusLabel(d) + (d.due ? ' · bis ' + fmtDate(d.due) : '')), R(eur(d.amount) || '–')])).join('')}</tbody></table>`;
  if (docs.length) {
    const byArea = new Map(); for (const d of docs) { const k = areaName(d); if (!byArea.has(k)) byArea.set(k, []); byArea.get(k).push(d); }
    h += `<h4>Alle Dokumente ${year}</h4><table class="rt"><tbody>${[...byArea.entries()].map(([k, l]) => `<tr class="grp"><td colspan="3">${k}</td></tr>` + l.map((d) => tr([fmtDate(d.date) || '–', esc(d.title), R(d.amount != null ? eur(d.amount) : '')])).join('')).join('')}</tbody></table>`;
  } else h += `<div class="empty" style="margin-top:14px">Für ${year} sind in diesem Bereich keine Dokumente abgelegt.</div>`;
  h += `<p class="rnote">Beträge laut Erfassung in der App. Vertragskosten anteilig nach Laufzeit im Jahr (gerundet auf Monate).</p></div>`;
  return h;
}
function viewReport(year, scope) {
  if (!year) year = new Date().getFullYear() - 1;
  const sc = reportScope(scope);
  return topbar(`Übersicht ${year}`, { sub: sc ? sc.name : '', actions: `<button class="iconbtn" data-act="print" aria-label="PDF">${icon('download')}</button>` }) +
    `<div class="section"><div class="hscroll noprint" style="margin-bottom:12px">${[year + 1, year, year - 1, year - 2].filter((y) => y <= new Date().getFullYear()).map((y) => `<a class="chip ${y === year ? 'on' : ''}" href="#/report/${y}${scope ? '/' + scope : ''}">${y}</a>`).join('')}</div>
    ${buildReport(year, scope)}
    <div class="actions noprint"><button class="btn soft" data-act="print">${icon('download')}Als PDF speichern / drucken</button><button class="btn" data-act="snapNow" data-y="${year}" data-s="${scope || ''}">${icon('archive')}Stand archivieren</button></div></div>`;
}
async function viewReports() {
  const snaps = (await DB.all('reports')).sort((a, b) => b.created - a.created);
  const years = [...new Set(S.docs.map(docYear).filter(Boolean))].sort((a, b) => b - a);
  return topbar('Jahresübersichten') + `<div class="section"><div class="sec-h"><span>Aktuell berechnet</span></div>
    <div class="card">${years.map((y) => `<a class="row tap" href="#/report/${y}"><div class="ics">${icon('chart')}</div><div class="rt"><div class="rn">Jahresübersicht ${y}</div><div class="rs">${S.docs.filter((d) => docYear(d) === y).length} Dokumente · alle Bereiche</div></div>${icon('chevR', 'chev')}</a>`).join('') || '<div class="empty">Noch keine Dokumente mit Jahr</div>'}</div>
    <div class="sec-h"><span>Archiviert</span></div>
    <div class="card">${snaps.map((s) => `<a class="row tap" href="#/snap/${s.id}"><div class="ics">${icon('archive')}</div><div class="rt"><div class="rn">${esc(s.title)}</div><div class="rs">${s.auto ? 'automatisch zum Jahreswechsel' : 'manuell'} · ${new Date(s.created).toLocaleDateString('de-DE')}</div></div>${icon('chevR', 'chev')}</a>`).join('') || '<div class="empty">Zum Jahreswechsel wird die Übersicht des Vorjahres automatisch archiviert.</div>'}</div></div>`;
}
async function viewSnapshot(id) {
  const s = await DB.get('reports', id); if (!s) return notFound();
  return topbar(s.title, { sub: 'Archiviert ' + new Date(s.created).toLocaleDateString('de-DE'), actions: `<button class="iconbtn" data-act="print">${icon('download')}</button><button class="iconbtn" data-act="delSnap" data-id="${s.id}">${icon('trash')}</button>` }) + `<div class="section">${s.html}</div>`;
}
async function snapshot(year, scope, auto) {
  const sc = reportScope(scope);
  const rec = { id: auto ? 'auto-' + year : uid(), year, scope: scope || '', title: `Jahresübersicht ${year}${scope ? ' – ' + (sc ? sc.name : '') : ''}`, html: buildReport(year, scope), created: Date.now(), auto: !!auto };
  await DB.put('reports', rec); return rec;
}
async function autoYearEnd() {
  const y = new Date().getFullYear() - 1;
  if (!S.docs.some((d) => docYear(d) === y)) return;
  if (await DB.get('reports', 'auto-' + y)) return;
  await snapshot(y, null, true);
  toast(`Jahresübersicht ${y} wurde erstellt`, { label: 'Ansehen', fn: () => go('#/report/' + y) });
}

/* =========================================================================
   Einstellungen, Backup
   ========================================================================= */
function viewSettings() {
  const lb = S.settings.lastBackup;
  const th = S.settings.theme || 'dark';
  return topbar('Mehr', { back: false }) + `<div class="section">
  <div class="sec-h"><span>Lebenssituation</span></div>
  <div class="card"><button class="row tap" data-act="profile"><div class="ics">${icon('user')}</div><div class="rt"><div class="rn">${esc(profileLabel(S.structure.profiles) || 'Nicht festgelegt')}</div><div class="rs">Passt Bereiche an · alte Dokumente bleiben im Archiv</div></div>${icon('edit', 'chev')}</button></div>
  <div class="sec-h"><span>Darstellung</span></div>
  <div class="card pad"><div class="seg" style="margin:0">${[['dark', 'Dunkel'], ['light', 'Hell'], ['system', 'Wie System']].map(([k, l]) => `<button class="${k === th ? 'on' : ''}" data-act="theme" data-v="${k}">${l}</button>`).join('')}</div></div>
  <div class="sec-h"><span>Datensicherung</span></div>
  <div class="card pad"><div style="display:flex;gap:12px;align-items:center"><div class="ics">${icon('archive')}</div><div style="flex:1"><b>Backup</b><div class="small muted">${lb ? 'Letztes Backup: ' + fmtDate(lb) : 'Noch kein Backup erstellt'} · ${S.docs.length} Dokumente</div></div></div>
    <p class="small muted" style="margin:12px 0">Alle Daten liegen nur auf diesem Handy. Das Backup ist eine ZIP-Datei mit allen Dokumenten und Angaben – am besten in Google Drive ablegen.</p>
    <div class="actions"><button class="btn primary" data-act="backup">${icon('download')}Backup erstellen</button><button class="btn" data-act="restore">${icon('upload')}Wiederherstellen</button></div>
    <div style="height:14px"></div>${fld('Erinnerung an Backup', `<select class="inp" id="setBackupDays">${[[7, 'nach 7 Tagen'], [14, 'nach 14 Tagen'], [30, 'nach 30 Tagen'], [0, 'nie']].map(([v, l]) => `<option value="${v}" ${(S.settings.backupDays ?? 14) === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}</div>
  <div class="sec-h"><span>Ordnung</span></div>
  <div class="card">
    <a class="row tap" href="#/structure"><div class="ics">${icon('folder')}</div><div class="rt"><div class="rn">Bereiche & Unterpunkte</div><div class="rs">Anlegen, umbenennen, sortieren, löschen</div></div>${icon('chevR', 'chev')}</a>
    <a class="row tap" href="#/sugg"><div class="ics">${icon('list')}</div><div class="rt"><div class="rn">Gemerkte Vorschläge</div><div class="rs">Titel, Absender, Nummern, Schlagwörter</div></div>${icon('chevR', 'chev')}</a>
    <a class="row tap" href="#/reports"><div class="ics">${icon('chart')}</div><div class="rt"><div class="rn">Jahresübersichten</div><div class="rs">Berechnet und archiviert</div></div>${icon('chevR', 'chev')}</a>
    <a class="row tap" href="#/vertraege"><div class="ics">${icon('contract')}</div><div class="rt"><div class="rn">Verträge</div><div class="rs">Kosten und Kündigungsfristen</div></div>${icon('chevR', 'chev')}</a>
    <a class="row tap" href="#/open"><div class="ics">${icon('euro')}</div><div class="rt"><div class="rn">Offene Posten</div><div class="rs">Zahlungen, Erstattungen, Gutschriften</div></div>${icon('chevR', 'chev')}</a>
    <a class="row tap" href="#/trash"><div class="ics">${icon('trash')}</div><div class="rt"><div class="rn">Papierkorb</div><div class="rs">${S.trash.length ? S.trash.length + ' Dokument' + (S.trash.length === 1 ? '' : 'e') + ' · ' : ''}${TRASH_DAYS} Tage wiederherstellbar</div></div>${icon('chevR', 'chev')}</a>
  </div>
  <div class="sec-h"><span>Texterkennung</span></div>
  <div class="card pad">
    <label class="toggle"><span class="tl">Text automatisch erkennen<small>Für Suche und automatisches Ausfüllen. Läuft komplett auf dem Handy.</small></span><span class="sw"><input type="checkbox" id="setOcr" ${S.settings.ocr !== false ? 'checked' : ''}><i></i></span></label>
    <button class="btn sm" data-act="prepOcr">${icon('download')}Für Offline-Nutzung vorbereiten</button> <span class="small muted" id="ocrprep">${S.settings.vendorCached ? 'bereit' : ''}</span>
  </div>
  <div class="sec-h"><span>Speicher</span></div>
  <div class="card pad"><div id="storinfo" class="small muted">Wird ermittelt …</div></div>
  <div class="sec-h"><span>App</span></div>
  <div class="card pad"><div class="small muted">Sammelmappe ${VERSION}${isPreview ? ' · Vorschau' : ''}. Keine Cloud, kein Konto: Dokumente, Angaben und erkannter Text werden ausschließlich im Speicher dieses Browsers/Handys abgelegt.</div>
    <div class="actions"><button class="btn sm danger" data-act="wipe">${icon('trash')}Alle Daten löschen</button></div></div>
  </div>`;
}
async function mountSettings() {
  $('#setOcr').onchange = (e) => { S.settings.ocr = e.target.checked; saveSettings(); toast(e.target.checked ? 'Texterkennung an' : 'Texterkennung aus'); if (e.target.checked) resumePendingOcr(); };
  $('#setBackupDays').onchange = (e) => { S.settings.backupDays = +e.target.value; saveSettings(); };
  const el = $('#storinfo');
  try {
    const est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null;
    const per = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : null;
    if (per != null) { S.settings.persisted = per; saveSettings(); }
    const mb = (b) => (b / 1048576).toFixed(1).replace('.', ',') + ' MB';
    el.innerHTML = `${est ? `Belegt: <b>${mb(est.usage || 0)}</b> von verfügbar ca. ${mb(est.quota || 0)}<br>` : ''}Dauerhafter Speicher: <b>${per ? 'ja (geschützt)' : 'nein'}</b>${per ? '' : '<br>Tipp: App über Chrome-Menü „App installieren“ auf den Startbildschirm legen – dann löscht das System die Daten nicht automatisch.'}`;
  } catch { el.textContent = 'Nicht verfügbar'; }
}
const VENDOR = ['tesseract.min.js', 'worker.min.js', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-lstm.wasm.js', 'deu.traineddata.gz', 'pdf.min.mjs', 'pdf.worker.min.mjs'];
async function prepOffline(silent) {
  const el = $('#ocrprep');
  try {
    if (el) el.textContent = 'lädt …';
    await Promise.all(VENDOR.map((f) => fetch(f).then((r) => { if (!r.ok) throw new Error(f); return r.blob(); })));
    if (!silent && !OCRQ.busy) { const w = await ocrWorker(); if (!OCRQ.busy && !OCRQ.q.length) { await w.terminate(); ocrWorkerP = null; } }
    S.settings.vendorCached = true; saveSettings();
    if (el) el.textContent = 'bereit'; if (!silent) toast('Texterkennung offline bereit');
  } catch (e) { if (el) el.textContent = 'fehlgeschlagen'; if (!silent) toast('Laden fehlgeschlagen – Internetverbindung prüfen'); }
}
function viewTrash() {
  const list = [...S.trash].sort((a, b) => b.trashed - a.trashed);
  const fin = (d) => new Date(d.trashed + TRASH_DAYS * 86400000).toLocaleDateString('de-DE');
  return topbar('Papierkorb', { fallback: '#/settings', actions: list.length ? `<button class="iconbtn" data-act="emptyTrash" aria-label="Leeren">${icon('trash')}</button>` : '' }) +
    `<div class="section"><p class="small muted">Gelöschte und automatisch aussortierte Dokumente bleiben hier ${TRASH_DAYS} Tage. Danach werden sie endgültig entfernt.</p>
    ${list.length ? `<div class="card">${list.map((d) => `<div class="doc"><div class="thumb">${d.files && d.files[0] ? `<img data-thumb="${d.files[0]}" alt="">` : icon('file')}</div>
      <div class="dmain"><div class="dtitle">${esc(d.title || 'Ohne Titel')}</div><div class="dmeta">${d.trashAuto ? 'automatisch aussortiert' : 'gelöscht'} · endgültig am ${fin(d)}</div></div>
      <button class="btn sm soft" data-act="restoreDoc" data-id="${d.id}">${icon('rotate')}Zurück</button></div>`).join('')}</div>` : `<div class="card"><div class="empty">${icon('trash')}Der Papierkorb ist leer</div></div>`}</div>`;
}
function viewSugg() {
  const keys = Object.keys(S.sugg).filter((k) => Object.keys(S.sugg[k] || {}).length);
  return topbar('Gemerkte Vorschläge', { fallback: '#/settings' }) + `<div class="section"><p class="small muted">Alles, was du in Felder einträgst, wird hier gemerkt und beim nächsten Mal als Vorschlag angeboten. Einträge mit × entfernen.</p>
  ${keys.length ? keys.map((k) => `<div class="sec-h"><span>${esc(SUGG_LABEL[k] || k.replace(/^cf:/, ''))}</span></div><div class="card pad"><div class="tags">${Object.entries(S.sugg[k]).sort((a, b) => b[1] - a[1]).map(([v, n]) => `<span class="tg">${esc(v)} <span class="small muted">${n}×</span><button data-act="rmSugg" data-k="${esc(k)}" data-v="${esc(v)}">${icon('x')}</button></span>`).join('')}</div></div>`).join('') : `<div class="card"><div class="empty">${icon('list')}Noch nichts gemerkt</div></div>`}</div>`;
}

/* ZIP (ohne externe Bibliothek) */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
async function buildZip(entries, onProg) {
  const enc = new TextEncoder(); const parts = []; const central = []; let off = 0; const now = new Date();
  const dt = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xFFFF, dd = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i]; const bytes = typeof e.data === 'string' ? enc.encode(e.data) : new Uint8Array(await e.data.arrayBuffer());
    const crc = crc32(bytes); const nb = enc.encode(e.name);
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, dt, true); lh.setUint16(12, dd, true);
    lh.setUint32(14, crc, true); lh.setUint32(18, bytes.length, true); lh.setUint32(22, bytes.length, true); lh.setUint16(26, nb.length, true); lh.setUint16(28, 0, true);
    parts.push(lh.buffer, nb, typeof e.data === 'string' ? bytes : e.data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, dt, true); ch.setUint16(14, dd, true);
    ch.setUint32(16, crc, true); ch.setUint32(20, bytes.length, true); ch.setUint32(24, bytes.length, true); ch.setUint16(28, nb.length, true); ch.setUint32(42, off, true);
    central.push(ch.buffer, nb); off += 30 + nb.length + bytes.length;
    if (onProg) onProg(i + 1, entries.length);
  }
  const cds = central.reduce((s, b) => s + b.byteLength, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true); end.setUint32(12, cds, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...central, end.buffer], { type: 'application/zip' });
}
async function readZip(blob) {
  const size = blob.size, tl = Math.min(size, 65557); const tail = new DataView(await blob.slice(size - tl).arrayBuffer());
  let eo = -1; for (let i = tl - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { eo = i; break; }
  if (eo < 0) throw new Error('Keine gültige ZIP-Datei');
  const cnt = tail.getUint16(eo + 10, true), cs = tail.getUint32(eo + 12, true), co = tail.getUint32(eo + 16, true);
  const cd = new DataView(await blob.slice(co, co + cs).arrayBuffer()); const dec = new TextDecoder(); const map = new Map(); let p = 0;
  for (let i = 0; i < cnt; i++) {
    const method = cd.getUint16(p + 10, true), csz = cd.getUint32(p + 20, true), nl = cd.getUint16(p + 28, true), xl = cd.getUint16(p + 30, true), cl = cd.getUint16(p + 32, true), lho = cd.getUint32(p + 42, true);
    map.set(dec.decode(new Uint8Array(cd.buffer, cd.byteOffset + p + 46, nl)), { method, csz, lho }); p += 46 + nl + xl + cl;
  }
  return {
    has: (n) => map.has(n),
    async get(n, type = '') {
      const e = map.get(n); if (!e) return null;
      const lh = new DataView(await blob.slice(e.lho, e.lho + 30).arrayBuffer()); const st = e.lho + 30 + lh.getUint16(26, true) + lh.getUint16(28, true);
      const raw = blob.slice(st, st + e.csz);
      if (e.method === 0) return new Blob([raw], { type });
      if (e.method === 8) return new Blob([await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()], { type });
      throw new Error('ZIP-Format nicht unterstützt');
    },
  };
}
async function makeBackup() {
  busy('Backup wird erstellt …');
  try {
    const files = await DB.all('files'); const reports = await DB.all('reports');
    const ext = (f) => fileExt(f);
    const meta = { app: 'sammelmappe', version: VERSION, exported: new Date().toISOString(), structure: S.structure, docs: [...S.docs, ...S.trash].map(({ _hay, ...d }) => d), sugg: S.sugg,
      settings: { backupDays: S.settings.backupDays, ocr: S.settings.ocr, theme: S.settings.theme }, reports, learn: S.learn,
      files: files.map((f) => ({ id: f.id, docId: f.docId, type: f.type, name: f.name, pages: f.pages, ocr: f.ocr, blob: `dateien/${f.id}.${ext(f)}`, thumb: f.thumb ? `vorschau/${f.id}.jpg` : null })) };
    const entries = [{ name: 'sammelmappe.json', data: JSON.stringify(meta) }];
    for (const f of files) { entries.push({ name: `dateien/${f.id}.${ext(f)}`, data: f.blob }); if (f.thumb) entries.push({ name: `vorschau/${f.id}.jpg`, data: f.thumb }); }
    const zip = await buildZip(entries, (i, n) => busy(`Backup wird erstellt … ${Math.round(i / n * 100)} %`));
    busy(null);
    const name = `Sammelmappe-Backup-${today()}.zip`; const file = new File([zip], name, { type: 'application/zip' });
    const mb = (zip.size / 1048576).toFixed(1).replace('.', ',');
    const sh = openSheet(`<h2>Backup bereit</h2><p>${esc(name)} · ${mb} MB<br>Speichere es außerhalb des Handys, z. B. in Google Drive.</p>
      ${navigator.canShare && navigator.canShare({ files: [file] }) ? `<button class="opt" data-x="share"><div class="ics">${icon('share')}</div><div><b>Teilen / in Google Drive speichern</b><small>Öffnet das Android-Teilen-Menü</small></div></button>` : ''}
      <button class="opt" data-x="dl"><div class="ics">${icon('download')}</div><div><b>Herunterladen</b><small>Landet im Ordner „Downloads“</small></div></button>`);
    const done = () => { S.settings.lastBackup = today(); S.settings.changes = 0; saveSettings(); closeSheet(true); toast('Backup erstellt'); if (location.hash.startsWith('#/settings') || location.hash === '#/' || !location.hash) render(); };
    const sb = $('[data-x="share"]', sh); if (sb) sb.onclick = async () => { try { await navigator.share({ files: [file], title: name }); done(); } catch (e) { if (e.name !== 'AbortError') toast('Teilen nicht möglich – bitte „Herunterladen“ nutzen'); } };
    $('[data-x="dl"]', sh).onclick = () => { const u = URL.createObjectURL(zip); const a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); done(); };
  } catch (e) { busy(null); console.error(e); toast('Backup fehlgeschlagen: ' + e.message); }
}
async function restoreBackup(file) {
  try {
    busy('Backup wird gelesen …');
    const z = await readZip(file);
    if (!z.has('sammelmappe.json')) throw new Error('Kein Sammelmappe-Backup');
    const meta = JSON.parse(await (await z.get('sammelmappe.json')).text());
    busy(null);
    if (!(await uiConfirm('Backup wiederherstellen?', `Backup vom ${new Date(meta.exported).toLocaleDateString('de-DE')} mit ${meta.docs.filter((d) => !d.trashed).length} Dokumenten. <b>Alle aktuellen Daten auf diesem Gerät werden ersetzt.</b>`, 'Wiederherstellen', true))) return;
    busy('Wird wiederhergestellt …');
    for (const s of ['docs', 'files', 'reports']) await DB.clear(s);
    let i = 0;
    for (const f of meta.files) {
      const blob = await z.get(f.blob, f.type); const thumb = f.thumb ? await z.get(f.thumb, 'image/jpeg') : null;
      await DB.put('files', { id: f.id, docId: f.docId, type: f.type, name: f.name, pages: f.pages, ocr: f.ocr ?? null, blob, thumb });
      if (++i % 5 === 0) busy(`Wird wiederhergestellt … ${Math.round(i / meta.files.length * 100)} %`);
    }
    for (const d of meta.docs) await DB.put('docs', d);
    for (const r of meta.reports || []) await DB.put('reports', r);
    S.structure = meta.structure; S.sugg = meta.sugg || {}; S.docs = meta.docs.filter((d) => !d.trashed); S.trash = meta.docs.filter((d) => d.trashed); S.learn = meta.learn || { s: {}, w: {}, n: {} }; await DB.put('kv', S.learn, 'learn');
    Object.assign(S.settings, meta.settings || {}, { lastBackup: today(), changes: 0 });
    await saveStructure(); await saveSugg(); await saveSettings(); applyTheme();
    thumbURL.forEach((u) => URL.revokeObjectURL(u)); thumbURL.clear();
    busy(null); toast(`${S.docs.length} Dokumente wiederhergestellt`); requestPersist(); go('#/', true); render();
  } catch (e) { busy(null); console.error(e); toast('Wiederherstellen fehlgeschlagen: ' + e.message); }
}

/* =========================================================================
   Struktur bearbeiten
   ========================================================================= */
function viewStructure() {
  const mv = (act, attrs, i, n) => `${i > 0 ? `<button class="iconbtn ghost" data-act="${act}" ${attrs} data-d="-1" aria-label="Nach oben">${icon('up')}</button>` : ''}${i < n - 1 ? `<button class="iconbtn ghost" data-act="${act}" ${attrs} data-d="1" aria-label="Nach unten">${icon('down')}</button>` : ''}`;
  return topbar('Bereiche anpassen', { fallback: '#/settings' }) + `<div class="section"><p class="small muted">Hauptbereiche erscheinen auf der Startseite. Darin liegen Bereiche (z. B. Finanzamt) mit Jahresordnern und Unterpunkten. Alles lässt sich umbenennen, verschieben, löschen oder neu anlegen.</p>
  ${groups().map((g, gi) => `<div class="card" style="${cvars(g.color)}">
    <div class="row" style="background:var(--c-bg)"><div class="ics" style="background:var(--gi)">${icon(g.icon)}</div><div class="rt"><div class="rn">${esc(g.name)}</div><div class="rs">Hauptbereich · ${g.areas.length} Bereich${g.areas.length === 1 ? '' : 'e'}</div></div>
      ${mv('moveGroup', `data-g="${g.id}"`, gi, groups().length)}<button class="iconbtn ghost" data-act="editGroup" data-g="${g.id}" aria-label="Bearbeiten">${icon('edit')}</button></div>
    ${g.areas.map((a, ai) => `<div class="row"><div class="ics">${icon(a.icon)}</div><a class="rt" href="#/structure/a/${a.id}"><div class="rn">${esc(a.name)}</div><div class="rs">${a.archived ? 'Archiv · ' : ''}${a.subs.length} Unterpunkte · ${a.useYears ? 'mit Jahresordnern' : 'ohne Jahre'} · ${docsOfArea(a.id).length} Dok.</div></a>
      ${mv('moveArea', `data-g="${g.id}" data-a="${a.id}"`, ai, g.areas.length)}<a class="iconbtn ghost" href="#/structure/a/${a.id}" aria-label="Bearbeiten">${icon('chevR')}</a></div>`).join('')}
    <button class="row" data-act="addArea" data-g="${g.id}" style="color:var(--accent);font-weight:650">${icon('plus')}Bereich hinzufügen</button></div>`).join('')}
  <button class="addcard" data-act="addGroup">${icon('plus')}Hauptbereich hinzufügen</button>
  <button class="btn sm" data-act="resetStructure" style="margin-top:6px">${icon('rotate')}Vorlagen wiederherstellen</button></div>`;
}
function viewAreaEditor(aid) {
  const ar = areaById(aid); if (!ar) return notFound();
  const { area: a, group: g } = ar;
  return topbar(a.name, { sub: 'Bereich bearbeiten', fallback: '#/structure', ic: a.icon, col: g.color }) + `<div class="section" style="${cvars(g.color)}">
  <div class="card"><button class="row tap" data-act="editArea" data-a="${a.id}"><div class="ics">${icon(a.icon)}</div><div class="rt"><div class="rn">${esc(a.name)}</div><div class="rs">Name, Symbol, Hauptbereich, Jahresordner, ${a.retainMonths ? 'aussortieren nach ' + a.retainMonths + ' Monaten' : 'nie aussortieren'}</div></div>${icon('edit', 'chev')}</button>
  <button class="row tap" data-act="editKw" data-a="${a.id}"><div class="ics">${icon('sparkle')}</div><div class="rt"><div class="rn">Automatische Erkennung</div><div class="rs">${a.keywords.length} Erkennungswörter · ${a.senders.length} Absender-Vorschläge</div></div>${icon('edit', 'chev')}</button></div>
  <div class="sec-h"><span>Unterpunkte</span><button data-act="addSub" data-a="${a.id}">+ Neu</button></div>
  <div class="card">${a.subs.map((s, i) => `<div class="row"><div class="ics">${icon('folder')}</div><div class="rt"><div class="rn">${esc(s.name)}</div><div class="rs">${docsOfArea(a.id).filter((d) => d.subId === s.id).length} Dok.${s.keywords.length ? ' · ' + esc(s.keywords.slice(0, 3).join(', ')) + (s.keywords.length > 3 ? ' …' : '') : ''}</div></div>
    ${i > 0 ? `<button class="iconbtn ghost" data-act="moveSub" data-a="${a.id}" data-s="${s.id}" data-d="-1">${icon('up')}</button>` : ''}<button class="iconbtn ghost" data-act="editSub" data-a="${a.id}" data-s="${s.id}">${icon('edit')}</button></div>`).join('') || '<div class="empty">Keine Unterpunkte</div>'}</div>
  <div class="sec-h"><span>Eigene Felder</span><button data-act="addField" data-a="${a.id}">+ Neu</button></div>
  <div class="card">${(a.fields || []).map((cf, i) => `<div class="row"><div class="ics">${icon(cf.type === 'date' ? 'calendar' : 'text')}</div><div class="rt"><div class="rn">${esc(cf.name)}</div><div class="rs">${cf.type === 'date' ? 'Datum (erscheint unter Fristen)' : cf.type === 'number' ? 'Zahl' : 'Text'}</div></div><button class="iconbtn ghost" data-act="rmField" data-a="${a.id}" data-i="${i}">${icon('trash')}</button></div>`).join('') || '<div class="empty" style="padding:14px">Zusätzliche Felder für diesen Bereich, z. B. „Kennzeichen“ oder „Garantie bis“.</div>'}</div>
  <button class="btn danger block" data-act="delArea" data-a="${a.id}" style="margin-top:10px">${icon('trash')}Bereich löschen</button></div>`;
}

/* =========================================================================
   Kalender-Link
   ========================================================================= */
function calendarLink(title, date, details, time) {
  const dates = time ? `${utcStamp(date, time)}/${utcStamp(date, time, 60)}` : `${date.replace(/-/g, '')}/${addDays(date, 1).replace(/-/g, '')}`;
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${dates}&details=${encodeURIComponent(details || 'Erinnerung aus der Sammelmappe')}`;
}

/* =========================================================================
   Erfassen (Kamera / Datei)
   ========================================================================= */
let captureCtx = {};
function openCapture(ctx = {}) {
  captureCtx = ctx;
  const hasDraft = F && !F.id && (F.pages.length || F.f.title);
  const sh = openSheet(`<h2>Dokument hinzufügen</h2>
    ${hasDraft ? `<button class="opt" data-x="cont"><div class="ics" style="--c-bg:var(--warn-bg);--c-fg:var(--warn)">${icon('edit')}</div><div><b>Begonnenen Eintrag fortsetzen</b><small>${F.pages.length} Seite(n)</small></div></button>` : ''}
    <button class="opt" data-x="cam"><div class="ics">${icon('camera')}</div><div><b>Foto aufnehmen</b><small>Mehrere Seiten möglich · Fotos bleiben nur in der App</small></div></button>
    <button class="opt" data-x="file"><div class="ics" style="${cvars('mint')}">${icon('image')}</div><div><b>Aus der Galerie</b><small>Vorhandene Bilder, auch mehrere</small></div></button>
    <button class="opt" data-x="any"><div class="ics" style="${cvars('blue')}">${icon('upload')}</div><div><b>Aus Dateien</b><small>PDF, Word, Excel, Bilder … vom Handy</small></div></button>
    <button class="opt" data-x="none"><div class="ics" style="${cvars('peach')}">${icon('edit')}</div><div><b>Nur Angaben erfassen</b><small>Ohne Bild, z. B. für einen Vertrag</small></div></button>`);
  const c = $('[data-x="cont"]', sh); if (c) c.onclick = () => { closeSheet(true); go('#/new'); };
  $('[data-x="cam"]', sh).onclick = () => { closeSheet(true); pickTarget = 'new'; openCamera(); };
  $('[data-x="file"]', sh).onclick = () => { closeSheet(true); pickTarget = 'new'; $('#inFile').click(); };
  $('[data-x="any"]', sh).onclick = () => { closeSheet(true); pickTarget = 'new'; $('#inAny').click(); };
  $('[data-x="none"]', sh).onclick = () => { closeSheet(true); startDraft(captureCtx); go('#/new'); };
}
let pickTarget = 'new';
/* Eigene Kamera: Fotos gehen direkt in die App, nicht in die Galerie */
async function openCamera() {
  const target = pickTarget, ctx = captureCtx;
  if (isPreview || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { $('#inCam').click(); return; }
  const v = document.createElement('div'); v.className = 'cam';
  v.innerHTML = `<video playsinline muted autoplay></video><div class="frame"></div><div class="flash"></div>
    <div class="cam-top"><button class="cbtn" data-c="x" aria-label="Schließen">${icon('x')}</button><span class="small" data-c="cnt"></span><button class="cbtn" data-c="torch" aria-label="Licht">${icon('zap')}</button></div>
    <div class="hint">Brief im Rahmen ausrichten · mehrere Seiten nacheinander</div>
    <div class="cam-bot"><button class="shots" data-c="shots" style="visibility:hidden" aria-label="Aufnahmen"><img alt=""><b>0</b></button><button class="shutter" data-c="snap" aria-label="Aufnehmen"></button><button class="done" data-c="done" style="visibility:hidden">Fertig</button></div>`;
  document.body.appendChild(v);
  const video = $('video', v); const shots = []; let stream = null, track = null, ic = null, torch = false, closed = false, busySnap = false; const urls = [];
  const cleanup = () => { closed = true; if (stream) stream.getTracks().forEach((t) => t.stop()); urls.forEach((u) => URL.revokeObjectURL(u)); v.remove(); window.removeEventListener('popstate', onPop); };
  const finish = (keep, fromPop) => {
    if (closed) return; cleanup(); if (!fromPop) history.back();
    if (keep && shots.length) { pickTarget = target; captureCtx = ctx; setTimeout(() => handlePicked(shots), fromPop ? 0 : 120); }
  };
  const onPop = () => finish(true, true);
  history.pushState({ cam: 1 }, ''); window.addEventListener('popstate', onPop);
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } } });
  } catch (e) {
    console.warn('Kamera', e); finish(false);
    const sh = openSheet(`<h2>Kamera nicht verfügbar</h2><p>Die App hat keinen Zugriff auf die Kamera (Berechtigung abgelehnt?). Du kannst die Kamera-Berechtigung in den Chrome-Website-Einstellungen erlauben oder die System-Kamera verwenden.</p>
      <button class="btn primary block" data-x="sys">${icon('camera')}System-Kamera öffnen</button>`);
    $('[data-x="sys"]', sh).onclick = () => { closeSheet(true); pickTarget = target; captureCtx = ctx; $('#inCam').click(); };
    return;
  }
  if (closed) { stream.getTracks().forEach((t) => t.stop()); return; }
  video.srcObject = stream; track = stream.getVideoTracks()[0];
  try { if ('ImageCapture' in window) ic = new ImageCapture(track); } catch { ic = null; }
  const caps = track.getCapabilities ? track.getCapabilities() : {};
  if (!caps.torch) $('[data-c="torch"]', v).style.visibility = 'hidden';
  const upd = () => {
    const n = shots.length; $('[data-c="shots"]', v).style.visibility = n ? 'visible' : 'hidden'; $('[data-c="done"]', v).style.visibility = n ? 'visible' : 'hidden';
    $('[data-c="cnt"]', v).textContent = n ? `${n} Seite${n === 1 ? '' : 'n'}` : '';
    if (n) { const u = URL.createObjectURL(shots[n - 1]); urls.push(u); $('[data-c="shots"] img', v).src = u; $('[data-c="shots"] b', v).textContent = n; }
  };
  const grabFrame = () => { const c = document.createElement('canvas'); c.width = video.videoWidth; c.height = video.videoHeight; c.getContext('2d').drawImage(video, 0, 0); return canvasBlob(c, 'image/jpeg', 0.92); };
  const snap = async () => {
    if (busySnap || !video.videoWidth) return; busySnap = true;
    const fl = $('.flash', v); fl.style.opacity = '.75'; setTimeout(() => { fl.style.opacity = '0'; }, 110);
    let blob = null;
    if (ic) {
      try { blob = await Promise.race([ic.takePhoto(), sleep(4000).then(() => null)]); } catch { blob = null; }
      if (blob) { // Ausrichtung an die Vorschau anpassen
        try {
          const bmp = await createImageBitmap(blob);
          if ((video.videoHeight > video.videoWidth) !== (bmp.height > bmp.width)) {
            const c = document.createElement('canvas'); c.width = bmp.height; c.height = bmp.width; const x = c.getContext('2d');
            x.translate(c.width / 2, c.height / 2); x.rotate(Math.PI / 2); x.drawImage(bmp, -bmp.width / 2, -bmp.height / 2); blob = await canvasBlob(c, 'image/jpeg', 0.92);
          }
          if (bmp.close) bmp.close();
        } catch { blob = null; }
      }
    }
    if (!blob) blob = await grabFrame();
    if (blob) { shots.push(new File([blob], `Seite-${shots.length + 1}.jpg`, { type: 'image/jpeg' })); upd(); }
    busySnap = false;
  };
  v.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-c]'); if (!b) return; const c = b.dataset.c;
    if (c === 'snap') snap();
    else if (c === 'done') finish(true);
    else if (c === 'torch') { try { torch = !torch; await track.applyConstraints({ advanced: [{ torch }] }); b.classList.toggle('on', torch); } catch { toast('Licht nicht verfügbar'); } }
    else if (c === 'x') {
      if (!shots.length) { finish(false); return; }
      if ($('.ask', v)) return;
      const ask = document.createElement('div'); ask.className = 'ask';
      ask.innerHTML = `<span>${shots.length} Aufnahme${shots.length === 1 ? '' : 'n'} verwerfen?</span><button data-c="discard">Verwerfen</button><button data-c="keep">Behalten</button>`; v.appendChild(ask);
    }
    else if (c === 'discard') finish(false);
    else if (c === 'keep') finish(true);
  });
}
async function handlePicked(files) {
  files = Array.from(files || []); if (!files.length) return;
  if (pickTarget === 'new' || !F) startDraft(captureCtx);
  busy(files.length > 1 ? `${files.length} Dateien werden vorbereitet …` : 'Wird vorbereitet …');
  for (const file of files) {
    try { const p = await ingestFile(file); F.pages.push(p); queuePageOcr(p); }
    catch (e) { console.warn(e); toast('Datei konnte nicht gelesen werden'); }
  }
  busy(null); saveDraftSoon();
  if (!isFormRoute()) go('#/new'); else rerenderForm();
}
async function consumeShare() {
  if (!/[?&]share=1/.test(location.search)) return;
  history.replaceState(null, '', location.pathname + '#/new');
  try {
    const c = await caches.open('sm-share'); const keys = await c.keys(); const files = [];
    for (const k of keys) { const r = await c.match(k); const b = await r.blob(); files.push(new File([b], decodeURIComponent(r.headers.get('x-name') || 'Dokument'), { type: b.type || r.headers.get('content-type') })); await c.delete(k); }
    if (files.length) { pickTarget = 'new'; captureCtx = {}; await handlePicked(files); }
  } catch (e) { console.warn(e); }
}

/* =========================================================================
   Aktionen (Event-Delegation)
   ========================================================================= */
const ACT = {
  back: (el) => goBack(el.dataset.fb),
  go: (el) => go(el.dataset.h),
  capture: (el) => openCapture(el.dataset.area ? { areaId: el.dataset.area, year: el.dataset.year, subId: el.dataset.sub } : routeCtx()),
  addCam: () => { pickTarget = 'add'; openCamera(); },
  addFile: () => { pickTarget = 'add'; $('#inFile').click(); },
  addAny: () => { pickTarget = 'add'; $('#inAny').click(); },
  seg: (el) => { setField(el.dataset.f, el.dataset.v, true); },
  saveForm: () => saveForm(),
  cancelForm: () => { if (F && F.id) { F = null; goBack('#/'); } else goBack('#/'); },
  discard: async () => { if (await uiConfirm('Eintrag verwerfen?', 'Fotos und Angaben dieses Entwurfs werden gelöscht.', 'Verwerfen', true)) { for (const p of F.pages) if (p.url) URL.revokeObjectURL(p.url); F = null; await clearDraft(); go('#/', true); } },
  prot: async (el) => { const p = F.pages.find((x) => x.key === el.dataset.k); if (!p) return; p.rot = ((p.rot || 0) + 90) % 360; await reprocess(p); },
  penh: async (el) => { const p = F.pages.find((x) => x.key === el.dataset.k); if (!p) return; p.enh = !p.enh; await reprocess(p); },
  pdel: (el) => { const i = F.pages.findIndex((x) => x.key === el.dataset.k); if (i < 0) return; const [p] = F.pages.splice(i, 1); if (p.url) URL.revokeObjectURL(p.url); p.gen = -1; saveDraftSoon(); rerenderForm(); },
  pleft: (el) => { const i = F.pages.findIndex((x) => x.key === el.dataset.k); if (i > 0) { [F.pages[i - 1], F.pages[i]] = [F.pages[i], F.pages[i - 1]]; saveDraftSoon(); rerenderForm(); } },
  pview: async (el) => {
    const p = F.pages.find((x) => x.key === el.dataset.k); if (!p) return;
    if (!isImg(p.type)) { const u = URL.createObjectURL(p.blob); window.open(u, '_blank'); setTimeout(() => URL.revokeObjectURL(u), 60000); return; }
    const urls = F.pages.filter((x) => isImg(x.type)).map((x) => { const u = URL.createObjectURL(x.blob); viewURLs.push(u); return u; });
    openViewer(urls, F.pages.filter((x) => isImg(x.type)).indexOf(p));
  },
  pickCand: (el) => {
    const c = (F.cands || [])[+el.dataset.i]; if (!c) return; const f = F.f;
    f.areaId = c.areaId; f.subId = c.subId || ''; F.touched.add('areaId'); F.touched.add('subId'); F.auto.delete('areaId'); F.auto.delete('subId');
    const ar = areaById(c.areaId); if (ar && ar.area.useYears && !f.year) f.year = String(f.date ? f.date.slice(0, 4) : new Date().getFullYear());
    if (!F.touched.has('title') && (!f.title || F.auto.has('title'))) { const t = suggestTitle(f); if (t) { f.title = t; F.auto.add('title'); } }
    saveDraftSoon(); rerenderForm();
  },
  addInst: () => { const l = F.f.installments; const last = l[l.length - 1]; l.push({ date: last && last.date ? addMonths(last.date, 3) : '', amount: last ? last.amount : '', paid: false }); F.touched.add('installments'); saveDraftSoon(); rerenderForm(); },
  rmInst: (el) => { F.f.installments.splice(+el.dataset.i, 1); F.touched.add('installments'); saveDraftSoon(); rerenderForm(); },
  showAppt: () => { F.showAppt = true; rerenderForm(); const e = $('[data-f="apptDate"]'); if (e) e.focus(); },
  instToggle: async (el) => { const d = S.docs.find((x) => x.id === el.dataset.id); if (!d) return; const it = d.installments[+el.dataset.i]; it.paid = !it.paid; it.paidDate = it.paid ? today() : ''; await saveDoc(d); toast(it.paid ? 'Als bezahlt markiert' : 'Wieder offen'); render(); },
  dueDone: async (el) => { const d = S.docs.find((x) => x.id === el.dataset.id); if (!d) return; d.dueDone = !d.dueDone; await saveDoc(d); toast(d.dueDone ? 'Frist erledigt' : 'Frist wieder offen'); render(); },
  rmtag: (el) => { F.f.tags.splice(+el.dataset.i, 1); saveDraftSoon(); rerenderForm(); },
  delDoc: async (el) => { if (await uiConfirm('Dokument löschen?', `Es kommt in den Papierkorb und wird nach ${TRASH_DAYS} Tagen endgültig entfernt.`, 'Löschen', true)) { const d = S.docs.find((x) => x.id === el.dataset.id); if (d) await trashDoc(d); F = null; toast('In den Papierkorb verschoben', { label: 'Rückgängig', fn: async () => { await restoreDoc(el.dataset.id); render(); } }); go('#/', true); } },
  docMenu: (el) => {
    const id = el.dataset.id;
    const sh = openSheet(`<h2>Dokument</h2>
      <button class="opt" data-x="share"><div class="ics">${icon('share')}</div><div><b>Teilen / senden</b><small>Seiten als Bild oder PDF weitergeben</small></div></button>
      <button class="opt" data-x="dl"><div class="ics">${icon('download')}</div><div><b>Herunterladen</b><small>Bilder/Dateien in den Ordner „Downloads“ speichern</small></div></button>
      <button class="opt" data-x="edit"><div class="ics">${icon('edit')}</div><div><b>Bearbeiten</b><small>Angaben, Ablage oder Seiten ändern</small></div></button>
      <button class="opt" data-x="del"><div class="ics" style="--c-bg:var(--bad-bg);--c-fg:var(--bad)">${icon('trash')}</div><div><b>Löschen</b><small>In den Papierkorb (${TRASH_DAYS} Tage wiederherstellbar)</small></div></button>`);
    $('[data-x="share"]', sh).onclick = () => { closeSheet(true); shareDoc(id); };
    $('[data-x="edit"]', sh).onclick = () => { closeSheet(true); go('#/edit/' + id); };
    $('[data-x="dl"]', sh).onclick = () => { closeSheet(true); downloadDoc(id); };
    $('[data-x="del"]', sh).onclick = async () => { closeSheet(true); if (await uiConfirm('Dokument löschen?', `Es kommt in den Papierkorb und wird nach ${TRASH_DAYS} Tagen endgültig entfernt.`, 'Löschen', true)) { const d = S.docs.find((x) => x.id === id); if (d) await trashDoc(d); toast('In den Papierkorb verschoben', { label: 'Rückgängig', fn: async () => { await restoreDoc(id); render(); } }); goBack('#/'); } };
  },
  quick: async (el) => {
    const d = S.docs.find((x) => x.id === el.dataset.id); if (!d) return; const v = el.dataset.v;
    if (v === 'teilweise') {
      const r = await uiForm({ title: 'Teilweise erstattet', fields: [{ name: 'a', label: 'Erstatteter Betrag (€)', ph: '0,00' }], ok: 'Speichern' }); if (!r) return;
      d.refunded = parseAmount(r.a);
    }
    if (v === 'erstattet' && d.refunded == null) d.refunded = d.amount;
    d.status = v; if (v === 'eingereicht') d.submitted = d.submitted || today(); else d.doneDate = today();
    await saveDoc(d); toast('Status: ' + statusLabel(d)); render();
  },
  cal: (el) => { const d = S.docs.find((x) => x.id === el.dataset.id); if (!d) return; openCal({ d, type: el.dataset.type, date: el.dataset.date, time: el.dataset.time || '', key: el.dataset.key }).then(() => { el.innerHTML = icon('check') + 'Im Kalender'; }); },
  calAll: () => openCalSheet(),
  reocr: async (el) => {
    const d = S.docs.find((x) => x.id === el.dataset.id); if (!d) return;
    if (S.settings.ocr === false) { toast('Texterkennung ist in „Mehr“ ausgeschaltet'); return; }
    for (const fid of d.files) { const r = await DB.get('files', fid); if (r) { r.ocr = null; await DB.put('files', r); } }
    d.ocrState = 'pending'; await saveDoc(d); resumePendingOcr(); render();
  },
  openfile: async (el) => { const r = await DB.get('files', el.dataset.f); if (!r) return; const u = URL.createObjectURL(r.blob); window.open(u, '_blank'); setTimeout(() => URL.revokeObjectURL(u), 60000); },
  sfilter: (el) => { searchState.f = el.dataset.v; $$('#sf .chip').forEach((c) => c.classList.toggle('on', c.dataset.v === searchState.f)); runSearch(); },
  print: () => window.print(),
  theme: (el) => { S.settings.theme = el.dataset.v; saveSettings(); applyTheme(); render(); },
  toggleProf: (el) => { const k = el.dataset.p; if (!profSel) profSel = new Set(); if (profSel.has(k)) profSel.delete(k); else profSel.add(k); const box = $('#profcards'); if (box) box.innerHTML = profileCards(profSel); const b = $('[data-act="welcomeDone"]'); if (b) b.disabled = !profSel.size; },
  welcomeDone: async () => { if (!profSel || !profSel.size) return; await applyProfiles([...profSel]); profSel = null; toast('Eingerichtet: ' + profileLabel(S.structure.profiles)); go('#/', true); render(); },
  profile: () => openProfileSheet(),
  hideInstall: () => { S.settings.hideInstall = true; saveSettings(); render(); },
  snapNow: async (el) => { await snapshot(+el.dataset.y, el.dataset.s || null, false); toast('Übersicht archiviert', { label: 'Anzeigen', fn: () => go('#/reports') }); },
  delSnap: async (el) => { if (await uiConfirm('Archivierte Übersicht löschen?', '', 'Löschen', true)) { await DB.del('reports', el.dataset.id); goBack('#/reports'); } },
  backup: () => makeBackup(),
  restore: () => $('#inZip').click(),
  prepOcr: () => prepOffline(false),
  wipe: async () => {
    if (!(await uiConfirm('Alle Daten löschen?', 'Sämtliche Dokumente, Bilder und Einstellungen werden von diesem Gerät gelöscht. Ohne Backup ist das nicht rückgängig zu machen.', 'Weiter', true))) return;
    if (!(await uiConfirm('Wirklich alles löschen?', 'Letzte Bestätigung.', 'Endgültig löschen', true))) return;
    for (const s of ['docs', 'files', 'reports', 'kv']) await DB.clear(s);
    location.hash = '#/'; location.reload();
  },
  restoreDoc: async (el) => { await restoreDoc(el.dataset.id); toast('Wiederhergestellt'); render(); },
  emptyTrash: async () => { if (!(await uiConfirm('Papierkorb leeren?', `${S.trash.length} Dokumente werden endgültig gelöscht.`, 'Endgültig löschen', true))) return; for (const d of [...S.trash]) await purgeDoc(d.id); toast('Papierkorb geleert'); render(); },
  keepDoc: async (el) => { const d = S.docs.find((x) => x.id === el.dataset.id); if (!d) return; d.keep = !d.keep; await saveDoc(d); toast(d.keep ? 'Wird dauerhaft behalten' : 'Wird automatisch aussortiert'); render(); },
  rmSugg: (el) => { const m = S.sugg[el.dataset.k]; if (m) { delete m[el.dataset.v]; saveSugg(); render(); } },
  addGroup: async () => {
    const r = await uiForm({ title: 'Neuer Hauptbereich', text: 'Erscheint als Karte auf der Startseite, z. B. „Abos“.', fields: [{ name: 'name', label: 'Name', ph: 'z. B. Abos & Mitgliedschaften' }, { name: 'icon', label: 'Symbol', type: 'icon', value: 'repeat' }, { name: 'color', label: 'Farbe', type: 'color', value: 'teal' }], ok: 'Anlegen' });
    if (!r || !r.name) return; groups().push({ id: sid(), name: r.name, icon: r.icon, color: r.color, areas: [] }); await saveStructure(); render();
  },
  editGroup: async (el) => {
    const g = groupById(el.dataset.g); if (!g) return;
    const r = await uiForm({ title: 'Hauptbereich bearbeiten', fields: [{ name: 'name', label: 'Name', value: g.name }, { name: 'icon', label: 'Symbol', type: 'icon', value: g.icon }, { name: 'color', label: 'Farbe', type: 'color', value: g.color }], danger: 'Löschen' });
    if (!r) return;
    if (r.__danger) {
      const n = S.docs.filter((d) => g.areas.some((a) => a.id === d.areaId)).length;
      if (!(await uiConfirm(`„${g.name}“ löschen?`, `${g.areas.length} Bereich${g.areas.length === 1 ? '' : 'e'} werden entfernt.${n ? ` ${n} Dokumente bleiben erhalten und landen unter „Unsortiert“.` : ''}`, 'Löschen', true))) return;
      const ids = new Set(g.areas.map((a) => a.id));
      for (const d of S.docs.filter((x) => ids.has(x.areaId))) { d.areaId = null; d.subId = null; await saveDoc(d); }
      S.structure.groups = groups().filter((x) => x.id !== g.id); await saveStructure(); go('#/', true); render(); return;
    }
    Object.assign(g, { name: r.name || g.name, icon: r.icon, color: r.color }); await saveStructure(); render();
  },
  moveGroup: async (el) => { const a = groups(); const i = a.findIndex((g) => g.id === el.dataset.g); const j = i + +el.dataset.d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; await saveStructure(); render(); },
  addArea: async (el) => { const id = await promptNewArea(el.dataset.g); if (id) render(); },
  editArea: async (el) => {
    const ar = areaById(el.dataset.a); if (!ar) return; const a = ar.area;
    const r = await uiForm({ title: 'Bereich bearbeiten', fields: [{ name: 'name', label: 'Name', value: a.name }, { name: 'group', label: 'Hauptbereich', type: 'select', options: groups().map((g) => [g.id, g.name]), value: ar.group.id },
      { name: 'useYears', label: 'Nach Jahren ordnen', type: 'check', value: a.useYears, hint: 'Aus = ein Ordner für alles (z. B. Urkunden)' },
      { name: 'archived', label: 'Archiviert', type: 'check', value: !!a.archived, hint: 'Bereich einer früheren Lebenssituation – Dokumente bleiben erhalten' },
      { name: 'retain', label: 'Automatisch aussortieren', type: 'select', value: String(a.retainMonths || 0), options: [['0', 'Nie – alles behalten'], ['3', '3 Monate nach Termin bzw. Datum'], ['6', '6 Monate nach Termin bzw. Datum'], ['12', '12 Monate nach Termin bzw. Datum'], ['24', '24 Monate nach Termin bzw. Datum']] },
      { name: 'icon', label: 'Symbol', type: 'icon', value: a.icon }] });
    if (!r) return; a.name = r.name || a.name; a.icon = r.icon; a.useYears = r.useYears; a.retainMonths = +r.retain || 0; a.archived = !!r.archived; if (a.archived && !a.archivedInfo) a.archivedInfo = `bis ${today().slice(5, 7)}/${today().slice(0, 4)}`; if (!a.archived) delete a.archivedInfo;
    if (r.group !== ar.group.id) { ar.group.areas = ar.group.areas.filter((x) => x.id !== a.id); groupById(r.group).areas.push(a); }
    await saveStructure(); render();
  },
  editKw: async (el) => {
    const ar = areaById(el.dataset.a); if (!ar) return; const a = ar.area;
    const r = await uiForm({ title: 'Automatische Erkennung', text: 'Kommen diese Wörter im erkannten Text eines Briefes vor, schlägt die App diesen Bereich vor.', fields: [
      { name: 'kw', label: 'Erkennungswörter (mit Komma getrennt)', type: 'textarea', value: a.keywords.join(', ') }, { name: 'senders', label: 'Absender-Vorschläge (mit Komma getrennt)', type: 'textarea', value: a.senders.join(', ') }] });
    if (!r) return; a.keywords = r.kw.split(',').map((x) => x.trim()).filter(Boolean); a.senders = r.senders.split(',').map((x) => x.trim()).filter(Boolean); await saveStructure(); render();
  },
  moveArea: async (el) => { const g = groupById(el.dataset.g); const a = g.areas; const i = a.findIndex((x) => x.id === el.dataset.a); const j = i + +el.dataset.d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; await saveStructure(); render(); },
  delArea: async (el) => {
    const ar = areaById(el.dataset.a); if (!ar) return; const n = docsOfArea(ar.area.id).length;
    if (!(await uiConfirm(`„${ar.area.name}“ löschen?`, n ? `${n} Dokumente bleiben erhalten und landen unter „Unsortiert“.` : 'Der Bereich ist leer.', 'Löschen', true))) return;
    for (const d of docsOfArea(ar.area.id)) { d.areaId = null; d.subId = null; await saveDoc(d); }
    ar.group.areas = ar.group.areas.filter((x) => x.id !== ar.area.id); await saveStructure(); go('#/structure', true);
  },
  addSub: async (el) => { const id = await promptNewSub(el.dataset.a); if (id) render(); },
  editSub: async (el) => {
    const ar = areaById(el.dataset.a); if (!ar) return; const s = subOf(ar.area, el.dataset.s); if (!s) return;
    const r = await uiForm({ title: 'Unterpunkt bearbeiten', fields: [{ name: 'name', label: 'Name', value: s.name }, { name: 't', label: 'Titel-Vorschlag für neue Dokumente', value: s.t || '', ph: s.name },
      { name: 'kw', label: 'Erkennungswörter (mit Komma getrennt)', type: 'textarea', value: s.keywords.join(', ') }], danger: 'Löschen' });
    if (!r) return;
    if (r.__danger) {
      const n = docsOfArea(ar.area.id).filter((d) => d.subId === s.id).length;
      if (!(await uiConfirm(`„${s.name}“ löschen?`, n ? `${n} Dokumente bleiben im Bereich (ohne Unterpunkt).` : '', 'Löschen', true))) return;
      for (const d of docsOfArea(ar.area.id).filter((x) => x.subId === s.id)) { d.subId = null; await saveDoc(d); }
      ar.area.subs = ar.area.subs.filter((x) => x.id !== s.id); await saveStructure();
      if (location.hash.includes('/s/' + s.id)) go('#/a/' + ar.area.id, true); else render(); return;
    }
    s.name = r.name || s.name; s.t = r.t; s.keywords = r.kw.split(',').map((x) => x.trim()).filter(Boolean); await saveStructure(); render();
  },
  moveSub: async (el) => { const ar = areaById(el.dataset.a); const a = ar.area.subs; const i = a.findIndex((x) => x.id === el.dataset.s); if (i > 0) { [a[i - 1], a[i]] = [a[i], a[i - 1]]; await saveStructure(); render(); } },
  addField: async (el) => {
    const ar = areaById(el.dataset.a); if (!ar) return;
    const r = await uiForm({ title: 'Eigenes Feld', text: `für „${esc(ar.area.name)}“`, fields: [{ name: 'name', label: 'Feldname', ph: 'z. B. Kennzeichen, Garantie bis' }, { name: 'type', label: 'Typ', type: 'select', options: [['text', 'Text'], ['date', 'Datum (erscheint unter Fristen)'], ['number', 'Zahl']], value: 'text' }], ok: 'Hinzufügen' });
    if (!r || !r.name) return; (ar.area.fields ||= []).push({ name: r.name, type: r.type }); await saveStructure();
    if (isFormRoute()) rerenderForm(); else render();
  },
  rmField: async (el) => { const ar = areaById(el.dataset.a); if (!ar) return; ar.area.fields.splice(+el.dataset.i, 1); await saveStructure(); render(); },
  resetStructure: async () => {
    if (!(await uiConfirm('Vorlagen wiederherstellen?', 'Fehlende Hauptbereiche, Bereiche und Unterpunkte aus der Vorlage werden ergänzt. Eigene Einträge bleiben erhalten.', 'Ergänzen'))) return;
    const seed = seedStructure();
    for (const sg of seed.groups) {
      let g = groups().find((x) => x.name === sg.name); if (!g) { groups().push(sg); continue; }
      for (const sa of sg.areas) {
        let a = null; for (const gg of groups()) for (const aa of gg.areas) if (aa.name === sa.name) a = aa;
        if (!a) { g.areas.push(sa); continue; }
        for (const ss of sa.subs) if (!a.subs.some((x) => x.name === ss.name)) a.subs.push(ss);
      }
    }
    await saveStructure(); toast('Vorlagen ergänzt'); render();
  },
};
function routeCtx() {
  const { parts } = parseRoute();
  if (parts[0] === 'a') return { areaId: parts[1], year: parts[2] === 'y' ? parts[3] : undefined, subId: parts[2] === 's' ? parts[3] : undefined };
  return {};
}
async function reprocess(p) {
  if (!isImg(p.type)) return;
  busy('Wird bearbeitet …');
  try { const r = await processImage(p.src || p.blob, p.rot, p.enh); if (p.url) URL.revokeObjectURL(p.url); Object.assign(p, { blob: r.blob, thumb: r.thumb, url: null, dirty: true }); queuePageOcr(p); }
  finally { busy(null); }
  saveDraftSoon(); rerenderForm();
}
async function downloadDoc(id) {
  const d = S.docs.find((x) => x.id === id); if (!d) return;
  const base = (d.title || 'Dokument').replace(/[^\wäöüÄÖÜß \-]/g, '').trim() || 'Dokument';
  let i = 0;
  for (const fid of d.files || []) {
    const r = await DB.get('files', fid); if (!r) continue; i++;
    const u = URL.createObjectURL(r.blob); const a = document.createElement('a'); a.href = u; a.download = `${base}${d.files.length > 1 ? ' ' + i : ''}.${fileExt(r)}`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); await sleep(400);
  }
  toast(i ? `${i} Datei${i === 1 ? '' : 'en'} heruntergeladen` : 'Keine Dateien vorhanden');
}
async function shareDoc(id) {
  const d = S.docs.find((x) => x.id === id); if (!d) return;
  const files = [];
  for (const [i, fid] of (d.files || []).entries()) {
    const r = await DB.get('files', fid); if (!r) continue;
    const base = (d.title || 'Dokument').replace(/[^\wäöüÄÖÜß \-]/g, '').trim() || 'Dokument';
    files.push(new File([r.blob], `${base}${d.files.length > 1 ? ' ' + (i + 1) : ''}.${fileExt(r)}`, { type: r.type }));
  }
  const text = [d.title, d.sender, d.date && fmtDate(d.date), d.amount != null && eur(d.amount)].filter(Boolean).join(' · ');
  try {
    if (files.length && navigator.canShare && navigator.canShare({ files })) await navigator.share({ files, title: d.title, text });
    else if (navigator.share) await navigator.share({ title: d.title, text });
    else toast('Teilen wird hier nicht unterstützt');
  } catch (e) { if (e.name !== 'AbortError') toast('Teilen nicht möglich'); }
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const fn = ACT[el.dataset.act]; if (!fn) return;
  e.preventDefault(); fn(el, e);
});
$('#inCam').addEventListener('change', (e) => { const f = e.target.files; handlePicked(f).finally(() => { e.target.value = ''; }); });
$('#inFile').addEventListener('change', (e) => { const f = e.target.files; handlePicked(f).finally(() => { e.target.value = ''; }); });
$('#inAny').addEventListener('change', (e) => { const f = e.target.files; handlePicked(f).finally(() => { e.target.value = ''; }); });
$('#inZip').addEventListener('change', (e) => { const f = e.target.files[0]; if (f) restoreBackup(f).finally(() => { e.target.value = ''; }); });

/* =========================================================================
   Start
   ========================================================================= */
async function boot() {
  if (isPreview) $('#previewbar').classList.remove('hidden');
  try { await DB.open(); }
  catch (e) { $('#app').innerHTML = `<div class="section" style="padding-top:60px"><div class="card pad"><b>Speicher nicht verfügbar</b><p class="small muted">Diese Umgebung erlaubt keinen lokalen Speicher. Bitte die App über Chrome öffnen.</p></div></div>`; return; }
  S.structure = (await DB.get('kv', 'structure')) || null;
  if (!S.structure) { S.structure = seedStructure(); await saveStructure(); }
  await migrateStructure();
  S.sugg = (await DB.get('kv', 'sugg')) || {};
  S.settings = (await DB.get('kv', 'settings')) || {};
  S.learn = (await DB.get('kv', 'learn')) || { s: {}, w: {}, n: {} };
  const allDocs = await DB.all('docs');
  S.docs = allDocs.filter((d) => !d.trashed); S.trash = allDocs.filter((d) => d.trashed);
  applyTheme();
  const dr = await DB.get('kv', 'draft');
  if (dr && !dr.id && (dr.pages.length || (dr.f && dr.f.title))) {
    F = { id: null, pages: dr.pages.map((p) => ({ ...p, key: p.key || sid() })), f: { ...emptyFields(), ...dr.f }, touched: new Set(dr.touched || []), auto: new Set(dr.auto || []), ocrAuto: !!dr.ocrAuto, cands: dr.cands || [] };
    for (const p of F.pages) if (p.ocr === undefined || p.ocr === null) queuePageOcr(p);
  }
  await consumeShare();
  render();
  autoYearEnd().catch(console.warn);
  housekeeping().catch(console.warn);
  setTimeout(() => resumePendingOcr().catch(console.warn), 1500);
  if ('serviceWorker' in navigator && !isPreview) {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW', e));
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) toast('Neue Version installiert', { label: 'Neu laden', fn: () => location.reload() }); });
  }
  if (!isPreview && S.settings.ocr !== false && !S.settings.vendorCached && navigator.onLine) setTimeout(() => prepOffline(true), 6000);
  if (navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then((p) => { S.settings.persisted = p; });
}
boot();
