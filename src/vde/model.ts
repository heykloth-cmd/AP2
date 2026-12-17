/**
 * Simulation einer Erstprüfung nach DIN VDE 0100-600 am Schaltschrank des Achsenmodells.
 * Aufbau nach den Bereitstellungsunterlagen AP2 Winter 2026/27 (Schaltplan Blatt 1):
 * Einspeisung 3/N/PE 400 V über CEE-Stecker -XD0, Hauptschalter -QB1,
 * Steckdose -XD11 über -FC1 (B10) und -FB1 (RCD 10 mA Typ A), Netzteil -TB1 über -FC3 (B6),
 * 24-V-PELV mit Trennklemme -X_PELV, CEE-Steckdose -XD13 für den Motor.
 * Messwerte sind Beispielwerte – keine Werte eurer echten Anlage.
 */

export type Mode = 'AUS' | 'U' | 'IΔN' | 'IF' | 'ZL-PE' | 'ZL-N' | 'RE' | 'RLO' | 'RISO';

export const MODES: { id: Mode; title: string; short: string }[] = [
  { id: 'AUS', title: 'Aus', short: 'Gerät aus' },
  { id: 'U', title: 'Spannung / Drehfeld', short: 'Spannungen, Frequenz, Drehrichtung' },
  { id: 'IΔN', title: 'RCD-Prüfung mit IΔN', short: 'Berührungsspannung UIΔN und Auslösezeit tA' },
  { id: 'IF', title: 'RCD-Auslösestrom', short: 'ansteigender Prüfstrom bis zur Auslösung (IF)' },
  { id: 'ZL-PE', title: 'Schleifenimpedanz L–PE', short: 'Abschaltbedingung über Überstromschutz' },
  { id: 'ZL-N', title: 'Netzinnenimpedanz L–N', short: 'Impedanz zwischen Außen- und Neutralleiter' },
  { id: 'RE', title: 'Erdungswiderstand', short: 'Erder (Hausanschluss, TT-System)' },
  { id: 'RLO', title: 'Niederohm (Schutzleiter)', short: 'Durchgängigkeit des Schutzleiters, ≥ 200 mA' },
  { id: 'RISO', title: 'Isolationswiderstand', short: 'Gleichspannung 50…1000 V, Ergebnis in MΩ' },
];

/** Leiterwiderstandsbeläge R' bei 30 °C in mΩ/m (Tabelle aus den Unterlagen, VDE 0100-600 NA.4) */
export const R_PER_M: Record<string, number> = { '1,5': 12.5755, '2,5': 7.5661, '4': 4.7392, '6': 3.1491, '10': 1.8811 };
export const R_CLAMP = 15; // mΩ je Klemmstelle (Vorgabe in den Unterlagen)

export interface PePoint {
  id: string;
  label: string;
  length: number; // m
  section: keyof typeof R_PER_M;
  clamps: number;
  clampText: string;
}

/** Strecken vom PE-Kontakt des CEE-Steckers – Längen/Klemmstellen sind Übungswerte */
export const PE_POINTS: PePoint[] = [
  { id: 'schrank', label: 'Schaltschrank (Gehäuse)', length: 0.9, section: '1,5', clamps: 4, clampText: 'CEE-Stecker, 2× -XD2:7, PE-Bolzen Gehäuse' },
  { id: 'platte', label: 'Montageplatte Schaltschrank', length: 1.0, section: '1,5', clamps: 4, clampText: 'CEE-Stecker, 2× -XD2:7, -XDPE:1' },
  { id: 'tuer', label: 'Schaltschranktür', length: 1.4, section: '1,5', clamps: 6, clampText: 'CEE-Stecker, 2× -XD2:7, 2× -XDPE:3, Türbolzen' },
  { id: 'xd13', label: 'Stecker -XD13', length: 1.1, section: '1,5', clamps: 6, clampText: 'CEE-Stecker, 2× -XD2:7, 2× -XD3:9, -XD13:PE' },
  { id: 'netzteil', label: 'Netzteil -TB1', length: 1.3, section: '1,5', clamps: 6, clampText: 'CEE-Stecker, 2× -XD2:8, 2× PE_2, -TB1:PE' },
  { id: 'pelv', label: '-XD1.7 PELV', length: 1.6, section: '1,5', clamps: 8, clampText: 'CEE-Stecker, 2× -XD2:7, 2× -XDPE:2, 2× -X_PELV, -XD1:7' },
  { id: 'tableau', label: 'Bedientableau (wenn SK I)', length: 2.6, section: '1,5', clamps: 8, clampText: 'CEE-Stecker, 2× -XD2:7, 2× -XDPE, 2× -XD12, Tableau' },
  { id: 'mech', label: 'Mechanische Baugruppe', length: 2.8, section: '1,5', clamps: 8, clampText: 'CEE-Stecker, 2× -XD2:7, 2× -XDPE:3, 2× -XD10, Gestell' },
];

export function calcPe(p: PePoint): number {
  return p.length * R_PER_M[p.section]! + p.clamps * R_CLAMP;
}

