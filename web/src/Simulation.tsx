import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BusFront,
  Link2,
  RotateCcw,
  MapPinned,
  Download,
} from "lucide-react";
import { type Study, type T, clock, num, fetchData } from "./model";
import { DepartureChart, type Route, type Ranking } from "./Ranking";

type Point = [number, number];
type Geometry =
  | { type: "Polygon"; coordinates: Point[][] }
  | { type: "MultiPolygon"; coordinates: Point[][][] };
type Trip = {
  path: Point[];
  stops: [number, number, string, number][];
  duration: number;
};
type Results = Record<string, number[]>;
type Analysis = {
  base: Results;
  results: Record<string, Record<string, Results>>;
  lines: Record<string, Trip>;
};
type Context = { water: Geometry; roads: number[][] };
type MapData = { areas: Record<string, Geometry> };
type Props = {
  destinations: Ranking["destinations"];
  route: Route;
  routes: Route[];
  limited: boolean;
  district: string;
  study: Study;
  t: T;
  de: boolean;
  departure: string;
  onTime: (time: string) => void;
  onPick: (line: string) => void;
};
type Row = {
  id: string;
  name: string;
  people: number;
  before: number;
  after: number;
};
const xy = (p: number[]): Point => [(p[0] - 13) * 67800, (53 - p[1]) * 111200];
const rings = (g: Geometry) =>
  g.type === "Polygon" ? g.coordinates : g.coordinates.flat();
function box(points: Point[]) {
  const xx = points.map((p) => p[0]),
    yy = points.map((p) => p[1]);
  const x = Math.min(...xx),
    y = Math.min(...yy),
    w = Math.max(...xx) - x,
    h = Math.max(...yy) - y;
  return { x, y, w, h };
}
const path = (points: Point[]) =>
  "M" + points.map((p) => p.map(Math.round).join(",")).join("L");
