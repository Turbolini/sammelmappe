/* Sammelmappe – persönliche Dokumentenablage (läuft vollständig auf dem Gerät) */
'use strict';
const VERSION = '2.6.0';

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
const eurFmt = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const eur = (n) => (n == null || n === '' || isNaN(n)) ? '' : eurFmt.format(n);
const amtStr = (n) => (n == null || isNaN(n)) ? '' : n.toFixed(2).replace('.', ',');
/* norm, parseAmount, Datums- und Feiertagsfunktionen, Fristen: siehe rules.js */

/* =========================================================================
   Symbole
   ========================================================================= */
const ICONS = {
  crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>',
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
const PRESET = [
  { name: 'Steuern & Finanzen', color: 'blue', icon: 'landmark', areas: [
    { key: 'finanzamt', rk: 'steuern', name: 'Finanzamt', icon: 'landmark', kw: 'finanzamt, steuernummer, einkommensteuer, steuerbescheid, veranlagung, elster, steuer-id, identifikationsnummer, solidaritätszuschlag, kirchensteuer',
      senders: 'Finanzamt', subs: [
        ['Steuerbescheide', 'bescheid für, einkommensteuerbescheid, bescheid über einkommensteuer, festsetzung, festgesetzt, erstattung', 'Einkommensteuerbescheid'],
        ['Steuererklärung', 'steuererklärung, übermittlungsprotokoll, elster, anlage n', 'Steuererklärung'],
        ['Vorauszahlungen', 'vorauszahlung, vorauszahlungsbescheid, einkommensteuer-vorauszahlungen, vorauszahlungen werden, festsetzung der vorauszahlungen', 'Vorauszahlungsbescheid'],
        ['Einspruch & Schriftverkehr', 'einspruch, rückfrage, anhörung, erläuterung, bitte reichen sie', 'Schreiben Finanzamt'],
        ['Belege Werbungskosten', 'arbeitsmittel, fachliteratur, fortbildung, fahrtkosten, arbeitszimmer, homeoffice', 'Beleg Werbungskosten'],
        ['Sonderausgaben & Spenden', 'zuwendungsbestätigung, spende, spendenquittung, mitgliedsbeitrag', 'Spendenquittung'],
        ['Haushaltsnahe Dienste & Handwerker', 'handwerkerleistung, haushaltsnahe, arbeitskosten, lohnanteil, § 35a', 'Handwerkerrechnung'],
      ] },
    { key: 'income-beamter', rk: 'lohn', name: 'Besoldung & Dienstherr', icon: 'briefcase', kw: 'bezügemitteilung, besoldung, bezüge, dienstherr, personalnummer, erfahrungsstufe, beamter, beamtin, ernennung, besoldungsgruppe, dienstbezüge',
      senders: 'Bezügestelle, Personalstelle, Dienststelle', subs: [
        ['Bezüge- & Lohnabrechnungen', 'bezügemitteilung, mitteilung über die bezüge, abrechnung der bezüge, gehaltsmitteilung, entgeltbescheinigung, lohnabrechnung, gehaltsabrechnung, entgeltabrechnung, verdienstabrechnung, abrechnung der brutto, gesamtbrutto, auszahlungsbetrag', 'Bezügemitteilung', true],
        ['Lohnsteuerbescheinigung', 'lohnsteuerbescheinigung, ausdruck der elektronischen lohnsteuerbescheinigung', 'Lohnsteuerbescheinigung'],
        ['Besoldungsfestsetzung & Stufen', 'erfahrungsstufe, stufenaufstieg, festsetzung, grundgehalt, besoldungsgruppe', 'Festsetzung Besoldung'],
        ['Zulagen & Familienzuschlag', 'familienzuschlag, zulage, kindergeld, familienkasse', 'Familienzuschlag'],
        ['Reisekosten & Trennungsgeld', 'reisekosten, trennungsgeld, dienstreise, umzugskosten, reisekostenabrechnung', 'Reisekostenabrechnung'],
        ['Ernennung & Personalakte', 'ernennung, ernennungsurkunde, beurteilung, versetzung, abordnung, dienstzeugnis', 'Schreiben Dienstherr'],
      ] },
    { rk: 'bank', name: 'Bank & Depot', icon: 'wallet', kw: 'kontoauszug, depot, sparkasse, volksbank, kapitalerträge, freistellungsauftrag, wertpapier, girokonto, kontostand',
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
    { key: 'health', rk: 'kv', name: 'Krankenkasse & Beihilfe', icon: 'heart', kw: 'aok, krankenkasse, krankenversicherung, versichertennummer, beihilfe, pflegeversicherung, bonusprogramm, gesundheitskarte',
      senders: 'AOK PLUS, Beihilfestelle', subs: [
        ['Beitragsbescheide', 'beitragsbescheid, beitragssatz, zusatzbeitrag, beitragsbemessung, beitrag', 'Beitragsbescheid'],
        ['Beihilfe-Bescheide', 'beihilfe, pauschale beihilfe, beihilfebescheid, beihilfeantrag', 'Beihilfebescheid', false, 'beihilfe'],
        ['Arzt- & Zahnarztrechnungen', 'arztrechnung, liquidation, zahnarzt, goä, goz, privatrechnung, igel', 'Arztrechnung'],
        ['Erstattungen & Anträge', 'erstattung, kostenübernahme, heil- und kostenplan, kostenerstattung, antrag', 'Erstattungsantrag'],
        ['Bonusprogramm', 'bonusprogramm, bonus, prämie, gesundheitskurs', 'Bonusprogramm'],
        ['Zuzahlungen & Befreiung', 'zuzahlung, befreiung, belastungsgrenze', 'Zuzahlungsbefreiung'],
        ['Mitgliedschaft & Nachweise', 'mitgliedsbescheinigung, versicherungsbescheinigung, gesundheitskarte, mitgliedschaft', 'Mitgliedsbescheinigung'],
      ] },
    { rk: 'arzt', name: 'Arzttermine', icon: 'calendar', retain: 6, appt: true, kw: 'praxis, arztpraxis, patient, patientin, sprechstunde, terminbestätigung, terminerinnerung, terminvereinbarung, dr. med, kontrolltermin, impftermin, recall, behandlungstermin, untersuchungstermin, vorsorgeuntersuchung',
      senders: '', subs: [
        ['Hausarzt', 'allgemeinmedizin, hausarzt, hausärztlich, internist, innere medizin', 'Termin Hausarzt'],
        ['Zahnarzt', 'zahnarzt, zahnarztpraxis, zahnärztlich, prophylaxe, zahnreinigung, kieferorthopäd', 'Termin Zahnarzt'],
        ['Fachärzte', 'facharzt, orthopäd, dermatolog, augenarzt, augenärzt, radiolog, kardiolog, gynäkolog, frauenarzt, urolog, neurolog, hno-', 'Termin Facharzt'],
        ['Therapie', 'physiotherapie, krankengymnastik, ergotherapie, massage, logopädie, osteopath', 'Termin Therapie'],
        ['Sonstige Termine', '', 'Termin'],
      ] },
    { key: 'altersvorsorge', rk: 'rente', name: 'Rente & Altersvorsorge', icon: 'sprout', kw: 'rentenversicherung, renteninformation, rentenauskunft, versorgungsauskunft, ruhegehalt, versorgung, riester, rürup, altersvorsorge, versicherungsverlauf',
      senders: 'Deutsche Rentenversicherung Bund, Deutsche Rentenversicherung, Versorgungsstelle', subs: [
        ['Renteninformation & Rentenauskunft', 'renteninformation, rentenauskunft', 'Renteninformation'],
        ['Versorgungsauskunft (Beamte)', 'versorgungsauskunft, ruhegehalt, ruhegehaltfähig, versorgungsbezüge', 'Versorgungsauskunft', false, 'versorgungsauskunft'],
        ['Versicherungsverlauf & Kontenklärung', 'versicherungsverlauf, kontenklärung, versicherungskonto, nachversicherung', 'Versicherungsverlauf'],
        ['Private Vorsorge', 'riester, rürup, private rentenversicherung, betriebliche altersversorgung, standmitteilung, vertragsstand', 'Standmitteilung'],
        ['Zulagen & Bescheinigungen', 'zulage, zulagenantrag, altersvorsorgezulage, bescheinigung nach § 92', 'Zulagenbescheid'],
      ] },
    { rk: 'versicherung', name: 'Versicherungen', icon: 'shield', kw: 'versicherungsschein, police, versicherungsnummer, beitragsrechnung, schadennummer, versicherungsnehmer, versicherungsbeginn',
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
    { rk: 'wohnen', name: 'Wohnen', icon: 'home', kw: 'mietvertrag, vermieter, nebenkosten, betriebskosten, wohnung, miete, hausverwaltung, heizkosten, rundfunkbeitrag',
      senders: 'Vermieter, Hausverwaltung, Stadtwerke, ARD ZDF Deutschlandradio Beitragsservice', subs: [
        ['Mietvertrag & Übergabe', 'mietvertrag, übergabeprotokoll, kaution, wohnungsgeberbestätigung', 'Mietvertrag'],
        ['Nebenkostenabrechnung', 'nebenkostenabrechnung, betriebskostenabrechnung, heizkostenabrechnung, nachzahlung, guthaben', 'Nebenkostenabrechnung'],
        ['Miete & Mieterhöhung', 'mieterhöhung, mietanpassung, indexmiete', 'Mieterhöhung'],
        ['Strom- & Gasabrechnungen', 'jahresabrechnung, verbrauchsabrechnung, kwh, abschlag, zählerstand', 'Jahresabrechnung Strom'],
        ['Rundfunkbeitrag', 'rundfunkbeitrag, beitragsservice, beitragsnummer', 'Rundfunkbeitrag'],
        ['Schriftverkehr', 'mitteilung, schreiben, ankündigung', 'Schreiben Vermieter'],
      ] },
    { rk: 'auto', name: 'Auto & Mobilität', icon: 'car', kw: 'kfz, fahrzeug, kennzeichen, zulassung, tüv, hauptuntersuchung, kraftfahrzeugsteuer, werkstatt, fahrzeugschein, tankstelle, kraftstoff, zapfsäule',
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
    { rk: 'abo', name: 'Verträge', icon: 'contract', kw: 'vertrag, vertragsnummer, laufzeit, mindestlaufzeit, kündigung, auftragsbestätigung, vertragsbestätigung, tarif',
      senders: 'Telekom, Vodafone, O2 Telefónica, 1&1, Stadtwerke', subs: [
        ['Mobilfunk', 'mobilfunk, sim, handyvertrag, rufnummer', 'Mobilfunkvertrag'],
        ['Internet & Festnetz', 'dsl, glasfaser, internet, festnetz, router', 'Internetvertrag'],
        ['Strom & Gas', 'stromliefervertrag, gasliefervertrag, energieliefervertrag, stromvertrag', 'Stromvertrag'],
        ['Mitgliedschaften', 'mitgliedschaft, verein, fitnessstudio, mitgliedsnummer', 'Mitgliedschaft'],
        ['Kündigungen', 'kündigung, kündigungsbestätigung', 'Kündigungsbestätigung'],
        ['Sonstige Verträge', '', 'Vertrag'],
      ] },
    { rk: 'kauf', name: 'Rechnungen & Garantien', icon: 'receipt', kw: 'rechnung, rechnungsnummer, rechnungsdatum, quittung, kassenbon, garantie, gewährleistung, lieferschein, bestellnummer',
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
    { rk: 'ausweise', name: 'Urkunden & Ausweise', icon: 'idcard', noYears: true, kw: 'urkunde, geburtsurkunde, personalausweis, reisepass, führerschein, meldebescheinigung, standesamt',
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
/* Betragsart je Dokumentart: erster Eintrag = Standard. Eindeutige Arten haben genau eine Möglichkeit. */
const MONEY_RULES = {
  lohn: ['credit'], gutschrift: ['credit'],
  mahnung: ['pay'], mahnbescheid: ['pay'], vollstreckung: ['pay'], inkasso: ['pay'], bussgeld: ['pay'],
  rechnung: ['pay', 'refund'], kassenbon: ['pay', 'refund'],
  abrechnung: ['pay', 'credit', 'none'], bescheid: ['none', 'pay', 'credit'], aenderung: ['none', 'pay', 'credit'], vorlaeufig: ['none', 'pay', 'credit'],
  vertrag: ['none', 'pay'], police: ['none', 'pay'], bestellung: ['pay', 'none'], termin: ['none', 'pay'], antrag: ['none', 'pay'], ticket: ['none', 'pay'], kuendigung: ['none', 'pay', 'credit'],
  bescheinigung: ['none'], ausweis: ['none'], werbung: ['none'], kontoauszug: ['none'], anhoerung: ['none'], preisaenderung: ['none'], mieterhoehung: ['none'],
};
const modeRule = (dt) => MONEY_RULES[dt] || ['none', 'pay', 'refund', 'credit'];
const modeLabel = (dt, m) => (dt === 'lohn' && m === 'credit' ? 'Einkommen' : MODE_SHORT[m]);
/* Betragsart passend zur Art setzen, wenn die aktuelle nicht möglich ist (z. B. Lohnabrechnung → Einkommen, Mahnung → Zahlung) */
function enforceMode(f, preferred) {
  const al = modeRule(f.dtype || 'dok'); if (al.includes(f.mode || 'none')) return false;
  const m = preferred && al.includes(preferred) ? preferred : al[0];
  f.mode = m; if (typeof F !== 'undefined' && F && F.auto) F.auto.add('mode');
  if (m !== 'none' && !STATUS[m].some((x) => x[0] === f.status)) f.status = m === 'credit' && f.dtype === 'lohn' ? 'erhalten' : STATUS[m][0][0];
  return true;
}
const STATUS = {
  pay: [['offen', 'Offen'], ['lastschrift', 'Wird abgebucht'], ['bezahlt', 'Bezahlt'], ['widerspruch', 'Einspruch/Widerspruch'], ['erledigt', 'Erledigt']],
  refund: [['offen', 'Noch einreichen'], ['eingereicht', 'Eingereicht'], ['teilweise', 'Teilweise erstattet'], ['erstattet', 'Erstattet'], ['abgelehnt', 'Abgelehnt']],
  credit: [['erwartet', 'Erwartet'], ['erhalten', 'Erhalten'], ['widerspruch', 'Einspruch/Widerspruch']],
};
const OPEN_STATES = { pay: ['offen', 'widerspruch'], refund: ['offen', 'eingereicht'], credit: ['erwartet', 'widerspruch'] };
const STATUS_CLS = { lastschrift: 'info', offen: 'warn', eingereicht: 'info', erwartet: 'info', widerspruch: 'rose', bezahlt: 'ok', erstattet: 'ok', erhalten: 'ok', erledigt: 'ok', teilweise: 'pur', abgelehnt: 'bad' };
const NOTICE = { '': '–', '0': 'jederzeit / keine', '2w': '2 Wochen', '4w': '4 Wochen', '6w': '6 Wochen', '1m': '1 Monat', '2m': '2 Monate', '3m': '3 Monate', '6m': '6 Monate', '12m': '12 Monate' };
const INTERVAL = { m: ['monatlich', 1], q: ['vierteljährlich', 3], h: ['halbjährlich', 6], y: ['jährlich', 12], once: ['einmalig', 0] };
const SUGG_LABEL = { title: 'Titel', sender: 'Absender', ref: 'Aktenzeichen / Nummer', tag: 'Schlagwörter' };

const splitList = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const buildSub = ([name, kw, t, monthly, key]) => ({ id: sid(), name, keywords: splitList(kw), t: t || '', monthly: !!monthly, key: key || '' });
/* Bereiche aus dem Regelwerk, die erst beim ersten passenden Dokument angelegt werden */
const VAREAS = {
  behoerde: { group: 'Persönliches', name: 'Behörden & Ämter', icon: 'building', subs: [['Gebühren & Bescheide', 'gebührenbescheid, gebühr, kassenzeichen', 'Gebührenbescheid'], ['Bußgeld & Verwarnungen', 'bußgeld, verwarnungsgeld, anhörungsbogen, ordnungswidrigkeit', 'Bußgeldbescheid'], ['Meldewesen & Sonstiges', 'melderegister, meldebescheinigung, bürgeramt', 'Schreiben Behörde']] },
  familie: { group: 'Persönliches', name: 'Familie & Kinder', icon: 'user', subs: [['Kindergeld', 'kindergeld, familienkasse, kindergeldnummer, kinderzuschlag', 'Kindergeldbescheid'], ['Elterngeld', 'elterngeld, elterngeldstelle', 'Elterngeldbescheid'], ['Kita & Schule', 'kita, elternbeitrag, betreuungsvertrag, schule, schulbescheinigung', 'Kita-Beitragsbescheid'], ['Sonstiges Familie', '', 'Schreiben Familie']] },
  pflege: { group: 'Gesundheit & Vorsorge', name: 'Pflege', icon: 'heart', subs: [['Pflegegrad & Begutachtung', 'pflegegrad, begutachtung, gutachten, medizinischer dienst', 'Bescheid Pflegegrad'], ['Pflegeleistungen', 'pflegegeld, pflegesachleistung, entlastungsbetrag, verhinderungspflege', 'Leistungsbescheid Pflege']] },
  behinderung: { group: 'Gesundheit & Vorsorge', name: 'Behinderung & Teilhabe', icon: 'idcard', subs: [['Feststellung GdB', 'grad der behinderung, gdb, feststellungsbescheid, merkzeichen', 'Feststellungsbescheid'], ['Ausweis & Nachteilsausgleich', 'schwerbehindertenausweis, nachteilsausgleich, gleichstellung', 'Schwerbehindertenausweis']] },
  sozial: { group: 'Steuern & Finanzen', name: 'Arbeit & Sozialleistungen', icon: 'briefcase', subs: [['Bewilligungen', 'bewilligungsbescheid, bewilligt, weiterbewilligung', 'Bewilligungsbescheid'], ['Änderung & Aufhebung', 'änderungsbescheid, aufhebungsbescheid, erstattungsbescheid', 'Aufhebungsbescheid'], ['Wohngeld', 'wohngeld', 'Wohngeldbescheid'], ['Schriftverkehr', 'meldeaufforderung, mitwirkung, einladung', 'Schreiben Leistungsträger']] },
  bafoeg: { group: 'Persönliches', name: 'Ausbildung & BAföG', icon: 'grad', subs: [['BAföG & Rückzahlung', 'bafög, darlehen, rückzahlungsbescheid, feststellungsbescheid', 'BAföG-Bescheid'], ['Studienbescheinigungen', 'immatrikulationsbescheinigung, studienbescheinigung, semesterbeitrag', 'Studienbescheinigung']] },
  kommunal: { group: 'Wohnen & Mobilität', name: 'Kommunale Abgaben', icon: 'building', subs: [['Grundsteuer & Grundbesitzabgaben', 'grundsteuer, grundbesitzabgaben', 'Grundsteuerbescheid'], ['Abfall & Wasser', 'abfallgebühren, müllgebühren, wassergebühren, abwassergebühren, straßenreinigung', 'Abgabenbescheid'], ['Hundesteuer & Sonstiges', 'hundesteuer, zweitwohnungsteuer', 'Hundesteuerbescheid']] },
  inkasso: { group: 'Verträge & Rechnungen', name: 'Inkasso & Vollstreckung', icon: 'alert', subs: [['Inkasso', 'inkasso, forderungsaufstellung, hauptforderung', 'Inkassoschreiben'], ['Mahnbescheid & Vollstreckung', 'mahnbescheid, vollstreckungsbescheid, gerichtsvollzieher, pfändung', 'Vollstreckungsbescheid']] },
  reisen: { group: 'Wohnen & Mobilität', name: 'Reisen & Tickets', icon: 'plane', subs: [['Tickets & Buchungen', 'fahrkarte, flugticket, buchungsbestätigung, reisebestätigung, deutschlandticket', 'Buchungsbestätigung'], ['Fahrgastrechte & Erstattungen', 'fahrgastrechte, verspätung, entschädigung, erstattung', 'Fahrgastrechte']] },
  dienst: { group: 'Steuern & Finanzen', name: 'Dienst & Personal', icon: 'briefcase', subs: [['Ernennung & Personalakte', 'ernennung, ernennungsurkunde, beförderung, versetzung, abordnung, beurteilung', 'Schreiben Dienstherr'], ['Reisekosten & Trennungsgeld', 'reisekosten, trennungsgeld, dienstreise, umzugskosten', 'Reisekostenabrechnung'], ['Dienstunfall', 'dienstunfall', 'Dienstunfall']] },
};
const RK_OF_NAME = { 'Finanzamt': 'steuern', 'Besoldung & Dienstherr': 'lohn', 'Gehalt & Arbeitgeber': 'lohn', 'Selbstständigkeit': 'lohn', 'Versorgung & Pension': 'lohn', 'Rente': 'renteIncome', 'Bank & Depot': 'bank', 'Krankenkasse & Beihilfe': 'kv', 'Krankenkasse': 'kv', 'Arzttermine': 'arzt', 'Rente & Altersvorsorge': 'rente', 'Altersvorsorge': 'rente', 'Versicherungen': 'versicherung', 'Wohnen': 'wohnen', 'Auto & Mobilität': 'auto', 'Verträge': 'abo', 'Rechnungen & Garantien': 'kauf', 'Urkunden & Ausweise': 'ausweise' };
function buildArea(a) {
  return { id: sid(), key: a.key || '', rk: a.rk || '', name: a.name, icon: a.icon, useYears: !a.noYears, retainMonths: a.retain || 0, appt: !!a.appt,
    keywords: splitList(a.kw), senders: splitList(a.senders), fields: clone(a.fields || []), subs: a.subs.map(buildSub) };
}
function seedStructure() {
  return { v: 5, groups: PRESET.map((g) => ({ id: sid(), name: g.name, color: g.color, icon: g.icon, areas: g.areas.map(buildArea) })) };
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
  angestellt: { key: 'income-angestellt', rk: 'lohn', name: 'Gehalt & Arbeitgeber', icon: 'briefcase', kw: 'gehaltsabrechnung, entgeltabrechnung, lohnabrechnung, verdienstabrechnung, arbeitgeber, arbeitsvertrag, personalabteilung, sozialversicherung, bruttoentgelt, lohnsteuerbescheinigung',
    senders: 'Arbeitgeber, Personalabteilung', subs: [
      ['Gehaltsabrechnungen', 'gehaltsabrechnung, entgeltabrechnung, lohnabrechnung, verdienstabrechnung, abrechnung der brutto, entgeltbescheinigung, gesamtbrutto, auszahlungsbetrag', 'Gehaltsabrechnung', true],
      ['Lohnsteuerbescheinigung', 'lohnsteuerbescheinigung, ausdruck der elektronischen lohnsteuerbescheinigung', 'Lohnsteuerbescheinigung'],
      ['Arbeitsvertrag & Änderungen', 'arbeitsvertrag, änderungsvertrag, zusatzvereinbarung, gehaltserhöhung, befristung', 'Arbeitsvertrag'],
      ['Sozialversicherung', 'meldebescheinigung zur sozialversicherung, sozialversicherungsausweis, sozialversicherungsnummer', 'Meldebescheinigung Sozialversicherung'],
      ['Bescheinigungen & Zeugnisse', 'arbeitgeberbescheinigung, verdienstbescheinigung, arbeitsbescheinigung, zwischenzeugnis', 'Arbeitgeberbescheinigung'],
      ['Reisekosten & Spesen', 'reisekosten, spesen, dienstreise, fahrtkostenerstattung', 'Reisekostenabrechnung'],
    ] },
  selbst: { key: 'income-selbst', rk: 'lohn', name: 'Selbstständigkeit', icon: 'receipt', kw: 'umsatzsteuer, umsatzsteuer-voranmeldung, gewerbe, gewerbeanmeldung, ihk, handwerkskammer, kleinunternehmer, ust-idnr, betriebsausgaben, honorar',
    senders: 'IHK, Handwerkskammer, Gewerbeamt', subs: [
      ['Ausgangsrechnungen', 'rechnung an, honorarrechnung, leistungszeitraum, zahlbar an', 'Ausgangsrechnung'],
      ['Eingangsrechnungen & Belege', 'rechnung, quittung, beleg, betriebsausgabe', 'Betriebsausgabe'],
      ['Umsatzsteuer', 'umsatzsteuer-voranmeldung, umsatzsteuererklärung, vorsteuer, umsatzsteuerbescheid', 'Umsatzsteuer'],
      ['Gewerbe & Kammer', 'gewerbeanmeldung, gewerbesteuer, ihk-beitrag, handwerkskammer, kammerbeitrag', 'Gewerbe'],
      ['Buchhaltung & Gewinnermittlung', 'einnahmen-überschuss-rechnung, eür, gewinnermittlung, jahresabschluss, buchhaltung, steuerberater', 'Gewinnermittlung'],
      ['Kundenverträge & Aufträge', 'auftrag, angebot, auftragsbestätigung, rahmenvertrag', 'Auftrag'],
    ] },
  rente: { key: 'income-rente', rk: 'renteIncome', name: 'Rente', icon: 'sprout', kw: 'rentenbescheid, rentenanpassung, rentenbezug, rentenzahlung, renten service, rentenversicherung, rentnerin, rentner, krankenversicherung der rentner, rentenbezugsmitteilung',
    senders: 'Deutsche Rentenversicherung, Renten Service der Deutschen Post', subs: [
      ['Rentenbescheide', 'rentenbescheid, bescheid über, rente wegen alters, altersrente, witwenrente, hinterbliebenenrente', 'Rentenbescheid'],
      ['Rentenanpassung', 'rentenanpassung, anpassung der rente, mitteilung über die anpassung', 'Rentenanpassung'],
      ['Rentenbezugsmitteilung (Steuer)', 'rentenbezugsmitteilung, mitteilung nach § 22a, bescheinigung für das finanzamt', 'Rentenbezugsmitteilung'],
      ['Betriebs- & Zusatzrenten', 'betriebsrente, zusatzversorgung, vbl, betriebliche altersversorgung, zusatzrente', 'Betriebsrente'],
      ['Kranken- & Pflegeversicherung der Rentner', 'krankenversicherung der rentner, kvdr, beitragszuschuss, pflegeversicherung', 'KVdR'],
    ] },
  pension: { key: 'income-pension', rk: 'lohn', name: 'Versorgung & Pension', icon: 'sun', kw: 'versorgungsbezüge, ruhegehalt, versorgungsempfänger, festsetzung der versorgungsbezüge, ruhestand, pension, versorgungsstelle',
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
  if ((st.v || 1) < 4) { // v2.0: Zuordnung zu den Bereichen des Regelwerks
    for (const g of st.groups) for (const a of g.areas) if (!a.rk && RK_OF_NAME[a.name] && !st.groups.some((g2) => g2.areas.some((x) => x.rk === RK_OF_NAME[a.name]))) a.rk = RK_OF_NAME[a.name];
    st.v = 4; changed = true;
  }
  if ((st.v || 1) < 5) { // v2.1: Lohn-/Entgeltbescheinigungen
    const add = ['entgeltbescheinigung', 'lohnabrechnung', 'gehaltsabrechnung', 'entgeltabrechnung', 'verdienstabrechnung', 'abrechnung der brutto', 'gesamtbrutto', 'auszahlungsbetrag'];
    for (const g of st.groups) for (const a of g.areas) for (const sb of a.subs) if (/^(Bezügemitteilungen|Gehaltsabrechnungen)$/.test(sb.name)) {
      for (const k of add) if (!sb.keywords.includes(k)) sb.keywords.push(k);
      if (sb.name === 'Bezügemitteilungen') sb.name = 'Bezüge- & Lohnabrechnungen';
    }
    st.v = 5; changed = true;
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
  if (id.startsWith('v:')) return vArea(id.slice(2));
  for (const g of groups()) for (const a of g.areas) if (a.id === id) return { area: a, group: g };
  return null;
}
/* Noch nicht angelegter Bereich aus dem Regelwerk (wird beim Speichern erstellt) */
const VCACHE = {};
function vArea(key) {
  const def = VAREAS[key]; if (!def) return null;
  const g = groups().find((x) => x.name === def.group) || groups()[groups().length - 1];
  const a = VCACHE[key] ||= { id: 'v:' + key, rk: key, name: def.name, icon: def.icon, useYears: true, keywords: [], senders: [], fields: [], virtual: true,
    subs: def.subs.map(([n, kw, t], i) => ({ id: `v:${key}:${i}`, name: n, keywords: splitList(kw), t })) };
  return { area: a, group: g };
}
async function materializeArea(vid, vsub) {
  const key = vid.slice(2); const def = VAREAS[key]; if (!def) return { areaId: null, subId: null };
  const ex = allAreas().find((x) => x.area.rk === key); if (ex) return { areaId: ex.area.id, subId: (vsub && ex.area.subs[+vsub.split(':')[2]] || {}).id || null };
  const g = groups().find((x) => x.name === def.group) || groups()[groups().length - 1];
  const a = { ...buildArea({ name: def.name, icon: def.icon, kw: '', senders: '', subs: def.subs }), rk: key };
  g.areas.push(a); await saveStructure();
  return { areaId: a.id, subId: vsub ? (a.subs[+vsub.split(':')[2]] || {}).id || null : null };
}
const groupById = (id) => groups().find((g) => g.id === id) || null;
const subOf = (area, sid_) => (area && sid_ ? area.subs.find((s) => s.id === sid_) : null);
function docYear(d) {
  const ar = areaById(d.areaId);
  if (ar && !ar.area.useYears) return null;
  if (d.year) return +d.year;
  return d.date ? +d.date.slice(0, 4) : null;
}
const mainOpen = (d) => !!(d.mode && d.mode !== 'none' && !d.superseded && (OPEN_STATES[d.mode] || []).includes(d.status));
const docType = (d) => d.dtype || ({ bescheid: 'bescheid', rechnung: 'rechnung', vertrag: 'vertrag' })[d.kind] || 'dok';
const instOpen = (d) => (d.installments || []).filter((i) => !i.paid);
const isOpen = (d) => mainOpen(d) || instOpen(d).length > 0;
const statusLabel = (d) => { const l = (STATUS[d.mode] || []).find((x) => x[0] === d.status); return l ? l[1] : ''; };
const nDok = (n) => `${n} Dokument${n === 1 ? '' : 'e'}`;
const docsOfArea = (aid) => S.docs.filter((d) => d.areaId === aid);
const byDateDesc = (a, b) => (b.date || '').localeCompare(a.date || '') || (b.created || 0) - (a.created || 0);
function cancelBy(d) {
  if (d.kind !== 'vertrag') return null;
  const r = rxCancel(d); return r ? r.date : null;
}
function monthlyCost(d) {
  if (d.cCost == null) return null;
  const iv = INTERVAL[d.cInterval || 'm'];
  return iv && iv[1] ? d.cCost / iv[1] : null;
}
/* Dokument mit allen Angaben, die die Fristregeln brauchen */
function lawOf(d) {
  if (d.law) return d.law;
  const ar = areaById(d.areaId); const k = ar ? ar.area.key || '' : ''; const rk = ar ? ar.area.rk || '' : '';
  return rxLaw(rk === 'steuern' || k === 'finanzamt' ? 'steuern' : rk === 'kv' || k === 'health' ? 'kv' : rk === 'rente' ? 'rente' : rk, null, docType(d));
}
function rulesDoc(d) {
  const ar = areaById(d.areaId); const a = ar ? ar.area : null; const s = a ? subOf(a, d.subId) : null;
  return { ...d, dtype: docType(d), law: lawOf(d), kaufbeleg: !!(a && a.rk === 'kauf' && ['rechnung', 'kassenbon'].includes(docType(d))), fuel: !!(s && s.name === 'Tankbelege'),
    warranty: d.custom && d.custom['Garantie bis'], rid: a ? a.rk : '' };
}
function appealOf(d) {
  if (d.appealWatch === false || d.superseded || d.kind !== 'bescheid') return null;
  const r = rxAppeal(rulesDoc(d)); return r ? r.date : null;
}
/* Fristen eines Dokuments: Zahlung, Raten, Termin, eigene Datumsfelder und die Fristen aus dem Regelwerk */
function docDeadlines(d, all = false) {
  const out = []; const t0 = today(); const R = rulesDoc(d);
  const push = (x) => out.push({ ...x, d, key: x.key || x.type + '|' + x.date + (x.i != null ? '|' + x.i : '') });
  if (d.superseded && !all) return out;
  if (mainOpen(d) && d.due) push({ date: d.due, type: calType(d), amount: d.amount, task: true, basis: d.dueNote || '' });
  if (d.mode === 'pay' && d.status === 'lastschrift' && d.due) push({ date: d.due, type: 'Abbuchung', amount: d.amount, task: d.due >= t0, basis: 'SEPA-Lastschrift: Kontodeckung zum Abbuchungstag' });
  if ((!d.mode || d.mode === 'none') && d.due && (!d.dueDone || all)) push({ date: d.due, type: 'Frist', task: !d.dueDone, basis: d.dueNote || '' });
  (d.installments || []).forEach((it, i) => { if ((!it.paid || all) && it.date) push({ date: it.date, type: 'Rate fällig', amount: it.amount, i, task: !it.paid }); });
  if (d.apptDate && (d.apptDate >= t0 || all)) push({ date: d.apptDate, time: d.apptTime, type: 'Termin', task: d.apptDate >= t0 });
  for (const x of rxLegal(R)) {
    if (x.type === 'Einspruch/Widerspruch bis' || /^Einspruch bis|^Widerspruch/.test(x.type)) { if (d.appealWatch === false || d.kind !== 'bescheid') continue; x.task = !d.reviewed && !d.appealFiled; }
    if (x.type === 'Kündigen bis' && d.kind !== 'vertrag') continue;
    if (x.date && x.date < t0) x.task = false; // abgelaufene Rechtsfristen sind keine Aufgabe mehr
    if (x.date || all) push(x);
  }
  const ar = areaById(d.areaId);
  if (ar) for (const cf of ar.area.fields || []) if (cf.type === 'date') { const v = d.custom && d.custom[cf.name]; if (v && (v >= t0 || all)) push({ date: v, type: cf.name, task: true }); }
  return out;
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
/* Einmalig: Seitenaufbau aus bereits abgelegten Dokumenten lernen (Lohn/Bezüge, Monatsordner, Dokumente mit Betrag) */
async function learnFromExisting() {
  if ((S.settings.layMig || 0) >= 1 || S.settings.ocr === false) return;
  S.settings.layMig = 1; await saveSettings();
  const cand = S.docs.filter((d) => !d.superseded && d.areaId && (d.files || []).length && (docType(d) === 'lohn' || (d.amount != null && d.mode && d.mode !== 'none')))
    .sort((a, b) => (docType(b) === 'lohn') - (docType(a) === 'lohn') || (b.created || 0) - (a.created || 0)).slice(0, 30);
  for (const d of cand) {
    const r = await DB.get('files', d.files[0]); if (!r || !r.blob) continue;
    if (r.words && r.dim) { learnLayout(d, r.words, r.dim); continue; }
    if (!isImg(r.type) && r.type !== 'application/pdf') continue;
    ocrEnqueue({
      low: true,
      run: async () => { const pg = { blob: r.blob, type: r.type }; await textForPage(pg, 0); return pg; },
      done: async (pg) => { if (!pg.words || !pg.dim) return; const r2 = await DB.get('files', r.id); if (r2) { r2.words = packWords(pg.words); r2.dim = pg.dim; await DB.put('files', r2); } const d2 = S.docs.find((x) => x.id === d.id); if (d2) learnLayout(d2, pg.words, pg.dim); },
    });
  }
}
async function housekeeping() {
  let moved = 0;
  if ((S.settings.docMig || 0) < 1) { // v2.4: Monat bei Abrechnungen nachtragen, doppelte Wörter im Titel entfernen
    for (const d of S.docs) {
      let ch = false; const ar = areaById(d.areaId); const sb = ar ? subOf(ar.area, d.subId) : null;
      if (!d.periodFrom && d.ocr && (docType(d) === 'lohn' || (sb && sb.monthly))) { try { const o = analyzeText(d.ocr, { noTemplate: true }); if (o.period && o.period.from) { d.periodFrom = o.period.from; d.periodTo = o.period.to; ch = true; } } catch (e) { /* weiter */ } }
      const t2 = (d.title || '').replace(/\b([\p{L}]{3,})(\s+\1)+\b/gu, '$1'); if (t2 !== (d.title || '')) { d.title = t2; ch = true; }
      if (ch) await saveDoc(d);
    }
    S.settings.docMig = 1; saveSettings();
  }
  if ((S.settings.docMig || 0) < 2) { // v2.5: Lohn-/Bezügeabrechnungen, die wegen „AOK“, „Finanzamt“ o. Ä. falsch einsortiert wurden, nach Lohn/Bezüge verschieben
    let n = 0;
    for (const d of S.docs) {
      if (!d.ocr || d.superseded) continue; const ar = areaById(d.areaId);
      if (ar && !['kv', 'steuern', 'rente', 'pflege'].includes(ar.area.rk) && docType(d) !== 'lohn') continue;
      let o; try { o = analyzeText(d.ocr, { noTemplate: true, noLearn: true }); } catch { continue; }
      if (o.dtype !== 'lohn' || !o.lohn || !o.lohn.payout || !o.areaId || (ar && o.areaId === d.areaId)) continue;
      const to = areaById(o.areaId); if (!to || ['kv', 'steuern', 'rente', 'pflege'].includes(to.area.rk)) continue;
      d.areaId = o.areaId; d.subId = o.subId || null; d.dtype = 'lohn'; d.kind = dtFam('lohn'); d.mode = 'credit'; d.status = 'erhalten';
      if (d.amount == null || Math.abs(d.amount - o.lohn.payout) > 0.005) d.amount = o.lohn.payout;
      if (o.lohn.brutto) d.brutto = o.lohn.brutto;
      if (o.period) { d.periodFrom = o.period.from; d.periodTo = o.period.to; if (to.area.useYears) d.year = +o.period.from.slice(0, 4); }
      if (o.sender && (!d.sender || SV_RX.test(norm(d.sender)))) d.sender = o.sender;
      await saveDoc(d); n++;
    }
    S.settings.docMig = 2; saveSettings();
    if (n) setTimeout(() => toast(`${n} Lohn-/Bezügeabrechnung${n > 1 ? 'en' : ''} nach „Bezüge“ verschoben`), 800);
  }
  for (const d of S.docs) { const al = MONEY_RULES[docType(d)]; if (!al || al.length !== 1 || al[0] === 'none' || d.mode === al[0] || d.amount == null) continue;
    d.mode = al[0]; if (!STATUS[d.mode].some((x) => x[0] === d.status)) d.status = docType(d) === 'lohn' ? 'erhalten' : STATUS[d.mode][0][0]; await saveDoc(d); }
  for (const d of S.docs) if (d.mode === 'pay' && d.status === 'lastschrift' && d.due && d.due < today() && docType(d) !== 'inkasso') { d.status = 'bezahlt'; d.doneDate = d.due; await saveDoc(d); }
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
/* Bild aufbereiten: zuschneiden bzw. entzerren (scan.js), drehen, optional Scan-Optik */
async function processImage(src, rot = 0, enhance = false, crop = null) {
  const base = await scanRender(src, crop);
  const r = ((rot % 360) + 360) % 360; let c = base;
  if (r) {
    c = document.createElement('canvas'); c.width = r % 180 ? base.height : base.width; c.height = r % 180 ? base.width : base.height;
    const ctx = c.getContext('2d'); ctx.translate(c.width / 2, c.height / 2); ctx.rotate(r * Math.PI / 180); ctx.drawImage(base, -base.width / 2, -base.height / 2);
  }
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
async function pdfText(blob, variant = 0, sink = null) {
  const pdf = await pdfOpen(blob); const out = [];
  try {
    for (let i = 1; i <= Math.min(pdf.numPages, 30); i++) {
      const p = await pdf.getPage(i); const tc = await p.getTextContent();
      let t = tc.items.map((it) => it.str + (it.hasEOL ? '\n' : ' ')).join('');
      // Textebene nach Position zu Zeilen und Spalten ordnen (Tabellen wie in der Abrechnung bleiben erhalten)
      try {
        const vh = p.getViewport({ scale: 1 }).height;
        const ws = tc.items.filter((it) => it.str && it.str.trim()).map((it) => { const h = Math.hypot(it.transform[2], it.transform[3]) || it.height || 10; const x0 = it.transform[4], y1 = vh - it.transform[5]; return { text: it.str, conf: 99, x0, x1: x0 + (it.width || it.str.length * h * 0.5), y0: y1 - h, y1 }; });
        if (ws.length > 3) { t = layoutText(ws); if (sink && i === 1) { sink.words = ws.map(({ text, x0, y0, x1, y1 }) => ({ text, conf: 99, x0, y0, x1, y1 })); sink.dim = { w: p.getViewport({ scale: 1 }).width, h: vh }; } }
      } catch (e) { console.warn('PDF-Layout', e); }
      if (t.replace(/\s/g, '').length < 40 && i <= 10 && S.settings.ocr !== false) { const cv = await ocrPrep(await pdfRenderPage(pdf, i, 2600), variant); const r = await ocrCanvasW(cv, variant ? { local: true, thorough: true } : {}); t = r.text; if (sink && i === 1 && r.words) { sink.words = r.words; sink.dim = { w: cv.width, h: cv.height }; } }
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
      let crop = null, mode = '';
      if (file._frame && S.settings.autoCrop === true) { try { const d = await scanDetectBlob(file, file._frame); if (d) { crop = d.quad ? { quad: d.quad } : { rect: d.rect }; mode = d.mode; } } catch (e) { console.warn('Zuschnitt', e); } }
      if (!crop && file._frame) { crop = { rect: file._frame }; mode = 'frame'; }
      const r = await processImage(file, 0, false, crop);
      return { key: sid(), blob: r.blob, src: file, rot: 0, enh: false, quad: crop && crop.quad || null, rect: crop && crop.rect || null, crop: mode, type: 'image/jpeg', name: (file.name || 'Seite').replace(/\.\w+$/, '') + '.jpg', thumb: r.thumb, dirty: true };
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
    const w = await Tesseract.createWorker('deu', 1, {
      workerPath: abs('worker.min.js'), corePath: abs('./').replace(/\/$/, ''), langPath: abs('./').replace(/\/$/, ''),
      gzip: true, workerBlobURL: false,
      logger: (m) => { if (m.status === 'recognizing text') { OCRQ.progress = ((OCRQ.pass || 0) + m.progress) / (OCRQ.passes || 1); updateOcrUi(); } },
    });
    await w.setParameters({ preserve_interword_spaces: '1', user_defined_dpi: '300' });
    return w;
  })().catch((e) => { ocrWorkerP = null; throw e; }));
}
/* ---------- 1. Bild aufbereiten: ~300 dpi, Beleuchtung ausgleichen (Schatten), Kontrast strecken ---------- */
async function ocrPrep(src, variant = 0) {
  const bmp = src instanceof Blob ? await createImageBitmap(src) : src;
  const L = Math.max(bmp.width, bmp.height); const sc = Math.min(2, 2900 / L, Math.sqrt(9e6 / (bmp.width * bmp.height)));
  const W = Math.round(bmp.width * sc), H = Math.round(bmp.height * sc);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, W, H); c.srcPx = bmp.width * bmp.height;
  // Hintergrundhelligkeit grob schätzen (stark verkleinert + weichgezeichnet)
  const bw = Math.max(8, Math.round(W / 24)), bh = Math.max(8, Math.round(H / 24));
  const bc = document.createElement('canvas'); bc.width = bw; bc.height = bh; const bx = bc.getContext('2d', { willReadFrequently: true });
  bx.filter = 'blur(2px)'; bx.drawImage(bmp, 0, 0, bw, bh);
  if (src instanceof Blob && bmp.close) bmp.close();
  // „Hintergrund“ = hellster Wert der Umgebung (Text ist dunkel) → Maximum-Filter auf dem kleinen Bild
  const bd = bx.getImageData(0, 0, bw, bh).data; const bg = new Float32Array(bw * bh);
  for (let i = 0, j = 0; j < bg.length; i += 4, j++) bg[j] = (bd[i] * 77 + bd[i + 1] * 150 + bd[i + 2] * 29) >> 8;
  const bg2 = new Float32Array(bg.length);
  for (let y = 0; y < bh; y++) for (let xx = 0; xx < bw; xx++) { let m = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = Math.min(bh - 1, Math.max(0, y + dy)), x2 = Math.min(bw - 1, Math.max(0, xx + dx)); m = Math.max(m, bg[yy * bw + x2]); } bg2[y * bw + xx] = m; }
  const img = x.getImageData(0, 0, W, H); const d = img.data; const hist = new Uint32Array(256); const g = new Uint8ClampedArray(W * H);
  for (let y = 0, p = 0; y < H; y++) {
    const by = Math.min(bh - 1, Math.floor(y * bh / H));
    for (let xx = 0; xx < W; xx++, p++) {
      const i = p * 4; const v = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
      const b = Math.max(40, bg2[by * bw + Math.min(bw - 1, Math.floor(xx * bw / W))]);
      const n = Math.min(255, v * 245 / b); g[p] = n; hist[g[p]]++;
    }
  }
  let lo = 0, hi = 255, acc = 0; const N = W * H;
  for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc > N * 0.005) { lo = v; break; } }
  acc = 0; for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc > N * 0.02) { hi = v; break; } }
  const span = Math.max(30, hi - lo);
  for (let p = 0; p < g.length; p++) { const v = Math.max(0, Math.min(255, (g[p] - lo) * 255 / span)); const i = p * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  if (variant === 1) {
    // Variante 1 (Nochmal lesen): Schwarz/Weiß nach Otsu – trennt blasse Ziffern klar vom Hintergrund
    const h2 = new Uint32Array(256); for (let p = 0; p < g.length; p++) h2[d[p * 4]]++;
    let sum = 0; for (let v = 0; v < 256; v++) sum += v * h2[v];
    let sB = 0, wB = 0, best = 0, th = 128; for (let v = 0; v < 256; v++) { wB += h2[v]; if (!wB) continue; const wF = N - wB; if (!wF) break; sB += v * h2[v]; const mB = sB / wB, mF = (sum - sB) / wF; const bt = wB * wF * (mB - mF) * (mB - mF); if (bt > best) { best = bt; th = v; } }
    th = Math.min(200, th + 12); for (let p = 0; p < g.length; p++) { const i = p * 4; const v = d[i] < th ? 0 : 255; d[i] = d[i + 1] = d[i + 2] = v; }
  }
  x.putImageData(img, 0, 0);
  if (variant === 2) {
    // Variante 2 (Nochmal lesen): stärkerer Kontrast, dünne Schrift wird kräftiger
    const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; const x2 = c2.getContext('2d', { willReadFrequently: true });
    x2.filter = 'contrast(1.6) brightness(1.04)'; x2.drawImage(c, 0, 0); c2.srcPx = c.srcPx; return c2;
  }
  return c;
}
/* ---------- 2. Zeilen nach Position zusammensetzen (wie Lens: Block → Zeile → Wort) ---------- */
function layoutText(words, slope = 0) {
  // Schräglage ausgleichen: y-Werte entlang der Textneigung zurückdrehen
  const ws = words.filter((w) => w.text && w.text.trim()).map((w) => { const dy = slope * (w.x0 + w.x1) / 2; return { ...w, y0: w.y0 - dy, y1: w.y1 - dy, yc: (w.y0 + w.y1) / 2 - dy, h: Math.max(4, w.y1 - w.y0) }; });
  ws.sort((a, b) => a.yc - b.yc || a.x0 - b.x0);
  const lines = [];
  for (const w of ws) {
    let best = null;
    for (let i = lines.length - 1; i >= Math.max(0, lines.length - 4); i--) { const l = lines[i]; const ov = Math.min(l.y1, w.y1) - Math.max(l.y0, w.y0); if (ov > 0.5 * Math.min(l.h, w.h) && Math.abs(l.yc - w.yc) < 0.6 * Math.max(l.h, w.h)) { best = l; break; } }
    if (!best) { best = { ws: [], y0: w.y0, y1: w.y1, yc: w.yc, h: w.h }; lines.push(best); }
    best.ws.push(w); best.y0 = Math.min(best.y0, w.y0); best.y1 = Math.max(best.y1, w.y1); best.yc = (best.y0 + best.y1) / 2; best.h = best.y1 - best.y0;
  }
  const out = []; let lastY = null, lastH = 0;
  for (const l of lines) {
    l.ws.sort((a, b) => a.x0 - b.x0);
    const ch = l.ws.reduce((s, w) => s + (w.x1 - w.x0) / Math.max(1, w.text.length), 0) / l.ws.length;
    let t = '';
    const segs = []; let cur = null;
    l.ws.forEach((w, i) => {
      const gap = i ? w.x0 - l.ws[i - 1].x1 : 0;
      if (i) t += gap > ch * 2.5 ? '   ' : gap < ch * 0.12 && !/\s$/.test(l.ws[i - 1].text) ? '' : ' ';
      t += w.text.trim();
      if (!cur || gap > ch * 2.5) { cur = { t: w.text.trim(), x0: w.x0, x1: w.x1 }; segs.push(cur); } else { cur.t += (gap < ch * 0.12 ? '' : ' ') + w.text.trim(); cur.x1 = w.x1; }
    });
    l.segs = segs; l.text = t;
    if (lastY != null && l.y0 - lastY > lastH * 1.6) out.push(''); // Absatz
    out.push(t); lastY = l.y1; lastH = l.h;
  }
  // Tabellen: Bezeichnungen nebeneinander, Beträge darunter → „Bezeichnung: Betrag“ nach Spaltenlage zuordnen
  const isAmt = (x) => /^[-−]?\s?\d[\d.]*,\d{2}\s*(?:€|EUR)?$/i.test(x.trim());
  const pairs = [];
  for (let i = 0; i < lines.length - 1; i++) {
    const L = lines[i], V = lines[i + 1];
    if (L.segs.length < 2 || L.segs.some((x) => isAmt(x.t) || /\d,\d\d/.test(x.t)) || !L.segs.some((x) => /[A-Za-zÄÖÜäöü]{3}/.test(x.t))) continue;
    if (V.y0 - L.y1 > Math.max(L.h, V.h) * 2.2) continue;
    const vs = V.segs.filter((x) => isAmt(x.t)); if (vs.length < 2 || vs.length < V.segs.length * 0.6) continue;
    const ctx = lines.slice(Math.max(0, i - 3), i).map((x) => x.text).join(' ');
    const yr = /jahreswert|verdienstbescheinigung|kumuliert|lohnkonto|jahressumme|aufgelaufen/i.test(ctx);
    for (const v of vs) {
      let best = null, bo = 0; for (const lb of L.segs) { const ov = Math.min(lb.x1, v.x1) - Math.max(lb.x0, v.x0); if (ov > bo) { bo = ov; best = lb; } }
      if (!best) { const vc = (v.x0 + v.x1) / 2; best = L.segs.reduce((a, b) => (Math.abs((a.x0 + a.x1) / 2 - vc) <= Math.abs((b.x0 + b.x1) / 2 - vc) ? a : b)); if (Math.abs((best.x0 + best.x1) / 2 - vc) > (best.x1 - best.x0)) best = null; }
      if (best) pairs.push(`${yr ? 'Jahreswert ' : ''}${best.t}: ${v.t}`);
    }
  }
  if (pairs.length) out.push('', '[Spaltenwerte]', ...pairs);
  return out.join('\n');
}
/* ---------- 3. Zahlen nachbessern (OCR-Verwechslungen O/0, l/1, S/5, B/8) ---------- */
function fixNumbers(t) {
  t = t.replace(/(?<![A-Za-zÄÖÜäöü])([0-9OoIlSB]{1,3}(?:[.][0-9OoIlSB]{3})*\s?,\s?[0-9OoIlSB]{2})(?![A-Za-zÄÖÜäöü0-9])/g, (m) => (m.replace(/[^0-9]/g, '').length >= 2 ? m.replace(/[Oo]/g, '0').replace(/[Il]/g, '1').replace(/S/g, '5').replace(/B/g, '8').replace(/\s?,\s?/, ',') : m));
  t = t.replace(/(?<![\d.,])(\d{1,3})[.,](\d{3})[.](\d{2})(?![\d.,])/g, '$1.$2,$3').replace(/(?<![\d.,])(\d{1,3}),(\d{3}),(\d{2})(?![\d.,])/g, '$1.$2,$3');
  t = t.replace(/(?<![A-Za-zÄÖÜäöü\d])([0-3OoIl]?[0-9OoIl])\.\s?([01OoIl]?[0-9OoIl])\.\s?((?:19|20)[0-9OoIl]{2})(?![\d])/g, (m) => m.replace(/[Oo]/g, '0').replace(/[Il]/g, '1').replace(/\.\s/g, '.'));
  return t;
}
/* ---------- 4. Gelernte Korrekturen (aus deinen Berichtigungen) ---------- */
function applyLearnedFixes(t) {
  const fx = (S.learn && S.learn.fix) || {}; const keys = Object.keys(fx); if (!keys.length) return t;
  return t.replace(/[A-Za-zÄÖÜäöüß][\wÄÖÜäöüß.\-]{2,}/g, (w) => fx[norm(w)] || w);
}
/* ---------- Google-Texterkennung des Handys (Shape Detection API), falls verfügbar ---------- */
let GOCR = null;
async function googleOcrAvailable() {
  if (GOCR !== null) return GOCR;
  try {
    if (!('TextDetector' in window)) return (GOCR = false);
    const c = document.createElement('canvas'); c.width = 320; c.height = 80; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 320, 80); x.fillStyle = '#000'; x.font = 'bold 40px sans-serif'; x.fillText('Test 2026', 12, 55);
    const r = await new TextDetector().detect(c); GOCR = Array.isArray(r) && r.some((t) => t.rawValue && /\d/.test(t.rawValue));
  } catch { GOCR = false; }
  return GOCR;
}
async function googleOcr(canvas) {
  // Chrome auf Android liefert ganze Textblöcke (z. B. die komplette Spalte „Bezeichnung“ und die Spalte „Betrag“ getrennt).
  // Darum: Block in Zeilen teilen (gleichmäßige Höhe), Zeile in Wörter (Breite nach Zeichenzahl, Zahlen rechtsbündig) → Zeilen später nach Lage wieder zusammensetzen.
  const r = await new TextDetector().detect(canvas); const words = [];
  for (const t of r) {
    const ls = String(t.rawValue || '').split(/\n/).map((x) => x.trim()).filter(Boolean); if (!ls.length) continue;
    const bb = t.boundingBox; const lh = bb.height / ls.length; const maxLen = Math.max(...ls.map((x) => x.length)); const cw = bb.width / Math.max(1, maxLen);
    ls.forEach((ln, i) => {
      const y0 = bb.y + i * lh, y1 = y0 + lh * 0.92; const numeric = /^[-−\d.,\s€%/]+$/.test(ln) || /\d,\d\d\s*(?:€|eur)?$/i.test(ln) && ln.length < maxLen * 0.6;
      let x = numeric ? bb.x + bb.width - ln.length * cw : bb.x;
      for (const tk of ln.split(/\s+/)) { const w = tk.length * cw; words.push({ text: tk, conf: 90, x0: x, x1: x + w, y0, y1 }); x += w + cw; }
    });
  }
  return { text: layoutText(words), words };
}
/* ---------- Gesamter Ablauf für ein Bild ---------- */
const wordsOf = (data) => { const out = []; for (const b of data.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) for (const w of l.words || []) out.push({ text: w.text, conf: w.confidence, x0: w.bbox.x0, y0: w.bbox.y0, x1: w.bbox.x1, y1: w.bbox.y1 }); return out; };
function slopeOf(data) {
  const sl = []; for (const b of data.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) { const bl = l.baseline; if (bl && bl.has_baseline !== false && bl.x1 - bl.x0 > 150) sl.push((bl.y1 - bl.y0) / (bl.x1 - bl.x0)); }
  if (!sl.length) return 0; sl.sort((a, b) => a - b); return sl[Math.floor(sl.length / 2)];
}
/* Abstimmung: gleiche Stelle aus mehreren Durchgängen → sicherstes Wort gewinnt (Zahlen bevorzugt) */
function mergeWords(base, extra) {
  for (const x of extra) {
    if (!x.text || !x.text.trim() || x.conf < 30) continue;
    const hit = base.filter((y) => overlap(x, y) > 0.4);
    if (!hit.length) { if (x.conf > 45) base.push(x); continue; }
    const best = hit.reduce((a, b) => (a.conf >= b.conf ? a : b));
    const score = (w) => w.conf + (/\d/.test(w.text) ? 8 : 0) + (/^\d{1,3}(\.\d{3})*,\d{2}$|^\d{1,2}\.\d{1,2}\.\d{4}$/.test(w.text) ? 10 : 0);
    if (hit.length === 1 && score(x) > score(best) + 3) Object.assign(best, x);
  }
  return base;
}
const overlap = (a, b) => { const ix = Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)), iy = Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0)); return ix * iy / Math.max(1, Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0))); };
async function ocrCanvas(c) { return (await ocrCanvasW(c)).text; }
async function ocrCanvasW(c, opt = {}) {
  const eng = S.settings.ocrEngine || 'auto';
  if (!opt.local && eng !== 'local' && await googleOcrAvailable()) {
    try { const g = await googleOcr(c); if (g.text.replace(/\s/g, '').length > 30) { OCRQ.engine = 'google'; return { text: applyLearnedFixes(fixNumbers(g.text)), words: g.words.map(({ text, conf, x0, y0, x1, y1 }) => ({ text, conf, x0, y0, x1, y1 })), engine: 'google' }; } } catch (e) { console.warn('Google-OCR', e); }
  }
  OCRQ.engine = 'local';
  const w = await ocrWorker(); const thorough = opt.thorough || S.settings.ocrMode !== 'fast';
  // Durchgänge: 6 = einheitlicher Textblock (Tabellen, Zeilen mit Wert), 11 = verstreuter Text (einzelne Beträge), 3 = automatische Seitenaufteilung, 4 = Spalte mit unterschiedlicher Schriftgröße
  const modes = opt.thorough ? ['6', '4', '11', '3'] : thorough ? ['6', '11', '3'] : ['6'];
  OCRQ.passes = modes.length; OCRQ.pass = 0;
  let words = [], slope = 0, r1 = null;
  for (const m of modes) {
    await w.setParameters({ tessedit_pageseg_mode: m, tessedit_char_whitelist: '' });
    const r = await w.recognize(c, {}, { blocks: true, text: true, hocr: false, tsv: false });
    if (!r1) { r1 = r; slope = slopeOf(r.data); }
    words = words.length ? mergeWords(words, wordsOf(r.data)) : wordsOf(r.data);
    OCRQ.pass++;
  }
  // Nochmal lesen: Ergebnis des vorigen Durchlaufs mit abstimmen lassen (sicherstes Wort je Stelle)
  if (opt.prev && opt.prev.length) words = mergeWords(words, opt.prev.map((x) => ({ ...x })));
  if (thorough) {
    // unsichere Zahlen einzeln mit Ziffern-Zeichensatz nachlesen
    const weak = words.filter((x) => /\d/.test(x.text) && x.conf < 75 && x.x1 - x.x0 > 6).sort((a, b) => a.conf - b.conf).slice(0, 25);
    if (weak.length) {
      await w.setParameters({ tessedit_pageseg_mode: '7', tessedit_char_whitelist: '0123456789.,-/€%:' });
      for (const x of weak) {
        const pad = Math.round((x.y1 - x.y0) * 0.3); const sx = Math.max(0, x.x0 - pad), sy = Math.max(0, x.y0 - pad), sw = Math.min(c.width - sx, x.x1 - x.x0 + 2 * pad), sh = Math.min(c.height - sy, x.y1 - x.y0 + 2 * pad);
        const cc = document.createElement('canvas'); cc.width = sw * 2; cc.height = sh * 2; const cx = cc.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(c, sx, sy, sw, sh, 0, 0, cc.width, cc.height);
        try { const r = await w.recognize(cc, {}, { blocks: true, text: true, hocr: false, tsv: false }); const t = (r.data.text || '').trim(); const cf = r.data.confidence || 0;
          if (t && cf > x.conf + 5 && t.replace(/\D/g, '').length >= x.text.replace(/\D/g, '').length && !/\s/.test(t)) x.text = t; } catch { }
      }
      await w.setParameters({ tessedit_char_whitelist: '' });
    }
    await w.setParameters({ tessedit_pageseg_mode: '3' });
  }
  const t = words.length ? layoutText(words, slope) : r1.data.text || '';
  return { text: applyLearnedFixes(fixNumbers(t)), words: words.map(({ text, conf, x0, y0, x1, y1 }) => ({ text, conf, x0, y0, x1, y1 })), engine: 'local' };
}
async function ocrImageBlob(blob) { return ocrCanvas(await ocrPrep(blob)); }
/* Text einer Formularseite; variant > 0 = „Nochmal lesen“ (andere Bildaufbereitung, alle Durchgänge, Abgleich mit vorigem Ergebnis) */
/* Wie viel Verwertbares steckt in einem gelesenen Text? (Art, Betrag, Datum, Absender, Zeitraum, Lohnwerte) */
function textQuality(t, ret) {
  if (!t || t.replace(/\s/g, '').length < 15) return 0;
  let o; try { o = analyzeText(t, { noTemplate: true, noLearn: true }); } catch { return 0; }
  if (ret) ret.o = o;
  const amts = (t.match(/\d{1,3}(?:\.\d{3})*,\d{2}/g) || []).length;
  return (o.typeConf || 0) * 4 + (o.amount != null ? 2 : 0) + (o.date ? 1 : 0) + (o.sender ? 1 : 0) + (o.period ? 1 : 0) + (o.lohn ? (o.lohn.brutto ? 1.5 : 0) + (o.lohn.payout ? 1.5 : 0) : 0) + ((o.areaConf || 0) >= AUTO_K ? 1 : 0) + Math.min(3, amts * 0.15);
}
async function textForPage(p, variant = 0) {
  if (p.type === 'application/pdf') { const sink = {}; const t = await pdfText(p.blob, variant, sink); if (sink.words) { p.words = sink.words; p.dim = sink.dim; p.wordsEngine = 'pdf'; } return variant && p.prevText && textQuality(p.prevText) > textQuality(t) ? p.prevText : t; }
  if (!isImg(p.type)) return /^text\//.test(p.type || '') ? p.blob.text() : '';
  if (!variant) {
    const c = await ocrPrep(p.blob, 0); let r = await ocrCanvasW(c); p.lowRes = c.srcPx < 1.4e6;
    if (r.engine === 'google') {
      // Google-Ergebnis gegenprüfen: fehlen Beträge, obwohl offensichtlich Geld im Dokument steht → zusätzlich lokal lesen, das bessere gewinnt
      const g = {}; const qg = textQuality(r.text, g); const o = g.o || {};
      if ((o.amount == null && /betrag|brutto|netto|summe|eur\b|€/i.test(r.text)) || (o.typeConf || 0) < 0.5) { const l = await ocrCanvasW(c, { local: true }); if (textQuality(l.text) > qg) r = l; }
    }
    p.words = r.words; p.wordsEngine = r.engine; p.wordsW = c.width; p.dim = { w: c.width, h: c.height }; return r.text;
  }
  // Nochmal lesen: zwei Aufbereitungen (normal + kräftiger Kontrast), alle Durchgänge, Wort-für-Wort-Abstimmung mit dem bisherigen Ergebnis
  let words = p.wordsEngine === 'local' ? (p.words || []).map((x) => ({ ...x })) : [], w0 = p.wordsW, text = '';
  for (const v of variant % 2 ? [0, 2] : [2, 0]) {
    const c = await ocrPrep(p.blob, v);
    const r = await ocrCanvasW(c, { local: true, thorough: true, prev: w0 === c.width ? words : null });
    words = r.words; w0 = c.width; text = r.text;
  }
  p.words = words; p.wordsEngine = 'local'; p.wordsW = w0; p.dim = { w: w0, h: Math.round(w0 * (p.dim ? p.dim.h / p.dim.w : 1.414)) };
  // nie schlechter als vorher: die Lesung mit mehr erkannten Angaben gewinnt
  return p.prevText && textQuality(p.prevText) > textQuality(text) ? p.prevText : text;
}
const textFor = (blob, type) => (type === 'application/pdf' ? pdfText(blob) : isImg(type) ? ocrImageBlob(blob) : /^text\//.test(type || '') ? blob.text() : Promise.resolve(''));
function ocrEnqueue(job) { OCRQ.q.push(job); updateOcrUi(); runOcrQueue(); }
async function runOcrQueue() {
  if (OCRQ.busy) return; OCRQ.busy = true;
  while (OCRQ.q.length) {
    const hi = OCRQ.q.findIndex((j) => !j.low); const job = hi >= 0 ? OCRQ.q.splice(hi, 1)[0] : OCRQ.q.shift(); OCRQ.cur = job; OCRQ.progress = 0; updateOcrUi();
    try { const t = await job.run(); await job.done(t); } catch (e) { console.warn('OCR', e); if (job.fail) job.fail(e); }
  }
  OCRQ.busy = false; OCRQ.cur = null; updateOcrUi();
}
function updateOcrUi() {
  let el = $('#ocrpill');
  const n = OCRQ.q.filter((j) => !j.low).length + (OCRQ.busy && !(OCRQ.cur && OCRQ.cur.low) ? 1 : 0);
  if (!n) { if (el) el.remove(); const st0 = $('#ocrstate'); if (st0) st0.innerHTML = ocrStateHtml(); return; }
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
    const a = analyzeText(d.ocr, { noTemplate: true });
    if (!d.sender && a.sender) d.sender = a.sender;
    if (!d.ref && a.ref) d.ref = a.ref;
    if (!d.date && a.date) d.date = a.date;
    if (!d.ids || !Object.keys(d.ids).length) d.ids = a.ids || {};
    if ((!d.dtype || d.dtype === 'dok') && a.dtype && a.typeConf >= AUTO_K) { d.dtype = a.dtype; d.kind = dtFam(a.dtype); }
    if (!(d.marks || []).length && (a.marks || []).length) { d.marks = a.marks; if (marksTax(a.marks)) d.tax = true; }
    if (!d.law && a.law) d.law = a.law;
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
   Optischer Aufbau-Vergleich: Ist dieser Dokumentaufbau schon bekannt? Wenn ja, Werte an der gelernten Stelle lesen.
   Fingerabdruck = Lage der festen Beschriftungen (Wörter ohne Zahlen) auf der Seite, relativ zur Seitengröße.
   Abgleich gleicht Verschiebung und Zoom eines Fotos aus (je Achse Faktor + Versatz, Ausreißer werden verworfen).
   ========================================================================= */
const sqz = (s) => norm(s).replace(/ue/g, 'u').replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/[^a-z0-9]/g, '');
const wcen = (w, dim) => ({ x: (w.x0 + w.x1) / 2 / dim.w, y: (w.y0 + w.y1) / 2 / dim.h });
const medianOf = (a) => { const v = [...a].sort((x, y) => x - y); return v.length ? v[Math.floor(v.length / 2)] : 0; };
function anchorsOf(words, dim) {
  const out = [];
  for (const w of words || []) { const t = String(w.text || '').trim(); if (!/[A-Za-zÄÖÜäöüß]{4,}/.test(t) || t.replace(/\D/g, '').length > 2) continue; const k = sqz(t); if (k.length < 4) continue; const c = wcen(w, dim); out.push([k, +c.x.toFixed(4), +c.y.toFixed(4)]); }
  out.sort((a, b) => a[2] - b[2] || a[1] - b[1]); return out.slice(0, 180);
}
function fitAxis(P) { const n = P.length; let mo = 0, mn = 0; for (const [o, v] of P) { mo += o; mn += v; } mo /= n; mn /= n; let cv = 0, vr = 0; for (const [o, v] of P) { cv += (o - mo) * (v - mn); vr += (o - mo) ** 2; } let k = vr > 1e-5 ? cv / vr : 1; if (k < 0.6 || k > 1.6) k = 1; return [k, mn - k * mo]; }
function alignLayout(fp, an) {
  const map = new Map(); for (const a of an) { if (!map.has(a[0])) map.set(a[0], []); map.get(a[0]).push(a); }
  const cnt = new Map(); for (const f of fp) cnt.set(f[0], (cnt.get(f[0]) || 0) + 1);
  const uniq = []; for (const f of fp) { const c = map.get(f[0]); if (c && c.length === 1 && cnt.get(f[0]) === 1) uniq.push([f, c[0]]); }
  if (uniq.length < 4) return null;
  let T = { sx: 1, tx: medianOf(uniq.map(([f, c]) => c[1] - f[1])), sy: 1, ty: medianOf(uniq.map(([f, c]) => c[2] - f[2])), n: 0 };
  for (let it = 0; it < 3; it++) {
    const P = [];
    for (const f of fp) { const c = map.get(f[0]); if (!c) continue; const ex = T.sx * f[1] + T.tx, ey = T.sy * f[2] + T.ty; let b = null, bd = 9; for (const x of c) { const d = Math.hypot(x[1] - ex, x[2] - ey); if (d < bd) { bd = d; b = x; } } if (bd < [0.09, 0.04, 0.025][it]) P.push([f, b]); }
    if (P.length < 4) return null;
    const [sx, tx] = fitAxis(P.map(([f, c]) => [f[1], c[1]])); const [sy, ty] = fitAxis(P.map(([f, c]) => [f[2], c[2]]));
    T = { sx, tx, sy, ty, n: P.length };
  }
  return T;
}
function layoutMatch(lay) {
  if (!lay || !lay.words || !lay.dim || !lay.words.length) return null;
  const an = anchorsOf(lay.words, lay.dim); if (an.length < 10) return null;
  let best = null;
  for (const L of S.learn.lay || []) {
    if (L.a && !areaById(L.a)) continue;
    const T = alignLayout(L.fp, an); if (!T) continue;
    const sim = T.n / Math.min(L.fp.length, an.length);
    if (T.n >= 8 && sim >= 0.42 && (!best || sim > best.sim)) best = { L, T, sim };
  }
  return best;
}
/* Werte aus Wörtern lesen */
const MON_AB = { jan: 1, feb: 2, mar: 3, maer: 3, apr: 4, mai: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, okt: 10, nov: 11, dez: 12 };
function monthOf(str) {
  const n = norm(str);
  let m = n.match(/(?<![\d.])(0?[1-9]|1[0-2])\s?[\/.-]\s?(20\d\d)(?![\d.])/); if (m) return `${m[2]}-${pad(+m[1])}`;
  m = n.match(new RegExp(`(${MONTH_RE})\\.?\\s*(20\\d\\d)`)); if (m) return `${m[2]}-${pad(MONTHS[m[1]])}`;
  m = n.match(/\b(jan|feb|maer|mar|apr|mai|jun|jul|aug|sept|sep|okt|nov|dez)\.?\s*(20\d\d)/); if (m) return `${m[2]}-${pad(MON_AB[m[1]])}`;
  m = n.match(/(?<![\d.])(20\d\d)\s?[\/-]\s?(0?[1-9]|1[0-2])(?![\d.])/); if (m) return `${m[1]}-${pad(+m[2])}`;
  m = n.match(/\b(jan|feb|maer|mar|apr|mai|jun|jul|aug|sept|sep|okt|nov|dez)[a-z]*\.?\s?[\/.'-]?\s?(\d\d)(?!\d)/); if (m) return `20${m[2]}-${pad(MON_AB[m[1]])}`;
  m = n.match(/(?<![\d.\/])(0?[1-9]|1[0-2])\s?\/\s?(\d\d)(?![\d.\/])/); if (m) return `20${m[2]}-${pad(+m[1])}`;
  return null;
}
const amtOf = (str) => { const t = fixNumbers(String(str || '').replace(/\s+/g, '').replace(/(?:€|EUR)$/i, '')).match(/\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2}/); return t ? parseAmount(t[0]) : null; };
function lineGroups(words) {
  const ws = [...(words || [])].filter((w) => w.text && w.text.trim()).map((w) => ({ ...w, yc: (w.y0 + w.y1) / 2, h: Math.max(3, w.y1 - w.y0) })).sort((a, b) => a.yc - b.yc);
  const L = []; for (const w of ws) { const l = L.find((x) => Math.abs(x.yc - w.yc) < 0.55 * Math.max(x.h, w.h)); if (l) { l.ws.push(w); l.yc = (l.yc * (l.ws.length - 1) + w.yc) / l.ws.length; } else L.push({ ws: [w], yc: w.yc, h: w.h }); }
  for (const l of L) l.ws.sort((a, b) => a.x0 - b.x0); return L;
}
const LAB_PREF = { amount: ['uberweis', 'auszahl', 'zahlbetrag', 'gesamtbetrag', 'netto', 'rechnungsbetrag', 'endbetrag', 'summe'], brutto: ['brutto'], month: ['abrechnungsmonat', 'monat', 'zeitraum', 'periode', 'bezuge', 'fur'] };
/* Wo steht ein (von dir bestätigter) Wert auf der Seite? */
function locateValue(words, dim, key, val) {
  const want = key === 'month' ? val : Math.round(val * 100); const out = [];
  for (const l of lineGroups(words)) {
    for (let i = 0; i < l.ws.length; i++) for (let k = 1; k <= 3 && i + k <= l.ws.length; k++) {
      const seq = l.ws.slice(i, i + k); const txt = seq.map((w) => w.text).join(key === 'month' ? ' ' : '');
      let score = 0;
      if (key === 'month') { if (monthOf(txt) === want) score = 10 - k; }
      else { const a = amtOf(txt); if (a != null && Math.round(a * 100) === want) score = 10 - k; else if (k === 1 && /[.,]/.test(txt)) { const dg = txt.replace(/\D/g, ''); if (dg.length >= 3 && levDist(dg, String(want)) <= 1) score = 5; } }
      if (!score) continue;
      const left = sqz(l.ws.slice(0, i).map((w) => w.text).join(' '));
      const pi = LAB_PREF[key].findIndex((x) => left.includes(x)); if (pi >= 0) score += 20 - pi;
      const x0 = Math.min(...seq.map((w) => w.x0)), x1 = Math.max(...seq.map((w) => w.x1)), y0 = Math.min(...seq.map((w) => w.y0)), y1 = Math.max(...seq.map((w) => w.y1));
      out.push({ score: score - i * 0.01, b: [x0 / dim.w, y0 / dim.h, x1 / dim.w, y1 / dim.h].map((v) => +v.toFixed(4)), lab: left.slice(-24) });
      break;
    }
  }
  out.sort((a, b) => b.score - a.score); return out[0] || null;
}
/* An der gelernten Stelle lesen */
function readAt(words, dim, f, T, key) {
  const box = [T.sx * f.b[0] + T.tx, T.sy * f.b[1] + T.ty, T.sx * f.b[2] + T.tx, T.sy * f.b[3] + T.ty];
  const parse = (txt) => (key === 'month' ? monthOf(txt) : amtOf(txt));
  for (const pd of [0.006, 0.018]) {
    const ws = words.filter((w) => { const c = wcen(w, dim); return c.x >= box[0] - pd * 2 && c.x <= box[2] + pd * 2 && c.y >= box[1] - pd && c.y <= box[3] + pd; }).sort((a, b) => a.x0 - b.x0);
    const v = ws.length ? parse(ws.map((w) => w.text).join(key === 'month' ? ' ' : '')) : null; if (v != null) return { v, box };
  }
  // gleiche Zeile über die gelernte Beschriftung suchen
  if (f.lab) for (const l of lineGroups(words)) { const lt = sqz(l.ws.map((w) => w.text).join(' ')); if (!lt.includes(f.lab.slice(-10))) continue; const cy = l.yc / dim.h; if (Math.abs(cy - (box[1] + box[3]) / 2) > 0.06) continue; for (const w of l.ws) { const c = wcen(w, dim); if (c.x < box[0] - 0.05) continue; const v = parse(w.text); if (v != null) return { v, box }; } }
  return { v: null, box };
}
/* Lernen beim Speichern: Fingerabdruck + Stellen von Monat, Brutto, Betrag (deine Korrekturen zählen) */
function learnLayout(doc, words, dim) {
  if (!words || !dim || !words.length || !doc.areaId) return;
  const an = anchorsOf(words, dim); if (an.length < 10) return;
  const ty = docType(doc); const monthly = ty === 'lohn' || (() => { const ar = areaById(doc.areaId); const sb = ar ? subOf(ar.area, doc.subId) : null; return !!(sb && sb.monthly); })();
  const f = {};
  if (doc.amount != null && doc.mode && doc.mode !== 'none') { const r = locateValue(words, dim, 'amount', doc.amount); if (r) f.amount = r; }
  if (ty === 'lohn' && doc.brutto) { const r = locateValue(words, dim, 'brutto', doc.brutto); if (r) f.brutto = r; }
  if (monthly && doc.periodFrom) { const r = locateValue(words, dim, 'month', doc.periodFrom.slice(0, 7)); if (r) f.month = r; }
  const list = (S.learn.lay ||= []);
  let hit = null, hs = 0, hT = null; for (const L of list) { const T = alignLayout(L.fp, an); if (!T) continue; const sim = T.n / Math.min(L.fp.length, an.length); if (T.n >= 8 && sim >= 0.5 && sim > hs) { hs = sim; hit = L; hT = T; } }
  const pick = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { b: v.b, lab: v.lab }]));
  if (hit) {
    // ältere Stellen in den neuen Seitenrahmen umrechnen, neue (bestätigte) Stellen haben Vorrang
    const mv = (b) => [hT.sx * b[0] + hT.tx, hT.sy * b[1] + hT.ty, hT.sx * b[2] + hT.tx, hT.sy * b[3] + hT.ty].map((v) => +v.toFixed(4));
    const old = Object.fromEntries(Object.entries(hit.f || {}).map(([k, v]) => [k, { b: mv(v.b), lab: v.lab }]));
    Object.assign(hit, { fp: an, f: { ...old, ...pick(f) }, a: doc.areaId, b: doc.subId || null, ty, m: doc.mode, sn: doc.sender || hit.sn, tp: titlePattern(doc.title, doc.sender) || hit.tp, n: (hit.n || 1) + 1, last: today() });
  } else list.push({ id: sid(), fp: an, f: pick(f), a: doc.areaId, b: doc.subId || null, ty, m: doc.mode, sn: doc.sender || '', tp: titlePattern(doc.title, doc.sender), n: 1, last: today() });
  if (list.length > 40) { list.sort((a, b) => (b.last || '').localeCompare(a.last || '') || b.n - a.n); S.learn.lay = list.slice(0, 40); }
  saveLearn();
}
const packWords = (ws) => (ws || []).map((w) => ({ text: w.text, conf: Math.round(w.conf || 0), x0: Math.round(w.x0), y0: Math.round(w.y0), x1: Math.round(w.x1), y1: Math.round(w.y1) }));