export type IsoTarget = 'L1' | 'L2' | 'L3' | 'N' | 'PELV';
export const ISO_TARGETS: { id: IsoTarget; label: string }[] = [
  { id: 'L1', label: 'L1 – PE' },
  { id: 'L2', label: 'L2 – PE' },
  { id: 'L3', label: 'L3 – PE' },
  { id: 'N', label: 'N – PE' },
  { id: 'PELV', label: '24 V PELV (L+ und M gebrückt) – PE' },
];

export type Socket = 'XD2' | 'XD11' | 'XD13';
export const SOCKETS: { id: Socket; label: string; hint: string }[] = [
  { id: 'XD2', label: 'Einspeiseklemmen -XD2', hint: 'direkt hinter dem CEE-Stecker – hier Spannungsfreiheit feststellen' },
  { id: 'XD11', label: 'Steckdose -XD11 (Schuko)', hint: 'Prüfstecker mit Schuko-Einsatz, hinter -FC1 B10 und -FB1 RCD 10 mA' },
  { id: 'XD13', label: 'CEE-Steckdose -XD13 (Motor)', hint: 'mit Drehstrom-/CEE-Adapter' },
];

export type Fault =
  | { kind: 'none' }
  | { kind: 'pe-open'; point: string }
  | { kind: 'pe-high'; point: string; extra: number }
  | { kind: 'iso'; target: IsoTarget; mohm: number }
  | { kind: 'drehfeld' }
  | { kind: 'rcd-dead' };

export interface Scenario {
  id: string;
  title: string;
  short: string;
  guided: boolean;
  fault: Fault;
  /** Text für die Auflösung */
  solution: string;
  xp: number;
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'vde-gefuehrt',
    title: 'Geführte Erstprüfung',
    short: 'Schritt für Schritt mit Anleitung – Anlage ist in Ordnung',
    guided: true,
    fault: { kind: 'none' },
    solution: 'Die Anlage war mängelfrei.',
    xp: 60,
  },
  {
    id: 'vde-tuer',
    title: 'Fehlersuche 1',
    short: 'Selbstständig prüfen – irgendwo steckt ein Fehler',
    guided: false,
    fault: { kind: 'pe-open', point: 'tuer' },
    solution: 'Der Schutzleiter der Schaltschranktür war nicht angeschlossen (Unterbrechung). Gefährlich: Bei einem Fehler an einem Bauteil in der Tür läge die Tür unter Spannung.',
    xp: 80,
  },
  {
    id: 'vde-iso',
    title: 'Fehlersuche 2',
    short: 'Selbstständig prüfen – irgendwo steckt ein Fehler',
    guided: false,
    fault: { kind: 'iso', target: 'N', mohm: 0.38 },
    solution: 'Isolationsfehler zwischen N und PE (0,38 MΩ < 1 MΩ), z. B. eine gequetschte Ader oder Feuchtigkeit. Die Anlage darf so nicht in Betrieb gehen.',
    xp: 80,
  },
  {
    id: 'vde-drehfeld',
    title: 'Fehlersuche 3',
    short: 'Selbstständig prüfen – irgendwo steckt ein Fehler',
    guided: false,
    fault: { kind: 'drehfeld' },
    solution: 'An der CEE-Steckdose -XD13 lag ein Linksdrehfeld an (zwei Außenleiter vertauscht). Der Motor würde falsch herum laufen: Links- und Rechtsfahrt wären vertauscht, die Endlagen würden in der falschen Richtung überwacht.',
    xp: 80,
  },
  {
    id: 'vde-rcd',
    title: 'Fehlersuche 4',
    short: 'Selbstständig prüfen – irgendwo steckt ein Fehler',
    guided: false,
    fault: { kind: 'rcd-dead' },
    solution: 'Der RCD -FB1 hat beim Prüfen mit IΔN nicht ausgelöst – er ist defekt (oder falsch angeschlossen) und muss getauscht werden.',
    xp: 80,
  },
  {
    id: 'vde-klemme',
    title: 'Fehlersuche 5',
    short: 'Selbstständig prüfen – irgendwo steckt ein Fehler',
    guided: false,
    fault: { kind: 'pe-high', point: 'mech', extra: 1.85 },
    solution: 'Der Schutzleiter zur mechanischen Baugruppe hatte einen viel zu hohen Widerstand (lose/oxidierte Klemmstelle an -XD10). Gemessen deutlich über dem berechneten Wert → nicht in Ordnung.',
    xp: 80,
  },
];

// ---------------- Zustände ----------------

export interface PlantState {
  /** CEE-Stecker -XD0 steckt in der Versorgung */
  plugged: boolean;
  /** Stecker gegen Wiedereinstecken gesichert (in Sichtweite / Abdeckung) */
  secured: boolean;
  qb1: boolean;
  /** RCD -FB1 eingeschaltet */
  rcd: boolean;
  /** Netzteil -TB1 / SPS für die Isolationsmessung abgeklemmt (FC3 aus und Netzteil-Eingang getrennt) */
  psuDisconnected: boolean;
  /** Trennklemme -X_PELV geöffnet */
  pelvOpen: boolean;
}

