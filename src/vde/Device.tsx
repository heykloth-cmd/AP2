/**
 * Prüfgerät im Stil des PROFITEST MXTRA, Bedienung nach der Bedienungsanleitung der Serie PROFITEST MASTER:
 * LEDs oben, Tasten links (ESC, MEM, HELP, ON/START ▼, IΔN), Softkeys rechts,
 * Funktionsdrehschalter als Walze an der Seite.
 */
import { useState } from 'react';
import { cyclePol, DIAL, de, idle, pressIdn, pressStart, toggleRoffset, type DialPos, type Device, type Leds, type Result, type Session } from './model';

type MenuId = 'rcd' | 'form' | 'formOnly' | 'limits' | 'fuse' | 'zlimit' | 'rlolimit' | 'isou' | 'isolimit';

interface Soft {
  lines: string[];
  active?: number;
  menu?: MenuId;
  act?: () => void;
}

const HELP: Partial<Record<DialPos, string>> = {
  'IΔN':
    'Messung von UIΔN und RE mit ⅓ IΔN, ohne den RCD auszulösen: START (▼). Danach den RCD auslösen: IΔN (am Prüfstecker ~). Vorher einstellen: Nennfehlerstrom und Typ des eingebauten RCD (10 mA, Typ A), 1×IΔN, Sinus. Anschluss: Schuko-Einsatz in -XD11.',
  IF: 'Messung des Auslösestroms mit steigendem Prüfstrom. Auslösegrenzen: 50 % IΔN < IΔ < IΔN. UIΔ-Messung: START (▼). IΔ-Messung: IΔN (~). Anschluss: Schuko-Einsatz in -XD11.',
  'ZL-N':
    'Netzimpedanz L–N und Kurzschlussstrom IK. Softkey Anschluss auf Schuko, Prüfstecker in -XD11. Vorgeschaltete Sicherung einstellen (-FC1: B 10 A). Messung: START (▼). Löst keinen RCD aus. IΔN (~) würde hier ZOFFSET messen – nur für Verlängerungsleitungen.',
  'ZL-PE': 'Schleifenimpedanz L–PE. Achtung: Der Messstrom fließt über den Schutzleiter und löst einen 10-mA-RCD aus.',
  U: '1-Phasen-Messung: Softkey Anschluss „Schuko“ (UL-N, UL-PE, UN-PE an der Steckdose) oder „2-Pol“ (Spannung zwischen den Messspitzen, AC und DC). U3~: 3-Pol-Adapter (2-Pol-Adapter + Messleitung), L1-L2-L3 im Uhrzeigersinn ab der PE-Buchse – zeigt die Außenleiterspannungen und das Drehfeld. Gefordert ist ein Rechtsdrehfeld.',
  RLO: 'Niederohmmessung an Schutz- und Potenzialausgleichsleitern – nur spannungsfrei und nur mit dem 2-Pol-Adapter. Die eigenen Messleitungen gleicht das Gerät selbst aus. Für eine Verlängerungsleitung: ROFFSET auf ON, Leitungsende mit Spitze 2 kurzschließen, IΔN (~), Warnhinweis mit IΔN (~) bestätigen. Zum Messen erst die Spitzen aufsetzen, dann START (▼).',
  RISO: 'Nur spannungsfrei! Prüfspannung wählen (500 V für 230/400 V, 250 V für PELV). Vor der Messreihe die Spitzen kurzschließen: Anzeige < 1 kΩ? Messung: START (▼). Kontakt nicht unterbrechen, bis die Messstelle entladen ist (U < 10 V).',
};