export function prepare(map: MapData, context: Context) {
  const areas = Object.entries(map.areas).map(([id, g]) => {
    const shape = rings(g).map((r) => r.map(xy));
    return {
      id,
      d: shape.map((r) => path(r) + "Z").join(""),
      ...box(shape.flat()),
    };
  });
  const roads = context.roads.map((road) => {
    const points: Point[] = [];
    for (let i = 0; i < road.length; i += 2)
      points.push(xy([13 + road[i] / 10000, 52 + road[i + 1] / 10000]));
    return { d: path(points), ...box(points) };
  });
  return {
    areas,
    roads,
    water: rings(context.water)
      .map((r) => path(r.map(xy)) + "Z")
      .join(""),
  };
}
type Layers = ReturnType<typeof prepare>;
export function ComparisonMap({
  layers,
  trip,
  rows,
  after,
  selected,
  select,
  t,
  study,
  de,
  line,
}: {
  layers: Layers;
  trip: Trip;
  rows: Row[];
  after: boolean;
  selected: string;
  select: (id: string) => void;
  t: T;
  study: Study;
  de: boolean;
  line: string;
}) {
  const [full, setFull] = useState(false);
  const [aspect, setAspect] = useState(1.55);
  const [element, setElement] = useState<SVGSVGElement | null>(null);
  useEffect(() => {
    if (!element) return;
    const observer = new ResizeObserver(([e]) => {
      if (e.contentRect.height)
        setAspect(e.contentRect.width / e.contentRect.height);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  const visible = useMemo(() => {
    const focus = layers.areas.filter((a) => rows.some((r) => r.id === a.id));
    const extent: Point[] = focus.flatMap((a) => [
      [a.x, a.y] as Point,
      [a.x + a.w, a.y + a.h] as Point,
    ]);
    if (full || !extent.length) extent.push(...trip.path.map(xy));
    const region = box(extent);
    const h = Math.max(1500, region.h, region.w / aspect) * 1.21,
      w = h * aspect;
    const x = region.x + (region.w - w) / 2,
      y = region.y + (region.h - h) / 2;
    const intersects = (b: ReturnType<typeof box>) =>
      b.x + b.w > x && b.x < x + w && b.y + b.h > y && b.y < y + h;
    return {
      x,
      y,
      w,
      h,
      bounds: [x, y, w, h].join(" "),
      areas: layers.areas.filter(intersects),
      roads: layers.roads
        .filter(intersects)
        .map((a) => a.d)
        .join(""),
      unit: h / 410,
    };
  }, [layers, rows, full, trip, aspect]);
  const unit = visible.unit;
  // Position linked callouts in a stable coordinate system, independent of gains.
  const width = visible.w / unit,
    compact = width < 620;
  const labels: {
    x: number;
    y: number;
    left: number;
    top: number;
    w: number;
  }[] = [];
  for (const row of rows) {
    const [lon, lat] = xy(study.areas[row.id].center);
    const x = (lon - visible.x) / unit,
      y = (lat - visible.y) / unit;
    const w = compact
      ? 113
      : Math.min(203, Math.max(125, row.name.length * 8.6 + 43));
    let best = Infinity,
      left = 0,
      top = 0;
    for (let cy = compact ? 92 : 77; cy < 386; cy += 6) {
      for (let cx = 10 + w / 2; cx < width - w / 2 - 5; cx += 8) {
        if (
          labels.some(
            (l) =>
              Math.abs(l.top - cy) < 53 &&
              Math.abs(l.left - cx) < (l.w + w) / 2 + 7,
          )
        )
          continue;
        const dx = Math.abs(cx - x),
          dy = Math.abs(cy - y);
        const cost =
          dx +
          1.6 * dy +
          (dx < w / 2 + 21 ? 145 : 0) +
          (cx < width / 2 !== x < width / 2 ? 15 : 0);
        if (cost < best) {
          best = cost;
          left = cx;
          top = cy;
        }
      }
    }
    labels.push({ x, y, left, top, w });
  }
  return (
    <section className="sim-geography">
      <svg
        viewBox={visible.bounds}
        ref={setElement}
        role="img"
        aria-label={t(
          "Linienverlauf und Wohngebiete. Alle Werte folgen in der Liste.",
          "Bus route and neighbourhoods. All values follow in the list.",
        )}
      >
        {visible.areas.map((a) => {
          const row = rows.find((r) => r.id === a.id);
          return (
            <path
              key={a.id}
              d={a.d}
              fillRule="evenodd"
              className={row ? "study-zone" : "zone"}
              data-changed={!!row && after && !!row.people}
              data-active={a.id === selected}
              onClick={row ? () => select(a.id) : undefined}
              strokeWidth={unit * 1.35}
            >
              <title>{study.areas[a.id].name}</title>
            </path>
          );
        })}
        <g pointerEvents="none">
          <path
            className="background-routes"
            d={visible.roads}
            strokeWidth={unit * 1.3}
          />
          <path d={layers.water} className="sim-water" fillRule="evenodd" />
          <path
            d={path(trip.path.map(xy))}
            className="route-outline"
            strokeWidth={unit * 8}
          />
          <path
            d={path(trip.path.map(xy))}
            className="route-path"
            strokeWidth={unit * 4.5}
            strokeDasharray={after ? undefined : unit * 8 + " " + unit * 5}
          />
          {trip.stops.map((s, i) => {
            const [x, y] = xy([s[0], s[1]]);
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={unit * (i === 0 ? 6 : 3)}
                className="sim-stop"
                strokeWidth={unit * 1.6}
              />
            );
          })}
        </g>
        <g transform={`translate(${visible.x} ${visible.y}) scale(${unit})`}>
          {labels.map((l, i) => (
            <g key={i} className="pin-guide" pointerEvents="none">
              <line x1={l.x} y1={l.y} x2={l.left} y2={l.top} strokeWidth={2} />
              <circle cx={l.x} cy={l.y} r={5} strokeWidth={2} />
            </g>
          ))}
          {rows.map((r, i) => {
            const l = labels[i];
            return (
              <g
                className="zone-key"
                key={r.id}
                transform={`translate(${l.left} ${l.top})`}
                onClick={() => select(r.id)}
                data-active={r.id === selected}
              >
                <title>
                  {r.name} · +{num(after ? r.people : 0, de)}
                </title>
                <rect
                  x={-l.w / 2}
                  y="-22"
                  rx="8"
                  width={l.w}
                  height="44"
                  strokeWidth="1.5"
                />
                <text textAnchor="middle" y="-4" fontSize="13" fontWeight="680">
                  {compact
                    ? t("Gebiet", "Area")
                    : r.name.length > 20
                      ? r.name.slice(0, 19) + "…"
                      : r.name}{" "}
                  {compact ? i + 1 : ""}
                </text>
                <text textAnchor="middle" y="14" fontSize="16" fontWeight="800">
                  {after
                    ? "+" + num(r.people, de)
                    : num(r.before, de, 2) + " %"}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
      <button
        className="fit-route"
        aria-pressed={full}
        onClick={() => setFull(!full)}
      >
        <MapPinned size={16} />
        {full
          ? t("Wohngebiete", "Neighbourhoods")
          : t("Fahrtverlauf", "Full trip")}
      </button>
      <b className="sim-route">
        <BusFront size={17} />
        {line}
      </b>
    </section>
  );
}

function Experiment({
  data,
  layers,
  ...props
}: Props & { data: Analysis; layers: Layers }) {
  const {
    study,
    t,
    de,
    route: r,
    routes,
    limited,
    district,
    departure,
    onTime,
    onPick,
  } = props;
  const [after, toggle] = useState(true),
    [selected, select] = useState(""),
    [copied, copy] = useState(false);
  const best = r.variants.findIndex((v) => v.time === r.time);
  const chosen = r.variants.findIndex((v) => clock(v.time) === departure);
  const index = chosen < 0 ? best : chosen;
  const v = r.variants[index],
    trip = data.lines[r.trip],
    j = limited ? 1 : 0;
  const raw = data.results[r.trip][v.time];
  const inScope = (z: string) =>
    !district || study.areas[z].district === district;
  const rows = useMemo(() => {
    const ids = Array.from(
      new Set([
        ...r.zones.map(([id]) => id),
        ...r.variants.flatMap((v) => v.zones.map(([id]) => id)),
      ]),
    );
    return ids.map((id) => {
      const b = data.base[id],
        total = b[2 * j] * 24,
        ok = b[2 * j + 1],
        gain = raw[id]?.[10 + j] ?? 0;
      return {
        id,
        name: study.areas[id].name,
        people: raw[id]?.[j] ?? 0,
        before: (100 * ok) / total,
        after: (100 * (ok + gain)) / total,
      };
    });
  }, [r, data, raw, j, study]);
  const active =
    rows.find((a) => a.id === selected) ??
    rows.find((a) => a.id === v.zones[0]?.[0]) ??
    rows[0];
  const labels = [
    t("Fahrplan", "Timetable"),
    t("Langsamer gehen · 1,0 m/s", "Slower walk · 1.0 m/s"),
    t("Schneller gehen · 1,4 m/s", "Faster walk · 1.4 m/s"),
    t("Jede Minute starten", "Start every minute"),
    t("Start um 2½ Minuten versetzt", "Start 2½ minutes later"),
  ];
  const values = labels.map((_, k) =>
    Object.entries(raw).reduce(
      (s, [z, a]) => s + (inScope(z) ? a[2 * k + j] : 0),
      0,
    ),
  );
  const ranks = values.map(
    (n, k) =>
      1 +
      routes.filter(
        (l) =>
          l !== r &&
          Object.entries(data.results[l.trip][l.time]).reduce(
            (s, [z, a]) => s + (inScope(z) ? a[2 * k + j] : 0),
            0,
          ) > n,
      ).length,
  );
  const max = Math.max(...values, 1);
  const changed = rows.filter((a) => a.people).length;
  const back = new URLSearchParams(location.search);
  back.delete("simulate");
  back.set("line", r.line);
  back.set("time", clock(v.time));
  const percentage = (n: number) => num(n, de, 2) + (de ? " %" : "%");
  const link = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      copy(true);
      setTimeout(() => copy(false), 1800);
    } catch {
      window.prompt(t("Link kopieren", "Copy link"), location.href);
    }
  };
  return (
    <article className="city-story simulation">
      <header className="sim-heading">
        <a href={"?" + back}>
          <ArrowLeft size={17} />
          {t("Zur Rangliste", "Back to ranking")}
        </a>
        <button onClick={link}>
          <Link2 size={17} />
          {copied
            ? t("Kopiert", "Copied")
            : t("Abfahrt teilen", "Share departure")}
        </button>
      </header>
      <h1>
        {t("Was bringt ein Bus mehr?", "What changes with one extra bus?")}
      </h1>
      <p className="sim-context">
        {t("Dienstag, 5. Januar 2027", "Tuesday, 5 January 2027")} ·{" "}
        {district || "Berlin"} ·{" "}
        {limited
          ? t(
              "Nur Wohnblöcke mit häufigen Lücken",
              "Only blocks with frequent gaps",
            )
          : t("Alle Wohnblöcke", "All residential blocks")}
      </p>
      <section className="sim-layout">
        <section className="sim-controls proposal">
          <label>
            <BusFront size={21} />
            {t("Linie", "Line")}
            <select
              aria-label={t("Buslinie", "Bus line")}
              value={r.line}
              onChange={(e) => {
                select("");
                toggle(true);
                onPick(e.target.value);
              }}
            >
              {routes.map((l) => (
                <option key={l.line} value={l.line}>
                  {l.line}
                </option>
              ))}
            </select>
          </label>
          <h2>
            {r.start.replace(/ (\d+)$/, " $1")} → {r.end}
          </h2>
          <DepartureChart
            {...{ r, t, de, index }}
            select={(i) => {
              toggle(true);
              onTime(clock(r.variants[i].time));
            }}
          />
          <section className="sim-total" aria-live="polite">
            <strong>+{num(after ? v.people : 0, de)}</strong>
            <p>
              {after
                ? t(
                    `Menschen in ${changed === 1 ? "einem Gebiet" : changed + " Gebieten"} könnten neu in 15 Minuten einsteigen.`,
                    `Residents across ${changed} ${changed === 1 ? "area" : "areas"} could newly board within 15 minutes.`,
                  )
                : t(
                    "Der bisherige Fahrplan ist der Ausgangspunkt.",
                    "The existing timetable is the baseline.",
                  )}
            </p>
          </section>
          {index !== best ? (
            <button
              className="reset-time"
              onClick={() => {
                toggle(true);
                onTime(clock(r.time));
              }}
            >
              <RotateCcw size={16} />
              {t("Beste Abfahrt", "Best departure")} · {clock(r.time)}
            </button>
          ) : (
            <p className="best-time">
              {t(
                "Beste getestete Abfahrt dieser Linie.",
                "Best time tested for this line.",
              )}
            </p>
          )}
        </section>
        <section className="sim-visual">
          <section
            className="priority"
            role="group"
            aria-label={t("Fahrplan vergleichen", "Compare timetables")}
          >
            {[
              t("Bisheriger Fahrplan", "Before"),
              t("Mit Zusatzfahrt", "With extra bus"),
            ].map((s, i) => (
              <button
                key={i}
                aria-pressed={after === !!i}
                onClick={() => toggle(!!i)}
              >
                {s}
              </button>
            ))}
          </section>
          <ComparisonMap
            key={r.trip}
            {...{ rows, layers, trip, after, study, t, de }}
            line={r.line}
            selected={active.id}
            select={select}
          />
          <p className="sim-legend">
            <i aria-hidden="true" />
            {after
              ? t(
                  "Grün zeigt Gebiete mit neuen Einstiegen. Die Zahlen zeigen Menschen.",
                  "Teal areas gain boarding opportunities. Labels count residents.",
                )
              : t(
                  "Die Zahlen zeigen den Anteil erfolgreicher Starts.",
                  "Labels show the share of successful starts.",
                )}{" "}
            {t("Gebiet wählen.", "Select an area.")}
          </p>
          <section className="sim-readout" aria-live="polite">
            <b>
              {rows.indexOf(active) + 1}. {active.name}
            </b>
            <strong>{percentage(after ? active.after : active.before)}</strong>
            <small>
              {t("Anteil erfolgreicher Starts", "Successful starts")}
            </small>
          </section>
        </section>
      </section>
      {v.sample && (
        <section className="sim-walk">
          <h2>
            {t("Ein Weg durch ", "A walk through ")}
            {study.areas[v.zones[0][0]].name}
          </h2>
          <ol>
            <li>
              <time>{clock(v.sample.leave)}</time>
              {t("Zu Hause losgehen", "Leave home")}
            </li>
            <li>
              <time>{clock(v.sample.board, !!(v.sample.board % 60))}</time>
              {t(
                "Mit Zusatzfahrt einsteigen an der Haltestelle ",
                "Board the extra bus at ",
              )}
              {v.sample.stop}
            </li>
            <li>
              <time>{clock(v.sample.leave + 900)}</time>
              {t(
                "Bisher bis hierhin kein Einstieg möglich",
                "No boarding by this time on the original timetable",
              )}
            </li>
          </ol>
        </section>
      )}
      <section className="sim-analysis">
        <section>
          <h2>{t("Wo ändert sich etwas?", "Where does access change?")}</h2>
          <p>
            {t(
              "Die Prozentwerte zeigen, wie oft der Einstieg bei 24 Starts gelingt, gewichtet nach Wohnbevölkerung. Wer mindestens eine neue Möglichkeit erhält, zählt einmal.",
              "Percentages show how often boarding succeeds across 24 starts, weighted by population. Residents gaining one or more starts count once.",
            )}
          </p>
          <section className="zone-list">
            <header>
              <b>{t("Gebiet", "Area")}</b>
              <b>{t("Vorher", "Before")}</b>
              <b>{t("Nachher", "After")}</b>
              <b>{t("Menschen", "People")}</b>
            </header>
            {rows.map((a, i) => (
              <button
                key={a.id}
                aria-pressed={a === active}
                onClick={() => select(a.id)}
              >
                <b>
                  {i + 1}. {a.name}
                </b>
                <data value={a.before}>{percentage(a.before)}</data>
                <data value={a.after}>{percentage(a.after)}</data>
                <strong>+{num(a.people, de)}</strong>
              </button>
            ))}
          </section>
          <a href={"?view=map&day=tue&area=" + active.id}>
            {active.name} · {t("Fahrplan erkunden", "Explore timetable")}{" "}
            <ArrowRight size={16} />
          </a>
        </section>
        <section>
          <h2>
            {t("Wie stabil ist das Ergebnis?", "How stable is the estimate?")}
          </h2>
          <p>
            {t(
              `Dieselbe Abfahrt um ${clock(v.time)} Uhr mit anderen Annahmen. Im Grundmodell starten wir alle fünf Minuten und gehen 1,2 m/s.`,
              `The same ${clock(v.time)} trip under different assumptions. Our base case uses five-minute starts and a walking speed of 1.2 m/s.`,
            )}
          </p>
          <p className="rank-range">
            {t(
              `Im Vergleich mit den festen Vorschlägen der anderen Linien reicht diese Fahrt von Platz ${Math.min(...ranks)} bis Platz ${Math.max(...ranks)}. Bei Gleichstand teilen sich Fahrten einen Platz.`,
              `Against the other lines’ fixed proposals, this trip ranks from #${Math.min(...ranks)} to #${Math.max(...ranks)}. Ties share a rank.`,
            )}
          </p>
          <ul className="tests">
            {values.map((n, k) => (
              <li key={k}>
                <b>{k === 0 ? t("Grundmodell", "Base case") : labels[k]}</b>
                <strong>
                  <small>#{ranks[k]} · </small>
                  {num(n, de)}
                </strong>
                <i
                  aria-hidden="true"
                  style={{ width: (100 * n) / max + "%" }}
                />
              </li>
            ))}
          </ul>
          <p>
            {t(
              "Langsameres Gehen kann Lücken vergrößern. Dann kann ein zusätzlicher Bus mehr Menschen helfen. Bei mehr Startzeiten gibt es auch mehr Chancen auf einen Treffer. Die Spannweite ist kein Konfidenzintervall.",
              "Walking more slowly can open up more gaps for a bus to fill. Testing more start times gives more chances for a gain. This range is not a confidence interval.",
            )}
          </p>
          <a download href="./data/sensitivity.csv">
            <Download size={16} />
            {t("Alle Testläufe", "All runs")} (CSV)
          </a>
        </section>
      </section>
      <section className="destinations">
        <h2>
          {t(
            "Welcher Bus hilft auf dem Schulweg?",
            "Which bus helps with the school run?",
          )}
        </h2>
        <p>
          {t(
            "Für die fünf besten Berliner Vorschläge haben wir die Wege der Menschen mit neuem Einstieg weiterverfolgt. Auf Linie 256 gewinnt niemand aus dieser Gruppe eine neue Möglichkeit, bis acht Uhr eine Berufsschule zu erreichen. Auf Linie 395 sind es 2.171 Menschen.",
            "We followed the journeys of residents who gain a boarding opportunity under Berlin’s top five proposals. None of that group on line 256 gain a new chance to reach a vocational school by 08:00. On line 395, 2,171 do.",
          )}
        </p>
        <table>
          <caption>
            {t(
              "Feste Abfahrten für ganz Berlin, unabhängig von der Auswahl oben",
              "Fixed Berlin-wide departures, independent of the controls above",
            )}
          </caption>
          <thead>
            <tr>
              {[
                t("Linie", "Line"),
                t("Einstieg", "Boarding"),
                t("Schule", "School"),
                t("Gewerbe", "Registrations"),
              ].map((label) => (
                <th key={label} scope="col">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {props.destinations.map((d) => (
              <tr key={d.line}>
                <th scope="row">
                  <a href={`?view=ranking&legacy=1&simulate=1&line=${d.line}`}>
                    <b>{d.line}</b> {clock(d.time)}
                  </a>
                </th>
                <td>{num(d.boarding, de)}</td>
                <td>{num(d.schools, de)}</td>
                <td>+{num(d.work, de)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          {t(
            "Schule zählt Menschen aus der Einstiegsgruppe, die für mindestens eine Startzeit neu ein öffentliches Oberstufenzentrum bis 08:00 Uhr erreichen. Die Spalte Gewerbe zeigt je Person dieser Gruppe die durchschnittliche Zahl zusätzlich erreichbarer Gewerbeeinträge in 45 Minuten. Ob jemand zur Schule oder zur Arbeit fährt, ist unbekannt.",
            "School counts boarding beneficiaries who newly reach a public vocational school by 08:00 for at least one start. Registrations shows the average extra registrations within 45 minutes per person in that group. We don’t know their actual destinations.",
          )}
        </p>
        <a href="./data/destinations.csv" download>
          <Download size={16} />
          {t(
            "Zielvergleich herunterladen",
            "Download destination comparison",
          )}{" "}
          (CSV)
        </a>
      </section>
      <section className="sim-planning">
        <h2>{t("Vor einem Probebetrieb", "Before a trial")}</h2>
        <p>
          {t(
            `Die Fahrt von ${r.start} nach ${r.end} dauert laut Vorlage ${num(trip.duration / 60, de, 1)} Minuten. Hinzu kommen Wendezeit und mögliche Leerfahrten. Zu prüfen sind Fahrzeuge, Personal und Anschlüsse. Die Simulation zählt Einstiege in jede Richtung. Sie kennt weder Reiseziele noch Nachfrage oder Auslastung.`,
            `The modelled trip from ${r.start} to ${r.end} takes ${num(trip.duration / 60, de, 1)} scheduled minutes. Allow for turnaround and repositioning. Check staffing, vehicles and connections. Boarding in any direction counts. Actual destinations, demand and capacity are unknown.`,
          )}
        </p>
        <a href="?view=method">
          {t("Methode und Prüfung", "Method and checks")}
          <ArrowRight size={16} />
        </a>
      </section>
    </article>
  );
}
export default function Simulation(props: Props) {
  const [loaded, set] = useState<{ data: Analysis; layers: Layers }>();
  const [failed, fail] = useState(false);
  useEffect(() => {
    Promise.all(
      ["simulation", "map", "context"].map((name) =>
        fetchData(name, props.study.id),
      ),
    )
      .then(([data, map, ctx]) => set({ data, layers: prepare(map, ctx) }))
      .catch(() => fail(true));
  }, [props.study.id]);
  if (failed)
    return (
      <p className="loading">
        <a href="?view=ranking&legacy=1">
          {props.t(
            "Karte nicht verfügbar. Zur Rangliste",
            "Map unavailable. Back to ranking",
          )}
        </a>
      </p>
    );
  if (!loaded)
    return (
      <p role="status" className="loading">
        {props.t("Simulation wird geladen…", "Loading simulation…")}
      </p>
    );
  return <Experiment {...props} {...loaded} />;
}