export interface TesterState {
  mode: Mode;
  /** Nullabgleich der Messleitungen für RLO durchgeführt */
  offset: boolean;
  isoVoltage: 50 | 100 | 250 | 500 | 1000;
  rcdIn: 10 | 30 | 100 | 300 | 500;
  rcdType: 'AC' | 'A' | 'B';
  ul: 25 | 50;
  pePoint: string;
  isoTarget: IsoTarget;
  socket: Socket;
}

export interface Display {
  main: string;
  unit?: string;
  lines: string[];
  level?: 'ok' | 'warn' | 'err';
}

export interface Measurement {
  n: number;
  mode: Mode;
  /** z. B. 'pe:tuer', 'iso:L1', 'rcd:XD11', 'u:XD13' */
  target: string;
  label: string;
  value?: number;
  text: string;
  extra?: Record<string, number | string | boolean>;
  plant: PlantState;
  tester: TesterState;
}

export interface Session {
  scenario: Scenario;
  plant: PlantState;
  tester: TesterState;
  log: Measurement[];
  /** Ereignisse wie Prüftaste, Funktionsprüfung */
  events: { n: number; kind: string }[];
  counter: number;
  /** wahre Werte dieser Durchführung */
  truth: Truth;
}

export interface Truth {
  pe: Record<string, number>; // mΩ, Infinity = unterbrochen
  iso: Record<IsoTarget, number>; // MΩ
  lead: number; // mΩ Messleitungen
  rcdTa: number;
  rcdIf: number; // Anteil von IΔN
  rcdUb: number; // V bei IΔN 10 mA
  zs: number;
  zi: number;
  ulpe: number;
}

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

export function newSession(scenario: Scenario, seed = Date.now()): Session {
  const r = rng(seed);
  const pe: Record<string, number> = {};
  for (const p of PE_POINTS) pe[p.id] = Math.round(calcPe(p) * (0.74 + r() * 0.2) * 10) / 10;
  const iso = { L1: 0, L2: 0, L3: 0, N: 0, PELV: 0 } as Record<IsoTarget, number>;
  for (const t of ISO_TARGETS) iso[t.id] = Math.round(150 + r() * 400);
  const f = scenario.fault;
  if (f.kind === 'pe-open') pe[f.point] = Infinity;
  if (f.kind === 'pe-high') pe[f.point] = Math.round((pe[f.point]! + f.extra * 1000) * 10) / 10;
  if (f.kind === 'iso') iso[f.target] = f.mohm;
  return {
    scenario,
    plant: { plugged: true, secured: false, qb1: true, rcd: true, psuDisconnected: false, pelvOpen: false },
    tester: { mode: 'AUS', offset: false, isoVoltage: 500, rcdIn: 30, rcdType: 'AC', ul: 50, pePoint: 'schrank', isoTarget: 'L1', socket: 'XD2' },
    log: [],
    events: [],
    counter: 0,
    truth: {
      pe,
      iso,
      lead: Math.round(70 + r() * 30),
      rcdTa: Math.round(14 + r() * 14),
      rcdIf: 0.62 + r() * 0.25,
      rcdUb: Math.round((0.1 + r() * 0.3) * 10) / 10,
      zs: Math.round((0.48 + r() * 0.3) * 100) / 100,
      zi: Math.round((0.42 + r() * 0.25) * 100) / 100,
      ulpe: Math.round(228 + r() * 6),
    },
  };
}

const fmt = (x: number, d = 2) => x.toFixed(d).replace('.', ',');

/** Liegt an der Messstelle Netzspannung an? */
export function live(p: PlantState, where: 'XD2' | 'XD11' | 'XD13' | 'intern'): boolean {
  if (!p.plugged) return false;
  if (where === 'XD2') return true;
  if (!p.qb1) return false;
  if (where === 'XD11') return p.rcd;
  return true;
}

export interface MeasureResult {
  display: Display;
  measurement?: Omit<Measurement, 'n' | 'plant' | 'tester'>;
  /** Änderungen an der Anlage (z. B. RCD hat ausgelöst) */
  plantChange?: Partial<PlantState>;
  warning?: string;
}

