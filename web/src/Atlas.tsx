import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { useEffect, useRef, useState } from "react";
import { Minus, Plus, LocateFixed } from "lucide-react";
import type { Map as MapGL } from "maplibre-gl";
import {
  type Study,
  type T,
  mapKeys as keys,
  breaks,
  outOfHundred,
  num,
  fetchData,
} from "./model";
import { Button } from "./ui";
type Pt = [number, number];
type Poly =
  | { type: "Polygon"; coordinates: Pt[][] }
  | { type: "MultiPolygon"; coordinates: Pt[][][] };
type Geo = {
  areas: Record<string, Poly>;
  districts: Record<string, Poly>;
  roads: number[][];
};
type Context = { water: Poly; roads: number[][] };
type Input = {
  study: Study;
  selected: string;
  choose: (id: string) => void;
  day: number;
  m: number;
  de: boolean;
  t: T;
  focus: number;
};
const labels: Record<string, Pt> = {
  Spandau: [13.158, 52.532],
  Reinickendorf: [13.284, 52.602],
  Pankow: [13.453, 52.592],
  Mitte: [13.365, 52.535],
  "Friedrichshain-Kreuzberg": [13.441, 52.5],
  "Charlottenburg-Wilmersdorf": [13.257, 52.493],
  Lichtenberg: [13.5, 52.548],
  "Marzahn-Hellersdorf": [13.602, 52.542],
  "Steglitz-Zehlendorf": [13.231, 52.427],
  "Tempelhof-Schöneberg": [13.373, 52.434],
  Neukölln: [13.459, 52.438],
  "Treptow-Köpenick": [13.626, 52.427],
};
const project = ([lon, lat]: number[]) =>
  [
    (lon - 13.08) * 2500,
    Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) *
      (-450000 / Math.PI) +
      155500,
  ] as Pt;