/* =========================================================================
   Automatische Erkennung (Regelwerk in rules.js) + Lernen aus abgelegten Dokumenten
   ========================================================================= */
const kwCache = new Map();
function hasKw(t, k) {
  const nk = norm(k); if (!nk) return false;
  if (!t.includes(nk)) return false;
  let re = kwCache.get(nk); if (!re) { re = new RegExp('(^|[^a-z0-9])' + reEsc(nk) + (nk.length >= 6 ? '' : '($|[^a-z0-9])')); kwCache.set(nk, re); }
  return re.test(t);
}
const STOP = new Set(('aber alle allem allen aller alles also andere anderen auch auf aus bei beim bereits bitte damit dann darf darum dass dein deine dem den denen denn der deren des dessen die dies diese diesem diesen dieser dieses doch dort durch eine einem einen einer eines einige euch euer fuer gegen gemaess hatte hatten hier hinter ihnen ihr ihre ihrem ihren ihrer ihres immer jede jedem jeden jeder jedes jetzt kann koennen kein keine keinem keinen keiner muss muessen nach neben nicht noch nur oder ohne seid sein seine seinem seinen seiner seit sich sie sind soll sollen sowie ueber unter unser unsere vom von vor waehrend war waren warum was weil welche wenn werden wieder wird wir wurde wurden zum zur zwischen sehr geehrte geehrter damen herren freundlichen gruessen telefon telefax email internet seite datum strasse postfach bankverbindung konto mail info hinweis hinweise unsere ihres koennten moechten erhalten mitteilen').split(' '));
function tokens(text) {
  const out = new Set();
  for (const w of norm(text).split(/[^a-z0-9]+/)) {
    if (w.length < 5 || w.length > 30 || /\d/.test(w) || STOP.has(w)) continue;
    out.add(w); if (out.size >= 160) break;
  }
  return [...out];
}
function saveLearn() { DB.put('kv', S.learn, 'learn').catch(console.warn); }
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
  saveLearn();
}
function learnedScores(text, t) {
  const L = S.learn; const res = {}; const why = {}; let top = null;
  const keys = Object.keys(L.n).filter((k) => areaById(k.split('|')[0]));
  if (!keys.length) return { res, why, top };
  for (const [s, m] of Object.entries(L.s)) {
    if (s.length < 5 || !hasKw(t, s)) continue;
    const tot = Object.values(m).reduce((a, b) => a + b, 0);
    for (const [k, c] of Object.entries(m)) {
      if (!keys.includes(k)) continue; res[k] = (res[k] || 0) + 6 * c / tot + 2 * Math.log2(1 + c); (why[k] ||= []).push(`Absender schon ${c}× hier abgelegt`);
      if (c / tot >= 0.6 && (!top || c > top.c)) top = { k, c, s };
    }
  }
  const words = tokens(text); if (!words.length) return { res, why, top };
  const df = {}; for (const k of keys) { const m = L.w[k]; if (m) for (const w of words) if (m[w]) df[w] = (df[w] || 0) + 1; }
  for (const k of keys) {
    const m = L.w[k]; if (!m) continue; const n = L.n[k] || 1; let sc = 0, hits = 0;
    for (const w of words) { const c = m[w]; if (!c) continue; hits++; sc += (Math.min(c, n) / n) * Math.log(1 + keys.length / df[w]); }
    if (hits >= 4) { const v = Math.min(8, sc * 0.5); res[k] = (res[k] || 0) + v; if (v >= 2) (why[k] ||= []).push('ähnlich wie frühere Dokumente'); }
  }
  return { res, why, top };
}
/* Vorlagen: gleiche Dokumente (z. B. jährlicher Beitragsbescheid der AOK) werden wiedererkannt */
const PERIOD_RE = /(?:\b(?:Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\s+)?\b(?:\d{1,2}\/)?(?:19|20)\d\d(?:\s?[–-]\s?(?:\d{1,2}\/)?(?:19|20)\d\d)?\b|\b\d{1,2}\.\d{1,2}\.(?:\d{2,4})?/g;
function titlePattern(title, sender) {
  let p = String(title || '');
  const ss = sender ? shortSender(sender) : '';
  if (ss && p.includes(ss)) p = p.replace(ss, '{s}'); else if (sender && p.includes(sender)) p = p.replace(sender, '{s}');
  p = p.replace(PERIOD_RE, '{p}').replace(/(\{p\}\s*)+/g, '{p} ').trim();
  return p.includes('{p}') || p.includes('{s}') || p ? p : '';
}
function fillPattern(p, sender, period) {
  let t = p.replace('{s}', sender ? shortSender(sender) : '').replace('{p}', period || '');
  return t.replace(/\s*[–-]\s*(?=[–-]|$)/g, '').replace(/^\s*[–-]\s*/, '').replace(/\s{2,}/g, ' ').trim();
}
function learnTemplate(d) {
  if (!d.areaId || !d.ocr) return;
  const toks = tokens(d.ocr); if (toks.length < 8) return;
  const L = S.learn; const list = (L.t ||= []); const sn = d.sender ? norm(d.sender) : '';
  let best = null, bs = 0;
  for (const tp of list) { if (tp.a !== d.areaId || tp.b !== (d.subId || '') || tp.ty !== docType(d)) continue; const v = jaccard(coreTokens(tp), toks); if (v > bs) { bs = v; best = tp; } }
  if (!best || bs < 0.45) { best = { id: sid(), s: sn, a: d.areaId, b: d.subId || '', ty: docType(d), m: d.mode, k: {}, n: 0 }; list.push(best); }
  best.lab = { ...(best.lab || {}), ...labelsOf(d) };
  best.n++; best.last = today(); best.m = d.mode; best.s = sn || best.s; best.tp = titlePattern(d.title, d.sender) || best.tp; best.tag = (d.tags || []).slice(0, 3);
  for (const w of toks) best.k[w] = (best.k[w] || 0) + 1;
  const ent = Object.entries(best.k); if (ent.length > 220) best.k = Object.fromEntries(ent.sort((a, b) => b[1] - a[1]).slice(0, 180));
  if (list.length > 200) { list.sort((a, b) => (b.last || '').localeCompare(a.last || '')); L.t = list.slice(0, 160); }
  saveLearn();
}
/* Wo stand der Betrag? Beschriftung links vom gespeicherten Wert merken (z. B. „Überweisungsbetrag“) */
const amtVariants = (v) => { if (v == null) return []; const a = amtStr(v); const t = a.replace(/^(\d+)(\d{3}),/, (m, x, y) => x + '.' + y + ','); return [...new Set([t, a])]; };
function labelsOf(d) {
  const out = {}; const lines = String(d.ocr || '').split('\n');
  const find = (key, v) => { for (const vs of amtVariants(v)) for (const l of lines) { const i = l.indexOf(vs); if (i > 0) { const lab = norm(l.slice(0, i)).replace(/[^a-z ]/g, ' ').trim().split(/\s+/).filter((w) => w.length >= 3).slice(-3).join(' '); if (lab.length >= 4) { out[key] = lab; return; } } } };
  find('amount', d.amount); find('brutto', d.brutto);
  return out;
}
function valueAfterLabel(text, lab) {
  if (!lab) return null; const lines = String(text || '').split('\n');
  const lw = (x) => norm(x).replace(/[^a-z ]/g, ' ').split(/\s+/).filter((w) => w.length >= 3).join(' ');
  for (let i = 0; i < lines.length; i++) { if (!lw(lines[i]).includes(lab)) continue;
    const rest = lines[i] + ' ' + (lines[i + 1] || ''); const m = rest.match(/(\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2})/g); if (m) return parseAmount(m[0]); }
  return null;
}
const coreTokens = (tp) => Object.entries(tp.k).filter(([, c]) => c >= Math.max(1, tp.n / 2)).map(([w]) => w);
function jaccard(a, b) { const A = new Set(a), B = new Set(b); let i = 0; for (const x of A) if (B.has(x)) i++; const u = A.size + B.size - i; return u ? i / u : 0; }
function templateMatch(text, sender) {
  const toks = tokens(text); if (toks.length < 8) return null; const sn = sender ? norm(sender) : '';
  let best = null, bs = 0;
  for (const tp of S.learn.t || []) {
    if (!areaById(tp.a)) continue;
    const v = jaccard(coreTokens(tp), toks) + (sn && tp.s && (sn === tp.s || sn.includes(tp.s) || tp.s.includes(sn)) ? 0.15 : 0);
    if (v > bs) { bs = v; best = tp; }
  }
  return best && bs >= 0.4 ? { tp: best, sim: Math.min(1, bs) } : null;
}
/* Lernen aus Korrekturen: falsch gelesene Wörter → richtige Schreibweise (wird künftig direkt nach der Texterkennung ersetzt) */
function levDist(a, b) { const m = a.length, n = b.length; if (!m || !n) return m + n; let p = Array.from({ length: n + 1 }, (_, j) => j); for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; }
function learnFix(wrong, right) {
  const W = String(wrong).split(/\s+/), R = String(right).split(/\s+/); if (W.length !== R.length) return;
  const fx = (S.learn.fix ||= {}); let n = 0;
  W.forEach((w, i) => { const r = R[i]; if (w !== r && w.length >= 3 && levDist(norm(w), norm(r)) <= Math.max(2, Math.floor(r.length / 3))) { fx[norm(w)] = r; n++; } });
  if (n) saveLearn();
}
/* Lernen aus Korrekturen: Absender → Dokumenttyp */
function learnType(d, detected) {
  if (!d.sender) return; const sn = norm(d.sender); const ty = docType(d);
  const m = ((S.learn.ty ||= {})[sn] ||= {}); m[ty] = (m[ty] || 0) + (detected && detected !== ty ? 2 : 1);
  saveLearn();
}
/* Regelwerk-Bereich → Bereich der App (vorhanden oder neu anzulegen) */
function areaForRule(rid, dtype, P) {
  const by = (fn) => { const x = allAreas().find((y) => !y.area.archived && fn(y.area)); return x ? x.area.id : null; };
  const t = P ? P.nt : '';
  switch (rid) {
    case 'lohn': {
      const inc = allAreas().filter((x) => x.area.key && x.area.key.startsWith('income-') && x.area.key !== 'income-rente' && !x.area.archived).map((x) => x.area);
      const want = /entgeltabrechnung|gehaltsabrechnung|lohnabrechnung|verdienstabrechnung|bruttolohn|tarifgruppe/.test(t) ? 'income-angestellt' : /versorgungsbezuege|ruhegehalt/.test(t) ? 'income-pension' : 'income-beamter';
      const a = inc.find((x) => x.key === want) || inc[0] || allAreas().map((x) => x.area).find((x) => x.rk === 'lohn');
      return a ? a.id : null;
    }
    case 'rente': {
      const ri = by((a) => a.key === 'income-rente');
      if (ri && /rentenbescheid|rentenanpassung|rentenbezug|rente wegen alters|altersrente/.test(t)) return ri;
      return by((a) => a.rk === 'rente' || a.key === 'altersvorsorge');
    }
    case 'arzt': return dtype === 'termin' || /termin/.test(t) && !/rechnung|liquidation/.test(t) ? by((a) => a.appt) || by((a) => a.rk === 'arzt') : by((a) => a.rk === 'kv' || a.key === 'health');
    case 'behoerde': if (['bussgeld', 'anhoerung'].includes(dtype) && /kennzeichen|fahrzeug|kfz|geschwindigkeit|parken|parkverstoss|halteverbot/.test(t)) { const au = by((a) => a.rk === 'auto'); if (au) return au; } break;
    case 'avfoerd': return by((a) => a.rk === 'rente' || a.key === 'altersvorsorge');
    case 'dienst': { const b = by((a) => a.key === 'income-beamter'); if (b) return b; break; }
    case 'kv': return by((a) => a.rk === 'kv' || a.key === 'health');
    case 'steuern': return by((a) => a.rk === 'steuern' || a.key === 'finanzamt');
  }
  const ex = by((a) => a.rk === rid); if (ex) return ex;
  return VAREAS[rid] ? 'v:' + rid : null;
}
const AUTO_K = 0.75;
function analyzeText(text, opts = {}) {
  const out = { subByArea: {}, candidates: [], hits: [], marks: [], warnings: [], ids: {} };
  if (!text || text.replace(/\s/g, '').length < 15) return out;
  const P = rxPrep(text); const t = P.nt;
  const senders = []; for (const g of groups()) for (const a of g.areas) for (const s of a.senders || []) senders.push(s);
  for (const s of Object.keys(S.sugg.sender || {})) senders.push(s);
  const X = rxExtract(P, { senders });
  Object.assign(out, { sender: X.sender, subject: X.subject, ids: X.ids, date: X.date, year: X.year, period: X.period, amount: X.amount, mode: X.mode, paid: X.paid,
    due: X.due, dueNote: X.dueNote, installments: X.installments, apptDate: X.apptDate, apptTime: X.apptTime, fuel: X.fuel, contract: X.contract, effective: X.effective,
    validUntil: X.validUntil, issued: X.issued, delivery: X.delivery, appealDue: X.appealDue, prevBescheid: X.prevBescheid, lastschrift: X.lastschrift, debitDate: X.debitDate,
    verrechnung: X.verrechnung, cash: X.cash, hasRbb: X.hasRbb, lohn: X.lohn, lohnTitle: X.lohnTitle });
  // ---------- Dokumenttyp ----------
  const sn = X.sender ? norm(X.sender) : '';
  const T = rxTypes(P, X, { senderType: sn && S.learn.ty ? S.learn.ty[sn] : null });
  out.dtype = T.dtype; out.typeConf = T.conf; out.typeHits = T.hits; out.flags = T.flags; out.typeRules = T.rules;
  if (X.fuel) { out.dtype = 'kassenbon'; out.typeConf = Math.max(out.typeConf, 0.9); out.typeHits = ['Tankbeleg', ...T.hits]; }
  // Gleicher Aufbau wie ein früher abgelegtes Dokument? → Art, Monat, Brutto, Betrag an der gelernten Stelle
  const LM = opts.noLearn ? null : layoutMatch(opts.layout);
  if (LM) {
    const { L, T } = LM; const W = opts.layout.words, dim = opts.layout.dim; out.learned = []; out.layoutMiss = [];
    out.layout = { n: L.n || 1, sim: LM.sim };
    if (L.ty && LM.sim >= 0.5 && !(out.typeConf >= 0.9 && ['mahnung', 'inkasso', 'mahnbescheid', 'vollstreckung', 'aenderung'].includes(out.dtype))) { out.dtype = L.ty; out.typeConf = Math.max(out.typeConf || 0, Math.min(0.97, 0.55 + LM.sim * 0.45)); out.typeHits = [`Aufbau wie ${L.n || 1} frühere${(L.n || 1) === 1 ? 's' : ''} Dokument${(L.n || 1) === 1 ? '' : 'e'}`, ...(out.typeHits || [])]; }
    for (const k of ['month', 'brutto', 'amount']) {
      const fdef = (L.f || {})[k]; if (!fdef) continue;
      const r = readAt(W, dim, fdef, T, k);
      if (r.v == null) { out.layoutMiss.push({ k, box: r.box }); continue; }
      if (k === 'month') { const from = r.v + '-01'; out.period = { from, to: lastOfMonth(from) }; out.year = +r.v.slice(0, 4); out.learned.push('Monat'); }
      if (k === 'brutto') { out.lohn = { ...(out.lohn || {}), brutto: r.v }; out.learned.push('Brutto'); }
      if (k === 'amount') { out.amount = r.v; out.mode = out.mode || L.m || (out.dtype === 'lohn' ? 'credit' : null); if (out.dtype === 'lohn') out.lohn = { ...(out.lohn || {}), payout: r.v }; out.learned.push(out.dtype === 'lohn' ? 'Auszahlung' : 'Betrag'); }
    }
    if (L.sn && (!out.sender || SV_RX.test(norm(out.sender)))) out.sender = L.sn;
    if (out.dtype === 'lohn' && !out.lohnTitle) out.lohnTitle = /bezuege/.test(norm(L.tp || '')) ? 'Bezügemitteilung' : 'Gehaltsabrechnung';
  }
  // Art vor Absender: Eine Lohn-/Bezügeabrechnung gehört immer zu Lohn/Bezüge – Krankenkasse (AOK …), Finanzamt, Rentenversicherung stehen nur als Abzug darauf
  const lohnDoc = out.dtype === 'lohn' && (X.lohnCtx || out.typeConf >= 0.6);
  let lohnTo = null;
  if (lohnDoc) { const ta = (S.learn.tyArea || {}).lohn; const ok = ta && areaById(ta.a) && !areaById(ta.a).area.archived; lohnTo = ok ? ta : { a: areaForRule('lohn', 'lohn', P), b: null }; if (!lohnTo.a) lohnTo = null; }
  // ---------- Themenbereich: Regelwerk + eigene Stichwörter + Gelerntes + Vorlagen ----------
  const RA = rxAreas(P, X);
  const areaSc = {}, rule = {}, reasons = {}, subSc = {};
  const ruleAreas = {};
  for (const r of RA) {
    const aid = areaForRule(r.id, out.dtype, P); if (!aid) continue;
    if (!rule[aid] || r.S > rule[aid].S) { rule[aid] = r; ruleAreas[aid] = r.id; }
  }
  const allA = [...allAreas()]; for (const aid of Object.keys(rule)) if (aid.startsWith('v:')) allA.push(areaById(aid));
  for (const { area: a } of allA) {
    let sc = 0; const hit = [];
    for (const k of a.keywords || []) if (hasKw(t, k)) { sc += 2; hit.push(k); }
    for (const s of a.senders || []) if (norm(s).length >= 5 && hasKw(P.H.ntk, s)) { sc += 5; hit.push(s); }
    let bs = 0;
    for (const s of a.subs) { let ss = 0; for (const k of s.keywords || []) if (hasKw(t, k)) { ss += norm(k).length >= 15 ? 4 : norm(k).length > 8 ? 3 : 2; hit.push(k); } subSc[a.id + '|' + s.id] = ss; if (ss > bs) bs = ss; }
    sc += bs * 0.6;
    const r = rule[a.id];
    areaSc[a.id] = Math.max(sc, r ? r.S : 0);
    reasons[a.id] = r && r.S >= sc ? r.hits.slice(0, 3) : hit.length ? ['Stichwörter: ' + [...new Set(hit)].slice(0, 3).join(', ')] : [];
  }
  const Ls = opts.noLearn ? { res: {}, why: {}, top: null } : learnedScores(text, t);
  if (lohnTo) { for (const k of Object.keys(Ls.res)) if (k.split('|')[0] !== lohnTo.a) delete Ls.res[k]; if (Ls.top && Ls.top.k.split('|')[0] !== lohnTo.a) Ls.top = null; }
  for (const [k, v] of Object.entries(Ls.res)) {
    const [aid, sId] = k.split('|'); if (!areaById(aid)) continue;
    areaSc[aid] = (areaSc[aid] || 0) + v; if (sId) subSc[k] = (subSc[k] || 0) + v;
    reasons[aid] = [...(Ls.why[k] || []), ...(reasons[aid] || [])];
  }
  if (X.fuel) for (const { area: a } of allAreas()) for (const s2 of a.subs) if (s2.name === 'Tankbelege') { areaSc[a.id] = (areaSc[a.id] || 0) + 8; subSc[a.id + '|' + s2.id] = (subSc[a.id + '|' + s2.id] || 0) + 8; reasons[a.id] = ['Tankbeleg erkannt', ...(reasons[a.id] || [])]; }
  if (X.apptDate && out.dtype === 'termin') for (const { area: a } of allAreas()) if (a.appt && (areaSc[a.id] || 0) > 0) { areaSc[a.id] += 6; reasons[a.id] = ['Termin erkannt', ...(reasons[a.id] || [])]; }
  // Vorlage (gleiches Dokument schon einmal abgelegt) – gelernte Zuordnung hat Vorrang (Regel 7)
  let tm = opts.noTemplate ? null : templateMatch(text, X.sender);
  if (tm && lohnDoc && tm.tp.ty !== 'lohn') tm = null;
  if (tm && LM) tm = null; // optischer Vergleich ist genauer als der Wortvergleich // Vorlage eines anderen Dokuments (z. B. AOK-Schreiben) nicht auf Lohnabrechnung anwenden
  let forced = null;
  if (tm && tm.sim >= 0.5) {
    const lab = tm.tp.lab || {}; out.learned = [];
    if (lab.amount) { const v = valueAfterLabel(text, lab.amount); if (v) { out.amount = v; out.learned.push('Betrag'); if (out.lohn) out.lohn.payout = v; } }
    if (lab.brutto && out.lohn) { const v = valueAfterLabel(text, lab.brutto); if (v) { out.lohn.brutto = v; out.learned.push('Brutto'); } }
    const k = tm.tp.a + '|' + tm.tp.b; out.template = { title: tm.tp.tp, n: tm.tp.n, sim: tm.sim, ty: tm.tp.ty, mode: tm.tp.m, tags: tm.tp.tag || [] };
    forced = tm.tp.a; subSc[k] = (subSc[k] || 0) + 20; reasons[tm.tp.a] = [`wie ${tm.tp.n} frühere${tm.tp.n === 1 ? 's' : ''} Dokument${tm.tp.n === 1 ? '' : 'e'}`, ...(reasons[tm.tp.a] || [])];
    const strongType = ['mahnung', 'inkasso', 'mahnbescheid', 'vollstreckung', 'aenderung', 'kuendigung', 'preisaenderung', 'mieterhoehung', 'lohn'].includes(out.dtype);
    if (tm.tp.ty && tm.tp.ty !== out.dtype && !strongType && (out.typeConf < AUTO_K || tm.sim >= 0.65)) { out.dtype = tm.tp.ty; out.typeConf = Math.max(0.8, tm.sim); out.typeHits = ['Gelernt: wie frühere Dokumente', ...out.typeHits]; }
  } else if (Ls.top && areaById(Ls.top.k.split('|')[0])) forced = Ls.top.k.split('|')[0];
  for (const aid of Object.keys(areaSc)) { const x = areaById(aid); if (x && x.area.archived) areaSc[aid] *= 0.6; }
  if (lohnTo) {
    forced = lohnTo.a; for (const aid of Object.keys(areaSc)) if (aid !== lohnTo.a) areaSc[aid] *= 0.3;
    if (lohnTo.b) subSc[lohnTo.a + '|' + lohnTo.b] = (subSc[lohnTo.a + '|' + lohnTo.b] || 0) + 20;
    reasons[lohnTo.a] = ['Lohn-/Bezügeabrechnung erkannt', ...(reasons[lohnTo.a] || []).filter((x) => !/^Lohn/.test(x))];
  }
  if (LM && LM.L.a && areaById(LM.L.a)) {
    forced = LM.L.a; for (const aid of Object.keys(areaSc)) if (aid !== forced) areaSc[aid] *= 0.3;
    if (LM.L.b) subSc[forced + '|' + LM.L.b] = (subSc[forced + '|' + LM.L.b] || 0) + 30;
    reasons[forced] = [`gleicher Aufbau wie ${LM.L.n || 1}× abgelegt`, ...(reasons[forced] || [])];
    if (!out.template && LM.L.tp) out.template = { title: LM.L.tp, n: LM.L.n || 1, sim: LM.sim, ty: LM.L.ty, mode: LM.L.m, tags: [] };
  }
  if (forced) { const others = Object.entries(areaSc).filter(([a]) => a !== forced).map(([, v]) => v); areaSc[forced] = Math.max(areaSc[forced] || 0, Math.max(0, ...others) + 6); }
  const subFit = (s) => (/kündigung/i.test(s.name) ? (out.dtype === 'kuendigung' ? 8 : -100) : /bußgeld/i.test(s.name) && ['bussgeld', 'anhoerung'].includes(out.dtype) ? 8 : /mahn|inkasso|vollstreck/i.test(s.name) && ['mahnbescheid', 'vollstreckung', 'inkasso'].includes(out.dtype) ? 6 : 0);
  const bestSub = (aid) => { const ar = areaById(aid); if (!ar) return null; let b = null, bv = 0; for (const s of ar.area.subs) { const v = (subSc[aid + '|' + s.id] || 0) + subFit(s); if (v > bv) { bv = v; b = s.id; } } return b; };
  for (const aid of Object.keys(areaSc)) { const b = bestSub(aid); if (b) out.subByArea[aid] = b; }
  const ranked = Object.entries(areaSc).filter(([aid, v]) => v >= 2 && areaById(aid)).sort((a, b) => b[1] - a[1]);
  const S1 = ranked[0] ? ranked[0][1] : 0, S2 = ranked[1] ? ranked[1][1] : 0;
  let K = S1 > 0 ? S1 / (S1 + S2) : 0; if (forced && ranked[0] && ranked[0][0] === forced) K = Math.max(K, 0.8);
  out.areaConf = K; out.areaScore = S1;
  out.areaMode = !ranked.length ? 'none' : K >= AUTO_K && S1 >= 5 ? 'auto' : K >= 0.5 && S1 >= 5 ? 'suggest' : 'unsure';
  const top3 = ranked.slice(0, 3); const tot3 = top3.reduce((s, x) => s + x[1], 0);
  for (const [aid, v] of top3) out.candidates.push({ areaId: aid, subId: out.subByArea[aid] || null, conf: aid === ranked[0][0] ? K : v / (S1 + v), score: v, reasons: [...new Set(reasons[aid] || [])].slice(0, 3), rid: ruleAreas[aid] || null, virtual: aid.startsWith('v:') });
  void tot3;
  if (out.candidates.length) { out.areaId = out.candidates[0].areaId; out.subId = out.candidates[0].subId; out.rid = out.candidates[0].rid || (areaById(out.areaId) || { area: {} }).area.rk || null; }
  // ---------- Recht, Branche, Markierungen ----------
  out.law = rxLaw(out.rid, P, out.dtype);
  out.sector = rxSector(out.rid, P);
  out.nk = out.dtype === 'abrechnung' && /nebenkosten|betriebskosten|heizkosten/.test(t);
  out.widerruf = !!T.flags.widerruf;
  out.fs = /fuehrerschein|fahrerlaubnis/.test(t);
  if (out.flags.copy || out.flags.draft) { out.warnings.push(out.flags.copy ? 'Kopie/Duplikat erkannt – es wird keine Zahlungsaufgabe angelegt.' : 'Entwurf/Muster erkannt – es wird keine Zahlungsaufgabe angelegt.'); }
  // Zahlungsrichtung je Dokumenttyp
  let mode = out.mode;
  if (out.amount != null && !mode) mode = ['rechnung', 'mahnung', 'inkasso', 'kassenbon', 'abrechnung', 'bussgeld', 'mahnbescheid', 'vollstreckung'].includes(out.dtype) ? 'pay' : out.dtype === 'gutschrift' ? 'credit' : null;
  if (out.dtype === 'gutschrift' && out.amount != null) mode = 'credit';
  out.mode = mode;
  out.marks = rxMarks(P, out.dtype, out.rid, X, mode);
  if (out.marks.includes('handwerker')) for (const c of out.candidates) { const ar = areaById(c.areaId); const hs = ar && ar.area.subs.find((x) => /handwerk/i.test(x.name)); if (hs) { c.subId = hs.id; out.subByArea[c.areaId] = hs.id; if (c.areaId === out.areaId) out.subId = hs.id; } }
  if (out.marks.includes('handwerker') && X.cash) out.warnings.push('Barzahlung erkannt: Für die Steuerermäßigung (Handwerker/haushaltsnah) sind Rechnung und Überweisung nötig (§ 35a Abs. 5 EStG).');
  if (X.verrechnung) out.warnings.push('Betrag wird verrechnet – keine Zahlungsaufgabe nötig.');
  if (out.dtype === 'inkasso') out.warnings.push('Inkasso: Forderung genau prüfen und mit der ursprünglichen Rechnung verknüpfen. Wird nie automatisch als erledigt markiert.');
  if (out.flags.provisional) out.warnings.push('Vorläufig bzw. unter Vorbehalt der Nachprüfung – der Bescheid kann noch geändert werden.');
  out.ref = rxRef(X.ids, out.dtype);
  out.hits = [...new Set([...(out.typeHits || []), ...(out.candidates[0] ? out.candidates[0].reasons : [])])].slice(0, 14);
  return out;
}
const shortSender = (s) => String(s || '').replace(/\s+(gmbh\s*&\s*co\.?\s*kg|gmbh|mbh|ag|se|kg|e\.\s?v\.|kgaa|ohg|ug \(haftungsbeschränkt\))(?=$|[\s,.])\.?/gi, '').replace(/\s*,.*$/, '').replace(/\s+[–—-]\s+.*$/, '').replace(/\s{2,}/g, ' ').trim().replace(/^Landesamt für Steuern und Finanzen$/, 'LSF Sachsen').replace(/^(.{0,32})(\s.*)?$/, (m, a2) => a2).trim();
const MONTHS_DE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
function periodLabel(f) {
  const a = f.periodFrom, b = f.periodTo;
  if (a && b) {
    if (a.slice(5) === '01-01' && b.slice(5) === '12-31' && a.slice(0, 4) === b.slice(0, 4)) return a.slice(0, 4);
    if (a.slice(0, 7) === b.slice(0, 7)) return `${MONTHS_DE[+a.slice(5, 7) - 1]} ${a.slice(0, 4)}`;
    return `${a.slice(5, 7)}/${a.slice(0, 4)}–${b.slice(5, 7)}/${b.slice(0, 4)}`;
  }
  return '';
}
/* Titel nach Schema „Typ – Absender – Bezugszeitraum“ (Abschnitt 5) */
function suggestTitle(f) {
  const ar = areaById(f.areaId); const s = ar ? subOf(ar.area, f.subId) : null;
  let base = s ? s.t || s.name : '';
  const dt = f.dtype || 'dok';
  if (dt === 'lohn') base = (F && F.ana && F.ana.lohnTitle) || (/bezüge/i.test(base) ? 'Bezügemitteilung' : 'Gehaltsabrechnung');
  if (!base || ['mahnung', 'aenderung', 'kuendigung', 'preisaenderung', 'mieterhoehung', 'inkasso', 'mahnbescheid', 'vollstreckung', 'bestellung', 'antrag'].includes(dt)) base = dt === 'dok' || dt === 'schreiben' ? base || 'Schreiben' : dtLabel(dt).split(' / ')[0];
  if (!base) return '';
  let per = periodLabel(f);
  if (!per) { if (s && s.monthly && f.date) per = f.date.slice(5, 7) + '/' + f.date.slice(0, 4); else if (ar && ar.area.useYears && f.year && ['bescheid', 'aenderung', 'vorlaeufig', 'bescheinigung', 'abrechnung'].includes(dt)) per = String(f.year); }
  const snd = f.sender ? shortSender(f.sender) : '';
  return [base, snd && !norm(base).includes(norm(snd)) ? snd : '', per].filter(Boolean).join(' – ');
}
/* 6 Zugehörigkeit: Vorgang über gleiche Kennnummer, sonst gleicher Absender + Betrag innerhalb von 90 Tagen */
const normId = (v) => String(v || '').replace(/[\s.\-\/]/g, '').toUpperCase();
/* Vorgangsnummern: dauerhafte Nummern (Steuer-ID, Versicherten-, Kunden-, Personalnummer …) verbinden keinen einzelnen Vorgang */
const TX_IDS = ['aktenzeichen', 'geschaeftszeichen', 'kassenzeichen', 'rechnungsnummer', 'vertragsnummer', 'versicherungsnummer', 'geschaeftsnummer', 'buchungsnummer', 'bestellnummer', 'vorgangsnummer', 'sendungsnummer', 'seriennummer', 'artikelnummer'];
const ALL_IDS_X = ['iban', 'glaeubigerid', 'mandatsref'];
function findLinks(f, ana, selfId) {
  const src = (ana && ana.ids) || f.ids || {};
  const idsAll = new Set(Object.entries(src).filter(([k]) => !ALL_IDS_X.includes(k)).map(([, v]) => normId(v)).filter((v) => v.length >= 5));
  const ids = new Set(Object.entries(src).filter(([k]) => TX_IDS.includes(k)).map(([, v]) => normId(v)).filter((v) => v.length >= 5));
  const fy = f.year ? +f.year : null;
  const out = []; const dt = f.dtype || 'dok'; const sn = f.sender ? norm(f.sender) : ''; const amt = parseAmount(f.amount);
  for (const d of S.docs) {
    if (d.id === selfId) continue;
    const dAll = new Set([...Object.entries(d.ids || {}).filter(([k]) => !ALL_IDS_X.includes(k)).map(([, v]) => normId(v)), normId(d.ref)].filter((v) => v.length >= 5));
    const dTx = new Set(Object.entries(d.ids || {}).filter(([k]) => TX_IDS.includes(k)).map(([, v]) => normId(v)).filter((v) => v.length >= 5));
    const common = [...ids].some((x) => dTx.has(x) || dAll.has(x) && !Object.values(d.ids || {}).length);
    const commonAll = [...idsAll].some((x) => dAll.has(x));
    const sameSender = sn && d.sender && (norm(d.sender) === sn || norm(d.sender).includes(sn) || sn.includes(norm(d.sender)));
    const dd = docType(d); let rule = null, why = '';
    if (dt === 'mahnung' && ['rechnung', 'abrechnung'].includes(dd) && (common || (sameSender && amt && d.amount && Math.abs(amt - d.amount) < amt * 0.2))) { rule = 'supersede'; why = 'Mahnung zu dieser Rechnung'; }
    else if (dt === 'inkasso' && ['rechnung', 'mahnung', 'abrechnung'].includes(dd) && common) { rule = 'supersede'; why = 'Inkasso zu dieser Forderung'; }
    else if (dt === 'aenderung' && dtFam(dd) === 'bescheid' && (commonAll || sameSender) && (f.prevBescheid ? d.date === f.prevBescheid : fy && docYear(d) === fy)) { rule = 'supersede'; why = 'ändert diesen Bescheid' + (f.prevBescheid ? ` vom ${fmtDate(f.prevBescheid)}` : ''); }
    else if ((dt === 'gutschrift' || f.mode === 'credit') && d.mode === 'refund' && ['offen', 'eingereicht'].includes(d.status) && (common || (amt && d.amount && Math.abs(amt - d.amount) < 0.01))) { rule = 'refund'; why = 'Erstattung zu dieser Rechnung'; }
    else if (dt === 'kuendigung' && d.kind === 'vertrag' && !d.cancelled && (commonAll || sameSender)) { rule = 'cancel'; why = 'Kündigung dieses Vertrags'; }
    else if (dt === 'preisaenderung' && d.kind === 'vertrag' && d.cActive !== false && (commonAll || sameSender)) { rule = 'price'; why = 'Änderung zu diesem Vertrag'; }
    else if (common) { rule = 'link'; why = 'gleiche Nummer'; }
    else if (sameSender && amt && d.amount != null && Math.abs(amt - d.amount) < 0.01 && f.date && d.date && Math.abs(fromIso(f.date) - fromIso(d.date)) <= 90 * 86400000) { rule = 'link'; why = 'gleicher Absender und Betrag (≤ 90 Tage)'; }
    if (rule) out.push({ id: d.id, rule, why, on: common || rule !== 'link' });
  }
  return out.slice(0, 5);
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
    else if (p0 === 'a' && p2 === 'y' && parts[4] === 's') html = viewYearSub(p1, +p3, parts[5]);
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
    else if (p0 === 'aufraeumen') html = viewCleanup();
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
  if (d.superseded) return `<span class="pill grey">${dtFam(docType(d)) === 'bescheid' ? 'geändert' : 'gemahnt'}</span>`;
  if (d.mode && d.mode !== 'none' && d.status) return `<span class="pill ${STATUS_CLS[d.status] || 'grey'}">${esc(statusLabel(d))}</span>`;
  const io = instOpen(d).length; if (io) return `<span class="pill warn">${io} Rate${io === 1 ? '' : 'n'} offen</span>`;
  if (d.apptDate && d.apptDate >= today()) return `<span class="pill info">Termin ${fmtDate(d.apptDate).slice(0, 6)}</span>`;
  if (d.due && !d.dueDone && d.due >= addDays(today(), -30)) return `<span class="pill ${rxAmpel(daysUntil(d.due)).cls}">Frist ${fmtDate(d.due).slice(0, 6)}</span>`;
  if (d.kind === 'bescheid' && !d.reviewed && !d.appealFiled) { const ap = appealOf(d); if (ap && ap >= today()) return `<span class="pill pur">Zu prüfen</span>`; }
  if (d.appealFiled) return '<span class="pill rose">Einspruch eingelegt</span>';
  return '';
}
function docRow(d, o = {}) {
  const ar = areaById(d.areaId);
  const meta = [d.date ? fmtDate(d.date) : '', o.showArea && ar ? ar.area.name : '', d.sender || ''].filter(Boolean).join(' · ');
  const th = d.files && d.files[0];
  return `<a class="doc" href="#/d/${d.id}"><div class="thumb">${th ? `<img data-thumb="${th}" alt="">` : icon(KIND_ICON[d.kind] || 'file')}</div>
    <div class="dmain"><div class="dtitle">${esc(d.title || 'Ohne Titel')}</div><div class="dmeta">${esc(meta || dtLabel(docType(d)))}</div>${o.snippet ? `<div class="snip">${o.snippet}</div>` : ''}</div>
    <div class="dright">${d.amount != null ? `<div class="amt ${d.mode === 'credit' ? 'pos' : ''}">${d.mode === 'credit' ? '+' : ''}${eur(d.amount)}</div>` : ''}${statusPill(d)}</div></a>`;
}
/* Schlichte Ordnerzeile: Punkt (grün = Geld kam, rot = Geld geht ab, grau = ohne Geld) + kurze Bezeichnung */
const moneyDot = (d) => (d.superseded || !d.mode || d.mode === 'none' ? 'n' : d.mode === 'pay' ? 'r' : 'g');
function docLabel(d, year) {
  const a = d.periodFrom, b = d.periodTo; const ar = areaById(d.areaId); const s = ar ? subOf(ar.area, d.subId) : null;
  if (a && b && a.slice(0, 7) === b.slice(0, 7)) return a.slice(5, 7) + '/' + a.slice(0, 4);
  if (docType(d) === 'lohn' && !a) return 'Monat fehlt – ' + (d.title || 'Abrechnung');
  if (s && s.monthly && d.date && !a) return d.date.slice(5, 7) + '/' + d.date.slice(0, 4);
  let t = d.title || dtLabel(docType(d));
  if (year) t = t.split(' – ').filter((x) => x.trim() !== String(year)).join(' – ') || t;
  return t;
}
const docSortKey = (d) => (docType(d) === 'lohn' && !d.periodFrom ? '9999' : d.periodFrom || d.date || isoOf(new Date(d.created)));
function cleanRow(d, year) {
  const lab = docLabel(d, year); const monthLike = /^\d\d\/\d{4}$/.test(lab);
  const side = isOpen(d) ? '<span class="lo">offen</span>' : !monthLike && d.date ? `<span class="ld">${fmtDate(d.date).slice(0, 6)}</span>` : '';
  return `<a class="lrow" href="#/d/${d.id}"><i class="dot ${moneyDot(d)}"></i><span class="ll">${esc(lab)}</span>${side}${icon('chevR', 'chev')}</a>`;
}
const cleanList = (docs, year) => (docs.length ? `<div class="card">${[...docs].sort((x, y) => docSortKey(x).localeCompare(docSortKey(y)) || (x.created || 0) - (y.created || 0)).map((d) => cleanRow(d, year)).join('')}</div>` : `<div class="card"><div class="empty">${icon('folder')}Noch keine Dokumente</div></div>`);
const docList = (docs, o) => (docs.length ? `<div class="card">${docs.map((d) => docRow(d, o)).join('')}</div>` : `<div class="card"><div class="empty">${icon('folder')}Noch keine Dokumente</div></div>`);
function sumBy(docs, fn) { return docs.reduce((s, d) => s + (fn(d) || 0), 0); }
function moneyStats(docs) {
  docs = docs.filter((d) => !d.superseded); // ersetzte Rechnungen/Bescheide zählen nicht doppelt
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
  const review = S.docs.filter(SFILTER.review[1]).length; const clean = cleanupList().length;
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
    ${review ? `<a class="chip hot" href="#/search?f=review">${icon('landmark')}Zu prüfen<span class="n">${review}</span></a>` : ''}
    ${clean ? `<a class="chip" href="#/aufraeumen">${icon('archive')}Aufräumen<span class="n">${clean}</span></a>` : ''}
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
    parts.push(`<div class="card"><div class="subh"><span>${esc(s.name)}</span><span class="c">${list.length}</span></div>${list.length ? list.map((d) => cleanRow(d)).join('') : '<div class="empty" style="padding:12px">Leer</div>'}</div>`);
  }
  const rest = docs.filter((d) => !subOf(a, d.subId)).sort(byDateDesc);
  if (rest.length) parts.push(`<div class="card"><div class="subh"><span>Ohne Unterpunkt</span><span class="c">${rest.length}</span></div>${rest.map((d) => cleanRow(d)).join('')}</div>`);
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
  const rows = a.subs.map((sb) => ({ id: sb.id, name: sb.name, list: docs.filter((d) => d.subId === sb.id) })).filter((x) => x.list.length);
  const rest = docs.filter((d) => !subOf(a, d.subId)); if (rest.length) rows.push({ id: '-', name: 'Ohne Unterpunkt', list: rest });
  const dots = (list) => ['g', 'r'].map((c) => (list.some((d) => moneyDot(d) === c) ? `<i class="dot ${c}"></i>` : '')).join('');
  return topbar(String(y), { sub: a.name, ic: 'folderFill', col: g.color, fallback: '#/a/' + a.id }) +
    `<div class="section" style="${cvars(g.color)}">
    ${rows.length ? `<div class="card">${rows.map((x) => { const op = x.list.filter(isOpen).length; return `<a class="row tap" href="#/a/${a.id}/y/${y}/s/${x.id}"><div class="ics">${icon('folder')}</div><div class="rt"><div class="rn">${esc(x.name)}</div><div class="rs">${nDok(x.list.length)}${op ? ` · <b style="color:var(--warn)">${op} offen</b>` : ''}</div></div><span class="dots">${dots(x.list)}</span>${icon('chevR', 'chev')}</a>`; }).join('')}</div>` : `<div class="card"><div class="empty">${icon('folder')}In ${y} noch keine Dokumente</div></div>`}
    <div class="lfoot"><button class="linkbtn" data-act="capture" data-area="${a.id}" data-year="${y}">${icon('plus')}Dokument</button>${docs.length ? `<a class="linkbtn" href="#/report/${y}/${a.id}">${icon('chart')}Jahresübersicht</a>` : ''}</div></div>`;
}
function viewYearSub(aid, y, sId) {
  const ar = areaById(aid); if (!ar) return notFound();
  const { area: a, group: g } = ar; const sb = sId === '-' ? null : subOf(a, sId);
  const docs = docsOfArea(a.id).filter((d) => docYear(d) === y && (sb ? d.subId === sb.id : !subOf(a, d.subId)));
  return topbar(sb ? sb.name : 'Ohne Unterpunkt', { sub: `${a.name} · ${y}`, ic: 'folder', col: g.color, fallback: `#/a/${a.id}/y/${y}` }) +
    `<div class="section" style="${cvars(g.color)}">${cleanList(docs, y)}
    <div class="lfoot"><button class="linkbtn" data-act="capture" data-area="${a.id}" data-year="${y}"${sb ? ` data-sub="${sb.id}"` : ''}>${icon('plus')}Dokument</button><span class="small muted legend"><i class="dot g"></i>Geld erhalten <i class="dot r"></i>Geld geht ab <i class="dot n"></i>ohne</span></div></div>`;
}
function viewSub(aid, sId) {
  const ar = areaById(aid); if (!ar) return notFound();
  const { area: a, group: g } = ar; const s = subOf(a, sId); if (!s) return notFound();
  const docs = docsOfArea(a.id).filter((d) => d.subId === s.id).sort(byDateDesc);
  const byY = new Map(); for (const d of docs) { const y = docYear(d) || 'Ohne Jahr'; if (!byY.has(y)) byY.set(y, []); byY.get(y).push(d); }
  return topbar(s.name, { sub: a.name, ic: 'folder', col: g.color, fallback: '#/a/' + a.id, actions: `<button class="iconbtn" data-act="editSub" data-a="${a.id}" data-s="${s.id}" aria-label="Bearbeiten">${icon('edit')}</button>` }) +
    `<div class="section" style="${cvars(g.color)}"><button class="btn soft block" data-act="capture" data-area="${a.id}" data-sub="${s.id}">${icon('plus')}Dokument hinzufügen</button>
    ${docs.length ? [...byY.entries()].map(([y, list]) => `<div class="sec-h"><span>${y}</span><span>${list.length}</span></div>${cleanList(list, y)}`).join('') : `<div class="sec-h"></div>${cleanList([])}`}</div>`;
}
function viewAreaAll(aid) {
  const ar = areaById(aid); if (!ar) return notFound();
  const docs = docsOfArea(aid).sort(byDateDesc);
  return topbar('Alle Dokumente', { sub: ar.area.name, fallback: '#/a/' + aid }) + `<div class="section"><div class="sec-h"><span>${nDok(docs.length)}</span></div>${cleanList(docs)}</div>`;
}
function viewUnsorted() {
  const docs = S.docs.filter((d) => !areaById(d.areaId)).sort(byDateDesc);
  return topbar('Unsortiert') + `<div class="section"><p class="small muted">Dokumente ohne gültigen Bereich. Öffnen und über „Bearbeiten“ einsortieren.</p>${docList(docs)}</div>`;
}
const notFound = () => topbar('Nicht gefunden') + `<div class="section"><div class="card"><div class="empty">${icon('alert')}Dieser Eintrag existiert nicht mehr.</div></div></div>`;

