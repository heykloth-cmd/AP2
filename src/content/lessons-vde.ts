/**
 * Kapitel 11: Inbetriebnahme nach DIN VDE 0100-600 – nach dem betrieblichen Protokoll
 * und dem Prüfgerät PROFITEST MXTRA.
 */
import type { Chapter } from './types';

export const VDE_CHAPTER: Chapter = {
  id: 'k11',
  title: 'Inbetriebnahme nach VDE 0100-600',
  icon: '🔍',
  lessons: [
    {
      id: 'l-vde-ablauf',
      title: 'Ablauf und Sicherheit',
      goal: 'Was wird in welcher Reihenfolge geprüft?',
      minutes: 6,
      cards: [
        {
          type: 'text',
          title: 'Warum prüfen?',
          body: `Bevor eine Anlage nach dem Errichten oder einer **Änderung** in Betrieb geht, wird sie nach **DIN VDE 0100-600** geprüft. Euer Protokoll kreuzt „Änderung“ an: Ihr baut die Anlage ja um.

Ziel: Die Schutzmaßnahmen wirken, und bei einem Fehler bekommt niemand einen gefährlichen Schlag.

> Prüfung: Die Inbetriebnahme nach VDE 0100-600 ist nur durch oder im Beisein einer **Elektrofachkraft** zulässig. So steht es auch in eurer Sicherheitsunterweisung.`,
        },
        {
          type: 'text',
          title: 'Reihenfolge nach eurem Protokoll',
          body: `| Nr. | Teil | Zustand |
|---|---|---|
| 1 | Besichtigung (Mechanik, Pneumatik, **Elektrik**) | spannungsfrei |
| 2 | **Niederohmmessung** (Schutzleiter, 14 Punkte) | spannungsfrei |
| 3 | **Isolationsmessung** (500 V und PELV 250 V) | spannungsfrei |
| 4 | **Betriebsspannung** (9 Werte) | unter Spannung |
| 5 | **Drehfeld** an -XD13 | unter Spannung |
| 6 | **RCD**: Prüftaste, Berührungsspannung, Auslösezeit, Auslösestrom | unter Spannung |
| 7 | **Überstromschutz**: Kurzschlussstrom IK | unter Spannung |
| 8 | Erprobung von Hand und **Funktionskontrolle** | betriebsbereit |

> Merke: Erst die spannungsfreien Messungen. Ist der Schutzleiter unterbrochen oder die Isolation kaputt, wäre das Einschalten gefährlich.`,
        },
        {
          type: 'text',
          title: 'Die 5 Sicherheitsregeln (DIN VDE 0105-100)',
          body: `Vor den spannungsfreien Messungen:

1. **Freischalten**: den **Anschlussstecker (AST)** ziehen.
2. **Gegen Wiedereinschalten sichern**: den Stecker unter Kontrolle halten, damit ihn niemand wieder einsteckt.
3. **Spannungsfreiheit feststellen**: mit dem Prüfgerät in Stellung **U** an den Einspeiseklemmen **-XD2**, z. B. -XD2:1 gegen -XD2:7.
4. Erden und kurzschließen
5. Benachbarte, unter Spannung stehende Teile abdecken oder abschranken

Regel 4 und 5 braucht ihr beim steckerfertigen Schaltschrank in der Regel nicht. Abgefragt werden sie trotzdem gern.`,
        },
        {
          type: 'quiz',
          question: 'Welche Messung kommt laut eurem Protokoll direkt nach der Besichtigung?',
          options: ['Isolationsmessung', 'Niederohmmessung des Schutzleiters', 'RCD-Messung', 'Drehfeldmessung'],
          correct: 1,
          explain: 'Erst die Durchgängigkeit des Schutzleiters, dann die Isolation – beides spannungsfrei. Danach kommen die Messungen unter Spannung.',
        },
        {
          type: 'quiz',
          question: 'Wie lautet die 3. Sicherheitsregel?',
          options: ['Freischalten', 'Spannungsfreiheit feststellen', 'Erden und kurzschließen', 'Gegen Wiedereinschalten sichern'],
          correct: 1,
          explain: '1. Freischalten, 2. gegen Wiedereinschalten sichern, 3. Spannungsfreiheit feststellen, 4. erden und kurzschließen, 5. benachbarte Teile abdecken.',
        },
      ],
    },
    {
      id: 'l-vde-geraet',
      title: 'Euer Prüfgerät: PROFITEST MXTRA',
      goal: 'Tasten, Display, Drehschalter und Zubehör',
      minutes: 7,
      cards: [
        {
          type: 'text',
          title: 'Tasten und LEDs',
          body: `**Links neben dem Display:**
- **ON/START** (grün, ▽): einschalten bzw. Messung starten
- **IΔN** (ⓘ): beim RCD-Test die Auslöseprüfung auslösen
- **ESC**: zurück bzw. abbrechen
- **MEM**: Messwert speichern
- **HELP**: Anschlusshilfe zur gewählten Messung
- **OFF**: MEM und HELP gleichzeitig drücken

**Am Prüfkopf** (Prüfstecker) gibt es zwei Tasten. So steht es auf euren Notizen:
- **▽ (Dreieck)**: startet z. B. die Messung **ZL-N**
- **~ (Tilde)**: startet die RCD-Prüfungen **IΔN** und **IF**

**Rechts:** fünf **Softkeys**. Was sie gerade bedeuten, steht im Display daneben, z. B. „10mA RCD A“, „1×IΔN“, „Limits“ oder „IK: 2/3 Z“. Damit stellst du die Parameter ein.

**Oben:** die LEDs **MAINS·NETZ**, **UL|RL** und **RCD·FI**. Sie zeigen den Netzanschluss und Grenzwertüberschreitungen an.`,
        },
        {
          type: 'text',
          title: 'Der Drehschalter',
          body: `An der Seite sitzt der Funktionsdrehschalter. Auf deinen Fotos sind zu sehen:

**AUTO · SETUP · IΔN · IF ◿ · ZL-PE · ZL-N · RE**

Für eure Prüfung brauchst du außerdem **RLO** (Niederohm), **RISO** (Isolation) und **U** (Spannung/Drehfeld). Die Stellungen gibt es beim MXTRA. Wo genau sie auf dem Drehschalter liegen, schaust du an eurem Gerät nach.

| Protokoll | Stellung | Zubehör |
|---|---|---|
| Spannungsfreiheit, Betriebsspannung | **U** (UL-N-PE) | Messspitzen |
| Drehfeld | **U** (U3~) | 3-polige Messspitzen in -XD13 |
| Niederohm | **RLO** | Messspitzen |
| Isolation | **RISO** | Messspitzen |
| RCD: UIΔN, Auslösezeit | **IΔN** | Prüfstecker in -XD11 |
| RCD: Auslösestrom | **IF** | Prüfstecker in -XD11 |
| Überstromschutz (IK) | **ZL-N** | Prüfstecker in -XD11 |`,
        },
        {
          type: 'text',
          title: 'Euer Zubehör',
          body: `- **3-polige Messspitzen**: für Messungen zwischen zwei Klemmen (U, RLO, RISO). Alle drei Spitzen zusammen steckst du in die **CEE-Drehstromsteckdose -XD13**, um das **Drehfeld** zu messen.
- **Prüfstecker für die Steckdose** (Schuko): Er kommt in die Steckdose **-XD11** für die RCD-Prüfung und ZL-N.

> Tipp: Gerät vor dem Messen prüfen: Gehäuse und Leitungen unbeschädigt, Batterie in Ordnung, Prüfplakette gültig.`,
        },
        {
          type: 'quiz',
          question: 'Mit welcher Taste am Prüfkopf startest du die RCD-Prüfung IΔN?',
          options: ['Mit ▽ (Dreieck)', 'Mit ~ (Tilde)', 'Mit MEM', 'Gar nicht – nur am Gerät'],
          correct: 1,
          explain: 'IΔN und IF startest du mit „~“ am Prüfkopf, ZL-N mit „▽“. So steht es auf deinen Notizen.',
        },
        {
          type: 'quiz',
          question: 'In welche Stellung drehst du für die Schutzleitermessung?',
          options: ['RISO', 'RLO', 'ZL-PE', 'RE'],
          correct: 1,
          explain: 'RLO = Niederohmmessung (R „low“). RISO ist der Isolationswiderstand, ZL-PE die Schleifenimpedanz.',
        },
      ],
    },
    {
      id: 'l-vde-pe',
      title: 'Niederohmmessung (RLO)',
      goal: '14 Messpunkte, ROFFSET, Grenzwert berechnen',
      minutes: 8,
      cards: [
        {
          type: 'text',
          title: 'Worum geht es?',
          body: `Alle leitfähigen, berührbaren Teile müssen **niederohmig mit dem Schutzleiter** verbunden sein. Nur dann löst bei einem Körperschluss die Schutzeinrichtung aus.

Gemessen wird immer **vom PE-Kontakt des Anschlusssteckers (AST)** zu jedem Messpunkt: -XD0:PE, -XD2:PE, -XD3:PE, -XDPE, -XD10:PE, -XD12:PE, -XD13:PE, -XDPELV, -TB1:PE, Bedientableau, Montageplatte, Tisch, Tür und Steckdose. Das sind **14 Messpunkte**.

Gemessen wird **spannungsfrei** mit einem Messstrom von **mindestens 200 mA**.`,
        },
        {
          type: 'text',
          title: 'So misst du',
          body: `1. Freischalten und Spannungsfreiheit feststellen.
2. Drehschalter auf **RLO**.
3. **ROFFSET**: Beide Messspitzen **kurzschließen** und ROFFSET drücken. Ab dann zieht das Gerät den Widerstand der Messleitungen ab.
4. Spitze 1 an den **PE-Kontakt des AST**, Spitze 2 an den Messpunkt, und zwar an eine blanke Stelle (Lack!).
5. **ON/START**. Das Gerät misst in beiden Stromrichtungen (±).
6. **MEM**, Wert mit dem Grenzwert der Zeile vergleichen, ja/nein ankreuzen.

> Achtung: Ohne ROFFSET misst du die Messleitungen mit, oft über 0,1 Ω. Bei Grenzwerten von 0,05–0,14 Ω wäre dann jede Messung „nicht in Ordnung“.`,
        },
        {
          type: 'text',
          title: 'Grenzwert nach eurem Protokoll',
          body: `Euer Protokoll rechnet jede Klemmstelle wie **1 m zusätzliche Leitung**:

**R = (Klemmstellen · 1 m + Leitungslänge) / (γ · A)**, γ(Kupfer) = **56 m/(Ω·mm²)**

Beispiel Zeile 1, AST → -XD0:PE: 1,8 m, 2,5 mm², 5 Klemmstellen

R = (5 · 1 m + 1,8 m) / (56 · 2,5) = 6,8 / 140 = 0,0486 Ω → Grenzwert **≤ 0,05 Ω**

**Bewertung:** Messwert ≤ Grenzwert → **ja**. Darüber oder „unterbrochen“ → **nein**, dann die Ursache suchen (lose Klemme, fehlende Verbindung, Lack).

> Merke: Im Heft der Teil-1-Prüfung steht eine andere Näherung: R′ aus der Tabelle plus 15 mΩ je Klemmstelle. Beide schätzen den zu erwartenden Wert ab. Benutze die Formel aus eurem Protokoll.`,
        },
        {
          type: 'quiz',
          question: 'Steckdose: 2,6 m Leitung, 2,5 mm², 9 Klemmstellen. Welcher Grenzwert ergibt sich?',
          options: ['≤ 0,02 Ω', '≤ 0,05 Ω', '≤ 0,08 Ω', '≤ 0,8 Ω'],
          correct: 2,
          explain: '(9 · 1 m + 2,6 m) / (56 · 2,5) = 11,6 / 140 = 0,083 Ω → ≤ 0,08 Ω, wie in eurem Protokoll.',
        },
        {
          type: 'quiz',
          question: 'Wie gleichst du die Messleitungen ab (ROFFSET)?',
          options: ['Spitzen an AST und -XDPE halten', 'Beide Messspitzen kurzschließen und ROFFSET drücken', 'Gerät aus- und wieder einschalten', 'Gar nicht, das macht das Gerät allein'],
          correct: 1,
          explain: 'Mit kurzgeschlossenen Spitzen misst das Gerät nur die Leitungen und speichert den Wert als Offset.',
        },
      ],
    },
    {
      id: 'l-vde-iso',
      title: 'Isolationsmessung (RISO)',
      goal: 'Vorbereitung, 500 V und PELV mit 250 V',
      minutes: 9,
      cards: [
        {
          type: 'text',
          title: 'Vorbereitung laut Protokoll',
          body: `Bevor du misst:

1. **Verbraucher abklemmen**: Netzteil **-TB1**. Und für die Messungen zwischen den Außenleitern den **Motor aus -XD13 abstecken**, sonst misst du die Motorwicklung.
2. **PELV-Trennklemme öffnen**: Sie verbindet L− (0 V) mit PE.
3. **24-V-Ebene brücken**: L+ und L− verbinden, damit die Prüfspannung nicht über der Elektronik liegt.
4. **Schalteinrichtungen schließen**: Hauptschalter -QB1, LS-Schalter, RCD, Schütze -QA2/-QA3 und -QA5. Spannungsfrei schließt du die Schütze von Hand. Sonst misst du nur bis zum offenen Kontakt.

> Achtung: Die Brücke auf der 24-V-Ebene ist nur für die spannungsfreie Messung. Steckt sie noch, wenn du wieder einschaltest, ist das ein **Kurzschluss**.`,
        },
        {
          type: 'text',
          title: 'Prüfspannung und Grenzwerte',
          body: `| Stromkreis | Prüfspannung | Vorgabewert |
|---|---|---|
| 230/400 V | **500 V DC** | **≥ 1 MΩ** |
| PELV 24 V | **250 V DC** | **≥ 0,5 MΩ** |

**Gemessen werden (Zeilen 1–12):**
- L1, L2, L3, N jeweils gegen PE (an -XD2)
- L1–L2, L1–L3, L2–L3, L1–N, L2–N, L3–N
- -X1:1 (L+) und -X1:6 (L−) jeweils gegen -XPE:1 (mit 250 V)

Neue Anlagen haben meist **hunderte MΩ**. Nach der Messung entlädt das Gerät die Anlage.`,
        },
        {
          type: 'text',
          title: 'Danach: zurückbauen!',
          body: `„Vorherige Maßnahmen rückgängig machen“ steht nicht umsonst im Protokoll:

- Brücke auf der 24-V-Ebene **entfernen**
- PELV-Trennklemme **schließen**
- Netzteil -TB1 **wieder anschließen**
- Schütze loslassen

Den Motor lässt du für die Drehfeldmessung noch abgesteckt.`,
        },
        {
          type: 'quiz',
          question: 'L1–N zeigt 0,03 MΩ. Was ist am wahrscheinlichsten?',
          options: ['Isolationsfehler im Kabel', 'Das Netzteil -TB1 ist noch angeschlossen', 'Die Prüfspannung ist zu hoch', 'Der RCD ist defekt'],
          correct: 1,
          explain: 'Das Netzteil hängt zwischen L1 und N – du misst seinen Eingang. Deshalb steht im Protokoll „Verbraucher abklemmen (Netzteil)“. 500 V können es außerdem beschädigen.',
        },
        {
          type: 'quiz',
          question: 'Welche Prüfspannung nimmst du für -X1:1 (L+) gegen -XPE:1?',
          options: ['50 V', '250 V', '500 V', '1000 V'],
          correct: 1,
          explain: 'Für den PELV-Kreis 250 V DC, Vorgabewert ≥ 0,5 MΩ.',
        },
      ],
    },
    {
      id: 'l-vde-spannung',
      title: 'Betriebsspannung und Drehfeld',
      goal: '9 Spannungen und das Drehfeld mit -QA5',
      minutes: 7,
      cards: [
        {
          type: 'text',
          title: 'Betriebsspannung',
          body: `Unter Spannung (Stecker gesteckt, -QB1 ein) misst du in Stellung **U** mit zwei Messspitzen:

| Messpunkte | Vorgabe |
|---|---|
| L1–L2, L1–L3, L2–L3 | 400 V AC |
| L1–N, L2–N, L3–N | 230 V AC |
| N–PE | 0 V AC |
| -X1:1 (L+) – -X1:6 (L−) | 24 V DC |
| -X1:1 (L+) – -XPE:1 | 24 V DC |

> Tipp: Schwankt L+ gegen PE oder zeigt Unsinn? Dann ist die PELV-Trennklemme noch offen. Die 24-V-Ebene hat dann keinen Bezug zu PE.`,
        },
        {
          type: 'text',
          title: 'Drehfeld an -XD13',
          body: `Die CEE-Steckdose **-XD13** für den Motor hängt **hinter -QA2/-QA3 und dem Wendeschütz -QA5/-QA6**. Ohne betätigten Schütz liegt dort **keine Spannung** an.

So misst du:
1. Motorstecker aus -XD13 ziehen und die **3-poligen Messspitzen** in L1, L2, L3 stecken.
2. NOT-AUS quittieren: -QA2/-QA3 ziehen an.
3. **-QA5 von Hand am Schütz betätigen** (Linksfahrt). Vorsicht, der Schaltschrank steht dabei unter Spannung: nur mit geeignetem Werkzeug und im Beisein der Elektrofachkraft.
4. Drehschalter **U**, Softkey **U3~**, ON/START.

Vorgabe laut Protokoll: **„Für Linksfahrt (-QA5 betätigt) muss das Rechtsdrehfeld an der Steckdose anliegen.“**

> Merke: Mit **-QA6** zeigt das Gerät ein **Linksdrehfeld**. Das ist richtig so, denn der Wendeschütz tauscht zwei Außenleiter, damit der Motor andersherum läuft.`,
        },
        {
          type: 'quiz',
          question: 'Du misst an -XD13 und das Gerät zeigt 0 V. Was fehlt am ehesten?',
          options: ['Der RCD hat ausgelöst', '-QA5 ist nicht betätigt (oder NOT-AUS nicht quittiert)', 'Die Isolation ist defekt', 'Der Offset fehlt'],
          correct: 1,
          explain: '-XD13 hängt hinter -QA2/-QA3 und dem Wendeschütz. Erst wenn NOT-AUS quittiert ist und -QA5 (von Hand) betätigt wird, liegt Spannung an.',
        },
        {
          type: 'quiz',
          question: 'Mit -QA5 betätigt zeigt das Gerät „Linksdrehfeld“. Bewertung?',
          options: ['ja – passt', 'nein – laut Protokoll muss bei -QA5 ein Rechtsdrehfeld anliegen'],
          correct: 1,
          explain: 'Dann sind in der Einspeisung zwei Außenleiter vertauscht. Der Schlitten würde bei „Linksfahrt“ nach rechts fahren!',
        },
      ],
    },
    {
      id: 'l-vde-rcd',
      title: 'RCD prüfen (IΔN, IF)',
      goal: 'Prüftaste, Berührungsspannung, Auslösezeit, Auslösestrom',
      minutes: 7,
      cards: [
        {
          type: 'text',
          title: 'Euer RCD: -FB1',
          body: `Laut Protokoll: **Nennstrom 16 A, Nennfehlerstrom 10 mA**. Laut Schaltplan **Typ A**. Er schützt die Steckdose -XD11.

1. **Prüftaste „T“** drücken: Der RCD muss auslösen. Das gehört zur Erprobung, ersetzt aber die Messung nicht. Danach wieder einschalten.
2. **Prüfstecker** in die Steckdose -XD11.
3. Am Gerät (Softkeys) die Daten des RCD einstellen: **10 mA, Typ A, 1×IΔN**, Kurvenform **~** (Sinus).`,
        },
        {
          type: 'text',
          title: 'Messen und bewerten',
          body: `**Stellung IΔN:** Start mit **„~“ am Prüfkopf**. Das Gerät misst zuerst die **Berührungsspannung UIΔN**, ohne dass der RCD auslöst, und löst ihn dann aus. Angezeigt wird die **Auslösezeit tA**.

**Stellung IF:** Start mit **„~“**. Der Prüfstrom steigt an, bis der RCD auslöst. Angezeigt wird der **Auslösestrom**.

| Messung | Vorgabe im Protokoll |
|---|---|
| Berührungsspannung | < 50 V AC |
| Auslösezeit | **≤ 200 ms** |
| Auslösestrom | **5–10 mA** (50–100 % von IΔN) |

> Achtung: Das Gerät zeigt als Grenze **< 300 ms**, euer Protokoll verlangt **≤ 200 ms**. Bewerte immer nach dem **Protokoll**. 245 ms wären am Gerät „ok“, im Protokoll aber **nein**.`,
        },
        {
          type: 'quiz',
          question: 'Am Gerät ist noch IΔN = 30 mA eingestellt. Was ist das Problem?',
          options: ['Kein Problem', 'Der 10-mA-RCD wird mit dem dreifachen Strom geprüft – die Auslösezeit bei IΔN ist so nicht nachgewiesen', 'Der RCD geht kaputt', 'Die Berührungsspannung wird zu klein'],
          correct: 1,
          explain: 'Geprüft wird mit dem Nennfehlerstrom des eingebauten RCD: 10 mA.',
        },
        {
          type: 'quiz',
          question: 'Auslösestrom gemessen: 7,4 mA. Bewertung?',
          options: ['ja', 'nein – zu klein', 'nein – zu groß'],
          correct: 0,
          explain: 'Zwischen 5 und 10 mA (50–100 % von 10 mA) – in Ordnung.',
        },
      ],
    },
    {
      id: 'l-vde-zln',
      title: 'Überstromschutz (ZL-N)',
      goal: 'Kurzschlussstrom IK und Abschaltbedingung',
      minutes: 6,
      cards: [
        {
          type: 'text',
          title: 'Löst die Sicherung schnell genug aus?',
          body: `Bei einem Kurzschluss muss die Sicherung **-FC1 (B 10 A)** sofort auslösen. Dafür muss genug Strom fließen.

Euer Protokoll misst die **Netzinnenimpedanz ZL-N** (L1–N) an der Steckdose und berechnet daraus den Kurzschlussstrom:

**IK = U / ZI**

**Abschaltbedingung:** Ein B-Automat löst ab **5 × IN** sofort aus. Mit 30 % Sicherheitszuschlag steht im Protokoll:

**130 % × 5 × 10 A = 65 A** → IK muss mindestens 65 A sein.

> Merke: Warum nicht ZL-PE? Der Messstrom L→PE fließt über den Fehlerstrom-Schutzschalter, und euer 10-mA-RCD würde sofort auslösen. ZL-N misst L–N und lässt den RCD in Ruhe.`,
        },
        {
          type: 'text',
          title: 'Am Gerät',
          body: `1. Drehschalter auf **ZL-N**, Prüfstecker in -XD11.
2. Softkey mit der Sicherung: **10 A, Typ B** einstellen (Querschnitt 1,5 mm²).
3. Mit **„▽“ am Prüfkopf** (oder ON/START) starten. Das Gerät zeigt **ZL-N** in Ω und **IK** in A.

Das Gerät zeigt bei der Einstellung **„IK: 2/3 Z“** die Grenze **IK > 75 A** an (5 × 10 A × 1,5). Das ist strenger als die 65 A im Protokoll. Eingetragen wird nach dem Protokoll.`,
        },
        {
          type: 'quiz',
          question: 'ZI = 0,55 Ω, U = 230 V. Wie groß ist IK – und ist die Abschaltbedingung erfüllt?',
          options: ['42 A – nein', '126 A – ja', '418 A – ja', '4,2 A – nein'],
          correct: 2,
          explain: 'IK = 230 V / 0,55 Ω ≈ 418 A. Das ist weit über 65 A → ja.',
        },
      ],
    },
    {
      id: 'l-vde-abschluss',
      title: 'Funktionskontrolle und Abschluss',
      goal: 'Rückbau, Funktion, Protokoll, Übergabe',
      minutes: 5,
      cards: [
        {
          type: 'text',
          title: 'Zum Schluss',
          body: `1. Messzubehör entfernen, **Motorstecker wieder in -XD13**.
2. Alles betriebsbereit: Netzteil angeschlossen, Trennklemme geschlossen, keine Brücke, alle LS-Schalter und der RCD ein.
3. **Erprobung von Hand** (Pneumatik: Dichtheit bei 3 bar, Betriebsdruck 5 bar, Handhilfsbetätigung, Drosseln …).
4. **Funktionskontrolle**: NOT-AUS, Tippbetrieb, Automatikbetrieb, Signal- und Meldeleuchten.
5. Protokoll: Prüfgerät eintragen und ankreuzen: **„Diese Anlage entspricht den anerkannten Regeln der Elektrotechnik und ist mängelfrei“** – ja oder nein. Unterschreiben.

> Prüfung: Zur Übergabe gehören die Sicherheitsunterweisung, die Einweisung in die Anlage und die aktuellen Unterlagen: Protokolle, Stromlaufplan, GRAFCET, Operandenliste, Pneumatikplan.`,
        },
        {
          type: 'quiz',
          question: 'Bei der Besichtigung steht -FC7 auf 0,40 A, der Motor hat 0,16 A Bemessungsstrom. Was tust du?',
          options: ['Nichts – höher ist sicherer', 'Auf 0,16 A einstellen (bzw. als Mangel notieren)', '-FC7 überbrücken', 'Den RCD tauschen'],
          correct: 1,
          explain: 'Der Motorschutz wird auf den Bemessungsstrom des Motors eingestellt – sonst schützt er die Wicklung nicht. Das steht auch als Punkt 16 in eurer Besichtigung.',
        },
      ],
    },
  ],
};
