import { useEffect, useMemo, useRef, useState, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "motion/react";

import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import {
  Sun,
  Moon,
  BusFront,
  MapPin,
  Share,
  Check,
  Search,
  X,
  ChevronDown,
  GraduationCap,
  BriefcaseBusiness,
  Map as MapIcon,
  List,
  ArrowUpDown,
  ArrowLeft,
} from "lucide-react";
import {
  type Study,
  type T,
  keys,
  mapKeys,
  breaks,
  mapValue,
  outOfHundred,
  clock,
  num,
  metric,
  norm,
  names,
  fetchData,
} from "./model";
import { Button } from "./ui";
import Atlas from "./Atlas";
import RankingPage, { type Ranking } from "./Ranking";
import Overview from "./Overview";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import "@fontsource-variable/inter";
import "maplibre-gl/dist/maplibre-gl.css";
import "./style.css";

const Details = lazy(() => import("./Details"));
const prefs = new URLSearchParams(location.search);
if (prefs.get("view") === "trip" || location.hash === "#ranking") {
  history.replaceState(null, "", "?view=ranking");
  prefs.set("view", "ranking");
}
const Decision = lazy(() => import("./Decision"));
const ranked = prefs.get("view") === "ranking";
const overview =
  !["area", "day", "metric"].some((key) => prefs.has(key)) &&
  !["map", "list"].includes(prefs.get("view") || "");
function device() {
  try {
    return localStorage.getItem("takt-language") || navigator.language;
  } catch {
    return navigator.language;
  }
}
const local = device().toLowerCase().startsWith("de");
function ThemeSwitch({ t }: { t: T }) {
  const root = document.documentElement;
  const [dark, setDark] = useState(root.dataset.theme === "dark");
  useEffect(() => {
    const observer = new MutationObserver(() =>
      setDark(root.dataset.theme === "dark"),
    );
    observer.observe(root, { attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, [root]);
  const label = dark
    ? t("Hellen Modus aktivieren", "Switch to light mode")
    : t("Dunklen Modus aktivieren", "Switch to dark mode");
  const Icon = dark ? Sun : Moon;
  return (
    <button
      className="theme-switch"
      type="button"
      title={label}
      aria-label={label}
      onClick={() => {
        const next = dark ? "light" : "dark";
        root.dataset.preference = next;
        try {
          localStorage.setItem("takt-theme", next);
        } catch {}
      }}
    >
      <Icon aria-hidden="true" size={19} strokeWidth={1.9} />
    </button>
  );
}

function App() {
  const [de, language] = useState(local),
    t: T = (a, b) => (de ? a : b);
  const [study, set] = useState<Study & { ranking: Ranking }>(),
    [error, fail] = useState(false);
  useEffect(() => {
    document.documentElement.lang = de ? "de" : "en";
    document.title =
      "Taktatlas Berlin | " +
      (ranked
        ? prefs.has("simulate")
          ? t("Simulation", "Simulation")
          : t("Rangliste", "Line ranking")
        : prefs.get("view") === "method"
          ? t("Methode", "Method")
          : overview
            ? t("Mobilitätslücken", "Transit gaps")
            : t("Karte und Liste", "Map and list"));
  }, [de]);
  useEffect(() => {
    Promise.all([fetchData("study"), fetchData("ranking")])
      .then(([s, ranking]: [Study, Ranking]) => {
        if (
          !s.areas?.Berlin ||
          !s.areas.Berlin.days?.[0] ||
          Object.keys(s.areas).length !== 555 ||
          !Object.values(s.areas).every(
            (a) =>
              a.days.length === 2 &&
              a.days.every(
                (d) =>
                  !a.n ||
                  (!!d &&
                    d.series.length === 3 &&
                    d.series.every(
                      (l) => l.length === 24 && l.every(Number.isFinite),
                    )),
              ),
          )
        )
          throw Error();
        if (ranking.id !== s.id) throw Error("version");
        if (
          ranking.destinations?.length !== 5 ||
          !ranking.routes?.[1] ||
          !ranking.limited?.routes?.[1] ||
          !ranking.districts ||
          !Object.keys(ranking.districts).every(
            (d) => ranking.limited.districts[d]?.length,
          ) ||
          Object.keys(ranking.districts).length !== 12 ||
          ![
            ...ranking.routes,
            ...ranking.limited.routes,
            ...Object.values(ranking.limited.districts).flat(),
            ...Object.values(ranking.districts).flat(),
          ].every(
            (r) =>
              r.people > 0 &&
              r.zones.length &&
              r.zones.every(([id]) => s.areas[id]) &&
              r.variants.some(
                (v) => v.time === r.time && v.people === r.people,
              ),
          )
        )
          throw Error();
        set({ ...s, ranking });
      })
      .catch(() => fail(true));
  }, []);
  if (!study)
    return (
      <section className="loading" role="status">
        {error ? (
          <>
            <p>{t("Daten nicht verfügbar.", "Study data unavailable.")}</p>
            <Button kind="primary" onClick={() => location.reload()}>
              {t("Erneut versuchen", "Retry")}
            </Button>
          </>
        ) : (
          t("Berlin wird geladen…", "Loading Berlin…")
        )}
      </section>
    );
  return (
    <Explorer
      study={study}
      de={de}
      t={t}
      lang={(v) => {
        language(v);
        try {
          localStorage.setItem("takt-language", v ? "de" : "en");
        } catch {}
      }}
    />
  );
}
function Explorer({
  study,
  de,
  lang,
  t,
}: {
  study: Study & { ranking: Ranking };
  de: boolean;
  lang: (v: boolean) => void;
  t: T;
}) {
  const { areas } = study;
  const initial = prefs.get("area") || "";
  const [selected, select] = useState(
    Object.hasOwn(areas, initial) ? initial : "Berlin",
  );
  const [day, setDay] = useState(prefs.get("day") === "sun" ? 1 : 0);
  const [m, mode] = useState(
    Math.max(
      0,
      keys.findIndex((k) => k === prefs.get("metric")),
    ),
  );
  const panel = ["method"].includes(prefs.get("view") || "")
    ? prefs.get("view")!
    : "";
  const [list, setList] = useState(prefs.get("view") === "list");
  const [query, filter] = useState(""),
    [open, suggest] = useState(false),
    [active, highlight] = useState(0);
  const [sort, order] = useState(0),
    [copied, copy] = useState(false),
    [focus, zoom] = useState(0);
  const [index, inspect] = useState(-1),
    [expanded, expand] = useState(false);
  const search = useRef<HTMLInputElement>(null);

  const a = areas[selected],
    d = a.days[day],
    valid = d && a.n / a.pop >= 0.9;
  const options = useMemo(() => {
    const options = Object.keys(areas).filter((id) =>
      norm(
        [areas[id].name, areas[id].district, areas[id].region].join(" "),
      ).includes(norm(query)),
    );
    options.sort((x, y) => {
      const a = areas[x],
        b = areas[y];
      return (
        Number(!!a.district) - Number(!!b.district) ||
        Number(!norm(a.name).startsWith(norm(query))) -
          Number(!norm(b.name).startsWith(norm(query))) ||
        a.name.localeCompare(b.name, "de")
      );
    });
    return options;
  }, [areas, query]);
  const choices = query
    ? options.slice(0, 9)
    : ["Berlin", "Lichtenberg", "Mitte", "Pankow", "Spandau", "Neukölln"];
  useEffect(() => {
    if (open && !list)
      document
        .getElementById("match" + active)
        ?.scrollIntoView({ block: "nearest" });
  }, [active, open, list, query]);
  const rows = options.filter((id) => areas[id].district);
  if (sort)
    rows.sort((x, y) => {
      const a = areas[x],
        b = areas[y];
      return !a.n || a.n / a.pop < 0.9
        ? 1
        : !b.n || b.n / b.pop < 0.9
          ? -1
          : sort * (a.days[day]![mapKeys[m]] - b.days[day]![mapKeys[m]]);
    });
  useEffect(() => {
    if (panel || ranked) return;
    const url = new URL(location.href);
    url.search = overview
      ? panel
        ? "?view=" + panel
        : ""
      : new URLSearchParams({
          area: selected,
          metric: keys[m],
          day: day ? "sun" : "tue",
          view: panel || (list ? "list" : "map"),
        }).toString();
    history.replaceState(null, "", url);
  }, [selected, day, m, list, panel]);
  function choose(id: string) {
    document.querySelector(".panel")?.scrollTo(0, 0);
    select(id);
    zoom((v) => v + 1);
    suggest(false);
    filter("");
    setList(false);
    inspect(-1);
    if (list || document.activeElement === search.current) {
      document.querySelector<HTMLElement>(".place button")?.focus();
    }
    expand(false);
  }
  async function share() {
    try {
      await navigator.clipboard.writeText(location.href);
      copy(true);
      setTimeout(() => copy(false), 2200);
    } catch {
      window.prompt(t("Link kopieren", "Copy link"), location.href);
    }
  }
  const title = [
    t("In 15 Minuten in Bus oder Bahn?", "Can you board within 15 minutes?"),
    t("Bis acht zur Berufsschule?", "Can you reach a vocational school by 8?"),
    t(
      "Wie viele Gewerbeeinträge erreichst du in 45 Minuten?",
      "How many business registrations can you reach in 45 minutes?",
    ),
  ][m];
  const example = [
    t(
      "Beispiel für 24 Starts ab 06:30 Uhr. Du gehst um 07:00 Uhr los. Schaffst du es bis 07:15 Uhr in einen Bus oder eine Bahn? Fußweg und Wartezeit zählen mit.",
      "One of 24 starts from 06:30. Imagine leaving at 7:00. Can you get on a bus or train by 7:15? Walking to the stop and waiting both count.",
    ),
    t(
      "Wie viele der modellierten Starts erlauben die Ankunft an einem öffentlichen OSZ bis 08:00 Uhr? Die angenommene Frist gilt im Modell auch am Sonntag.",
      "Can you reach a public vocational school by 08:00? This tests a modelled deadline on both days, including Sunday.",
    ),
    t(
      "Wenn du um 07:00 Uhr losgehst, wie viele IHK-Registrierungen erreichst du zu Fuß und mit Bus oder Bahn bis 07:45 Uhr? Wir testen das für verschiedene Startzeiten.",
      "If you leave home at 7:00, how many IHK registrations could you reach by 7:45 on foot or by public transport? We tried this at different times.",
    ),
  ][m];
  const date = day
    ? t("10. Jan. 2027", "10 Jan 2027")
    : t("5. Jan. 2027", "5 Jan 2027");
  const series = d?.series[m] || [];
  const lo =
    m === 0 ? Math.max(0, Math.floor(Math.min(...series) / 10) * 10 - 10) : 0;
  const hi =
    m === 0
      ? 100
      : Math.max(
          1,
          Math.ceil(Math.max(...series) / (m === 1 ? 1 : 1000)) *
            (m === 1 ? 1 : 1000),
        );
  const city = areas.Berlin.days[day]![mapKeys[m]];
  const value = d?.[mapKeys[m]] ?? 0;
  const citywide = selected === "Berlin";
  const district = a.district || (citywide ? "" : selected);
  const localLink = new URLSearchParams({
    view: "ranking",
    objective: "equity",
  });
  if (district) localLink.set("district", district);
  const displayResult = (v: number) =>
    m === 2 ? num(v, de) : outOfHundred(v, de);
  const gap = Math.round(value) - Math.round(city);
  const answer = citywide
    ? t("So sieht es morgens in Berlin aus", "A morning in Berlin")
    : gap === 0
      ? t(
          "Etwa wie im Berliner Durchschnitt",
          "About the same as Berlin overall",
        )
      : gap < 0
        ? [
            t(
              "Hier gelingt der schnelle Einstieg seltener als in Berlin insgesamt.",
              "Catching a ride here is harder than usual for Berlin.",
            ),
            t(
              "Hier kommt man seltener pünktlich zur Schule als im Berliner Schnitt.",
              "It’s harder to reach school on time here than in Berlin overall.",
            ),
            t(
              "Von hier erreichst du weniger Gewerbeeinträge als im Berliner Schnitt.",
              "You can reach fewer business registrations than the Berlin average.",
            ),
          ][m]
        : [
            t(
              "Hier gelingt der schnelle Einstieg öfter als in Berlin insgesamt.",
              "Catching a ride here is easier than usual for Berlin.",
            ),
            t(
              "Hier kommt man öfter pünktlich zur Schule als im Berliner Schnitt.",
              "It’s easier to reach school on time here than in Berlin overall.",
            ),
            t(
              "Von hier erreichst du mehr Gewerbeeinträge als im Berliner Schnitt.",
              "You can reach more business registrations than the Berlin average.",
            ),
          ][m];
  const summary = [
    t(
      "modellierten Starts erlauben den Einstieg binnen 15 Minuten.",
      "modelled starts allow boarding within 15 minutes.",
    ),
    t(
      "modellierten Starts erlauben die Ankunft an einem öffentlichen OSZ bis 08:00 Uhr.",
      "modelled starts allow arrival at a public vocational school by 08:00.",
    ),
    t(
      "Gewerbeeinträge erreichst du im Schnitt in 45 Minuten.",
      "business registrations are within reach on average across the modelled starts.",
    ),
  ][m];
  const explain = [
    t(
      "Wir zählen die erste erreichbare Fahrt in jede Richtung.",
      "We count the first ride you can catch, even if it goes in the wrong direction for your trip.",
    ),
    t(
      "Auch wenn eine Schule erreichbar ist, kann der Weg zu deiner eigenen Schule länger dauern.",
      "Your own school may be farther away. Reaching any one of the schools counts.",
    ),
    t(
      "Die Zahl zählt IHK-Registrierungen in erreichbaren Rasterzellen. Beschäftigte und freie Stellen brauchen eigene Daten.",
      "The count uses IHK registrations in reachable grid cells. Employment and vacancies require separate data.",
    ),
  ][m];
  const info = t("Methode", "Method");
  const tabNames = names(t);
  const label = t("Stadtteil suchen", "Find a neighbourhood");
  return (
    <>
      <a className="skip" href="#content">
        {t("Zum Inhalt", "Skip to content")}
      </a>
      <header className="top" role="banner">
        <a className="brand" href="./">
          <img src="./t.svg" alt="" />
          <b>Taktatlas</b> Berlin
        </a>
        <nav aria-label={t("Hauptnavigation", "Main navigation")}>
          <a
            href="./"
            aria-current={overview && !ranked && !panel ? "page" : undefined}
          >
            {t("Überblick", "Overview")}
          </a>
          <a href="?view=ranking" aria-current={ranked ? "page" : undefined}>
            {t("Rangliste", "Line ranking")}
          </a>
          <a
            href={
              panel && initial
                ? "?" +
                  new URLSearchParams({
                    ...Object.fromEntries(prefs),
                    view: "map",
                  })
                : "?view=map"
            }
            aria-current={!overview && !panel ? "page" : undefined}
          >
            {t("Karte", "Berlin map")}
          </a>
          <a
            aria-current={panel === "method" ? "page" : undefined}
            href="?view=method"
          >
            {info}
          </a>
        </nav>
        <section
          className="preferences"
          aria-label={t("Einstellungen", "Preferences")}
        >
          <ThemeSwitch t={t} />
          <section className="lang" aria-label="Sprache / Language">
            {["DE", "EN"].map((l, i) => (
              <button
                key={l}
                lang={l.toLowerCase()}
                aria-label={i ? "EN English" : "DE Deutsch"}
                aria-pressed={i === Number(!de)}
                onClick={() => lang(!i)}
              >
                {l}
              </button>
            ))}
          </section>
        </section>
      </header>
      <main id="content" tabIndex={-1}>
        {ranked ? (
          prefs.has("legacy") ||
          (!prefs.has("objective") &&
            !prefs.has("candidate") &&
            ["simulate", "focus", "line", "time"].some((key) =>
              prefs.has(key),
            )) ? (
            <>
              <p style={{ textAlign: "center" }}>
                {t(
                  "Frühere Studie · 05.01.2027 · 24 Starts",
                  "Legacy study · 5 Jan 2027 · 24 starts",
                )}{" "}
                ·{" "}
                <a href="?view=ranking">
                  → {t("Vier Ziele", "Four objectives")}
                </a>
              </p>
              <RankingPage {...{ study, t, de }} ranking={study.ranking} />
            </>
          ) : (
            <Suspense fallback={<p>…</p>}>
              <Decision {...{ study, t, de }} />
            </Suspense>
          )
        ) : panel ? (
          <Suspense fallback={<p>…</p>}>
            <Details {...{ study, t, de }} />
          </Suspense>
        ) : overview ? (
          <Overview {...{ study, t, de }} ranking={study.ranking} />
        ) : (
          <article className="workspace">
            <aside className="panel" aria-label={t("Ergebnisse", "Results")}>
              <section className="modes">
                <SegmentedControl
                  label={t("Kartenthema", "Map layer")}
                  value={String(m)}
                  onChange={(s) => {
                    mode(+s);
                    inspect(-1);
                    document.querySelector(".panel")?.scrollTo(0, 0);
                  }}
                  size="lg"
                  layout="fill"
                >
                  {tabNames.map((s, i) => (
                    <SegmentedControlItem
                      key={i}
                      value={String(i)}
                      icon={
                        [
                          <BusFront />,
                          <GraduationCap />,
                          <BriefcaseBusiness />,
                        ][i]
                      }
                      label={s}
                    />
                  ))}
                </SegmentedControl>
              </section>
              <section className="intro">
                <h1>{title}</h1>
                <p>{example}</p>
                <small>
                  {t("Fahrplan", "Timetable")} ·{" "}
                  {day === 0 ? "05.01.2027" : "10.01.2027"} ·{" "}
                  {m === 1 ? "06:30–07:55" : "06:30–08:25"} ·{" "}
                  {t("5-Minuten-Raster", "5-minute starts")}
                </small>
              </section>
              <section
                className="days"
                aria-label={t("Fahrplantag", "Schedule date")}
              >
                {[t("Dienstag", "Tuesday"), t("Sonntag", "Sunday")].map(
                  (s, i) => (
                    <button
                      key={s}
                      onClick={() => {
                        setDay(i);
                        inspect(-1);
                      }}
                      aria-pressed={day === i}
                    >
                      {s}
                    </button>
                  ),
                )}
              </section>
              <section className="report">
                <section className="place">
                  <button
                    aria-label={
                      selected === "Berlin"
                        ? t("Berlin – Gebiet suchen", "Berlin – Find an area")
                        : a.name + t(" – Zurück zu Berlin", " – Back to Berlin")
                    }
                    onClick={() => {
                      if (selected !== "Berlin") choose("Berlin");
                      else {
                        search.current?.focus();
                        suggest(true);
                      }
                    }}
                  >
                    {selected === "Berlin" ? <MapPin /> : <ArrowLeft />}
                    <strong>{a.name}</strong>
                  </button>
                  <Button
                    kind="icon"
                    aria-label={t("Link kopieren", "Copy link")}
                    onClick={share}
                  >
                    {copied ? <Check /> : <Share />}
                  </Button>
                  {copied && (
                    <output>{t("Link kopiert", "Link copied")}</output>
                  )}
                </section>
                {valid ? (
                  <>
                    <section className="finding" aria-live="polite">
                      <h2>{answer}</h2>
                      <p className="takeaway">
                        <strong>
                          {m === 2
                            ? num(value, de)
                            : de
                              ? "Bei " +
                                (value > 99.49 && value < 100
                                  ? "fast allen"
                                  : outOfHundred(value, de).toLowerCase())
                              : outOfHundred(value, de)}
                        </strong>{" "}
                        {summary}
                      </p>
                      {!citywide && (
                        <ul className="local-comparison">
                          {[value, city].map((v, i) => (
                            <li key={i}>
                              <b>
                                {i
                                  ? t("Berliner Durchschnitt", "Berlin average")
                                  : a.name}
                              </b>
                              <strong>{displayResult(v)}</strong>
                              <i className="measure" aria-hidden="true">
                                <i
                                  style={{
                                    width:
                                      (100 * v) /
                                        (m === 2
                                          ? Math.max(value, city, 1)
                                          : 100) +
                                      "%",
                                  }}
                                />
                              </i>
                            </li>
                          ))}
                        </ul>
                      )}
                      <p>
                        {explain}{" "}
                        {day === 1 && m !== 0
                          ? t(
                              "Sonntags prüfen wir nur den Weg, unabhängig von Öffnungszeiten.",
                              "On Sunday we check travel only, even if the destination is closed.",
                            )
                          : ""}
                      </p>
                      {m === 0 && (
                        <section className="access-gap">
                          <p>
                            {d.poor === 0
                              ? t(
                                  "In keinem erfassten Wohnblock scheitert der Einstieg bei fünf oder mehr der 24 Starts.",
                                  "No covered block misses boarding for five or more of the 24 starts.",
                                )
                              : t(
                                  `Für ${num(d.poor, de)} Menschen in ${a.name} klappt der Einstieg bei mindestens 5 von 24 Starts nicht.`,
                                  `For ${num(d.poor, de)} residents in ${a.name}, boarding fails for at least 5 of 24 starts.`,
                                )}
                          </p>
                          {day === 0 && (
                            <a href={"?" + localLink}>
                              {t(
                                `Wo hilft ein Bus in ${district || "Berlin"} bei häufigen Lücken?`,
                                `Which bus could help with frequent gaps in ${district || "Berlin"}?`,
                              )}
                            </a>
                          )}
                        </section>
                      )}
                      {selected === "Berlin" && (
                        <p className="reference">
                          {t(
                            "Wähle ein Gebiet, um es mit Berlin zu vergleichen.",
                            "Select a neighbourhood to compare it with Berlin.",
                          )}
                        </p>
                      )}
                    </section>
                    <details className="extra-map" key={selected + day + m}>
                      <summary>
                        {m === 1
                          ? t(
                              "Wie viele Schulen sind in 30 Minuten erreichbar?",
                              "How many schools are within 30 minutes?",
                            )
                          : t(
                              "Ergebnisse nach Uhrzeit",
                              "Results by time of day",
                            )}
                      </summary>
                      {m === 1 && (
                        <p>
                          {d.schools === 0
                            ? t(
                                "Keiner der getesteten Wege erreicht eine dieser Schulen in einer halben Stunde.",
                                "None of the trips we tested reach a school within half an hour.",
                              )
                            : t(
                                "Im Schnitt erreichbare Schulstandorte pro Start",
                                "Average number of school sites per start",
                              ) +
                              " · " +
                              metric(d.schools, 1, de)}
                        </p>
                      )}
                      <p>
                        {m === 1
                          ? t(
                              "Jeder Balken zeigt den Durchschnitt für eine Startzeit.",
                              "Each bar shows the average for one time leaving home.",
                            )
                          : t(
                              "Jeder Balken zeigt das Ergebnis für eine Startzeit.",
                              "Each bar shows the result for one time leaving home.",
                            )}
                      </p>
                      {(m !== 1 || d.schools > 0) && (
                        <section className="graph">
                          <section className="chartlabel">
                            <strong aria-live="polite">
                              {index < 0
                                ? t("Start zu Hause", "Time leaving home")
                                : clock(23400 + index * 300) +
                                  " — " +
                                  metric(series[index], m, de)}
                            </strong>
                            <time>{date}</time>
                          </section>
                          <section
                            className="plot"
                            onMouseLeave={(ev) => {
                              if (
                                !ev.currentTarget.contains(
                                  document.activeElement,
                                )
                              )
                                inspect(-1);
                            }}
                            onBlur={() => inspect(-1)}
                          >
                            <section className="scale">
                              {[hi, (hi + lo) / 2, lo].map((n) => (
                                <small key={n}>
                                  {m === 2 && n >= 1000
                                    ? num(n / 1000, de, 1) + "k"
                                    : metric(n, m, de)}
                                </small>
                              ))}
                            </section>
                            <section className="bars">
                              {series.map((v, i) => (
                                <button
                                  key={i}
                                  tabIndex={i === Math.max(0, index) ? 0 : -1}
                                  onKeyDown={(e) => {
                                    if (
                                      [
                                        "ArrowLeft",
                                        "ArrowRight",
                                        "Home",
                                        "End",
                                      ].includes(e.key)
                                    ) {
                                      e.preventDefault();
                                      const n =
                                        e.key === "Home"
                                          ? 0
                                          : e.key === "End"
                                            ? 23
                                            : Math.max(
                                                0,
                                                Math.min(
                                                  23,
                                                  i +
                                                    (e.key === "ArrowRight"
                                                      ? 1
                                                      : -1),
                                                ),
                                              );
                                      (
                                        e.currentTarget.parentElement?.children[
                                          n
                                        ] as HTMLButtonElement
                                      )?.focus();
                                    }
                                  }}
                                  aria-label={
                                    clock(23400 + i * 300) +
                                    " — " +
                                    metric(v, m, de)
                                  }
                                  onClick={() => inspect(i)}
                                  onMouseEnter={() => inspect(i)}
                                  onFocus={() => inspect(i)}
                                  data-active={index === i}
                                >
                                  <i
                                    style={{
                                      height:
                                        Math.max(
                                          0,
                                          (100 * (v - lo)) / (hi - lo),
                                        ) + "%",
                                    }}
                                  />
                                </button>
                              ))}
                            </section>
                          </section>
                          <section className="times">
                            <time>06:30</time>
                            <time>07:30</time>
                            <time>08:25</time>
                          </section>
                        </section>
                      )}
                    </details>
                  </>
                ) : (
                  <p className="empty">
                    {a.pop
                      ? t(
                          "Zu wenige Wohnorte mit gültigem Fußweg. Bitte ein anderes Gebiet wählen.",
                          "Too few valid walking links here. Choose another area.",
                        )
                      : t(
                          "Hier wohnen laut Datensatz keine Menschen. Bitte ein anderes Gebiet wählen.",
                          "No residents recorded here. Choose another area.",
                        )}
                  </p>
                )}
                <button
                  className="more"
                  aria-expanded={expanded}
                  onClick={() => {
                    expand(!expanded);
                    if (!expanded)
                      requestAnimationFrame(() =>
                        document
                          .querySelector(".coverage")
                          ?.scrollIntoView({ block: "nearest" }),
                      );
                  }}
                >
                  {t("Wie wurde das berechnet?", "How did we work this out?")}
                  <ChevronDown size={16} />
                </button>
                {expanded && (
                  <section className="coverage">
                    <p>
                      {date} ·{" "}
                      {t(
                        "Wir testen alle fünf Minuten einen Start von zu Hause. Wohnblöcke mit mehr Menschen zählen stärker.",
                        "We tested leaving home every five minutes. Blocks with more residents count more.",
                      )}
                    </p>
                    <p>
                      {t("Erfasste Bevölkerung", "Residents covered")}{" "}
                      <b>
                        {num(a.n, de)} / {num(a.pop, de)}
                      </b>
                    </p>
                    {valid && (
                      <p>
                        {m === 1
                          ? t(
                              "Wir starten zwischen 06:30 und 07:55 Uhr. Bei ",
                              "We start between 06:30 and 07:55. A school is within reach by eight for ",
                            ) +
                            mapValue(value, m, de) +
                            t(
                              " der Starts reicht die Zeit bis acht.",
                              " of starts.",
                            )
                          : m === 0
                            ? t(
                                "Bei erfolgreichem Einstieg im Schnitt ",
                                "For successful trips, the average was ",
                              ) +
                              num(d.walk ?? 0, de, 1) +
                              t(
                                " Minuten zu Fuß und ",
                                " minutes walking and ",
                              ) +
                              num(d.wait ?? 0, de, 1) +
                              t(" Minuten Wartezeit.", " minutes waiting.")
                            : t(
                                "Wir zählen alle Gewerbeeinträge im Umkreis von 45 Minuten. Mehrere Einträge an derselben Adresse zählen einzeln.",
                                "We count each business registration within a 45-minute trip, including those at the same address.",
                              )}
                      </p>
                    )}
                  </section>
                )}
              </section>
            </aside>
            <section className={"mapbox" + (list ? " listing" : "")}>
              {!list && (
                <Atlas {...{ study, selected, choose, day, m, de, t, focus }} />
              )}
              <section className="toolbar">
                <section
                  className="search"
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget))
                      suggest(false);
                  }}
                >
                  <Search size={20} />
                  <input
                    ref={search}
                    aria-label={label}
                    placeholder={
                      window.innerWidth < 370
                        ? t("Gebiet suchen", "Find an area")
                        : label
                    }
                    value={query}
                    onChange={(e) => {
                      filter(e.target.value);
                      highlight(0);
                      suggest(true);
                    }}
                    onFocus={() => {
                      suggest(true);
                      highlight(0);
                    }}
                    onKeyDown={(e) => {
                      if (list) return;
                      if (e.key === "Escape") suggest(false);
                      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                        e.preventDefault();
                        if (!open) {
                          suggest(true);
                          highlight(0);
                          return;
                        }
                        highlight(
                          Math.max(
                            0,
                            Math.min(
                              choices.length - 1,
                              active + (e.key === "ArrowDown" ? 1 : -1),
                            ),
                          ),
                        );
                      }
                      if (e.key === "Enter" && open && choices[active]) {
                        e.preventDefault();
                        choose(choices[active]);
                      }
                    }}
                    onClick={() => suggest(true)}
                    aria-autocomplete={list ? undefined : "list"}
                    role={list ? "searchbox" : "combobox"}
                    aria-controls={open && !list ? "matches" : undefined}
                    aria-expanded={list ? undefined : open}
                    aria-activedescendant={
                      open && !list && choices[active]
                        ? "match" + active
                        : undefined
                    }
                  />
                  {query && (
                    <button
                      aria-label={t("Löschen", "Clear")}
                      onClick={() => {
                        filter("");
                        highlight(0);
                        suggest(true);
                        search.current?.focus();
                      }}
                    >
                      <X size={18} />
                    </button>
                  )}
                  <output className="sr-only">
                    {list
                      ? rows.length + t(" Gebiete", " areas")
                      : open &&
                        (choices.length
                          ? choices.length + t(" Vorschläge", " suggestions")
                          : t("Kein Gebiet gefunden", "No matching area"))}
                  </output>
                  {open && !list && (
                    <ul
                      id="matches"
                      role="listbox"
                      aria-label={label}
                      className="suggest"
                    >
                      {!choices.length && (
                        <li
                          role="option"
                          aria-disabled="true"
                          aria-selected="false"
                        >
                          {t("Kein Gebiet gefunden", "No matching area")}
                        </li>
                      )}
                      {choices.map((id, i) => (
                        <li
                          key={id}
                          role="option"
                          tabIndex={-1}
                          aria-selected={i === active}
                          id={"match" + i}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => choose(id)}
                        >
                          {areas[id].name}
                          <small>
                            {areas[id].district ||
                              (id !== "Berlin" ? t("Bezirk", "District") : "")}
                          </small>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
                <section className="view">
                  {[t("Karte", "Map"), t("Liste", "List")].map((s, i) => (
                    <button
                      key={i}
                      aria-label={s}
                      aria-pressed={list === !!i}
                      onClick={() => {
                        setList(!!i);
                        filter("");
                        suggest(false);
                      }}
                    >
                      {i ? <List /> : <MapIcon />}
                      <b>{s}</b>
                    </button>
                  ))}
                </section>
              </section>
              {list ? (
                <section className="tablewrap">
                  <p id="list-title" className="listnote">
                    {
                      [
                        t(
                          "Einstieg in 15 Minuten",
                          "Boarding within 15 minutes",
                        ),
                        t("Schule bis 08:00 Uhr", "School by 08:00"),
                        t(
                          "Gewerbeeinträge in 45 Minuten",
                          "Business registrations in 45 minutes",
                        ),
                      ][m]
                    }{" "}
                    ({date})
                  </p>
                  <table aria-labelledby="list-title">
                    <thead>
                      <tr>
                        <th>{t("Gebiet", "Neighbourhood")}</th>
                        <th>{t("Bezirk", "District")}</th>
                        <th
                          aria-sort={
                            sort === 1
                              ? "ascending"
                              : sort === -1
                                ? "descending"
                                : "none"
                          }
                        >
                          <button onClick={() => order(sort === 1 ? -1 : 1)}>
                            {tabNames[m]} <ArrowUpDown size={15} />
                          </button>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((id) => {
                        const a = areas[id];
                        return (
                          <tr key={id}>
                            <td>
                              <button onClick={() => choose(id)}>
                                {a.name}
                              </button>
                            </td>
                            <td>{a.district}</td>
                            <td>
                              {a.n && a.n / a.pop >= 0.9
                                ? m === 2
                                  ? num(a.days[day]!.work, de)
                                  : outOfHundred(a.days[day]![mapKeys[m]], de)
                                : t("Keine Daten", "No data")}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {!rows.length && <p>{t("Keine Treffer", "No matches")}</p>}
                </section>
              ) : (
                <section className="legend">
                  <strong>
                    {
                      [
                        t("Einstieg in 15 Min.", "Boarding within 15 min"),
                        t("Schule bis 08:00", "School by 08:00"),
                        t("Gewerbe in 45 Min.", "Registrations in 45 min"),
                      ][m]
                    }
                  </strong>
                  <section
                    className="legend-bins"
                    aria-label={t("Wertebereiche", "Value bands")}
                  >
                    {Array.from({ length: 5 }, (_, i) => {
                      const limits = breaks[m];
                      const boundary = (n: number) =>
                        m === 2
                          ? num(n / 1000, de) + (de ? " Tsd." : "k")
                          : num(n, de) + "%";
                      const text =
                        i === 0
                          ? "<" + boundary(limits[0])
                          : i === 4
                            ? "≥" + boundary(limits[3])
                            : boundary(limits[i - 1]) +
                              "–<" +
                              boundary(limits[i]);
                      return (
                        <small key={i}>
                          <i
                            aria-hidden="true"
                            style={{ background: "var(--dot" + i + ")" }}
                          />
                          {text}
                        </small>
                      );
                    })}
                  </section>
                  <small className="nodata">
                    <i />
                    {t("Keine Angabe", "No data")}
                  </small>
                </section>
              )}
            </section>
          </article>
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>,
);