export function measure(s: Session): MeasureResult {
  const { tester: t, plant: p, truth } = s;
  switch (t.mode) {
    case 'AUS':
      return { display: { main: '', lines: [] } };
    case 'U': {
      const where = t.socket;
      const on = live(p, where);
      if (!on) {
        return {
          display: { main: '0', unit: 'V', lines: ['L–N 0 V · L–PE 0 V · N–PE 0 V', where === 'XD11' ? '' : 'Drehfeld: –'], level: 'ok' },
          measurement: { mode: 'U', target: 'u:' + where, label: `Spannung an ${where}`, value: 0, text: '0 V – spannungsfrei', extra: { voltageFree: !p.plugged } },
        };
      }
      if (where === 'XD11') {
        return {
          display: { main: String(truth.ulpe), unit: 'V', lines: [`UL-N ${truth.ulpe} V · UL-PE ${truth.ulpe} V`, 'UN-PE 0,3 V · f 50,0 Hz'] },
          measurement: { mode: 'U', target: 'u:XD11', label: 'Spannung Steckdose -XD11', value: truth.ulpe, text: `${truth.ulpe} V, 50 Hz` },
        };
      }
      const rot = s.scenario.fault.kind === 'drehfeld' && where === 'XD13' ? 'links' : 'rechts';
      return {
        display: {
          main: rot === 'rechts' ? '↻ RECHTS' : '↺ LINKS',
          lines: ['UL1-L2 401 V · UL2-L3 399 V · UL3-L1 400 V', `Drehfeld: ${rot === 'rechts' ? 'Rechtsdrehfeld (L1-L2-L3)' : 'Linksdrehfeld!'}`],
          level: rot === 'rechts' ? 'ok' : 'err',
        },
        measurement: { mode: 'U', target: 'u:' + where, label: `Spannung/Drehfeld ${where}`, value: 400, text: `400 V, ${rot === 'rechts' ? 'Rechtsdrehfeld' : 'Linksdrehfeld'}`, extra: { drehfeld: rot } },
      };
    }
    case 'RLO': {
      if (p.plugged) {
        return { display: { main: 'U ext', lines: ['Fremdspannung erkannt!', 'Messung gesperrt – Anlage freischalten'], level: 'err' }, warning: 'Niederohmmessung nur im spannungsfreien Zustand! CEE-Stecker ziehen.' };
      }
      const pt = PE_POINTS.find((x) => x.id === t.pePoint)!;
      const raw = truth.pe[pt.id]!;
      if (!isFinite(raw)) {
        return {
          display: { main: '> 199,9', unit: 'Ω', lines: ['IM ≥ 200 mA · ±', 'Leitung unterbrochen?'], level: 'err' },
          measurement: { mode: 'RLO', target: 'pe:' + pt.id, label: `PE: CEE-Stecker → ${pt.label}`, value: Infinity, text: '> 199,9 Ω', extra: { offset: t.offset } },
        };
      }
      const mohm = raw + (t.offset ? 0 : truth.lead);
      const ohm = mohm / 1000;
      return {
        display: { main: fmt(ohm, 3), unit: 'Ω', lines: [`R+ ${fmt(ohm, 3)} Ω · R− ${fmt(ohm + 0.002, 3)} Ω`, `IM 0,21 A · ${t.offset ? 'ROFFSET aktiv' : 'ohne Offset!'}`], level: t.offset ? undefined : 'warn' },
        measurement: { mode: 'RLO', target: 'pe:' + pt.id, label: `PE: CEE-Stecker → ${pt.label}`, value: Math.round(mohm * 10) / 10, text: `${fmt(ohm, 3)} Ω`, extra: { offset: t.offset } },
        warning: t.offset ? undefined : 'Ohne Nullabgleich (Offset) wird der Widerstand der Messleitungen mitgemessen.',
      };
    }
    case 'RISO': {
      if (p.plugged) {
        return { display: { main: 'U ext', lines: ['Fremdspannung erkannt!', 'Messung gesperrt'], level: 'err' }, warning: 'Isolationsmessung nur im spannungsfreien Zustand!' };
      }
      const tgt = t.isoTarget;
      let mohm = truth.iso[tgt];
      let warning: string | undefined;
      if (tgt === 'PELV' && !p.pelvOpen) {
        mohm = 0;
        warning = 'Die Trennklemme -X_PELV ist geschlossen – M (0 V) ist mit PE verbunden. Zum Messen öffnen!';
      } else if (tgt !== 'PELV' && !p.psuDisconnected && (tgt === 'L1' || tgt === 'N')) {
        mohm = Math.min(mohm, 1.6);
        warning = 'Netzteil -TB1 ist noch angeschlossen: Entstörkondensatoren/Varistoren verfälschen den Wert, und die Elektronik kann beschädigt werden!';
      } else if (tgt === 'PELV' && !p.psuDisconnected) {
        warning = 'Netzteil -TB1 und SPS hängen noch am 24-V-Kreis – vorher abklemmen.';
      }
      const show = mohm >= 999 ? '> 999' : mohm >= 10 ? String(Math.round(mohm)) : fmt(mohm, 2);
      return {
        display: {
          main: show,
          unit: 'MΩ',
          lines: [`UISO ${t.isoVoltage} V DC · ${ISO_TARGETS.find((x) => x.id === tgt)!.label}`, mohm < (t.isoVoltage <= 250 ? 0.5 : 1) ? 'Grenzwert unterschritten!' : ''],
          level: mohm < 1 ? 'err' : undefined,
        },
        measurement: { mode: 'RISO', target: 'iso:' + tgt, label: `Isolation ${tgt} – PE`, value: mohm, text: `${show} MΩ bei ${t.isoVoltage} V`, extra: { voltage: t.isoVoltage, qb1: p.qb1, psuDisconnected: p.psuDisconnected, pelvOpen: p.pelvOpen } },
        warning,
      };
    }
    case 'IΔN':
    case 'IF': {
      if (!live(p, t.socket === 'XD2' ? 'XD2' : t.socket)) {
        return { display: { main: '– – –', lines: ['Keine Netzspannung', 'Anlage einschalten (Stecker, QB1, RCD)'], level: 'err' } };
      }
      if (t.socket !== 'XD11') {
        return {
          display: { main: '> 1000', unit: 'ms', lines: ['Keine Auslösung', `${t.socket}: kein RCD in diesem Stromkreis`], level: 'warn' },
          warning: 'Der RCD -FB1 schützt nur die Steckdose -XD11. Dort prüfen.',
        };
      }
      const dead = s.scenario.fault.kind === 'rcd-dead';
      const ub = Math.round(truth.rcdUb * (t.rcdIn / 10) * 10) / 10;
      if (t.mode === 'IΔN') {
        if (dead) {
          return {
            display: { main: '> 300', unit: 'ms', lines: [`UIΔN ${fmt(ub, 1)} V (UL ${t.ul} V)`, 'RCD hat NICHT ausgelöst!'], level: 'err' },
            measurement: { mode: 'IΔN', target: 'rcd:XD11', label: 'RCD -FB1 (IΔN)', value: Infinity, text: `UIΔN ${fmt(ub, 1)} V, keine Auslösung`, extra: { ub, ta: Infinity, in: t.rcdIn, type: t.rcdType } },
          };
        }
        const ta = t.rcdIn > 10 ? Math.max(6, Math.round(truth.rcdTa / 2.5)) : truth.rcdTa;
        return {
          display: { main: String(ta), unit: 'ms', lines: [`UIΔN ${fmt(ub, 1)} V (UL ${t.ul} V)`, `IΔN ${t.rcdIn} mA · Typ ${t.rcdType} · ausgelöst`], level: 'ok' },
          measurement: { mode: 'IΔN', target: 'rcd:XD11', label: 'RCD -FB1 (IΔN)', value: ta, text: `UIΔN ${fmt(ub, 1)} V, tA ${ta} ms`, extra: { ub, ta, in: t.rcdIn, type: t.rcdType } },
          plantChange: { rcd: false },
        };
      }
      if (dead) {
        return {
          display: { main: `> ${t.rcdIn}`, unit: 'mA', lines: ['Rampe bis 100 % IΔN', 'RCD hat NICHT ausgelöst!'], level: 'err' },
          measurement: { mode: 'IF', target: 'rcdif:XD11', label: 'RCD -FB1 Auslösestrom', value: Infinity, text: 'keine Auslösung', extra: { in: t.rcdIn, type: t.rcdType } },
        };
      }
      const iF = Math.round(10 * truth.rcdIf * 10) / 10; // bezogen auf das eingebaute 10-mA-Gerät
      return {
        display: { main: fmt(iF, 1), unit: 'mA', lines: [`UIF ${fmt(truth.rcdUb * truth.rcdIf, 1)} V`, `Rampe (eingestellt IΔN ${t.rcdIn} mA) · ausgelöst`], level: 'ok' },
        measurement: { mode: 'IF', target: 'rcdif:XD11', label: 'RCD -FB1 Auslösestrom', value: iF, text: `IF ${fmt(iF, 1)} mA`, extra: { in: t.rcdIn, type: t.rcdType } },
        plantChange: { rcd: false },
      };
    }
    case 'ZL-PE': {
      if (!live(p, t.socket === 'XD2' ? 'XD2' : t.socket)) {
        return { display: { main: '– – –', lines: ['Keine Netzspannung'], level: 'err' } };
      }
      if (t.socket === 'XD11') {
        return {
          display: { main: 'RCD', lines: ['RCD hat ausgelöst – Messung abgebrochen', 'Messstrom L–PE > 10 mA'], level: 'warn' },
          plantChange: { rcd: false },
          warning: 'Hinter einem 10-mA-RCD fließt der Messstrom L–PE über den RCD, und der löst aus. Laut euren Unterlagen ist bei vorhandenem RCD die Prüfung der Abschaltbedingung nicht zwingend.',
        };
      }
      const ik = Math.round(truth.ulpe / truth.zs);
      return {
        display: { main: fmt(truth.zs, 2), unit: 'Ω', lines: [`IK ${ik} A · UL-PE ${truth.ulpe} V`, t.socket === 'XD13' ? 'L1–PE an -XD13' : 'L1–PE an -XD2'] },
        measurement: { mode: 'ZL-PE', target: 'zs:' + t.socket, label: `Schleifenimpedanz ${t.socket}`, value: truth.zs, text: `${fmt(truth.zs)} Ω, IK ${ik} A` },
      };
    }
    case 'ZL-N': {
      if (!live(p, t.socket === 'XD2' ? 'XD2' : t.socket)) {
        return { display: { main: '– – –', lines: ['Keine Netzspannung'], level: 'err' } };
      }
      const ik = Math.round(truth.ulpe / truth.zi);
      return {
        display: { main: fmt(truth.zi, 2), unit: 'Ω', lines: [`IK ${ik} A`, 'L–N (löst keinen RCD aus)'] },
        measurement: { mode: 'ZL-N', target: 'zi:' + t.socket, label: `Netzinnenimpedanz ${t.socket}`, value: truth.zi, text: `${fmt(truth.zi)} Ω` },
      };
    }
    case 'RE':
      return { display: { main: '– – –', lines: ['Erdungsmessung', 'Bei dieser Prüfung nicht gefordert'], level: 'warn' }, warning: 'Den Erdungswiderstand misst man am Hauserder bzw. im TT-System – nicht am Schaltschrank.' };
  }
}

