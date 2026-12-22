/**
 * Inbetriebnahmeprüfung nach DIN VDE 0100-600 – Simulation.
 *
 * Grundlage:
 * - das betriebliche Inbetriebnahme-/Messprotokoll (Messpunkte, Grenzwerte, Reihenfolge),
 * - der Schaltplan der AP2 (Winter 2026/27): Einspeisung -XD0, Hauptschalter -QB1, Klemmen -XD2,
 *   Steckdose -XD11 hinter -FC1 (B10) und -FB1 (RCD 10 mA Typ A), Netzteil -TB1 hinter -FC3,
 *   24-V-PELV (-X1) mit PELV-Trennklemme, CEE-Steckdose -XD13 hinter -QA2/-QA3 und dem Wendeschütz -QA5/-QA6,
 * - das Prüfgerät Gossen Metrawatt PROFITEST MXTRA (Drehschalter, Tasten, Anzeigen nach Fotos).
 *
 * Alle Messwerte sind Übungswerte.
 */

// =====================================================================
// Prüfgerät
// =====================================================================

export type DialPos = 'AUTO' | 'SETUP' | 'IΔN' | 'IF' | 'ZL-PE' | 'ZL-N' | 'RE' | 'RLO' | 'RISO' | 'EXTRA' | 'SENSOR' | 'U';

/**
 * Stellungen des Drehschalters in der Reihenfolge der Bedienungsanleitung (Serie PROFITEST MASTER):
 * SETUP, IΔN, IF, ZL-PE, ZL-N, RE, RLO, RISO, U, SENSOR, EXTRA, AUTO – ringsum, AUTO liegt neben SETUP.
 * `seen` = durch Fotos oder Bedienungsanleitung bestätigt.
 */
export const DIAL: { id: DialPos; label: string; title: string; seen: boolean }[] = [
  { id: 'AUTO', label: 'AUTO', title: 'Prüfsequenzen', seen: true },
  { id: 'SETUP', label: 'SETUP', title: 'Geräteeinstellungen', seen: true },
  { id: 'IΔN', label: 'IΔN', title: 'RCD: Berührungsspannung UIΔN und Auslösezeit tA', seen: true },
  { id: 'IF', label: 'IF ◿', title: 'RCD: Auslösestrom (ansteigender Prüfstrom)', seen: true },
  { id: 'ZL-PE', label: 'ZL-PE', title: 'Schleifenimpedanz L–PE', seen: true },
  { id: 'ZL-N', label: 'ZL-N', title: 'Netzinnenimpedanz L–N, Kurzschlussstrom IK', seen: true },
  { id: 'RE', label: 'RE', title: 'Erdungswiderstand', seen: true },
  { id: 'RLO', label: 'RLO', title: 'Niederohm: Durchgängigkeit des Schutzleiters', seen: true },
  { id: 'RISO', label: 'RISO', title: 'Isolationswiderstand', seen: true },
  { id: 'U', label: 'U', title: 'Spannung, Frequenz, Drehfeld', seen: true },
  { id: 'SENSOR', label: 'SENSOR', title: 'Zangen-/Sensormessungen', seen: true },
  { id: 'EXTRA', label: 'EXTRA', title: 'Sonderfunktionen', seen: true },
];

export interface Device {
  on: boolean;
  pos: DialPos;
  // RCD (Stellungen IΔN und IF)
  rcdIn: number;
  rcdType: 'AC' | 'A' | 'F' | 'B';
  /** Nennstrom des RCD – nur zur Dokumentation im Gerät */
  rcdNenn: number;
  factor: 1 | 2 | 5;
  /** Wellenform: ~ Sinus, ⏜ Halbwelle (pulsierender Gleichstrom), = Gleichstrom (nur Typ B) */
  form: '~' | '⏜' | '=';
  ul: 25 | 50 | 65;
  netz: 'TN/TT' | 'IT';
  /** Berührungsspannung gemessen (START), wartet auf die IΔN-Taste */
  armed: boolean;
  // Überstromschutz (ZL-N, ZL-PE)
  fuseChar: 'B' | 'C';
  fuseIn: number;
  section: string;
  zLimit: 'Ia' | '2/3 Z' | '3/4 Z';
  zConn: 'schuko' | '2pol';
  // Spannung
  uMode: 'UL-N-PE' | 'U3~';
  uConn: 'schuko' | '2pol';
  // Niederohm (RLO)
  pol: '±' | '+' | '−';
  /** Softkey ROFFSET ON/OFF */
  roffOn: boolean;
  /** ermittelter Offset in Ω (null = noch nicht ermittelt, Anzeige 0,00 Ω) */
  offset: number | null;
  /** Offset wurde mit kurzgeschlossener Leitung ermittelt (für die Auswertung) */
  offsetOk: boolean;
  /** Warnhinweis „OFFSET“ nach dem ersten Druck auf IΔN */
  offsetPrompt: boolean;
  rloLimit: number;
  // Isolation
  isoU: 15 | 50 | 100 | 250 | 325 | 500 | 1000;
  isoRamp: boolean;
  isoLimit: number;
}

// =====================================================================
// Anlage und Messpunkte
// =====================================================================

export type PointId =
  | 'AST'
  | 'XD0'
  | 'XD2:1'
  | 'XD2:3'
  | 'XD2:4'
  | 'XD2:5'
  | 'XD2:7'
  | 'XD3'
  | 'XDPE'
  | 'XD10'
  | 'XD12'
  | 'XD13'
  | 'XDPELV'
  | 'TB1'
  | 'TABLEAU'
  | 'PLATTE'
  | 'TISCH'
  | 'TUER'
  | 'XD11'
  | 'X1:1'
  | 'X1:6'
  | 'XPE:1'
  | 'KURZ';

type Node = 'PE' | 'L1' | 'L2' | 'L3' | 'N' | 'L+' | 'L-' | 'KURZ';

export interface PointDef {
  id: PointId;
  label: string;
  short: string;
  group: string;
  node: Node;
}

export const POINTS: PointDef[] = [
  { id: 'AST', label: 'Anschlussstecker (AST), PE-Kontakt', short: 'AST', group: 'Zuleitung', node: 'PE' },
  { id: 'XD2:1', label: '-XD2:1 (L1)', short: '-XD2:1', group: 'Klemmleiste -XD2 (Einspeisung)', node: 'L1' },
  { id: 'XD2:3', label: '-XD2:3 (L2)', short: '-XD2:3', group: 'Klemmleiste -XD2 (Einspeisung)', node: 'L2' },
  { id: 'XD2:4', label: '-XD2:4 (L3)', short: '-XD2:4', group: 'Klemmleiste -XD2 (Einspeisung)', node: 'L3' },
  { id: 'XD2:5', label: '-XD2:5 (N)', short: '-XD2:5', group: 'Klemmleiste -XD2 (Einspeisung)', node: 'N' },
  { id: 'XD2:7', label: '-XD2:7 (PE)', short: '-XD2:7', group: 'Klemmleiste -XD2 (Einspeisung)', node: 'PE' },
  { id: 'X1:1', label: '-X1:1 (L+ 24 V)', short: '-X1:1', group: '24-V-Ebene (PELV)', node: 'L+' },
  { id: 'X1:6', label: '-X1:6 (L− 0 V)', short: '-X1:6', group: '24-V-Ebene (PELV)', node: 'L-' },
  { id: 'XPE:1', label: '-XPE:1 (PE)', short: '-XPE:1', group: '24-V-Ebene (PELV)', node: 'PE' },
  { id: 'XD0', label: '-XD0:PE (CEE-Gerätestecker)', short: '-XD0:PE', group: 'Schutzleiter im Schaltschrank', node: 'PE' },
  { id: 'XD3', label: '-XD3:PE (Motorabgang)', short: '-XD3:PE', group: 'Schutzleiter im Schaltschrank', node: 'PE' },
  { id: 'XDPE', label: '-XDPE (PE-Schiene)', short: '-XDPE', group: 'Schutzleiter im Schaltschrank', node: 'PE' },
  { id: 'XDPELV', label: '-XDPELV', short: '-XDPELV', group: 'Schutzleiter im Schaltschrank', node: 'PE' },
  { id: 'TB1', label: '-TB1:PE (Netzteil)', short: '-TB1:PE', group: 'Schutzleiter im Schaltschrank', node: 'PE' },
  { id: 'PLATTE', label: 'Montageplatte', short: 'Montageplatte', group: 'Schutzleiter im Schaltschrank', node: 'PE' },
  { id: 'TUER', label: 'Tür', short: 'Tür', group: 'Schutzleiter im Schaltschrank', node: 'PE' },
  { id: 'XD11', label: 'Steckdose -XD11 (PE)', short: 'Steckdose', group: 'Schutzleiter im Schaltschrank', node: 'PE' },
  { id: 'XD13', label: '-XD13:PE (CEE-Steckdose Motor)', short: '-XD13:PE', group: 'Schutzleiter im Schaltschrank', node: 'PE' },
  { id: 'XD10', label: '-XD10:PE (Steckverbinder Mechanik)', short: '-XD10:PE', group: 'Steckverbinder und Anlage', node: 'PE' },
  { id: 'XD12', label: '-XD12:PE (Steckverbinder Tableau)', short: '-XD12:PE', group: 'Steckverbinder und Anlage', node: 'PE' },
  { id: 'TABLEAU', label: 'Bedientableau', short: 'Bedientableau', group: 'Steckverbinder und Anlage', node: 'PE' },
  { id: 'TISCH', label: 'Tisch (Achsenmodell)', short: 'Tisch', group: 'Steckverbinder und Anlage', node: 'PE' },
];

export const pointDef = (id: PointId | null) => (id ? POINTS.find((p) => p.id === id) : undefined);
export const pointShort = (id: PointId | null) => (id === 'KURZ' ? 'kurzgeschl.' : pointDef(id)?.short ?? '—');

export interface Plant {
  /** Anschlussstecker (AST) steckt in der Versorgung */
  plugged: boolean;
  secured: boolean;
  qb1: boolean;
  fc1: boolean;
  fb1: boolean;
  fc3: boolean;
  fc4: boolean;
  /** -QA2/-QA3 angezogen (unter Spannung: NOT-AUS quittiert; spannungsfrei: von Hand geschlossen) */
  qa23: boolean;
  qa5: boolean;
  qa6: boolean;
  /** Netzteil -TB1 angeschlossen */
  psuConnected: boolean;
  pelvOpen: boolean;
  bridge24: boolean;
  motorPlugged: boolean;
  /** Einstellung Motorschutzschalter -FC7 in A */
  fc7: number;
  /** Prüfstecker (Schuko) in der Steckdose -XD11 */
  plugTester: boolean;
  /** 3-polige Messspitzen in der CEE-Steckdose -XD13 */
  adapter: boolean;
  tipA: PointId | null;
  tipB: PointId | null;
}

// =====================================================================
// Protokollzeilen (wie im betrieblichen Protokoll)
// =====================================================================

export interface RloRow {
  nr: number;
  point: PointId;
  text: string;
  length: string;
  clamps: number;
  limit: number;
}

