"use client";

import { useEffect, useRef, useState } from "react";
import type { GeoJSONSource, Map as MLMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { circleRing } from "@/lib/geo";
import type { LatLng } from "@/lib/types";
import styles from "./DiscoverMap.module.css";

// Free vector tiles, no key needed (https://openfreemap.org). Light "positron"
// style so the pins carry the colour. Swap for a paid provider at scale.
const STYLE = "https://tiles.openfreemap.org/styles/positron";

export type MapPin = {
  id: string;
  location: LatLng;
  /** Short text on the pin: "₹9k" for rooms, an initial for people. */
  text: string;
  /** Accessible name, e.g. "Room in 3BHK, ₹9,000". */
  label: string;
  kind: "listing" | "seeker";
  color?: string;
  likedYou: boolean;
};

type Padding = { top: number; bottom: number; left: number; right: number };

const reduceMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Map paint cannot read CSS variables, so resolve the design token to a colour. */
function tokenColor(token: string): string {
  const probe = document.createElement("span");
  probe.style.color = `var(${token})`;
  document.body.appendChild(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

function ringFeature(center: LatLng, km: number) {
  return {
    type: "Feature" as const,
    properties: {},
    geometry: { type: "Polygon" as const, coordinates: [circleRing(center, km)] },
  };
}

/**
 * Map of search results. Each pin is a real button, so keyboard and screen
 * reader users can pick results on the map too.
 */
export function DiscoverMap({
  center,
  radiusKm,
  pins,
  selected,
  highlighted = null,
  onSelect,
  padding,
}: {
  center: LatLng;
  radiusKm: number;
  pins: MapPin[];
  selected: string | null;
  /** Hovered in the list: outlined on the map without moving it. */
  highlighted?: string | null;
  onSelect: (id: string) => void;
  padding: Padding;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MLMap | null>(null);
  const markers = useRef<Map<string, { marker: Marker; el: HTMLButtonElement }>>(new Map());
  const meMarker = useRef<Marker | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const [ready, setReady] = useState(false);
  // Latest search, for drawing the radius once the style has loaded.
  const latest = useRef({ center, radiusKm });
  latest.current = { center, radiusKm };
  const [failed, setFailed] = useState(false);

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    let instance: MLMap | null = null;
    import("maplibre-gl")
      .then(({ default: maplibregl }) => {
        if (cancelled || !box.current) return;
        try {
          instance = new maplibregl.Map({
            container: box.current,
            style: STYLE,
            center: [center.lng, center.lat],
            zoom: 12,
            attributionControl: { compact: true },
            dragRotate: false,
            pitchWithRotate: false,
          });
        } catch {
          setFailed(true); // no WebGL
          return;
        }
        instance.touchZoomRotate.disableRotation();
        // Markers and camera work before the style loads, so show pins right away.
        map.current = instance;
        setReady(true);
        instance.on("load", () => {
          if (!instance) return;
          const rose = tokenColor("--rose");
          instance.addSource("radius", { type: "geojson", data: ringFeature(latest.current.center, latest.current.radiusKm) });
          instance.addLayer({ id: "radius-fill", type: "fill", source: "radius", paint: { "fill-color": rose, "fill-opacity": 0.06 } });
          instance.addLayer({
            id: "radius-line",
            type: "line",
            source: "radius",
            paint: { "line-color": rose, "line-width": 1.5, "line-opacity": 0.5, "line-dasharray": [2, 2] },
          });
        });
        instance.on("error", () => {
          /* tile errors are not fatal; the map keeps what it has */
        });
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      instance?.remove();
      map.current = null;
      meMarker.current = null;
      markers.current.clear();
    };
    // Only on mount: later centre and radius changes are applied below.
  }, []);

  // Search centre and radius: redraw the circle and frame it.
  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    (m.getSource("radius") as GeoJSONSource | undefined)?.setData(ringFeature(center, radiusKm));
    const ring = circleRing(center, radiusKm, 16);
    const lngs = ring.map((p) => p[0]);
    const lats = ring.map((p) => p[1]);
    m.fitBounds(
      [
        [Math.min(...lngs), Math.min(...lats)],
        [Math.max(...lngs), Math.max(...lats)],
      ],
      { padding, duration: reduceMotion() ? 0 : 900 },
    );

    import("maplibre-gl").then(({ default: maplibregl }) => {
      if (!map.current) return;
      if (!meMarker.current) {
        const el = document.createElement("div");
        el.className = styles.me;
        el.setAttribute("aria-hidden", "true");
        meMarker.current = new maplibregl.Marker({ element: el }).setLngLat([center.lng, center.lat]).addTo(map.current);
      } else {
        meMarker.current.setLngLat([center.lng, center.lat]);
      }
    });
    // padding is read when the search changes, not on every resize.
  }, [ready, center.lat, center.lng, radiusKm]);

  // Pins: add new ones, drop gone ones.
  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    import("maplibre-gl").then(({ default: maplibregl }) => {
      const keep = new Set(pins.map((p) => p.id));
      for (const [id, { marker }] of markers.current) {
        if (!keep.has(id)) {
          marker.remove();
          markers.current.delete(id);
        }
      }
      for (const p of pins) {
        if (markers.current.has(p.id)) continue;
        // MapLibre moves markers with a transform on the outer element, so the
        // pin's own hover and selected scaling lives on the inner button.
        const wrap = document.createElement("div");
        const el = document.createElement("button");
        wrap.appendChild(el);
        el.type = "button";
        el.className = `${styles.pin} ${p.kind === "seeker" ? styles.person : ""} ${p.likedYou ? styles.liked : ""}`;
        el.textContent = p.text;
        el.setAttribute("aria-label", p.label + (p.likedYou ? ", liked you" : ""));
        if (p.color) el.style.setProperty("--av", p.color);
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          onSelectRef.current(p.id);
        });
        const marker = new maplibregl.Marker({ element: wrap, anchor: "bottom" }).setLngLat([p.location.lng, p.location.lat]).addTo(m);
        markers.current.set(p.id, { marker, el });
      }
    });
  }, [ready, pins]);

  // Selected or hovered pin: highlight and lift above the others.
  useEffect(() => {
    for (const [id, { el }] of markers.current) {
      const on = id === selected || id === highlighted;
      el.classList.toggle(styles.active, on);
      (el.parentElement as HTMLElement).style.zIndex = on ? "2" : "";
      el.setAttribute("aria-pressed", String(id === selected));
    }
  }, [selected, highlighted, ready, pins]);

  // Selected pin: bring into view.
  useEffect(() => {
    const p = pins.find((x) => x.id === selected);
    if (p && map.current) map.current.easeTo({ center: [p.location.lng, p.location.lat], padding, duration: reduceMotion() ? 0 : 600 });
  }, [selected, ready]);

  return (
    <div className={styles.wrap}>
      <div ref={box} className={styles.map} role="region" aria-label="Map of results" />
      {failed && <div className={styles.fallback}>The map could not load on this device. Results are listed below.</div>}
    </div>
  );
}
