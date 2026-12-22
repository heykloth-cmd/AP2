import {
  emptyProtocol,
  evaluate,
  functionCheck,
  ISO_ROWS,
  newSession,
  pressIdn,
  pressOffset,
  pressStart,
  rcdTestButton,
  RLO_ROWS,
  SCENARIOS,
  score,
  setPlant,
  SICHT_ITEMS,
  storeToProtocol,
  U_ROWS,
  type Protocol,
  type Session,
} from './model';

function measureAndStore(s: Session, pr: Protocol) {
  const r = pressStart(s);
  if (!r.m) throw new Error('keine Messung: ' + (r.msg ?? ''));
  const st = storeToProtocol(r.m, pr);
  if (!st.ok) throw new Error(st.text);
  return r;
}

/** Komplette Prüfung wie im Protokoll – so, wie sie richtig gemacht wird */
function perfectRun(s: Session) {
  const pr = emptyProtocol();
  const fault = s.scenario.fault;
  // Besichtigung (FC7 korrigieren, falls falsch)
  if (fault === 'fc7') setPlant(s, { fc7: 0.16 });
  pr.sicht = SICHT_ITEMS.map(() => 'ja');
  // Freischalten
  setPlant(s, { plugged: false });
  setPlant(s, { secured: true });
  s.dev.on = true;
  s.dev.pos = 'U';
  setPlant(s, { tipA: 'XD2:1', tipB: 'XD2:7' });
  const vf = pressStart(s);
  expect(vf.m?.value).toBe(0);
  // Niederohm
  s.dev.pos = 'RLO';
  setPlant(s, { tipA: 'KURZ', tipB: 'KURZ' });
  pressOffset(s);
  expect(s.dev.offset).not.toBeNull();
  for (const row of RLO_ROWS) {
    setPlant(s, { tipA: 'AST', tipB: row.point });
    const r = measureAndStore(s, pr);
    const v = r.m!.value!;
    pr.rlo[row.nr]!.ok = isFinite(v) && v <= row.limit ? 'ja' : 'nein';
  }
  // Isolation vorbereiten
  setPlant(s, { psuConnected: false, pelvOpen: true, bridge24: true, motorPlugged: false });
  setPlant(s, { qa23: true, qa5: true });
  s.dev.pos = 'RISO';
  for (const row of ISO_ROWS) {
    s.dev.isoU = row.u;
    setPlant(s, { tipA: row.a, tipB: row.b });
    const r = measureAndStore(s, pr);
    pr.iso[row.nr]!.ok = r.m!.value! >= row.limit ? 'ja' : 'nein';
  }
  pr.isoAll = Object.values(pr.iso).every((x) => x.ok === 'ja') ? 'ja' : 'nein';
  // Rückbau, einschalten
  setPlant(s, { bridge24: false, pelvOpen: false, psuConnected: true, qa23: false, qa5: false });
  setPlant(s, { plugged: true });
  s.dev.pos = 'U';
  s.dev.uMode = 'UL-N-PE';
  for (const row of U_ROWS) {
    setPlant(s, { tipA: row.a, tipB: row.b });
    measureAndStore(s, pr);
    pr.u[row.nr]!.ok = 'ja';
  }
  // Drehfeld
  setPlant(s, { tipA: null, tipB: null });
  setPlant(s, { adapter: true });
  setPlant(s, { qa23: true });
  setPlant(s, { qa5: true });
  s.dev.uMode = 'U3~';
  const d = measureAndStore(s, pr);
  pr.dreh.ok = d.m!.extra.rot === 'rechts' ? 'ja' : 'nein';
  pr.uAll = pr.dreh.ok;
  setPlant(s, { qa5: false });
  // RCD
  rcdTestButton(s);
  pr.rcd.taste = 'ja';
  setPlant(s, { fb1: true, plugTester: true });
  Object.assign(s.dev, { pos: 'IΔN', rcdIn: 10, rcdType: 'A', factor: 1, form: '~' });
  pressStart(s);
  const idn = pressIdn(s);
  storeToProtocol(idn.m!, pr);
  const ta = idn.m!.extra.ta as number;
  pr.rcd.ubOk = 'ja';
  pr.rcd.taOk = ta <= 200 ? 'ja' : 'nein';
  setPlant(s, { fb1: true });
  s.dev.pos = 'IF';
  const iF = measureAndStore(s, pr);
  pr.rcd.ifOk = iF.m!.value! >= 5 && iF.m!.value! <= 10 ? 'ja' : 'nein';
  pr.rcd.all = pr.rcd.taOk === 'ja' && pr.rcd.ifOk === 'ja' ? 'ja' : 'nein';
  setPlant(s, { fb1: true });
  // Überstromschutz
  Object.assign(s.dev, { pos: 'ZL-N', fuseChar: 'B', fuseIn: 10 });
  const z = measureAndStore(s, pr);
  pr.oc.ok = (z.m!.extra.ik as number) >= 65 ? 'ja' : 'nein';
  // Abschluss
  setPlant(s, { plugTester: false });
  setPlant(s, { adapter: false });
  setPlant(s, { motorPlugged: true });
  setPlant(s, { qa23: true });
  expect(functionCheck(s)).toMatch(/durchgeführt/);
  pr.fk = pr.fk.map(() => 'ja');
  pr.pruefgeraet = 'Gossen Metrawatt PROFITEST MXTRA';
  const bad = Object.values(pr.rlo).some((x) => x.ok === 'nein') || pr.isoAll === 'nein' || pr.uAll === 'nein' || pr.rcd.all === 'nein';
  pr.maengelfrei = bad ? 'nein' : 'ja';
  return pr;
}

