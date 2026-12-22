/**
 * Prüfgerät im Stil des PROFITEST MXTRA: LEDs oben, Tasten links (ESC, MEM, HELP, ON/START, IΔN),
 * Softkeys rechts, Funktionsdrehschalter als Walze an der Seite.
 */
import { useState } from 'react';
import { DIAL, de, idle, pressIdn, pressOffset, pressStart, type DialPos, type Device, type Result, type Session } from './model';

type MenuId = 'rcd' | 'form' | 'formOnly' | 'limits' | 'fuse' | 'rlolimit' | 'isou' | 'isolimit';

interface Soft {
  lines: string[];
  active?: number;
  menu?: MenuId;
  act?: () => void;
}

const HELP: Partial<Record<DialPos, string>> = {
  'IΔN': 'Prüfstecker in die Steckdose -XD11. Einstellen: IΔN und Typ des eingebauten RCD (10 mA, Typ A), 1×IΔN, Form ~. Start mit der Taste „~“ am Prüfkopf (bzw. IΔN): Das Gerät misst die Berührungsspannung UIΔN ohne Auslösung und löst dann den RCD aus (tA).',
  IF: 'Prüfstecker in -XD11. Gleiche RCD-Einstellungen wie bei IΔN. Start mit „~“ am Prüfkopf: Der Prüfstrom steigt an, bis der RCD auslöst – angezeigt wird der Auslösestrom.',
  'ZL-N': 'Prüfstecker in -XD11. Die vorgeschaltete Sicherung einstellen (-FC1: B 10 A). Start mit „▽“ am Prüfkopf (bzw. ON/START): Das Gerät misst die Netzinnenimpedanz L–N und berechnet den Kurzschlussstrom IK. Löst keinen RCD aus.',
  'ZL-PE': 'Schleifenimpedanz L–PE. Achtung: Der Messstrom fließt über den Schutzleiter und löst einen 10-mA-RCD aus.',
  U: 'UL-N-PE: Spannung zwischen den zwei Messspitzen bzw. am Prüfstecker. U3~: drei Außenleiterspannungen und Drehrichtung – dafür die 3-poligen Messspitzen in die CEE-Steckdose -XD13.',
  RLO: 'Nur spannungsfrei! Erst ROFFSET: Messspitzen kurzschließen und ROFFSET drücken. Dann Spitze 1 an den PE-Kontakt des Anschlusssteckers (AST), Spitze 2 an den Messpunkt, ON/START. Messstrom ≥ 200 mA, beide Polaritäten (±).',
  RISO: 'Nur spannungsfrei! Prüfspannung UN wählen (500 V für 230/400 V, 250 V für PELV). Messspitzen an die beiden Klemmen, ON/START. Das Gerät entlädt die Anlage nach der Messung.',
};