/** Niederohmmessung: Messpunkt 1 ist immer der Anschlussstecker (AST) */
export const RLO_ROWS: RloRow[] = [
  { nr: 1, point: 'XD0', text: '-XD0:PE', length: '1,8 m / 2,5 mm²', clamps: 5, limit: 0.05 },
  { nr: 2, point: 'XD2:7', text: '-XD2:PE', length: '2,2 m / 2,5 mm²', clamps: 7, limit: 0.07 },
  { nr: 3, point: 'XD3', text: '-XD3:PE', length: '2,4 m / 2,5 mm²', clamps: 9, limit: 0.08 },
  { nr: 4, point: 'XDPE', text: '-XDPE', length: '3,4 m / 2,5 mm²', clamps: 9, limit: 0.09 },
  { nr: 5, point: 'XD10', text: '-XD10:PE', length: '3,2 m / 2,5 mm²', clamps: 11, limit: 0.1 },
  { nr: 6, point: 'XD12', text: '-XD12:PE', length: '3,3 m / 2,5 mm²', clamps: 11, limit: 0.1 },
  { nr: 7, point: 'XD13', text: '-XD13:PE', length: '2,8 m / 2,5 mm²', clamps: 11, limit: 0.1 },
  { nr: 8, point: 'XDPELV', text: '-XDPELV', length: '3,2 m / 2,5 mm²', clamps: 9, limit: 0.09 },
  { nr: 9, point: 'TB1', text: '-TB1:PE', length: '3,3 m / 2,5 mm²', clamps: 9, limit: 0.09 },
  { nr: 10, point: 'TABLEAU', text: 'Bedientableau', length: '4,8 m / 2,5 mm²', clamps: 14, limit: 0.14 },
  { nr: 11, point: 'PLATTE', text: 'Montageplatte', length: '2,2 m / 2,5 mm²', clamps: 8, limit: 0.07 },
  { nr: 12, point: 'TISCH', text: 'Tisch', length: '3,4 m, 2,5 mm² + 2,1 m, 6 mm²', clamps: 12, limit: 0.1 },
  { nr: 13, point: 'TUER', text: 'Tür', length: '3,3 m / 2,5 mm²', clamps: 9, limit: 0.09 },
  { nr: 14, point: 'XD11', text: 'Steckdose', length: '2,6 m / 2,5 mm²', clamps: 9, limit: 0.08 },
];

/** Formel aus dem Protokoll: R = (Klemmstellen · 1 m + Leitungslänge) / (γ · A), γ(Cu) = 56 m/(Ω·mm²) */
export const GAMMA_CU = 56;
export function rloCalc(lengthM: number, clamps: number, areaMm2: number): number {
  return (clamps * 1 + lengthM) / (GAMMA_CU * areaMm2);
}

export interface PairRow {
  nr: number;
  a: PointId;
  b: PointId;
  text: string;
}

export const ISO_ROWS: (PairRow & { limit: number; u: 250 | 500; group: string })[] = [
  { nr: 1, a: 'XD2:1', b: 'XD2:7', text: '-XD2:1 (L1) – -XD2:7 (PE)', limit: 1, u: 500, group: 'Aktive Leiter gegen PE' },
  { nr: 2, a: 'XD2:3', b: 'XD2:7', text: '-XD2:3 (L2) – -XD2:7 (PE)', limit: 1, u: 500, group: 'Aktive Leiter gegen PE' },
  { nr: 3, a: 'XD2:4', b: 'XD2:7', text: '-XD2:4 (L3) – -XD2:7 (PE)', limit: 1, u: 500, group: 'Aktive Leiter gegen PE' },
  { nr: 4, a: 'XD2:5', b: 'XD2:7', text: '-XD2:5 (N) – -XD2:7 (PE)', limit: 1, u: 500, group: 'Aktive Leiter gegen PE' },
  { nr: 5, a: 'XD2:1', b: 'XD2:3', text: 'L1 – L2', limit: 1, u: 500, group: 'Zwischen aktiven Leitern' },
  { nr: 6, a: 'XD2:1', b: 'XD2:4', text: 'L1 – L3', limit: 1, u: 500, group: 'Zwischen aktiven Leitern' },
  { nr: 7, a: 'XD2:3', b: 'XD2:4', text: 'L2 – L3', limit: 1, u: 500, group: 'Zwischen aktiven Leitern' },
  { nr: 8, a: 'XD2:1', b: 'XD2:5', text: 'L1 – N', limit: 1, u: 500, group: 'Zwischen aktiven Leitern' },
  { nr: 9, a: 'XD2:3', b: 'XD2:5', text: 'L2 – N', limit: 1, u: 500, group: 'Zwischen aktiven Leitern' },
  { nr: 10, a: 'XD2:4', b: 'XD2:5', text: 'L3 – N', limit: 1, u: 500, group: 'Zwischen aktiven Leitern' },
  { nr: 11, a: 'X1:1', b: 'XPE:1', text: '-X1:1 (L+) – -XPE:1', limit: 0.5, u: 250, group: 'PELV-Stromkreis (250 V DC)' },
  { nr: 12, a: 'X1:6', b: 'XPE:1', text: '-X1:6 (L−) – -XPE:1', limit: 0.5, u: 250, group: 'PELV-Stromkreis (250 V DC)' },
];

export const U_ROWS: (PairRow & { soll: string; nominal: number; dc?: boolean })[] = [
  { nr: 1, a: 'XD2:1', b: 'XD2:3', text: 'L1 – L2', soll: '400 V AC', nominal: 400 },
  { nr: 2, a: 'XD2:1', b: 'XD2:4', text: 'L1 – L3', soll: '400 V AC', nominal: 400 },
  { nr: 3, a: 'XD2:3', b: 'XD2:4', text: 'L2 – L3', soll: '400 V AC', nominal: 400 },
  { nr: 4, a: 'XD2:1', b: 'XD2:5', text: 'L1 – N', soll: '230 V AC', nominal: 230 },
  { nr: 5, a: 'XD2:3', b: 'XD2:5', text: 'L2 – N', soll: '230 V AC', nominal: 230 },
  { nr: 6, a: 'XD2:4', b: 'XD2:5', text: 'L3 – N', soll: '230 V AC', nominal: 230 },
  { nr: 7, a: 'XD2:5', b: 'XD2:7', text: 'N – PE', soll: '0 V AC', nominal: 0 },
  { nr: 8, a: 'X1:1', b: 'X1:6', text: '-X1:1 (L+) – -X1:6 (L−)', soll: '24 V DC', nominal: 24, dc: true },
  { nr: 9, a: 'X1:1', b: 'XPE:1', text: '-X1:1 (L+) – -XPE:1', soll: '24 V DC', nominal: 24, dc: true },
];

const samePair = (r: { a: PointId; b: PointId }, a: PointId | null, b: PointId | null) => (r.a === a && r.b === b) || (r.a === b && r.b === a);

export const SICHT_ITEMS = [
  'Fachgerechte Auswahl von Schutzmaßnahmen gegen elektrischen Schlag (RCD, PELV, Umhausung, Isolierung …)',
  'Schaltpläne vollständig und vorhanden',
  'Vorhandensein von Warnhinweisen und anderen Informationen',
  'Vollständige Kennzeichnung der Bauteile und Klemmleisten',
  'Betriebsmittel fachgerecht montiert',
  'Leitungen fachgerecht verlegt',
  'Schutzleiter fachgerecht angeschlossen',
  'Verdrahtung nach Schaltplan',
  'Keine Beschädigung der Leitungen',
  'Fachgerechte Auswahl der Leiterquerschnitte',
  'Fachgerechte Auswahl der Leiterfarben',
  'Fachgerechte Auswahl der Sensoren',
  'Fachgerechte Auswahl der Betriebsmittel',
  'Keine Beschädigung der Betriebsmittel',
  'Keine Beschädigung an der Zuleitung',
  'Korrekte Einstellung des Motorschutzschalters (IN = 0,16 A, siehe Motor)',
];

export const FK_ITEMS = ['Funktion Not-Aus', 'Funktion Tippbetrieb lt. Funktionsbeschreibung', 'Funktion Automatikbetrieb lt. Funktionsbeschreibung', 'Signal- und Meldeleuchten werden korrekt angesteuert'];

// =====================================================================
// Szenarien
// =====================================================================

export type Fault = 'none' | 'pe-tuer' | 'pe-xd10' | 'iso-l2' | 'drehfeld' | 'rcd-slow' | 'fc7';

export interface Scenario {
  id: string;
  title: string;
  short: string;
  guided: boolean;
  fault: Fault;
  solution: string;
  xp: number;
}

export const SCENARIOS: Scenario[] = [
  { id: 'vde-gefuehrt', title: 'Geführte Inbetriebnahme', short: 'Schritt für Schritt nach eurem Protokoll – die Anlage ist in Ordnung', guided: true, fault: 'none', solution: 'Die Anlage war mängelfrei.', xp: 80 },
  { id: 'vde-f1', title: 'Fehlersuche 1', short: 'Prüfe selbstständig – irgendwo steckt ein Fehler', guided: false, fault: 'pe-tuer', solution: 'Der Schutzleiter der Schaltschranktür war nicht angeschlossen. Bei einem Fehler an einem Bauteil in der Tür (z. B. Leuchtmelder) läge die Tür unter Spannung.', xp: 90 },
  { id: 'vde-f2', title: 'Fehlersuche 2', short: 'Prüfe selbstständig – irgendwo steckt ein Fehler', guided: false, fault: 'iso-l2', solution: 'Isolationsfehler zwischen L2 und PE (0,42 MΩ < 1 MΩ) – z. B. eine gequetschte Ader. Die Anlage darf so nicht in Betrieb gehen.', xp: 90 },
  { id: 'vde-f3', title: 'Fehlersuche 3', short: 'Prüfe selbstständig – irgendwo steckt ein Fehler', guided: false, fault: 'drehfeld', solution: 'Mit -QA5 (Linksfahrt) lag an -XD13 ein Linksdrehfeld an: zwei Außenleiter der Einspeisung sind vertauscht. Der Schlitten würde falsch herum fahren, und die Endlagen würden in der falschen Richtung überwacht.', xp: 90 },
  { id: 'vde-f4', title: 'Fehlersuche 4', short: 'Prüfe selbstständig – irgendwo steckt ein Fehler', guided: false, fault: 'rcd-slow', solution: 'Der RCD -FB1 hat erst nach ca. 245 ms ausgelöst. Das Prüfgerät zeigt mit seiner Grenze < 300 ms „in Ordnung“ – euer Protokoll fordert aber ≤ 200 ms. Also n. i. O.', xp: 90 },
  { id: 'vde-f5', title: 'Fehlersuche 5', short: 'Prüfe selbstständig – irgendwo steckt ein Fehler', guided: false, fault: 'pe-xd10', solution: 'Die PE-Klemmstelle im Steckverbinder -XD10 war lose: -XD10:PE und der Tisch hatten einen viel zu hohen Schutzleiterwiderstand.', xp: 90 },
  { id: 'vde-f6', title: 'Fehlersuche 6', short: 'Erst genau hinschauen, dann messen', guided: false, fault: 'fc7', solution: 'Der Motorschutzschalter -FC7 stand auf 0,40 A statt auf 0,16 A (Bemessungsstrom des Motors). Bei der Besichtigung zu finden – und richtig einzustellen.', xp: 90 },
];

// =====================================================================
// Sitzung und „wahre“ Werte
// =====================================================================

export interface Truth {
  pe: Partial<Record<PointId, number>>;
  iso: Record<number, number>;
  ull: [number, number, number];
  uln: [number, number, number];
  unpe: number;
  u24: number;
  lead: number;
  ub10: number;
  ta: number;
  iF: number;
  zi: number;
}

export interface Measurement {
  n: number;
  kind: 'U' | 'U-STECKER' | 'U3' | 'RLO' | 'RISO' | 'UIDN' | 'UIF' | 'IDN' | 'IF' | 'ZLN';
  a?: PointId | null;
  b?: PointId | null;
  value?: number;
  text: string;
  extra: Record<string, number | string | boolean | null>;
  plant: Plant;
  dev: Device;
}