// ---------------- Protokoll ----------------

export type Verdict = '' | 'io' | 'nio';

export interface Protocol {
  sicht: Record<string, Verdict>;
  pe: Record<string, { calc: string; measured: string; verdict: Verdict }>;
  iso: Record<IsoTarget, { measured: string; verdict: Verdict }>;
  rcd: { ub: string; ta: string; iF: string; verdict: Verdict };
  drehfeld: { result: string; verdict: Verdict };
  erprobung: { funktion: Verdict; rcdTaste: Verdict };
  geraet: string;
  ergebnis: '' | 'maengelfrei' | 'maengel';
  maengel: string;
}

export const SICHT_ITEMS = [
  'Schaltungsunterlagen komplett',
  'Betriebsmittel (Auswahl, keine Schäden, Kennzeichnung)',
  'Leitungsanschlüsse (Isolierung, Absetzen, Befestigung)',
  'Leitungswahl und Verlegung',
  'PE- und N-Leiter (Anschluss, Kennzeichnung)',
  'Schutz gegen direktes Berühren (Abdeckungen)',
  'Überstromschutzeinrichtungen (Auswahl, Einstellung)',
];

export function emptyProtocol(): Protocol {
  const pe: Protocol['pe'] = {};
  for (const p of PE_POINTS) pe[p.id] = { calc: '', measured: '', verdict: '' };
  const iso = {} as Protocol['iso'];
  for (const t of ISO_TARGETS) iso[t.id] = { measured: '', verdict: '' };
  return {
    sicht: Object.fromEntries(SICHT_ITEMS.map((x) => [x, ''])),
    pe,
    iso,
    rcd: { ub: '', ta: '', iF: '', verdict: '' },
    drehfeld: { result: '', verdict: '' },
    erprobung: { funktion: '', rcdTaste: '' },
    geraet: '',
    ergebnis: '',
    maengel: '',
  };
}

