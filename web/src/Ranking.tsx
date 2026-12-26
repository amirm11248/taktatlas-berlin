import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  BusFront,
  ChevronDown,
  Search,
  Link2,
  MapPin,
  RotateCcw,
  X,
} from "lucide-react";
import { clock, norm, num, type Study, type T } from "./model";

import { Button } from "./ui";

type Props = { study: Study; t: T; de: boolean };
type Route = {
  line: string;
  start: string;
  end: string;
  people: number;
  before: number;
  after: number;
  time: number;
  variants: {
    time: number;
    people: number;
    zones: [string, number][];
    sample: null | { leave: number; stop: string; board: number };
  }[];
  zones: [string, number][];
};
export type Ranking = {
  routes: Route[];
  districts: Record<string, Route[]>;
  gaps: number;
  tested: number;
  id: string;
};
function Proposal({
  route: r,
  study,
  t,
  de,
  rank,
  district,
  departure,
  onTime,
}: {
  district: string;
  departure: string;
  onTime: (value: string) => void;
  route: Route;
  rank: number;
} & Props) {
  const best = r.variants.findIndex((v) => v.time === r.time);
  const chosen = r.variants.findIndex((v) => clock(v.time) === departure);
  const index = chosen < 0 ? best : chosen;
  const [copied, setCopied] = useState("");
  const select = (i: number) => onTime(clock(r.variants[i].time));
  const step = 6000 / (r.after - r.before);
  async function share() {
    const url = new URL(location.href);
    url.searchParams.set("line", r.line);
    url.searchParams.set("time", clock(v.time));
    try {
      await navigator.clipboard.writeText(url.href);
      setCopied(url.href);
      setTimeout(() => setCopied(""), 2200);
    } catch {
      window.prompt(t("Link kopieren", "Copy link"), url.href);
    }
  }
  const v = r.variants[index];
  const area = study.areas[v.zones[0]?.[0]];
  return (
    <section className="proposal">
      <header>
        <b>
          <BusFront size={21} />
          {t("Linie", "Line")} {r.line}
        </b>
        <strong>
          {t("Platz", "Rank")} {rank}
        </strong>
      </header>
      {district && <p className="scope">{district}</p>}
      <h2>
        {r.start === r.end ? (
          t("Rundfahrt ab ", "Loop from ") + r.start
        ) : (
          <>
            {r.start.replace(/ (\d+)$/, " $1")} → {r.end}
          </>
        )}
      </h2>
      <p>
        {t(
          `Zwischen den Bussen liegen hier ${(r.after - r.before) / 60} Minuten. Was bringt eine weitere Fahrt?`,
          `There’s a ${(r.after - r.before) / 60}-minute gap at the first stop. What if we added a bus?`,
        )}
      </p>
      <figure data-picture aria-label={t("Abfahrten", "Departures")}>
        <figcaption>
          {t("Abfahrt des zusätzlichen Busses", "Extra bus departure")}
        </figcaption>
        <section className="rail">
          <time>{clock(r.before)}</time>
          <time>{clock(r.after)}</time>
          <section
            aria-hidden="true"
            className="minutes"
            style={{ insetInline: step * 3.5 + "%" }}
          >
            {r.variants.map((item, i) => (
              <i
                key={item.time}
                data-active={index === i}
                style={{ height: (100 * item.people) / r.people + "%" }}
              />
            ))}
          </section>
          <output
            style={{
              left: (100 * (v.time - r.before)) / (r.after - r.before) + "%",
            }}
          >
            {clock(v.time)}
          </output>
          <input
            aria-label={t("Abfahrt ändern", "Change departure")}
            type="range"
            min={0}
            max={r.variants.length - 1}
            value={index}
            aria-valuetext={clock(v.time)}
            style={{
              width: `calc(${step * (r.variants.length - 1)}% + 1.74rem)`,
              left: step * 4 + "%",
            }}
            onChange={(e) => select(+e.target.value)}
          />
        </section>
        <p className="trytime">
          {t(
            "Jeder Balken zeigt, wie viele Menschen profitieren könnten. Verschiebe den Punkt für eine andere Minute.",
            "Each bar shows how many residents could benefit. Move the dot to try another minute.",
          )}
        </p>
      </figure>
      <section aria-live="polite" className="estimate">
        <strong key={index}>{num(v.people, de)}</strong>{" "}
        {t("Menschen könnten profitieren", "residents could benefit")}
        {v.people === r.people ? (
          <p>
            {t(
              "Mit dieser Abfahrt erreichst du die meisten Menschen auf dieser Linie.",
              "This time helps the most people on this line.",
            )}
          </p>
        ) : (
          <p>
            {t(
              `${num(r.people - v.people, de)} weniger als um ${clock(r.time)} Uhr.`,
              `${num(r.people - v.people, de)} fewer than at ${clock(r.time)}.`,
            )}
            <button onClick={() => select(best)}>
              <RotateCcw size={16} />{" "}
              {t("Zur besten Zeit", "Back to the best time")} · {clock(r.time)}
            </button>
          </p>
        )}
      </section>
      <button className="share-time" onClick={share}>
        <Link2 size={17} />
        {copied && new URL(copied).searchParams.get("time") === clock(v.time)
          ? t("Link kopiert", "Link copied")
          : t("Abfahrt teilen", "Share departure")}
      </button>
      {v.sample && (
        <p className="rider-story">
          <b>
            {t("Ein Beispiel aus ", "One example in ")}
            {area.name}
          </b>
          {t(
            `Wenn du um ${clock(v.sample.leave)} Uhr losgehst, erreichst du bisher in 15 Minuten keine Fahrt. Mit dem zusätzlichen Bus könntest du um ${clock(v.sample.board, !!(v.sample.board % 60))} Uhr an der Haltestelle ${v.sample.stop} einsteigen.`,
            `Leave home at ${clock(v.sample.leave)} and you can’t catch a ride within 15 minutes on the usual timetable. With the extra bus, you could board at ${v.sample.stop} at ${clock(v.sample.board, !!(v.sample.board % 60))}.`,
          )}
        </p>
      )}
      {area && (
        <details>
          <summary>
            {t(
              `Wer profitiert um ${clock(v.time)} Uhr?`,
              `Who benefits at ${clock(v.time)}?`,
            )}
          </summary>
          <p>
            {t(
              `Die größte Gruppe lebt in ${area.name}. Hier siehst du die geschätzte Zahl pro Gebiet. Die Karte zeigt den bisherigen Fahrplan.`,
              `The largest group lives in ${area.name}. Select a neighbourhood to see its current service on the map.`,
            )}
          </p>
          {v.zones.map(([id, n]) => (
            <a key={id} href={"?view=map&day=tue&area=" + id}>
              <MapPin size={16} />
              {study.areas[id].name}
              <b>{num(n, de)}</b>
              <ArrowRight size={16} />
            </a>
          ))}
        </details>
      )}
    </section>
  );
}
export default function RankingPage(props: Props & { ranking: Ranking }) {
  const {
    study,
    t,
    de,
    ranking: { routes: city, gaps, districts: local },
  } = props;
  const [query, filter] = useState("");
  const params = new URLSearchParams(location.search);
  const districts = Object.keys(local).sort((a, b) => a.localeCompare(b, "de"));
  const [district, changeDistrict] = useState(
    () => districts.find((d) => d === params.get("district")) ?? "",
  );
  const routes = district ? local[district] : city;
  const initial = routes.find((r) => r.line === params.get("line"))?.line ?? "";
  const [departure, onTime] = useState(() =>
    initial ? (params.get("time") ?? "") : "",
  );
  const scope = { district, departure, onTime };
  const [limit, more] = useState(
    Math.max(6, 1 + routes.findIndex((r) => r.line === initial)),
  );
  const [line, pick] = useState(initial);
  const [open, toggle] = useState(!!initial);
  const [mobile, device] = useState(
    () => matchMedia("(max-width:53.75rem)").matches,
  );
  useEffect(() => {
    const mq = matchMedia("(max-width:53.75rem)");
    const update = () => device(mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  const matches = routes.filter((r) =>
    norm(
      [
        r.line,
        r.start,
        r.end,
        ...r.zones.map(
          ([id]) => study.areas[id].name + " " + study.areas[id].district,
        ),
      ].join(" "),
    ).includes(norm(query.trim())),
  );
  const current = matches.find((r) => r.line === line) ?? matches[0];
  const winner = routes[0];
  function search(s: string) {
    filter(s);
    more(6);
    pick("");
    onTime("");
    toggle(false);
  }
  useEffect(() => {
    if (initial)
      document
        .querySelector(".rank-row[data-selected=true]")
        ?.scrollIntoView({ block: "center", behavior: "instant" });
  }, []);
  useEffect(() => {
    const link = new URL(location.href);
    if (district) link.searchParams.set("district", district);
    else link.searchParams.delete("district");
    if (departure && current?.variants.some((v) => clock(v.time) === departure))
      link.searchParams.set("time", departure);
    else link.searchParams.delete("time");
    if (line || (departure && current))
      link.searchParams.set("line", line || current!.line);
    else link.searchParams.delete("line");
    history.replaceState(null, "", link);
  }, [line, district, departure, current]);
  return (
    <article className="city-story rank-page">
      <section id="ranking">
        <h1>
          {t("Berlins Buslinien im Vergleich", "Berlin’s bus line ranking")}
        </h1>
        <p className="rank-intro">
          {t(
            `Wir vergleichen ${city.length} Linien. Wo könnten durch eine zusätzliche Fahrt die meisten Menschen in 15 Minuten einsteigen?`,
            `We ranked ${city.length} lines by how many residents could newly catch a ride within 15 minutes of leaving home.`,
          )}
        </p>
        <section className="top-result">
          <b>
            <BusFront size={20} /> {winner.line}
          </b>
          <p className="lead">
            {district
              ? t(
                  `In ${district} liegt Linie ${winner.line} vorn. Um ${clock(winner.time)} Uhr könnten ${num(winner.people, de)} Menschen im Bezirk profitieren.`,
                  `Line ${winner.line} leads in ${district}. An extra bus at ${clock(winner.time)} could help ${num(winner.people, de)} residents in this district.`,
                )
              : t(
                  `Linie ${winner.line} liegt vorn. Eine zusätzliche Fahrt um ${clock(winner.time)} Uhr könnte ${num(winner.people, de)} Menschen helfen. Das sind ${num(winner.people - routes[1].people, de)} mehr als bei Linie ${routes[1].line} auf Platz zwei.`,
                  `Line ${winner.line} ranks first. One extra bus at ${clock(winner.time)} could help ${num(winner.people, de)} residents. That’s ${num(winner.people - routes[1].people, de)} more than line ${routes[1].line} in second place.`,
                )}
          </p>
          <button
            onClick={() => {
              search("");
              pick(winner.line);
              toggle(true);
              requestAnimationFrame(() => {
                const first =
                  document.querySelector<HTMLButtonElement>(".rank-row");
                first?.focus({ preventScroll: true });
                first?.scrollIntoView({ block: "center" });
              });
            }}
          >
            {t("Platz 1 ansehen", "View #1")} <ArrowDown size={16} />
          </button>
        </section>
        <details className="why">
          <summary>
            {t("Wie zählen wir die Menschen?", "How do we count who benefits?")}{" "}
            <ChevronDown size={18} />
          </summary>
          <p>
            {t(
              `Wir haben ${gaps} Lücken im Fahrplan am Dienstagmorgen untersucht. Wir zählen die Menschen eines Wohnblocks, wenn sie zu mindestens einer getesteten Startzeit neu in 15 Minuten einsteigen könnten. Fußweg und Wartezeit zählen mit. Jede Person zählt je Vorschlag nur einmal.`,
              `We checked ${gaps} gaps in Tuesday morning’s timetable. We count a block’s residents if there’s at least one time they could leave home and board within 15 minutes when they couldn’t before. Walking and waiting both count. Each resident counts once per proposal.`,
            )}
          </p>
          <p>
            {t(
              "Pro Linie zeigen wir die beste getestete Abfahrt. Da wir Startzeiten alle fünf Minuten prüfen, können die Werte sprunghaft wechseln. Dieselbe Person kann von mehreren Linien profitieren. Die Zahlen lassen sich daher nicht addieren.",
              "We show the best departure tested on each line. The estimate can change sharply because we tested leaving home every five minutes. The same people could benefit from several lines, so the numbers can’t be added together.",
            )}{" "}
            <a href="?view=method">{t("Zur Methode", "See the method")}</a>
          </p>
        </details>
        <section className="rank-layout">
          <section className="route-list">
            <section className="tools">
              <label>
                <Search size={20} />
                <input
                  aria-label={t(
                    "Linie oder Gebiet suchen",
                    "Find a line or neighbourhood",
                  )}
                  placeholder={t(
                    "Linie oder Gebiet suchen",
                    "Find a line or neighbourhood",
                  )}
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                {query && (
                  <button
                    aria-label={t("Löschen", "Clear search")}
                    onClick={() => search("")}
                  >
                    <X size={20} />
                  </button>
                )}
              </label>
              <select
                aria-label={t("Bezirk", "District")}
                value={district}
                onChange={(e) => {
                  changeDistrict(e.target.value);
                  search("");
                }}
              >
                <option value="">{t("Alle Bezirke", "All districts")}</option>
                {districts.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </section>
            <p className="rank-hint">
              {district
                ? t(
                    "Wir zählen nur Menschen in diesem Bezirk. Dadurch kann sich auch die beste Abfahrtszeit ändern.",
                    "Only residents of this district count. The best departure time can change too.",
                  )
                : t(
                    "Wähle eine Linie und verschiebe die Abfahrt.",
                    "Choose a line to try a different departure.",
                  )}
            </p>
            <header>
              <b role="status">
                {matches.length} {t("Linien", "lines")}
              </b>
              <b>{t("Menschen mit Vorteil", "Residents who could benefit")}</b>
            </header>
            {!matches.length && (
              <p role="status">
                {t(
                  "Keine passende Linie. Probiere einen anderen Namen.",
                  "No matching line. Try a different name.",
                )}
              </p>
            )}
            <ol>
              {matches.slice(0, limit).map((r) => {
                const rank = routes.indexOf(r) + 1;
                const active = current === r;
                return (
                  <li key={r.line}>
                    <button
                      className="rank-row"
                      aria-pressed={mobile ? undefined : active}
                      aria-expanded={mobile ? active && open : undefined}
                      data-selected={active}
                      onClick={() => {
                        if (!active) onTime("");
                        pick(r.line);
                        toggle(active ? !open : true);
                        if (mobile && (!active || !open)) {
                          requestAnimationFrame(() =>
                            document
                              .querySelector(".rank-row:has(+.mobile-detail)")
                              ?.scrollIntoView({ block: "start" }),
                          );
                        }
                      }}
                    >
                      <small>#{rank}</small>
                      <b>
                        <BusFront size={17} />
                        {r.line}
                      </b>
                      <section>
                        <strong>{study.areas[r.zones[0][0]].name}</strong>
                        {r.zones.length > 1 && (
                          <em>
                            {" "}
                            +{r.zones.length - 1} {t("weitere", "more")}
                          </em>
                        )}
                        <i aria-hidden="true">
                          <i
                            style={{
                              width: (100 * r.people) / winner.people + "%",
                            }}
                          />
                        </i>
                      </section>
                      <strong>{num(r.people, de)}</strong>
                      <ChevronDown size={18} />
                    </button>
                    {mobile && active && open && (
                      <section className="mobile-detail">
                        <Proposal route={r} rank={rank} {...scope} {...props} />
                      </section>
                    )}
                  </li>
                );
              })}
            </ol>
            {matches.length > limit && (
              <Button
                className="load-lines"
                onClick={() => {
                  more(limit + 10);
                  requestAnimationFrame(() =>
                    document
                      .querySelectorAll<HTMLButtonElement>(".rank-row")
                      [limit]?.focus(),
                  );
                }}
              >
                {t("Weitere Linien", "Show more lines")}{" "}
                <ChevronDown size={18} />
              </Button>
            )}
          </section>
          {!mobile && current && (
            <aside>
              <Proposal
                {...scope}
                key={district + current.line}
                route={current}
                rank={routes.indexOf(current) + 1}
                {...props}
              />
            </aside>
          )}
        </section>
        <p className="disclaimer">
          {t(
            "Schätzungen für Dienstagmorgen. Die Zusatzfahrten sind Vorschläge. Tatsächliche Fahrgastzahlen und Kosten sind unbekannt.",
            "Tuesday morning estimates. These are proposed trips. Actual ridership and costs are unknown.",
          )}
        </p>
        <footer>
          <a href="?view=method">
            {t("Daten und Methode", "Data and method")} <ArrowRight size={18} />
          </a>
          <a
            download
            href={district ? "./data/departures.csv" : "./data/ranking.csv"}
          >
            {district
              ? t("Alle Abfahrten je Bezirk", "All departures by district")
              : t("Rangliste herunterladen", "Download ranking")}{" "}
            (CSV) <ArrowDown size={18} />
          </a>
        </footer>
      </section>
    </article>
  );
}
