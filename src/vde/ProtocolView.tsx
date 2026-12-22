import { useState } from 'react';
import { de, FK_ITEMS, GAMMA_CU, ISO_ROWS, RLO_ROWS, score, SICHT_ITEMS, U_ROWS, type CheckItem, type Protocol, type Scenario, type YN } from './model';

function JaNein({ v, onChange }: { v: YN; onChange: (v: YN) => void }) {
  return (
    <span className="verdict">
      <button className={v === 'ja' ? 'io' : ''} onClick={() => onChange(v === 'ja' ? '' : 'ja')} aria-pressed={v === 'ja'}>
        ja
      </button>
      <button className={v === 'nein' ? 'nio' : ''} onClick={() => onChange(v === 'nein' ? '' : 'nein')} aria-pressed={v === 'nein'}>
        nein
      </button>
    </span>
  );
}

function Meas({ v, unit }: { v: string; unit: string }) {
  return <span className={`pm ${v ? '' : 'empty'}`}>{v ? `${v}${/\d$/.test(v) ? ' ' + unit : ''}` : '—'}</span>;
}

export function ProtocolView({
  pr,
  setPr,
  onFinish,
  result,
  scenario,
}: {
  pr: Protocol;
  setPr: (f: (p: Protocol) => void) => void;
  onFinish: () => void;
  result: CheckItem[] | null;
  scenario: Scenario;
}) {
  const sc = result ? score(result) : null;
  return (
    <div className="card protocol">
      <h2>Inbetriebnahme-/Messprotokoll</h2>
      <p className="muted small">Wie euer betriebliches Protokoll. Messwerte überträgst du am Prüfgerät mit MEM; bewerten musst du selbst.</p>
      <label className="pfield">
        <span>Prüfgerät</span>
        <input value={pr.pruefgeraet} onChange={(e) => setPr((p) => void (p.pruefgeraet = e.target.value))} placeholder="Fabrikat und Typ" />
      </label>
      <p className="small muted">Anlage: Sortieranlage, 400 V AC, max. 16 A · Prüfung nach DIN VDE 0100-600 · ☒ Änderung</p>

      <h3>Besichtigung der Elektrik</h3>
      {SICHT_ITEMS.map((x, i) => (
        <div key={i} className="prow">
          <span>
            {i + 1}. {x}
          </span>
          <JaNein v={pr.sicht[i]!} onChange={(v) => setPr((p) => void (p.sicht[i] = v))} />
        </div>
      ))}

      <h3>Durchgängigkeit des Schutzleiters – Niederohmmessung</h3>
      <p className="muted small">
        Messpunkt 1 = AST (Anschlussstecker). Grenzwert: R = (Klemmstellen · 1 m + Leitungslänge) / (γ · A), γ<sub>Cu</sub> = {GAMMA_CU} m/(Ω·mm²).
      </p>
      <div className="plist">
        {RLO_ROWS.map((r) => (
          <div key={r.nr} className="pitem">
            <div className="pitem-head">
              <b>
                {r.nr}. AST → {r.text}
              </b>
              <span className="muted small">
                {r.length} · {r.clamps} Klemmstellen
              </span>
            </div>
            <div className="pitem-vals">
              <span className="small">Grenzwert ≤ {de(r.limit, 2)} Ω</span>
              <Meas v={pr.rlo[r.nr]!.measured} unit="Ω" />
              <JaNein v={pr.rlo[r.nr]!.ok} onChange={(v) => setPr((p) => void (p.rlo[r.nr]!.ok = v))} />
            </div>
          </div>
        ))}
      </div>

      <h3>Isolationswiderstandsmessung</h3>
      <div className="callout tip small">
        <div className="callout-title">Vorher</div>
        Verbraucher abklemmen (Netzteil), PELV-Trennklemme öffnen, 24-V-Ebene brücken, Schalteinrichtungen (Schütze, LS-Schalter, Hauptschalter …) schließen. Messspannung 500 V DC, PELV 250 V DC.
      </div>
      {[...new Set(ISO_ROWS.map((r) => r.group))].map((g) => (
        <div key={g}>
          <h4>{g}</h4>
          <div className="plist">
            {ISO_ROWS.filter((r) => r.group === g).map((r) => (
              <div key={r.nr} className="pitem">
                <div className="pitem-head">
                  <b>
                    {r.nr}. {r.text}
                  </b>
                </div>
                <div className="pitem-vals">
                  <span className="small">Vorgabe ≥ {de(r.limit)} MΩ</span>
                  <Meas v={pr.iso[r.nr]!.measured} unit="MΩ" />
                  <JaNein v={pr.iso[r.nr]!.ok} onChange={(v) => setPr((p) => void (p.iso[r.nr]!.ok = v))} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
      <p className="small muted">Danach: vorherige Maßnahmen rückgängig machen (PELV-Trennklemme schließen usw.).</p>
      <div className="prow strong">
        <span>Alle Messwerte entsprechen den DIN/VDE-Vorschriften</span>
        <JaNein v={pr.isoAll} onChange={(v) => setPr((p) => void (p.isoAll = v))} />
      </div>

      <h3>Messung der Betriebsspannung</h3>
      <div className="plist">
        {U_ROWS.map((r) => (
          <div key={r.nr} className="pitem">
            <div className="pitem-head">
              <b>
                {r.nr}. {r.text}
              </b>
            </div>
            <div className="pitem-vals">
              <span className="small">Vorgabe {r.soll}</span>
              <Meas v={pr.u[r.nr]!.measured} unit="V" />
              <JaNein v={pr.u[r.nr]!.ok} onChange={(v) => setPr((p) => void (p.u[r.nr]!.ok = v))} />
            </div>
          </div>
        ))}
      </div>

      <h3>Drehfeldmessung</h3>
      <div className="pitem">
        <div className="pitem-head">
          <b>-XD13: L1, L2, L3</b>
          <span className="muted small">Für Linksfahrt (-QA5 betätigt) muss das Rechtsdrehfeld anliegen</span>
        </div>
        <div className="pitem-vals">
          <span className="small">Vorgabe Rechtsdrehfeld</span>
          <span className={`pm ${pr.dreh.result ? '' : 'empty'}`}>{pr.dreh.result || '—'}</span>
          <JaNein v={pr.dreh.ok} onChange={(v) => setPr((p) => void (p.dreh.ok = v))} />
        </div>
      </div>
      <div className="prow strong">
        <span>Alle Messwerte entsprechen den DIN/VDE-Vorschriften</span>
        <JaNein v={pr.uAll} onChange={(v) => setPr((p) => void (p.uAll = v))} />
      </div>

      <h3>RCD-Messung</h3>
      <div className="prow">
        <span>RCD löst bei Betätigung der Prüftaste aus</span>
        <JaNein v={pr.rcd.taste} onChange={(v) => setPr((p) => void (p.rcd.taste = v))} />
      </div>
      <p className="small muted">Nennstrom 16 A · Nennfehlerstrom 10 mA</p>
      <div className="plist">
        <div className="pitem">
          <div className="pitem-head">
            <b>Berührungsspannung</b>
          </div>
          <div className="pitem-vals">
            <span className="small">Vorgabe &lt; 50 V AC</span>
            <Meas v={pr.rcd.ub} unit="V" />
            <JaNein v={pr.rcd.ubOk} onChange={(v) => setPr((p) => void (p.rcd.ubOk = v))} />
          </div>
        </div>
        <div className="pitem">
          <div className="pitem-head">
            <b>Auslösezeit</b>
          </div>
          <div className="pitem-vals">
            <span className="small">Vorgabe ≤ 200 ms</span>
            <Meas v={pr.rcd.ta} unit="ms" />
            <JaNein v={pr.rcd.taOk} onChange={(v) => setPr((p) => void (p.rcd.taOk = v))} />
          </div>
        </div>
        <div className="pitem">
          <div className="pitem-head">
            <b>Auslösestrom</b>
            <span className="muted small">50 %–100 % des Nennfehlerstroms</span>
          </div>
          <div className="pitem-vals">
            <span className="small">Vorgabe 5–10 mA</span>
            <Meas v={pr.rcd.iF} unit="mA" />
            <JaNein v={pr.rcd.ifOk} onChange={(v) => setPr((p) => void (p.rcd.ifOk = v))} />
          </div>
        </div>
      </div>
      <div className="prow strong">
        <span>Alle Messwerte entsprechen den DIN/VDE-Vorschriften</span>
        <JaNein v={pr.rcd.all} onChange={(v) => setPr((p) => void (p.rcd.all = v))} />
      </div>

      <h3>Messung der Überstromschutzeinrichtung</h3>
      <div className="pitem">
        <div className="pitem-head">
          <b>Abschaltbedingung 130 % × 5 × IN = 65 A</b>
          <span className="muted small">IK = U / ZI</span>
        </div>
        <div className="pitem-vals">
          <span className="small">IK</span>
          <Meas v={pr.oc.ik} unit="A" />
          <span className="small">ZI</span>
          <Meas v={pr.oc.zi} unit="Ω" />
          <JaNein v={pr.oc.ok} onChange={(v) => setPr((p) => void (p.oc.ok = v))} />
        </div>
      </div>

      <h3>Funktionskontrolle</h3>
      {FK_ITEMS.map((x, i) => (
        <div key={i} className="prow">
          <span>
            {i + 1}. {x}
          </span>
          <JaNein v={pr.fk[i]!} onChange={(v) => setPr((p) => void (p.fk[i] = v))} />
        </div>
      ))}

      <h3>Abschluss</h3>
      <label className="pfield">
        <span>Hinweise und Bemerkungen</span>
        <textarea rows={2} value={pr.bemerkung} onChange={(e) => setPr((p) => void (p.bemerkung = e.target.value))} />
      </label>
      <div className="prow strong">
        <span>Diese Anlage entspricht den anerkannten Regeln der Elektrotechnik und ist mängelfrei.</span>
        <JaNein v={pr.maengelfrei} onChange={(v) => setPr((p) => void (p.maengelfrei = v))} />
      </div>
      <button className="btn primary wide" onClick={onFinish}>
        Prüfung abschließen & bewerten
      </button>

      {result && sc && (
        <div id="vde-result" className="vde-result">
          <div className={`check-summary ${sc.passed ? 'ok' : 'bad'}`}>{sc.passed ? '🎉 Prüfung bestanden!' : `${sc.ok} von ${sc.total} Punkten erfüllt`}</div>
          {sc.passed && scenario.fault !== 'none' && (
            <div className="callout tip">
              <div className="callout-title">Der Fehler</div>
              {scenario.solution}
            </div>
          )}
          <FailList items={result.filter((i) => !i.ok)} />
          {!sc.passed && <p className="muted small">Du kannst weiter messen und das Protokoll ergänzen – dann nochmal bewerten.</p>}
        </div>
      )}
    </div>
  );
}

function FailList({ items }: { items: CheckItem[] }) {
  const [all, setAll] = useState(false);
  const groups = [...new Set(items.map((i) => i.group))];
  let shown = 0;
  const limit = all ? Infinity : 10;
  return (
    <div className="fail-list">
      {groups.map((g) => {
        const list = items.filter((i) => i.group === g);
        const visible = list.filter(() => shown++ < limit);
        if (!visible.length) return null;
        return (
          <div key={g}>
            <h4>
              {g} <span className="muted small">({list.length} offen)</span>
            </h4>
            <ul className="check-list">
              {visible.map((i) => (
                <li key={i.id} className="bad">
                  <span className="ci">✗</span>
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
      {!all && items.length > 10 && (
        <button className="btn ghost small" onClick={() => setAll(true)}>
          Alle {items.length} offenen Punkte anzeigen
        </button>
      )}
    </div>
  );
}
