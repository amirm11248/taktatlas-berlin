import { summary } from "./generated";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  BusFront,
  MapPinned,
  Footprints,
} from "lucide-react";
import { type Study, type T, num, clock } from "./model";
import type { Ranking } from "./Ranking";
import Skyline from "./Skyline";
import { onFrame, startScroll } from "./lib/scroll";
import { range, smoothstep, clamp } from "./lib/math";
import { useReducedMotion } from "./hooks/useReducedMotion";
import "lenis/dist/lenis.css";
import "./morning.css";

export default function Overview({
  ranking,
  study,
  t,
  de,
}: {
  ranking: Ranking;
  study: Study;
  t: T;
  de: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const [reading, setReading] = useState(false);
  const still = reduced || reading;
  const lead = ranking.routes[0],
    variant = lead.variants.find((v) => v.time === lead.time)!,
    sample = variant.sample!;
  const result = summary.days["20270105"],
    gaps = num(result.city[2], de);
  const reach = result.best[0][5] as number[],
    access = result.best[1][5] as number[];
  const area = study.areas[lead.zones[0][0]].name;
  const leave = clock(sample.leave),
    board = clock(sample.board),
    deadline = clock(sample.leave + 900);
  const minutes = (sample.board - sample.leave) / 60;
  useEffect(() => {
    const root = ref.current!;
    const stage = root.querySelector<HTMLElement>(".panorama")!;
    const film = root.querySelector<HTMLElement>(".film")!;
    const ending = root.querySelector<HTMLElement>(".outcome")!;
    const slides = Array.from(root.querySelectorAll<HTMLElement>(".caption"));
    const actions = root.querySelector<HTMLElement>(".opening footer")!;
    const path = root.querySelector<SVGPathElement>(".travel-path")!;
    const marker = root.querySelector<SVGGElement>(".travel-dot")!;
    const length = path.getTotalLength();

    if (still) {
      ending.style.setProperty("--reveal", "1");
      actions.inert = false;
      slides.forEach((slide) => slide.removeAttribute("style"));
      stage.removeAttribute("style");
      path.style.strokeDashoffset = "0";
      marker.setAttribute("transform", "translate(530 32)");
      return;
    }
    let last = -2,
      previous = -1;
    const frame = () => {
      const bounds = film.getBoundingClientRect();
      const p = clamp(
        (stage.getBoundingClientRect().top - bounds.top) /
          Math.max(1, bounds.height - stage.offsetHeight),
      );
      const reveal = range(
        innerHeight - ending.getBoundingClientRect().top,
        0,
        Math.min(innerHeight * 0.58, ending.offsetHeight * 0.8),
      );
      if (previous !== reveal) {
        ending.style.setProperty("--reveal", String(reveal));
        previous = reveal;
      }
      if (p === last) return;
      last = p;
      const beat = (a: number, b: number) => smoothstep(range(p, a, b));
      const style = stage.style;
      style.setProperty("--morning", String(beat(0.02, 0.85)));
      style.setProperty("--walk", String(beat(0.16, 0.47)));
      style.setProperty("--oldbus", String(beat(0.035, 0.31)));
      style.setProperty("--newbus", String(beat(0.51, 0.81)));
      style.setProperty(
        "--camera",
        String(beat(0.08, 0.47) - 0.48 * beat(0.68, 0.96)),
      );
      style.setProperty("--progress", String(p));
      // Always leave a legible caption when the reader stops between chapters.
      const current = p < 0.235 ? 0 : p < 0.575 ? 1 : 2;
      // Keep all text chapters in reading order. Only hide offscreen controls.
      actions.inert = current !== 0;
      slides.forEach((s, i) => {
        const enter =
          i === 0 ? 1 : i === 1 ? beat(0.235, 0.3) : beat(0.575, 0.64);
        const exit =
          i === 0 ? beat(0.17, 0.235) : i === 1 ? beat(0.51, 0.575) : 0;
        s.style.pointerEvents = i === current ? "auto" : "none";
        s.style.opacity = String(
          i === current ? 0.72 + 0.28 * (enter - exit) : 0,
        );
        s.style.transform =
          "translate3d(0," + (1 - enter - exit) * 20 + "px,0)";
      });
      const traversed = beat(0.59, 0.82);
      const point = path.getPointAtLength(length * traversed);
      path.style.strokeDashoffset = String(1 - traversed);
      marker.setAttribute("transform", `translate(${point.x} ${point.y})`);
    };
    const stop = startScroll(false);
    const off = onFrame(frame);
    frame();
    return () => {
      off();
      stop();
    };
  }, [still, de]);
  function jump(point: number) {
    const film = ref.current!.querySelector<HTMLElement>(".film")!;
    const stage = ref.current!.querySelector<HTMLElement>(".panorama")!;
    if (still) {
      const next = ref.current!.querySelector<HTMLElement>(".gap-story")!;
      next.focus({ preventScroll: true });
      next.scrollIntoView();
    } else
      window.scrollTo({
        top: film.offsetTop + (film.offsetHeight - stage.offsetHeight) * point,
        behavior: "smooth",
      });
  }
  return (
    <article className={still ? "morning still" : "morning"} ref={ref}>
      {!still && (
        <button
          className="skip"
          onClick={() => {
            setReading(true);
            requestAnimationFrame(() =>
              ref.current?.querySelector("h1")?.focus(),
            );
          }}
        >
          {t("Ohne Animation lesen", "Read without animation")}
        </button>
      )}
      <section className="film">
        <section className="panorama">
          <section className="frames">
            <header className="caption opening">
              <h1 tabIndex={-1}>
                {t(
                  "Wo hilft Berlin eine zusätzliche Busfahrt?",
                  "Where would one extra bus help Berlin most?",
                )}
              </h1>
              <p>
                {t(
                  `5. Januar 2027 · 06:30–08:30 Uhr. Wir vergleichen ${num(result.audit.minutes, de)} mögliche Abfahrten. Welche schließt die meisten Lücken?`,
                  `5 January 2027 · 06:30–08:30. We compare ${num(result.audit.minutes, de)} possible departures. Which closes the most gaps?`,
                )}
              </p>
              <footer>
                <button
                  onClick={(event) => {
                    if (!still && event.detail === 0) {
                      setReading(true);
                      requestAnimationFrame(() =>
                        ref.current
                          ?.querySelector<HTMLElement>(".gap-story")
                          ?.focus(),
                      );
                    } else jump(0.405);
                  }}
                >
                  {t("So funktioniert’s", "Scroll to see how")}{" "}
                  <ArrowDown size={18} />
                </button>
                <a className="jump" href="?view=ranking&objective=access">
                  {t("Selbst testen", "Try it yourself")}{" "}
                  <ArrowRight size={18} />
                </a>
              </footer>
            </header>
            <section className="caption gap-story" tabIndex={-1}>
              <small>
                <Footprints size={18} />
                {area} ·{" "}
                {t(
                  "Beispiel aus der früheren Studie",
                  "Example from the earlier study",
                )}
              </small>
              <h2>
                {t("Kein Bus in 15 Minuten.", "No ride within 15 minutes.")}
              </h2>
              <p>
                {t(
                  `Stell dir vor, du gehst um ${leave} Uhr los. Auf diesem Beispielweg schaffst du es bis ${deadline} Uhr in keinen Bus und keine Bahn. Fußweg und Wartezeit zählen mit.`,
                  `Imagine leaving home at ${leave}. On this example trip, you can’t catch a bus or train by ${deadline}. We include the walk to the stop and the wait.`,
                )}
              </p>
              <section className="miss">
                <time>{leave}</time>
                <i />
                {t("15 Minuten", "15 minutes")}
                <i />
                <time>{deadline}</time>
              </section>
            </section>
            <section className="caption solution">
              <small>
                <BusFront size={18} />
                {t("Vorschlag für Linie", "Proposed trip on line")} {lead.line}
              </small>
              <h2>
                {t(
                  `Einstieg nach ${minutes} Minuten.`,
                  `On board in ${minutes} minutes.`,
                )}
              </h2>
              <p>
                {t(
                  `Wir ergänzen eine Fahrt im Fahrplan. Du gehst zur gleichen Zeit los und kannst um ${board} Uhr an der Haltestelle ${sample.stop} einsteigen.`,
                  `We added a bus in our simulation. You leave at the same time and can now board at ${sample.stop} at ${board}.`,
                )}
              </p>
              <figure
                className="journey-line"
                aria-label={t("Beispielweg", "Sample trip")}
              >
                <svg viewBox="0 0 560 64" aria-hidden="true">
                  <path
                    d="M30 32H530"
                    stroke="#9ab6be"
                    strokeWidth="5"
                    strokeDasharray="9 8"
                  />
                  <path
                    d="M30 32H530"
                    pathLength="1"
                    className="travel-path"
                    stroke="currentColor"
                    strokeWidth="6"
                    strokeDasharray="1"
                  />
                  <circle
                    cx="30"
                    cy="32"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="5"
                    fill="white"
                  />
                  <g className="travel-dot" transform="translate(530 32)">
                    <circle
                      r="17"
                      stroke="currentColor"
                      strokeWidth="5"
                      fill="#ffda16"
                    />
                  </g>
                </svg>
                <figcaption>
                  <b>
                    {leave} · {t("Zu Hause", "Home")}
                  </b>
                  <b>
                    {board} · {t("Im Bus", "On board")}
                  </b>
                </figcaption>
              </figure>
            </section>
          </section>
          <Skyline line={lead.line} panorama />
          <i className="film-progress" aria-hidden="true" />
        </section>
      </section>
      <section className="outcome">
        <section>
          <small>{t("Berlinweit", "Across Berlin")}</small>
          <h2>{t("Eine Fahrt. Vier Ziele.", "One trip. Four priorities.")}</h2>
          <p>
            {t(
              `Linie ${result.best[0][0]} erreicht mit einer Zusatzfahrt ${num(reach[0], de)} Menschen. Linie ${result.best[1][0]} erreicht nur ${num(access[0], de)}, öffnet aber insgesamt mehr Zeit zum Einsteigen.`,
              `An extra trip on line ${result.best[0][0]} reaches ${num(reach[0], de)} residents. Line ${result.best[1][0]} reaches only ${num(access[0], de)}, yet opens up more time to board overall.`,
            )}
          </p>
          <p className="note">
            {t(
              `${gaps} von ${num(result.city[0], de)} Menschen leben in Blöcken, in denen der Einstieg binnen 15 Minuten für weniger als 80 % der Startzeit gelingt. Wir zählen Chancen, keine Fahrgäste.`,
              `${gaps} of ${num(result.city[0], de)} residents live in blocks where boarding within 15 minutes works for less than 80% of the window. We measure opportunities, not ridership.`,
            )}
          </p>
        </section>
        <figure data-picture>
          <figcaption>
            {t(
              "Je Ziel die führende Abfahrt · 05.01.2027",
              "Leading departure by objective · 5 Jan 2027",
            )}
          </figcaption>
          {result.best.map((r, i) => (
            <a
              key={i}
              href={
                "?view=ranking&objective=" +
                ["reach", "access", "equity", "efficiency"][i]
              }
            >
              <b>
                <BusFront size={19} />
                {String(r[0])}
              </b>
              <strong>{clock(Number(r[2]))}</strong>
              <strong>
                {
                  [
                    t("Reichweite", "Reach"),
                    t("Erreichbarkeit", "Access"),
                    t("Häufige Lücken", "Frequent gaps"),
                    t("Pro Fahrminute", "Per service minute"),
                  ][i]
                }{" "}
                <ArrowRight size={18} />
              </strong>
            </a>
          ))}
        </figure>
        <footer>
          <a className="full-list" href="?view=ranking">
            {t("Alle Linien vergleichen", "Compare all lines")}{" "}
            <ArrowRight size={20} />
          </a>
          <a href="?view=ranking&objective=access">
            <MapPinned size={20} />
            {t("Zusatzfahrt simulieren", "Simulate a bus trip")}
          </a>
          <a href="?view=ranking&objective=equity">
            {t("Nur häufige Lücken vergleichen", "Compare frequent gaps")}{" "}
            <ArrowRight size={18} />
          </a>
          <a href="?view=map">
            <MapPinned size={20} />
            {t("Karte öffnen", "Explore the map")}
          </a>
        </footer>
      </section>
    </article>
  );
}
