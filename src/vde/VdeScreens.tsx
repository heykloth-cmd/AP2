import { useEffect, useMemo, useState } from 'react';
import { CHAPTERS } from '../content/lessons';
import { href } from '../router';
import { NotFound } from '../screens/Learn';
import { addXp, getProgress, update, useProgress } from '../state/progress';
import { celebrate } from '../ui/Celebrate';
import { Markdown } from '../ui/Markdown';
import { AccessoryView, CabinetView } from './Cabinet';
import { DeviceView } from './Device';
import { emptyProtocol, evaluate, GUIDE, guideDone, newSession, pressIdn, pressStart, SCENARIOS, score, storeToProtocol, type CheckItem, type Measurement, type Protocol, type Session } from './model';
import { ProtocolView } from './ProtocolView';

// =====================================================================
export function VdeHub() {
  const p = useProgress();
  const ch = CHAPTERS.find((c) => c.id === 'k11');
  return (
    <div className="page">
      <h1>Inbetriebnahme nach DIN VDE 0100-600</h1>
      <p className="lead">
        Prüfen wie in der Prüfung: euer Schaltschrank mit allen Messpunkten aus dem betrieblichen Protokoll, ein Prüfgerät nach dem Vorbild des <b>PROFITEST MXTRA</b> (Drehschalter, Softkeys, ON/START, IΔN-Taste) und eure Zubehörteile: 3-polige Messspitzen und Prüfstecker für die Steckdose.
      </p>
      <div className="callout pcworx">
        <div className="callout-title">Gut zu wissen</div>
        <Markdown
          text={`- Messpunkte, Grenzwerte und Reihenfolge stammen aus eurem **Inbetriebnahme-/Messprotokoll**. Die Messwerte sind Übungswerte.
- Die Bedienung des Prüfgeräts ist nach deinen Fotos und der Bedienungsanleitung der Serie PROFITEST MASTER (Ausgabe 2023) nachgebaut. Drehschalter ringsum: **SETUP, IΔN, IF, ZL-PE, ZL-N, RE, RLO, RISO, U, SENSOR, EXTRA, AUTO**.
- Am Prüfstecker: **▼** = START, **~** = IΔN-Taste. Bei IΔN und IF misst ▼ zuerst die Berührungsspannung, dann löst ~ den RCD aus.
- Menüs und Texte im Display sind vereinfacht. Im Zweifel gilt euer Gerät bzw. die Bedienungsanleitung.`}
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
type Tab = 'geraet' | 'schrank' | 'protokoll' | 'ablauf';

function useWide() {
  const q = '(min-width: 1100px)';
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
  const scn = SCENARIOS.find((x) => x.id === id);
  const wide = useWide();
  const [s, setS] = useState<Session | null>(() => (scn ? newSession(scn) : null));
  const [pr, setPrState] = useState<Protocol>(emptyProtocol);
  const [tick, setTick] = useState(0);
  const [msg, setMsg] = useState<string>();
  const [tab, setTab] = useState<Tab>('geraet');
  const [rightTab, setRightTab] = useState<'protokoll' | 'ablauf'>('ablauf');
  const [result, setResult] = useState<CheckItem[] | null>(null);
  const live = useMemo(() => (s ? evaluate(s, pr) : []), [s, pr, tick]);
  if (!scn || !s) return <NotFound />;

  const refresh = () => setTick((x) => x + 1);
  const setPr = (f: (p: Protocol) => void) =>
    setPrState((old) => {
      const p = structuredClone(old);
      f(p);
      return p;
    });
  const lastMeasurement = (): Measurement | undefined => (s.last?.m && s.last.pos === s.dev.pos ? s.last.m : undefined);
  const store = (): string => {
    const m = lastMeasurement();
    if (!m) return 'Kein Messwert zum Speichern – erst messen (ON/START).';
    const copy = structuredClone(pr);
    const r = storeToProtocol(m, copy);
    if (r.ok) setPrState(copy);
    return r.text;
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
    setTimeout(() => document.getElementById('vde-result')?.scrollIntoView({ behavior: 'smooth' }), 60);
  };
  const restart = () => {
    if (!confirm('Prüfung neu beginnen? Messwerte und Protokoll werden gelöscht.')) return;
    setS(newSession(scn));
    setPrState(emptyProtocol());
    setResult(null);
    setMsg(undefined);
  };

  const device = <DeviceView s={s} onChange={refresh} onStore={store} />;
  const notice = msg ? (
    <div className="callout warn vde-notice" role="status">
      {msg}
      <button className="btn ghost small" onClick={() => setMsg(undefined)} aria-label="Hinweis schließen">
        ✕
      </button>
    </div>
  ) : null;
  const probeStart = () => {
    if (!s.dev.on) {
      setMsg('Einschalten geht nur mit ON/START am Gerät, nicht am Prüfstecker.');
      return;
    }
    pressStart(s);
    refresh();
  };
  const probeIdn = () => {
    if (!s.dev.on) {
      setMsg('Das Prüfgerät ist aus – erst mit ON/START am Gerät einschalten.');
      return;
    }
    pressIdn(s);
    refresh();
  };
  const accessory = <AccessoryView s={s} onChange={refresh} onMsg={setMsg} onStart={probeStart} onIdn={probeIdn} />;
  const cabinet = <CabinetView s={s} onChange={refresh} onMsg={setMsg} />;
  const protocol = <ProtocolView pr={pr} setPr={setPr} onFinish={finish} result={result} scenario={scn} />;
  const ablauf = <Ablauf guided={scn.guided} items={live} log={s.log} />;

  return (
    <div className="page wide-page vde">
      <div className="crumbs">
        <a href={href('vde')}>‹ Inbetriebnahme nach VDE 0100-600</a>
      </div>
      <div className="row-between">
        <h1>{scn.title}</h1>
        <button className="btn ghost small" onClick={restart}>
          ↺ Neu beginnen
        </button>
      </div>
      <p className="muted">{scn.guided ? 'Folge dem Ablauf. Grüne Haken zeigen, was schon richtig erledigt ist.' : 'Prüfe die Anlage vollständig nach eurem Protokoll und dokumentiere alles. Findest du den Fehler?'}</p>
      {wide ? (
        <div className="vde-grid3">
          <div className="vde-col">
            {device}
            {notice}
            {accessory}
          </div>
          <div className="vde-col">{cabinet}</div>
          <div className="vde-col">
            <div className="seg">
              <button className={rightTab === 'ablauf' ? 'active' : ''} onClick={() => setRightTab('ablauf')}>
                {scn.guided ? 'Ablauf' : 'Messwerte'}
              </button>
              <button className={rightTab === 'protokoll' ? 'active' : ''} onClick={() => setRightTab('protokoll')}>
                Protokoll
              </button>
            </div>
            {rightTab === 'ablauf' ? ablauf : protocol}
          </div>
        </div>
      ) : (
        <>
          <div className="seg wb-views" role="tablist">
            {(
              [
                ['geraet', 'Gerät'],
                ['schrank', 'Schrank'],
                ['protokoll', 'Protokoll'],
                ['ablauf', scn.guided ? 'Ablauf' : 'Werte'],
              ] as [Tab, string][]
            ).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>
                {l}
              </button>
            ))}
          </div>
          {notice}
          {tab === 'geraet' && (
            <>
              {device}
              {accessory}
            </>
          )}
          {tab === 'schrank' && cabinet}
          {tab === 'protokoll' && protocol}
          {tab === 'ablauf' && ablauf}
        </>
      )}
    </div>
  );
}

function Ablauf({ guided, items, log }: { guided: boolean; items: CheckItem[]; log: Measurement[] }) {
  const firstOpen = GUIDE.findIndex((g) => !guideDone(g, items));
  return (
    <div className="card">
      {guided && (
        <>
          <h2>Ablauf nach eurem Protokoll</h2>
          <ol className="steps">
            {GUIDE.map((g, i) => {
              const done = guideDone(g, items);
              return (
                <li key={i} className={`${done ? 'done' : ''} ${i === firstOpen ? 'current' : ''}`}>
                  <span className="step-n">{done ? '✓' : i + 1}</span>
                  <div>
                    <div className="step-title">{g.title}</div>
                    {!done && <div className="muted small">{g.text}</div>}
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
            {[...log].reverse().slice(0, 40).map((m) => (
              <tr key={m.n}>
                <td className="mono muted">{m.n}</td>
                <td className="mono">{m.kind}</td>
                <td>{m.a && m.b ? `${m.a} ↔ ${m.b}` : ''}</td>
                <td className="mono">{m.text}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