/** Zusatzseite der Hilfe nach einer Messung (wie am Gerät: Leitungslängen bzw. Sicherungstabelle) */
function helpExtra(s: Session): string | null {
  const m = s.last?.pos === s.dev.pos ? s.last.m : undefined;
  if (!m) return null;
  if (m.kind === 'RLO' && isFinite(m.value ?? NaN) && (m.value ?? 0) > 0) {
    const r = m.value!;
    const list = [1.5, 2.5, 4, 6, 10, 16].map((a) => `${de(a, a % 1 ? 1 : 0)} mm² ≈ ${de(r * 56 * a, 1)} m`);
    return `Leitungslängen (Kupfer) für ${de(r, 2)} Ω: ${list.join(' · ')}`;
  }
  if (m.kind === 'ZLN') {
    const ik = Number(m.extra.ik);
    const f = s.dev.zLimit === '2/3 Z' ? 1.5 : s.dev.zLimit === '3/4 Z' ? 4 / 3 : 1;
    const sizes = [6, 10, 13, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125];
    const max = (k: number) => sizes.filter((n) => n * k * f <= ik).pop();
    return `Zulässige Leitungsschutzschalter bei IK = ${ik} A (IK: ${s.dev.zLimit}): Typ B bis ${max(5) ?? '–'} A · Typ C bis ${max(10) ?? '–'} A`;
  }
  return null;
}

function softkeys(s: Session, set: (p: Partial<Device>) => void, store: () => void, run: (f: (s: Session) => unknown) => void): (Soft | null)[] {
  const d = s.dev;
  const save: Soft = { lines: ['→ MEM'], act: store };
  const conn = (key: 'uConn' | 'zConn'): Soft => ({
    lines: ['⊏⊐ Schuko', '2-Pol'],
    active: d[key] === 'schuko' ? 0 : 1,
    act: () => set(key === 'uConn' ? { uConn: d.uConn === 'schuko' ? '2pol' : 'schuko' } : { zConn: d.zConn === 'schuko' ? '2pol' : 'schuko' }),
  });
  switch (d.pos) {
    case 'IΔN':
      return [
        { lines: [`${d.rcdIn}mA`, `RCD ${d.rcdType}`], menu: 'rcd' },
        { lines: [`${d.factor}×IΔN`, `${d.form} ${d.netz}`], menu: 'form' },
        { lines: ['Limits', `UL<${d.ul}V`], menu: 'limits' },
        null,
        save,
      ];
    case 'IF':
      return [
        { lines: [`${d.rcdIn}mA`, `RCD ${d.rcdType}`], menu: 'rcd' },
        { lines: [d.form, d.netz], menu: 'formOnly' },
        { lines: ['Limits', `UL<${d.ul}V`], menu: 'limits' },
        null,
        save,
      ];
    case 'ZL-N':
    case 'ZL-PE':
      return [
        { lines: [`${d.fuseIn}A`, `Typ: ${d.fuseChar}`, `${d.section}mm²`], menu: 'fuse' },
        conn('zConn'),
        { lines: ['LIMITS', `IK: ${d.zLimit}`], menu: 'zlimit' },
        { lines: ['UN/fN', 'AUTO'] },
        save,
      ];
    case 'U':
      return [
        { lines: ['UL-N-PE', 'U3~'], active: d.uMode === 'U3~' ? 1 : 0, act: () => set({ uMode: d.uMode === 'U3~' ? 'UL-N-PE' : 'U3~' }) },
        d.uMode === 'U3~' ? null : conn('uConn'),
        null,
        { lines: ['UN/fN', 'AUTO'] },
        save,
      ];
    case 'RLO':
      return [
        { lines: ['TYP', `${d.pol}→PE`], act: () => run(cyclePol) },
        { lines: ['Limits', `<${de(d.rloLimit, 2)}Ω`], menu: 'rlolimit' },
        { lines: ['ROFFSET', 'ON', 'OFF'], active: d.roffOn ? 1 : 2, act: () => run(toggleRoffset) },
        null,
        save,
      ];
    case 'RISO':
      return [
        { lines: [`${d.isoU}V`, `UISO ${d.isoRamp ? '◢' : '⌐'}`], menu: 'isou' },
        null,
        { lines: ['Limits', `>${de(d.isoLimit, d.isoLimit >= 10 ? 1 : 2)}MΩ`], menu: 'isolimit' },
        null,
        save,
      ];
    default:
      return [null, null, null, null, null];
  }
}