export interface Row {
  label: string;
  limit?: string;
  value: string;
  unit: string;
  bad?: boolean;
}

export type MainsLed = 'off' | 'green' | 'red' | 'redblink';
export interface Leds {
  mains: MainsLed;
  ulrl: boolean;
  rcd: boolean;
}

export interface Result {
  pos: DialPos;
  rows: Row[];
  line?: string;
  bottom?: string;
  msg?: string;
  level?: 'ok' | 'warn' | 'err';
  leds: Leds;
  m?: Measurement;
}

export interface Session {
  scenario: Scenario;
  plant: Plant;
  dev: Device;
  truth: Truth;
  log: Measurement[];
  events: { n: number; kind: string; ok?: boolean }[];
  counter: number;
  last: Result | null;
  notice?: string;
}

function rng(seed: number) {
  let x = seed >>> 0 || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return ((x >>> 0) % 100000) / 100000;
  };
}

const r2 = (x: number) => Math.round(x * 100) / 100;

export function newSession(scenario: Scenario, seed = Date.now()): Session {
  const r = rng(seed);
  const pe: Partial<Record<PointId, number>> = {};
  for (const row of RLO_ROWS) pe[row.point] = Math.max(0.01, Math.floor(row.limit * (0.45 + r() * 0.3) * 100) / 100);
  pe['XPE:1'] = pe.XDPE;
  if (scenario.fault === 'pe-tuer') pe.TUER = Infinity;
  if (scenario.fault === 'pe-xd10') {
    pe.XD10 = r2(0.84 + r() * 0.1);
    pe.TISCH = r2((pe.XD10 ?? 0.9) + 0.03);
  }
  const iso: Record<number, number> = {};
  for (const row of ISO_ROWS) iso[row.nr] = Math.round(180 + r() * 700);
  if (scenario.fault === 'iso-l2') iso[2] = 0.42;
  return {
    scenario,
    plant: {
      plugged: true,
      secured: false,
      qb1: true,
      fc1: true,
      fb1: true,
      fc3: true,
      fc4: true,
      qa23: false,
      qa5: false,
      qa6: false,
      psuConnected: true,
      pelvOpen: false,
      bridge24: false,
      motorPlugged: true,
      fc7: scenario.fault === 'fc7' ? 0.4 : 0.16,
      plugTester: false,
      adapter: false,
      tipA: null,
      tipB: null,
    },
    dev: {
      on: false,
      pos: 'IΔN',
      rcdIn: 30,
      rcdType: 'AC',
      rcdNenn: 25,
      factor: 1,
      form: '~',
      ul: 50,
      netz: 'TN/TT',
      armed: false,
      fuseChar: 'B',
      fuseIn: 16,
      section: '1,5',
      zLimit: '2/3 Z',
      zConn: 'schuko',
      uMode: 'UL-N-PE',
      uConn: '2pol',
      pol: '±',
      roffOn: false,
      offset: null,
      offsetOk: false,
      offsetPrompt: false,
      rloLimit: 1,
      isoU: 1000,
      isoRamp: false,
      isoLimit: 1,
    },
    truth: {
      pe,
      iso,
      ull: [r2(398 + r() * 6), r2(398 + r() * 6), r2(398 + r() * 6)],
      uln: [r2(229 + r() * 4), r2(229 + r() * 4), r2(229 + r() * 4)],
      unpe: r2(0.2 + r() * 0.4),
      u24: r2(24.0 + r() * 0.3),
      lead: r2(0.11 + r() * 0.04),
      ub10: Math.round((0.2 + r() * 0.3) * 10) / 10,
      ta: scenario.fault === 'rcd-slow' ? 245 : Math.round(14 + r() * 16),
      iF: Math.round((6.1 + r() * 2.4) * 10) / 10,
      zi: r2(0.44 + r() * 0.2),
    },
    log: [],
    events: [],
    counter: 0,
    last: null,
  };
}

// =====================================================================
// Zustände der Anlage
// =====================================================================

export const live = {
  xd2: (p: Plant) => p.plugged && p.qb1,
  xd11: (p: Plant) => p.plugged && p.qb1 && p.fc1 && p.fb1,
  dc: (p: Plant) => p.plugged && p.qb1 && p.fc3 && p.psuConnected && p.fc4 && !p.bridge24,
  xd13: (p: Plant) => p.plugged && p.qb1 && p.qa23 && (p.qa5 || p.qa6),
};

/** Folgen von Schaltzuständen anwenden; gibt einen Hinweis zurück */
export function setPlant(s: Session, patch: Partial<Plant>): string | undefined {
  const p = s.plant;
  let note: string | undefined;
  if (patch.plugged !== undefined && patch.plugged !== p.plugged) {
    // Schütze fallen ab bzw. werden losgelassen
    patch = { ...patch, qa23: false, qa5: false, qa6: false };
    if (patch.plugged) patch.secured = false;
    if (patch.plugged && (p.tipA === 'AST' || p.tipB === 'AST')) {
      patch.tipA = p.tipA === 'AST' ? null : (patch.tipA ?? p.tipA);
      patch.tipB = p.tipB === 'AST' ? null : (patch.tipB ?? p.tipB);
    }
  }
  if ((patch.tipA === 'AST' || patch.tipB === 'AST') && (patch.plugged ?? p.plugged)) {
    return 'Der Anschlussstecker steckt in der Steckdose – sein PE-Kontakt ist nicht zugänglich. Erst ziehen.';
  }
  if (patch.qa5) patch.qa6 = false;
  if (patch.qa6) patch.qa5 = false;
  if (patch.adapter && (patch.motorPlugged ?? p.motorPlugged)) {
    return 'In -XD13 steckt noch der Motorstecker. Erst den Motor abstecken, dann die Messspitzen einstecken.';
  }
  if (patch.motorPlugged && p.adapter) patch.adapter = false;
  // Auf dem Prüfstecker steckt immer nur ein Einsatz: Schuko, 2-Pol-Adapter (Messspitzen) oder 3-Pol-Adapter
  if (patch.plugTester) {
    if (p.tipA || p.tipB || p.adapter) note = 'Schuko-Steckereinsatz auf den Prüfstecker gesetzt – Messspitzen bzw. 3-Pol-Adapter abgenommen.';
    patch = { ...patch, tipA: null, tipB: null, adapter: false };
  } else if (patch.adapter) {
    if (p.plugTester || p.tipA || p.tipB) note = '3-Pol-Adapter (2-Pol-Adapter + Messleitung) in -XD13 gesteckt.';
    patch = { ...patch, plugTester: false, tipA: null, tipB: null };
  } else if ((patch.tipA || patch.tipB) && (p.plugTester || p.adapter)) {
    note = p.plugTester ? 'Prüfstecker aus -XD11 gezogen und den 2-Pol-Adapter mit den Messspitzen aufgesetzt.' : '3-Pol-Adapter aus -XD13 gezogen – weiter mit den zwei Messspitzen.';
    patch = { ...patch, plugTester: false, adapter: false };
  }
  Object.assign(p, patch);
  if (p.plugged && p.qb1 && p.fc3 && p.psuConnected && p.fc4 && p.bridge24) {
    p.fc4 = false;
    note = 'Kurzschluss auf der 24-V-Ebene: Die Brücke L+/L− steckt noch! -FC4 hat ausgelöst. Brücke entfernen, dann -FC4 wieder einschalten.';
  }
  if (!p.plugged && (patch.qa23 || patch.qa5 || patch.qa6)) note = 'Spannungsfrei: Schütz von Hand geschlossen (Handbetätigung) – z. B. für die Isolationsmessung.';
  if (p.plugged && p.qa23 && !live.dc(p)) {
    p.qa23 = false;
    p.qa5 = false;
    p.qa6 = false;
    if (patch.qa23 || patch.qa5 || patch.qa6) note = note ?? 'Ohne 24-V-Steuerspannung (Netzteil angeschlossen, -FC3 und -FC4 ein, keine Brücke) ziehen -QA2/-QA3 nicht an.';
  }
  if (p.plugged && (patch.qa5 || patch.qa6) && !p.qa23) {
    p.qa5 = false;
    p.qa6 = false;
    note = 'Erst NOT-AUS quittieren: -QA2/-QA3 müssen angezogen sein, sonst bekommt die Steckdose -XD13 auch mit betätigtem Wendeschütz keine Spannung.';
  } else if (p.plugged && (patch.qa5 || patch.qa6)) {
    note = `${patch.qa5 ? '-QA5' : '-QA6'} von Hand am Schütz betätigt. Vorsicht, der Schaltschrank steht unter Spannung: nur mit geeignetem Werkzeug und im Beisein der Elektrofachkraft.`;
  }
  s.notice = note;
  return note;
}

function nodeOf(id: PointId | null): Node | null {
  if (!id) return null;
  if (id === 'KURZ') return 'KURZ';
  return pointDef(id)?.node ?? null;
}

/** Spannung zwischen zwei Punkten (Effektivwert) und ob es Gleichspannung ist */
function voltage(s: Session, a: PointId, b: PointId): { u: number; dc: boolean; floating?: boolean } {
  const p = s.plant;
  const t = s.truth;
  const na = nodeOf(a)!;
  const nb = nodeOf(b)!;
  const ac = live.xd2(p);
  const phases: Record<string, number> = { L1: 0, L2: 1, L3: 2 };
  const isPh = (n: Node) => n in phases;
  const dcLive = live.dc(p);
  const dcNode = (n: Node) => n === 'L+' || n === 'L-';
  if (na === nb) return { u: 0, dc: false };
  if (dcNode(na) || dcNode(nb)) {
    const other = dcNode(na) ? nb : na;
    const dn = dcNode(na) ? na : nb;
    if (dcNode(other)) return { u: dcLive ? t.u24 : 0, dc: true };
    // gegen PE
    if (other === 'PE' || other === 'N') {
      if (!dcLive) return { u: 0, dc: true };
      if (p.pelvOpen) return { u: 1.3, dc: true, floating: true };
      return { u: dn === 'L+' ? t.u24 : 0, dc: true };
    }
    // gegen einen Außenleiter
    if (!ac) return { u: 0, dc: false };
    return { u: t.uln[phases[other]!]!, dc: false };
  }
  if (!ac) return { u: 0, dc: false };
  if (isPh(na) && isPh(nb)) {
    const i = phases[na]!;
    const j = phases[nb]!;
    const key = (i + j === 1 ? 0 : i + j === 2 ? 1 : 2) as 0 | 1 | 2; // L1-L2, L1-L3, L2-L3
    return { u: t.ull[key], dc: false };
  }
  if (isPh(na) || isPh(nb)) {
    const ph = isPh(na) ? na : nb;
    return { u: t.uln[phases[ph]!]!, dc: false };
  }
  // N gegen PE
  return { u: t.unpe, dc: false };
}

function rloBetween(s: Session, a: PointId, b: PointId): number {
  if (a === 'KURZ' && b === 'KURZ') return 0;
  if (a === 'KURZ' || b === 'KURZ') return Infinity;
  if (a === b) return 0;
  const na = nodeOf(a);
  const nb = nodeOf(b);
  if (na !== 'PE' || nb !== 'PE') return Infinity;
  const ra = a === 'AST' ? 0 : s.truth.pe[a];
  const rb = b === 'AST' ? 0 : s.truth.pe[b];
  if (ra === undefined || rb === undefined) return Infinity;
  if (!isFinite(ra) || !isFinite(rb)) return Infinity;
  return Math.abs(rb - ra);
}