function softkeys(s: Session, set: (p: Partial<Device>) => void, store: () => void, offset: () => void): (Soft | null)[] {
  const d = s.dev;
  const save: Soft = { lines: ['→ MEM'], act: store };
  switch (d.pos) {
    case 'IΔN':
      return [
        { lines: [`${d.rcdIn}mA`, `RCD ${d.rcdType}`], menu: 'rcd' },
        { lines: [`${d.factor === 0.5 ? '½' : d.factor}×IΔN`, d.form], menu: 'form' },
        { lines: ['Limits', `UL<${d.ul}V`], menu: 'limits' },
        { lines: [d.netz === 'TN' ? 'TN' : 'TT'], act: () => set({ netz: d.netz === 'TN' ? 'TT' : 'TN' }) },
        save,
      ];
    case 'IF':
      return [
        { lines: [`${d.rcdIn}mA`, `RCD ${d.rcdType}`], menu: 'rcd' },
        { lines: ['Form', d.form], menu: 'formOnly' },
        { lines: ['Limits', `UL<${d.ul}V`], menu: 'limits' },
        { lines: [d.netz === 'TN' ? 'TN' : 'TT'], act: () => set({ netz: d.netz === 'TN' ? 'TT' : 'TN' }) },
        save,
      ];
    case 'ZL-N':
    case 'ZL-PE':
      return [
        { lines: [`${d.fuseIn}A`, `Typ: ${d.fuseChar}`, `${d.section}mm²`], menu: 'fuse' },
        null,
        { lines: ['LIMITS', `IK: ${d.zLimit}`], act: () => set({ zLimit: d.zLimit === '2/3 Z' ? 'Z' : '2/3 Z' }) },
        { lines: ['UN/fN', 'AUTO'] },
        save,
      ];
    case 'U':
      return [
        { lines: ['UL-N-PE', 'U3~'], active: d.uMode === 'U3~' ? 1 : 0, act: () => set({ uMode: d.uMode === 'U3~' ? 'UL-N-PE' : 'U3~' }) },
        null,
        null,
        { lines: ['UN/fN', 'AUTO'] },
        save,
      ];
    case 'RLO':
      return [
        { lines: ['Pol', d.pol], act: () => set({ pol: d.pol === '±' ? '+' : d.pol === '+' ? '−' : '±' }) },
        { lines: ['ROFFSET', d.offset === null ? 'aus' : 'ein'], act: offset },
        { lines: ['Limits', `<${de(d.rloLimit, 2)}Ω`], menu: 'rlolimit' },
        null,
        save,
      ];
    case 'RISO':
      return [{ lines: ['UN', `${d.isoU}V`], menu: 'isou' }, null, { lines: ['Limits', `>${de(d.isoLimit, 2)}MΩ`], menu: 'isolimit' }, null, save];
    default:
      return [null, null, null, null, null];
  }
}

function MenuView({ id, d, set, close }: { id: MenuId; d: Device; set: (p: Partial<Device>) => void; close: () => void }) {
  const Opt = <T extends string | number>({ label, value, cur, onPick }: { label: string; value: T; cur: T; onPick: (v: T) => void }) => (
    <button className={`lcd-opt ${value === cur ? 'on' : ''}`} onClick={() => onPick(value)}>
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
          {group('IΔN', [10, 30, 100, 300, 500].map((v) => <Opt key={v} label={`${v} mA`} value={v} cur={d.rcdIn} onPick={(x) => set({ rcdIn: x })} />))}
          {group('RCD-Typ', (['AC', 'A', 'F', 'B'] as const).map((v) => <Opt key={v} label={v} value={v} cur={d.rcdType} onPick={(x) => set({ rcdType: x })} />))}
        </>
      )}
      {(id === 'form' || id === 'formOnly') && (
        <>
          {id === 'form' && group('Prüfstrom', ([0.5, 1, 2, 5] as const).map((v) => <Opt key={v} label={`${v === 0.5 ? '½' : v}×IΔN`} value={v} cur={d.factor} onPick={(x) => set({ factor: x })} />))}
          {group('Kurvenform', (['~', '⏜', '='] as const).map((v) => <Opt key={v} label={v === '~' ? '~ Sinus' : v === '⏜' ? '⏜ Halbwelle' : '= Gleichstrom'} value={v} cur={d.form} onPick={(x) => set({ form: x })} />))}
        </>
      )}
      {id === 'limits' && group('Grenze Berührungsspannung UL', ([25, 50] as const).map((v) => <Opt key={v} label={`${v} V`} value={v} cur={d.ul} onPick={(x) => set({ ul: x })} />))}
      {id === 'fuse' && (
        <>
          {group('Nennstrom', [6, 10, 13, 16, 20].map((v) => <Opt key={v} label={`${v} A`} value={v} cur={d.fuseIn} onPick={(x) => set({ fuseIn: x })} />))}
          {group('Charakteristik', (['B', 'C'] as const).map((v) => <Opt key={v} label={v} value={v} cur={d.fuseChar} onPick={(x) => set({ fuseChar: x })} />))}
          {group('Querschnitt', ['1,5', '2,5'].map((v) => <Opt key={v} label={`${v} mm²`} value={v} cur={d.section} onPick={(x) => set({ section: x })} />))}
        </>
      )}
      {id === 'rlolimit' && group('Grenzwert RLO', [0.1, 0.3, 1, 2].map((v) => <Opt key={v} label={`${de(v, 2)} Ω`} value={v} cur={d.rloLimit} onPick={(x) => set({ rloLimit: x })} />))}
      {id === 'isou' && group('Prüfspannung UN', ([50, 100, 250, 500, 1000] as const).map((v) => <Opt key={v} label={`${v} V`} value={v} cur={d.isoU} onPick={(x) => set({ isoU: x })} />))}
      {id === 'isolimit' && group('Grenzwert RISO', [0.5, 1, 2].map((v) => <Opt key={v} label={`${de(v, 2)} MΩ`} value={v} cur={d.isoLimit} onPick={(x) => set({ isoLimit: x })} />))}
      <button className="lcd-ok" onClick={close}>
        OK
      </button>
    </div>
  );
}

