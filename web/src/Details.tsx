import Skyline from "./Skyline";
import { Download } from "lucide-react";
import { type Study, type T, num, clock, pilotResult } from "./model";
const sources = [
  [
    "VBB Verkehrsverbund Berlin-Brandenburg GmbH",
    "GTFS · CC BY 4.0",
    "vbb-fahrplandaten-via-gtfs",
  ],
  [
    "Amt für Statistik Berlin-Brandenburg / Einwohnerdichte 2025 (Umweltatlas)",
    "CC BY 3.0 DE",
    "einwohnerdichte-2025-umweltatlas-wfs-b2654f6b",
  ],
  [
    "Amt für Statistik Berlin-Brandenburg / Lebensweltlich orientierte Räume (LOR) (01.01.2021)",
    "CC BY 3.0 DE",
    "lebensweltlich-orientierte-raume-lor-01-01-2021-wfs-34c86848",
  ],
  [
    "Senatsverwaltung für Mobilität, Verkehr, Klimaschutz und Umwelt / Fußgängernetz",
    "DL-DE Zero 2.0",
    "fussgangernetz-wfs-f1995e5e",
  ],
  [
    "Senatsverwaltung für Stadtentwicklung, Bauen und Wohnen / Schulen",
    "DL-DE Zero 2.0",
    "schulen-wfs-ebc64e18",
  ],
  ["IHK Berlin / Gewerbedaten", "CC0", "gewerbedaten-ihkberlin"],
];
export default function Details({
  t,
  de,
  study,
}: {
  t: T;
  de: boolean;
  study: Study;
}) {
  const data = study.areas.Berlin;
  const { pilot } = study;
  const [work, board, school] = pilot.departures.map((_, i) =>
    pilotResult(study, i, de),
  );
  const banner = (title: string, caption: string) => (
    <header className="method-sky">
      <section>
        <h1>{title}</h1>
        <p>{caption}</p>
      </section>
      <Skyline line="B" />
    </header>
  );

  return (
    <article className="story">
      {banner(
        t("So haben wir getestet", "How we tested the idea"),
        t(
          "Wir testen eine zusätzliche Fahrt pro Vorschlag. Dadurch können bisher erfolglose Startzeiten zum Einstieg innerhalb von 15 Minuten führen.",
          "We test one extra trip at a time. This can make it possible to board within 15 minutes from start times that previously failed.",
        ),
      )}
      <section className="detail prose">
        <h2>
          {t(
            "Vier Ziele · 5. und 7. Januar 2027",
            "Four objectives · 5 and 7 January 2027",
          )}
        </h2>
        <p>
          {t(
            "Für jeden Wohnblock verbinden wir alle Startzeiten von 06:30 bis 08:30, bei denen nach höchstens zwölf Minuten Fußweg und insgesamt höchstens 15 Minuten der Einstieg gelingt. Alle Verkehrsmittel und Richtungen zählen. Jede zusätzliche BVG-Busfahrt kopiert die frühere von zwei Fahrten mit demselben Haltemuster und 16–40 Minuten Abstand. Wir prüfen volle Minuten mit beidseits mindestens vier Minuten Abstand, wenn ein möglicher Einstieg zur untersuchten Zeit passt. Fälle ohne Zugewinn bleiben in der Auswertung.",
            "We combine all start intervals from 06:30 to 08:30 in each block with at most twelve minutes of walking and fifteen minutes to board, in any direction or mode. Each additional BVG bus copies the earlier of two trips with matching stops and permissions 16–40 minutes apart. We test whole minutes at least four minutes from either trip with a possible pickup in the search window. Zero gains remain in the analysis.",
          )}
        </p>
        <p>
          {t(
            "Neue Sekunden je Block mal Einwohner, geteilt durch 7.200, ergeben die zusätzliche Erreichbarkeit. Reichweite zählt jeden betroffenen Block einmal nach Bevölkerung. Wir testen auch den Zugewinn in Blöcken unter 80 % Ausgangserfolg und die Wirkung pro Fahrminute. Jedes Ziel und jeder Wohnbezirk erhält eine eigene Rangfolge.",
            "New seconds per block times population, divided by 7,200, give added access. Reach counts the population of each affected block once. We also measure access gains in blocks initially below 80% success and access per scheduled minute. Each objective and home district gets a new ranking.",
          )}
        </p>
        <figure className="interval-example">
          <figcaption>
            {t(
              "Beispiel: Abfahrt um 07:15, Fußweg fünf Minuten",
              "Example: 07:15 departure and a five-minute walk",
            )}
          </figcaption>
          <p>
            07:00 <span aria-hidden="true">━━</span> 07:10{" "}
            <span aria-hidden="true">···</span> 07:15
          </p>
          <p>
            {t(
              "Wer zwischen 07:00 und 07:10 losgeht, kann in höchstens 15 Minuten einsteigen. Wir zählen aus dieser Spanne nur die Zeit, in der zuvor kein Einstieg möglich war.",
              "Leaving between 07:00 and 07:10 allows boarding within 15 minutes. Only parts of that interval where boarding previously failed count as a gain.",
            )}
          </p>
        </figure>
        <h2>{t("Was Berlin damit prüfen kann", "What Berlin can test")}</h2>
        <p>
          {t(
            "Welche Lücken verdienen eine Ortsprüfung? Wo ändern Fußwege die Priorität? Der Zehn-Minuten-Takt im Nahverkehrsplan beschreibt die Bedienhäufigkeit. Unsere 15 Minuten umfassen Gehen und Warten und sind kein amtlicher Standard.",
            "Which gaps merit a site visit? Where do walks change priorities? The ten-minute network describes service frequency. Our independent 15-minute test includes walking and waiting and is not an official standard.",
          )}{" "}
          <a href="https://www.berlin.de/sen/uvk/mobilitaet-und-verkehr/verkehrsplanung/oeffentlicher-personennahverkehr/nahverkehrsplan/">
            Nahverkehrsplan Berlin
          </a>
        </p>
        <p>
          {t(
            "Ein unabhängiges Rechenverfahren bestätigt die Einstiegswerte. 36 Vergleiche ab Haltestelle stimmen mit dem VBB-Rohfahrplan überein. Ein zweiter Router bestätigte bei denselben 36 Starts alle Ankunftszeiten an erreichbaren OSZ. Gleiche Quelldaten, keine Ortsprüfung. Die Zielberechnung bündelt Umstiegsregeln je Haltestellenpaar. Einzelne linien- oder fahrtbezogene Umstiege können im Modell zu früh oder zu spät möglich sein. Geplante Anschlüsse sind nicht garantiert.",
            "Independent arithmetic confirmed boarding totals. All 36 platform checks matched the raw VBB timetable. A second router confirmed every reachable school arrival at the same 36 starts. Both use the same source. No field checks. Destination routing combines transfer rules by stop pair. Individual route- or trip-specific connections can be too early or too late in this model. Timed connections are not guaranteed.",
          )}
        </p>
        <details>
          <summary>
            {t("Neue Daten herunterladen", "Download new data")}
          </summary>
          {[
            "manifest.json",
            "sources.json",
            "quality.json",
            "network.json.gz",
            "candidates.csv.gz",
            "rankings.csv.gz",
            "areas.csv.gz",
            "scenarios.csv.gz",
            "destinations.csv",
            "destinations.json",
            "timetable.csv",
            "school-check.csv",
            "boarding-audit.json",
            "representative.json",
            "validation.json",
            "areas.geojson",
            "leaders.json",
            "summary.json",
          ].map((f) => (
            <p key={f}>
              <a download href={"./v2/" + f}>
                {f}
              </a>
            </p>
          ))}
        </details>
        <h2>
          {t(
            "Frühere Studie · Raster mit 24 Starts",
            "Legacy study · 24 sampled starts",
          )}
        </h2>
        <ol className="process">
          {[
            [
              t("Zu Hause losgehen", "Leave home"),
              t(
                "Wir starten morgens in verschiedenen Wohnblöcken in Berlin. Wir zählen auch die Zeit zu Fuß und an der Haltestelle.",
                "We start in neighbourhoods across Berlin at different times in the morning. Walking and waiting both count.",
              ),
            ],
            [
              t("Eine Lücke finden", "Find a gap"),
              t(
                "Wir haben 480 Lücken von 16 bis 40 Minuten im Fahrplan am Dienstagmorgen gefunden und 6.435 zusätzliche Abfahrten einzeln getestet.",
                "We found 480 gaps of 16 to 40 minutes between Tuesday morning buses. We tried 6,435 possible departures, one at a time.",
              ),
            ],
            [
              t("Einen Bus hinzufügen", "Try one extra bus"),
              t(
                "Schafft man es für mindestens eine Startzeit neu in 15 Minuten in Bus oder Bahn? Dann zählen wir die Bewohner des Blocks einmal pro Vorschlag.",
                "If the extra bus lets people board within 15 minutes for at least one start time that previously failed, we count the residents of that block once.",
              ),
            ],
          ].map(([label, body]) => (
            <li key={label}>
              <h2>{label}</h2>
              <p>{body}</p>
            </li>
          ))}
        </ol>
        <p>
          {t(
            "Alle Ergebnisse sind Schätzungen. Der zusätzliche Bus fährt nur in unserer Simulation.",
            "These are estimates. The extra bus runs only in our simulation.",
          )}
        </p>
        <section className="pilot-study">
          <h2>
            {t(
              "Eine Linie, drei verschiedene Bestzeiten",
              "One line, three different best times",
            )}
          </h2>
          <p>
            {t(
              "Was bringt ein zusätzlicher Bus auf der Linie 395 ab S Mahlsdorf? Für Mahlsdorf Nord haben wir drei Abfahrten genauer untersucht. Welche am meisten hilft, hängt vom Ziel ab.",
              "What would another 395 from S Mahlsdorf change? We looked closely at three departures for Mahlsdorf Nord. The best time depends on the goal.",
            )}
          </p>
          <>
            {[
              [
                t(
                  "Erreichbare Gewerbeeinträge in 45 Minuten im Mittel",
                  "Average business registrations within 45 minutes",
                ),
                work.workBefore,
                work.workAfter,
              ],
              [
                t(
                  "Starts mit Einstieg in 15 Minuten",
                  "Starts with boarding within 15 minutes",
                ),
                board.boardingBefore,
                board.boardingAfter,
              ],
              [
                t(
                  "Starts mit Ankunft an einer Berufsschule bis 08:00 Uhr",
                  "Starts reaching a vocational school by 08:00",
                ),
                school.schoolBefore,
                school.schoolAfter,
              ],
            ].map(([label, before, after], i) => (
              <dl key={i}>
                <dt>
                  <time>{clock(pilot.departures[i])}</time>
                  {label}
                </dt>
                <dd>
                  {before} → <strong>{after}</strong>
                </dd>
              </dl>
            ))}
          </>
          <p>
            {t(
              "Links steht der bisherige Wert, rechts der Wert mit Zusatzfahrt. Hier zählt jede Startzeit. In der Rangliste zählt jede Person nur einmal. Die drei Bestzeiten blieben auch bei langsamerem und schnellerem Gehen, einminütigen Startabständen und am Donnerstag gleich.",
              "Each row compares the timetable with and without the extra bus, starting with the existing service. Here we count each start, while the ranking counts each resident once. The same three times won when we varied walking speed, tested starts every minute or used Thursday’s timetable.",
            )}
          </p>
          <a href="?view=map&area=10400938&metric=schools&day=tue">
            {t(
              "Schulwege in Mahlsdorf Nord ansehen",
              "Explore school access in Mahlsdorf Nord",
            )}
          </a>
        </section>
        <details>
          <summary>
            {t("Wie entsteht die Rangliste?", "How are the lines ranked?")}
          </summary>
          <p>
            {t(
              "Bei „Nur bei häufigen Lücken“ zählen wir Wohnblöcke, in denen bisher weniger als 80 % der 24 Starts gelingen. Mindestens fünf Starts scheitern dort. Diese Grenze haben wir für den Vergleich gewählt. Sie ist kein offizieller Versorgungsstandard. Ein einziger neuer Einstieg genügt weiterhin, damit der Block zählt.",
              "Frequent gaps means boarding succeeds for fewer than 80% of 24 starts in a block. At least five starts fail. We chose this threshold for comparison. It is not an official service standard. One newly successful start still qualifies a block.",
            )}
          </p>
          <p>
            {t(
              "Wir betrachten nummerierte BVG-Buslinien am 5. Januar 2027 mit einer ersten Abfahrt zwischen 06:30 und 07:40 Uhr. Wir kopieren die frühere Fahrt mit allen Halten und testen Abfahrten in Minutenschritten mit mindestens vier Minuten Abstand zu beiden Nachbarfahrten am Start.",
              "We looked at numbered BVG bus lines on 5 January 2027. The earlier bus had to leave between 06:30 and 07:40. We copied its stops and travel times and tried departures a minute apart, leaving at least four minutes on either side at the first stop.",
            )}
          </p>
          <p>
            {t(
              "Pro Linie gewinnt die Fahrt mit den meisten potenziell Begünstigten. Bei Gleichstand zählen zuerst die zusätzlichen Startmöglichkeiten nach Einwohnerzahl, dann die Nähe zur Mitte der Lücke. Kosten, verfügbare Fahrzeuge und das tatsächliche Ziel der Menschen bleiben offen.",
              "We rank each line by its highest estimated number of residents helped. Ties within a line favour more new boarding opportunities weighted by population, then a time closer to the middle of the gap. This tells us about access in any direction. It cannot establish demand, costs or fleet availability.",
            )}
          </p>
        </details>
        <details>
          <summary>
            {t("Wie lesen sich die Zahlen?", "What do the numbers mean?")}
          </summary>
          <p>
            {t(
              "„70 von 100“ heißt, dass der Weg bei etwa 70 von 100 getesteten Starts gelingt. Wir zählen keine echten Fahrgäste.",
              "“70 in 100” means the trip works for about 70 of every 100 starts we tested. We didn’t count actual passengers.",
            )}
          </p>
          <h3>
            {t(
              "Was bedeutet der Prozentwert auf der Karte?",
              "What does the percentage on the map mean?",
            )}
          </h3>
          <p>
            {t(
              "Wir starten für jeden bewohnten Block 24 Mal, von 06:30 bis 08:25 im Fünf-Minuten-Takt. Ein Start zählt, wenn nach Fußweg und Wartezeit innerhalb von 15 Minuten eine Fahrt beginnt. Die Richtung spielt dabei keine Rolle. Je mehr Menschen in einem Block wohnen, desto stärker zählt sein Ergebnis.",
              "For every residential block we test 24 departures, every five minutes from 06:30 to 08:25. A start counts if you can walk to a stop and board within 15 minutes, in any direction. Blocks with more residents carry more weight.",
            )}
          </p>
          <p>
            {t(
              "Jeder Balken steht für eine Startzeit. Die Farbe zeigt den Durchschnitt im Gebiet. Grau bedeutet weniger als 90 % Abdeckung oder keine Wohnbevölkerung.",
              "Each bar shows one start time. Colour shows the neighbourhood average. Grey indicates under 90% coverage or no residents.",
            )}
          </p>
          <h3>
            {t(
              "Wohin kommt man tatsächlich?",
              "Which destinations are within reach?",
            )}
          </h3>
          <p>
            {t(
              "OSZ steht für Oberstufenzentrum. Für die Schulkarte zählen wir, wie oft bei Starts vor 08:00 Uhr mindestens ein OSZ bis 08:00 Uhr erreichbar ist. Das Zusatzdiagramm zählt Schulen in 30 Minuten. Das Modell erlaubt bis zu zwei Umstiege und berücksichtigt reine Fußwege. 08:00 ist eine Testzeit, kein bestätigter Unterrichtsbeginn. Auch am Sonntag vergleichen wir nur den Fahrplan.",
              "Berlin calls these public vocational schools Oberstufenzentren (OSZ). The school map counts how often a start before 08:00 reaches any of these schools by 08:00. The optional chart counts schools within 30 minutes. We allow two changes and include walking the entire way. 08:00 is a test deadline. Sunday measures timetable access even if a school is closed.",
            )}
          </p>
          <p>
            {t(
              "Wir nutzen 34 öffentliche OSZ-Hauptstandorte. Von 371.716 Gewerbeeinträgen liegen 371.700 in Berlin. Wir bündeln sie in 500-Meter-Rastern und wählen je Feld einen gemeldeten Standort nahe der Mitte. Davon sind ",
              "We use 34 public vocational school main sites. Of 371,716 business registrations from Berlin’s Chamber of Commerce (IHK), 371,700 fall within Berlin. We group them in 500 m cells and use a registered address nearest each centre. The walking network covers ",
            )}
            {num(study.work, de)}
            {t(
              " Einträge ans Fußnetz angebunden. Einträge sagen nichts über die Zahl der Beschäftigten aus.",
              " registrations. They do not measure jobs or vacancies.",
            )}
          </p>
        </details>
        <details>
          <summary>{t("Was bleibt offen?", "What can’t we tell?")}</summary>
          <p>
            {t(
              "VBB-Sollfahrplan für den 5. und 10. Januar 2027. Verspätungen und Auslastung sind unbekannt. Wir gehen mit 1,2 m/s, höchstens zwölf Minuten je Zu- und Abgang und acht Minuten beim Umstieg. Stationswege und Mindestzeiten fließen ein. Bei Sonderregeln nehmen wir vorsichtshalber die längste Mindestzeit pro Haltepaar.",
              "VBB schedules for 5 and 10 January 2027. Delays and crowding are unknown. Walking speed is 1.2 m/s, with up to 12 minutes at either end and eight minutes between stops. We use station pathways and the longest specified minimum per platform pair as a conservative approximation.",
            )}
          </p>
          <p>
            {t(
              "Ein Punkt je Wohnblock steht für alle Bewohner. Kurze direkte Verbindungen zum Fußnetz können Hindernisse übersehen. Wir schließen Wohnpunkte über 160 m vom Netz aus. Erfasst sind ",
              "One point represents each residential block. Straight connectors to the walking network can miss barriers. Origins more than 160 m away are excluded. Coverage is ",
            )}
            {num(data.n, de)} / {num(data.pop, de)}.
          </p>
          <details>
            <summary>
              {t("Abdeckung je Bezirk", "Coverage by district")}
            </summary>
            {Object.values(study.areas)
              .filter((a) => !a.district)
              .map((a) => (
                <p key={a.name}>
                  {a.name}{" "}
                  <strong>
                    {num(a.n, de)} / {num(a.pop, de)}
                  </strong>
                </p>
              ))}
          </details>
        </details>
        <details>
          <summary>
            {t(
              "Wie lassen sich die Ergebnisse prüfen?",
              "How can I verify the results?",
            )}
          </summary>
          <p>
            {t(
              "Wir haben sechs Datensätze mit Python, DuckDB, Shapely und PyProj verknüpft. Ein C++-Programm berechnet Fußwege und prüft Anschlüsse. Die Website nutzt React, TypeScript, Vite, MapLibre GL und Canvas.",
              "We joined six datasets with Python, DuckDB, Shapely and PyProj. A C++ program computes walks and checks connections. The site uses React, TypeScript, Vite, MapLibre GL and Canvas.",
            )}
          </p>
          <p>
            {t(
              "In departures.csv steht jede der 6.435 getesteten Abfahrten mit den Ergebnissen für Berlin und alle Bezirke. Wähle eine Linie und suche den höchsten Wert in deiner Spalte. Die Spalten mit „limited_“ zählen nur Blöcke mit häufigen Lücken. So entsteht für jeden Bezirk eine eigene Rangliste. Linien ohne Zugewinn entfallen.",
              "Each of the 6,435 rows in departures.csv gives one departure and the estimates for Berlin and all districts. Filter by line and find the maximum in your column. Columns starting with “limited_” count only blocks with frequent gaps. This gives each district its own ranking. Lines with no gain are omitted.",
            )}
          </p>
          <p>
            {t(
              "Wir haben die Einstiege für 358.536 Starts mit einer zweiten Berechnung abgeglichen. Der Quellcode enthält Tests, Prüfsummen und zwölf Beispielwege zum Nachprüfen. OpenAI Codex unterstützte Konzeption, Datenaufbereitung, Programmierung, Gestaltung, Texte, Übersetzung, Dokumentation und Tests. Auch Entwurf und Busillustration entstanden mit KI-Unterstützung.",
              "We cross-checked boarding for 358,536 starts against a second calculation. The source archive includes tests, checksums and twelve sample journeys. OpenAI Codex assisted with planning, data processing, programming, design, copy, translation, documentation and tests. The design study and bus illustration also used generative AI.",
            )}
          </p>
        </details>
        <details className="verification">
          <summary>
            {t("Wie sicher ist Platz eins?", "How reliable is first place?")}
          </summary>
          <p>
            {t(
              "Wir haben alle 6.435 Abfahrten unter fünf Annahmen neu berechnet. Vergleichen wir dieselben 92 Vorschläge aus der Berliner Rangliste, bleibt Linie 256 um 06:50 Uhr in drei Tests vorn. Bei 1,0 m/s liegt Linie 399 vorn, bei 1,4 m/s Linie 169. Die Gehgeschwindigkeit kann also die Empfehlung ändern.",
              "We ran all 6,435 departures under five sets of assumptions. Comparing the same 92 citywide proposals, line 256 at 06:50 leads in three tests. At 1.0 m/s line 399 leads, and at 1.4 m/s line 169 leads. Walking speed can change the recommendation.",
            )}
          </p>
          <p>
            {t(
              "Neben dem Gehtempo variieren wir die Startzeiten. Wir testen 120 Starts im Minutentakt oder 24 Starts um 150 Sekunden versetzt. Bei häufigen Lücken bleibt die Gruppe aus dem Grundmodell fest. Für die Karte teilen wir erfolgreiche, nach Bevölkerung gewichtete Starts durch alle gewichteten Starts des jeweiligen Gebiets und der Gruppe. Die Auswahl der 480 Fahrplanlücken bleibt gleich.",
              "Two tests change the start grid to 120 one-minute starts or 24 starts shifted by 150 seconds. The frequent-gap cohort stays fixed. Map percentages divide population-weighted successful starts by all weighted starts in the selected area and group. The same 480 timetable gaps are used throughout.",
            )}
          </p>
          <p>
            {t(
              "Ein zweites Rechenverfahren bestätigt alle 6.435 Ausgangswerte. SciPy bestätigt 2.838 Weglängen von 144 Wohnblöcken im selben Netz. Das prüft die Berechnung. Für eine Prüfung vor Ort fehlen Beobachtungen zu Barrieren und Fahrgastzahlen. Mit Python und dem eingefrorenen Netz im Quellcode lässt sich der Vergleich wiederholen.",
              "A separate algorithm matched all 6,435 baseline estimates. SciPy verified 2,838 distances from 144 blocks on the same network. These are computational checks. Street barriers and passenger demand require field observations. Reproduce the comparison using Python and the frozen network in the source archive.",
            )}
          </p>
          <a href="?view=ranking&simulate=1&line=256">
            {t("Linie 256 selbst testen", "Test line 256")}
          </a>
        </details>
        <details className="files">
          <summary>
            {t("Daten und Quellcode herunterladen", "Download data and code")}
          </summary>
          <p>
            {t(
              "atlas.csv enthält die Gebietswerte, ranking.csv die besten Fahrten für Berlin und departures.csv alle Abfahrten je Bezirk. scenarios.csv und journeys.json dokumentieren den Vergleich für Linie 395.",
              "Use atlas.csv for area results, ranking.csv for Berlin’s top trips and departures.csv for all departures by district. The line 395 comparison is in scenarios.csv and journeys.json.",
            )}
          </p>
          <section className="downloads">
            {[
              "atlas.csv",
              "ranking.csv",
              "sensitivity.csv",
              "destinations.csv",
              "simulation.json",
              "network.json.gz",
              "departures.csv",
              "scenarios.csv",
              "journeys.json",
              "ranking.json",
              "study.json",
              "areas.geojson",
              "manifest.json",
            ].map((f) => (
              <a key={f} href={"./data/" + f} download>
                <Download size={16} />
                {f}
              </a>
            ))}
          </section>
          <a
            className="textlink"
            href="https://github.com/amirm11248/taktatlas-berlin"
          >
            {t("Quellcode auf GitHub", "Source on GitHub")}
          </a>
          <a className="textlink" href="./taktatlas-source.zip" download>
            <Download size={16} />
            {t("Quellcode (MIT) und Anleitung", "Source code (MIT) and guide")}
          </a>
        </details>
        <details>
          <summary>
            {t("Datenquellen und Lizenzen", "Data sources and licences")}
          </summary>
          <p>
            {t(
              "Datenabruf am 26. Dezember 2026. Die Anbieter aktualisieren ihre Daten. Der Stand der Auswertung ist im Abrufprotokoll dokumentiert.",
              "Data retrieved on 26 December 2026. Providers update their feeds. The retrieval log identifies the snapshot used here.",
            )}{" "}
            <a href="./snapshot.txt" download>
              {t(
                "Abrufprotokoll und Direktquellen",
                "Retrieval log and provider URLs",
              )}{" "}
              (TXT)
            </a>
          </p>
          {sources.map(([s, l, u]) => (
            <a
              className="source"
              key={u}
              href={"https://daten.berlin.de/datensaetze/" + u}
              target="_blank"
              rel="noreferrer"
            >
              {s}
              <small>{l}</small>
            </a>
          ))}
          <p>
            {t(
              "Auswertung und Kartendarstellung verändert. Eigene Inhalte",
              "Data processed and maps adapted. Original content",
            )}{" "}
            <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
            .{" "}
            <a href="https://creativecommons.org/licenses/by/3.0/de/">
              CC BY 3.0 DE
            </a>
            .{" "}
            <a href="./third-party.txt">
              {t("Software und Schriften", "Software and fonts")}
            </a>
            .{" "}
            {t(
              "Namensnennung für eigene Inhalte",
              "Credit for original content",
            )}{" "}
            Taktatlas Berlin. Build {study.id}
          </p>
        </details>
      </section>
    </article>
  );
}
