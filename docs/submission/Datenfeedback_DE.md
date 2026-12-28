# Rückmeldung zu den verwendeten Daten

## Beobachtungen zur Qualität

- **VBB-Fahrplandaten.** Der am 26.12.2026 gesicherte GTFS-Stand enthält 7.743 Umstiegsregeln mit Linien- oder Fahrtbezug. Außerdem stehen 78 Plattformdatensätze an Koordinaten, die mehrere Plattformen gemeinsam haben. Gemeinsame Koordinaten sind bei einem Halt plausibel und belegen keinen fehlerhaften Bahnsteig. Bei der Auswertung braucht es die Haltestellen- und Ebenenbeziehungen, damit räumliche Nähe nicht allein über einen Umstieg entscheidet.
- **Einwohnerdichte 2025 und Fußgängernetz.** Die Eingangsdaten enthalten 15.092 bewohnte Flächen. Bei 153 lag der gewählte repräsentative Punkt mehr als 160 Meter vom nächstgelegenen modellierten Weg. Diese Schwelle ist eine Modellannahme. Die Fälle zeigen, wo Flächenrepräsentation und Netzanschluss geprüft werden sollten. Aus ihnen folgt keine Aussage über reale Zugänglichkeit.
- **Gewerbedaten der IHK Berlin.** Die bereinigten und innerhalb Berlins verorteten 371.700 Registrierungen ergeben 370.846 Registrierungen in Zellen mit gültigem Anschluss an das Modellnetz. Mehrere Registrierungen an einer Anschrift sind möglich. Eine Registrierung hat eine andere Bedeutung als eine Arbeitsstelle.

## Fehlende Daten für diese Fragestellung

Feingranulare, versionierte Angaben zu öffentlich zugänglichen Stationswegen, Eingängen, Querungen und baulichen Barrieren würden die modellierte Fußweganbindung besser überprüfbar machen. Zur betrieblichen Vorprüfung wären aggregierte Angaben zu Kapazität, Wendezeit und typischen Umlaufreserven hilfreich. Personenbezogene Fahrgastdaten sind dafür entbehrlich.

## Wünsche

Ein stabiles öffentliches Verzeichnis versionierter Fahrplanstände mit Gültigkeit und Prüfsumme würde Wiederholungen erleichtern. Ältere Fahrplandaten können laut VBB-Portal bereits angefragt werden. Abstimmte Versionskennungen für Fußwegnetz, Planungsräume und Bevölkerungsstand würden räumliche Verknüpfungen nachvollziehbarer machen. [VBB-Datensatz](https://daten.berlin.de/datensaetze/vbb-fahrplandaten-via-gtfs)

Die zusätzliche Prüfung der geradlinigen Modellanschlüsse markierte 20 gültige Wohnblockanschlüsse mit mindestens fünf Metern Überlappung mit einer kartierten Wasserfläche. Ohne diese Anschlüsse ergibt sich bei jedem Ziel derselbe Berliner Spitzenvorschlag. Eine Überlappung kann auch bei einem Übergang über Wasser vorkommen. Für Aussagen zu realen Barrieren fehlen Höhenlage und örtliche Beobachtungen. [Prüfung der Modellanschlüsse](../../evidence/connector-audit.log)