function isoBetween(s: Session, a: PointId, b: PointId): { value: number; warn: string[] } {
  const p = s.plant;
  const warn: string[] = [];
  const na = nodeOf(a);
  const nb = nodeOf(b);
  if (a === 'KURZ' || b === 'KURZ' || na === nb) return { value: 0, warn };
  const row = ISO_ROWS.find((r) => samePair(r, a, b));
  let v = row ? s.truth.iso[row.nr]! : 500;
  if (!row && (na === 'PE') !== (nb === 'PE')) v = 400;
  const nr = row?.nr ?? 0;
  if (p.psuConnected) {
    if (nr === 8) {
      v = 0.03;
      warn.push('Das Netzteil -TB1 hängt noch zwischen L1 und N – der Messwert ist der Netzteil-Eingang, nicht die Isolation. Und 500 V können das Netzteil beschädigen!');
    } else if (nr === 1 || nr === 4) {
      v = Math.min(v, 1.8);
      warn.push('Das Netzteil -TB1 ist noch angeschlossen: Entstörkondensatoren/Varistoren verfälschen den Messwert.');
    } else if (nr === 11 || nr === 12) {
      warn.push('Das Netzteil -TB1 hängt noch an der 24-V-Ebene – vorher abklemmen.');
    }
  }
  if ((nr === 5 || nr === 6 || nr === 7) && p.motorPlugged && p.qa23 && (p.qa5 || p.qa6)) {
    v = 0;
    warn.push('Der Motor -MA10 steckt noch in -XD13 und die Schütze sind geschlossen: Du misst die Motorwicklung zwischen den Außenleitern. Motor abstecken!');
  }
  if (nr === 11 || nr === 12) {
    if (!p.pelvOpen) {
      v = nr === 12 || p.bridge24 ? 0 : 0.35;
      warn.push('Die PELV-Trennklemme ist geschlossen – L− ist mit PE verbunden. Für die Messung öffnen.');
    } else if (!p.bridge24 && nr === 11) {
      v = Math.min(v, 2.4);
      warn.push('Die 24-V-Ebene ist nicht gebrückt: Die Prüfspannung liegt über der Elektronik (SPS, Sensoren).');
    }
  }
  return { value: v, warn };
}

// =====================================================================
// Anzeige
// =====================================================================

export const de = (x: number, d = 1) => x.toFixed(d).replace('.', ',');

function rcdLimitsTa(d: Device): string {
  return d.factor >= 5 ? '>0ms <40ms' : d.factor >= 2 ? '>0ms <150ms' : '>0ms <300ms';
}

export function ikMin(d: Device): number {
  const ia = (d.fuseChar === 'B' ? 5 : 10) * d.fuseIn;
  return d.zLimit === '2/3 Z' ? ia * 1.5 : d.zLimit === '3/4 Z' ? (ia * 4) / 3 : ia;
}

/** Ruhebild je Stellung (vor dem Messen) */
export function idle(s: Session): Result {
  const d = s.dev;
  const p = s.plant;
  const leds: Leds = { mains: 'off', ulrl: false, rcd: false };
  const needsMains = d.pos === 'IΔN' || d.pos === 'IF' || d.pos === 'ZL-N' || d.pos === 'ZL-PE';
  const sock = p.plugTester && live.xd11(p);
  if (d.on && needsMains) leds.mains = sock ? 'green' : 'red';
  const uLine = sock ? UN_LINE : 'U ---V   f ---Hz';
  switch (d.pos) {
    case 'IΔN':
      return { pos: d.pos, rows: [{ label: 'UIΔN', limit: `<${d.ul}V`, value: '---', unit: 'V' }, { label: `tA ${d.form}`, limit: rcdLimitsTa(d), value: '---', unit: 'ms' }, { label: 'RE', value: '---', unit: 'Ω' }], bottom: uLine, leds };
    case 'IF':
      return { pos: d.pos, rows: [{ label: 'UIΔN', limit: `<${d.ul}V`, value: '---', unit: 'V' }, { label: `IΔ ${d.form}`, limit: ifLimit(d), value: '---', unit: 'mA' }, { label: 'RE', value: '---', unit: 'Ω' }], bottom: uLine, leds };
    case 'ZL-N':
    case 'ZL-PE':
      return {
        pos: d.pos,
        rows: [{ label: d.pos, value: '---', unit: 'Ω' }, { label: 'IK', limit: `>${de(ikMin(d))}A`, value: '---', unit: 'A' }],
        line: `${d.zConn === 'schuko' ? 'Schuko' : '2-Pol'}  ${d.pos === 'ZL-N' ? 'L1-N' : 'L1-PE'}`,
        bottom: uLine,
        leds,
      };
    case 'U':
      if (d.uMode === 'U3~') return { pos: d.pos, rows: [{ label: 'UL3-L1', value: '---', unit: 'V' }, { label: 'UL1-L2', value: '---', unit: 'V' }, { label: 'UL2-L3', value: '---', unit: 'V' }], line: '3-Pol-Adapter', bottom: 'Drehfeld: ---   f ---Hz', leds };
      if (d.uConn === 'schuko') return { pos: d.pos, rows: [{ label: 'UL-N', value: '---', unit: 'V' }, { label: 'UL-PE', value: '---', unit: 'V' }, { label: 'UN-PE', value: '---', unit: 'V' }], line: 'Schuko', bottom: 'f ---Hz', leds };
      return { pos: d.pos, rows: [{ label: 'U', value: '---', unit: 'V' }], line: tipsLine(p), bottom: 'f ---Hz', leds };
    case 'RLO':
      return { pos: d.pos, rows: [{ label: rloLabel(d), limit: `<${de(d.rloLimit, 2)}Ω`, value: '---', unit: 'Ω' }], line: tipsLine(p), bottom: d.roffOn ? `ROFFSET ${de(d.offset ?? 0, 2)}Ω` : undefined, leds };
    case 'RISO':
      return { pos: d.pos, rows: [{ label: 'RISO', limit: `>${isoLimitText(d)}`, value: '---', unit: 'MΩ' }, { label: `UISO ${d.isoRamp ? '◢' : '⌐'}`, limit: `UN ${d.isoU}V`, value: '---', unit: 'V' }], line: tipsLine(p), bottom: 'U ---V', leds };
    default:
      return { pos: d.pos, rows: [], msg: infoText(d.pos), leds };
  }
}

function infoText(pos: DialPos): string {
  switch (pos) {
    case 'AUTO':
      return 'Automatische Prüfabläufe – für diese Übung nicht nötig. Bitte eine Messfunktion wählen.';
    case 'SETUP':
      return 'Einstellungen (Sprache, Helligkeit, Datum …). Hier nichts verstellen.';
    case 'RE':
      return 'Erdungswiderstand – gehört nicht zu eurem Protokoll.';
    case 'EXTRA':
      return 'Sonderfunktionen – gehört nicht zu eurem Protokoll.';
    case 'SENSOR':
      return 'Messungen mit Stromzange/Sensor – gehört nicht zu eurem Protokoll.';
    default:
      return '';
  }
}

function tipsLine(p: Plant): string {
  if (p.tipA === 'KURZ' && p.tipB === 'KURZ') return 'Messspitzen kurzgeschlossen';
  return `${pointShort(p.tipA)}  ↔  ${pointShort(p.tipB)}`;
}

// =====================================================================
// Tasten
// =====================================================================

function record(s: Session, m: Omit<Measurement, 'n' | 'plant' | 'dev'>): Measurement {
  s.counter++;
  const full: Measurement = { ...m, n: s.counter, plant: { ...s.plant }, dev: { ...s.dev } };
  s.log.push(full);
  return full;
}

function err(s: Session, msg: string, mains: MainsLed = 'off'): Result {
  const r = idle(s);
  return { ...r, msg, level: 'err', leds: { ...r.leds, mains: mains === 'off' ? r.leds.mains : mains } };
}

const UN_LINE = 'UN 230V   fN 50,0Hz';

function rloLabel(d: Device): string {
  return d.pol === '±' ? 'RLO' : d.pol === '+' ? 'RLO+' : 'RLO−';
}

function isoLimitText(d: Device): string {
  return `${de(d.isoLimit, d.isoLimit >= 10 ? 1 : 2)}MΩ`;
}

function ifLimit(d: Device): string {
  return `>${de(d.rcdIn * 0.5)}mA <${de(d.rcdIn)}mA`;
}

/** ON/START-Taste (▼ am Prüfstecker hat dieselbe Funktion – einschalten geht aber nur am Gerät) */
export function pressStart(s: Session): Result {
  const d = s.dev;
  if (!d.on) {
    d.on = true;
    s.last = null;
    return idle(s);
  }
  if (d.offsetPrompt) {
    // Im Warnhinweis „OFFSET“ wirkt ▼ als ESC
    d.offsetPrompt = false;
    return (s.last = { ...idle(s), msg: 'Offsetmessung abgebrochen (▼ = ESC). Der bisherige ROFFSET-Wert bleibt erhalten.', level: 'warn' });
  }
  d.armed = false;
  let res: Result;
  switch (d.pos) {
    case 'U':
      res = measureU(s);
      break;
    case 'RLO':
      res = measureRlo(s);
      break;
    case 'RISO':
      res = measureIso(s);
      break;
    case 'IΔN':
    case 'IF':
      res = measureRcdU(s);
      break;
    case 'ZL-N':
    case 'ZL-PE':
      res = measureZ(s);
      break;
    default:
      res = idle(s);
  }
  s.last = res;
  return res;
}

/**
 * IΔN-Taste (am Prüfstecker „~“). Laut Bedienungsanleitung startet sie bei der RCD-Prüfung nach der
 * Berührungsspannung die Auslöseprüfung (IΔN) bzw. den ansteigenden Prüfstrom (IF) und in RLO/ZL-N
 * die Offsetmessung.
 */
export function pressIdn(s: Session): Result {
  const d = s.dev;
  const p = s.plant;
  if (!d.on) return (s.last = idle(s));
  if (d.pos === 'RLO') return (s.last = offsetKey(s));
  if (d.pos === 'ZL-N' || d.pos === 'ZL-PE') {
    return (s.last = {
      ...idle(s),
      msg: 'Die IΔN-Taste (~) startet hier die ZOFFSET-Messung – die braucht man nur mit Verlängerungsleitung. Mit dem Prüfstecker in -XD11: Messung mit START (▼).',
      level: 'warn',
    });
  }
  if (d.pos !== 'IΔN' && d.pos !== 'IF') {
    return (s.last = {
      ...idle(s),
      msg: 'Die IΔN-Taste (~) löst bei IΔN und IF den RCD aus und startet bei RLO die Offsetmessung. In dieser Stellung brauchst du sie für euer Protokoll nicht.',
      level: 'warn',
    });
  }
  if (!d.armed) {
    return (s.last = {
      ...idle(s),
      msg:
        d.pos === 'IΔN'
          ? 'Erst mit START (▼) die Berührungsspannung UIΔN messen – danach löst IΔN (~) den RCD aus.'
          : 'Erst mit START (▼) die Berührungsspannung messen – danach startet IΔN (~) den ansteigenden Prüfstrom.',
      level: 'warn',
    });
  }
  d.armed = false;
  if (!p.plugTester || !live.xd11(p)) return (s.last = err(s, 'Keine Netzspannung am Prüfstecker.', 'red'));
  return (s.last = d.pos === 'IΔN' ? tripTest(s) : rampTest(s));
}

function rcdUb(s: Session): { ub: number; re: number } {
  const d = s.dev;
  const ub = Math.round(s.truth.ub10 * (d.rcdIn / 10) * 10) / 10;
  return { ub, re: ub / (d.rcdIn / 1000) };
}