/* ---------- Dokument ---------- */
async function viewDoc(id) {
  const d = S.docs.find((x) => x.id === id); if (!d) return notFound();
  const ar = areaById(d.areaId); const s = ar ? subOf(ar.area, d.subId) : null; const y = docYear(d); const dt = docType(d);
  const kv = [], more = [];
  if (d.periodFrom && d.periodTo) kv.push([dt === 'lohn' ? 'Monat' : 'Zeitraum', periodLabel(d) || `${fmtDate(d.periodFrom)} – ${fmtDate(d.periodTo)}`]);
  if (d.date) kv.push(['Datum', fmtDate(d.date)]);
  if (d.sender) kv.push(['Absender', esc(d.sender)]);
  for (const [k, v] of Object.entries(d.custom || {})) if (v) kv.push([esc(k), /^\d{4}-\d\d-\d\d$/.test(v) ? fmtDate(v) : esc(v)]);
  more.push(['Art', esc(dtLabel(dt))]);
  if (d.received) more.push(['Eingegangen', fmtDate(d.received)]);
  if (d.served) more.push(['Zugestellt', fmtDate(d.served)]);
  if (d.ref) more.push(['Aktenzeichen / Nr.', esc(d.ref)]);
  for (const [k, v] of Object.entries(d.ids || {})) if (v && MASKED.has(k)) more.push([esc(ID_NAMES[k] || k), esc(rxMask(k, v))]);
  const marks = (d.marks || []).filter((k) => MARKS[k]);
  let money = '', acts = '';
  if (d.mode && d.mode !== 'none') {
    const qa = [];
    if (d.mode === 'pay' && ['offen', 'lastschrift'].includes(d.status)) qa.push(['bezahlt', d.status === 'lastschrift' ? 'Abgebucht' : 'Als bezahlt markieren', 'check']);
    if (d.mode === 'refund' && d.status === 'offen') qa.push(['eingereicht', 'Als eingereicht markieren', 'upload']);
    if (d.mode === 'refund' && d.status === 'eingereicht') qa.push(['erstattet', 'Erstattet', 'check'], ['teilweise', 'Teilweise', 'euro'], ['abgelehnt', 'Abgelehnt', 'x']);
    if (d.mode === 'credit' && d.status === 'erwartet') qa.push(['erhalten', 'Geld erhalten', 'check']);
    const rows = [];
    if (d.brutto != null) rows.push(['Brutto', eur(d.brutto)]);
    if (d.due) rows.push([d.mode === 'refund' ? 'Einreichen bis' : d.status === 'lastschrift' ? 'Abbuchung am' : d.mode === 'credit' ? 'Erwartet bis' : 'Fällig', fmtDate(d.due) + dueHint(d.due, isOpen(d))]);
    if (d.submitted) rows.push(['Eingereicht am', fmtDate(d.submitted)]);
    if (d.mode === 'refund' && d.refunded != null) rows.push(['Erstattet', eur(d.refunded)]);
    if (d.doneDate && d.mode !== 'credit') more.push(['Erledigt am', fmtDate(d.doneDate)]);
    const sign = d.mode === 'pay' ? '−' : '+';
    money = `<div class="sumamt"><i class="dot ${moneyDot(d)}"></i><span class="bigamt ${d.mode === 'pay' ? 'neg' : 'pos'}">${d.amount != null ? sign + ' ' + eur(d.amount) : '–'}</span><span class="small muted">${dt === 'lohn' ? 'Auszahlung' : esc(modeLabel(dt, d.mode))}</span>${statusPill(d)}</div>
      ${d.status === 'lastschrift' ? `<div class="rnote">Wird per Lastschrift abgebucht, danach automatisch „Bezahlt“.</div>` : ''}
`;
    kv.unshift(...rows);
    acts = `${qa.length && !d.superseded ? `<div class="actions">${qa.map(([v, l, ic]) => `<button class="btn sm ${v === 'abgelehnt' ? 'danger' : 'soft'}" data-act="quick" data-id="${d.id}" data-v="${v}">${icon(ic)}${l}</button>`).join('')}</div>` : ''}
      ${d.due && mainOpen(d) ? `<div class="actions">${calBtn(d, calType(d), d.due)}</div>` : ''}`;
  }
  // Fristen aus dem Regelwerk
  const legal = docDeadlines(d, true).filter((x) => !['Termin', 'Rate fällig', 'Frist', 'Abbuchung', calType(d)].includes(x.type) && !(ar && (ar.area.fields || []).some((cf) => cf.name === x.type)));
  let fristen = '';
  const infoOnly = (x) => /Gewährleistung|Verjährung|Aufbewahr|Garantie/.test(x.type);
  for (const x of legal.filter(infoOnly)) more.push([esc(x.type), fmtDate(x.date)]);
  legal.splice(0, legal.length, ...legal.filter((x) => !infoOnly(x)));
  const fristAktuell = legal.some((x) => x.date && x.date >= today()) || (d.kind === 'bescheid' && d.appealWatch !== false && !d.superseded && !d.reviewed && !d.appealFiled && (appealOf(d) || '') >= today());
  if (fristAktuell) {
    const isB = d.kind === 'bescheid' && d.appealWatch !== false && !d.superseded;
    const st = d.appealFiled ? `<span class="pill rose">Einspruch/Widerspruch eingelegt${d.appealFiledDate ? ' am ' + fmtDate(d.appealFiledDate) : ''}</span>` : d.reviewed ? `<span class="pill ok">geprüft</span>` : isB ? '<span class="pill pur">Zu prüfen</span>' : '';
    fristen = `<div class="card pad"><div class="cardh">${icon('clock')}Fristen ${st}</div>${legal.map((x) => dlRow(x, true)).join('') || '<div class="small muted">Für die Berechnung fehlt das Datum des Schreibens.</div>'}
      ${isB ? `<div class="rnote">Bekanntgabe am 4. Tag nach Aufgabe zur Post. Maßgeblich ist die Rechtsbehelfsbelehrung im Bescheid. ${d.served ? '' : ['mahnbescheid', 'vollstreckung', 'bussgeld'].includes(dt) ? 'Zustelldatum (Umschlag) unter „Bearbeiten“ eintragen. ' : ''}</div>
      <div class="actions">${!d.reviewed && !d.appealFiled ? `<button class="btn sm soft" data-act="reviewDoc" data-id="${d.id}">${icon('check')}Geprüft – alles korrekt</button><button class="btn sm" data-act="appealFiled" data-id="${d.id}">${icon('landmark')}Einspruch eingelegt</button>` : `<button class="btn sm" data-act="reviewReset" data-id="${d.id}">${icon('rotate')}Wieder offen</button>`}</div>` : ''}</div>`;
  }
  let extra = '';
  if (d.apptDate) {
    const n = daysUntil(d.apptDate);
    extra += `<div class="card pad"><div class="cardh">${icon('calendar')}Termin</div><div class="big2">${weekday(d.apptDate)}, ${fmtDate(d.apptDate)}${d.apptTime ? ' · ' + d.apptTime + ' Uhr' : ''}</div>
      <div style="margin-top:6px">${n >= 0 ? `<span class="pill ${n <= 3 ? 'warn' : 'info'}">${n === 0 ? 'heute' : n === 1 ? 'morgen' : 'in ' + n + ' Tagen'}</span>` : '<span class="pill grey">vorbei</span>'}</div>
      ${n >= 0 ? `<div class="actions">${calBtn(d, 'Termin', d.apptDate, d.apptTime)}</div>` : ''}</div>`;
  }
  if ((!d.mode || d.mode === 'none') && d.due) {
    extra += `<div class="card pad"><div class="cardh">${icon('clock')}Frist</div><div class="big2">${fmtDate(d.due)} ${d.dueDone ? '<span class="pill ok">erledigt</span>' : dueHint(d.due, true)}</div>${d.dueNote ? `<div class="rnote">${esc(d.dueNote)}</div>` : ''}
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
    const mc = monthlyCost(d); const rows = [];
    rows.push(['Status', d.cActive === false ? 'beendet' : d.cancelled ? 'gekündigt' + (d.cEnd ? ' zum ' + fmtDate(d.cEnd) : '') : 'läuft']);
    if (d.cStart) rows.push(['Beginn', fmtDate(d.cStart)]);
    if (d.cEnd) rows.push(['Laufzeit bis', fmtDate(d.cEnd) + (d.autoRenew ? ' <span class="small muted">(verlängert sich)</span>' : '')]);
    if (d.cNotice) rows.push(['Kündigungsfrist', NOTICE[d.cNotice] || d.cNotice]);
    if (d.cCost != null) rows.push(['Kosten', `${eur(d.cCost)} ${INTERVAL[d.cInterval || 'm'][0]}${mc != null && d.cInterval && d.cInterval !== 'm' ? ` (≈ ${eur(mc)}/Monat)` : ''}`]);
    contract = `<div class="card pad"><div class="small muted" style="margin-bottom:8px">Vertrag</div><dl class="kv">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></div>`;
  }
  // Vorgang (Verknüpfungen in beide Richtungen)
  const linked = [...new Set([...(d.links || []), ...S.docs.filter((x) => (x.links || []).includes(d.id)).map((x) => x.id)])].map((lid) => S.docs.find((x) => x.id === lid)).filter(Boolean);
  const sup = d.superseded ? S.docs.find((x) => x.id === d.superseded) : null;
  const vorgang = linked.length ? `<div class="card"><div class="subh">Gehört zusammen mit<span class="c">${linked.length}</span></div>${sup ? `<div class="rnote" style="padding:10px 15px 0">Ersetzt durch „${esc(sup.title)}“ – nur das neueste Dokument zählt.</div>` : ''}${linked.sort(byDateDesc).map((x) => cleanRow(x)).join('')}</div>` : '';
  // Aufbewahrung
  const ret = retentionAdvice(d);
  const keepCard = (() => {
    const ar2 = areaById(d.areaId);
    if (ar2 && ar2.area.retainMonths) { const r = retentionOf(d);
      return `<div class="card pad"><div class="cardh">${icon('clock')}Aufbewahrung</div><div style="font-weight:650">${r ? `Wird am ${fmtDate(r.until)} automatisch aussortiert` : 'Wird dauerhaft behalten'}</div>${r ? `<div class="rnote">${r.months} Monate nach ${d.apptDate ? 'dem Termin' : 'dem Datum'}; danach noch ${TRASH_DAYS} Tage im Papierkorb wiederherstellbar.</div>` : ''}
        <div class="actions"><button class="btn sm ${r ? 'soft' : ''}" data-act="keepDoc" data-id="${d.id}">${icon(r ? 'star' : 'clock')}${r ? 'Dauerhaft behalten' : 'Automatisch aussortieren'}</button></div></div>`; }
    if (!ret) return '';
    if (ret.forever) return `<div class="card pad"><div class="cardh">${icon('archive')}Aufbewahrung</div><div style="font-weight:650">Dauerhaft aufbewahren</div><div class="rnote">${esc(ret.basis)}</div></div>`;
    const over = ret.until < today();
    if (ret.pending) return `<div class="card pad"><div class="cardh">${icon('archive')}Aufbewahrung</div><div style="font-weight:650">Aufbewahren mindestens bis ${fmtDate(ret.until)}</div><div class="rnote">${esc(ret.label)} · ${esc(ret.art)}: ${esc(ret.basis)}. Außerdem ${esc(ret.pending)}.</div></div>`;
    return `<div class="card pad"><div class="cardh">${icon('archive')}Aufbewahrung ${over && !d.keep ? '<span class="pill grey">abgelaufen</span>' : ''}</div><div style="font-weight:650">${d.keep ? 'Wird dauerhaft behalten' : `Aufbewahren bis ${fmtDate(ret.until)}`}</div><div class="rnote">${esc(ret.label)} · ${esc(ret.art)}: ${esc(ret.basis)}${over && !d.keep ? '. Die App schlägt das Löschen vor, löscht aber nicht selbst.' : ''}</div>
      ${over && !d.keep ? `<div class="actions"><button class="btn sm danger" data-act="cleanDel" data-id="${d.id}">${icon('trash')}Löschen</button><button class="btn sm" data-act="cleanKeep" data-id="${d.id}">${icon('star')}Behalten</button></div>` : ''}</div>`;
  })();
  const pages = (d.files || []).map((fid, i) => `<div class="pg" data-file="${fid}" data-i="${i}"><span class="spin"></span></div>`).join('');
  const back = ar ? (y && ar.area.useYears ? `#/a/${ar.area.id}/y/${y}/s/${s ? s.id : '-'}` : '#/a/' + ar.area.id) : '#/';
  const tagsHtml = marks.length || d.tax || (d.tags || []).length ? `<div class="tags" style="margin:10px 0 0">${marks.map((k) => `<span class="tg plain mkp">${esc(MARKS[k].label)}</span>`).join('')}${d.tax && !marksTax(marks) ? '<span class="tg plain mkp">Steuerrelevant</span>' : ''}${(d.tags || []).map((t) => `<span class="tg plain">${esc(t)}</span>`).join('')}</div>` : '';
  return topbar(docLabel(d) , { sub: dtLabel(dt).split(' (')[0], fallback: back,
    actions: `<button class="iconbtn" data-act="go" data-h="#/edit/${d.id}" aria-label="Bearbeiten">${icon('edit')}</button><button class="iconbtn" data-act="docMenu" data-id="${d.id}" aria-label="Mehr">${icon('more')}</button>` }) +
    (pages ? `<div class="pager" id="pager">${pages}</div>` : '') +
    `<div class="section">
      <div class="card pad sumcard"><div class="sumt">${esc(d.title || 'Ohne Titel')}</div>${money}
      ${kv.length ? `<dl class="kv" style="margin-top:10px">${kv.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>` : ''}${acts}</div>
      ${fristen}${extra}${contract}
      ${d.note ? `<div class="card pad"><div class="small muted" style="margin-bottom:6px">Notiz</div><div style="white-space:pre-wrap">${esc(d.note)}</div></div>` : ''}
      <div class="card pad"><details class="ocr"><summary>${icon('more')}Weitere Angaben</summary>
        <dl class="kv" style="margin-top:10px">${more.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>${tagsHtml}
        ${(d.hits || []).length ? `<div class="small muted" style="margin-top:12px">Eingeordnet wegen</div><div class="tags" style="margin-top:6px">${d.hits.map((h) => `<span class="tg plain">${esc(h)}</span>`).join('')}</div>` : ''}
        ${(d.files || []).length ? `<div class="small muted" style="margin-top:12px">Erkannter Text ${d.ocrState === 'pending' ? '(wird erkannt …)' : d.ocrState === 'off' ? '(Texterkennung aus)' : d.ocr ? '' : '(kein Text)'}</div><pre>${esc(d.ocr || '–')}</pre><div class="actions"><button class="btn sm" data-act="reocr" data-id="${d.id}">${icon('rotate')}Text neu erkennen</button></div>` : ''}
        ${keepCard ? `<div class="inner-keep">${keepCard}</div>` : ''}
        <p class="small muted" style="margin-top:12px">Erstellt ${new Date(d.created).toLocaleDateString('de-DE')} · geändert ${new Date(d.updated || d.created).toLocaleDateString('de-DE')}</p>
      </details></div>
      ${vorgang}
    </div>`;
}
/* Aufbewahrungsempfehlung (Pflicht/Empfehlung) – Steuerbelege bis der Steuerbescheid des Jahres bestandskräftig ist */
function retentionAdvice(d) {
  const ar = areaById(d.areaId); const a = ar ? ar.area : null;
  const forever = !!a && (['rente', 'lohn', 'renteIncome', 'ausweise', 'dienst'].includes(a.rk) || (a.key || '').startsWith('income-') || /zeugnis|urkunde/i.test(a.name));
  let taxFinal = null;
  if (d.tax) { const y = docYear(d) || (d.date ? +d.date.slice(0, 4) : null); const b = y && S.docs.find((x) => x.kind === 'bescheid' && (areaById(x.areaId) || { area: {} }).area.key === 'finanzamt' && docYear(x) === y && !x.superseded && x.id !== d.id); if (b) { const ap = appealOf(b); if (ap && ap < today()) taxFinal = ap; } }
  return rxRetention(rulesDoc(d), { forever: forever && d.kind !== 'rechnung', taxFinal });
}
function cleanupList() { return S.docs.filter((d) => { if (d.keep || isOpen(d)) return false; const r = retentionAdvice(d); return r && !r.forever && !r.pending && r.until < today(); }); }
const calType = (d) => (d.mode === 'refund' ? 'Einreichen bis' : d.mode === 'credit' ? 'Gutschrift erwartet' : d.mode === 'pay' ? 'Zahlung fällig' : 'Frist');
function calBtn(d, type, date, time, i, mini) {
  const key = type + '|' + date + (i != null ? '|' + i : ''); const done = d.cal && d.cal[key];
  if (mini) return `<button class="iconbtn ghost cal1 ${done ? 'on' : ''}" data-act="cal" data-id="${d.id}" data-type="${esc(type)}" data-date="${date}" data-time="${time || ''}" data-key="${esc(key)}" aria-label="In Kalender">${icon(done ? 'check' : 'calendar')}</button>`;
  return `<button class="btn sm ${done ? '' : ''}" data-act="cal" data-id="${d.id}" data-type="${esc(type)}" data-date="${date}" data-time="${time || ''}" data-key="${esc(key)}">${icon(done ? 'check' : 'calendar')}${done ? 'Im Kalender' : 'In Kalender eintragen'}</button>`;
}
const weekday = (s) => new Intl.DateTimeFormat('de-DE', { weekday: 'long' }).format(fromIso(s));
function dueHint(s, open) {
  if (!open) return '';
  const n = daysUntil(s); const a = rxAmpel(n);
  if (n < 0) return ` <span class="pill bad">${-n} Tage überfällig</span>`;
  if (n <= 14) return ` <span class="pill ${a.cls}">${a.label} · ${n === 0 ? 'heute' : 'in ' + n + ' Tagen'}</span>`;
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
  return { areaId: '', subId: '', year: '', title: '', sender: '', date: '', received: today(), served: '', periodFrom: '', periodTo: '', ref: '', dtype: 'dok', kind: 'dok', mode: 'none', amount: '', status: '', due: '', submitted: '', refunded: '', doneDate: '',
    appealWatch: true, appealDue: '', law: '', sector: '', noRbb: false, cStart: '', cEnd: '', cNotice: '', cCost: '', cInterval: 'm', cActive: true, autoRenew: false, effective: '', validUntil: '', issued: '', delivery: '',
    tax: false, marks: [], links: [], tags: [], note: '', custom: {}, ids: {}, brutto: '', nk: false, widerruf: false, fs: false, prevBescheid: '',
    apptDate: '', apptTime: '', installments: [], dueDone: false, dueNote: '', keep: false };
}
function startDraft(ctx = {}) {
  if (F) for (const p of F.pages) if (p.url) URL.revokeObjectURL(p.url);
  F = { id: null, pages: [], f: emptyFields(), touched: new Set(), auto: new Set(), ctx: true, ana: null, cands: [], linkSugg: [] };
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
    for (const k of ['amount', 'refunded', 'cCost', 'brutto']) f[k] = d[k] != null ? amtStr(d[k]) : '';
    f.year = d.year ? String(d.year) : ''; f.custom = { ...(d.custom || {}) }; f.tags = [...(d.tags || [])]; f.marks = [...(d.marks || [])]; f.links = [...(d.links || [])];
    f.received = d.received || ''; f.dtype = docType(d); f.kind = dtFam(f.dtype);
    f.installments = (d.installments || []).map((i) => ({ date: i.date, amount: amtStr(i.amount), paid: !!i.paid, paidDate: i.paidDate || '' }));
    const pages = [];
    for (const fid of d.files || []) { const r = await DB.get('files', fid); if (r) pages.push({ key: sid(), fileId: r.id, blob: r.blob, src: r.blob, rot: 0, enh: false, type: r.type, name: r.name, thumb: r.thumb, pages: r.pages, ocr: r.ocr ?? undefined, words: r.words || null, dim: r.dim || null, dirty: false, saved: true, docId: d.id }); }
    if (F) for (const p of F.pages) if (p.url) URL.revokeObjectURL(p.url);
    F = { id: d.id, pages, f, touched: new Set(Object.keys(emptyFields())), auto: new Set(), ana: null, cands: [], linkSugg: [] };
    return;
  }
  if (F && !F.id) return;
  const dr = await DB.get('kv', 'draft');
  if (dr && !dr.id) {
    F = { id: null, pages: dr.pages.map((p) => ({ ...p, key: p.key || sid() })), f: { ...emptyFields(), ...dr.f }, touched: new Set(dr.touched || []), auto: new Set(dr.auto || []), ocrAuto: !!dr.ocrAuto, cands: dr.cands || [], ana: dr.ana || null, linkSugg: dr.linkSugg || [] };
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
    DB.put('kv', { id: null, f: F.f, touched: [...F.touched], auto: [...F.auto], ocrAuto: !!F.ocrAuto, cands: F.cands || [], ana: F.ana || null, linkSugg: F.linkSugg || [], pages: F.pages.map(({ url, prevText, ...p }) => p) }, 'draft').catch(console.warn);
  }, 500);
}
async function clearDraft() { clearTimeout(draftT); await DB.del('kv', 'draft'); }

