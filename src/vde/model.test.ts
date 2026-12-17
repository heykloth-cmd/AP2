import { calcPe, emptyProtocol, evaluate, ISO_TARGETS, measure, newSession, PE_POINTS, SCENARIOS, score, SICHT_ITEMS, type Session } from './model';

function doMeasure(s: Session) {
  const r = measure(s);
  if (r.measurement) {
    s.counter++;
    s.log.push({ ...r.measurement, n: s.counter, plant: { ...s.plant }, tester: { ...s.tester } });
  }
  if (r.plantChange) Object.assign(s.plant, r.plantChange);
  return r;
}

function perfectRun(s: Session) {
  const pr = emptyProtocol();
  for (const x of SICHT_ITEMS) pr.sicht[x] = 'io';
  s.plant.plugged = false;
  s.plant.secured = true;
  s.tester.mode = 'U';
  s.tester.socket = 'XD2';
  doMeasure(s);
  s.tester.mode = 'RLO';
  s.tester.offset = true;
  for (const p of PE_POINTS) {
    s.tester.pePoint = p.id;
    const r = doMeasure(s);
    const v = r.measurement!.value!;
    pr.pe[p.id] = { calc: calcPe(p).toFixed(1), measured: String(v), verdict: !isFinite(v) || v > calcPe(p) * 1.5 ? 'nio' : 'io' };
  }
  s.plant.psuDisconnected = true;
  s.plant.pelvOpen = true;
  s.tester.mode = 'RISO';
  for (const t of ISO_TARGETS) {
    s.tester.isoTarget = t.id;
    s.tester.isoVoltage = t.id === 'PELV' ? 250 : 500;
    const r = doMeasure(s);
    pr.iso[t.id] = { measured: String(r.measurement!.value), verdict: r.measurement!.value! < 1 ? 'nio' : 'io' };
  }
  s.plant.psuDisconnected = false;
  s.plant.pelvOpen = false;
  s.plant.plugged = true;
  s.plant.secured = false;
  s.tester.mode = 'IΔN';
  s.tester.rcdIn = 10;
  s.tester.rcdType = 'A';
  s.tester.socket = 'XD11';
  const rr = doMeasure(s);
  const ex = rr.measurement!.extra!;
  pr.rcd = { ub: String(ex.ub), ta: String(ex.ta), iF: '', verdict: isFinite(ex.ta as number) ? 'io' : 'nio' };
  s.plant.rcd = true;
  s.tester.mode = 'U';
  s.tester.socket = 'XD13';
  const d = doMeasure(s);
  pr.drehfeld = { result: String(d.measurement!.extra!.drehfeld), verdict: d.measurement!.extra!.drehfeld === 'rechts' ? 'io' : 'nio' };
  s.events.push({ n: ++s.counter, kind: 'rcd-taste' }, { n: ++s.counter, kind: 'funktion' });
  pr.erprobung = { funktion: 'io', rcdTaste: 'io' };
  pr.geraet = 'Gossen Metrawatt PROFITEST';
  const anyBad = Object.values(pr.pe).some((x) => x.verdict === 'nio') || Object.values(pr.iso).some((x) => x.verdict === 'nio') || pr.rcd.verdict === 'nio' || pr.drehfeld.verdict === 'nio';
  pr.ergebnis = anyBad ? 'maengel' : 'maengelfrei';
  return pr;
}

describe.each(SCENARIOS.map((s) => [s.id, s] as const))('VDE-Szenario %s', (_id, scn) => {
  it('richtige Prüfung besteht', () => {
    const s = newSession(scn, 12345);
    const pr = perfectRun(s);
    const items = evaluate(s, pr);
    expect(items.filter((i) => !i.ok && !i.bonus).map((i) => i.text)).toEqual([]);
    expect(score(items).passed).toBe(true);
  });

  it('Messen unter Spannung und ohne Offset fällt auf', () => {
    const s = newSession(scn, 99);
    s.tester.mode = 'RLO';
    expect(measure(s).display.main).toBe('U ext');
    const items = evaluate(s, emptyProtocol());
    expect(score(items).passed).toBe(false);
  });
});

it('Fehler sind messbar', () => {
  const tuer = newSession(SCENARIOS.find((x) => x.id === 'vde-tuer')!, 1);
  tuer.plant.plugged = false;
  tuer.tester.mode = 'RLO';
  tuer.tester.offset = true;
  tuer.tester.pePoint = 'tuer';
  expect(measure(tuer).display.main).toBe('> 199,9');
  const df = newSession(SCENARIOS.find((x) => x.id === 'vde-drehfeld')!, 1);
  df.tester.mode = 'U';
  df.tester.socket = 'XD13';
  expect(measure(df).measurement!.extra!.drehfeld).toBe('links');
});