export function parseNum(s: string): number | null {
  const m = /-?\d+(?:[.,]\d+)?/.exec(s.replace(/\s/g, ''));
  if (!m) return null;
  return parseFloat(m[0].replace(',', '.'));
}

// ---------------- Bewertung ----------------

export interface CheckItem {
  id: string;
  group: string;
  text: string;
  ok: boolean;
  hint?: string;
  /** zählt nicht zur Pflicht */
  bonus?: boolean;
}

export function evaluate(s: Session, pr: Protocol): CheckItem[] {
  const L = s.log;
  const out: CheckItem[] = [];
  const add = (group: string, id: string, ok: boolean, text: string, hint?: string, bonus?: boolean) => out.push({ group, id, ok, text, hint, bonus });
  const f = s.scenario.fault;

  // Sicherheit
  const vf = L.find((m) => m.mode === 'U' && m.extra?.voltageFree && (m.target === 'u:XD2' || m.target === 'u:XD13'));
  const firstDead = L.find((m) => m.mode === 'RLO' || m.mode === 'RISO');
  add('Sicherheit', 'spannungsfrei', !!vf && (!firstDead || vf.n < firstDead.n), 'Vor den Messungen im spannungsfreien Zustand: Spannungsfreiheit festgestellt (Funktion U, an -XD2 oder -XD13)', 'Stecker ziehen und mit dem Prüfgerät in Stellung U an den Einspeiseklemmen -XD2 messen – vor RLO und RISO.');
  const secured = L.some((m) => (m.mode === 'RLO' || m.mode === 'RISO') && m.plant.secured);
  add('Sicherheit', 'gesichert', secured, 'Gegen Wiedereinschalten gesichert (Stecker unter Kontrolle)', '2. Sicherheitsregel: Stecker in Sichtweite ablegen bzw. abdecken – im Simulator „gegen Wiedereinstecken sichern“.');

  // Schutzleiter
  const firstRlo = L.find((m) => m.mode === 'RLO' && m.value !== undefined);
  add('Schutzleiter', 'offset', !!firstRlo && L.filter((m) => m.mode === 'RLO' && m.value !== undefined).every((m) => m.extra?.offset), 'Nullabgleich (Offset) der Messleitungen vor der Niederohmmessung', 'Messspitzen zusammenhalten und den Offset/ΔR-Abgleich ausführen – sonst misst du die Messleitungen mit.');
  for (const p of PE_POINTS) {
    const m = L.find((x) => x.target === 'pe:' + p.id && x.extra?.offset);
    const row = pr.pe[p.id]!;
    add('Schutzleiter', 'pe-m-' + p.id, !!m, `Gemessen: CEE-Stecker → ${p.label}`, 'Stellung RLO, Messpunkt wählen, START.');
    const c = parseNum(row.calc);
    const exp = calcPe(p);
    add('Schutzleiter', 'pe-c-' + p.id, c !== null && Math.abs(c - exp) <= Math.max(2, exp * 0.03), `Berechneter Wert ${p.label} richtig eingetragen`, `Formel: R = Länge · R′ + Klemmstellen · 15 mΩ (hier ${String(p.length).replace('.', ',')} m und ${p.clamps} Klemmstellen).`);
    const bad = !isFinite(s.truth.pe[p.id]!) || s.truth.pe[p.id]! > exp * 1.5;
    add('Schutzleiter', 'pe-v-' + p.id, row.verdict === (bad ? 'nio' : 'io'), `Bewertung ${p.label} stimmt`, 'Vergleiche den Messwert mit dem berechneten Wert. Deutlich darüber oder „unterbrochen“ = n. i. O.');
  }

  // Isolation
  for (const t of ['L1', 'L2', 'L3', 'N'] as IsoTarget[]) {
    const ms = L.filter((x) => x.target === 'iso:' + t);
    const good = ms.find((x) => x.extra?.voltage === 500 && x.extra?.qb1 && x.extra?.psuDisconnected);
    add('Isolation', 'iso-' + t, !!good, `Isolation ${t} – PE mit 500 V DC, Hauptschalter EIN, Netzteil abgeklemmt`, ms.length === 0 ? 'Stellung RISO, 500 V, Messpunkt wählen.' : !ms.some((x) => x.extra?.voltage === 500) ? 'Für 230/400-V-Kreise beträgt die Prüfspannung 500 V DC.' : !ms.some((x) => x.extra?.qb1) ? 'Hauptschalter -QB1 muss EIN sein, sonst wird nur bis zum Schalter gemessen.' : 'Netzteil -TB1/SPS vorher abklemmen (FC3 aus, Netzteil-Eingang trennen).');
    const bad = s.truth.iso[t] < 1;
    add('Isolation', 'iso-v-' + t, pr.iso[t].verdict === (bad ? 'nio' : 'io'), `Bewertung ${t} – PE stimmt`, 'Grenzwert bei 500 V: ≥ 1 MΩ.');
  }
  const pelv = L.find((x) => x.target === 'iso:PELV' && x.extra?.voltage === 250 && x.extra?.pelvOpen);
  add('Isolation', 'iso-pelv', !!pelv, '24-V-PELV-Kreis mit 250 V gemessen, Trennklemme -X_PELV geöffnet', 'SELV/PELV: Prüfspannung 250 V DC, Grenzwert 0,5 MΩ.', true);

  // RCD
  const rcd = L.find((x) => x.mode === 'IΔN' && x.target === 'rcd:XD11');
  add('RCD', 'rcd', !!rcd && rcd.extra?.in === 10 && rcd.extra?.type === 'A', 'RCD -FB1 mit IΔN = 10 mA, Typ A an der Steckdose -XD11 geprüft', !rcd ? 'Stellung IΔN, Prüfstecker in -XD11.' : 'Am Prüfgerät die Werte des eingebauten RCD einstellen: 10 mA, Typ A.');
  const ub = parseNum(pr.rcd.ub);
  const ta = parseNum(pr.rcd.ta);
  add('RCD', 'rcd-prot', ub !== null && (f.kind === 'rcd-dead' || ta !== null), 'Berührungsspannung und Auslösezeit im Protokoll eingetragen');
  add('RCD', 'rcd-v', pr.rcd.verdict === (f.kind === 'rcd-dead' ? 'nio' : 'io'), 'Bewertung RCD stimmt', 'UIΔN ≤ UL (50 V) und tA ≤ 300 ms, der RCD muss auslösen.');
  add('RCD', 'rcd-if', L.some((x) => x.mode === 'IF' && x.target === 'rcdif:XD11'), 'Auslösestrom IF gemessen (steht im Protokoll aus Teil 1)', 'IF muss zwischen 50 % und 100 % von IΔN liegen.', true);

  // Drehfeld
  const df = L.find((x) => x.target === 'u:XD13' && x.extra?.drehfeld);
  add('Drehfeld', 'df', !!df, 'Drehfeld an der CEE-Steckdose -XD13 geprüft', 'Stellung U, Drehstrom-Adapter an -XD13, Anlage eingeschaltet.');
  add('Drehfeld', 'df-v', pr.drehfeld.verdict === (f.kind === 'drehfeld' ? 'nio' : 'io'), 'Bewertung Drehfeld stimmt', 'An der CEE-Steckdose muss ein Rechtsdrehfeld anliegen.');

  // Erprobung
  add('Erprobung', 'taste', s.events.some((e) => e.kind === 'rcd-taste'), 'RCD-Prüftaste betätigt (Erprobung)', 'Anlage einschalten und die Prüftaste „T“ am RCD drücken.');
  add('Erprobung', 'funktion', s.events.some((e) => e.kind === 'funktion'), 'Funktionsprüfung der Anlage durchgeführt');

  // Protokoll / Abschluss
  add('Protokoll', 'sicht', SICHT_ITEMS.every((x) => pr.sicht[x] !== ''), 'Besichtigung vollständig abgehakt');
  add('Protokoll', 'geraet', pr.geraet.trim().length > 2, 'Verwendetes Messgerät eingetragen (Fabrikat, Typ)');
  const shouldMaengel = f.kind !== 'none';
  add('Protokoll', 'ergebnis', pr.ergebnis === (shouldMaengel ? 'maengel' : 'maengelfrei'), 'Prüfergebnis (Mängel ja/nein) stimmt', 'Ist irgendeine Messung n. i. O., hat die Anlage Mängel.');
  const back = s.plant.psuDisconnected === false && s.plant.pelvOpen === false;
  add('Protokoll', 'rueckbau', back, 'Nach der Prüfung zurückgebaut: Netzteil wieder angeschlossen, Trennklemme -X_PELV geschlossen', 'Sonst funktioniert die Anlage nicht bzw. der PELV-Kreis ist nicht mehr geerdet.');
  return out;
}