const north = project([13.08, 52.676])[1];
function xy(p: number[]): Pt {
  const [x, y] = project(p);
  return [x, y - north];
}
const [W, H] = xy([13.762, 52.338]);
function path(p: Poly) {
  const result = new Path2D();
  for (const polygon of p.type === "Polygon" ? [p.coordinates] : p.coordinates)
    for (const ring of polygon) {
      ring.forEach((v, i) =>
        i ? result.lineTo(...xy(v)) : result.moveTo(...xy(v)),
      );
      result.closePath();
    }
  return result;
}
function streets(lines: number[][]) {
  const result = new Path2D();
  for (const pts of lines)
    for (let i = 0; i < pts.length; i += 2) {
      const pt = xy([pts[i] / 1e4 + 13, pts[i + 1] / 1e4 + 52]);
      if (!i) result.moveTo(...pt);
      else result.lineTo(...pt);
    }
  return result;
}
function layout(geo: Geo) {
  const ids = Object.keys(geo.areas),
    hit = document.createElement("canvas");
  hit.width = Math.ceil(W);
  hit.height = Math.ceil(H);
  const ctx = hit.getContext("2d")!;
  // Each fill encodes the polygon index. Check the third byte so that
  // antialiasing between two adjacent areas cannot select a distant one.
  const signature = (index: number) => (index * 103) % 251;
  const areas = new Map<string, Path2D>();
  ids.forEach((id, i) => {
    const p = path(geo.areas[id]);
    areas.set(id, p);
    ctx.fillStyle =
      "rgb(" +
      ((i + 1) >> 8) +
      "," +
      ((i + 1) % 256) +
      "," +
      signature(i + 1) +
      ")";
    ctx.fill(p, "evenodd");
  });
  const pixels = ctx.getImageData(0, 0, hit.width, hit.height).data;
  function pick(x: number, y: number) {
    if (x < 0 || y < 0 || x >= W || y >= H) return "";
    const i = (Math.floor(y) * hit.width + Math.floor(x)) * 4;
    const value = pixels[i] * 256 + pixels[i + 1];
    if (pixels[i + 3] !== 255 || pixels[i + 2] !== signature(value)) {
      if (!pixels[i + 3]) return "";
      for (const delta of [-4, 4, -hit.width * 4, hit.width * 4]) {
        const j = i + delta,
          other = pixels[j] * 256 + pixels[j + 1];
        if (
          pixels[j + 3] === 255 &&
          pixels[j + 2] === signature(other) &&
          ids[other - 1]
        )
          return ids[other - 1];
      }
      return "";
    }
    return ids[value - 1] || "";
  }
  const districts = new Path2D();
  for (const [id, p] of Object.entries(geo.districts)) {
    const d = path(p);
    districts.addPath(d);
    areas.set(id, d);
  }
  return { areas, ids, pick, districts, roads: streets(geo.roads) };
}
export default function Atlas(props: Input) {
  const host = useRef<HTMLElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    hover = useRef<HTMLCanvasElement>(null);
  const current = useRef(props),
    api = useRef<{
      draw: () => void;
      zoom: (v: number) => void;
      reset: () => void;
      focus: () => void;
    } | null>(null);
  const [error, setError] = useState(false),
    [ready, setReady] = useState(false);
  const { study, t, m, day, selected, focus } = props;
  const [tip, setTip] = useState<{ id: string; x: number; y: number } | null>(
    null,
  );
  useEffect(() => {
    current.current = props;
    api.current?.draw();
  }, [props]);
  useEffect(() => {
    api.current?.focus();
    setTip(null);
  }, [selected, focus]);
  useEffect(() => {
    let dead = false,
      gl: MapGL | undefined,
      observer: ResizeObserver | undefined;
    const el = host.current!,
      cv = canvas.current!,
      ctx = cv.getContext("2d")!;
    const style = getComputedStyle(el),
      color = (s: string) => style.getPropertyValue("--" + s).trim();
    let teardown = () => {};
    async function setup() {
      const geo: Geo = await fetchData("map", study.id);
      if (dead) return;
      if (!geo.areas || Object.keys(geo.areas).length !== 542)
        throw Error("areas");
      const { areas, ids, pick, districts, roads } = layout(geo);
      let context: Path2D | undefined, water: Path2D | undefined;
      let w = 0,
        h = 0,
        base = 1,
        scale = 1,
        tx = 0,
        ty = 0,
        frame = 0;
      const captions: {
        x: number;
        y: number;
        halfWidth: number;
        id: string;
      }[] = [];
      function hitAt(x: number, y: number) {
        return (
          captions.find(
            (c) => Math.abs(x - c.x) < c.halfWidth && Math.abs(y - c.y) < 10,
          )?.id || pick((x - tx) / scale, (y - ty) / scale)
        );
      }
      // Lift only a clipped copy. The map and its hit test stay in place.
      const tile = hover.current!,
        ink = tile.getContext("2d")!;
      let active = "",
        centerX = 0,
        centerY = 0,
        radiusX = 1,
        radiusY = 1;
      function clearHover() {
        active = "";
        tile.style.opacity = "0";
        tile.style.transform = "";
        el.style.cursor = "grab";
        setTip(null);
      }
      function highlight(id: string, x: number, y: number, refresh = false) {
        const region = areas.get(id);
        const shape = geo.areas[id] ?? geo.districts[id];
        if (!region || !shape) return;
        if (active !== id || refresh) {
          active = id;
          const ratio = cv.width / w;
          let left = w,
            right = 0,
            top = h,
            bottom = 0;
          for (const polygon of shape.type === "Polygon"
            ? [shape.coordinates]
            : shape.coordinates) {
            for (const pt of polygon[0]) {
              const [u, v] = xy(pt),
                px = tx + u * scale,
                py = ty + v * scale;
              left = Math.min(left, px);
              right = Math.max(right, px);
              top = Math.min(top, py);
              bottom = Math.max(bottom, py);
            }
          }
          left = Math.max(0, Math.floor(left) - 16);
          top = Math.max(0, Math.floor(top) - 16);
          right = Math.min(w, Math.ceil(right) + 16);
          bottom = Math.min(h, Math.ceil(bottom) + 16);
          centerX = (left + right) / 2;
          centerY = (top + bottom) / 2;
          radiusX = Math.max(18, (right - left) / 2 - 16);
          radiusY = Math.max(18, (bottom - top) / 2 - 16);
          tile.width = Math.ceil((right - left) * ratio);
          tile.height = Math.ceil((bottom - top) * ratio);
          Object.assign(tile.style, {
            left: left + "px",
            top: top + "px",
            width: tile.width / ratio + "px",
            height: tile.height / ratio + "px",
            opacity: "1",
          });
          ink.setTransform(
            ratio * scale,
            0,
            0,
            ratio * scale,
            (tx - left) * ratio,
            (ty - top) * ratio,
          );
          ink.lineJoin = "round";
          ink.save();
          ink.shadowColor = color("borderUnder");
          ink.shadowBlur = 6 * ratio;
          ink.shadowOffsetY = 4 * ratio;
          ink.fillStyle = color("ink");
          ink.fill(region, "evenodd");
          ink.restore();
          ink.save();
          ink.clip(region, "evenodd");
          ink.setTransform(1, 0, 0, 1, 0, 0);
          ink.drawImage(cv, -left * ratio, -top * ratio);
          ink.restore();
          ink.strokeStyle = color("ink");
          ink.lineWidth = 4 / scale;
          ink.stroke(region);
          ink.strokeStyle = color("yellow");
          ink.lineWidth = 2.4 / scale;
          ink.stroke(region);
        }
        const offset = (v: number) => Math.max(-1, Math.min(1, v));
        const dx = offset((x - centerX) / radiusX) * 3;
        const dy = offset((y - centerY) / radiusY) * 2.5 - 3;
        tile.style.transform = `translate3d(${dx}px,${dy}px,0)`;
      }
      let lastPointer: Pt = [0, 0];
      function draw() {
        if (!frame && !dead) frame = requestAnimationFrame(paint);
      }
      function paint() {
        frame = 0;
        if (dead || !w) return;
        const { day, m, study, selected } = current.current;
        const palette = [0, 1, 2, 3, 4].map((i) => color("dot" + i));
        const small = w < 600;
        if (gl) {
          const a = gl.project([13.08, 52.676]),
            b = gl.project([13.762, 52.338]);
          scale = (b.x - a.x) / W;
          tx = a.x;
          ty = a.y;
        }
        const ratio = cv.width / w;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.save();
        ctx.translate(tx, ty);
        ctx.scale(scale, scale);
        for (const id of ids) {
          const area = study.areas[id],
            dayData = area.days[day];
          const level =
            !dayData || area.n / area.pop < 0.9
              ? 5
              : breaks[m].filter((th) => dayData[keys[m]] >= th).length;
          const path = areas.get(id)!;
          ctx.fillStyle = palette[level] || color("unavailable");
          ctx.fill(path, "evenodd");
          ctx.strokeStyle = color("white");
          ctx.lineWidth = 0.55 / scale;
          ctx.stroke(path);
        }
        if (water) {
          ctx.fillStyle = color("water");
          ctx.fill(water, "evenodd");
        }
        if (scale > base * 1.6) {
          ctx.strokeStyle = color("edge");
          ctx.lineWidth = 0.8 / scale;
          for (const id of ids) ctx.stroke(areas.get(id)!);
        }
        ctx.lineWidth = 2.2 / scale;
        ctx.strokeStyle = color("borderUnder");
        ctx.stroke(districts);
        ctx.lineWidth = 1 / scale;
        ctx.strokeStyle = color("borderOver");
        ctx.stroke(districts);
        if (areas.has(selected)) {
          const region = areas.get(selected)!;
          ctx.lineWidth = 5 / scale;
          ctx.strokeStyle = color("ink");
          ctx.stroke(region);
          ctx.lineWidth = 2.5 / scale;
          ctx.strokeStyle = color("white");
          ctx.stroke(region);
        }
        ctx.restore();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineJoin = "round";
        const size = small ? 10 : Math.min(15, Math.max(11, w / 75));
        ctx.font = "650 " + size + "px " + color("font");
        captions.length = 0;
        function label(name: string, point: number[], id: string) {
          const [x, y] = xy(point),
            lines = name.replace("-", "-\n").split("\n");
          if (
            scale / base > 2 &&
            (tx + x * scale < 62 ||
              tx + x * scale > w - 62 ||
              ty + y * scale < 76 ||
              ty + y * scale > h - 92)
          )
            return;
          lines.forEach((line, i) => {
            const yp =
              ty + y * scale + (i - (lines.length - 1) / 2) * (size + 1);
            captions.push({
              x: tx + x * scale,
              y: yp,
              halfWidth: ctx.measureText(line).width / 2 + 3,
              id,
            });
            ctx.lineWidth = 4.5;
            ctx.strokeStyle = color("white");
            ctx.strokeText(line, tx + x * scale, yp);
            ctx.fillStyle = color("ink");
            ctx.fillText(line, tx + x * scale, yp);
          });
        }
        if (scale / base < 2.15) {
          for (const [name, p] of Object.entries(labels)) {
            if (
              (name === selected ||
                !small ||
                [
                  "Spandau",
                  "Mitte",
                  "Pankow",
                  "Treptow-Köpenick",
                  "Neukölln",
                  "Reinickendorf",
                ].includes(name)) &&
              !(small && ["Mitte", "Reinickendorf"].includes(name) && w < 360)
            )
              label(name, p, name);
          }
        } else if (scale / base > 3) {
          const drawn: Pt[] = [];
          for (const id of ids) {
            const a = study.areas[id],
              pt = xy(a.center);
            if (
              !a.n ||
              id === selected ||
              drawn.some(
                (q) =>
                  Math.abs(pt[0] - q[0]) * scale < 145 &&
                  Math.abs(pt[1] - q[1]) * scale < 50,
              )
            )
              continue;
            if (
              study.areas[selected].center.length &&
              Math.hypot(
                ...xy(study.areas[selected].center).map((v, i) => v - pt[i]),
              ) *
                scale <
                140
            )
              continue;
            drawn.push(pt);
            label(a.name, a.center, id);
          }
        }
        const chosen = study.areas[selected];
        if (chosen.center.length) {
          const dayResult = chosen.days[day];
          const text =
            dayResult && chosen.n / chosen.pop >= 0.9
              ? m === 2
                ? num(dayResult.work, current.current.de)
                : outOfHundred(dayResult[keys[m]], current.current.de)
              : current.current.t("Keine Angabe", "No data");
          const [x, y] = xy(chosen.center);
          ctx.font = "700 " + (small ? 12 : 14) + "px " + color("font");
          const name = chosen.name,
            length = Math.min(
              w - 32,
              Math.max(
                ctx.measureText(text).width,
                ctx.measureText(name).width,
              ) + 24,
            );
          const left = tx + x * scale - length / 2,
            top = ty + y * scale - 24;
          ctx.fillStyle = color("dark");
          ctx.beginPath();
          ctx.roundRect(left, top, length, 48, 6);
          ctx.fill();
          ctx.fillStyle = color("light");
          ctx.fillText(name, left + length / 2, top + 15, length - 12);
          ctx.fillStyle = color("yellow");
          ctx.fillText(text, left + length / 2, top + 33);
        }
        if (active) highlight(active, ...lastPointer, true);
      }
      function reset() {
        clearHover();
        const mobile = w < 600,
          pt = mobile ? 62 : 68,
          pb = mobile ? 60 : 68;
        base = Math.min((w - (mobile ? 24 : 48)) / W, (h - pt - pb) / H);
        scale = base;
        tx = (w - W * base) / 2;
        ty = pt + (h - pt - pb - H * base) / 2;
        if (gl) {
          const center = gl.cameraForBounds(
            [
              [13.08, 52.338],
              [13.762, 52.676],
            ],
            {
              padding: {
                left: mobile ? 12 : 24,
                right: mobile ? 12 : 24,
                top: pt,
                bottom: pb,
              },
            },
          );
          if (center) {
            gl.setMinZoom(0);
            gl.jumpTo(center);
            gl.setMinZoom(center.zoom!);
          }
        }
        draw();
      }
      function locate() {
        clearHover();
        const id = current.current.selected;
        const point = current.current.study.areas[id].center;
        const p = point.length ? point : labels[id] || [];
        const bonus = point.length ? 2.1 : 1.04;
        if (!p.length) {
          reset();
          return;
        }
        if (gl)
          gl.jumpTo({ center: [p[0], p[1]], zoom: gl.getMinZoom() + bonus });
        else {
          scale = base * (point.length ? 4 : 2);
          const [x, y] = xy(p);
          tx = w / 2 - x * scale;
          ty = h / 2 - y * scale;
        }
        draw();
      }
      function zoom(v: number) {
        if (gl)
          gl.zoomTo(gl.getZoom() + v, {
            duration: matchMedia("(prefers-reduced-motion: reduce)").matches
              ? 0
              : 210,
          });
        else {
          const next = Math.max(base, Math.min(base * 16, scale * 2 ** v));
          tx = w / 2 + ((tx - w / 2) * next) / scale;
          ty = h / 2 + ((ty - h / 2) * next) / scale;
          scale = next;
          draw();
        }
        clearHover();
      }
      const resize = () => {
        w = el.clientWidth;
        h = el.clientHeight;
        if (!w || !h) return;
        cv.width = Math.round(w * Math.min(devicePixelRatio, 2));
        cv.height = Math.round(h * Math.min(devicePixelRatio, 2));
        gl?.resize();
        reset();
        if (current.current.selected !== "Berlin") locate();
      };
      api.current = { draw, zoom, reset, focus: locate };
      observer = new ResizeObserver(resize);
      observer.observe(el);
      resize();
      let down: Pt | undefined,
        drag = false;
      function pos(e: PointerEvent): Pt {
        const box = el.getBoundingClientRect();
        return [e.clientX - box.left, e.clientY - box.top];
      }
      function start(e: PointerEvent) {
        down = pos(e);
        drag = false;
        clearHover();
      }
      function move(e: PointerEvent) {
        let [x, y] = pos(e);
        if (down) {
          if (Math.hypot(x - down[0], y - down[1]) > 4) drag = true;
          if (!gl && drag) {
            tx += x - down[0];
            ty += y - down[1];
            down = [x, y];
            draw();
          }
          return;
        }
        if (e.pointerType !== "mouse" || gl?.isMoving()) return;
        const id = hitAt(x, y);
        if (!id) {
          clearHover();
          return;
        }
        lastPointer = [x, y];
        highlight(id, x, y);
        el.style.cursor = "pointer";
        setTip({
          id,
          x: Math.min(w - 214, Math.max(8, x + 12)),
          y: Math.max(8, y - 76),
        });
      }
      function end(e: PointerEvent) {
        const [x, y] = pos(e);
        const id = hitAt(x, y);
        if (down && !drag && id) {
          clearHover();
          current.current.choose(id);
        }
        down = undefined;
      }
      function leave() {
        down = undefined;
        clearHover();
      }
      el.addEventListener("pointerdown", start);
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", end);
      el.addEventListener("pointerleave", leave);
      el.addEventListener("pointercancel", leave);
      const scheme = new MutationObserver(() => draw());
      scheme.observe(document.documentElement, {
        attributeFilter: ["data-theme"],
      });
      teardown = () => {
        scheme.disconnect();
        cancelAnimationFrame(frame);
        el.removeEventListener("pointerdown", start);
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", end);
        el.removeEventListener("pointerleave", leave);
        el.removeEventListener("pointercancel", leave);
      };
      setReady(true);
      fetchData("context", study.id)
        .then((c: Context) => {
          if (!dead) {
            context = streets(c.roads);
            water = path(c.water);
            draw();
          }
        })
        .catch(() => {});
      if (document.createElement("canvas").getContext("webgl2")) {
        try {
          const { Map: GL, setWorkerUrl } = await import("maplibre-gl");
          if (dead) return;
          setWorkerUrl(new URL(workerUrl, location.href).href);
          gl = new GL({
            container: el,
            style: { version: 8, sources: {}, layers: [] },
            attributionControl: false,
            dragRotate: false,
            pitchWithRotate: false,
            touchPitch: false,
            maxPitch: 0,
            maxZoom: 15,
            renderWorldCopies: false,
            keyboard: false,
          });
          gl.touchZoomRotate.disableRotation();
          gl.on("movestart", clearHover);
          gl.on("move", draw);
          resize();
        } catch {
          gl = undefined;
        }
      }
    }
    setup().catch(() => {
      if (!dead) setError(true);
    });
    return () => {
      dead = true;
      observer?.disconnect();
      teardown();
      gl?.remove();
      api.current = null;
    };
  }, [study]);
  const a = tip ? study.areas[tip.id] : null,
    v = a?.days[day];
  return (
    <>
      <section
        ref={host}
        className="viewport"
        aria-label={t("Berliner Stadtplan", "Map of Berlin")}
      />
      <canvas ref={canvas} className="dots" aria-hidden />
      <canvas ref={hover} className="hover-tile" aria-hidden />
      {!ready && (
        <section className="loading">
          {error
            ? t(
                "Kartendaten fehlen. Bitte die Liste öffnen.",
                "Map unavailable. Open the list.",
              )
            : t("Karte lädt…", "Loading map…")}
        </section>
      )}
      {tip && a && (
        <aside className="tip" style={{ left: tip.x, top: tip.y }}>
          <strong>{a.name}</strong>
          <br />
          {v && a.n / a.pop >= 0.9
            ? m === 2
              ? num(v.work, props.de)
              : outOfHundred(v[keys[m]], props.de)
            : t("Zu wenig Daten", "Insufficient data")}
        </aside>
      )}
      <section className="zoom">
        <Button
          kind="icon"
          aria-label={t("Vergrößern", "Zoom in")}
          onClick={() => api.current?.zoom(1)}
        >
          <Plus />
        </Button>
        <Button
          kind="icon"
          aria-label={t("Verkleinern", "Zoom out")}
          onClick={() => api.current?.zoom(-1)}
        >
          <Minus />
        </Button>
        <Button
          kind="icon"
          aria-label={t("Ganz Berlin", "Reset to Berlin")}
          onClick={() => {
            props.choose("Berlin");
            api.current?.reset();
          }}
        >
          <LocateFixed />
        </Button>
      </section>
    </>
  );
}