/** START in IΔN/IF: Berührungsspannung mit ⅓ IΔN messen, ohne den RCD auszulösen */
function measureRcdU(s: Session): Result {
  const d = s.dev;
  const p = s.plant;
  if (!p.plugTester) return err(s, 'Prüfstecker mit Schuko-Einsatz in die Steckdose -XD11 stecken.', 'red');
  if (!live.xd11(p)) return err(s, 'Keine Netzspannung an der Steckdose (Stecker, -QB1, -FC1, -FB1?).', 'red');
  if (d.rcdIn / 3 >= s.truth.iF) {
    // ⅓ des eingestellten Nennfehlerstroms reicht schon zum Auslösen des eingebauten 10-mA-RCD
    p.fb1 = false;
    return {
      ...idle(s),
      msg: 'Der RCD hat schon bei der Messung der Berührungsspannung ausgelöst – das Netz ist abgeschaltet. Ist am Gerät der Nennfehlerstrom des eingebauten RCD eingestellt?',
      level: 'err',
      leds: { mains: 'redblink', ulrl: false, rcd: false },
    };
  }
  const { ub, re } = rcdUb(s);
  d.armed = true;
  const isIdn = d.pos === 'IΔN';
  const m = record(s, { kind: isIdn ? 'UIDN' : 'UIF', value: ub, text: `UIΔN ${de(ub)} V`, extra: { ub, rcdIn: d.rcdIn } });
  const msg = [
    isIdn
      ? 'Berührungsspannung gemessen, der RCD hat nicht ausgelöst. Jetzt die Auslöseprüfung: IΔN-Taste (~ am Prüfstecker).'
      : 'Berührungsspannung gemessen. Jetzt den Auslösestrom: IΔN-Taste (~ am Prüfstecker) startet den ansteigenden Prüfstrom.',
  ];
  if (d.netz === 'IT') msg.push('Achtung: Netzform IT eingestellt – eure Anlage ist ein TN-System.');
  return {
    pos: d.pos,
    rows: [
      { label: 'UIΔN', limit: `<${d.ul}V`, value: de(ub), unit: 'V', bad: ub >= d.ul },
      isIdn ? { label: `tA ${d.form}`, limit: rcdLimitsTa(d), value: '---', unit: 'ms' } : { label: `IΔ ${d.form}`, limit: ifLimit(d), value: '---', unit: 'mA' },
      { label: 'RE', value: de(re, 0), unit: 'Ω' },
    ],
    bottom: UN_LINE,
    msg: msg.join(' '),
    level: d.netz === 'IT' ? 'warn' : 'ok',
    leds: { mains: 'green', ulrl: ub >= d.ul, rcd: false },
    m,
  };
}

/** IΔN-Taste in Stellung IΔN: Auslöseprüfung mit dem (x-fachen) Nennfehlerstrom */
function tripTest(s: Session): Result {
  const d = s.dev;
  const p = s.plant;
  const { ub, re } = rcdUb(s);
  const eff = d.rcdIn * d.factor;
  let ta: number | null;
  if (d.form === '=') ta = null; // der eingebaute Typ-A-RCD erkennt glatten Gleichstrom nicht
  else if (eff >= 40) ta = Math.round(8 + s.truth.ta / 10);
  else if (eff > 10) ta = Math.max(8, Math.round(s.truth.ta / 2));
  else ta = s.truth.ta;
  if (s.scenario.fault === 'rcd-slow' && ta !== null && eff <= 10) ta = 245;
  const limit = d.factor >= 5 ? 40 : d.factor >= 2 ? 150 : 300;
  const m = record(s, {
    kind: 'IDN',
    value: ta ?? Infinity,
    text: ta === null ? `UIΔN ${de(ub)} V, keine Auslösung` : `UIΔN ${de(ub)} V, tA ${ta} ms`,
    extra: { ub, ta, rcdIn: d.rcdIn, type: d.rcdType, factor: d.factor, form: d.form },
  });
  if (ta !== null) p.fb1 = false;
  return {
    pos: d.pos,
    rows: [
      { label: 'UIΔN', limit: `<${d.ul}V`, value: de(ub), unit: 'V', bad: ub >= d.ul },
      { label: `tA ${d.form}`, limit: rcdLimitsTa(d), value: ta === null ? '>' + limit : String(ta), unit: 'ms', bad: ta === null || ta >= limit },
      { label: 'RE', value: de(re, 0), unit: 'Ω' },
    ],
    bottom: ta !== null ? 'RCD hat ausgelöst – Steckdose spannungslos' : 'RCD hat NICHT ausgelöst!',
    level: ta === null ? 'err' : 'ok',
    leds: { mains: ta !== null ? 'redblink' : 'green', ulrl: ub >= d.ul, rcd: ta === null || ta >= 400 },
    m,
  };
}

/** IΔN-Taste in Stellung IF: Prüfstrom steigt ab 0,3 × IΔN, bis der RCD auslöst */
function rampTest(s: Session): Result {
  const d = s.dev;
  const p = s.plant;
  const { ub, re } = rcdUb(s);
  const noTrip = d.form === '=';
  const iF = s.truth.iF;
  const m = record(s, {
    kind: 'IF',
    value: noTrip ? Infinity : iF,
    text: noTrip ? 'keine Auslösung' : `IF ${de(iF)} mA`,
    extra: { ub, rcdIn: d.rcdIn, type: d.rcdType, form: d.form },
  });
  if (!noTrip) p.fb1 = false;
  const bad = noTrip || iF < d.rcdIn * 0.5 || iF > d.rcdIn;
  return {
    pos: d.pos,
    rows: [
      { label: 'UIΔN', limit: `<${d.ul}V`, value: de(ub), unit: 'V', bad: ub >= d.ul },
      { label: `IΔ ${d.form}`, limit: ifLimit(d), value: noTrip ? `>${de(d.rcdIn)}` : de(iF), unit: 'mA', bad },
      { label: 'RE', value: de(re, 0), unit: 'Ω' },
    ],
    bottom: noTrip ? 'RCD hat NICHT ausgelöst!' : 'RCD hat ausgelöst – Steckdose spannungslos',
    level: bad ? 'err' : 'ok',
    leds: { mains: noTrip ? 'green' : 'redblink', ulrl: ub >= d.ul, rcd: noTrip || iF > d.rcdIn },
    m,
  };
}

/** IΔN-Taste in Stellung RLO: Offsetmessung (erst Warnhinweis, beim zweiten Druck messen) */
function offsetKey(s: Session): Result {
  const d = s.dev;
  const p = s.plant;
  if (!d.roffOn) {
    return {
      ...idle(s),
      msg: 'ROFFSET steht auf OFF. Für die Verlängerungsleitung: Softkey ROFFSET auf ON, Leitungsende mit Spitze 2 kurzschließen, dann IΔN (~).',
      level: 'warn',
    };
  }
  if (!d.offsetPrompt) {
    d.offsetPrompt = true;
    return idle(s);
  }
  d.offsetPrompt = false;
  if (!p.tipA || !p.tipB) return { ...idle(s), msg: 'ROFFSET > 10 Ω – Leitung offen? Der bisherige Offset bleibt erhalten.', level: 'err' };
  const short = p.tipA === 'KURZ' && p.tipB === 'KURZ';
  if (!short && p.tipA !== 'KURZ' && p.tipB !== 'KURZ' && [p.tipA, p.tipB].some((t) => nodeOf(t) !== 'PE')) {
    const v = voltage(s, p.tipA, p.tipB);
    if (v.u > 5) return { ...err(s, `Fremdspannung ${de(v.u, 0)} V – Messung gesperrt.`, 'red'), leds: { mains: 'red', ulrl: false, rcd: false } };
  }
  const val = rloBetween(s, p.tipA, p.tipB) + s.truth.lead;
  if (!isFinite(val) || val > 10) return { ...idle(s), msg: 'ROFFSET > 10 Ω – Offset nicht übernommen, der bisherige Wert bleibt erhalten.', level: 'err' };
  d.offset = r2(val);
  d.offsetOk = short;
  s.counter++;
  s.events.push({ n: s.counter, kind: 'offset', ok: short });
  return { ...idle(s), msg: `ROFFSET = ${de(d.offset, 2)} Ω ermittelt – wird ab jetzt von jeder RLO-Messung abgezogen.`, level: 'ok' };
}

/** Softkey ROFFSET ON/OFF. Von OFF auf ON löscht den Offset (Anleitung: muss dann neu ermittelt werden). */
export function toggleRoffset(s: Session): Result {
  const d = s.dev;
  d.offsetPrompt = false;
  d.roffOn = !d.roffOn;
  if (d.roffOn) {
    d.offset = null;
    d.offsetOk = false;
    return (s.last = {
      ...idle(s),
      msg: 'ROFFSET ON – Roffset = 0,00 Ω. Jetzt ermitteln: Ende der Verlängerungsleitung mit Spitze 2 kurzschließen, IΔN (~) drücken und bestätigen.',
      level: 'ok',
    });
  }
  return (s.last = { ...idle(s), msg: 'ROFFSET OFF – es wird nichts mehr abgezogen.', level: 'warn' });
}

/** Softkey TYP: Polung (± automatische Umpolung, + gegen PE, − gegen PE) */
export function cyclePol(s: Session): Result {
  const d = s.dev;
  d.pol = d.pol === '±' ? '+' : d.pol === '+' ? '−' : '±';
  d.offsetPrompt = false;
  if (d.roffOn && d.offset !== null) {
    d.offset = null;
    d.offsetOk = false;
    return (s.last = { ...idle(s), msg: 'Polung gewechselt – der ROFFSET muss neu ermittelt werden.', level: 'warn' });
  }
  return (s.last = idle(s));
}

