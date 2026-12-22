import { de, functionCheck, live, POINTS, pointShort, rcdTestButton, setPlant, type Plant, type PointId, type Session } from './model';

function Box({ title, sub, on, live: isLive, onClick, disabled, warn }: { title: string; sub?: string; on?: boolean; live?: boolean; onClick?: () => void; disabled?: boolean; warn?: boolean }) {
  return (
    <button className={`cb ${on ? 'on' : 'off'} ${isLive ? 'live' : ''} ${warn ? 'warn' : ''} ${onClick ? '' : 'static'}`} onClick={onClick} disabled={disabled || !onClick} aria-pressed={on}>
      <span className="cb-title">{title}</span>
      {sub && <span className="cb-sub">{sub}</span>}
    </button>
  );
}

const Arrow = ({ live: l }: { live?: boolean }) => <span className={`cb-arrow ${l ? 'live' : ''}`}>→</span>;

export function CabinetView({ s, onChange, onMsg }: { s: Session; onChange: () => void; onMsg: (m?: string) => void }) {
  const p = s.plant;
  const set = (patch: Partial<Plant>) => {
    const note = setPlant(s, patch);
    onMsg(note);
    onChange();
  };
  const xd2 = live.xd2(p);
  const xd11 = live.xd11(p);
  const dc = live.dc(p);
  const xd13 = live.xd13(p);
  const dead = !p.plugged;

  return (
    <div className="card cabinet">
      <div className="row-between">
        <h2>Schaltschrank</h2>
        <span className={`power-state small ${p.plugged ? 'live' : 'dead'}`}>{p.plugged ? '⚡ unter Spannung' : '✓ freigeschaltet'}</span>
      </div>
      <p className="muted small">Kästchen antippen zum Schalten. Rot umrandet = führt Spannung.</p>

      <div className="cb-line">
        <Box title="AST" sub={p.plugged ? 'eingesteckt' : 'gezogen'} on={p.plugged} live={p.plugged} onClick={() => set({ plugged: !p.plugged })} />
        <Arrow live={p.plugged} />
        <Box title="-XD0" sub="CEE-Gerätestecker" live={p.plugged} />
        <Arrow live={p.plugged} />
        <Box title="-QB1" sub={p.qb1 ? 'EIN' : 'AUS'} on={p.qb1} live={p.plugged} onClick={() => set({ qb1: !p.qb1 })} />
        <Arrow live={xd2} />
        <Box title="-XD2" sub="Klemmen L1 L2 L3 N PE" live={xd2} />
      </div>
      {dead && (
        <label className="chk secure">
          <input type="checkbox" checked={p.secured} onChange={(e) => set({ secured: e.target.checked })} /> Stecker gegen Wiedereinstecken gesichert
        </label>
      )}

      <div className="cb-branch">
        <div className="cb-branch-title">Steckdosenkreis</div>
        <div className="cb-line">
          <Box title="-FC1" sub={`B10 · ${p.fc1 ? 'ein' : 'aus'}`} on={p.fc1} live={xd2} onClick={() => set({ fc1: !p.fc1 })} />
          <Arrow live={xd2 && p.fc1} />
          <Box title="-FB1" sub={`RCD 10 mA A · ${p.fb1 ? 'ein' : 'aus'}`} on={p.fb1} live={xd2 && p.fc1} onClick={() => set({ fb1: !p.fb1 })} />
          <Arrow live={xd11} />
          <Box title="-XD11" sub={p.plugTester ? 'Prüfstecker steckt' : 'Steckdose'} live={xd11} on={p.plugTester} onClick={() => set({ plugTester: !p.plugTester })} />
        </div>
        <button className="btn small" onClick={() => (onMsg(rcdTestButton(s)), onChange())}>
          RCD-Prüftaste „T“ drücken
        </button>
      </div>

      <div className="cb-branch">
        <div className="cb-branch-title">24-V-Steuerspannung (PELV)</div>
        <div className="cb-line">
          <Box title="-FC3" sub={`B6 · ${p.fc3 ? 'ein' : 'aus'}`} on={p.fc3} live={xd2} onClick={() => set({ fc3: !p.fc3 })} />
          <Arrow live={xd2 && p.fc3} />
          <Box title="-TB1" sub={p.psuConnected ? 'Netzteil angeschlossen' : 'Netzteil abgeklemmt'} on={p.psuConnected} live={xd2 && p.fc3 && p.psuConnected} warn={!p.psuConnected} onClick={() => set({ psuConnected: !p.psuConnected })} />
          <Arrow live={xd2 && p.fc3 && p.psuConnected} />
          <Box title="-FC4" sub={`C4 · ${p.fc4 ? 'ein' : 'aus'}`} on={p.fc4} live={xd2 && p.fc3 && p.psuConnected} onClick={() => set({ fc4: !p.fc4 })} />
          <Arrow live={dc} />
          <Box title="-X1" sub="L+ (1) · L− (6)" live={dc} />
        </div>
        <div className="cb-line">
          <Box title="PELV-Trennklemme" sub={p.pelvOpen ? 'GEÖFFNET' : 'geschlossen (L− mit PE)'} on={!p.pelvOpen} warn={p.pelvOpen} onClick={() => set({ pelvOpen: !p.pelvOpen })} />
          <Box title="Brücke L+/L−" sub={p.bridge24 ? 'GESTECKT' : 'keine'} on={p.bridge24} warn={p.bridge24} onClick={() => set({ bridge24: !p.bridge24 })} />
        </div>
      </div>

      <div className="cb-branch">
        <div className="cb-branch-title">Motorabgang</div>
        <div className="cb-line">
          <Box title="-QA2/-QA3" sub={p.qa23 ? (dead ? 'von Hand geschl.' : 'angezogen') : dead ? 'offen' : 'NOT-AUS quittieren'} on={p.qa23} live={xd2 && p.qa23} onClick={() => set({ qa23: !p.qa23 })} />
          <Arrow live={xd2 && p.qa23} />
          <Box title="-QA5" sub={p.qa5 ? 'von Hand betätigt' : 'Linksfahrt · aus'} on={p.qa5} live={xd13 && p.qa5} onClick={() => set({ qa5: !p.qa5 })} />
          <Box title="-QA6" sub={p.qa6 ? 'von Hand betätigt' : 'Rechtsfahrt · aus'} on={p.qa6} live={xd13 && p.qa6} onClick={() => set({ qa6: !p.qa6 })} />
          <Arrow live={xd13} />
          <Box title="-FC7" sub={`Motorschutz ${de(p.fc7, 2)} A`} live={xd13} />
          <Arrow live={xd13} />
          <Box
            title="-XD13"
            sub={p.adapter ? '3-pol. Messspitzen' : p.motorPlugged ? 'Motor -MA10 steckt' : 'frei'}
            live={xd13}
            on={p.motorPlugged || p.adapter}
            warn={!p.motorPlugged && !p.adapter}
            onClick={() => set(p.motorPlugged ? { motorPlugged: false } : { motorPlugged: true })}
          />
        </div>
        <label className="fc7">
          Einstellung Motorschutzschalter -FC7:{' '}
          <select value={p.fc7} onChange={(e) => set({ fc7: Number(e.target.value) })}>
            {[0.1, 0.16, 0.25, 0.4, 0.63].map((v) => (
              <option key={v} value={v}>
                {de(v, 2)} A
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="cb-branch">
        <div className="cb-branch-title">Funktionskontrolle</div>
        <button className="btn small" onClick={() => (onMsg(functionCheck(s)), onChange())}>
          Funktionskontrolle durchführen
        </button>
      </div>
    </div>
  );
}

const GROUPS = [...new Set(POINTS.map((p) => p.group))];

function TipSelect({ label, value, onPick, plugged }: { label: string; value: PointId | null; onPick: (v: PointId | null) => void; plugged: boolean }) {
  return (
    <label className="tip">
      <span className="tip-label">{label}</span>
      <select value={value ?? ''} onChange={(e) => onPick((e.target.value || null) as PointId | null)}>
        <option value="">– nicht angelegt –</option>
        <option value="KURZ">Spitzen kurzgeschlossen (für ROFFSET)</option>
        {GROUPS.map((g) => (
          <optgroup key={g} label={g}>
            {POINTS.filter((p) => p.group === g).map((p) => (
              <option key={p.id} value={p.id} disabled={p.id === 'AST' && plugged}>
                {p.label}
                {p.id === 'AST' && plugged ? ' (steckt – nicht zugänglich)' : ''}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}

export function AccessoryView({ s, onChange, onMsg, onStart, onIdn }: { s: Session; onChange: () => void; onMsg: (m?: string) => void; onStart: () => void; onIdn: () => void }) {
  const p = s.plant;
  const set = (patch: Partial<Plant>) => {
    onMsg(setPlant(s, patch));
    onChange();
  };
  const pick = (which: 'tipA' | 'tipB', v: PointId | null) => {
    if (v === 'KURZ') set({ tipA: 'KURZ', tipB: 'KURZ' });
    else {
      const patch: Partial<Plant> = { [which]: v };
      const other = which === 'tipA' ? 'tipB' : 'tipA';
      if (p[other] === 'KURZ') patch[other] = null;
      set(patch);
    }
  };
  return (
    <div className="card accessory">
      <h3>Messzubehör</h3>
      <div className="tips">
        <TipSelect label="Messspitze 1" value={p.tipA} onPick={(v) => pick('tipA', v)} plugged={p.plugged} />
        <TipSelect label="Messspitze 2" value={p.tipB} onPick={(v) => pick('tipB', v)} plugged={p.plugged} />
      </div>
      <div className="btn-row">
        <button className="btn small" onClick={() => set({ tipA: 'KURZ', tipB: 'KURZ' })}>
          Spitzen kurzschließen
        </button>
        <button className="btn small" onClick={() => set({ tipA: 'AST', tipB: p.tipB === 'KURZ' ? null : p.tipB })} disabled={p.plugged}>
          Spitze 1 (Verlängerung) → AST
        </button>
        <button className="btn small ghost" onClick={() => set({ tipA: null, tipB: null })}>
          Spitzen ablegen
        </button>
      </div>
      <p className="muted small">Spitze 1 hängt für die Niederohmmessung an einer Verlängerungsleitung bis zum Anschlussstecker. Ihren Widerstand ziehst du mit ROFFSET ab.</p>
      <div className="ptoggles">
        <button className={`ptoggle ${p.plugTester ? 'on' : ''}`} onClick={() => set({ plugTester: !p.plugTester })} aria-pressed={p.plugTester}>
          <span className="pt-led" />
          <span>
            <span className="pt-label">Schuko-Einsatz in Steckdose -XD11</span>
            <span className="pt-sub">Prüfstecker mit Schuko-Einsatz – für IΔN, IF, ZL-N</span>
          </span>
        </button>
        <button className={`ptoggle ${p.adapter ? 'on' : ''}`} onClick={() => set({ adapter: !p.adapter })} aria-pressed={p.adapter}>
          <span className="pt-led" />
          <span>
            <span className="pt-label">3-Pol-Adapter in CEE-Steckdose -XD13</span>
            <span className="pt-sub">2-Pol-Adapter + Messleitung, L1-L2-L3 – für das Drehfeld (Motor vorher abstecken)</span>
          </span>
        </button>
      </div>
      <div className="probe-head" aria-label="Tasten am Prüfstecker">
        <span className="probe-title">Tasten am Prüfstecker</span>
        <button className="probe-key" onClick={onStart} title="Dreieck ▼ = START (wie ON/START, schaltet aber nicht ein)" aria-label="Prüfstecker-Taste START">
          ▼
        </button>
        <button className="probe-key" onClick={onIdn} title="~ = IΔN-Taste: Auslösen bei IΔN und IF, Offsetmessung bei RLO" aria-label="Prüfstecker-Taste IΔN">
          ~
        </button>
        <span className="muted small">▼ = START · ~ = IΔN (RCD auslösen, ROFFSET)</span>
      </div>
      <p className="muted small">
        Angelegt: {pointShort(p.tipA)} ↔ {pointShort(p.tipB)}
        {p.plugTester ? ' · Prüfstecker in -XD11' : ''}
        {p.adapter ? ' · 3-Pol in -XD13' : ''}
      </p>
    </div>
  );
}
