/**
 * Kapitel 11: Erstprüfung nach DIN VDE 0100-600 am Schaltschrank des Achsenmodells.
 */
import type { Chapter } from './types';

export const VDE_CHAPTER: Chapter = {
  id: 'k11',
  title: 'Prüfen nach VDE 0100-600',
  icon: '🔍',
  lessons: [
    {
      id: 'l-vde-ablauf',
      title: 'Warum und wie prüfen?',
      goal: 'Besichtigen, Erproben, Messen – in der richtigen Reihenfolge',
      minutes: 6,
      cards: [
        {
          type: 'text',
          title: 'Erstprüfung vor der Inbetriebnahme',
          body: `Bevor eine elektrische Anlage zum ersten Mal eingeschaltet und benutzt wird, muss sie nach **DIN VDE 0100-600** geprüft werden (Erstprüfung). Das gilt auch nach einer **Erweiterung, Änderung oder Instandsetzung**.

Ziel: Die Schutzmaßnahmen wirken. Bei einem Fehler darf niemand einen gefährlichen Schlag bekommen.

> Prüfung: In eurem Heft steht, dass das Protokoll der Vorbereitung **am Prüfungstag mitgebracht** werden muss und dass **für die Inbetriebnahme am Prüfungstag ein weiteres Protokoll** ausgefüllt wird. Du prüfst also mindestens zweimal.`,
        },
        {
          type: 'text',
          title: 'Die drei Teile',
          body: `1. **Besichtigen**: ohne Messgerät. Stimmen Unterlagen, Betriebsmittel, Leitungen, Klemmen, Kennzeichnung, Abdeckungen und Sicherungen?
2. **Erproben**: Funktionen testen, z. B. die Prüftaste des RCD, NOT-AUS, die Funktion der Anlage.
3. **Messen**: mit dem Installationstester (Prüfgerät nach DIN EN 61557 / VDE 0413).

Messreihenfolge:

| Zustand | Messung | Stellung am Gerät |
|---|---|---|
| **spannungsfrei** | Durchgängigkeit des Schutzleiters | **RLO** |
| **spannungsfrei** | Isolationswiderstand | **RISO** |
| unter Spannung | RCD: Berührungsspannung, Auslösezeit (Auslösestrom) | **IΔN** (**IF**) |
| unter Spannung | Spannung und Drehfeld | **U** |

> Merke: Erst die spannungsfreien Messungen. Ist der Schutzleiter unterbrochen, wäre es gefährlich, die Anlage einzuschalten.`,
        },
        {
          type: 'text',
          title: 'Sicherheit: die 5 Sicherheitsregeln',
          body: `Für die spannungsfreien Messungen gilt:

1. **Freischalten**: Hier den **CEE-Stecker ziehen**.
2. **Gegen Wiedereinschalten sichern**: Den Stecker in Sichtweite ablegen oder abdecken, sodass niemand ihn einsteckt.
3. **Spannungsfreiheit feststellen**: Zweipolig messen, z. B. mit dem Prüfgerät in Stellung **U** an den Einspeiseklemmen **-XD2**.
4. Erden und kurzschließen
5. Benachbarte, unter Spannung stehende Teile abdecken oder abschranken

Regel 4 und 5 sind bei einem steckerfertigen Schaltschrank in der Regel nicht nötig. Sie gehören aber zu den 5 Regeln und werden oft abgefragt.

> Tipp: Das Prüfgerät erkennt beim Messen von RLO und RISO Fremdspannung und sperrt die Messung. Darauf verlassen darfst du dich aber nicht: Spannungsfreiheit stellst du immer selbst fest.`,
        },
        {
          type: 'quiz',
          question: 'Welche Messung machst du zuerst?',
          options: ['RCD-Auslösezeit', 'Drehfeld', 'Durchgängigkeit des Schutzleiters', 'Spannung an der Steckdose'],
          correct: 2,
          explain: 'Zuerst die spannungsfreien Messungen, und von denen zuerst den Schutzleiter. Ohne intakten Schutzleiter ist jede Messung unter Spannung gefährlich.',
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
      title: 'Das Prüfgerät',
      goal: 'Welche Stellung am Drehschalter wofür?',
      minutes: 6,
      cards: [
        {
          type: 'text',
          title: 'Der Funktionsdrehschalter',
          body: `Bei Installationstestern wie dem **PROFITEST** von Gossen Metrawatt wählst du die Messung mit einem Drehschalter:

| Stellung | Misst … | Bei eurer Prüfung |
|---|---|---|
| **U** | Spannung, Frequenz, Drehfeld | Spannungsfreiheit, **Drehfeld** an -XD13 |
| **IΔN** | RCD: Berührungsspannung **UIΔN** und Auslösezeit **tA** | **ja**, an Steckdose -XD11 |
| **IF** | RCD-Auslösestrom (ansteigender Strom) | ja (steht im Protokoll Teil 1) |
| **ZL-PE** | Schleifenimpedanz → Abschaltbedingung | nicht gefordert (RCD vorhanden) |
| **ZL-N** | Netzinnenimpedanz L–N | nein |
| **RE** | Erdungswiderstand | nein |
| **RLO** | Niederohm: **Schutzleiter** | **ja**, 8 Strecken |
| **RISO** | **Isolationswiderstand** | **ja**, L1/L2/L3/N gegen PE |

> Achtung: Das ist der Funktionsumfang der PROFITEST-Familie. **Reihenfolge der Stellungen, Tasten und Menüs eures Modells** (z. B. MTECH+, MXTRA, INTRO) können abweichen. Schau es dir an eurem Gerät an.`,
        },
        {
          type: 'text',
          title: 'Zubehör',
          body: `- **Prüfstecker** mit Schuko-Einsatz: für Messungen an der Steckdose (U, IΔN, IF, ZL-PE)
- **Messleitungen mit Prüfspitzen / Krokodilklemmen**: für RLO und RISO an Klemmen und Gehäuseteilen
- **Drehstrom-Adapter** (CEE): für Spannung/Drehfeld an der CEE-Steckdose -XD13

**Vor dem Messen das Gerät prüfen:** Sichtprüfung (Gehäuse, Leitungen), Batterie ok, Prüfplakette/Kalibrierung gültig. Am besten einmal an einer bekannten Spannungsquelle testen.`,
        },
        {
          type: 'quiz',
          question: 'Du willst die Durchgängigkeit des Schutzleiters messen. Auf welche Stellung drehst du?',
          options: ['RISO', 'RLO', 'ZL-PE', 'RE'],
          correct: 1,
          explain: 'RLO = Niederohmmessung (R „low“). RISO wäre der Isolationswiderstand, ZL-PE die Schleifenimpedanz unter Spannung.',
        },
        {
          type: 'quiz',
          question: 'Mit welcher Stellung prüfst du das Drehfeld an der CEE-Steckdose?',
          options: ['IΔN', 'U', 'RLO', 'ZL-N'],
          correct: 1,
          explain: 'In Stellung U zeigt das Gerät Spannungen und – mit Drehstromadapter – die Drehrichtung an.',
        },
      ],
    },
    {
      id: 'l-vde-pe',
      title: 'Schutzleiter messen (RLO)',
      goal: 'Niederohmig und durchgängig – mit Berechnung',
      minutes: 8,
      cards: [
        {
          type: 'text',
          title: 'Worum geht es?',
          body: `Alle berührbaren leitfähigen Teile (Gehäuse, Montageplatte, Tür, Gestell, Netzteil, Motor) müssen **niederohmig** mit dem Schutzleiter verbunden sein. Nur dann löst bei einem Körperschluss die Schutzeinrichtung aus, und es bleibt keine gefährliche Berührungsspannung stehen.

Gemessen wird immer **vom PE-Kontakt des CEE-Steckers** zum jeweiligen Teil, so wie in der Tabelle eures Protokolls.

Vorgaben aus euren Unterlagen: **Messstrom mindestens 200 mA** bei **4–24 V**. Gemessen wird **spannungsfrei**.`,
        },
        {
          type: 'text',
          title: 'So misst du',
          body: `1. Anlage freischalten (Stecker ziehen) und Spannungsfreiheit feststellen.
2. Drehschalter auf **RLO**.
3. **Offset / Nullabgleich**: Beide Messspitzen zusammenhalten und abgleichen. Das Gerät zieht den Widerstand der Messleitungen (oft 0,05–0,1 Ω) danach selbst ab.
4. Spitze 1 an den PE-Kontakt des CEE-Steckers, Spitze 2 an das Teil, **blanke** Stelle, Lack abkratzen bzw. am PE-Bolzen messen.
5. **START**. Das Gerät misst in beiden Stromrichtungen (±) und zeigt den größeren Wert.
6. Wert ins Protokoll, mit dem berechneten Wert vergleichen.

> Achtung: Beim Messen an der Tür oder am Gestell die Teile bewegen. Ein Wackelkontakt zeigt sich oft erst dann.`,
        },
        {
          type: 'text',
          title: 'Erwarteten Widerstand berechnen',
          body: `Formel aus euren Unterlagen:

**R = Länge · R′ + Anzahl Klemmstellen · 15 mΩ**

R′ für Kupfer bei 30 °C:

| Querschnitt | R′ |
|---|---|
| 1,5 mm² | 12,5755 mΩ/m |
| 2,5 mm² | 7,5661 mΩ/m |
| 4 mm² | 4,7392 mΩ/m |

Beispiel aus dem Heft: CEE-Stecker → Stecker -XD13, 1,5 mm², 0,6 m + 0,5 m = **1,1 m**, **6** Klemmstellen:

R = 1,1 m · 12,5755 mΩ/m + 6 · 15 mΩ = 13,833 mΩ + 90 mΩ = **103,833 mΩ**

**Bewertung:** Liegt der Messwert **unter oder etwa beim** berechneten Wert, ist der Schutzleiter **i. O.** Liegt er **deutlich darüber** oder zeigt das Gerät „unterbrochen“, ist er **n. i. O.** Dann suchst du die Ursache: lose Klemme, fehlende Verbindung, Lack. Euer Prüfungsausschuss kann auch einen eigenen Vorgabewert nennen.`,
        },
        {
          type: 'quiz',
          question: 'Schaltschranktür: 1,4 m Leitung 1,5 mm², 6 Klemmstellen. Welcher Widerstand ist zu erwarten?',
          options: ['17,6 mΩ', '90,0 mΩ', '107,6 mΩ', '1,076 Ω'],
          correct: 2,
          explain: '1,4 m · 12,5755 mΩ/m = 17,6 mΩ, plus 6 · 15 mΩ = 90 mΩ, zusammen 107,6 mΩ.',
        },
        {
          type: 'quiz',
          question: 'Du hast den Offset vergessen. Was passiert?',
          options: ['Die Messung startet nicht', 'Der Messwert ist um den Widerstand der Messleitungen zu groß', 'Der Messwert ist zu klein', 'Nichts – der Offset ist nur für RISO'],
          correct: 1,
          explain: 'Ohne Nullabgleich misst du die Messleitungen mit, das sind oft 70–100 mΩ. Bei Sollwerten um 100 mΩ kann das aus einem guten Ergebnis ein schlechtes machen.',
        },
      ],
    },
    {
      id: 'l-vde-iso',
      title: 'Isolationswiderstand (RISO)',
      goal: 'Prüfspannung, Grenzwerte und Vorbereitung',
      minutes: 8,
      cards: [
        {
          type: 'text',
          title: 'Prüfspannung und Grenzwerte',
          body: `Bei der Isolationsmessung legt das Gerät eine **Gleichspannung** zwischen die aktiven Leiter und PE und misst den Widerstand der Isolierung.

| Nennspannung des Stromkreises | Prüfspannung | Grenzwert |
|---|---|---|
| SELV / PELV (z. B. 24 V) | **250 V DC** | **≥ 0,5 MΩ** |
| bis 500 V (230/400 V) | **500 V DC** | **≥ 1 MΩ** |
| über 500 V | 1000 V DC | ≥ 1 MΩ |

Bei einer neuen, trockenen Anlage misst man meist **hunderte MΩ**. Werte knapp über 1 MΩ sind zwar „i. O.“, deuten aber auf ein Problem hin.`,
        },
        {
          type: 'text',
          title: 'Vorbereitung – das wird oft vergessen!',
          body: `1. **Spannungsfrei**: Stecker gezogen, Spannungsfreiheit festgestellt.
2. **Hauptschalter -QB1 EIN**, damit alles dahinter mitgemessen wird. Sonst misst du nur bis zum Schalter.
3. **Empfindliche Elektronik abklemmen**: Netzteil -TB1, SPS, Steckernetzteile. 500 V können sie beschädigen, und ihre Entstörkondensatoren verfälschen den Messwert.
4. Messen: **L1, L2, L3 und N jeweils gegen PE**, so stehen sie auch im Protokoll.
5. **PELV-Kreis (24 V)**: Bei euch verbindet die **Trennklemme -X_PELV** den 0-V-Leiter mit PE. Für die Messung öffnen, mit **250 V** messen und danach **wieder schließen**!
6. **Zurückbauen**: Netzteil wieder anschließen, Trennklemme schließen.

> Merke: Hinter offenen Schützen (QA2, QA3, QA5, QA6) wird nicht mitgemessen. Die Motorleitung prüfst du deshalb zusätzlich an -XD3/-XD13 bzw. am Motorabgang.`,
        },
        {
          type: 'quiz',
          question: 'Welche Prüfspannung nimmst du für L1 gegen PE in eurem 400-V-Schaltschrank?',
          options: ['50 V', '250 V', '500 V', '1000 V'],
          correct: 2,
          explain: 'Für Stromkreise bis 500 V Nennspannung: 500 V DC, Grenzwert ≥ 1 MΩ.',
        },
        {
          type: 'quiz',
          question: 'Du misst N gegen PE: 0,38 MΩ. Was gilt?',
          options: ['i. O., weil größer 0', 'i. O., weil über 0,25 MΩ', 'n. i. O., weil unter 1 MΩ', 'Messung wiederholen mit 1000 V'],
          correct: 2,
          explain: 'Bei 500 V Prüfspannung muss der Isolationswiderstand mindestens 1 MΩ betragen. 0,38 MΩ: Mangel, Fehler suchen (gequetschte Ader, Feuchtigkeit, falsch angeschlossenes Gerät).',
        },
      ],
    },
    {
      id: 'l-vde-rcd',
      title: 'RCD prüfen (IΔN, IF)',
      goal: 'Berührungsspannung, Auslösezeit, Auslösestrom',
      minutes: 7,
      cards: [
        {
          type: 'text',
          title: 'Euer RCD: -FB1, 10 mA, Typ A',
          body: `Im Schaltplan sitzt vor der Steckdose -XD11 ein **RCD (Fehlerstrom-Schutzschalter) mit IΔN = 10 mA, Typ A**.

Am Prüfgerät stellst du **genau diese Werte** ein:
- **IΔN = 10 mA** (nicht 30 mA!)
- **Typ A**
- **UL = 50 V** (vereinbarte Grenze der Berührungsspannung, für besondere Bereiche 25 V)

Dann den **Prüfstecker in die Steckdose -XD11**, Stellung **IΔN**, START.`,
        },
        {
          type: 'text',
          title: 'Was das Gerät misst – und die Grenzwerte',
          body: `1. **UIΔN** – die Berührungsspannung, die bei Fehlerstrom IΔN am Gehäuse entstehen würde. Das Gerät misst sie mit kleinem Strom, **ohne** dass der RCD auslöst. Sie muss **≤ UL (50 V)** sein.
2. **tA** – die **Auslösezeit** bei IΔN. Für einen normalen (nicht selektiven) RCD: **≤ 300 ms**. Typisch sind 10–40 ms.
3. **IF** (Stellung IF) – der **Auslösestrom**: Das Gerät erhöht den Strom, bis der RCD auslöst. Er muss zwischen **50 % und 100 % von IΔN** liegen, also bei euch zwischen **5 und 10 mA**.

Nach jeder Auslösung musst du den RCD **wieder einschalten**.

> Merke: Die **Prüftaste „T“** am RCD gehört zur **Erprobung**. Sie zeigt nur, dass die Mechanik auslöst, und ersetzt die Messung nicht.`,
        },
        {
          type: 'text',
          title: 'Und die Schleifenimpedanz (ZL-PE)?',
          body: `Mit **ZL-PE** prüft man, ob bei einem Körperschluss die **Sicherung** schnell genug auslöst (Abschaltbedingung): Zs ≤ U0 / Ia.

In euren Unterlagen (Teil 1) steht dazu: Ist zusätzlich zu den Überstromschutzeinrichtungen ein **RCD** in der Anlage, ist die Überprüfung des Schutzes durch automatisches Abschalten **nicht zwingend erforderlich**. Die Durchgängigkeit und Niederohmigkeit des Schutzleiters schon.

Hinter einem 10-mA-RCD würde der Messstrom L–PE den RCD außerdem sofort auslösen.`,
        },
        {
          type: 'quiz',
          question: 'Am Prüfgerät ist noch IΔN = 30 mA eingestellt. Was ist das Problem?',
          options: ['Kein Problem, 30 mA ist Standard', 'Der 10-mA-RCD wird mit dem dreifachen Strom geprüft – die Messung passt nicht zum Gerät', 'Der RCD kann dabei kaputtgehen', 'Die Berührungsspannung wird zu klein angezeigt'],
          correct: 1,
          explain: 'Geprüft wird immer mit dem Bemessungsfehlerstrom des eingebauten RCD. Mit 30 mA löst ein 10-mA-RCD natürlich aus, die Auslösezeit bei IΔN hast du damit aber nicht nachgewiesen.',
        },
        {
          type: 'quiz',
          question: 'Gemessen: UIΔN = 0,3 V, tA = 22 ms. Bewertung?',
          options: ['i. O.', 'n. i. O. – tA zu kurz', 'n. i. O. – UIΔN zu klein'],
          correct: 0,
          explain: 'UIΔN ≤ 50 V und tA ≤ 300 ms – beides erfüllt. „Zu schnell“ gibt es nicht.',
        },
      ],
    },
    {
      id: 'l-vde-drehfeld',
      title: 'Drehfeld, Erprobung, Protokoll',
      goal: 'Rechtsdrehfeld und alles sauber dokumentieren',
      minutes: 6,
      cards: [
        {
          type: 'text',
          title: 'Drehfeld an -XD13',
          body: `Der Motor -MA10 hängt an der CEE-Steckdose **-XD13**. An einer Drehstromsteckdose muss ein **Rechtsdrehfeld** (L1 → L2 → L3) anliegen.

Messen: Anlage einschalten, Drehschalter auf **U**, **Drehstrom-Adapter** an -XD13, START. Das Gerät zeigt die Spannungen (ca. 400 V zwischen den Außenleitern) und die Drehrichtung.

> Achtung: Bei einem **Linksdrehfeld** läuft der Motor falsch herum. Bei eurer Achse würde **QA5 nach rechts statt nach links** fahren, und die Endlagenabschaltung über BG11/BG13 würde in der falschen Richtung greifen. Der Schlitten fährt dann in den Anschlag!`,
        },
        {
          type: 'text',
          title: 'Erprobung',
          body: `Zum Schluss erprobst du die Funktionen:

- **Funktion der Anlage** nach Schaltplan, z. B. Einricht- und Automatikbetrieb, Leuchtmelder
- **RCD-Prüftaste** drücken: Der RCD muss auslösen. Danach wieder einschalten.
- **NOT-AUS**: Die Anlage muss stoppen, und erst nach Quittieren (SJ2) darf es weitergehen.`,
        },
        {
          type: 'text',
          title: 'Das Protokoll',
          body: `Ins Protokoll gehören:

- **Anlagendaten**, Prüfer, Datum, Art der Prüfung (Neuanlage, Änderung …)
- **Besichtigung**: jeder Punkt OK / nicht OK
- **Messwerte** mit Bewertung: Schutzleiter (berechnet und gemessen), Isolation L1/L2/L3/N gegen PE, RCD (UIΔN, tA, ggf. IF), Drehfeld
- **Erprobung**
- **Verwendete Messgeräte** (Fabrikat und Typ, z. B. „Gossen Metrawatt PROFITEST …“)
- **Ergebnis**: mängelfrei oder Mängel (welche?), Unterschriften

> Prüfung: Das Protokoll gehört in deinen Schnellhefter. Trag Messwerte immer **sofort** ein. Nachträglich „aus dem Kopf“ geht schief.`,
        },
        {
          type: 'quiz',
          question: 'Das Gerät zeigt an -XD13 „Linksdrehfeld“. Was tust du?',
          options: ['Im Protokoll i. O. eintragen, Motor läuft ja', 'Mangel: zwei Außenleiter tauschen (spannungsfrei!), danach erneut messen', 'Den RCD tauschen', 'Die Isolationsmessung wiederholen'],
          correct: 1,
          explain: 'Ein Linksdrehfeld ist ein Mangel. Spannungsfrei zwei Außenleiter tauschen und das Drehfeld erneut prüfen.',
        },
      ],
    },
  ],
};
