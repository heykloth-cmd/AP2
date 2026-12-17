import { useEffect, useMemo, useState } from 'react';
import { CHAPTERS } from '../content/lessons';
import { href } from '../router';
import { addXp, getProgress, update, useProgress } from '../state/progress';
import { celebrate } from '../ui/Celebrate';
import { Markdown } from '../ui/Markdown';
import { NotFound } from '../screens/Learn';
import {
  calcPe,
  emptyProtocol,
  evaluate,
  GUIDE,
  ISO_TARGETS,
  measure,
  MODES,
  newSession,
  PE_POINTS,
  R_PER_M,
  SCENARIOS,
  score,
  SICHT_ITEMS,
  SOCKETS,
  type CheckItem,
  type Display,
  type Measurement,
  type Mode,
  type Protocol,
  type Session,
  type Verdict,
} from './model';

// =====================================================================
export function VdeHub() {
  const p = useProgress();
  const ch = CHAPTERS.find((c) => c.id === 'k11');
  return (
    <div className="page">
      <h1>Prüfen nach DIN VDE 0100-600</h1>
      <p className="lead">
        Erstprüfung („Inbetriebnahmeprüfung“) deines Schaltschranks – mit einem simulierten Installationstester, so wie die <b>PROFITEST</b>-Geräte von Gossen Metrawatt: Drehschalter, Messleitungen, Display und Protokoll.
      </p>
      <div className="callout pcworx">
        <div className="callout-title">Gut zu wissen</div>
        <Markdown
          text={`Der Prüfplatz bildet die Elektrik aus euren AP2-Unterlagen nach: CEE-Stecker -XD0, Hauptschalter -QB1, Steckdose -XD11 hinter **-FC1 B10** und **-FB1 RCD 10 mA Typ A**, Netzteil -TB1, 24-V-**PELV** mit Trennklemme -X_PELV und CEE-Steckdose -XD13. Längen, Klemmstellen und Messwerte sind **Übungswerte**.

Die Funktionsnamen am Drehschalter (U, IΔN, IF, ZL-PE, ZL-N, RE, RLO, RISO) heißen bei den PROFITEST-Geräten so. Reihenfolge, Tasten und Menüs eures Modells können abweichen. Schick mir ein Foto von eurem Gerät, dann passe ich es an.`}
        />
      </div>

      {ch && (
        <section className="card">
          <h2>1. Erst lernen</h2>
          <ul className="lesson-list">
            {ch.lessons.map((l) => (
              <li key={l.id}>
                <a href={href(`lektion/${l.id}`)} className={`lesson-link ${p.lessonsDone[l.id] ? 'done' : ''}`}>
                  <span className="check">{p.lessonsDone[l.id] ? '✓' : ''}</span>
                  <span className="lesson-text">
                    <span className="lesson-title">{l.title}</span>
                    <span className="muted small">
                      {l.goal} · {l.minutes} min
                    </span>
                  </span>
                  <span className="chev">›</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card">
        <h2>2. Dann prüfen</h2>
        <ol className="exam-list">
          {SCENARIOS.map((s, i) => (
            <li key={s.id}>
              <a href={href(`vde/${s.id}`)} className={`exam-link ${p.exercisesDone[s.id] ? 'done' : ''}`}>
                <span className="exam-n">{p.exercisesDone[s.id] ? '✓' : i + 1}</span>
                <span className="lesson-text">
                  <span className="lesson-title">
                    {s.title} {s.guided && <span className="chip">mit Anleitung</span>}
                  </span>
                  <span className="muted small">{s.short}</span>
                </span>
                <span className="chev">›</span>
              </a>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

// =====================================================================
type Tab = 'geraet' | 'anlage' | 'protokoll' | 'schritte';

function useWide() {
  const q = '(min-width: 1000px)';
  const [w, setW] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const h = () => setW(m.matches);
    m.addEventListener('change', h);
    return () => m.removeEventListener('change', h);
  }, []);
  return w;
}

export function VdeTest({ id }: { id: string }) {
  const scn = SCENARIOS.find((s) => s.id === id);
  const wide = useWide();
  const [s, setS] = useState<Session | null>(() => (scn ? newSession(scn) : null));
  const [pr, setPr] = useState<Protocol>(emptyProtocol);
  const [display, setDisplay] = useState<Display>({ main: '', lines: [] });
  const [last, setLast] = useState<Measurement | null>(null);
  const [warning, setWarning] = useState<string>();
  const [tab, setTab] = useState<Tab>('geraet');
  const [result, setResult] = useState<CheckItem[] | null>(null);
  const [, force] = useState(0);

  const live = useMemo(() => (s ? evaluate(s, pr) : []), [s, pr, last, display]);
  if (!scn || !s) return <NotFound />;
  const okIds = new Set(live.filter((i) => i.ok).map((i) => i.id));

  const refresh = () => force((x) => x + 1);
  const setTester = (patch: Partial<Session['tester']>) => {
    Object.assign(s.tester, patch);
    if (patch.mode !== undefined) {
      setDisplay({ main: '', lines: [] });
      setLast(null);
      setWarning(undefined);
    }
    refresh();
  };
  const setPlant = (patch: Partial<Session['plant']>) => {
    Object.assign(s.plant, patch);
    if (patch.plugged) s.plant.secured = false;
    refresh();
  };

  const start = () => {
    const r = measure(s);
    setDisplay(r.display);
    setWarning(r.warning);
    if (r.measurement) {
      s.counter++;
      const m: Measurement = { ...r.measurement, n: s.counter, plant: { ...s.plant }, tester: { ...s.tester } };
      s.log.push(m);
      setLast(m);
    } else setLast(null);
    if (r.plantChange) Object.assign(s.plant, r.plantChange);
    refresh();
  };

  const toProtocol = (m: Measurement) => {
    setPr((old) => {
      const p = structuredClone(old);
      const [kind, key] = m.target.split(':') as [string, string];
      const v = m.value;
      if (kind === 'pe') p.pe[key]!.measured = v === undefined ? '' : isFinite(v) ? v.toFixed(1).replace('.', ',') : 'unterbrochen';
      if (kind === 'iso') p.iso[key as keyof Protocol['iso']].measured = v === undefined ? '' : v >= 999 ? '> 999' : String(v).replace('.', ',');
      if (kind === 'rcd') {
        p.rcd.ub = String(m.extra?.ub ?? '').replace('.', ',');
        p.rcd.ta = isFinite(v ?? NaN) ? String(v) : 'keine Auslösung';
      }
      if (kind === 'rcdif') p.rcd.iF = isFinite(v ?? NaN) ? String(v).replace('.', ',') : 'keine Auslösung';
      if (kind === 'u' && m.extra?.drehfeld) p.drehfeld.result = m.extra.drehfeld === 'rechts' ? 'Rechtsdrehfeld' : 'Linksdrehfeld';
      return p;
    });
  };

  const event = (kind: 'rcd-taste' | 'funktion') => {
    if (!s.plant.plugged || !s.plant.qb1) {
      setWarning('Dafür muss die Anlage eingeschaltet sein (Stecker gesteckt, -QB1 EIN).');
      return;
    }
    if (kind === 'rcd-taste') {
      if (!s.plant.rcd) {
        setWarning('Der RCD ist aus – erst wieder einschalten.');
        return;
      }
      s.plant.rcd = false;
    }
    if (kind === 'funktion' && (s.plant.psuDisconnected || s.plant.pelvOpen)) {
      setWarning('Die Anlage ist noch nicht zurückgebaut: Netzteil abgeklemmt bzw. Trennklemme offen.');
      return;
    }
    s.counter++;
    s.events.push({ n: s.counter, kind });
    setWarning(undefined);
    refresh();
  };

  const finish = () => {
    const items = evaluate(s, pr);
    setResult(items);
    const sc = score(items);
    if (sc.passed && !getProgress().exercisesDone[scn.id]) {
      update((x) => {
        x.exercisesDone[scn.id] = Date.now();
      });
      addXp(scn.xp);
      celebrate(scn.xp, 'Prüfung bestanden!');
    }
    if (!wide) setTab('protokoll');
    setTimeout(() => document.getElementById('vde-result')?.scrollIntoView({ behavior: 'smooth' }), 50);
  };

  const restart = () => {
    if (!confirm('Prüfung neu beginnen? Messwerte und Protokoll werden gelöscht.')) return;
    setS(newSession(scn));
    setPr(emptyProtocol());
    setDisplay({ main: '', lines: [] });
    setLast(null);
    setResult(null);
    setWarning(undefined);
  };

  const tester = (
    <Tester s={s} display={display} last={last} warning={warning} onSet={setTester} onStart={start} onTake={toProtocol} />
  );
  const plant = <PlantPanel s={s} onSet={setPlant} onEvent={event} />;
  const protocol = <ProtocolForm pr={pr} setPr={setPr} onFinish={finish} result={result} scn={scn} />;
  const steps = <Steps guided={scn.guided} okIds={okIds} log={s.log} />;

  return (
    <div className="page wide-page vde">
      <div className="crumbs">
        <a href={href('vde')}>‹ Prüfen nach VDE 0100-600</a>
      </div>
      <div className="row-between">
        <h1>{scn.title}</h1>
        <button className="btn ghost small" onClick={restart}>
          ↺ Neu beginnen
        </button>
      </div>
      <p className="muted">
        {scn.guided ? 'Folge den Schritten. Grüne Haken zeigen, was schon richtig erledigt ist.' : 'Prüfe die Anlage vollständig und dokumentiere alles im Protokoll. Findest du den Fehler?'}
      </p>
      {wide ? (
        <div className="vde-grid">
          <div>
            {tester}
            {plant}
          </div>
          <div>
            {steps}
            {protocol}
          </div>
        </div>
      ) : (
        <>
          <div className="seg wb-views" role="tablist">
            {(
              [
                ['geraet', 'Prüfgerät'],
                ['anlage', 'Anlage'],
                ['protokoll', 'Protokoll'],
                ['schritte', scn.guided ? 'Schritte' : 'Messwerte'],
              ] as [Tab, string][]
            ).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>
                {l}
              </button>
            ))}
          </div>
          {tab === 'geraet' && (
            <>
              {tester}
              <PlantMini s={s} onOpen={() => setTab('anlage')} />
            </>
          )}
          {tab === 'anlage' && plant}
          {tab === 'protokoll' && protocol}
          {tab === 'schritte' && steps}
        </>
      )}
    </div>
  );
}

// =====================================================================
function Tester({
  s,
  display,
  last,
  warning,
  onSet,
  onStart,
  onTake,
}: {
  s: Session;
  display: Display;
  last: Measurement | null;
  warning?: string;
  onSet: (p: Partial<Session['tester']>) => void;
  onStart: () => void;
  onTake: (m: Measurement) => void;
}) {
  const t = s.tester;
  const mode = MODES.find((m) => m.id === t.mode)!;
  const positions = MODES;
  const idx = positions.findIndex((m) => m.id === t.mode);
  const n = positions.length;
  const angleOf = (i: number) => -135 + (270 / (n - 1)) * i;
  const [taken, setTaken] = useState<number | null>(null);
  const socketChoices = t.mode === 'U' ? SOCKETS : t.mode === 'RLO' || t.mode === 'RISO' || t.mode === 'RE' || t.mode === 'AUS' ? [] : SOCKETS;

  return (
    <div className="card tester">
      <div className="tester-head">
        <span className="tester-name">Installationstester</span>
        <span className="muted small">VDE 0100-600 · Simulation</span>
      </div>
      <div className={`lcd ${t.mode === 'AUS' ? 'off' : ''} ${display.level ?? ''}`} aria-live="polite">
        {t.mode !== 'AUS' && (
          <>
            <div className="lcd-mode">{t.mode}</div>
            <div className="lcd-main">
              {display.main || '– – –'} <span className="lcd-unit">{display.unit}</span>
            </div>
            {display.lines.filter(Boolean).map((l, i) => (
              <div key={i} className="lcd-line">
                {l}
              </div>
            ))}
          </>
        )}
      </div>

      <div className="tester-body">
        <div className="dial" role="radiogroup" aria-label="Funktionsdrehschalter">
          {positions.map((m, i) => {
            const a = (angleOf(i) * Math.PI) / 180;
            const r = 46;
            return (
              <button
                key={m.id}
                role="radio"
                aria-checked={t.mode === m.id}
                className={`dial-pos ${t.mode === m.id ? 'active' : ''}`}
                style={{ left: `${50 + r * Math.sin(a)}%`, top: `${50 - r * Math.cos(a)}%` }}
                onClick={() => onSet({ mode: m.id })}
                title={m.title}
              >
                {m.id === 'AUS' ? 'OFF' : m.id}
              </button>
            );
          })}
          <div className="knob" style={{ transform: `translate(-50%, -50%) rotate(${angleOf(idx)}deg)` }}>
            <span className="knob-mark" />
          </div>
        </div>
        <div className="dial-arrows">
          <button className="btn small" onClick={() => onSet({ mode: positions[(idx + n - 1) % n]!.id })} aria-label="Drehschalter links">
            ⟲
          </button>
          <div className="mode-info">
            <b>{mode.title}</b>
            <div className="muted small">{mode.short}</div>
          </div>
          <button className="btn small" onClick={() => onSet({ mode: positions[(idx + 1) % n]!.id })} aria-label="Drehschalter rechts">
            ⟳
          </button>
        </div>
      </div>

      {/* Parameter */}
      <div className="params">
        {t.mode === 'RLO' && (
          <>
            <Param label="Messpunkt (Messspitze 2)">
              <select value={t.pePoint} onChange={(e) => onSet({ pePoint: e.target.value })}>
                {PE_POINTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </Param>
            <p className="muted small">Messspitze 1 am PE-Kontakt des CEE-Steckers. Polarität ± (Messung in beiden Richtungen).</p>
            <button className={`btn small ${t.offset ? '' : 'warn'}`} onClick={() => onSet({ offset: true })} disabled={s.plant.plugged}>
              {t.offset ? '✓ Offset abgeglichen' : 'Offset abgleichen (Messspitzen zusammen)'}
            </button>
          </>
        )}
        {t.mode === 'RISO' && (
          <>
            <Param label="Prüfspannung">
              <Chips value={t.isoVoltage} options={[50, 100, 250, 500, 1000] as const} suffix=" V" onChange={(v) => onSet({ isoVoltage: v })} />
            </Param>
            <Param label="Messpunkte">
              <select value={t.isoTarget} onChange={(e) => onSet({ isoTarget: e.target.value as typeof t.isoTarget })}>
                {ISO_TARGETS.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.label}
                  </option>
                ))}
              </select>
            </Param>
          </>
        )}
        {(t.mode === 'IΔN' || t.mode === 'IF') && (
          <>
            <Param label="Nennfehlerstrom IΔN">
              <Chips value={t.rcdIn} options={[10, 30, 100, 300, 500] as const} suffix=" mA" onChange={(v) => onSet({ rcdIn: v })} />
            </Param>
            <Param label="RCD-Typ">
              <Chips value={t.rcdType} options={['AC', 'A', 'B'] as const} onChange={(v) => onSet({ rcdType: v })} />
            </Param>
            <Param label="Grenze Berührungsspannung UL">
              <Chips value={t.ul} options={[25, 50] as const} suffix=" V" onChange={(v) => onSet({ ul: v })} />
            </Param>
          </>
        )}
        {socketChoices.length > 0 && (
          <Param label={t.mode === 'U' ? 'Messstelle / Adapter' : 'Prüfstecker an'}>
            <select value={t.socket} onChange={(e) => onSet({ socket: e.target.value as typeof t.socket })}>
              {socketChoices.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
            <div className="muted small">{SOCKETS.find((x) => x.id === t.socket)?.hint}</div>
          </Param>
        )}
      </div>

      <div className="tester-actions">
        <button className="btn start" onClick={onStart} disabled={t.mode === 'AUS'}>
          START
        </button>
        {last && (
          <button
            className="btn"
            onClick={() => {
              onTake(last);
              setTaken(last.n);
            }}
            disabled={taken === last.n}
          >
            {taken === last.n ? '✓ übernommen' : '→ ins Protokoll'}
          </button>
        )}
      </div>
      {warning && (
        <div className="callout warn">
          <div className="callout-title">Achtung</div>
          {warning}
        </div>
      )}
    </div>
  );
}

function Param({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="param">
      <div className="param-label">{label}</div>
      {children}
    </div>
  );
}

function Chips<T extends string | number>({ value, options, onChange, suffix = '' }: { value: T; options: readonly T[]; onChange: (v: T) => void; suffix?: string }) {
  return (
    <div className="chips">
      {options.map((o) => (
        <button key={String(o)} className={`chipbtn ${o === value ? 'active' : ''}`} onClick={() => onChange(o)} aria-pressed={o === value}>
          {o}
          {suffix}
        </button>
      ))}
    </div>
  );
}

// =====================================================================
function Toggle({ on, label, onClick, disabled, sub }: { on: boolean; label: string; onClick: () => void; disabled?: boolean; sub?: string }) {
  return (
    <button className={`ptoggle ${on ? 'on' : ''}`} onClick={onClick} disabled={disabled} aria-pressed={on}>
      <span className="pt-led" />
      <span>
        <span className="pt-label">{label}</span>
        {sub && <span className="pt-sub">{sub}</span>}
      </span>
    </button>
  );
}

function PlantPanel({ s, onSet, onEvent }: { s: Session; onSet: (p: Partial<Session['plant']>) => void; onEvent: (k: 'rcd-taste' | 'funktion') => void }) {
  const p = s.plant;
  return (
    <div className="card plant-card">
      <h2>Anlage: Schaltschrank Achsenmodell</h2>
      <div className={`power-state ${p.plugged ? 'live' : 'dead'}`}>{p.plugged ? '⚡ Unter Spannung' : '✓ Freigeschaltet (Stecker gezogen)'}</div>
      <div className="ptoggles">
        <Toggle on={p.plugged} label="CEE-Stecker -XD0 gesteckt" sub="Einspeisung 3/N/PE 400 V" onClick={() => onSet({ plugged: !p.plugged })} />
        <Toggle on={p.secured} label="Gegen Wiedereinstecken gesichert" sub="Stecker in Sichtweite / abgedeckt" onClick={() => onSet({ secured: !p.secured })} disabled={p.plugged} />
        <Toggle on={p.qb1} label="Hauptschalter -QB1 EIN" onClick={() => onSet({ qb1: !p.qb1 })} />
        <Toggle on={p.rcd} label={p.rcd ? 'RCD -FB1 eingeschaltet' : 'RCD -FB1 aus/ausgelöst'} sub="10 mA Typ A, Steckdose -XD11" onClick={() => onSet({ rcd: !p.rcd })} />
        <Toggle on={p.psuDisconnected} label="Netzteil -TB1/SPS abgeklemmt" sub="für die Isolationsmessung" onClick={() => onSet({ psuDisconnected: !p.psuDisconnected })} />
        <Toggle on={p.pelvOpen} label="Trennklemme -X_PELV geöffnet" sub="trennt 0 V (M) von PE" onClick={() => onSet({ pelvOpen: !p.pelvOpen })} />
      </div>
      <h3>Erprobung</h3>
      <div className="btn-row">
        <button className="btn" onClick={() => onEvent('rcd-taste')}>
          RCD-Prüftaste „T“ drücken
        </button>
        <button className="btn" onClick={() => onEvent('funktion')}>
          Funktionsprüfung der Anlage
        </button>
      </div>
      {s.events.length > 0 && (
        <p className="muted small">
          Erledigt: {s.events.map((e) => (e.kind === 'rcd-taste' ? 'RCD-Prüftaste (RCD hat ausgelöst)' : 'Funktionsprüfung')).join(', ')}
        </p>
      )}
    </div>
  );
}

function PlantMini({ s, onOpen }: { s: Session; onOpen: () => void }) {
  const p = s.plant;
  return (
    <button className="card plant-mini" onClick={onOpen}>
      <span className={`power-state small ${p.plugged ? 'live' : 'dead'}`}>{p.plugged ? '⚡ Spannung' : '✓ freigeschaltet'}</span>
      <span className="muted small">
        QB1 {p.qb1 ? 'EIN' : 'AUS'} · RCD {p.rcd ? 'ein' : 'aus'} · Netzteil {p.psuDisconnected ? 'ab' : 'dran'} · X_PELV {p.pelvOpen ? 'offen' : 'zu'}
      </span>
      <span className="chev">›</span>
    </button>
  );
}

// =====================================================================
function Steps({ guided, okIds, log }: { guided: boolean; okIds: Set<string>; log: Measurement[] }) {
  return (
    <div className="card">
      {guided && (
        <>
          <h2>Ablauf</h2>
          <ol className="steps">
            {GUIDE.map((g, i) => {
              const done = g.done(okIds);
              const firstOpen = GUIDE.findIndex((x) => !x.done(okIds));
              return (
                <li key={i} className={`${done ? 'done' : ''} ${i === firstOpen ? 'current' : ''}`}>
                  <span className="step-n">{done ? '✓' : i + 1}</span>
                  <div>
                    <div className="step-title">{g.title}</div>
                    {(i === firstOpen || !done) && <div className="muted small">{g.text}</div>}
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}
      <h2>Messwertspeicher</h2>
      {log.length === 0 ? (
        <p className="muted small">Noch keine Messungen.</p>
      ) : (
        <table className="memtable">
          <tbody>
            {[...log].reverse().map((m) => (
              <tr key={m.n}>
                <td className="mono muted">{m.n}</td>
                <td className="mono">{m.mode}</td>
                <td>{m.label}</td>
                <td className="mono">{m.text}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

// =====================================================================
function VerdictSel({ v, onChange }: { v: Verdict; onChange: (v: Verdict) => void }) {
  return (
    <span className="verdict">
      <button className={v === 'io' ? 'io' : ''} onClick={() => onChange(v === 'io' ? '' : 'io')} aria-pressed={v === 'io'}>
        i. O.
      </button>
      <button className={v === 'nio' ? 'nio' : ''} onClick={() => onChange(v === 'nio' ? '' : 'nio')} aria-pressed={v === 'nio'}>
        n. i. O.
      </button>
    </span>
  );
}

function ProtocolForm({ pr, setPr, onFinish, result, scn }: { pr: Protocol; setPr: (f: (p: Protocol) => Protocol) => void; onFinish: () => void; result: CheckItem[] | null; scn: Session['scenario'] }) {
  const edit = (f: (p: Protocol) => void) =>
    setPr((old) => {
      const p = structuredClone(old);
      f(p);
      return p;
    });
  const sc = result ? score(result) : null;
  return (
    <div className="card protocol">
      <h2>Prüfprotokoll nach DIN VDE 0100-600</h2>
      <p className="muted small">Aufgebaut wie das Protokoll in euren Unterlagen. Messwerte übernimmst du mit „→ ins Protokoll“, rechnen und bewerten musst du selbst.</p>

      <h3>Besichtigung</h3>
      {SICHT_ITEMS.map((x) => (
        <div key={x} className="prow">
          <span>{x}</span>
          <VerdictSel v={pr.sicht[x]!} onChange={(v) => edit((p) => (p.sicht[x] = v))} />
        </div>
      ))}

      <h3>Durchgängigkeit des Schutzleiters</h3>
      <p className="muted small">
        Berechnung: R = Länge · R′ + Klemmstellen · 15 mΩ. R′ bei 1,5 mm² = {String(R_PER_M['1,5']).replace('.', ',')} mΩ/m. Werte in mΩ.
      </p>
      <div className="pe-list">
        {PE_POINTS.map((pt) => (
          <div key={pt.id} className="pe-row">
            <div className="pe-name">
              <b>{pt.label}</b>
              <span className="muted small" title={pt.clampText}>
                {String(pt.length).replace('.', ',')} m · {pt.section} mm² · {pt.clamps} Klemmstellen
              </span>
            </div>
            <div className="pe-vals">
              <label>
                <span className="muted small">berechnet</span>
                <input inputMode="decimal" value={pr.pe[pt.id]!.calc} onChange={(e) => edit((p) => (p.pe[pt.id]!.calc = e.target.value))} placeholder="mΩ" aria-label={`berechnet ${pt.label}`} />
              </label>
              <label>
                <span className="muted small">gemessen</span>
                <span className="mono">{pr.pe[pt.id]!.measured ? `${pr.pe[pt.id]!.measured}${/\d$/.test(pr.pe[pt.id]!.measured) ? ' mΩ' : ''}` : '–'}</span>
              </label>
              <VerdictSel v={pr.pe[pt.id]!.verdict} onChange={(v) => edit((p) => (p.pe[pt.id]!.verdict = v))} />
            </div>
          </div>
        ))}
      </div>

      <h3>Isolationswiderstand (Grenzwert ≥ 1 MΩ bei 500 V)</h3>
      {ISO_TARGETS.map((t) => (
        <div key={t.id} className="prow">
          <span>
            {t.label} {t.id === 'PELV' && <span className="chip">Bonus</span>}
          </span>
          <span className="mono">{pr.iso[t.id].measured ? `${pr.iso[t.id].measured} MΩ` : '–'}</span>
          <VerdictSel v={pr.iso[t.id].verdict} onChange={(v) => edit((p) => (p.iso[t.id].verdict = v))} />
        </div>
      ))}

      <h3>RCD -FB1</h3>
      <div className="prow">
        <span>Berührungsspannung UIΔN</span>
        <span className="mono">{pr.rcd.ub ? `${pr.rcd.ub} V` : '–'}</span>
      </div>
      <div className="prow">
        <span>Auslösezeit tA</span>
        <span className="mono">{pr.rcd.ta ? `${pr.rcd.ta}${/\d$/.test(pr.rcd.ta) ? ' ms' : ''}` : '–'}</span>
      </div>
      <div className="prow">
        <span>Auslösestrom IF (Bonus)</span>
        <span className="mono">{pr.rcd.iF ? `${pr.rcd.iF}${/\d$/.test(pr.rcd.iF) ? ' mA' : ''}` : '–'}</span>
      </div>
      <div className="prow">
        <span>Bewertung RCD</span>
        <VerdictSel v={pr.rcd.verdict} onChange={(v) => edit((p) => (p.rcd.verdict = v))} />
      </div>

      <h3>Drehfeld (CEE-Steckdose -XD13)</h3>
      <div className="prow">
        <span className="mono">{pr.drehfeld.result || '–'}</span>
        <VerdictSel v={pr.drehfeld.verdict} onChange={(v) => edit((p) => (p.drehfeld.verdict = v))} />
      </div>

      <h3>Erprobung</h3>
      <div className="prow">
        <span>Funktion der Anlage</span>
        <VerdictSel v={pr.erprobung.funktion} onChange={(v) => edit((p) => (p.erprobung.funktion = v))} />
      </div>
      <div className="prow">
        <span>Funktion RCD (Prüftaste)</span>
        <VerdictSel v={pr.erprobung.rcdTaste} onChange={(v) => edit((p) => (p.erprobung.rcdTaste = v))} />
      </div>

      <h3>Abschluss</h3>
      <label className="pfield">
        <span>Verwendetes Messgerät (Fabrikat, Typ)</span>
        <input value={pr.geraet} onChange={(e) => edit((p) => (p.geraet = e.target.value))} placeholder="z. B. Gossen Metrawatt PROFITEST …" />
      </label>
      <div className="prow">
        <span>Prüfergebnis</span>
        <span className="verdict">
          <button className={pr.ergebnis === 'maengelfrei' ? 'io' : ''} onClick={() => edit((p) => (p.ergebnis = 'maengelfrei'))}>
            keine Mängel
          </button>
          <button className={pr.ergebnis === 'maengel' ? 'nio' : ''} onClick={() => edit((p) => (p.ergebnis = 'maengel'))}>
            Mängel
          </button>
        </span>
      </div>
      <label className="pfield">
        <span>Mängel / Bemerkungen</span>
        <textarea rows={2} value={pr.maengel} onChange={(e) => edit((p) => (p.maengel = e.target.value))} />
      </label>
      <button className="btn primary wide" onClick={onFinish}>
        Prüfung abschließen & bewerten
      </button>

      {result && sc && (
        <div id="vde-result" className="vde-result">
          <div className={`check-summary ${sc.passed ? 'ok' : 'bad'}`}>
            {sc.passed ? '🎉 Prüfung bestanden!' : `${sc.ok} von ${sc.total} Punkten erfüllt`}
            {sc.bonus > 0 && <span className="small"> · {sc.bonus} Bonus</span>}
          </div>
          {sc.passed && scn.fault.kind !== 'none' && (
            <div className="callout tip">
              <div className="callout-title">Der Fehler</div>
              {scn.solution}
            </div>
          )}
          <FailList items={result.filter((i) => !i.ok)} />
          <details>
            <summary className="small">Erledigte Punkte anzeigen</summary>
            <ul className="check-list">
              {result
                .filter((i) => i.ok)
                .map((i) => (
                  <li key={i.id} className="ok">
                    <span className="ci">✓</span>
                    <div className="cn">
                      {i.group}: {i.text}
                    </div>
                  </li>
                ))}
            </ul>
          </details>
          {!sc.passed && <p className="muted small">Du kannst weiter messen und das Protokoll ergänzen – dann nochmal bewerten.</p>}
        </div>
      )}
      <p className="muted small">
        Formelhilfe: z. B. {PE_POINTS[3]!.label}: {PE_POINTS[3]!.length} m · {R_PER_M['1,5']} mΩ/m + {PE_POINTS[3]!.clamps} · 15 mΩ = {calcPe(PE_POINTS[3]!).toFixed(1).replace('.', ',')} mΩ (Beispiel aus den Unterlagen)
      </p>
    </div>
  );
}

export type { Mode };

function FailList({ items }: { items: CheckItem[] }) {
  const [all, setAll] = useState(false);
  const groups = [...new Set(items.map((i) => i.group))];
  let shown = 0;
  const limit = all ? Infinity : 8;
  return (
    <div className="fail-list">
      {groups.map((g) => {
        const list = items.filter((i) => i.group === g);
        const visible = list.filter(() => shown++ < limit);
        if (visible.length === 0) return null;
        return (
          <div key={g}>
            <h4>
              {g} <span className="muted small">({list.length} offen)</span>
            </h4>
            <ul className="check-list">
              {visible.map((i) => (
                <li key={i.id} className="bad">
                  <span className="ci">{i.bonus ? '☆' : '✗'}</span>
                  <div>
                    <div className="cn">{i.text}</div>
                    {i.hint && <div className="ch">💡 {i.hint}</div>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {!all && items.length > 8 && (
        <button className="btn ghost small" onClick={() => setAll(true)}>
          Alle {items.length} offenen Punkte anzeigen
        </button>
      )}
    </div>
  );
}