function MenuView({ id, d, set, close }: { id: MenuId; d: Device; set: (p: Partial<Device>) => void; close: () => void }) {
  const Opt = <T extends string | number>({ label, value, cur, onPick, disabled }: { label: string; value: T; cur: T; onPick: (v: T) => void; disabled?: boolean }) => (
    <button className={`lcd-opt ${value === cur ? 'on' : ''}`} onClick={() => onPick(value)} disabled={disabled}>
      {label}
    </button>
  );
  const group = (title: string, children: React.ReactNode) => (
    <div className="lcd-menu-group">
      <div className="lcd-menu-title">{title}</div>
      <div className="lcd-opts">{children}</div>
    </div>
  );
  return (
    <div className="lcd-menu">
      {id === 'rcd' && (
        <>
          {group('Nennfehlerstrom IΔN', [10, 30, 100, 300, 500].map((v) => <Opt key={v} label={`${v} mA`} value={v} cur={d.rcdIn} onPick={(x) => set({ rcdIn: x })} />))}
          {group(
            'Typ',
            (['AC', 'A', 'F', 'B'] as const).map((v) => <Opt key={v} label={v} value={v} cur={d.rcdType} onPick={(x) => set(x !== 'B' && d.form === '=' ? { rcdType: x, form: '~' } : { rcdType: x })} />),
          )}
          {group('Nennstrom IN', [16, 25, 40, 63].map((v) => <Opt key={v} label={`${v} A`} value={v} cur={d.rcdNenn} onPick={(x) => set({ rcdNenn: x })} />))}
        </>
      )}
      {(id === 'form' || id === 'formOnly') && (
        <>
          {id === 'form' && group('Prüfstrom', ([1, 2, 5] as const).map((v) => <Opt key={v} label={`${v}×IΔN`} value={v} cur={d.factor} onPick={(x) => set({ factor: x })} />))}
          {group(
            'Wellenform',
            (['~', '⏜', '='] as const).map((v) => (
              <Opt key={v} label={v === '~' ? '~ Sinus' : v === '⏜' ? '⏜ Halbwelle' : '= Gleichstrom'} value={v} cur={d.form} disabled={v === '=' && d.rcdType !== 'B'} onPick={(x) => set({ form: x })} />
            )),
          )}
          {group('Netzform', (['TN/TT', 'IT'] as const).map((v) => <Opt key={v} label={v} value={v} cur={d.netz} onPick={(x) => set({ netz: x })} />))}
        </>
      )}
      {id === 'limits' && group('Berührungsspannung UL', ([25, 50, 65] as const).map((v) => <Opt key={v} label={`< ${v} V`} value={v} cur={d.ul} onPick={(x) => set({ ul: x })} />))}
      {id === 'fuse' && (
        <>
          {group('Nennstrom', [6, 10, 13, 16, 20].map((v) => <Opt key={v} label={`${v} A`} value={v} cur={d.fuseIn} onPick={(x) => set({ fuseIn: x })} />))}
          {group('Charakteristik', (['B', 'C'] as const).map((v) => <Opt key={v} label={v} value={v} cur={d.fuseChar} onPick={(x) => set({ fuseChar: x })} />))}
          {group('Querschnitt', ['1,5', '2,5'].map((v) => <Opt key={v} label={`${v} mm²`} value={v} cur={d.section} onPick={(x) => set({ section: x })} />))}
        </>
      )}
      {id === 'zlimit' && group('Bewertung IK', (['Ia', '2/3 Z', '3/4 Z'] as const).map((v) => <Opt key={v} label={`IK: ${v}`} value={v} cur={d.zLimit} onPick={(x) => set({ zLimit: x })} />))}
      {id === 'rlolimit' && group('Grenzwert RLO', [0.1, 0.2, 0.3, 0.5, 1, 9.99].map((v) => <Opt key={v} label={`< ${de(v, 2)} Ω`} value={v} cur={d.rloLimit} onPick={(x) => set({ rloLimit: x })} />))}
      {id === 'isou' && (
        <>
          {group('Prüfspannung UN', ([15, 50, 100, 250, 325, 500, 1000] as const).map((v) => <Opt key={v} label={`${v} V`} value={v} cur={d.isoU} onPick={(x) => set({ isoU: x })} />))}
          {group(
            'Spannungsform',
            (['konstant', 'rampe'] as const).map((v) => (
              <Opt key={v} label={v === 'konstant' ? '⌐ konstant' : '◢ Rampe'} value={v} cur={d.isoRamp ? 'rampe' : 'konstant'} onPick={(x) => set({ isoRamp: x === 'rampe' })} />
            )),
          )}
        </>
      )}
      {id === 'isolimit' && group('Grenzwert RISO', [0.5, 1, 2, 5, 10].map((v) => <Opt key={v} label={`> ${de(v, v >= 10 ? 1 : 2)} MΩ`} value={v} cur={d.isoLimit} onPick={(x) => set({ isoLimit: x })} />))}
      <button className="lcd-ok" onClick={close}>
        ✓ OK
      </button>
    </div>
  );
}