describe.each(SCENARIOS.map((s) => [s.id, s] as const))('VDE-Szenario %s', (_id, scn) => {
  it('richtige Prüfung besteht', () => {
    const s = newSession(scn, 4711);
    const pr = perfectRun(s);
    const items = evaluate(s, pr);
    expect(items.filter((i) => !i.ok).map((i) => `${i.group}: ${i.text}`)).toEqual([]);
    expect(score(items).passed).toBe(true);
  });
});

describe('typische Fehler', () => {
  const scn = SCENARIOS[0]!;

  it('Niederohm unter Spannung: AST nicht zugänglich', () => {
    const s = newSession(scn, 1);
    expect(setPlant(s, { tipA: 'AST' })).toMatch(/nicht zugänglich/);
  });

  it('Isolationsmessung unter Spannung wird gesperrt', () => {
    const s = newSession(scn, 1);
    s.dev.on = true;
    s.dev.pos = 'RISO';
    setPlant(s, { tipA: 'XD2:1', tipB: 'XD2:7' });
    expect(pressStart(s).msg).toMatch(/Fremdspannung|spannungsfrei/);
  });

  it('ohne ROFFSET ist der Messwert um die Messleitungen zu groß', () => {
    const s = newSession(scn, 2);
    setPlant(s, { plugged: false });
    s.dev.on = true;
    s.dev.pos = 'RLO';
    setPlant(s, { tipA: 'AST', tipB: 'XD0' });
    const v = pressStart(s).m!.value!;
    expect(v).toBeGreaterThan(0.05);
  });

  it('Netzteil angeschlossen verfälscht L1–N', () => {
    const s = newSession(scn, 3);
    setPlant(s, { plugged: false });
    s.dev.on = true;
    s.dev.pos = 'RISO';
    s.dev.isoU = 500;
    setPlant(s, { tipA: 'XD2:1', tipB: 'XD2:5' });
    const r = pressStart(s);
    expect(r.m!.value!).toBeLessThan(1);
    expect(r.msg).toMatch(/Netzteil/);
  });

  it('24-V-Brücke unter Spannung löst FC4 aus', () => {
    const s = newSession(scn, 3);
    expect(setPlant(s, { bridge24: true })).toMatch(/FC4/);
    expect(s.plant.fc4).toBe(false);
  });

  it('Drehfeld ohne QA5: keine Spannung an XD13', () => {
    const s = newSession(scn, 3);
    s.dev.on = true;
    s.dev.pos = 'U';
    s.dev.uMode = 'U3~';
    setPlant(s, { motorPlugged: false });
    setPlant(s, { adapter: true });
    expect(pressStart(s).msg).toMatch(/QA5/);
  });

  it('ZL-PE löst den 10-mA-RCD aus', () => {
    const s = newSession(scn, 3);
    s.dev.on = true;
    s.dev.pos = 'ZL-PE';
    setPlant(s, { plugTester: true });
    pressStart(s);
    expect(s.plant.fb1).toBe(false);
  });

  it('Gerät zeigt bei B10 und 2/3-Z die Grenze 75 A', () => {
    const s = newSession(scn, 3);
    s.dev.on = true;
    Object.assign(s.dev, { pos: 'ZL-N', fuseChar: 'B', fuseIn: 10 });
    setPlant(s, { plugTester: true });
    const r = pressStart(s);
    expect(r.rows[1]!.limit).toBe('>75,0A');
  });

  it('„~“ am Prüfkopf startet IΔN komplett (UIΔN und tA) und IF', () => {
    const s = newSession(scn, 5);
    s.dev.on = true;
    Object.assign(s.dev, { pos: 'IΔN', rcdIn: 10, rcdType: 'A' });
    setPlant(s, { plugTester: true });
    const r = pressIdn(s);
    expect(r.m?.kind).toBe('IDN');
    expect(typeof r.m?.extra.ta).toBe('number');
    expect(s.plant.fb1).toBe(false);
    setPlant(s, { fb1: true });
    s.dev.pos = 'IF';
    const f = pressIdn(s);
    expect(f.m?.kind).toBe('IF');
  });

  it('QA5 unter Spannung nur mit quittiertem NOT-AUS', () => {
    const s = newSession(scn, 5);
    expect(setPlant(s, { qa5: true })).toMatch(/NOT-AUS/);
    expect(s.plant.qa5).toBe(false);
    setPlant(s, { qa23: true });
    expect(setPlant(s, { qa5: true })).toMatch(/von Hand/);
    expect(s.plant.qa5).toBe(true);
  });

  it('Fehlersuche RCD: Gerät zeigt ok, Protokoll verlangt ≤ 200 ms', () => {
    const s = newSession(SCENARIOS.find((x) => x.fault === 'rcd-slow')!, 3);
    s.dev.on = true;
    Object.assign(s.dev, { pos: 'IΔN', rcdIn: 10, rcdType: 'A' });
    setPlant(s, { plugTester: true });
    pressStart(s);
    const r = pressIdn(s);
    expect(r.m!.extra.ta).toBe(245);
    expect(r.rows[1]!.bad).toBe(false);
  });
});