function measureU(s: Session): Result {
  const d = s.dev;
  const p = s.plant;
  // Die LED MAINS/NETZ hat in Stellung U keine Funktion
  const leds: Leds = { mains: 'off', ulrl: false, rcd: false };
  if (d.uMode === 'U3~') {
    if (!p.adapter) return err(s, 'Für die Drehfeldmessung den 3-Pol-Adapter (2-Pol-Adapter + Messleitung) in die CEE-Steckdose -XD13 stecken.');
    if (!live.xd13(p)) {
      const m = record(s, { kind: 'U3', value: 0, text: '0 V – kein Drehfeld', extra: { rot: null, qa5: p.qa5, qa6: p.qa6 } });
      return {
        pos: d.pos,
        rows: [
          { label: 'UL3-L1', value: '0,1', unit: 'V' },
          { label: 'UL1-L2', value: '0,0', unit: 'V' },
          { label: 'UL2-L3', value: '0,1', unit: 'V' },
        ],
        line: '3-Pol-Adapter  -XD13',
        bottom: 'f<15,0Hz',
        msg: 'Keine Spannung an -XD13. Die Steckdose hängt hinter -QA2/-QA3 und dem Wendeschütz: NOT-AUS quittieren und -QA5 von Hand am Schütz betätigen.',
        level: 'warn',
        leds,
        m,
      };
    }
    let rot: 'rechts' | 'links' = p.qa5 ? 'rechts' : 'links';
    if (s.scenario.fault === 'drehfeld') rot = rot === 'rechts' ? 'links' : 'rechts';
    const t = s.truth;
    const m = record(s, { kind: 'U3', value: 400, text: `${rot === 'rechts' ? 'Rechtsdrehfeld' : 'Linksdrehfeld'} (${p.qa5 ? '-QA5' : '-QA6'} betätigt)`, extra: { rot, qa5: p.qa5, qa6: p.qa6 } });
    return {
      pos: d.pos,
      rows: [
        { label: 'UL3-L1', value: de(t.ull[1]), unit: 'V' },
        { label: 'UL1-L2', value: de(t.ull[0]), unit: 'V' },
        { label: 'UL2-L3', value: de(t.ull[2]), unit: 'V' },
      ],
      line: '3-Pol-Adapter  -XD13',
      bottom: `Drehfeld: ${rot === 'rechts' ? 'RECHTS ↻' : 'LINKS ↺'}   f 50,0Hz`,
      level: rot === 'rechts' ? 'ok' : 'warn',
      leds,
      m,
    };
  }
  if (d.uConn === 'schuko') {
    if (!p.plugTester) return err(s, 'Am Gerät ist „Schuko“ eingestellt: Prüfstecker in die Steckdose -XD11 stecken – oder für die Messspitzen den Softkey auf 2-Pol stellen.');
    const on = live.xd11(p);
    const t = s.truth;
    const m = record(s, { kind: 'U-STECKER', value: on ? t.uln[0] : 0, text: on ? `Steckdose: ${de(t.uln[0])} V` : 'Steckdose: 0 V', extra: {} });
    return {
      pos: d.pos,
      rows: [
        { label: 'UL-N', value: on ? de(t.uln[0]) : '0,0', unit: 'V' },
        { label: 'UL-PE', value: on ? de(t.uln[0] - 0.4) : '0,0', unit: 'V' },
        { label: 'UN-PE', value: on ? de(t.unpe) : '0,0', unit: 'V' },
      ],
      line: 'Schuko  -XD11',
      bottom: on ? 'f 50,0Hz' : 'f<15,0Hz',
      leds,
      m,
    };
  }
  if (!p.tipA || !p.tipB) return err(s, p.plugTester ? 'Am Gerät ist „2-Pol“ eingestellt. Für die Steckdose den Softkey auf Schuko stellen.' : 'Beide Messspitzen setzen (Spitze 1 und Spitze 2).');
  if (p.tipA === 'KURZ' || p.tipB === 'KURZ') return { ...idle(s), rows: [{ label: 'U~', value: '0,0', unit: 'V' }], msg: 'Die Messspitzen sind kurzgeschlossen.', level: 'warn' };
  const v = voltage(s, p.tipA, p.tipB);
  const m = record(s, {
    kind: 'U',
    a: p.tipA,
    b: p.tipB,
    value: v.u,
    text: `${de(v.u)} V ${v.dc ? 'DC' : 'AC'}`,
    extra: { dc: v.dc, floating: !!v.floating, plugged: p.plugged },
  });
  const on = v.u > 1;
  return {
    pos: d.pos,
    rows: [{ label: v.dc ? 'U=' : 'U~', value: de(v.u), unit: 'V' }],
    line: tipsLine(p),
    bottom: on && !v.dc ? 'f 50,0Hz' : 'f<15,0Hz',
    msg: v.floating ? 'Der Wert schwankt – die 24-V-Ebene hat keinen Bezug zu PE (PELV-Trennklemme offen?).' : undefined,
    level: v.floating ? 'warn' : undefined,
    leds,
    m,
  };
}

function measureRlo(s: Session): Result {
  const d = s.dev;
  const p = s.plant;
  if (!p.tipA || !p.tipB) return err(s, 'Beide Messspitzen setzen: Spitze 1 (mit Verlängerungsleitung) an den PE-Kontakt des Anschlusssteckers, Spitze 2 an den Messpunkt.');
  if (p.tipA !== 'KURZ' && p.tipB !== 'KURZ' && [p.tipA, p.tipB].some((t) => nodeOf(t) !== 'PE')) {
    const v = voltage(s, p.tipA, p.tipB);
    if (v.u > 5) return { ...err(s, `Fremdspannung ${de(v.u, 0)} V – Messung gesperrt. Niederohmmessung nur spannungsfrei!`, 'red'), leds: { mains: 'red', ulrl: false, rcd: false } };
  }
  const raw = rloBetween(s, p.tipA, p.tipB);
  const off = d.roffOn ? (d.offset ?? 0) : 0;
  const val = isFinite(raw) ? r2(raw + s.truth.lead - off) : Infinity;
  const short = p.tipA === 'KURZ' && p.tipB === 'KURZ';
  const valid = d.roffOn && d.offset !== null && d.offsetOk;
  const m = record(s, {
    kind: 'RLO',
    a: p.tipA,
    b: p.tipB,
    value: val,
    text: isFinite(val) ? `${de(val, 2)} Ω` : '> 199 Ω',
    extra: { offset: valid, pol: d.pol, plugged: p.plugged, short },
  });
  const bad = !isFinite(val) || val > d.rloLimit;
  const noOffset = !d.roffOn && !short;
  return {
    pos: d.pos,
    rows: [{ label: rloLabel(d), limit: `<${de(d.rloLimit, 2)}Ω`, value: isFinite(val) ? de(val, 2) : '>199', unit: 'Ω', bad }],
    line: tipsLine(p),
    bottom: d.roffOn ? `ROFFSET ${de(d.offset ?? 0, 2)}Ω` : 'IM ≥ 200mA',
    msg: noOffset ? 'Hinweis: Ohne ROFFSET wird die Verlängerungsleitung mitgemessen.' : undefined,
    level: bad ? 'err' : noOffset ? 'warn' : 'ok',
    leds: { mains: 'off', ulrl: bad, rcd: false },
    m,
  };
}

function measureIso(s: Session): Result {
  const d = s.dev;
  const p = s.plant;
  if (!p.tipA || !p.tipB) return err(s, 'Beide Messspitzen an die Messpunkte setzen.');
  const form = `UISO ${d.isoRamp ? '◢' : '⌐'}`;
  if (p.tipA === 'KURZ' && p.tipB === 'KURZ') {
    // Prüfen der Messleitungen vor einer Messreihe (Anleitung: Anzeige < 1 kΩ)
    s.counter++;
    s.events.push({ n: s.counter, kind: 'isocheck', ok: true });
    return {
      pos: d.pos,
      rows: [
        { label: 'RISO', limit: `>${isoLimitText(d)}`, value: '0,00', unit: 'MΩ', bad: true },
        { label: form, limit: `UN ${d.isoU}V`, value: '0', unit: 'V' },
      ],
      line: tipsLine(p),
      bottom: 'U 0V',
      msg: 'Kurzschluss: Anzeige unter 1 kΩ – die Messleitungen sind in Ordnung.',
      level: 'ok',
      leds: { mains: 'off', ulrl: true, rcd: false },
    };
  }
  if (p.plugged) {
    const v = p.tipA !== 'KURZ' && p.tipB !== 'KURZ' ? voltage(s, p.tipA, p.tipB) : { u: 0 };
    return {
      ...err(s, v.u > 5 ? `Fremdspannung ${de(v.u, 0)} V vorhanden – Messung gesperrt.` : 'Die Anlage ist nicht freigeschaltet – Isolationsmessung nur spannungsfrei!', 'red'),
      leds: { mains: 'red', ulrl: false, rcd: false },
    };
  }
  const { value, warn } = isoBetween(s, p.tipA, p.tipB);
  const shown = value > 999 ? '>999' : value >= 10 ? String(Math.round(value)) : de(value, 2);
  const row = ISO_ROWS.find((r) => samePair(r, p.tipA, p.tipB));
  if (row && row.u === 250 && d.isoU > 250) warn.push('Für den PELV-Stromkreis beträgt die Prüfspannung 250 V DC.');
  if (row && row.u === 500 && d.isoU !== 500) warn.push('Für die 230/400-V-Stromkreise beträgt die Prüfspannung laut Protokoll 500 V DC.');
  const m = record(s, {
    kind: 'RISO',
    a: p.tipA,
    b: p.tipB,
    value,
    text: `${shown} MΩ bei ${d.isoU} V`,
    extra: { u: d.isoU, row: row?.nr ?? 0, ramp: d.isoRamp },
  });
  const bad = value < d.isoLimit;
  return {
    pos: d.pos,
    rows: [
      { label: 'RISO', limit: `>${isoLimitText(d)}`, value: shown, unit: 'MΩ', bad },
      { label: form, limit: `UN ${d.isoU}V`, value: String(Math.round(d.isoU * 1.03)), unit: 'V' },
    ],
    line: tipsLine(p),
    bottom: 'U 3V – entladen (< 10 V)',
    msg: warn.join(' '),
    level: warn.length ? 'warn' : bad ? 'err' : 'ok',
    leds: { mains: 'off', ulrl: bad, rcd: false },
    m,
  };
}

function measureZ(s: Session): Result {
  const d = s.dev;
  const p = s.plant;
  if (d.zConn === '2pol') return err(s, 'Am Gerät ist „2-Pol“ eingestellt. Für die Messung an der Steckdose -XD11 den Softkey auf Schuko stellen.');
  if (!p.plugTester) return err(s, 'Prüfstecker mit Schuko-Einsatz in die Steckdose -XD11 stecken.', 'red');
  if (!live.xd11(p)) return err(s, 'Keine Netzspannung an der Steckdose.', 'red');
  if (d.pos === 'ZL-PE') {
    p.fb1 = false;
    return {
      ...idle(s),
      msg: 'Der RCD -FB1 (10 mA) hat ausgelöst: Der Messstrom fließt L→PE über den RCD. Deshalb misst euer Protokoll die Netzinnenimpedanz ZL-N.',
      level: 'warn',
      leds: { mains: 'redblink', ulrl: false, rcd: false },
    };
  }
  const zi = s.truth.zi;
  const u = s.truth.uln[0];
  const ik = Math.round(u / zi);
  const min = ikMin(d);
  const m = record(s, { kind: 'ZLN', value: zi, text: `ZL-N ${de(zi, 2)} Ω, IK ${ik} A`, extra: { zi, ik, fuse: `${d.fuseChar}${d.fuseIn}`, zLimit: d.zLimit } });
  return {
    pos: d.pos,
    rows: [
      { label: 'ZL-N', value: de(zi, 2), unit: 'Ω' },
      { label: 'IK', limit: `>${de(min)}A`, value: String(ik), unit: 'A', bad: ik < min },
    ],
    line: 'Schuko  L1-N',
    bottom: UN_LINE,
    level: ik < min ? 'err' : 'ok',
    leds: { mains: 'green', ulrl: false, rcd: false },
    m,
  };
}

// =====================================================================
// Speichern ins Protokoll
// =====================================================================

export type YN = '' | 'ja' | 'nein';

export interface Protocol {
  pruefgeraet: string;
  sicht: YN[];
  rlo: Record<number, { measured: string; ok: YN }>;
  iso: Record<number, { measured: string; ok: YN }>;
  isoAll: YN;
  u: Record<number, { measured: string; ok: YN }>;
  dreh: { result: string; ok: YN };
  uAll: YN;
  rcd: { taste: YN; ub: string; ubOk: YN; ta: string; taOk: YN; iF: string; ifOk: YN; all: YN };
  oc: { ik: string; zi: string; ok: YN };
  fk: YN[];
  bemerkung: string;
  maengelfrei: YN;
}

export function emptyProtocol(): Protocol {
  const rlo: Protocol['rlo'] = {};
  for (const r of RLO_ROWS) rlo[r.nr] = { measured: '', ok: '' };
  const iso: Protocol['iso'] = {};
  for (const r of ISO_ROWS) iso[r.nr] = { measured: '', ok: '' };
  const u: Protocol['u'] = {};
  for (const r of U_ROWS) u[r.nr] = { measured: '', ok: '' };
  return {
    pruefgeraet: '',
    sicht: SICHT_ITEMS.map(() => ''),
    rlo,
    iso,
    isoAll: '',
    u,
    dreh: { result: '', ok: '' },
    uAll: '',
    rcd: { taste: '', ub: '', ubOk: '', ta: '', taOk: '', iF: '', ifOk: '', all: '' },
    oc: { ik: '', zi: '', ok: '' },
    fk: FK_ITEMS.map(() => ''),
    bemerkung: '',
    maengelfrei: '',
  };
}

