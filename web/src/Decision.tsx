import { Fragment, useEffect, useState } from "react";
import { clock, num, norm, fetchData, type Study, type T } from "./model";
import { summary, release } from "./generated";
import { prepare, ComparisonMap } from "./Simulation";
import { ArrowRight, BusFront, Link2, RotateCcw } from "lucide-react";
type Leader = { line: string; time: number; id: string };
type Leaders = {
  days: Record<
    string,
    { matrix: Leader[][]; overhead: Leader[]; equity: Leader[] }
  >;
};
type PositionTest = {
  commonBlocks: number;
  original: [string, number, number, number][];
  alternative: [string, number, number, number][];
};
type Rank = [string, number, number, string, number, number[]];
type Index = {
  search: Record<string, string[]>;
  base: Record<string, number[]>;
  ranks: Record<string, Rank[][]>;
  audit: { minutes: number };
  positive: number;
};
type Item = {
  i: number;
  id: string;
  time: number;
  same: number;
  parallel: number | null;
  m: number[];
  areas: Record<string, number[]>;
  scenarios: number[][];
  special: number[];
  other: { metrics: number[]; duration: number; sameTiming: boolean } | null;
};
type Gap = {
  x: number;
  y: number;
  template: string;
  head: string;
  direction: string;
  pattern: string;
  variable: boolean;
  alignmentWarning: boolean;
  duration: number;
  items: Item[];
  path: [number, number][];
  stops: [string, number, number, number, number, number, string][];
};
type Line = { date: string; line: string; gaps: Gap[] };
type Journey = {
  end: number;
  feet: number;
  rides: [string, string, boolean, number, string, number, string, number][];
};
type Dest = {
  records: {
    index: number;
    line: string;
    time: number;
    step: number;
    deadlineReach: number;
    deadlineBefore: number;
    deadlineAfter: number;
    deadlineDenominator: number;
    schoolsBefore: number;
    schoolsAfter: number;
    schoolsDenominator: number;
    registrationsBefore: number;
    registrationsAfter: number;
    registrationsDenominator: number;
  }[];
  examples: {
    index: number;
    area: string;
    school: string;
    start: number;
    changed: boolean;
    before: Journey;
    after: Journey;
  }[];
};
const objectives = ["reach", "access", "equity", "efficiency"];
export const labels = (t: T) => [
  t("Reichweite", "Reach"),
  t("Erreichbarkeit", "Access"),
  t("Versorgungslücken", "Equity"),
  t("Pro Fahrminute", "Efficiency"),
];
const days = summary.config.dates;
const cache = new Map<string, Promise<unknown>>();
async function load(file: string) {
  const manifest = (await (cache.get("manifest") ?? manifestRequest())) as {
    id: string;
    decoded: Record<string, string>;
    files: Record<string, string>;
  };
  if (manifest.id !== release || !manifest.files[file]) throw Error("version");
  const res = await fetch("./v2/" + file);
  if (!res.ok) throw Error(file);
  const raw = await res.arrayBuffer();
  const compressed = file.endsWith(".gz") && new Uint8Array(raw)[0] === 31;
  const bytes = compressed
    ? await new Response(
        new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip")),
      ).arrayBuffer()
    : raw;
  const hash = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
  if (hash !== (manifest.decoded[file] ?? manifest.files[file]))
    throw Error(file);
  const result = JSON.parse(new TextDecoder().decode(bytes));
  if (file.endsWith("-index.json.gz")) {
    if (
      Object.keys(result.ranks).length !== 13 ||
      !result.ranks.Berlin.every(
        (rows: Rank[]) =>
          rows.length === result.audit.lines &&
          rows.every((r) => r[4] > 0 && r[5].every(Number.isFinite)),
      )
    )
      throw Error(file);
  } else if (result.schema !== 2) throw Error(file);
  if (
    file.endsWith("-line.json.gz") &&
    (file !== result.date + "-" + result.line + "-line.json.gz" ||
      !result.gaps.length ||
      !result.gaps.every(
        (g: Gap) =>
          g.duration > 0 &&
          g.items.length &&
          g.items.every(
            (v) =>
              v.scenarios.length === summary.scenarios.length &&
              v.m.length === 7,
          ),
      ))
  )
    throw Error(file);
  return result;
}
function manifestRequest() {
  const p = fetch("./v2/manifest.json", { cache: "no-cache" }).then((r) =>
    r.json(),
  );
  cache.set("manifest", p);
  return p;
}
function useFile<V>(file: string) {
  const [state, set] = useState<{ file: string; data?: V; error?: boolean }>();
  useEffect(() => {
    if (!file) return;
    let active = true;
    if (!cache.has(file)) cache.set(file, load(file));
    cache
      .get(file)!
      .then((data) => {
        if (active) set({ file, data: data as V });
      })
      .catch(() => {
        if (active) set({ file, error: true });
      });
    return () => {
      active = false;
    };
  }, [file]);
  return state?.file === file ? state : { file };
}
type Props = { t: T; study: Study; de: boolean };
export default function Decision({ t, study, de }: Props) {
  const [url, set] = useState(location.search),
    [query, filter] = useState(""),
    [after, toggle] = useState(true),
    [zone, pick] = useState(""),
    [copied, copy] = useState(false);
  const [layers, map] = useState<ReturnType<typeof prepare> | null>();
  useEffect(() => {
    const back = () => set(location.search);
    addEventListener("popstate", back);
    Promise.all(["map", "context"].map((f) => fetchData(f, study.id)))
      .then(([a, b]) => map(prepare(a, b)))
      .catch(() => map(null));
    return () => removeEventListener("popstate", back);
  }, [study.id]);
  const leaders = useFile<Leaders>("leaders.json"),
    spatial = useFile<PositionTest>("representative.json");
  const params = new URLSearchParams(url),
    date = days.find((d) => d === params.get("date")) ?? days[0];
  const objective = params.get("objective") || "access",
    k = objectives.includes(objective) ? objectives.indexOf(objective) : 1;
  const index = useFile<Index>(date + "-index.json.gz"),
    data = index.data,
    scope = params.get("district") || "Berlin";
  const district = data && Object.hasOwn(data.ranks, scope) ? scope : "Berlin";
  const ranking = data?.ranks[district][k] ?? [],
    winner = ranking.find((r) => r[0] === params.get("line")) ?? ranking[0];
  const line = winner?.[0],
    file = useFile<Line>(line ? date + "-" + line + "-line.json.gz" : ""),
    dest = useFile<Dest>("destinations.json");
  function change(p: Record<string, string>, replace = false) {
    const next = new URLSearchParams({
      view: "ranking",
      date,
      objective: objectives[k],
      district,
      line: line || "",
      ...p,
    });
    history[replace ? "replaceState" : "pushState"](null, "", "?" + next);
    set(location.search);
    pick("");
    copy(false);
  }
  if (index.error || file.error || study.id !== summary.legacy)
    return (
      <p role="alert">
        {t("Datenversion nicht verfügbar.", "Data version unavailable.")}{" "}
        <a href={location.href}>{t("Neu laden", "Retry")}</a>
      </p>
    );
  if (!data)
    return (
      <p role="status" className="loading">
        {t("Rangliste wird geladen…", "Loading rankings…")}
      </p>
    );
  const n = (v: number, d = 2) => num(v, de, d),
    unit = [
      t("Menschen", "residents"),
      t("Einwohneräquivalente", "resident equivalents"),
      t("Äquivalente in der Gruppe", "group equivalents"),
      t("Äquivalente/min", "equivalents/min"),
    ];
  const value = (m: number[], duration: number, j = k) =>
    [m[0], m[1] / 7200, m[2] / 7200, m[1] / 120 / duration][j];
  const dayLeaders = leaders.data?.days[date];
  const leadText = (v?: Leader) =>
    v ? v.line + " · " + clock(v.time) : t("Nicht verfügbar", "Unavailable");
  const names = labels(t),
    base = data.base[district],
    gaps = file.data?.gaps;
  const requested = params.get("candidate");
  const gap =
    gaps?.find((g) => g.items.some((v) => v.id === requested)) ??
    gaps?.find((g) => g.items.some((v) => v.i === winner[1]));
  const item =
    gap?.items.find((i) => i.id === requested) ??
    gap?.items.find((i) => i.i === winner[1]);
  const local = (v: Item) =>
    district === "Berlin"
      ? v.m
      : Object.entries(v.areas).reduce(
          (sum, [a, m]) =>
            study.areas[a].district === district
              ? sum.map((x, j) => x + m[j])
              : sum,
          [0, 0, 0, 0, 0],
        );
  const filtered = ranking.filter(
    (r) =>
      !query ||
      norm(
        [
          r[0],
          r[3],
          ...data.search[r[0]]
            .filter(
              (a) =>
                district === "Berlin" || study.areas[a].district === district,
            )
            .map((a) => study.areas[a].name),
        ].join(" "),
      ).includes(norm(query)),
  );
  const percent = (s: number, p: number) => (p ? n(s / p / 72, 4) + "%" : "—");
  const dateLabel = (d: string) =>
    new Intl.DateTimeFormat(de ? "de-DE" : "en-GB", {
      dateStyle: "full",
      timeZone: "Europe/Berlin",
    }).format(new Date(Date.UTC(+d.slice(0, 4), 0, +d.slice(6), 12)));
  return (
    <article className="city-story decision">
      <header>
        <p>
          {t(
            "Eine zusätzliche Fahrt · 06:30–08:30 Uhr",
            "One extra trip · 06:30–08:30",
          )}{" "}
          · Europe/Berlin
        </p>
        <h1>
          {t(
            "Wo hilft die Fahrt am meisten?",
            "Where would the trip help most?",
          )}
        </h1>
        <section className="choices">
          {names.map((name, j) => (
            <button
              key={name}
              aria-pressed={k === j}
              onClick={() => {
                filter("");
                change({ objective: objectives[j], line: "" });
              }}
            >
              {name}
            </button>
          ))}
        </section>
        <p>
          {
            [
              t(
                "Wie viele Menschen gewinnen mindestens ein neues Zeitfenster?",
                "How many residents gain any new time window?",
              ),
              t(
                "Wir gewichten jede Startsekunde gleich. Ein Äquivalent entspricht einer Person mit zwei Stunden zusätzlicher Einstiegschance.",
                "Every start second has equal weight. One equivalent means two hours of added boarding opportunity for one resident.",
              ),
              t(
                "Zugewinn für Blöcke mit weniger als 80 % erfolgreichen Startzeiten vor der Fahrt. Keine Sozialklassifikation.",
                "Access gain in blocks initially below 80% success. This measures service gaps, not social vulnerability.",
              ),
              t(
                "Zusätzliche Erreichbarkeit je planmäßiger Fahrminute. Ohne Kosten oder Wendezeit.",
                "Added access per scheduled running minute. Excludes costs and turnaround.",
              ),
            ][k]
          }
        </p>
        <section className="filters">
          <label>
            {t("Fahrplantag", "Service date")}
            <select
              value={date}
              onChange={(e) => change({ date: e.target.value, line: "" })}
            >
              {days.map((d) => (
                <option key={d} value={d}>
                  {dateLabel(d)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t("Wohnbezirk", "Home district")}
            <select
              value={district}
              onChange={(e) => change({ district: e.target.value, line: "" })}
            >
              {Object.keys(data.ranks).map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
        </section>
      </header>
      {((data && scope !== district) ||
        (params.has("date") && date !== params.get("date")) ||
        objective !== objectives[k] ||
        (params.get("line") && params.get("line") !== line)) && (
        <p role="alert">
          {t(
            "Ungültige Auswahl. Die angezeigten Einstellungen gelten.",
            "Invalid selection. Check the displayed settings.",
          )}
        </p>
      )}
      <section className="decision-grid">
        <aside>
          <label>
            {t(
              "Linie, Ziel oder betroffenes Gebiet",
              "Line, destination or affected area",
            )}
            <input
              type="search"
              value={query}
              onChange={(e) => filter(e.target.value)}
            />
          </label>
          <p>
            {ranking.filter((r) => value(r[5], r[4]) > 0).length} /{" "}
            {ranking.length} {t("Linien mit Zugewinn", "lines with gains")} ·{" "}
            {n(data.audit.minutes)} {t("Abfahrten", "departures")}
          </p>
          <ol>
            {filtered.map((r) => (
              <li key={r[0]}>
                <button
                  aria-pressed={line === r[0]}
                  onClick={() => change({ line: r[0] })}
                >
                  <small>{ranking.indexOf(r) + 1}</small>
                  <b>{r[0]}</b>
                  <time>{clock(r[2])}</time>
                  <strong>{n(value(r[5], r[4]))}</strong>
                </button>
              </li>
            ))}
          </ol>
          {!filtered.length && (
            <p role="status">{t("Keine Treffer", "No matches")}</p>
          )}
          <small>
            {unit[k]} ·{" "}
            {t("Jeweils beste Minute der Linie", "Best minute per line")}
          </small>
        </aside>
        {gap && item && gaps ? (
          (() => {
            const m = local(item),
              items = gap.items,
              position = items.indexOf(item),
              peak = Math.max(
                ...items.map((v) => value(local(v), gap.duration)),
                1e-8,
              );
            const rows = Object.entries(item.areas)
              .filter(
                ([a]) =>
                  (district === "Berlin" ||
                    study.areas[a].district === district) &&
                  study.areas[a].days[0],
              )
              .map(([a, v]) => {
                const [p, s] = data.base[a];
                return {
                  id: a,
                  name: study.areas[a].name,
                  people: v[0],
                  before: s / p / 72,
                  after: (s + v[1]) / p / 72,
                };
              })
              .sort((a, b) => b.people - a.people);
            const select = (v: Item, replace = false) =>
              change({ candidate: v.id }, replace);
            const sim = dest.data,
              example =
                date === days[0]
                  ? (sim?.examples.find(
                      (e) => e.index === item.i && e.changed,
                    ) ?? sim?.examples.find((e) => e.index === item.i))
                  : undefined;
            return (
              <section className="brief">
                {requested && requested !== item.id && (
                  <p role="alert">
                    {t(
                      "Abfahrt unbekannt. Linienmaximum angezeigt.",
                      "Unknown departure. Showing line maximum.",
                    )}
                  </p>
                )}
                <p>
                  <BusFront size={20} />{" "}
                  {t("Simulierte Zusatzfahrt", "Simulated extra trip")} ·{" "}
                  {district}
                </p>
                <h2>
                  {line} · {clock(item.time)} → {gap.head}
                </h2>
                <label>
                  {t("Strecke und Lücke", "Route and gap")}
                  <select
                    value={gaps.indexOf(gap)}
                    onChange={(e) => select(gaps[+e.target.value].items[0])}
                  >
                    {gaps.map((g, j) => (
                      <option key={j} value={j}>
                        {clock(g.x)}–{clock(g.y)} · {g.stops[0][0]} → {g.head}
                      </option>
                    ))}
                  </select>
                </label>
                <output aria-live="polite">
                  +{n(value(m, gap.duration), 3)} {unit[k]}
                </output>
                <section className="hist" aria-hidden="true">
                  {items.map((v) => (
                    <i
                      key={v.id}
                      data-active={v === item}
                      style={{
                        height:
                          (100 * value(local(v), gap.duration)) / peak + "%",
                      }}
                    />
                  ))}
                </section>
                <input
                  type="range"
                  min={0}
                  max={items.length - 1}
                  value={position}
                  aria-label={t("Zusätzliche Abfahrt", "Additional departure")}
                  aria-valuetext={
                    clock(item.time) +
                    " · " +
                    n(value(m, gap.duration)) +
                    " " +
                    unit[k]
                  }
                  onChange={(e) => select(items[+e.target.value], true)}
                />
                <p>
                  {clock(gap.x)} → <b>{clock(item.time)}</b> → {clock(gap.y)} ·{" "}
                  {(item.time - gap.x) / 60} + {(gap.y - item.time) / 60} min
                </p>
                <small>
                  {t(
                    "Erste und letzte Testminute",
                    "First and last test minute",
                  )}{" "}
                  · {clock(items[0].time)}–{clock(items.at(-1)!.time)}
                </small>
                <section className="actions">
                  <button onClick={() => change({ line })}>
                    <RotateCcw size={16} /> {t("Linienmaximum", "Line maximum")}{" "}
                    {clock(winner[2])}
                  </button>
                  <button
                    onClick={async () => {
                      const link = new URL(location.href);
                      link.searchParams.set("candidate", item.id);
                      link.searchParams.set("line", line);
                      try {
                        await navigator.clipboard.writeText(link.href);
                        copy(true);
                      } catch {
                        window.prompt("URL", link.href);
                      }
                    }}
                  >
                    <Link2 size={16} />
                    {copied
                      ? t("Kopiert", "Copied")
                      : t("Link kopieren", "Copy link")}
                  </button>
                  <button onClick={() => window.print()}>
                    {t("Drucken", "Print")}
                  </button>
                </section>
                <h3>
                  {t("Einstieg in 15 Minuten", "Boarding within 15 minutes")}
                </h3>
                <p>
                  {t(
                    "Erfolgreiche Startzeit · vorher → nachher",
                    "Successful start time · before → after",
                  )}
                </p>
                <p>
                  {percent(base[1], base[0])} →{" "}
                  {percent(base[1] + m[1], base[0])} · {n(base[0])}{" "}
                  {t("modellierte Menschen", "modelled residents")}
                </p>
                <dl>
                  {names.map((name, j) => (
                    <Fragment key={j}>
                      <dt>{name}</dt>
                      <dd>
                        {n(value(m, gap.duration, j), 3)} {unit[j]}
                      </dd>
                    </Fragment>
                  ))}
                </dl>
                <p>
                  {n(m[4])}{" "}
                  {t(
                    "Menschen gewinnen mindestens eine Minute. In der Gruppe mit häufigen Lücken profitieren",
                    "residents gain at least a minute. In the frequent-gap group, reach is",
                  )}{" "}
                  {n(m[3])} / {n(base[2])} ·{" "}
                  {m[1] ? n((100 * m[2]) / m[1]) + "%" : "—"}{" "}
                  {t("des Zugewinns", "of total gain")} ·{" "}
                  {percent(base[3], base[2])} →{" "}
                  {percent(base[3] + m[2], base[2])}
                </p>
                <section className="choices">
                  {[
                    t("Fahrplan", "Timetable"),
                    t("Mit Zusatzfahrt", "With extra trip"),
                  ].map((s, j) => (
                    <button
                      key={s}
                      aria-pressed={after === !!j}
                      onClick={() => toggle(!!j)}
                    >
                      {s}
                    </button>
                  ))}
                </section>
                {layers ? (
                  <ComparisonMap
                    {...{ layers, after, t, study, de, line }}
                    selected={zone}
                    select={pick}
                    rows={
                      rows.findIndex((r) => r.id === zone) >= 4
                        ? [
                            ...rows.slice(0, 3),
                            rows.find((r) => r.id === zone)!,
                          ]
                        : rows.slice(0, 4)
                    }
                    trip={{
                      duration: gap.duration,
                      path: gap.path,
                      stops: gap.stops.map(([name, x, y, d]) => [
                        x,
                        y,
                        name,
                        d,
                      ]),
                    }}
                  />
                ) : layers === null ? (
                  <p>
                    {t(
                      "Karte nicht verfügbar. Werte unten.",
                      "Map unavailable. Values below.",
                    )}
                  </p>
                ) : null}
                <p>
                  {t(
                    "Karte mit bis zu vier Gebieten nach Reichweite und Auswahl. Liste aller betroffenen Gebiete mit ≥90 % Abdeckung, vorher → nachher.",
                    "Up to four areas by reach and selection on the map. All affected areas with ≥90% coverage below, before → after.",
                  )}
                </p>
                {!m[0] && (
                  <p role="status">
                    {t(
                      "Kein zusätzliches Einstiegsfenster in dieser Auswahl.",
                      "No additional boarding window in this selection.",
                    )}
                  </p>
                )}
                {rows.map((r) => (
                  <button
                    className="area-row"
                    key={r.id}
                    aria-pressed={zone === r.id}
                    onClick={() => pick(r.id)}
                  >
                    {r.name} · {n(r.before, 3)}% → {n(r.after, 3)}% · +
                    {n(r.people)} {t("Menschen", "residents")} ·{" "}
                    {n(data.base[r.id][0])}/{n(study.areas[r.id].pop)}
                  </button>
                ))}
                <h3>
                  {t("Betriebliche Prüfung nötig", "Operational review needed")}
                </h3>
                <p>
                  {gap.duration / 60} min · {gap.stops.length}{" "}
                  {t("Haltestellen", "stops")} · {gap.template} ·{" "}
                  {t("Kleinster Abstand im Muster", "Minimum pattern spacing")}{" "}
                  {gapText(item.same)} ·{" "}
                  {t("Andere Muster derselben Linie", "Other patterns on line")}{" "}
                  {item.parallel === null ? ">40 min" : gapText(item.parallel)}
                </p>
                {(item.same < 240 ||
                  (item.parallel ?? 9999) < 240 ||
                  gap.variable ||
                  gap.alignmentWarning) && (
                  <p>
                    <b>{t("Prüfhinweis", "Check")}</b>{" "}
                    {[
                      item.same <= 0 && t("Überholung", "overtaking"),
                      (item.same < 240 || (item.parallel ?? 9999) < 240) &&
                        t("enger Abstand", "bunching"),
                      gap.variable &&
                        t("abweichende Fahrzeiten", "variable timings"),
                      gap.alignmentWarning &&
                        t("Liniengeometrie", "shape alignment"),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
                <p>
                  {t(
                    "Keine Daten zu Umlauf, Personal, Kapazität, Leerfahrt oder Kosten im Modell.",
                    "Vehicle duties, staffing, capacity, deadhead and costs are outside the model.",
                  )}
                </p>
                <details>
                  <summary>{t("Fahrtverlauf", "Stop sequence")}</summary>
                  {gap.stops.map(([name, , , d, p], j) => (
                    <p key={j}>
                      {clock(item.time + d, true)} · {name}{" "}
                      {!p && t("kein Einstieg", "no pickup")}
                    </p>
                  ))}
                </details>
                <h3>
                  {t(
                    "Wie stabil ist der Vorschlag?",
                    "How stable is this proposal?",
                  )}
                </h3>
                <p>
                  {t(
                    "Berlinweit · Rang unter allen Abfahrten · feste Gruppe. Szenarien, keine Prognose.",
                    "Citywide · rank among all departures · fixed group. Scenarios, not forecasts.",
                  )}{" "}
                  {names[k]} · {unit[k]}
                </p>
                {date === days[0] && spatial.data && (
                  <p>
                    {t(
                      "Der Startpunkt zählt. Mit Blockschwerpunkten innerhalb der Fläche statt der ursprünglichen Punkte ändert sich die beste Abfahrt für Erreichbarkeit in der gemeinsamen Stichprobe.",
                      "Origin choice matters. Using centroids where inside the block changes the Access leader on the common sample.",
                    )}{" "}
                    {n(spatial.data.commonBlocks)} {t("Blöcke", "blocks")} ·{" "}
                    {spatial.data.original[1][0]}{" "}
                    {clock(spatial.data.original[1][1])} →{" "}
                    {spatial.data.alternative[1][0]}{" "}
                    {clock(spatial.data.alternative[1][1])}
                  </p>
                )}
                <p>
                  {t(
                    "Spanne bei neun Tempo- und Zeitgrenzenkombinationen",
                    "Range across nine speed and threshold combinations",
                  )}{" "}
                  ·{" "}
                  {n(
                    Math.min(
                      ...item.scenarios
                        .slice(0, 9)
                        .map((r) => value(r, gap.duration)),
                    ),
                    3,
                  )}
                  –
                  {n(
                    Math.max(
                      ...item.scenarios
                        .slice(0, 9)
                        .map((r) => value(r, gap.duration)),
                    ),
                    3,
                  )}
                </p>
                <p>
                  {t(
                    "Gleiches Muster und gleiche Abfahrtszeit · Berlinweit",
                    "Same pattern and departure time · Berlin-wide",
                  )}{" "}
                  · {dateLabel(days.find((d) => d !== date)!)} ·{" "}
                  {item.other
                    ? n(value(item.other.metrics, item.other.duration), 3) +
                      (item.other.sameTiming
                        ? ""
                        : t(
                            " · andere planmäßige Fahrzeiten",
                            " · different scheduled timings",
                          ))
                    : t("Kein vergleichbares Muster", "No matching pattern")}
                </p>
                <details>
                  <summary>
                    {t(
                      "Gehtempo und Zeitgrenze",
                      "Walking speed and threshold",
                    )}{" "}
                    · {t("Rang", "Rank")}{" "}
                    {Math.min(
                      ...item.scenarios.slice(0, 9).map((r) => r[3 + k]),
                    )}
                    –
                    {Math.max(
                      ...item.scenarios.slice(0, 9).map((r) => r[3 + k]),
                    )}
                  </summary>
                  {item.scenarios.map((r, j) => {
                    const [v, T, start, grid, offset] = summary.scenarios[j];
                    return (
                      <p key={j}>
                        {v / 10} m/s · {T / 60} min ·{" "}
                        {clock(start + offset, true)}{" "}
                        {grid ? " / " + grid + " s" : ""} →{" "}
                        <b>
                          {n(
                            value(
                              r.map((x, h) =>
                                h === 1 || h === 2 ? x * (grid || 1) : x,
                              ),
                              gap.duration,
                            ),
                            3,
                          )}
                        </b>{" "}
                        · #{r[3 + k]} · {t("Vorn", "Leader")}{" "}
                        {leadText(dayLeaders?.matrix[j][k])}
                      </p>
                    );
                  })}
                  <h4>
                    {t(
                      "Zusatzminuten · Effizienz",
                      "Overhead minutes · Efficiency",
                    )}
                  </h4>
                  {summary.config.overheadMinutes.map((x, j) => (
                    <p key={x}>
                      +{x} min →{" "}
                      {n(item.m[1] / 7200 / (gap.duration / 60 + x), 3)} · #
                      {item.special[j]} · {t("Vorn", "Leader")}{" "}
                      {leadText(dayLeaders?.overhead[j])}
                    </p>
                  ))}
                  <h4>{names[2]}</h4>
                  {[70, 80, 90].map((x, j) => (
                    <p key={x}>
                      &lt;{x}% → {n(item.m[[5, 2, 6][j]] / 7200)} · #
                      {
                        [
                          item.special[4],
                          item.scenarios[0][5],
                          item.special[5],
                        ][j]
                      }
                    </p>
                  ))}
                </details>
                <h3>
                  {t(
                    "Schule und Gewerbe · Auswahl",
                    "Schools and registrations · Shortlist",
                  )}
                </h3>
                <p>
                  {t(
                    "Nur die vier Berliner Zielgewinner am 05.01.2027, alle Wohnblöcke im Modell. 18 Starts vor 08:00 für die Frist, sonst 24.",
                    "Only the four citywide objective leaders on 5 Jan 2027, all modelled blocks. 18 starts before 08:00 for the deadline, otherwise 24.",
                  )}
                </p>
                {sim &&
                  !sim.records.some(
                    (r) => r.index === item.i && date === days[0],
                  ) && (
                    <p>
                      {t(
                        "Ausgewählte Fahrt nicht untersucht.",
                        "Selected trip not evaluated.",
                      )}
                    </p>
                  )}
                {sim?.records
                  .filter((r) => r.step === 60)
                  .map((r) => (
                    <p key={r.index}>
                      {t("Kontrolle im Minutentakt", "One-minute check")} ·{" "}
                      {r.line} {clock(r.time)} → +{n(r.deadlineReach)} OSZ
                      ≤08:00
                    </p>
                  ))}
                {dest.error && (
                  <p role="alert">
                    {t(
                      "Zieldaten nicht verfügbar",
                      "Destination data unavailable",
                    )}
                  </p>
                )}
                {sim?.records
                  .filter((r) => r.step === 300)
                  .map((r) => (
                    <details key={r.index}>
                      <summary>
                        {r.line} · {clock(r.time)} → +{n(r.deadlineReach)}{" "}
                        {t(
                          "Menschen mit neuer OSZ-Chance bis 08:00",
                          "residents gaining an OSZ by 08:00",
                        )}
                      </summary>
                      <p>
                        {t(
                          "Öffentliches Oberstufenzentrum bis 08:00",
                          "Public vocational school by 08:00",
                        )}{" "}
                        ·{" "}
                        {n((100 * r.deadlineBefore) / r.deadlineDenominator, 4)}
                        % →{" "}
                        {n((100 * r.deadlineAfter) / r.deadlineDenominator, 4)}%
                      </p>
                      <p>
                        Ø OSZ ≤30 min ·{" "}
                        {n(r.schoolsBefore / r.schoolsDenominator, 6)} →{" "}
                        {n(r.schoolsAfter / r.schoolsDenominator, 6)}
                      </p>
                      <p>
                        Ø{" "}
                        {t(
                          "IHK-Registrierungen, keine Stellen",
                          "IHK registrations, not jobs",
                        )}{" "}
                        ≤45 min ·{" "}
                        {n(
                          r.registrationsBefore / r.registrationsDenominator,
                          3,
                        )}{" "}
                        →{" "}
                        {n(
                          r.registrationsAfter / r.registrationsDenominator,
                          3,
                        )}
                      </p>
                      <a
                        href={
                          "?view=ranking&objective=" +
                          objectives[
                            summary.days["20270105"].best.findIndex(
                              (b) => b[1] === r.index,
                            )
                          ]
                        }
                      >
                        {t("Vorschlag öffnen", "Open proposal")} →
                      </a>
                    </details>
                  ))}
                {example && (
                  <details>
                    <summary>
                      {example.changed
                        ? t("Beispielweg", "Example journey")
                        : t(
                            "Unveränderter Beispielweg",
                            "Unchanged example journey",
                          )}{" "}
                      · {study.areas[example.area].name} → {example.school} ·{" "}
                      {clock(example.start)}
                    </summary>
                    {[example.before, example.after].map((v, j) => (
                      <section key={j}>
                        <h4>
                          {j
                            ? t("Mit Zusatzfahrt", "With extra trip")
                            : t("Fahrplan", "Timetable")}{" "}
                          · {clock(v.end, true)}
                        </h4>
                        {v.rides.map((r, h) => (
                          <p key={h}>
                            {r[3]} s{" "}
                            {t(
                              "Fußweg inkl. Mindestumstieg",
                              "walk incl. transfer minimum",
                            )}{" "}
                            · {r[1]}
                            {r[2] ? "+" : ""} · {r[4]} {clock(r[5], true)} →{" "}
                            {r[6]} {clock(r[7], true)}
                          </p>
                        ))}
                        <p>
                          {v.feet} s {t("Fußweg zum Ziel", "final walk")}
                        </p>
                      </section>
                    ))}
                  </details>
                )}
                <a
                  download={item.id + ".csv"}
                  href={
                    "data:text/csv;charset=utf-8," +
                    encodeURIComponent(
                      "id,scope,reach,residentSeconds,equitySeconds,priorityReach,reach60,durationSeconds\n" +
                        [
                          item.id,
                          district,
                          ...m.slice(0, 5),
                          gap.duration,
                        ].join(","),
                    )
                  }
                >
                  CSV · {t("Diese Fahrt", "Selected trip")}
                </a>
              </section>
            );
          })()
        ) : (
          <p role="status">
            {t("Fahrtvorschlag wird geladen…", "Loading trip proposal…")}
          </p>
        )}
      </section>
      <footer>
        <a href="?view=method">
          {t("Methode und Daten", "Method and data")} <ArrowRight size={16} />
        </a>{" "}
        ·{" "}
        <a href="?view=ranking&legacy=1">
          {t(
            "Frühere Studie · 5-Minuten-Raster",
            "Legacy study · 5-minute grid",
          )}
        </a>
      </footer>
    </article>
  );
}
function gapText(s: number) {
  return s + " s";
}