function queuePageOcr(p, variant = 0) {
  if (S.settings.ocr === false) { p.ocr = undefined; return; }
  p.ocr = undefined; p.gen = (p.gen || 0) + 1; const gen = p.gen;
  ocrEnqueue({
    run: () => textForPage(p, variant),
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
function readMissing(p, misses) {
  ocrEnqueue({
    run: async () => {
      const c = await ocrPrep(p.blob, 0); const w = await ocrWorker(); const res = [];
      for (const m of misses) {
        const [nx0, ny0, nx1, ny1] = m.box; const pw = (nx1 - nx0) * 0.25 + 0.01, ph = (ny1 - ny0) * 0.6 + 0.004;
        const sx = Math.max(0, (nx0 - pw) * c.width), sy = Math.max(0, (ny0 - ph) * c.height), sw = Math.min(c.width - sx, (nx1 - nx0 + 2 * pw) * c.width), sh = Math.min(c.height - sy, (ny1 - ny0 + 2 * ph) * c.height);
        if (sw < 8 || sh < 6) continue;
        const cc = document.createElement('canvas'); cc.width = Math.round(sw * 2.5); cc.height = Math.round(sh * 2.5); const cx = cc.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(c, sx, sy, sw, sh, 0, 0, cc.width, cc.height);
        await w.setParameters({ tessedit_pageseg_mode: '7', tessedit_char_whitelist: m.k === 'month' ? '' : '0123456789.,-€ ' });
        try { const r = await w.recognize(cc); const t = (r.data.text || '').trim(); const v = m.k === 'month' ? monthOf(t) : amtOf(t); if (v != null) res.push({ k: m.k, v }); } catch { }
      }
      await w.setParameters({ tessedit_pageseg_mode: '3', tessedit_char_whitelist: '' });
      return res;
    },
    done: (res) => {
      if (!F || !F.pages.includes(p) || !res.length) return; const f = F.f; const can = (k) => !F.touched.has(k);
      for (const { k, v } of res) {
        if (k === 'amount' && can('amount')) { f.amount = amtStr(v); F.auto.add('amount'); }
        if (k === 'brutto' && can('brutto')) { f.brutto = amtStr(v); F.auto.add('brutto'); }
        if (k === 'month' && can('periodFrom')) { f.periodFrom = v + '-01'; f.periodTo = lastOfMonth(f.periodFrom); F.auto.add('periodFrom'); F.auto.add('periodTo'); if (!F.touched.has('year')) f.year = v.slice(0, 4); }
        if (F.ana) F.ana.learned = [...new Set([...(F.ana.learned || []), k === 'month' ? 'Monat' : k === 'brutto' ? 'Brutto' : f.dtype === 'lohn' ? 'Auszahlung' : 'Betrag'])];
      }
      if (can('title') && F.auto.has('title')) { const t = suggestTitle(f); if (t) f.title = t; }
      saveDraftSoon(); if (isFormRoute()) rerenderForm();
    },
  });
}
const slimAna = (o) => ({ layout: o.layout || null, learned: o.learned || [], lohnTitle: o.lohnTitle || '', lohn: o.lohn || null, period: o.period || null, sender: o.sender, dtype: o.dtype, typeConf: o.typeConf, typeHits: o.typeHits, typeRules: o.typeRules, areaConf: o.areaConf, areaMode: o.areaMode, areaScore: o.areaScore, template: o.template || null,
  warnings: o.warnings, ids: o.ids, hits: o.hits, flags: o.flags, marks: o.marks, law: o.law, sector: o.sector, rid: o.rid, contract: o.contract, amount: o.amount });
function onFormOcr() {
  const text = F.pages.map((p) => p.ocr || '').join('\n');
  if (!F.id) {
    const p0 = F.pages.find((p) => p.words && p.dim);
    const o = analyzeText(text, { ...(F.reread ? { noTemplate: true } : {}), layout: p0 ? { words: p0.words, dim: p0.dim } : null }); F.ana = o.dtype ? slimAna(o) : null; F.cands = o.candidates; applyAuto(o);
    if (o.layoutMiss && o.layoutMiss.length && p0 && isImg(p0.type) && p0.missGen !== p0.gen) { p0.missGen = p0.gen; readMissing(p0, o.layoutMiss); }
    F.linkSugg = findLinks(F.f, o, null);
    if (!F.touched.has('links')) F.f.links = F.linkSugg.filter((x) => x.on).map((x) => x.id);
  }
  saveDraftSoon();
  if (isFormRoute()) rerenderForm();
}
function applyAuto(o) {
  const f = F.f; const can = (k) => !F.touched.has(k) && (!f[k] || F.auto.has(k));
  const set = (k, v) => { if (v == null || v === '') return; if (can(k)) { f[k] = v; F.auto.add(k); F.ocrAuto = true; } };
  if (o.dtype || o.date || o.sender) F.ocrAuto = true;
  if (o.dtype && !F.touched.has('dtype') && (f.dtype === 'dok' || F.auto.has('dtype'))) { f.dtype = o.dtype; f.kind = dtFam(o.dtype); F.auto.add('dtype'); }
  // Bereich: nur bei sicherer Zuordnung (Konfidenz ab 0,75) automatisch, sonst Vorschlag zum Bestätigen
  if (o.areaId && o.areaMode === 'auto' && can('areaId')) { f.areaId = o.areaId; F.auto.add('areaId'); if (!F.touched.has('subId')) { f.subId = ''; F.auto.delete('subId'); } }
  else if (o.areaMode !== 'auto' && F.auto.has('areaId') && !F.touched.has('areaId')) { f.areaId = ''; f.subId = ''; F.auto.delete('areaId'); F.auto.delete('subId'); }
  if (f.areaId && o.subByArea[f.areaId]) set('subId', o.subByArea[f.areaId]);
  set('date', o.date); set('sender', o.sender); set('ref', o.ref);
  if (o.period) { set('periodFrom', o.period.from); set('periodTo', o.period.to); }
  const ar = areaById(f.areaId);
  if (!ar || ar.area.useYears) set('year', o.year ? String(o.year) : '');
  if (dtFam(f.dtype) === 'bescheid') set('law', o.law); set('sector', o.sector);
  f.ids = { ...(o.ids || {}) }; f.nk = !!o.nk; f.widerruf = !!o.widerruf; f.fs = !!o.fs; f.prevBescheid = o.prevBescheid || '';
  const noTask = o.dtype !== 'lohn' && ((o.flags && (o.flags.copy || o.flags.draft)) || o.verrechnung);
  if (o.amount != null && o.mode && !noTask) {
    if (!F.touched.has('mode') && (f.mode === 'none' || F.auto.has('mode'))) {
      f.mode = o.mode; F.auto.add('mode');
      if (!F.touched.has('status')) {
        const income = o.rid === 'lohn' || o.rid === 'renteIncome';
        f.status = o.mode === 'pay' ? (o.paid ? 'bezahlt' : o.lastschrift ? 'lastschrift' : 'offen') : o.mode === 'credit' ? (income ? 'erhalten' : 'erwartet') : STATUS[o.mode][0][0];
        F.auto.add('status'); if (['bezahlt', 'erhalten'].includes(f.status) && !f.doneDate) f.doneDate = o.date || today();
      }
    }
    set('amount', amtStr(o.amount));
  }
  enforceMode(f, o.mode);
  if (f.dtype === 'lohn' && f.mode === 'credit' && !F.touched.has('status')) { f.status = 'erhalten'; if (!f.doneDate) f.doneDate = o.date || today(); }
  let due = o.due, note = o.dueNote || '';
  if (o.lastschrift && o.debitDate && f.status === 'lastschrift') { due = o.debitDate; note = 'Abbuchungstag (SEPA-Lastschrift)'; }
  if (!due && f.mode === 'pay' && f.status === 'offen' && ['rechnung', 'abrechnung'].includes(f.dtype) && (o.date || f.received)) { due = addDays(o.date || f.received, 30); note = 'kein Zahlungsziel: Verzug spätestens 30 Tage nach Zugang (§ 286 Abs. 3 BGB)'; }
  if (!due && f.mode === 'credit' && f.status === 'erwartet' && o.date) { due = addDays(o.date, 14); note = 'Zahlungseingang nach 14 Tagen prüfen'; if (f.received && due < f.received) { due = addDays(f.received, 7); note = 'Zahlungseingang prüfen (14 Tage nach Dokumentdatum bereits vorbei)'; } }
  if (due && can('due')) { f.due = due; F.auto.add('due'); f.dueNote = note; F.ocrAuto = true; }
  set('apptDate', o.apptDate); set('apptTime', o.apptTime); set('appealDue', o.appealDue);
  const c = o.contract || {};
  if (f.kind === 'vertrag') { set('cStart', c.start); set('cEnd', c.end); set('cNotice', c.notice); if (c.autoRenew && can('autoRenew')) { f.autoRenew = true; F.auto.add('autoRenew'); } if (c.cost != null) { set('cCost', amtStr(c.cost)); set('cInterval', c.interval); } }
  set('effective', o.effective || (f.dtype === 'kuendigung' ? c.end : ''));
  set('validUntil', o.validUntil); set('issued', o.issued); set('delivery', o.delivery);
  if (o.installments && !F.touched.has('installments') && (!f.installments.length || F.auto.has('installments'))) {
    f.installments = o.installments.map((i) => ({ date: i.date, amount: amtStr(i.amount), paid: false })); F.auto.add('installments'); F.ocrAuto = true;
  }
  if (o.fuel) {
    const ar2 = areaById(f.areaId);
    if (ar2 && (ar2.area.fields || []).some((x) => x.name === 'Liter') && o.fuel.liters != null && !F.touched.has('cf:Liter') && !f.custom.Liter) { f.custom.Liter = amtStr(o.fuel.liters); F.auto.add('cf:Liter'); }
    if (o.fuel.type && !f.note && !F.touched.has('note')) f.note = [o.fuel.type, o.fuel.liters != null ? amtStr(o.fuel.liters) + ' l' : '', o.fuel.ppl ? o.fuel.ppl.toFixed(3).replace('.', ',') + ' €/l' : ''].filter(Boolean).join(' · ');
  }
  if (o.lohn && o.lohn.brutto && can('brutto')) { f.brutto = amtStr(o.lohn.brutto); F.auto.add('brutto'); }
  if (o.dtype === 'lohn' && f.mode === 'credit' && !F.touched.has('status')) { f.status = 'erhalten'; if (!f.doneDate) f.doneDate = f.periodTo || o.date || today(); f.due = ''; F.auto.delete('due'); }
  if (!F.touched.has('marks')) { f.marks = [...(o.marks || [])]; if (!F.touched.has('tax')) { f.tax = marksTax(f.marks); if (f.tax) F.auto.add('tax'); } }
  if (o.flags && o.flags.copy && !f.tags.includes('Kopie')) f.tags.push('Kopie');
  if (can('title')) {
    let tt = '';
    if (o.template && o.template.title && (!f.areaId || f.areaId === (o.candidates[0] || {}).areaId)) tt = fillPattern(o.template.title, f.sender, periodLabel(f) || f.year || '');
    if (!tt) tt = suggestTitle(f);
    if (o.fuel) tt = `Tanken ${o.date ? fmtDate(o.date).slice(0, 6) : ''}${f.sender ? ' – ' + f.sender : ''}`.replace('  ', ' ');
    else if (o.apptDate && ['termin', 'dok'].includes(f.dtype)) tt = `Termin ${fmtDate(o.apptDate).slice(0, 6)}${f.sender ? ' – ' + shortSender(f.sender) : ''}`;
    if (tt) { f.title = tt; F.auto.add('title'); }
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
function tgl(name, label, sub, on) { return `<label class="toggle"><span class="tl">${label}${sub ? `<small>${sub}</small>` : ''}</span><span class="sw"><input type="checkbox" data-f="${name}" ${on ? 'checked' : ''}><i></i></span></label>`; }
function ocrStateHtml() {
  if (!F || !F.pages.length) return '';
  if (S.settings.ocr === false) return `${icon('info')}Texterkennung ist ausgeschaltet`;
  const pend = F.pages.filter((p) => p.ocr === undefined).length;
  if (pend) return `<span class="spin"></span>Text wird erkannt${OCRQ.progress ? ' ' + Math.round(OCRQ.progress * 100) + ' %' : ' …'} – du kannst schon weiter ausfüllen oder speichern`;
  const len = F.pages.reduce((s, p) => s + (p.ocr || '').length, 0);
  return len ? `${icon('check')}Text erkannt – durchsuchbar${OCRQ.engine ? ` · ${OCRQ.engine === 'google' ? 'Google-Erkennung' : 'KI-Erkennung lokal'}` : ''}` : `${icon('info')}Kein Text erkannt`;
}
function viewForm() {
  return topbar(F.id ? 'Bearbeiten' : 'Neues Dokument', { fallback: F.id ? '#/d/' + F.id : '#/', actions: F.id ? '' : `<button class="iconbtn" data-act="discard" aria-label="Verwerfen">${icon('trash')}</button>` }) +
    `<div class="section" id="form">${formInner()}</div>
    <div class="savebar"><div class="savebar-in"><button class="btn" data-act="cancelForm">Abbrechen</button><button class="btn primary" data-act="saveForm">${icon('check')}Speichern</button></div></div>`;
}
/* Formularwerte → Dokument (für Vorschau der Fristen und zum Speichern) */
function formToDoc(f, base = {}) {
  const ar = areaById(f.areaId); const fam = dtFam(f.dtype || 'dok'); const money = f.mode && f.mode !== 'none';
  const useYears = ar ? ar.area.useYears : false;
  return {
    ...base, areaId: ar ? f.areaId : null, subId: ar && subOf(ar.area, f.subId) ? f.subId : null,
    year: useYears ? (parseInt(f.year, 10) || (f.periodFrom ? +f.periodFrom.slice(0, 4) : f.date ? +f.date.slice(0, 4) : new Date().getFullYear())) : null,
    title: String(f.title || '').trim() || suggestTitle(f) || dtLabel(f.dtype), sender: String(f.sender || '').trim(), date: f.date || '', ref: String(f.ref || '').trim(),
    dtype: f.dtype || 'dok', kind: fam, received: f.received || '', served: fam === 'bescheid' ? f.served || '' : '', periodFrom: f.periodFrom || '', periodTo: f.periodTo || '',
    mode: f.mode, amount: money ? parseAmount(f.amount) : null, status: money ? f.status || STATUS[f.mode][0][0] : '',
    due: f.due || '', submitted: f.mode === 'refund' ? f.submitted : '', refunded: f.mode === 'refund' ? parseAmount(f.refunded) : null, doneDate: money ? f.doneDate : '',
    appealWatch: f.appealWatch !== false, appealDue: fam === 'bescheid' ? f.appealDue : '', law: f.law || '', sector: f.sector || '', noRbb: !!f.noRbb,
    cStart: fam === 'vertrag' ? f.cStart : '', cEnd: fam === 'vertrag' ? f.cEnd : '', cNotice: fam === 'vertrag' ? f.cNotice : '',
    cCost: fam === 'vertrag' ? parseAmount(f.cCost) : null, cInterval: f.cInterval || 'm', cActive: f.cActive !== false, autoRenew: fam === 'vertrag' && !!f.autoRenew,
    effective: f.effective || '', validUntil: f.validUntil || '', issued: f.issued || '', delivery: f.delivery || '',
    keep: !!f.keep, apptDate: f.apptDate || '', apptTime: f.apptDate ? f.apptTime || '' : '',
    dueDone: !money ? !!f.dueDone : false, dueNote: f.due ? f.dueNote || '' : '',
    installments: (f.installments || []).filter((i) => i.date || i.amount).map((i) => ({ date: i.date || '', amount: parseAmount(i.amount), paid: !!i.paid, paidDate: i.paidDate || '' })).sort((a, b) => a.date.localeCompare(b.date)),
    brutto: (f.dtype || '') === 'lohn' ? parseAmount(f.brutto) : null,
    tax: !!f.tax, marks: [...(f.marks || [])], links: [...(f.links || [])], ids: { ...(f.ids || {}) }, nk: !!f.nk, widerruf: !!f.widerruf, fs: !!f.fs,
    tags: [...f.tags], note: f.note, custom: Object.fromEntries(Object.entries(f.custom).filter(([, v]) => v !== '' && v != null)),
  };
}
const DT_GROUPS = [['Bescheide', ['bescheid', 'aenderung', 'vorlaeufig', 'schreiben', 'bussgeld', 'anhoerung', 'antrag']], ['Geld', ['rechnung', 'kassenbon', 'abrechnung', 'gutschrift', 'mahnung', 'inkasso', 'mahnbescheid', 'vollstreckung', 'kontoauszug']], ['Verträge', ['vertrag', 'police', 'kuendigung', 'preisaenderung', 'mieterhoehung', 'bestellung']], ['Sonstiges', ['bescheinigung', 'termin', 'ausweis', 'ticket', 'werbung', 'dok']]];
function confPill(c) { return c >= 0.75 ? `<span class="pill ok">sicher · ${Math.round(c * 100)} %</span>` : c >= 0.5 ? `<span class="pill warn">Vorschlag · ${Math.round(c * 100)} %</span>` : `<span class="pill grey">unsicher · ${Math.round(c * 100)} %</span>`; }
function dlRow(x, withCal) {
  const n = x.date ? daysUntil(x.date) : null; const amp = n != null ? rxAmpel(n) : null;
  return `<div class="dlr"><div class="dlt"><b>${esc(x.type)}</b>${x.date ? ` <span>${weekday(x.date).slice(0, 2)}, ${fmtDate(x.date)}${x.time ? ' · ' + x.time + ' Uhr' : ''}</span>` : ''}${x.basis || x.note ? `<small>${esc([x.basis, x.note].filter(Boolean).join(' · '))}</small>` : ''}</div>
    ${amp && x.task !== false ? `<span class="pill ${amp.cls}">${amp.label}${n >= 0 ? ' · ' + (n === 0 ? 'heute' : n + ' T.') : ' · ' + -n + ' T.'}</span>` : x.task === false ? '<span class="pill grey">Info</span>' : ''}
    ${withCal && x.date && n >= 0 && x.task !== false ? calBtn(x.d, x.type, x.date, x.time, x.i, true) : ''}</div>`;
}
const DT_MAIN = ['bescheid', 'lohn', 'rechnung', 'kassenbon', 'abrechnung', 'gutschrift', 'mahnung', 'vertrag', 'police', 'kuendigung', 'preisaenderung', 'bescheinigung', 'termin', 'dok'];
function formInner() {
  const f = F.f; const ar = areaById(f.areaId); const a = ar ? ar.area : null; const dt = f.dtype || 'dok'; const fam = dtFam(dt); const A = F.ana;
  const realAreas = (arch) => groups().map((g) => ({ g, l: g.areas.filter((x) => !!x.archived === arch) })).filter((x) => x.l.length);
  let areaSel = `<select class="inp ${F.auto.has('areaId') ? 'auto' : ''}" data-f="areaId"><option value="">– Bereich wählen –</option>${realAreas(false).map(({ g, l }) => `<optgroup label="${esc(g.name)}">${l.map((x) => `<option value="${x.id}" ${x.id === f.areaId ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}`;
  if (f.areaId && f.areaId.startsWith('v:') && ar) areaSel += `<optgroup label="Neu"><option value="${f.areaId}" selected>${esc(ar.area.name)} (wird angelegt)</option></optgroup>`;
  areaSel += `${realAreas(true).length ? `<optgroup label="Archiv">${realAreas(true).flatMap(({ l }) => l).map((x) => `<option value="${x.id}" ${x.id === f.areaId ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>` : ''}<option value="__new">+ Eigener Bereich …</option></select>`;
  const subOpts = a ? [['', '– ohne –'], ...a.subs.map((s) => [s.id, s.name]), ...(a.virtual ? [] : [['__new', '+ Neuer Unterpunkt …']])] : [['', 'erst Bereich wählen']];
  const dtList = DT_MAIN.includes(dt) ? DT_MAIN : [...DT_MAIN.slice(0, -1), dt, 'dok'];
  const dtSel = sel('dtype', dtList.map((k) => [k, dtLabel(k).replace(' (Entgeltbescheinigung)', '')]), dt);
  const yrs = []; const cy = new Date().getFullYear(); for (let y = cy + 1; y >= cy - 15; y--) yrs.push(String(y));
  const senderPresets = [...(a ? a.senders : []), ...groups().flatMap((g) => g.areas.flatMap((x) => x.senders || []))];
  const titlePresets = a ? a.subs.map((s) => s.t || s.name) : [];
  const monthMode = dt === 'lohn' || !!(a && subOf(a, f.subId) && subOf(a, f.subId).monthly);
  for (const k of ['pmonth', 'pyear']) { if (F.auto.has('periodFrom') && !F.touched.has('periodFrom')) F.auto.add(k); else F.auto.delete(k); }
  // ---------- Seiten ----------
  const pagesHtml = F.pages.map((p, i) => {
    if (!p.url && p.thumb) p.url = URL.createObjectURL(p.thumb);
    const pdf = p.type === 'application/pdf'; const gen = !pdf && !isImg(p.type);
    return `<div class="page"><div class="pimg" data-act="pview" data-k="${p.key}">${p.url ? `<img src="${p.url}" alt="">` : `<div class="tc small" style="padding:6px;word-break:break-all">${icon('file')}<br>${gen ? esc(p.name.slice(0, 28)) : ''}</div>`}<span class="badge">${pdf ? 'PDF' + (p.pages > 1 ? ' · ' + p.pages + ' S.' : '') : gen ? fileExt(p).toUpperCase() : 'S. ' + (i + 1)}</span></div>
      <div class="pact">${pdf || gen ? '' : `<button data-act="pcrop" data-k="${p.key}" aria-label="Zuschneiden">${icon('crop')}</button><button data-act="prot" data-k="${p.key}" aria-label="Drehen">${icon('rotate')}</button><button class="${p.enh ? 'on' : ''}" data-act="penh" data-k="${p.key}" aria-label="Scan-Optik">${icon('sun')}</button>`}${i > 0 ? `<button data-act="pleft" data-k="${p.key}" aria-label="Nach vorne">${icon('chevL')}</button>` : ''}<button data-act="pdel" data-k="${p.key}" aria-label="Entfernen">${icon('trash')}</button></div></div>`;
  }).join('');
  // ---------- Erkannt (kurz) ----------
  let erk = '';
  const cands = (F.cands || []).filter((c) => areaById(c.areaId)).slice(0, 2);
  if (A && !F.id) {
    const per = periodLabel(f);
    const facts = [per ? `<span>${icon('calendar')}${esc(per)}</span>` : f.date ? `<span>${icon('calendar')}${fmtDate(f.date)}</span>` : '',
      A.lohn && A.lohn.brutto ? `<span>Brutto <b>${eur(A.lohn.brutto)}</b></span>` : '',
      f.amount ? `<span>${A.lohn ? 'Auszahlung' : f.mode === 'credit' ? 'Erhalt' : 'Betrag'} <b>${eur(parseAmount(f.amount))}</b></span>` : ''].filter(Boolean).join('');
    const on = (c) => c.areaId === f.areaId && (!c.subId || c.subId === f.subId);
    const candHtml = A.areaMode === 'auto' && cands[0] && on(cands[0]) ? '' : cands.map((c, i) => {
      const ar2 = areaById(c.areaId); const s2 = subOf(ar2.area, c.subId);
      return `<button class="cand ${on(c) ? 'on' : ''}" data-act="pickCand" data-i="${i}"><div class="ics" style="${cvars(ar2.group.color)}">${icon(ar2.area.icon)}</div>
        <div class="ct"><b>${c.virtual ? 'Neu: ' : ''}${esc(ar2.area.name)}${s2 ? ' › ' + esc(s2.name) : ''}</b><small>${esc(ar2.group.name)}</small></div>${on(c) ? `<span class="ok">${icon('check')}</span>` : `<span class="pct">${Math.round(c.conf * 100)} %</span>`}</button>`;
    }).join('');
    const links = (F.linkSugg || []).slice(0, 2).map((l) => { const d2 = S.docs.find((x) => x.id === l.id); if (!d2) return ''; const lon = f.links.includes(l.id);
      return `<button class="lnk ${lon ? 'on' : ''}" data-act="togLink" data-id="${l.id}"><span class="ck">${icon('check')}</span><span class="lt"><b>${esc(d2.title)}</b><small>${esc(l.why)}</small></span></button>`; }).join('');
    const lw = A.dtype === 'lohn' && A.lohn && (!A.lohn.payout || !A.lohn.brutto) ? 'Auszahlung oder Brutto nicht sicher erkannt – bitte prüfen oder „Nochmal lesen“.' : '';
    const warn = F.pages.some((p) => p.lowRes) ? 'Das Bild hat wenig Auflösung – Zahlen können falsch gelesen sein. Besser näher ran fotografieren oder die PDF verwenden.' : lw || (A.warnings || [])[0];
    erk = `<div class="fcard erk"><div class="erk-type"><div><small>Erkannt</small><b>${esc(dtLabel(A.dtype).replace(' (Entgeltbescheinigung)', ''))}</b></div>${A.layout ? `<span class="pill pur">${icon('repeat')}bekannt · ${A.layout.n}×</span>` : A.template ? `<span class="pill pur">${icon('repeat')}${A.template.n}× bekannt</span>` : confPill(A.typeConf || 0)}</div>
      ${facts ? `<div class="erk-facts">${facts}</div>` : ''}${A.learned && A.learned.length ? `<div class="erk-line">${icon('repeat')}<span>${esc(A.learned.length > 1 ? A.learned.slice(0, -1).join(', ') + ' und ' + A.learned[A.learned.length - 1] : A.learned[0])} an der gelernten Stelle gelesen</span></div>` : ''}
      ${candHtml ? `<div class="erk-sub">${A.areaMode === 'suggest' ? 'Ablage-Vorschlag – bitte antippen' : 'Wo ablegen?'}</div>${candHtml}` : ''}
      ${warn ? `<div class="calc warn">${icon('alert')}<div>${esc(warn)}</div></div>` : ''}
      ${links ? `<div class="erk-sub">Gehört dazu</div>${links}` : ''}</div>`;
  }
  // ---------- Betrag ----------
  enforceMode(f); const mRule = modeRule(dt);
  const dueHintTxt = f.dueNote && F.auto.has('due') ? `<div class="hint">${esc(f.dueNote)}</div>` : '';
  let money = '';
  if (f.mode !== 'none') {
    const st = STATUS[f.mode];
    money += `<div class="grid2">${fld(dt === 'lohn' ? 'Auszahlung (€)' : 'Betrag (€)', inp('amount', f.amount, 'inputmode="decimal" placeholder="0,00"'))}${dt === 'lohn' ? fld('Brutto (€)', inp('brutto', f.brutto, 'inputmode="decimal" placeholder="0,00"')) : fld('Status', sel('status', st, f.status || st[0][0]))}</div>`;
    const showDue = dt !== 'lohn' && mainOpen({ mode: f.mode, status: f.status || st[0][0] });
    if (showDue) money += fld(f.mode === 'refund' ? 'Einreichen bis' : f.mode === 'credit' ? 'Erwartet bis' : f.status === 'lastschrift' ? 'Abbuchung am' : 'Fällig am', inp('due', f.due, 'type="date"')) + dueHintTxt;
    if (f.mode === 'refund' && f.status !== 'offen') money += `<div class="grid2">${fld('Eingereicht am', inp('submitted', f.submitted, 'type="date"'))}${fld('Erstattet (€)', inp('refunded', f.refunded, 'inputmode="decimal" placeholder="0,00"'))}</div>`;
  }
  // ---------- Fristen (berechnet, nur Anzeige) ----------
  const prev = formToDoc(f, { id: F.id || 'new' });
  const dls = docDeadlines(prev, true).filter((x) => x.date && x.date >= today() && x.task !== false && x.type !== 'Termin' && !/^Rate|fällig$|^Zahlung|^Einreichen|^Gutschrift|^Abbuchung|^Frist$/.test(x.type));
  const frShow = dls.slice(0, 2).map((x) => dlRow(x, false)).join('');
  // ---------- Weitere Angaben (zugeklappt) ----------
  let fr = '';
  if (fam === 'bescheid') {
    fr += tgl('appealWatch', 'Einspruchsfrist überwachen', '', f.appealWatch !== false);
    if (f.appealWatch !== false) {
      if (['mahnbescheid', 'vollstreckung', 'bussgeld'].includes(dt)) fr += fld('Zugestellt am (Umschlag)', inp('served', f.served, 'type="date"'));
      fr += fld('Abweichende Frist laut Bescheid', inp('appealDue', f.appealDue, 'type="date"'));
    }
  }
  // Verträge: die wichtigsten Vertragsdaten sichtbar unter „Angaben“
  const vtBlock = fam === 'vertrag' ? `<div class="grid2">${fld('Beginn', inp('cStart', f.cStart, 'type="date"'))}${fld('Laufzeit bis', inp('cEnd', f.cEnd, 'type="date"'))}</div>
      <div class="grid2">${fld('Kosten (€)', inp('cCost', f.cCost, 'inputmode="decimal" placeholder="0,00"'))}${fld('Intervall', sel('cInterval', Object.entries(INTERVAL).map(([k, v]) => [k, v[0]]), f.cInterval))}</div>
      ${fld('Kündigungsfrist', sel('cNotice', Object.entries(NOTICE), f.cNotice))}` : '';
  if (['preisaenderung', 'mieterhoehung', 'kuendigung'].includes(dt)) fr += fld(dt === 'kuendigung' ? 'Vertragsende zum' : 'Gilt ab', inp('effective', f.effective, 'type="date"'));
  if (dt === 'ausweis') fr += fld('Gültig bis', inp('validUntil', f.validUntil, 'type="date"'));
  if (f.mode === 'none' && dt !== 'termin') fr += fld('Eigene Frist', inp('due', f.due, 'type="date"')) + dueHintTxt;
  const apptBlock = `<div class="grid2">${fld('Termin am', inp('apptDate', f.apptDate, 'type="date"'))}${fld('Uhrzeit', inp('apptTime', f.apptTime, 'type="time"'))}</div>`;
  const instRows = (f.installments || []).map((it, i) => `<div class="grid-inst"><input class="inp" type="date" data-inst="${i}" data-k="date" value="${esc(it.date)}"><input class="inp" inputmode="decimal" placeholder="0,00 €" data-inst="${i}" data-k="amount" value="${esc(it.amount)}"><button type="button" class="iconbtn ghost" data-act="rmInst" data-i="${i}" aria-label="Entfernen">${icon('trash')}</button></div>`).join('');
  const instBlock = f.installments && f.installments.length ? `<div class="fld"><span>Raten / Zahltermine</span>${instRows}<button type="button" class="linkbtn" data-act="addInst">${icon('plus')}Weiterer Termin</button></div>` : '';
  const mkHtml = Object.entries(MARKS).filter(([k]) => k !== 'vorlaeufig' || f.marks.includes(k)).map(([k, m]) => `<button type="button" class="mk ${f.marks.includes(k) ? 'on' : ''}" data-act="togMark" data-m="${k}">${f.marks.includes(k) ? icon('check') : ''}${esc(m.label.replace(/^Steuer: /, ''))}</button>`).join('');
  const cfId = (n) => 'dl-cf-' + n.replace(/[^\w]/g, '_');
  const custom = a && a.fields && a.fields.length ? a.fields.map((cf) => fld(esc(cf.name), `<input class="inp ${F.auto.has('cf:' + cf.name) ? 'auto' : ''}" data-f="cf:${esc(cf.name)}" value="${esc(f.custom[cf.name] || '')}" ${cf.type === 'date' ? 'type="date"' : cf.type === 'number' ? 'inputmode="decimal"' : `list="${cfId(cf.name)}"`} autocomplete="off">${cf.type === 'text' ? dl(cfId(cf.name), suggestions('cf:' + cf.name)) : ''}`)).join('') : '';
  const isAppt = dt === 'termin' || !!f.apptDate;
  return `${erk}
  <div class="fcard"><h3>${icon('image')}Seiten</h3>
    <div class="pages">${pagesHtml}
      <button class="addpage" data-act="addCam">${icon('camera')}Foto</button>
      <button class="addpage" data-act="addFile">${icon('image')}Galerie</button>
      <button class="addpage" data-act="addAny">${icon('upload')}Datei</button></div>
    <div class="ocrstate" id="ocrstate">${ocrStateHtml()}</div>${!F.id && F.pages.length && S.settings.ocr !== false ? `<button type="button" class="btn sm reread" data-act="reread" ${F.pages.some((p) => p.ocr === undefined) ? 'disabled' : ''}>${icon('rotate')}Falsch gelesen? Nochmal lesen</button>` : ''}</div>
  <div class="fcard"><h3>${icon('folder')}Ablage</h3>
    ${fld('Bereich', areaSel)}
    <div class="${!a || a.useYears ? 'grid-sy' : ''}">${fld('Unterpunkt', sel('subId', subOpts, f.subId))}${!a || a.useYears ? fld('Jahr', inp('year', f.year, 'inputmode="numeric" list="dl-year" placeholder="' + cy + '"') + dl('dl-year', yrs)) : ''}</div>
    ${fld('Art', dtSel)}</div>
  <div class="fcard"><h3>${icon('file')}Angaben</h3>
    ${fld('Titel', inp('title', f.title, 'list="dl-title"') + dl('dl-title', suggestions('title', titlePresets)))}
    ${fld('Absender', inp('sender', f.sender, 'list="dl-sender" placeholder="z. B. Finanzamt"') + dl('dl-sender', suggestions('sender', senderPresets)))}
    ${monthMode ? `${fld('Gilt für Monat', `<div class="grid2">${sel('pmonth', [['', '– Monat –'], ...MONTHS_DE.map((m, i) => [pad(i + 1), m])], f.periodFrom ? f.periodFrom.slice(5, 7) : '', F.auto.has('periodFrom') ? 'data-auto="1"' : '')}${inp('pyear', f.periodFrom ? f.periodFrom.slice(0, 4) : '', 'inputmode="numeric" placeholder="Jahr" maxlength="4"')}</div>`)}
      ${!f.periodFrom ? `<div class="calc warn">${icon('alert')}<div>Für welchen Monat gilt das Dokument? Steht meist als „Abrechnungsmonat“ – nicht das Briefdatum.</div></div>` : ''}
      ${fld('Datum des Schreibens', inp('date', f.date, 'type="date"'))}` : `<div class="grid2">${fld('Datum', inp('date', f.date, 'type="date"'))}${fld('Bezieht sich auf (von)', inp('periodFrom', f.periodFrom, 'type="date"'))}</div>
    ${f.periodFrom || f.periodTo ? `<div class="grid2"><div></div>${fld('bis', inp('periodTo', f.periodTo, 'type="date"'))}</div>` : ''}`}
    ${isAppt ? apptBlock : ''}${vtBlock}
    ${frShow ? `<div class="fld"><span>Frist (automatisch berechnet)</span>${frShow}</div>` : ''}</div>
  ${mRule.length === 1 && mRule[0] === 'none' ? '' : `<div class="fcard"><h3>${icon('euro')}Betrag</h3>${seg('mode', mRule.map((k) => [k, modeLabel(dt, k)]), f.mode)}${mRule.length === 1 ? `<div class="hint">Passt immer zur Art „${esc(dtLabel(dt).split(' (')[0])}“.</div>` : ''}${money}</div>`}
  <details class="fcard more" ${F.moreOpen ? 'open' : ''}><summary><h3>${icon('more')}Weitere Angaben<span class="small muted" style="text-transform:none;letter-spacing:0;font-weight:500">optional</span></h3></summary>
    <div class="grid2">${fld('Eingegangen am', inp('received', f.received, 'type="date"'))}${fld('Aktenzeichen / Nr.', inp('ref', f.ref, 'list="dl-ref"') + dl('dl-ref', suggestions('ref')))}</div>
    ${fr}
    ${!isAppt ? `<button type="button" class="linkbtn" data-act="showAppt" style="${F.showAppt ? 'display:none' : ''}">${icon('calendar')}Termin hinzufügen</button>${F.showAppt ? apptBlock : ''}` : ''}
    ${instBlock || (f.mode !== 'none' ? `<button type="button" class="linkbtn" data-act="addInst">${icon('plus')}Mehrere Zahltermine / Raten</button>` : '')}
    <div class="fld"><span>Markierungen</span><div class="mks">${mkHtml}</div></div>
    ${tgl('tax', 'Für die Steuererklärung', 'in der Jahresübersicht sammeln', !!f.tax)}
    <div class="fld"><span>Schlagwörter</span><div class="tags">${f.tags.map((t, i) => `<span class="tg">${esc(t)}<button type="button" data-act="rmtag" data-i="${i}" aria-label="Entfernen">${icon('x')}</button></span>`).join('')}</div>
      <input class="inp" id="taginp" list="dl-tag" placeholder="Schlagwort + Enter" autocomplete="off" enterkeyhint="done">${dl('dl-tag', suggestions('tag', TAG_PRESETS).filter((t) => !f.tags.includes(t)))}</div>
    ${a && a.retainMonths ? tgl('keep', 'Dauerhaft behalten', `sonst nach ${a.retainMonths} Monaten aussortiert`, f.keep) : ''}
    ${custom}
    ${fld('Notiz', `<textarea class="inp" data-f="note" placeholder="Eigene Notizen …">${esc(f.note)}</textarea>`)}
  </details>
  ${F.id ? `<button class="btn danger block" data-act="delDoc" data-id="${F.id}">${icon('trash')}Dokument löschen</button>` : ''}`;
}
const ID_NAMES = { steuernummer: 'Steuernummer', steuerid: 'Steuer-ID', versichertennummer: 'Versichertennr.', rvnr: 'RV-Nummer', kennzeichen: 'Kennzeichen', aktenzeichen: 'Aktenzeichen', geschaeftszeichen: 'Geschäftszeichen', kassenzeichen: 'Kassenzeichen', kundennummer: 'Kundennr.', vertragsnummer: 'Vertragsnr.', versicherungsnummer: 'Versicherungsnr.', rechnungsnummer: 'Rechnungsnr.', mitgliedsnummer: 'Mitgliedsnr.', beitragsnummer: 'Beitragsnr.', personalnummer: 'Personalnr.', geschaeftsnummer: 'Geschäftsnr.', buchungsnummer: 'Buchungsnr.', sendungsnummer: 'Sendungsnr.', kindergeldnummer: 'Kindergeldnr.', zaehlernummer: 'Zählernr.', vorgangsnummer: 'Vorgangsnr.', bestellnummer: 'Bestellnr.', seriennummer: 'Seriennr.', artikelnummer: 'Artikelnr.', iban: 'IBAN', glaeubigerid: 'Gläubiger-ID', mandatsref: 'Mandatsreferenz' };
function rerenderForm() {
  const box = $('#form'); if (!box) return;
  const more = box.querySelector('details.more'); if (more) F.moreOpen = more.open;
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
  box.addEventListener('toggle', (e) => { if (e.target.matches && e.target.matches('details.more')) F.moreOpen = e.target.open; }, true);
}
function addTag(v, keepFocus = true) {
  v = String(v || '').replace(/,/g, ' ').trim(); if (!v || !F) return;
  if (!F.f.tags.includes(v)) F.f.tags.push(v);
  saveDraftSoon(); rerenderForm(); const t = $('#taginp'); if (t) { t.value = ''; if (keepFocus) t.focus({ preventScroll: true }); }
}
const RERENDER = new Set(['brutto', 'areaId', 'subId', 'dtype', 'mode', 'status', 'date', 'received', 'served', 'periodFrom', 'periodTo', 'cEnd', 'cStart', 'cNotice', 'appealWatch', 'appealDue', 'law', 'noRbb', 'cActive', 'autoRenew', 'year', 'effective', 'validUntil', 'issued', 'delivery', 'due', 'apptDate', 'tax']);
async function setField(name, val, commit, el) {
  const f = F.f;
  if (name === 'pmonth' || name === 'pyear') {
    const m = name === 'pmonth' ? val : (f.periodFrom ? f.periodFrom.slice(5, 7) : '');
    const y = name === 'pyear' ? val : (f.periodFrom ? f.periodFrom.slice(0, 4) : (f.year || (f.date ? f.date.slice(0, 4) : String(new Date().getFullYear()))));
    if (!m || !/^(19|20)\d\d$/.test(y)) { if (name === 'pmonth' && !m) { f.periodFrom = ''; f.periodTo = ''; F.touched.add('periodFrom'); F.touched.add('periodTo'); saveDraftSoon(); rerenderForm(); } return; }
    f.periodTo = lastOfMonth(`${y}-${m}-01`); F.touched.add('periodTo'); F.auto.delete('periodTo');
    return setField('periodFrom', `${y}-${m}-01`, true, null);
  }
  if (name === 'areaId' && val === '__new') { el.value = f.areaId; const r = await promptNewArea(); if (r) val = r; else return; }
  if (name === 'subId' && val === '__new') { el.value = f.subId; const r = await promptNewSub(f.areaId); if (r) val = r; else return; }
  if (name.startsWith('cf:')) f.custom[name.slice(3)] = val; else f[name] = val;
  F.touched.add(name); F.auto.delete(name); if (el) el.classList.remove('auto');
  if (name === 'dtype') { f.kind = dtFam(val); enforceMode(f); }
  if (name === 'areaId') {
    const ar = areaById(val);
    if (ar && !subOf(ar.area, f.subId)) { f.subId = ''; F.auto.delete('subId'); F.touched.delete('subId'); const t = F.pages.map((p) => p.ocr || '').join('\n'); const o = analyzeText(t, { noTemplate: true }); if (o.subByArea[val]) { f.subId = o.subByArea[val]; F.auto.add('subId'); } }
    if (ar && ar.area.useYears && !f.year) { f.year = String(f.periodFrom ? f.periodFrom.slice(0, 4) : f.date ? f.date.slice(0, 4) : new Date().getFullYear()); F.auto.add('year'); }
  }
  if (name === 'mode' && val !== 'none' && !(STATUS[val] || []).some((s) => s[0] === f.status)) f.status = STATUS[val][0][0];
  if ((name === 'date' || name === 'periodFrom' || name === 'periodTo') && val && !F.touched.has('year')) {
    const y = f.periodFrom && f.periodTo ? (() => { const a = fromIso(f.periodFrom), b = fromIso(f.periodTo); const split = new Date(b.getFullYear(), 0, 1); return a.getFullYear() === b.getFullYear() || (split - a) > (b - split) ? a.getFullYear() : b.getFullYear(); })() : (f.periodFrom || f.date || '').slice(0, 4);
    if (y) { f.year = String(y); F.auto.add('year'); }
  }
  if (name === 'status') {
    if (val === 'eingereicht' && !f.submitted) f.submitted = today();
    if (['bezahlt', 'erstattet', 'erhalten', 'erledigt', 'abgelehnt', 'teilweise'].includes(val) && !f.doneDate) f.doneDate = today();
  }
  if (name === 'tax') F.touched.add('tax');
  if (['areaId', 'subId', 'year', 'date', 'dtype', 'periodFrom', 'periodTo', 'sender'].includes(name) && (!f.title || F.auto.has('title')) && !F.touched.has('title')) { const t = suggestTitle(f); if (t) { f.title = t; F.auto.add('title'); if (name === 'sender') { const te = $('[data-f="title"]'); if (te) te.value = t; } } }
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
  const a = { id: sid(), name: r.name, icon: r.icon || 'folder', useYears: r.useYears, own: true, keywords: [], senders: [], fields: [], subs: [{ id: sid(), name: 'Allgemein', keywords: [], t: '', own: true }] };
  g.areas.push(a); await saveStructure(); toast(`Bereich „${r.name}“ angelegt`); return a.id;
}
async function promptNewSub(aid) {
  const ar = areaById(aid); if (!ar || ar.area.virtual) { toast('Bitte zuerst einen Bereich wählen'); return null; }
  const r = await uiForm({ title: 'Neuer Unterpunkt', text: `in „${esc(ar.area.name)}“`, fields: [
    { name: 'name', label: 'Name', ph: 'z. B. Kfz-Steuer' },
    { name: 'kw', label: 'Erkennungswörter (optional)', type: 'textarea', ph: 'mit Komma getrennt', hint: 'Bleibt das Feld leer, übernimmt die App typische Wörter des ersten Dokuments als Startliste.' }], ok: 'Anlegen' });
  if (!r || !r.name) return null;
  const s = { id: sid(), name: r.name, keywords: r.kw.split(',').map((x) => x.trim()).filter(Boolean), t: '', own: true };
  ar.area.subs.push(s); await saveStructure(); return s.id;
}
/* Verknüpfungsregeln (Abschnitt 6) auf das verknüpfte Dokument anwenden */
async function applyLinkEffect(doc, l, ana) {
  const d2 = S.docs.find((x) => x.id === l.id); if (!d2) return;
  d2.links ||= []; if (!d2.links.includes(doc.id)) d2.links.push(doc.id);
  if (l.rule === 'supersede') d2.superseded = doc.id;
  if (l.rule === 'refund') { d2.status = 'erstattet'; d2.refunded = doc.amount ?? d2.amount; d2.doneDate = d2.doneDate || today(); }
  if (l.rule === 'cancel') { if (doc.effective) d2.cEnd = doc.effective; d2.cancelled = true; d2.autoRenew = false; }
  if (l.rule === 'price' && ana && ana.contract && ana.contract.cost != null) { d2.cCost = ana.contract.cost; d2.cInterval = ana.contract.interval || d2.cInterval; }
  await saveDoc(d2);
}
async function saveForm() {
  const f = F.f;
  if (f.areaId && f.areaId.startsWith('v:')) { const r = await materializeArea(f.areaId, f.subId); f.areaId = r.areaId || ''; f.subId = r.subId || ''; }
  const ar = areaById(f.areaId);
  if (!ar && !(await uiConfirm('Ohne Bereich speichern?', 'Das Dokument landet dann unter „Unsortiert“.', 'Trotzdem speichern'))) return;
  busy('Wird gespeichert …');
  try {
    const old = F.id ? S.docs.find((x) => x.id === F.id) : null;
    const id = F.id || uid(); const fileIds = [];
    for (const p of F.pages) {
      if (!p.fileId) p.fileId = uid();
      if (p.dirty || !old || !old.files.includes(p.fileId)) {
        await DB.put('files', { id: p.fileId, docId: id, type: p.type, name: p.name, blob: p.blob, thumb: p.thumb, pages: p.pages || 1, ocr: p.ocr === undefined ? null : p.ocr, words: p.words ? packWords(p.words) : null, dim: p.dim || null });
        dropThumb(p.fileId); p.dirty = false;
      } else if (p.ocr !== undefined) {
        const r = await DB.get('files', p.fileId); if (r && r.ocr !== p.ocr) { r.ocr = p.ocr; await DB.put('files', r); }
      }
      p.saved = true; p.docId = id; fileIds.push(p.fileId);
    }
    if (old) for (const fid of old.files || []) if (!fileIds.includes(fid)) { await DB.del('files', fid); dropThumb(fid); }
    const doc = formToDoc(f, { ...(old || {}), id, created: old ? old.created : Date.now() });
    doc.files = fileIds;
    doc.ocr = F.pages.map((p) => p.ocr || '').join('\n\n').trim();
    doc.ocrState = !F.pages.length ? 'done' : F.pages.every((p) => p.ocr !== undefined) ? 'done' : S.settings.ocr === false ? 'off' : 'pending';
    if (F.ana && !old) { doc.hits = (F.ana.hits || []).slice(0, 14); doc.conf = { type: F.ana.typeConf, area: F.ana.areaConf }; doc.detected = F.ana.dtype; }
    if (doc.status === 'erstattet' && doc.refunded == null) doc.refunded = doc.amount;
    learn('title', doc.title); learn('sender', doc.sender); learn('ref', doc.ref); doc.tags.forEach((t) => learn('tag', t));
    for (const [k, v] of Object.entries(doc.custom)) learn('cf:' + k, v);
    await saveSugg(); await saveDoc(doc);
    for (const l of F.linkSugg || []) if (doc.links.includes(l.id)) await applyLinkEffect(doc, l, F.ana);
    const moved = !old || old.areaId !== doc.areaId || old.subId !== doc.subId;
    if (moved) learnPlacement(doc);
    if (!old || moved || old.dtype !== doc.dtype || old.title !== doc.title) learnTemplate(doc);
    if (!old || old.dtype !== doc.dtype) learnType(doc, old ? old.dtype : F.ana && F.ana.dtype);
    if (docType(doc) === 'lohn' && doc.areaId) { (S.learn.tyArea ||= {}).lohn = { a: doc.areaId, b: doc.subId || null }; saveLearn(); }
    { const p0 = F.pages.find((p) => p.words && p.dim); if (p0) learnLayout(doc, p0.words, p0.dim); }
    if (F.ana && F.ana.sender && doc.sender && F.ana.sender !== doc.sender) learnFix(F.ana.sender, doc.sender);
    // Eigene Kategorien erhalten typische Wörter des ersten Dokuments als Startliste (Abschnitt 6)
    const ar2 = areaById(doc.areaId); const sb = ar2 ? subOf(ar2.area, doc.subId) : null;
    const tgt = sb && sb.own && !sb.keywords.length ? sb : ar2 && ar2.area.own && !ar2.area.keywords.length ? ar2.area : null;
    if (tgt && doc.ocr) { const L = S.learn.w; const df = (w) => Object.values(L).reduce((n, m) => n + (m[w] ? 1 : 0), 0); tgt.keywords = tokens(doc.ocr).filter((w) => w.length >= 7).sort((a, b) => df(a) - df(b)).slice(0, 5); await saveStructure(); }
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
    KIND[d.kind], dtLabel(docType(d)), (d.marks || []).map((k) => MARKS[k] ? MARKS[k].label : '').join(' '), d.year, d.date && fmtDate(d.date), d.apptDate && 'termin ' + fmtDate(d.apptDate), d.amount != null && amtStr(d.amount), d.amount != null && eur(d.amount), statusLabel(d), d.ocr].filter(Boolean).join(' \n ')));
}
const SFILTER = { all: ['Alle', () => true], open: ['Offen', isOpen], review: ['Zu prüfen', (d) => d.kind === 'bescheid' && !d.reviewed && !d.appealFiled && !!appealOf(d) && appealOf(d) >= today()], bescheid: ['Bescheide', (d) => d.kind === 'bescheid'], rechnung: ['Rechnungen', (d) => d.kind === 'rechnung'], vertrag: ['Verträge', (d) => d.kind === 'vertrag'], tax: ['Steuerrelevant', (d) => d.tax] };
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
  const ls = S.docs.filter((d) => d.mode === 'pay' && d.status === 'lastschrift' && !d.superseded).sort((a, b) => (a.due || '').localeCompare(b.due || ''));
  return topbar('Offene Posten') + `<div class="section">${ls.length ? `<div class="sec-h"><span>Wird abgebucht</span><span>${eur(sumBy(ls, (d) => d.amount))}</span></div>${docList(ls, { showArea: true })}` : ''}${open.length ? grp.map(([m, l]) => {
    const list = open.filter((d) => d.mode === m && mainOpen(d)); if (!list.length) return '';
    return `<div class="sec-h"><span>${l}</span><span>${eur(sumBy(list, (d) => d.amount))}</span></div>${docList(list, { showArea: true })}`;
  }).join('') + (instDocs.length ? `<div class="sec-h"><span>Offene Raten / Zahltermine</span><span>${eur(sumBy(instDocs.flatMap(instOpen), (i) => i.amount))}</span></div>${docList(instDocs, { showArea: true })}` : '') : `<div class="card"><div class="empty">${icon('check')}Alles erledigt – keine offenen Posten</div></div>`}</div>`;
}
function deadlines() {
  const out = [];
  for (const d of S.docs) for (const x of docDeadlines(d)) if (x.task !== false && x.date) out.push(x);
  for (const x of out) x.days = daysUntil(x.date);
  return out.sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
}
const DL_ICON = (t) => (t === 'Termin' ? 'calendar' : /Kündig|Widerruf|Zustimmung/.test(t) ? 'contract' : /Einspruch|Widerspruch|Einwendung/.test(t) ? 'landmark' : /Rate|Zahlung|Gutschrift|Abbuchung/.test(t) ? 'euro' : /Ausweis|Führerschein/.test(t) ? 'idcard' : 'clock');
function viewDeadlines() {
  const all = deadlines();
  const blocks = [['Überfällig', all.filter((x) => x.days < 0)], ['Nächste 30 Tage', all.filter((x) => x.days >= 0 && x.days <= 30)], ['Später', all.filter((x) => x.days > 30)]];
  const row = (x) => { const amp = rxAmpel(x.days); return `<a class="row tap" href="#/d/${x.d.id}"><div class="ics" style="${x.days < 0 ? '--c-bg:var(--bad-bg);--c-fg:var(--bad)' : x.days <= 3 ? '--c-bg:var(--rose-bg);--c-fg:var(--rose)' : x.days <= 14 ? '--c-bg:var(--warn-bg);--c-fg:var(--warn)' : x.type === 'Termin' ? '--c-bg:var(--info-bg);--c-fg:var(--info)' : ''}">${icon(DL_ICON(x.type))}</div>
    <div class="rt"><div class="rn">${esc(x.d.title || 'Ohne Titel')}</div><div class="rs">${esc(x.type)} · ${weekday(x.date).slice(0, 2)}, ${fmtDate(x.date)}${x.time ? ' ' + x.time + ' Uhr' : ''}${x.amount != null ? ' · ' + eur(x.amount) : ''}${x.d.cal && x.d.cal[x.key] ? ' · ✓ Kalender' : ''}</div></div>
    <span class="pill ${amp.cls}">${x.type === 'Termin' && x.days >= 0 ? (x.days === 0 ? 'heute' : x.days === 1 ? 'morgen' : 'in ' + x.days + ' T.') : amp.label + ' · ' + (x.days < 0 ? -x.days + ' T.' : x.days === 0 ? 'heute' : x.days + ' T.')}</span></a>`; };
  return topbar('Fristen & Termine', { back: false, actions: all.some((x) => x.days >= 0) ? `<button class="iconbtn" data-act="calAll" aria-label="In Kalender">${icon('calendar')}</button>` : '' }) + `<div class="section">${all.length ? blocks.filter(([, l]) => l.length).map(([h, l]) => `<div class="sec-h"><span>${h}</span><span>${l.length}</span></div><div class="card">${l.map(row).join('')}</div>`).join('') :
    `<div class="card"><div class="empty">${icon('clock')}Keine anstehenden Fristen oder Termine</div></div>`}
    ${all.some((x) => x.days >= 0) ? `<button class="btn soft block" data-act="calAll" style="margin-top:6px">${icon('calendar')}Fristen in den Google Kalender übernehmen</button>` : ''}
    <p class="small muted" style="margin-top:14px">Ampel: über 14 Tage offen · 4–14 Tage bald fällig · 0–3 Tage dringend · danach überfällig. Erfasst: Termine, Zahlungen, Raten, Abbuchungen, Einspruchs-/Widerspruchsfristen (bis der Bescheid geprüft ist), Kündigungs- und Sonderkündigungsfristen, Widerruf, Mieterhöhung, Nebenkosten-Einwendungen, Ausweise und eigene Datumsfelder. Feiertage: ${esc(LAENDER[S.settings.land || ''])}. Damit du auch bei geschlossener App erinnert wirst, übernimm die Einträge in deinen Kalender.</p></div>`;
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
  const row = (d) => { const cb = cancelBy(d); const mc = monthlyCost(d); return `<a class="row tap" href="#/d/${d.id}"><div class="ics">${icon('contract')}</div><div class="rt"><div class="rn">${esc(d.title)}</div><div class="rs">${esc(d.sender || '')}${d.cancelled ? ' · gekündigt' + (d.cEnd ? ' zum ' + fmtDate(d.cEnd) : '') : cb ? ' · kündigen bis ' + fmtDate(cb) : d.cNotice === '0' ? ' · jederzeit kündbar' : ''}</div></div>${mc != null ? `<span class="amt">${eur(mc)}/M.</span>` : ''}</a>`; };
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
  const besch = docs.filter((d) => d.kind === 'bescheid' && !d.superseded);
  const sub = (t) => `<br><span class="small muted">${t}</span>`;
  if (besch.length) h += `<h4>Bescheide</h4><table class="rt"><thead><tr><th>Bescheid</th><th class="r">Betrag</th></tr></thead><tbody>${besch.map((d) => tr([`${esc(d.title)}${sub([fmtDate(d.date), esc(d.sender || areaName(d))].filter(Boolean).join(' · '))}`, R((d.amount != null ? (d.mode === 'credit' ? '+' : d.mode === 'pay' ? '−' : '') + eur(d.amount) : '–') + (statusLabel(d) ? sub(statusLabel(d)) : ''))])).join('')}</tbody></table>`;
  const ref = docs.filter((d) => d.mode === 'refund');
  if (ref.length) h += `<h4>Erstattungen</h4><table class="rt"><thead><tr><th>Beleg</th><th class="r">Betrag</th><th class="r">Erstattet</th></tr></thead><tbody>${ref.map((d) => tr([esc(d.title) + sub(statusLabel(d) + (d.submitted ? ' · eingereicht ' + fmtDate(d.submitted) : '')), R(eur(d.amount) || '–'), R(eur(d.status === 'erstattet' ? (d.refunded ?? d.amount) : d.refunded) || '–')])).join('')}</tbody>
    <tfoot>${tr(['Summe', R(eur(m.refTotal)), R(eur(m.refGot))])}</tfoot></table>`;
  const pay = docs.filter((d) => d.mode === 'pay' && !d.superseded);
  if (pay.length) h += `<h4>Zahlungen</h4><table class="rt"><thead><tr><th>Posten</th><th class="r">Betrag</th></tr></thead><tbody>${pay.map((d) => tr([esc(d.title) + sub([fmtDate(d.date), areaName(d)].filter(Boolean).join(' · ')), R((eur(d.amount) || '–') + sub(statusLabel(d)))])).join('')}</tbody><tfoot>${tr(['Summe', R(eur(m.payTotal))])}</tfoot></table>`;
  const fs = fuelStats(docs);
  if (fs) h += `<h4>Tanken ${year}</h4><table class="rt"><tbody>${[['Tankvorgänge', fs.n], ['Liter gesamt', num1(fs.liters, 2) + ' l'], ['Kosten gesamt', eur(fs.cost)], ['Ø Preis pro Liter', fs.ppl ? num1(fs.ppl, 3) + ' €' : '–'], ['Gefahrene Kilometer', fs.dist ? Math.round(fs.dist).toLocaleString('de-DE') + ' km' : '–'], ['Ø Verbrauch', fs.cons ? num1(fs.cons, 1) + ' l/100 km' : '–']].map(([k, v]) => tr([k, R(v)])).join('')}</tbody></table>${fs.cons ? '' : '<p class="rnote">Für den Verbrauch bei den Tankbelegen den Kilometerstand eintragen (mindestens zwei Belege, jeweils vollgetankt).</p>'}`;
  const instDocs = docs.filter((d) => (d.installments || []).length);
  if (instDocs.length) h += `<h4>Zahltermine / Raten</h4><table class="rt"><thead><tr><th>Termin</th><th class="r">Betrag</th></tr></thead><tbody>${instDocs.flatMap((d) => d.installments.map((it) => ({ d, it }))).sort((a, b) => a.it.date.localeCompare(b.it.date)).map(({ d, it }) => tr([fmtDate(it.date) + sub(esc(d.title) + ' · ' + (it.paid ? 'bezahlt' : 'offen')), R(eur(it.amount) || '–')])).join('')}</tbody><tfoot>${tr(['Summe (offen ' + eur(m.instOpen) + ')', R(eur(m.instTotal))])}</tfoot></table>`;
  const appts = S.docs.filter((d) => sc.test(d) && d.apptDate && d.apptDate.startsWith(String(year))).sort((a, b) => (a.apptDate + a.apptTime).localeCompare(b.apptDate + b.apptTime));
  if (appts.length) h += `<h4>Termine ${year}</h4><table class="rt"><tbody>${appts.map((d) => tr([fmtDate(d.apptDate) + (d.apptTime ? sub(d.apptTime + ' Uhr') : ''), esc(d.title) + sub(areaName(d))])).join('')}</tbody></table>`;
  const tax = docs.filter((d) => d.tax);
  if (tax.length) {
    const cats = [...Object.entries(MARKS).filter(([, m]) => m.tax).map(([k, m]) => [k, m.label.replace(/^Steuer: /, '')]), ['', 'Sonstige steuerrelevante Belege']];
    const used = new Set();
    const groupsT = cats.map(([k, l]) => { const list = tax.filter((d) => !used.has(d.id) && (k ? (d.marks || []).includes(k) : true)); list.forEach((d) => used.add(d.id)); return [l, list]; }).filter(([, l]) => l.length);
    h += `<h4>Für die Steuererklärung ${year}</h4><table class="rt"><thead><tr><th>Beleg</th><th class="r">Betrag</th></tr></thead><tbody>${groupsT.map(([l, list]) => `<tr class="grp"><td colspan="2">${esc(l)}</td></tr>` + list.map((d) => tr([esc(d.title) + sub([fmtDate(d.date), areaName(d), (d.marks || []).includes('handwerker') && /\bbar\b|barzahlung/i.test(d.ocr || '') ? '⚠ Barzahlung – § 35a Abs. 5 EStG' : ''].filter(Boolean).join(' · ')), R(eur(d.amount) || '–')])).join('')).join('')}</tbody><tfoot>${tr(['Summe', R(eur(sumBy(tax, (d) => d.amount)))])}</tfoot></table>`;
  }
  const lohn = docs.filter((d) => docType(d) === 'lohn').sort((a, b) => (a.periodFrom || a.date || '').localeCompare(b.periodFrom || b.date || ''));
  if (lohn.length) h += `<h4>Lohn & Bezüge ${year}</h4><table class="rt"><thead><tr><th>Monat</th><th class="r">Brutto</th><th class="r">Auszahlung</th></tr></thead><tbody>${lohn.map((d) => tr([esc(d.periodFrom ? periodLabel(d) : fmtDate(d.date)) + sub(esc(d.sender || '')), R(eur(d.brutto) || '–'), R(eur(d.amount) || '–')])).join('')}</tbody><tfoot>${tr(['Summe', R(eur(sumBy(lohn, (d) => d.brutto))), R(eur(sumBy(lohn, (d) => d.amount)))])}</tfoot></table>`;
  const zz = docs.filter((d) => (d.marks || []).includes('zuzahlung'));
  if (zz.length) h += `<h4>Zuzahlungen ${year}</h4><table class="rt"><tbody>${zz.map((d) => tr([esc(d.title) + sub(fmtDate(d.date)), R(eur(d.amount) || '–')])).join('')}</tbody><tfoot>${tr(['Summe', R(eur(sumBy(zz, (d) => d.amount)))])}</tfoot></table><p class="rnote">Belastungsgrenze: 2 % der jährlichen Bruttoeinnahmen zum Lebensunterhalt, bei chronischer Erkrankung 1 % (§ 62 SGB V). Darüber kann bei der Krankenkasse eine Befreiung beantragt werden.</p>`;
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
    <a class="row tap" href="#/aufraeumen"><div class="ics">${icon('archive')}</div><div class="rt"><div class="rn">Aufräumen</div><div class="rs">Löschvorschläge nach Aufbewahrungsfristen${cleanupList().length ? ' · ' + cleanupList().length : ''}</div></div>${icon('chevR', 'chev')}</a>
    <a class="row tap" href="#/trash"><div class="ics">${icon('trash')}</div><div class="rt"><div class="rn">Papierkorb</div><div class="rs">${S.trash.length ? S.trash.length + ' Dokument' + (S.trash.length === 1 ? '' : 'e') + ' · ' : ''}${TRASH_DAYS} Tage wiederherstellbar</div></div>${icon('chevR', 'chev')}</a>
  </div>
  <div class="sec-h"><span>Fristen</span></div>
  <div class="card pad">${fld('Bundesland (für Feiertage bei Fristen)', `<select class="inp" id="setLand">${Object.entries(LAENDER).map(([k, l]) => `<option value="${k}" ${(S.settings.land || '') === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`)}
    <div class="small muted">Fällt ein Fristende auf Wochenende oder Feiertag, gilt der nächste Werktag (§ 193 BGB). Kündigungsstichtage werden auf den Werktag davor gelegt.</div></div>
  <div class="sec-h"><span>Texterkennung & Kamera</span><button class="infob" data-act="ocrInfo" aria-label="Hinweise zur Texterkennung">i</button></div>
  <div class="card pad">
    ${fld('Texterkennung', `<select class="inp" id="setEngine"><option value="auto" ${(S.settings.ocrEngine || 'auto') === 'auto' ? 'selected' : ''}>Automatisch (Google, sonst lokal)</option><option value="local" ${S.settings.ocrEngine === 'local' ? 'selected' : ''}>Nur lokal (Tesseract)</option></select>`)}
    <div class="small muted" id="gocrState" style="margin:-4px 2px 10px">Google-Erkennung: wird geprüft …</div>
    ${fld('Genauigkeit (KI lokal)', `<select class="inp" id="setOcrMode"><option value="thorough" ${S.settings.ocrMode !== 'fast' ? 'selected' : ''}>Gründlich (3 Durchgänge)</option><option value="fast" ${S.settings.ocrMode === 'fast' ? 'selected' : ''}>Schnell (1 Durchgang)</option></select>`)}
    <label class="toggle"><span class="tl">Dokument automatisch erkennen (Test)<small>Blatt im Kamerabild erkennen und entzerren. Aus: es wird auf den weißen Rahmen zugeschnitten. Auch direkt in der Kamera umschaltbar.</small></span><span class="sw"><input type="checkbox" id="setCrop" ${S.settings.autoCrop === true ? 'checked' : ''}><i></i></span></label>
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
  $('#setLand').onchange = (e) => { S.settings.land = e.target.value; setLand(e.target.value); saveSettings(); toast('Feiertage: ' + LAENDER[e.target.value]); };
  $('#setCrop').onchange = (e) => { S.settings.autoCrop = e.target.checked; saveSettings(); };
  $('#setEngine').onchange = (e) => { S.settings.ocrEngine = e.target.value; saveSettings(); };
  $('#setOcrMode').onchange = (e) => { S.settings.ocrMode = e.target.value; saveSettings(); };
  googleOcrAvailable().then((ok) => { const el = $('#gocrState'); if (el) el.innerHTML = ok ? '✓ Google-Erkennung aktiv' : 'Google-Erkennung nicht aktiv – lokale KI arbeitet (Hinweise unter ⓘ)'; });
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
function viewCleanup() {
  const list = cleanupList().sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  return topbar('Aufräumen') + `<div class="section"><p class="small muted">Löschvorschläge nach den Aufbewahrungsregeln (Pflicht bzw. Empfehlung). Die App löscht nichts selbst – du entscheidest. Gelöschtes bleibt ${TRASH_DAYS} Tage im Papierkorb.</p>
    ${list.length ? `<div class="card">${list.map((d) => { const r = retentionAdvice(d); return `<div class="row"><div class="rt"><a href="#/d/${d.id}" class="rn" style="display:block">${esc(d.title)}</a><div class="rs">${esc(r.label)} · bis ${fmtDate(r.until)} (${esc(r.basis)})</div></div>
      <button class="iconbtn ghost" data-act="cleanKeep" data-id="${d.id}" aria-label="Behalten">${icon('star')}</button><button class="iconbtn ghost" data-act="cleanDel" data-id="${d.id}" aria-label="Löschen">${icon('trash')}</button></div>`; }).join('')}</div>` : `<div class="card"><div class="empty">${icon('check')}Nichts aufzuräumen</div></div>`}</div>`;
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
  v.innerHTML = `<video playsinline muted autoplay></video><div class="frame"></div><svg class="camq"><polygon></polygon></svg><div class="flash"></div><div class="sharp"></div>
    <div class="cam-top"><button class="cbtn" data-c="x" aria-label="Schließen">${icon('x')}</button><span class="small" data-c="cnt"></span><button class="camtog ${S.settings.autoCrop === true ? 'on' : ''}" data-c="detect" aria-label="Dokument automatisch erkennen">${icon('sparkle')}<span>Erkennen ${S.settings.autoCrop === true ? 'an' : 'aus'}</span></button><button class="cbtn" data-c="torch" aria-label="Licht">${icon('zap')}</button></div>
    <div class="hint">${S.settings.autoCrop === true ? 'Brief im Rahmen ausrichten · mehrere Seiten nacheinander' : 'Brief im weißen Rahmen ausrichten – gespeichert wird nur der Rahmen'}</div>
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
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 }, advanced: [{ focusMode: 'continuous' }] } });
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
  // Autofokus: dauerhaft nachführen, Tippen stellt auf die Stelle scharf
  const canAF = (caps.focusMode || []).includes('continuous'), canTap = (caps.focusMode || []).includes('single-shot');
  if (canAF) track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {});
  const focusAt = async (nx, ny) => {
    if (!canTap && !canAF) return;
    try { await track.applyConstraints({ advanced: [{ focusMode: canTap ? 'single-shot' : 'continuous', ...(caps.pointsOfInterest !== undefined || 'pointsOfInterest' in (track.getSettings() || {}) ? { pointsOfInterest: [{ x: nx, y: ny }] } : {}) }] }); } catch { }
    if (canTap && canAF) setTimeout(() => track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {}), 1800);
  };
  video.addEventListener('click', (e) => {
    const r = video.getBoundingClientRect(); const ring = document.createElement('div'); ring.className = 'focusring'; ring.style.left = (e.clientX - r.left) + 'px'; ring.style.top = (e.clientY - r.top) + 'px'; v.appendChild(ring); setTimeout(() => ring.remove(), 900);
    focusAt((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); sharpMax = 0;
  });
  // Schärfe messen (Laplace-Varianz in der Bildmitte)
  const sc2 = document.createElement('canvas'); let sharpMax = 0, sharpNow = 0;
  const sharpness = () => {
    const vw = video.videoWidth, vh = video.videoHeight; if (!vw) return 0;
    const w = 240, h = Math.round(240 * vh / vw); sc2.width = w; sc2.height = h; const x = sc2.getContext('2d', { willReadFrequently: true });
    x.drawImage(video, vw * 0.2, vh * 0.2, vw * 0.6, vh * 0.6, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data; let sum = 0, sq = 0, n = 0;
    const gy = (i) => (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
    for (let yy = 1; yy < h - 1; yy += 2) for (let xx = 1; xx < w - 1; xx += 2) { const i = (yy * w + xx) * 4; const l = 4 * gy(i) - gy(i - 4) - gy(i + 4) - gy(i - w * 4) - gy(i + w * 4); sum += l; sq += l * l; n++; }
    const m = sum / n; return sq / n - m * m;
  };
  const isSharp = () => sharpNow > 25 && sharpNow >= sharpMax * 0.6;
  const sharpLoop = () => { if (closed) return; try { sharpNow = sharpness(); sharpMax = Math.max(sharpMax * 0.97, sharpNow); const el = $('.sharp', v); if (el) { const ok = isSharp(); el.classList.toggle('ok', ok); el.textContent = ok ? 'scharf' : 'unscharf – ruhig halten'; } } catch { } setTimeout(sharpLoop, 250); };
  setTimeout(sharpLoop, 500);
  let photoSettings = {};
  if (ic && ic.getPhotoCapabilities) ic.getPhotoCapabilities().then((pc) => { if (pc && pc.imageWidth && pc.imageWidth.max) photoSettings = { imageWidth: pc.imageWidth.max, imageHeight: pc.imageHeight.max }; }).catch(() => {});
  const upd = () => {
    const n = shots.length; $('[data-c="shots"]', v).style.visibility = n ? 'visible' : 'hidden'; $('[data-c="done"]', v).style.visibility = n ? 'visible' : 'hidden';
    $('[data-c="cnt"]', v).textContent = n ? `${n} Seite${n === 1 ? '' : 'n'}` : '';
    if (n) { const u = URL.createObjectURL(shots[n - 1]); urls.push(u); $('[data-c="shots"] img', v).src = u; $('[data-c="shots"] b', v).textContent = n; }
  };
  const grabFrame = () => { const c = document.createElement('canvas'); c.width = video.videoWidth; c.height = video.videoHeight; c.getContext('2d').drawImage(video, 0, 0); return canvasBlob(c, 'image/jpeg', 0.92); };
  // weißer Rahmen in Videokoordinaten (object-fit: cover) und im Foto (ggf. größerer Bildausschnitt)
  const frameRect = () => { const fr = $('.frame', v).getBoundingClientRect(); const vw = video.videoWidth, vh = video.videoHeight; const W = v.clientWidth, H = v.clientHeight; const sc = Math.max(W / vw, H / vh); const ox = (W - vw * sc) / 2, oy = (H - vh * sc) / 2; return { x: (fr.left - ox) / sc / vw, y: (fr.top - oy) / sc / vh, w: fr.width / sc / vw, h: fr.height / sc / vh, av: vw / vh }; };
  const toPhoto = (f, PW, PH) => {
    const ap = PW / PH; let r;
    if (Math.abs(ap - f.av) / f.av < 0.03) r = { x: f.x, y: f.y, w: f.w, h: f.h };
    else if (ap > f.av) { const vis = PH * f.av / PW; r = { x: (1 - vis) / 2 + f.x * vis, y: f.y, w: f.w * vis, h: f.h }; }
    else { const vis = PW / f.av / PH; r = { x: f.x, y: (1 - vis) / 2 + f.y * vis, w: f.w, h: f.h * vis }; }
    const x = Math.max(0, r.x), y = Math.max(0, r.y); return { x, y, w: Math.min(1 - x, r.w), h: Math.min(1 - y, r.h) };
  };
  const svg = $('.camq', v), poly = $('.camq polygon', v), hintEl = $('.hint', v); let seen = 0;
  const live = () => {
    if (closed) return;
    try {
      if (video.videoWidth && S.settings.autoCrop === true) {
        const q = scanLive(video); const W = v.clientWidth, H = v.clientHeight; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        if (q) { seen++; const vw = video.videoWidth, vh = video.videoHeight; const sc = Math.max(W / vw, H / vh); const ox = (W - vw * sc) / 2, oy = (H - vh * sc) / 2; poly.setAttribute('points', q.map(([a, b]) => `${(ox + a * vw * sc).toFixed(1)},${(oy + b * vh * sc).toFixed(1)}`).join(' ')); } else seen = 0;
        const on = seen >= 2; svg.classList.toggle('on', on); v.classList.toggle('found', on);
        hintEl.textContent = on ? 'Dokument erkannt – wird automatisch zugeschnitten' : 'Brief im Rahmen ausrichten · mehrere Seiten nacheinander';
      }
      if (S.settings.autoCrop !== true) { svg.classList.remove('on'); v.classList.remove('found');
      }
    } catch (e) { console.warn(e); }
    setTimeout(live, 450);
  };
  setTimeout(live, 600);
  const snap = async () => {
    if (busySnap || !video.videoWidth) return; busySnap = true;
    // vor dem Auslösen kurz auf Schärfe warten (max. 1,5 s)
    if (!isSharp()) { const h = $('.sharp', v); if (h) h.textContent = 'stelle scharf …'; focusAt(0.5, 0.5); for (let i = 0; i < 6 && !isSharp(); i++) await sleep(250); }
    const fr = frameRect(); let dims = [video.videoWidth, video.videoHeight];
    const fl = $('.flash', v); fl.style.opacity = '.75'; setTimeout(() => { fl.style.opacity = '0'; }, 110);
    let blob = null;
    if (ic) {
      try { blob = await Promise.race([ic.takePhoto(photoSettings).catch(() => ic.takePhoto()), sleep(5000).then(() => null)]); } catch { blob = null; }
      if (blob) { // Ausrichtung an die Vorschau anpassen
        try {
          const bmp = await createImageBitmap(blob);
          dims = [bmp.width, bmp.height];
          if ((video.videoHeight > video.videoWidth) !== (bmp.height > bmp.width)) {
            const c = document.createElement('canvas'); c.width = bmp.height; c.height = bmp.width; const x = c.getContext('2d');
            x.translate(c.width / 2, c.height / 2); x.rotate(Math.PI / 2); x.drawImage(bmp, -bmp.width / 2, -bmp.height / 2); blob = await canvasBlob(c, 'image/jpeg', 0.92);
            dims = [bmp.height, bmp.width];
          }
          if (bmp.close) bmp.close();
        } catch { blob = null; }
      }
    }
    if (!blob) { blob = await grabFrame(); dims = [video.videoWidth, video.videoHeight]; }
    if (blob) { const file = new File([blob], `Seite-${shots.length + 1}.jpg`, { type: 'image/jpeg' }); file._frame = toPhoto(fr, dims[0], dims[1]); shots.push(file); upd(); }
    busySnap = false;
  };
  v.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-c]'); if (!b) return; const c = b.dataset.c;
    if (c === 'snap') snap();
    else if (c === 'done') finish(true);
    else if (c === 'detect') { S.settings.autoCrop = S.settings.autoCrop !== true; saveSettings(); b.classList.toggle('on', S.settings.autoCrop); b.querySelector('span').textContent = 'Erkennen ' + (S.settings.autoCrop ? 'an' : 'aus'); if (!S.settings.autoCrop) { svg.classList.remove('on'); v.classList.remove('found'); hintEl.textContent = 'Brief im weißen Rahmen ausrichten – gespeichert wird nur der Rahmen'; } }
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
    const ar = areaById(c.areaId); if (ar && ar.area.useYears && !f.year) f.year = String(f.periodFrom ? f.periodFrom.slice(0, 4) : f.date ? f.date.slice(0, 4) : new Date().getFullYear());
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
  cal: (el) => { const d = S.docs.find((x) => x.id === el.dataset.id); if (!d) return; openCal({ d, type: el.dataset.type, date: el.dataset.date, time: el.dataset.time || '', key: el.dataset.key }).then(() => { el.innerHTML = el.classList.contains('cal1') ? icon('check') : icon('check') + 'Im Kalender'; }); },
  calAll: () => openCalSheet(),
  togMark: (el) => { const m = el.dataset.m; const l = F.f.marks; const i = l.indexOf(m); if (i >= 0) l.splice(i, 1); else l.push(m); F.touched.add('marks'); F.auto.delete('marks'); if (!F.touched.has('tax')) F.f.tax = marksTax(l); saveDraftSoon(); rerenderForm(); },
  togLink: (el) => { const id = el.dataset.id; const l = F.f.links; const i = l.indexOf(id); if (i >= 0) l.splice(i, 1); else l.push(id); F.touched.add('links'); saveDraftSoon(); rerenderForm(); },
  reviewDoc: async (el) => { const d = S.docs.find((x) => x.id === el.dataset.id); if (!d) return; d.reviewed = true; d.reviewedDate = today(); await saveDoc(d); toast('Als geprüft markiert'); render(); },
  appealFiled: async (el) => { const d = S.docs.find((x) => x.id === el.dataset.id); if (!d) return; d.appealFiled = true; d.appealFiledDate = today(); if (d.mode && d.mode !== 'none' && STATUS[d.mode].some((x) => x[0] === 'widerspruch')) d.status = 'widerspruch'; await saveDoc(d); toast('Einspruch/Widerspruch vermerkt – Entscheidung später verknüpfen'); render(); },
  reviewReset: async (el) => { const d = S.docs.find((x) => x.id === el.dataset.id); if (!d) return; d.reviewed = false; d.appealFiled = false; await saveDoc(d); render(); },
  cleanDel: async (el) => { const d = S.docs.find((x) => x.id === el.dataset.id); if (!d) return; if (!(await uiConfirm('Dokument löschen?', `„${esc(d.title)}“ kommt in den Papierkorb (${TRASH_DAYS} Tage wiederherstellbar).`, 'Löschen', true))) return; await trashDoc(d); toast('In den Papierkorb verschoben', { label: 'Rückgängig', fn: async () => { await restoreDoc(d.id); render(); } }); if (location.hash.startsWith('#/d/')) goBack('#/aufraeumen'); else render(); },
  cleanKeep: async (el) => { const d = S.docs.find((x) => x.id === el.dataset.id); if (!d) return; d.keep = true; await saveDoc(d); toast('Wird dauerhaft behalten'); render(); },
  pcrop: async (el) => {
    const p = F.pages.find((x) => x.key === el.dataset.k); if (!p) return;
    const r = await openCropper(p.src || p.blob, p.quad || null); if (!r) return;
    if (r.full) { p.quad = null; p.rect = null; p.crop = ''; } else { p.quad = r.quad; p.rect = null; p.crop = 'manual'; }
    await reprocess(p);
  },
  reread: () => {
    if (!F || !F.pages.length || F.id) return;
    if (F.pages.some((p) => p.ocr === undefined)) { toast('Texterkennung läuft noch …'); return; }
    F.rereadN = (F.rereadN || 0) + 1; F.reread = true; const v = ((F.rereadN - 1) % 2) + 1;
    // nur automatisch Ausgefülltes zurücksetzen – eigene Eingaben bleiben
    const E = emptyFields(); for (const k of [...F.auto]) if (!F.touched.has(k) && k in E) F.f[k] = Array.isArray(E[k]) ? [...E[k]] : E[k];
    F.auto.clear(); F.ana = null; F.cands = []; F.linkSugg = [];
    const pages = F.pages.filter((p) => isImg(p.type) || p.type === 'application/pdf');
    for (const p of pages) { p.prevText = p.ocr || ''; queuePageOcr(p, v); }
    if (!pages.length) onFormOcr();
    rerenderForm(); toast('Wird nochmal gründlich gelesen …');
  },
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
  closeSheet: () => closeSheet(),
  ocrInfo: () => openSheet(`<h2>Hinweise zur Texterkennung</h2><div class="infotxt">
    <h4>Google-Erkennung einschalten</h4><ol><li>In Chrome die Adresse <b>chrome://flags</b> öffnen</li><li>„Experimental Web Platform features“ suchen → <b>Enabled</b></li><li>Unten „Neu starten“ tippen, Chrome ggf. ganz schließen und neu öffnen</li></ol>
    <p>Ob sie läuft, steht hier unter „Texterkennung“. Bietet Chrome sie auf dem Handy nicht an, arbeitet automatisch die lokale KI.</p>
    <h4>Genauigkeit</h4><p><b>Gründlich:</b> 3 Durchgänge, unsichere Zahlen werden nochmals gelesen (ca. 5–7 s pro Seite). <b>Schnell:</b> 1 Durchgang (ca. 2 s).</p>
    <h4>Gute Fotos</h4><ul><li>Blatt flach hinlegen, gleichmäßiges Licht, keine Schatten</li><li>Ins Bild tippen zum Scharfstellen, auf „scharf“ warten</li><li>Ganze Seite im weißen Rahmen</li></ul>
    <h4>Lernen</h4><p>Korrigierte Beträge und Absender merkt sich die App und liest sie bei ähnlichen Dokumenten an derselben Stelle.</p>
    <p class="small muted">Alles läuft auf dem Handy, es wird nichts hochgeladen.</p></div>
    <div class="actions"><button class="btn" data-act="closeSheet">Verstanden</button></div>`),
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
  try { const r = await processImage(p.src || p.blob, p.rot, p.enh, p.quad ? { quad: p.quad } : p.rect ? { rect: p.rect } : null); if (p.url) URL.revokeObjectURL(p.url); Object.assign(p, { blob: r.blob, thumb: r.thumb, url: null, dirty: true }); queuePageOcr(p); }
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
  setLand(S.settings.land || '');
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
  setTimeout(() => learnFromExisting().catch(console.warn), 4000);
  if ('serviceWorker' in navigator && !isPreview) {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW', e));
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) toast('Neue Version installiert', { label: 'Neu laden', fn: () => location.reload() }); });
  }
  if (!isPreview && S.settings.ocr !== false && !S.settings.vendorCached && navigator.onLine) setTimeout(() => prepOffline(true), 6000);
  if (navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then((p) => { S.settings.persisted = p; });
}
boot();