/** MEM: letzte Messung in die passende Protokollzeile übernehmen */
export function storeToProtocol(m: Measurement, pr: Protocol): { ok: boolean; text: string } {
  switch (m.kind) {
    case 'RLO': {
      const other = m.a === 'AST' ? m.b : m.b === 'AST' ? m.a : null;
      const row = RLO_ROWS.find((r) => r.point === other);
      if (!row) return { ok: false, text: 'Diese Niederohmmessung gehört zu keiner Protokollzeile (Messpunkt 1 muss der Anschlussstecker sein).' };
      pr.rlo[row.nr]!.measured = isFinite(m.value ?? NaN) ? de(m.value!, 2) : '> 199';
      return { ok: true, text: `Niederohm Nr. ${row.nr} (${row.text}) eingetragen.` };
    }
    case 'RISO': {
      const row = ISO_ROWS.find((r) => samePair(r, m.a ?? null, m.b ?? null));
      if (!row) return { ok: false, text: 'Diese Isolationsmessung gehört zu keiner Protokollzeile.' };
      const v = m.value!;
      pr.iso[row.nr]!.measured = v > 999 ? '> 999' : v >= 10 ? String(Math.round(v)) : de(v, 2);
      return { ok: true, text: `Isolation Nr. ${row.nr} (${row.text}) eingetragen.` };
    }
    case 'U': {
      const row = U_ROWS.find((r) => samePair(r, m.a ?? null, m.b ?? null));
      if (!row) return { ok: false, text: 'Diese Spannungsmessung gehört zu keiner Protokollzeile.' };
      pr.u[row.nr]!.measured = de(m.value!);
      return { ok: true, text: `Betriebsspannung Nr. ${row.nr} (${row.text}) eingetragen.` };
    }
    case 'U3':
      if (!m.extra.rot) return { ok: false, text: 'Ohne Spannung gibt es kein Drehfeld zum Eintragen.' };
      pr.dreh.result = m.extra.rot === 'rechts' ? 'Rechtsdrehfeld' : 'Linksdrehfeld';
      return { ok: true, text: 'Drehfeld eingetragen.' };
    case 'UIDN':
    case 'UIF':
      pr.rcd.ub = de(Number(m.extra.ub));
      return { ok: true, text: 'Berührungsspannung eingetragen.' };
    case 'IDN':
      pr.rcd.ub = de(Number(m.extra.ub));
      pr.rcd.ta = m.extra.ta === null ? 'keine Auslösung' : String(m.extra.ta);
      return { ok: true, text: 'Berührungsspannung und Auslösezeit eingetragen.' };
    case 'IF':
      pr.rcd.iF = isFinite(m.value ?? NaN) ? de(m.value!) : 'keine Auslösung';
      return { ok: true, text: 'Auslösestrom eingetragen.' };
    case 'ZLN':
      pr.oc.ik = String(m.extra.ik);
      pr.oc.zi = de(Number(m.extra.zi), 2);
      return { ok: true, text: 'Kurzschlussstrom und Impedanz eingetragen.' };
    default:
      return { ok: false, text: 'Diese Messung gehört nicht ins Protokoll.' };
  }
}

// =====================================================================
// Ereignisse (Erprobung)
// =====================================================================

export function rcdTestButton(s: Session): string {
  const p = s.plant;
  if (!live.xd2(p) || !p.fc1) return 'Die Prüftaste funktioniert nur, wenn der RCD unter Spannung steht (Stecker, -QB1, -FC1 ein).';
  if (!p.fb1) return 'Der RCD ist aus – erst wieder einschalten.';
  p.fb1 = false;
  s.counter++;
  s.events.push({ n: s.counter, kind: 'taste' });
  return 'Prüftaste gedrückt: Der RCD hat ausgelöst. Danach wieder einschalten.';
}

export function operatingState(p: Plant): string[] {
  const missing: string[] = [];
  if (!p.plugged) missing.push('Anschlussstecker einstecken');
  if (!p.qb1) missing.push('-QB1 einschalten');
  if (!p.fc1 || !p.fb1 || !p.fc3 || !p.fc4) missing.push('alle LS-Schalter und den RCD einschalten');
  if (!p.psuConnected) missing.push('Netzteil -TB1 wieder anschließen');
  if (p.pelvOpen) missing.push('PELV-Trennklemme schließen');
  if (p.bridge24) missing.push('Brücke auf der 24-V-Ebene entfernen');
  if (!p.motorPlugged) missing.push('Motorstecker wieder in -XD13 stecken');
  return missing;
}

export function functionCheck(s: Session): string {
  const missing = operatingState(s.plant);
  if (missing.length) return 'Die Anlage ist noch nicht betriebsbereit: ' + missing.join(', ') + '.';
  if (!s.plant.qa23) return 'NOT-AUS quittieren (Reset), damit -QA2/-QA3 anziehen.';
  s.counter++;
  s.events.push({ n: s.counter, kind: 'funktion' });
  return 'Funktionskontrolle durchgeführt: NOT-AUS, Tippbetrieb, Automatik und Leuchtmelder funktionieren.';
}

// =====================================================================
// Bewertung
// =====================================================================

export interface CheckItem {
  id: string;
  group: string;
  text: string;
  ok: boolean;
  hint?: string;
}

const filled = (x: string) => x.trim().length > 0;

export function remainingFault(s: Session): boolean {
  const f = s.scenario.fault;
  if (f === 'none') return false;
  if (f === 'fc7') return Math.abs(s.plant.fc7 - 0.16) > 0.001;
  return true;
}