export function score(items: CheckItem[]) {
  const req = items.filter((i) => !i.bonus);
  const ok = req.filter((i) => i.ok).length;
  return { ok, total: req.length, passed: ok === req.length, bonus: items.filter((i) => i.bonus && i.ok).length };
}

/** Schrittliste für die geführte Prüfung */
export const GUIDE: { title: string; text: string; done: (ids: Set<string>) => boolean }[] = [
  { title: 'Besichtigen', text: 'Im Protokoll die Besichtigung abhaken. Bei der echten Prüfung schaust du dir dabei jeden Punkt am Schaltschrank an.', done: (ok) => ok.has('sicht') },
  { title: 'Freischalten & sichern', text: 'CEE-Stecker ziehen und gegen Wiedereinstecken sichern.', done: (ok) => ok.has('gesichert') || ok.has('spannungsfrei') },
  { title: 'Spannungsfreiheit feststellen', text: 'Drehschalter auf U, Messstelle „Einspeiseklemmen -XD2“, START. Es müssen 0 V angezeigt werden.', done: (ok) => ok.has('spannungsfrei') },
  { title: 'Offset abgleichen', text: 'Drehschalter auf RLO, Messspitzen zusammenhalten und „Offset abgleichen“ drücken.', done: (ok) => ok.has('offset') },
  { title: 'Schutzleiter messen', text: 'Für jede der 8 Strecken: Messpunkt wählen, START, „ins Protokoll“. Berechnete Werte eintragen (Formel steht im Protokoll) und bewerten.', done: (ok) => PE_POINTS.every((p) => ok.has('pe-m-' + p.id) && ok.has('pe-c-' + p.id) && ok.has('pe-v-' + p.id)) },
  { title: 'Für RISO vorbereiten', text: 'Hauptschalter -QB1 EIN (Stecker bleibt gezogen!), Netzteil -TB1/SPS abklemmen.', done: (ok) => ok.has('iso-L1') || ok.has('iso-N') },
  { title: 'Isolation messen', text: 'Drehschalter auf RISO, 500 V. L1, L2, L3 und N jeweils gegen PE messen, ins Protokoll übernehmen, bewerten. Bonus: PELV mit 250 V (Trennklemme öffnen).', done: (ok) => ['L1', 'L2', 'L3', 'N'].every((t) => ok.has('iso-' + t) && ok.has('iso-v-' + t)) },
  { title: 'Zurückbauen & einschalten', text: 'Netzteil wieder anschließen, Trennklemme schließen. Stecker wieder einstecken.', done: (ok) => ok.has('rueckbau') },
  { title: 'RCD prüfen', text: 'Drehschalter auf IΔN, 10 mA, Typ A einstellen. Prüfstecker in Steckdose -XD11, START. Werte übernehmen, bewerten. RCD danach wieder einschalten.', done: (ok) => ok.has('rcd') && ok.has('rcd-v') },
  { title: 'Drehfeld prüfen', text: 'Drehschalter auf U, Adapter an CEE-Steckdose -XD13, START. Rechtsdrehfeld?', done: (ok) => ok.has('df') && ok.has('df-v') },
  { title: 'Erproben', text: 'RCD-Prüftaste drücken (danach RCD wieder einschalten) und Funktionsprüfung der Anlage durchführen.', done: (ok) => ok.has('taste') && ok.has('funktion') },
  { title: 'Protokoll abschließen', text: 'Messgerät eintragen, Prüfergebnis ankreuzen und „Prüfung abschließen“.', done: (ok) => ok.has('geraet') && ok.has('ergebnis') },
];