export function DeviceView({ s, onChange, onStore }: { s: Session; onChange: () => void; onStore: () => string }) {
  const d = s.dev;
  const [menu, setMenu] = useState<MenuId | null>(null);
  const [help, setHelp] = useState(false);
  const [flash, setFlash] = useState<string>();

  const close = () => {
    setMenu(null);
    setHelp(false);
  };
  const set = (p: Partial<Device>) => {
    Object.assign(d, p);
    // geänderte Einstellungen: der Messablauf beginnt neu
    d.armed = false;
    d.offsetPrompt = false;
    if (p.pos !== undefined) {
      s.last = null;
      close();
    }
    onChange();
  };
  const run = (f: (s: Session) => unknown) => {
    close();
    f(s);
    onChange();
  };
  const store = () => {
    setFlash(onStore());
    setTimeout(() => setFlash(undefined), 2600);
  };
  const esc = () => {
    if (menu || help) return close();
    if (!d.on) return;
    if (d.offsetPrompt) {
      d.offsetPrompt = false;
      s.last = { ...idle(s), msg: 'Offsetmessung abgebrochen.', level: 'warn' };
    } else {
      s.last = null;
      d.armed = false;
    }
    onChange();
  };
  const off = () => {
    d.on = false;
    d.armed = false;
    d.offsetPrompt = false;
    s.last = null;
    close();
    onChange();
  };

  const res: Result = d.on ? (s.last && s.last.pos === d.pos ? s.last : idle(s)) : idle(s);
  const keys = d.on ? softkeys(s, set, store, run) : [null, null, null, null, null];
  const leds: Leds = d.on ? res.leds : { mains: 'off', ulrl: false, rcd: false };
  const idx = DIAL.findIndex((x) => x.id === d.pos);
  const rot = (dir: number) => set({ pos: DIAL[(idx + dir + DIAL.length) % DIAL.length]!.id });
  const box = keys[0];
  const extra = help ? helpExtra(s) : null;

  return (
    <div className="mx">
      <div className="mx-body">
        <div className="mx-leds">
          <span className={`mx-led ${leds.mains}`} />
          <span>MAINS·NETZ</span>
          <span className="mx-sep">
            U<sub>L</sub>|R<sub>L</sub>
          </span>
          <span className={`mx-led ${leds.ulrl ? 'red' : 'off'}`} />
          <span className={`mx-led ${leds.rcd ? 'red' : 'off'}`} />
          <span>RCD·FI</span>
        </div>
        <div className="mx-main">
          <div className="mx-left">
            <button className="mx-key" onClick={esc}>
              ESC
            </button>
            <button className="mx-key" onClick={() => d.on && store()}>
              MEM
            </button>
            <button className="mx-key" onClick={() => d.on && setHelp(!help)}>
              HELP
            </button>
            <button className="mx-key start" onClick={() => run(pressStart)} aria-label="ON/START">
              <span>ON</span>
              <span>START ▼</span>
            </button>
            <button className="mx-key idn" onClick={() => d.on && run(pressIdn)} aria-label="IΔN-Taste">
              IΔN ⓘ
            </button>
          </div>

          <div className={`mx-lcd ${d.on ? '' : 'dark'}`} aria-live="polite">
            {d.on && (
              <>
                <div className="lcd-head">
                  <span className="lcd-ico">{s.plant.plugTester ? '⊏⊐ Schuko' : s.plant.adapter ? '3-Pol' : s.plant.tipA || s.plant.tipB ? '2-Pol' : '—'}</span>
                  <span className="lcd-pln">
                    PE
                    <br />L N
                  </span>
                  <span className="lcd-bat">
                    BAT ▭
                    <br />
                    MEM ▭
                  </span>
                </div>
                {help ? (
                  <div className="lcd-help">
                    <b>HELP – {DIAL[idx]!.label}</b>
                    <p>{HELP[d.pos] ?? 'Für diese Stellung gibt es in eurem Protokoll keine Messung.'}</p>
                    {extra && (
                      <p>
                        <b>Nach der Messung:</b> {extra}
                      </p>
                    )}
                  </div>
                ) : menu ? (
                  <MenuView id={menu} d={d} set={set} close={() => setMenu(null)} />
                ) : (
                  <>
                    {res.rows.map((r, i) => (
                      <div key={i} className={`lcd-row ${r.bad ? 'bad' : ''}`}>
                        <div className="lcd-row-top">
                          <span className="lcd-label">{r.label}</span>
                          {r.limit && <span className="lcd-limit">{r.limit}</span>}
                        </div>
                        <div className="lcd-val">
                          {r.value} <span className="lcd-unit">{r.unit}</span>
                        </div>
                      </div>
                    ))}
                    {res.line && <div className="lcd-line">{res.line}</div>}
                    {res.msg && <div className={`lcd-msg ${res.level ?? ''}`}>{res.msg}</div>}
                    {res.bottom && <div className="lcd-bottom">{res.bottom}</div>}
                  </>
                )}
                {d.pos === 'RLO' && d.offsetPrompt && !help && !menu && (
                  <div className="lcd-popup" role="alert">
                    <div className="lcd-popup-title">⚠ OFFSET</div>
                    <div>Gespeicherten Offset überschreiben?</div>
                    <div className="lcd-popup-keys">
                      <span>▼ ESC</span>
                      <span>IΔN (~) CAL</span>
                    </div>
                  </div>
                )}
                {flash && <div className="lcd-flash">{flash}</div>}
              </>
            )}
          </div>

          <div className="mx-right">
            {keys.map((k, i) => (
              <button
                key={i}
                className={`mx-soft ${k ? '' : 'empty'} ${i === 0 && box ? 'box' : ''}`}
                onClick={() => {
                  if (!k) return;
                  setHelp(false);
                  if (k.menu) setMenu(menu === k.menu ? null : k.menu);
                  else k.act?.();
                }}
                aria-label={k ? k.lines.join(' ') : `Softkey ${i + 1}`}
              >
                {k?.lines.map((l, j) => (
                  <span key={j} className={k.active === j ? 'act' : ''}>
                    {l}
                  </span>
                ))}
              </button>
            ))}
          </div>
        </div>
        <div className="mx-foot">
          <span className="mx-brand">Installationstester · Simulation (nach PROFITEST MXTRA)</span>
          <button className="mx-off" onClick={off} title="Ausschalten: MEM und HELP gleichzeitig">
            OFF (MEM+HELP)
          </button>
        </div>
      </div>

      <div className="mx-dial" aria-label="Funktionsdrehschalter">
        <button className="mx-dial-btn" onClick={() => rot(-1)} aria-label="Drehschalter nach oben">
          ▲
        </button>
        <div className="mx-drum">
          {[-2, -1, 0, 1, 2].map((o) => {
            const it = DIAL[(idx + o + DIAL.length) % DIAL.length]!;
            return (
              <button key={o} className={`mx-drum-item o${Math.abs(o)} ${o === 0 ? 'sel' : ''} ${it.seen ? '' : 'unseen'}`} onClick={() => o !== 0 && set({ pos: it.id })} title={it.title}>
                {o === 0 && <span className="mx-dot" />}
                {it.label}
              </button>
            );
          })}
        </div>
        <button className="mx-dial-btn" onClick={() => rot(1)} aria-label="Drehschalter nach unten">
          ▼
        </button>
        <div className="mx-dial-title">{DIAL[idx]!.title}</div>
      </div>
    </div>
  );
}