export function evaluate(s: Session, pr: Protocol): CheckItem[] {
  const L = s.log;
  const f = s.scenario.fault;
  const out: CheckItem[] = [];
  const add = (group: string, id: string, ok: boolean, text: string, hint?: string) => out.push({ group, id, ok, text, hint });

  // Besichtigung
  const fc7ok = Math.abs(s.plant.fc7 - 0.16) < 0.001;
  add('Besichtigung', 'sicht', pr.sicht.every((x) => x !== ''), 'Besichtigung der Elektrik vollständig ausgefüllt');
  add('Besichtigung', 'sicht-ok', pr.sicht.slice(0, 15).every((x) => x === 'ja'), 'Besichtigungspunkte 1–15 richtig bewertet', 'An der Verdrahtung ist in dieser Übung alles in Ordnung.');
  add('Besichtigung', 'fc7', pr.sicht[15] === (fc7ok ? 'ja' : 'nein'), 'Motorschutzschalter -FC7 geprüft und richtig bewertet', 'Schau dir die Einstellung von -FC7 im Schaltschrank an: 0,16 A laut Motortypenschild.');

  // Sicherheit
  const firstDead = L.find((m) => m.kind === 'RLO' || m.kind === 'RISO');
  const vf = L.find((m) => m.kind === 'U' && !m.plant.plugged && [m.a, m.b].some((x) => x?.startsWith('XD2')));
  add('Sicherheit', 'spannungsfrei', !!vf && (!firstDead || vf.n < firstDead.n), 'Vor Niederohm- und Isolationsmessung: freigeschaltet und Spannungsfreiheit an -XD2 festgestellt (Stellung U)', 'Anschlussstecker ziehen, dann mit dem Prüfgerät in Stellung U z. B. -XD2:1 gegen -XD2:7 messen – erst dann RLO und RISO.');
  add('Sicherheit', 'gesichert', L.some((m) => (m.kind === 'RLO' || m.kind === 'RISO') && m.plant.secured), 'Gegen Wiedereinschalten gesichert', 'Den gezogenen Stecker unter Kontrolle halten (Sicherheitsregel 2).');

  // Niederohm
  const offsetBefore = s.events.find((e) => e.kind === 'offset' && e.ok);
  const firstRlo = L.find((m) => m.kind === 'RLO' && !m.extra.short);
  add('Niederohm', 'offset', !!offsetBefore && (!firstRlo || offsetBefore.n < firstRlo.n), 'ROFFSET (Verlängerungsleitung) vor der ersten Messung ermittelt', 'Stellung RLO: Softkey ROFFSET auf ON, Ende der Verlängerungsleitung mit Spitze 2 kurzschließen, IΔN (~) drücken und mit IΔN (~) bestätigen.');
  for (const row of RLO_ROWS) {
    const m = L.find((x) => x.kind === 'RLO' && !x.plant.plugged && x.extra.offset && ((x.a === 'AST' && x.b === row.point) || (x.b === 'AST' && x.a === row.point)));
    const any = L.some((x) => x.kind === 'RLO' && ((x.a === 'AST' && x.b === row.point) || (x.b === 'AST' && x.a === row.point)));
    const hint = any && !m ? 'Gemessen, aber ohne gültigen ROFFSET (ON und mit kurzgeschlossener Leitung ermittelt). Offset ermitteln und neu messen.' : 'Spitze 1 an AST, Spitze 2 an den Messpunkt, START (▼), MEM.';
    add('Niederohm', 'rlo-' + row.nr, !!m && filled(pr.rlo[row.nr]!.measured), `Nr. ${row.nr} (${row.text}) gemessen und eingetragen`, hint);
    const truthV = s.truth.pe[row.point] ?? Infinity;
    const exp: YN = isFinite(truthV) && truthV <= row.limit ? 'ja' : 'nein';
    add('Niederohm', 'rlo-v-' + row.nr, pr.rlo[row.nr]!.ok === exp, `Nr. ${row.nr} (${row.text}) richtig bewertet`, 'Messwert mit dem Grenzwert der Zeile vergleichen.');
  }

  // Isolation
  for (const row of ISO_ROWS) {
    const ms = L.filter((x) => x.kind === 'RISO' && x.extra.row === row.nr);
    const valid = ms.find((x) => {
      const p = x.plant;
      if (x.extra.u !== row.u) return false;
      if (row.u === 250) return p.pelvOpen && p.bridge24 && !p.psuConnected;
      const switches = p.qb1 && p.fc1 && p.fb1 && p.fc3 && p.fc4 && p.qa23 && (p.qa5 || p.qa6);
      return switches && !p.psuConnected && !(row.nr >= 5 && row.nr <= 7 && p.motorPlugged);
    });
    let hint = 'Stellung RISO, Prüfspannung wählen, Messspitzen an die beiden Klemmen, START, MEM.';
    if (ms.length) {
      const last = ms[ms.length - 1]!;
      const p = last.plant;
      if (last.extra.u !== row.u) hint = `Prüfspannung für diese Zeile: ${row.u} V DC.`;
      else if (row.u === 500 && p.psuConnected) hint = 'Vorher das Netzteil -TB1 abklemmen (Verbraucher abklemmen).';
      else if (row.u === 500 && !(p.qb1 && p.fc1 && p.fb1 && p.fc3 && p.fc4)) hint = 'Hauptschalter und alle LS-Schalter/RCD schließen – sonst misst du nicht die ganze Anlage.';
      else if (row.u === 500 && !(p.qa23 && (p.qa5 || p.qa6))) hint = 'Schütze -QA2/-QA3 und -QA5 von Hand schließen, damit der Motorabgang mitgemessen wird.';
      else if (row.u === 500 && p.motorPlugged) hint = 'Zwischen den Außenleitern misst du sonst die Motorwicklung: Motor aus -XD13 abstecken.';
      else if (row.u === 250) hint = 'Für PELV: Netzteil abklemmen, PELV-Trennklemme öffnen, 24-V-Ebene brücken.';
    }
    add('Isolation', 'iso-' + row.nr, !!valid && filled(pr.iso[row.nr]!.measured), `Nr. ${row.nr} (${row.text}) richtig gemessen und eingetragen`, hint);
    const exp: YN = s.truth.iso[row.nr]! >= row.limit ? 'ja' : 'nein';
    add('Isolation', 'iso-v-' + row.nr, pr.iso[row.nr]!.ok === exp, `Nr. ${row.nr} (${row.text}) richtig bewertet`, `Vorgabewert ≥ ${de(row.limit)} MΩ.`);
  }
  add('Isolation', 'iso-all', pr.isoAll === (f === 'iso-l2' ? 'nein' : 'ja'), '„Alle Messwerte entsprechen den DIN/VDE-Vorschriften“ (Isolation) richtig angekreuzt');

  // Betriebsspannung
  for (const row of U_ROWS) {
    const m = L.find((x) => x.kind === 'U' && samePair(row, x.a ?? null, x.b ?? null) && x.plant.plugged && Math.abs((x.value ?? 0) - row.nominal) <= Math.max(3, row.nominal * 0.1) && !x.extra.floating);
    let hint = 'Stellung U, Softkey 2-Pol, Messspitzen an die beiden Klemmen, START (▼), MEM.';
    if (row.dc) hint = 'Für 24 V: -FC3 und -FC4 ein, Netzteil angeschlossen, Brücke entfernt, PELV-Trennklemme geschlossen.';
    add('Betriebsspannung', 'u-' + row.nr, !!m && filled(pr.u[row.nr]!.measured), `Nr. ${row.nr} (${row.text}) gemessen und eingetragen`, hint);
    add('Betriebsspannung', 'u-v-' + row.nr, pr.u[row.nr]!.ok === 'ja', `Nr. ${row.nr} (${row.text}) richtig bewertet`);
  }

  // Drehfeld
  const df = L.find((x) => x.kind === 'U3' && x.extra.rot && x.extra.qa5);
  add('Drehfeld', 'dreh', !!df && filled(pr.dreh.result), 'Drehfeld an -XD13 mit betätigtem -QA5 gemessen und eingetragen', 'Motor abstecken, 3-Pol-Adapter in -XD13, NOT-AUS quittieren, -QA5 von Hand am Schütz betätigen, Stellung U → U3~, START (▼).');
  add('Drehfeld', 'dreh-v', pr.dreh.ok === (f === 'drehfeld' ? 'nein' : 'ja'), 'Drehfeld richtig bewertet (Vorgabe: Rechtsdrehfeld bei -QA5)');
  add('Drehfeld', 'u-all', pr.uAll === (f === 'drehfeld' ? 'nein' : 'ja'), '„Alle Messwerte entsprechen …“ (Spannung/Drehfeld) richtig angekreuzt');

  // RCD
  add('RCD', 'taste', s.events.some((e) => e.kind === 'taste') && pr.rcd.taste === 'ja', 'Prüftaste des RCD betätigt und eingetragen');
  const idn = L.find((x) => x.kind === 'IDN' && x.extra.rcdIn === 10 && x.extra.type === 'A' && x.extra.factor === 1 && x.extra.form === '~');
  add('RCD', 'idn', !!idn && filled(pr.rcd.ub) && filled(pr.rcd.ta), 'IΔN-Prüfung mit 10 mA, Typ A, 1×IΔN, Sinus durchgeführt und eingetragen', 'Stellung IΔN: 10 mA, Typ A, 1×IΔN, Sinus (~) einstellen. START (▼) misst UIΔN, danach IΔN (~ am Prüfstecker) für die Auslösezeit, MEM.');
  add('RCD', 'ub-v', pr.rcd.ubOk === 'ja', 'Berührungsspannung richtig bewertet (< 50 V)');
  add('RCD', 'ta-v', pr.rcd.taOk === (f === 'rcd-slow' ? 'nein' : 'ja'), 'Auslösezeit richtig bewertet (Vorgabe ≤ 200 ms)', 'Vergleiche mit dem Vorgabewert im Protokoll – nicht nur mit der Grenze am Gerät.');
  const ifm = L.find((x) => x.kind === 'IF' && x.extra.rcdIn === 10 && x.extra.type === 'A' && x.extra.form === '~');
  add('RCD', 'if', !!ifm && filled(pr.rcd.iF), 'Auslösestrom mit 10 mA, Typ A, Sinus gemessen und eingetragen', 'Stellung IF, gleiche RCD-Einstellungen. START (▼), danach IΔN (~) für den ansteigenden Prüfstrom, MEM.');
  add('RCD', 'if-v', pr.rcd.ifOk === 'ja', 'Auslösestrom richtig bewertet (5–10 mA)');
  add('RCD', 'rcd-all', pr.rcd.all === (f === 'rcd-slow' ? 'nein' : 'ja'), '„Alle Messwerte entsprechen …“ (RCD) richtig angekreuzt');

  // Überstromschutz
  const z = L.find((x) => x.kind === 'ZLN' && x.extra.fuse === 'B10');
  add('Überstromschutz', 'zln', !!z && filled(pr.oc.ik) && filled(pr.oc.zi), 'ZL-N an der Steckdose mit Einstellung B10 gemessen, IK und ZI eingetragen', 'Stellung ZL-N, Softkey Anschluss Schuko, Sicherung -FC1 = B 10 A einstellen, Prüfstecker in -XD11, START (▼), MEM.');
  add('Überstromschutz', 'zln-v', pr.oc.ok === 'ja', 'Abschaltbedingung richtig bewertet (IK ≥ 130 % · 5 · 10 A = 65 A)');

  // Funktion und Abschluss
  add('Funktionskontrolle', 'fk', s.events.some((e) => e.kind === 'funktion') && pr.fk.every((x) => x === 'ja'), 'Funktionskontrolle nach dem Rückbau durchgeführt und eingetragen', 'Alles zurückbauen (Netzteil, Trennklemme, Brücke, Motorstecker), einschalten, NOT-AUS quittieren, Funktionskontrolle.');
  const back = operatingState(s.plant).length === 0 && !s.plant.adapter;
  add('Abschluss', 'rueckbau', back, 'Anlage zurückgebaut und betriebsbereit (Netzteil, Trennklemme, Brücke, Motor, LS-Schalter)', operatingState(s.plant).join(', ') || '3-Pol-Adapter aus -XD13 entfernen.');
  add('Abschluss', 'geraet', filled(pr.pruefgeraet), 'Prüfgerät im Protokoll eingetragen');
  add('Abschluss', 'ergebnis', pr.maengelfrei === (remainingFault(s) ? 'nein' : 'ja'), '„Anlage entspricht den Regeln und ist mängelfrei“ richtig angekreuzt');
  return out;
}

export function score(items: CheckItem[]) {
  const ok = items.filter((i) => i.ok).length;
  return { ok, total: items.length, passed: ok === items.length };
}

// =====================================================================
// Geführter Ablauf
// =====================================================================

export const GUIDE: { title: string; text: string; ids: (string | RegExp)[]; any?: boolean }[] = [
  { title: 'Besichtigen', text: 'Protokoll → Besichtigung der Elektrik ausfüllen. Schau dir im Schaltschrank auch die Einstellung des Motorschutzschalters -FC7 an.', ids: ['sicht', 'sicht-ok', 'fc7'] },
  { title: 'Freischalten und sichern', text: 'Schaltschrank: Anschlussstecker ziehen und gegen Wiedereinstecken sichern.', ids: ['gesichert'] },
  { title: 'Spannungsfreiheit feststellen', text: 'Prüfgerät mit ON/START einschalten, Drehschalter auf U, Softkey 2-Pol. Messspitzen an -XD2:1 und -XD2:7, START (▼): 0 V?', ids: ['spannungsfrei'] },
  { title: 'ROFFSET für die Verlängerungsleitung', text: 'Drehschalter auf RLO, Softkey ROFFSET auf ON. Ende der Verlängerungsleitung mit Spitze 2 kurzschließen (Messzubehör: „Spitzen kurzschließen“). IΔN (~) drücken, Warnhinweis mit IΔN (~) bestätigen.', ids: ['offset'] },
  { title: 'Niederohmmessung', text: 'Spitze 1 (Verlängerungsleitung) an AST, Spitze 2 nacheinander an die 14 Messpunkte. Jeweils START (▼) und MEM (ins Protokoll), dann mit dem Grenzwert vergleichen.', ids: [/^rlo-/] },
  { title: 'Isolationsmessung vorbereiten', text: 'Netzteil -TB1 abklemmen, PELV-Trennklemme öffnen, 24-V-Ebene brücken, Motor aus -XD13 abstecken. -QB1, LS-Schalter und RCD ein, -QA2/-QA3 und -QA5 von Hand schließen.', ids: [/^iso-([1-9]|10)$/], any: true },
  { title: 'Isolation 500 V', text: 'Drehschalter auf RISO, Prüfspannung 500 V. Erst die Spitzen kurzschließen und START: < 1 kΩ? Dann die Zeilen 1–10 messen (L1/L2/L3/N gegen PE und untereinander), MEM, bewerten.', ids: [/^iso-(v-)?([1-9]|10)$/] },
  { title: 'Isolation PELV 250 V', text: 'UN = 250 V. -X1:1 und -X1:6 jeweils gegen -XPE:1 messen. Danach „Alle Messwerte entsprechen …“ ankreuzen.', ids: [/^iso-(v-)?1[12]$/, 'iso-all'] },
  { title: 'Zurückbauen und einschalten', text: 'Brücke entfernen, Trennklemme schließen, Netzteil anschließen. Schütze loslassen. Anschlussstecker einstecken (Motor bleibt für die Drehfeldmessung noch abgesteckt).', ids: [/^u-\d$/], any: true },
  { title: 'Betriebsspannung', text: 'Drehschalter auf U, Softkey 2-Pol. Die 9 Spannungen an -XD2 und -X1 messen, MEM, bewerten.', ids: [/^u-(v-)?\d$/] },
  { title: 'Drehfeld', text: '3-Pol-Adapter (2-Pol-Adapter + Messleitung) in -XD13. NOT-AUS quittieren (-QA2/-QA3), -QA5 von Hand am Schütz betätigen. U → U3~, START (▼), MEM, bewerten.', ids: ['dreh', 'dreh-v', 'u-all'] },
  { title: 'RCD', text: 'Prüftaste drücken (RCD wieder ein). Schuko-Einsatz in -XD11. Stellung IΔN: 10 mA, Typ A, 1×IΔN, Sinus. START (▼) = Berührungsspannung, dann IΔN (~) = Auslösezeit, MEM. RCD wieder ein. Stellung IF: START (▼), dann IΔN (~) = Auslösestrom, MEM. Bewerten.', ids: ['taste', 'idn', 'ub-v', 'ta-v', 'if', 'if-v', 'rcd-all'] },
  { title: 'Überstromschutz', text: 'Drehschalter auf ZL-N, Softkey Schuko, Sicherung B 10 A einstellen, START (▼), MEM. IK ≥ 65 A?', ids: ['zln', 'zln-v'] },
  { title: 'Funktion und Abschluss', text: '3-Pol-Adapter aus -XD13, Motor einstecken, Funktionskontrolle. Prüfgerät eintragen, Ergebnis ankreuzen, „Prüfung abschließen“.', ids: ['fk', 'rueckbau', 'geraet', 'ergebnis'] },
];

export function guideDone(step: (typeof GUIDE)[number], items: CheckItem[]): boolean {
  const rel = items.filter((i) => step.ids.some((k) => (typeof k === 'string' ? i.id === k : k.test(i.id))));
  if (rel.length === 0) return false;
  return step.any ? rel.some((i) => i.ok) : rel.every((i) => i.ok);
}
