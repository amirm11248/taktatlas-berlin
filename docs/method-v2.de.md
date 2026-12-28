**Deutsch** | [English](method-v2.md)

# Taktatlas Berlin · Vier Planungsziele

Die Wettbewerbsfassung verwendet den Datenstand vom 26. Dezember 2026 und die Ortszeit Europe/Berlin. Sie vergleicht den planmäßigen Morgenverkehr am Dienstag, 5. Januar, und Donnerstag, 7. Januar 2027. Beide Tage liegen nach den [Berliner Weihnachtsferien](https://www.berlin.de/tourismus/infos/1887651-1721039-feiertage-schulferien.html). Der Atlas enthält weiterhin die frühere Studie mit fünfminütigen Startintervallen am Dienstag und Sonntag.

Jeder Wohnblock erhält einen repräsentativen Punkt und als Gewicht seine Bevölkerung von 2025. Ein gerichtetes Fußwegenetz verbindet gültige Punkte mit dem aufbereiteten Verkehrsnetz. Das Modell erfasst 14.939 Blöcke mit 3.897.829 von 3.913.505 Menschen (99,60 %). Für 153 Ausgangspunkte überschreitet der Anschluss die Grenze von 160 m. Bei weniger als 90 % Abdeckung zeigt die Karte keine Gebietsquote. Die Exporte kennzeichnen diese Gebiete und berücksichtigen ihre gültigen Punkte in den Summen.

## Zusatzfahrten vergleichen

Das Zeitfenster reicht von 06:30 Uhr bis ausschließlich 08:30 Uhr. Bei erlaubtem Einstieg zur Sekunde d und auf volle Sekunden aufgerundeter Gehzeit w sind Startzeiten im Intervall [d−T, d−w] möglich, begrenzt auf das Untersuchungsfenster. Im Basisfall gilt T = 900 Sekunden bei höchstens 720 Sekunden Fußweg und 1,2 m/s. Verkehrsmittel und Richtung sind frei, sofern der Einstieg und ein späterer Ausstieg erlaubt sind.

Für jeden Block vereinigen wir alle Intervalle des bestehenden Fahrplans. Δ bezeichnet die zusätzlichen Sekunden außerhalb dieser Vereinigung, die die neue Fahrt abdeckt. Bei diskreten Teststarts zählen beide Randpunkte. Ein einzelner Zeitpunkt hat in der kontinuierlichen Rechnung die Dauer null.

- **Reichweite** summiert die Bevölkerung der Blöcke mit Δ > 0. Eine zweite Kennzahl verlangt Δ ≥ 60 Sekunden.
- **Erreichbarkeit** summiert Bevölkerung × Δ / 7.200. Ein Einwohneräquivalent entspricht dem Gewinn des gesamten zweistündigen Fensters für eine Person.
- **Versorgungslücken** verwendet dieselbe Formel für Blöcke mit einer ursprünglichen Erfolgsquote unter 80 %. Die Gruppe bleibt je Datum über die Sensitivitätsrechnungen hinweg gleich.
- **Pro Fahrminute** teilt den Gewinn an Einstiegszeit durch die planmäßigen Minuten von der ersten Abfahrt bis zur Ankunft an der Endhaltestelle. Fahrzeuge, Personal, Wenden, Kapazität und Kosten erfordern eine eigene Prüfung.

## Auswahl und Ergebnisse

Berücksichtigt werden BVG-Busfahrten mit erweitertem GTFS-Verkehrsmitteltyp 700 und Betreiberkennung 796, einschließlich MetroBus und ExpressBus. Aufeinanderfolgende Fahrten müssen in Linie, Richtung, Haltefolge und Berechtigungen übereinstimmen. Bei 16 bis 40 Minuten Abstand prüfen wir jede volle Minute mit mindestens vier Minuten Abstand zu beiden Fahrten, sofern ein nutzbarer Einstieg das Untersuchungsfenster berühren kann. Wir kopieren die frühere Fahrt mit ihren relativen Zeiten und Berechtigungen. Das bestehende Angebot bleibt erhalten. Andere Betreiber, Kategorien, abweichende Haltefolgen und der Sonntagsatlas bleiben außerhalb der Suche. Der erwartete Nutzen spielt bei der Vorauswahl keine Rolle.

Je Tag ergeben sich 31.757 Varianten in 2.548 Lücken auf 140 Linien, davon 10.458 ohne Gewinn. Der Beispielabstand von 840 Sekunden auf der M76 ist zu kurz. Bei der 161 zählt die Lücke von 05:40 bis 06:19 Uhr am ersten Halt mit, weil spätere Halte relevant sind.

Für jede Linie, jeden Tag, Wohnbezirk und jedes Ziel wählen wir nach dem vollständigen Vergleich das beste Ergebnis. Bei Gleichstand entscheiden nacheinander Einstiegszeit, Reichweite, Nähe zur Lückenmitte, frühere Uhrzeit und Kennung. Wir prüfen Folgeabstände entlang derselben Haltefolge und nahe Ankünfte auf überlappenden Verläufen derselben Linie. Abweichende Fahrzeiten und räumliche Auffälligkeiten am Linienverlauf werden zur Prüfung markiert.

| Ziel | Spitzenfahrt an beiden Tagen | Ergebnis im Basisfall |
|---|---|---|
| Reichweite | 256 um 07:31 | 9.215 Menschen mit Gewinn, davon 7.199 mit mindestens einer Minute |
| Erreichbarkeit | 395 um 08:11 | 1.881.747 Personensekunden, rund 261,35 Einwohneräquivalente |
| Versorgungslücken | 395 um 07:29 | 1.439.925 Personensekunden in der Schwerpunktgruppe, rund 199,99 Einwohneräquivalente |
| Pro Fahrminute | 353 um 06:48 | rund 13,44 Einwohneräquivalente je Fahrminute bei neun Minuten Fahrzeit |

Für dieselben Haltefolgen und Zeiten stimmen die Ergebnisse an diesen beiden Tagen überein. An den mit Wohnblöcken verbundenen Halten sind die relevanten Einstiegszeiten identisch. Der gesamte Fahrplandatensatz enthält dagegen 69.095 bzw. 69.193 aktive Fahrten. Andere Zeitgrenzen oder Gehgeschwindigkeiten können die Rangfolge verändern. Bei einem beispielhaften Zuschlag von 10 oder 15 Minuten führt pro Fahrminute die 399 um 08:27 Uhr vor der 353. In Lichtenberg gewinnt bei der Einstiegszeit die 256 um 07:00 Uhr. Für 14.918 gemeinsam auswertbare Blöcke verschiebt sich die beste Fahrt bei diesem Ziel von 395 um 08:11 auf 395 um 07:29 Uhr, wenn wir nach Möglichkeit im Block liegende Flächenschwerpunkte verwenden.

Die erste Studie filterte Lücken abhängig vom Ergebnis und prüfte Startzeiten alle fünf Minuten. Die 256 um 06:50 Uhr führte mit 4.821 Menschen. Das Ergebnis lässt sich nachrechnen. Die Unterschiede in Auswahl und Erfolgskriterium erlauben keinen Rückschluss auf eine tatsächliche Veränderung des Angebots.

## Ziele und betriebliche Grenzen

Für die vier unterschiedlichen Spitzenfahrten vom Dienstag berechnen wir die Wege im gesamten Netz für alle modellierten Ausgangspunkte im Fünfminutenraster neu. Für den Spitzenreiter bei der Einstiegszeit prüfen wir zusätzlich jede Minute. Wir zählen öffentliche Oberstufenzentren nach eindeutiger Schulkennung an 34 Standorten. Für die Ankunft bis 08:00 Uhr zählen Starts vor 08:00 Uhr. Weitere Kennzahlen sind die mittlere Zahl erreichbarer Schulen binnen 30 Minuten und erreichbarer IHK-Gewerbeanmeldungen binnen 45 Minuten. Die Anmeldungen werden in der Einheit der Quelle gezählt und in 500-m-Rasterzellen zusammengefasst. Die stadtweite Gewichtung schließt auch Menschen ein, die bereits einsteigen konnten oder erst durch einen späteren Umstieg profitieren.

Bei der 256 um 07:31 Uhr ermöglicht mindestens eine zusätzliche Startzeit 4.637 Menschen eine pünktliche Schulankunft. Bei der 395 um 07:29 Uhr sind es 4.524 Menschen und 6.456 zusätzliche bevölkerungsgewichtete Starts gegenüber 4.788 bei der 256. Die 395 um 08:11 Uhr bringt keinen zusätzlichen pünktlichen Start. Bedingte Schätzungen der ersten Studie behalten ihre ursprünglichen Bezugsgruppen. Beispielwege vergleichen denselben Ausgangsblock, dieselbe Schule und dieselbe Startzeit.

Die Routensuche erlaubt direkte Fußwege bis 45 Minuten, höchstens drei Fahrten, zwölf Minuten Fußweg vom Halt zum Ziel und acht Minuten Fußweg beim Umstieg vor Anwendung der Mindestzeiten. Pro Haltestellenpaar gilt die größte zutreffende exportierte Mindestzeit, auch bei ursprünglich linien- oder fahrtspezifischen Regeln. Ein Warten auf Anschlüsse wird nicht vorausgesetzt. Die Zusammenfassung kann Umstiege zu streng oder zu großzügig behandeln. Das betrifft nur die Zielanalyse. Vor einer Angebotsentscheidung sind Haltestellenzugang, Dienstplanung, Kapazität und Schulzugang vor Ort zu prüfen.

Alle 13 Szenarien je Tag berechnen den Ausgangszustand neu. Beim früheren Beginn um 06:15 Uhr bleibt die Auswahl der Zusatzfahrten unverändert. Die 15-Minuten-Grenze für Gehen und Warten dient einem anderen Zweck als das Zehn-Minuten-Taktziel im [Berliner Nahverkehrsplan](https://www.berlin.de/sen/uvk/mobilitaet-und-verkehr/verkehrsplanung/oeffentlicher-personennahverkehr/nahverkehrsplan/).