export function DeviceView({ s, onChange, onStore }: { s: Session; onChange: () => void; onStore: () => string }) {
  const d = s.dev;
  const [menu, setMenu] = useState<MenuId | null>(null);
  const [help, setHelp] = useState(false);
  const [flash, setFlash] = useState<string>();

  const set = (p: Partial<Device>) => {
    Object.assign(d, p);
    if (p.pos !== undefined) {
      d.armed = false;
      s.last = null;
      setMenu(null);
      setHelp(false);
    }
    onChange();
  };
  const store = () => {
    setFlash(onStore());
    setTimeout(() => setFlash(undefined), 2600);
  };
  const offset = () => {
    pressOffset(s);
    onChange();
  };
  const start = () => {
    setMenu(null);
    setHelp(false);
    pressStart(s);
    onChange();
  };
  const idnKey = () => {
    setMenu(null);
    setHelp(false);
    if (!d.on) return;
    pressIdn(s);
    onChange();
  };
  const off = () => {
    d.on = false;
    d.armed = false;
    s.last = null;
    setMenu(null);
    setHelp(false);
    onChange();
  };

  const res: Result = d.on ? (s.last && s.last.pos === d.pos ? s.last : idle(s)) : idle(s);
  const keys = d.on ? softkeys(s, set, store, offset) : [null, null, null, null, null];
  const leds = d.on ? res.leds : { mains: 'off', ulrl: false, rcd: false };
  const idx = DIAL.findIndex((x) => x.id === d.pos);
  const rot = (dir: number) => set({ pos: DIAL[(idx + dir + DIAL.length) % DIAL.length]!.id });
  const box = keys[0];

  return (
    <div className="mx">
      <div className="mx-body">
        <div className="mx-leds">
          <span className={`mx-led ${leds.mains}`} />
          <span>MAINS·NETZ</span>
          <span className="mx-sep">U<sub>L</sub>|R<sub>L</sub></span>
          <span className={`mx-led ${leds.ulrl ? 'red' : 'off'}`} />
          <span className={`mx-led ${leds.rcd ? 'red' : 'off'}`} />
          <span>RCD·FI</span>
        </div>
        <div className="mx-main">
          <div className="mx-left">
            <button className="mx-key" onClick={() => (menu ? setMenu(null) : help ? setHelp(false) : d.on && (s.last = null, d.armed = false, onChange()))}>
              ESC
            </button>
            <button className="mx-key" onClick={() => d.on && store()}>
              MEM
            </button>
            <button className="mx-key" onClick={() => d.on && setHelp(!help)}>
              HELP
            </button>
            <button className="mx-key start" onClick={start} aria-label="ON/START">
              <span>ON</span>
              <span>START ▽</span>
            </button>
            <button className="mx-key idn" onClick={idnKey} aria-label="IΔN-Taste">
              IΔN ⓘ
            </button>
          </div>

          <div className={`mx-lcd ${d.on ? '' : 'dark'}`} aria-live="polite">
            {d.on && (
              <>
                <div className="lcd-head">
                  <span className="lcd-ico">{s.plant.plugTester ? '⊏⊐ Stecker' : s.plant.adapter ? '3-Pol' : s.plant.tipA || s.plant.tipB ? 'Spitzen' : '—'}</span>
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
