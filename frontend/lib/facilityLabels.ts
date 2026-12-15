import type { StopLabel } from "./routeTransit";
import type { Map as MapboxMap } from "mapbox-gl";
import { geometryBounds } from "./geoBounds";

// Screen-space placement keeps labels off the selected route as the map moves.
export function addFacilityLabels(map: MapboxMap, facilities: GeoJSON.FeatureCollection, routes: GeoJSON.FeatureCollection, stops: StopLabel[]) {
  const labels = facilities.features.map((feature) => {
    const element = document.createElement("div");
    element.textContent = String(feature.properties?.name ?? `Facility ${feature.properties?.facility_id}`);
    Object.assign(element.style, { position: "absolute", pointerEvents: "none", color: "#5ee388", fontSize: "13px", fontWeight: "600", whiteSpace: "nowrap", textShadow: "-1px -1px 2px #000, 1px 1px 2px #000, 0 0 4px #000", zIndex: "2" });
    map.getContainer().appendChild(element);
    return { element, bounds: geometryBounds(feature.geometry), dot: null as HTMLDivElement | null };
  });
  for (const { name, point, color } of stops) {
    const dot = document.createElement("div");
    const element = document.createElement("div");
    element.textContent = name;
    Object.assign(dot.style, {
      position: "absolute", pointerEvents: "none", width: "9px", height: "9px",
      border: "2px solid " + color, borderRadius: "50%", background: "#111",
      transform: "translate(-50%, -50%)", zIndex: "2",
    });
    Object.assign(element.style, {
      position: "absolute", pointerEvents: "none", color: "#fff", fontSize: "12px",
      lineHeight: "15px", fontWeight: "600", maxWidth: "min(185px, 65%)",
      width: "max-content", background: "rgba(0,0,0,.8)", padding: "3px 6px",
      borderRadius: "3px", zIndex: "2", overflowWrap: "anywhere",
    });
    map.getContainer().append(dot, element);
    labels.push({ element, bounds: [point, point], dot });
  }
  const place = () => {
    const segments: { x: number; y: number }[][] = [];
    for (const feature of routes.features) {
      const lines = feature.geometry.type === "LineString" ? [feature.geometry.coordinates] : feature.geometry.type === "MultiLineString" ? feature.geometry.coordinates : [];
      for (const line of lines) for (let i = 1; i < line.length; i++) {
        segments.push([map.project(line[i - 1] as [number, number]), map.project(line[i] as [number, number])]);
      }
    }
    const container = map.getContainer();
    const occupied: number[][] = [];
    const legend = container.parentElement?.querySelector('[aria-label="Route transportation modes"]');
    if (legend) {
      const box = legend.getBoundingClientRect();
      const frame = container.getBoundingClientRect();
      occupied.push([box.left - frame.left, 0, box.right - frame.left, box.bottom - frame.top]);
    }
    for (const { element, bounds, dot } of labels) {
      const a = map.project(bounds[0]);
      const b = map.project(bounds[1]);
      const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      if (dot) {
        dot.style.left = cx + "px";
        dot.style.top = cy + "px";
      }
      const w = element.offsetWidth, h = element.offsetHeight;
      const candidates = [];
      for (const gap of [16, 32, 56, 88]) candidates.push(
        [Math.max(a.x, b.x) + gap, cy - h / 2], [Math.min(a.x, b.x) - gap - w, cy - h / 2],
        [cx - w / 2, Math.min(a.y, b.y) - gap - h], [cx - w / 2, Math.max(a.y, b.y) + gap],
      );
      if (dot) {
        for (const gap of [10, 28, 50]) {
          for (const x of [cx + gap, cx - gap - w]) {
            candidates.push([x, cy - gap - h], [x, cy + gap]);
          }
        }
      }
      const available = candidates.filter(([x, y]) => {
        if (x < 8 || y < 8 || x + w > container.clientWidth - 8 || y + h > container.clientHeight - 8) return false;
        return !occupied.some(([l, t, r, b]) => x < r + 5 && x + w > l - 5 && y < b + 5 && y + h > t - 5);
      });
      const position = available.find(([x, y]) => {
        // Conservative segment bounding-box intersection adds breathing room
        // around the orange line, including its black casing.
        return !segments.some(([p, q]) => Math.max(p.x, q.x) >= x - 7 && Math.min(p.x, q.x) <= x + w + 7 && Math.max(p.y, q.y) >= y - 7 && Math.min(p.y, q.y) <= y + h + 7);
      }) ?? (dot ? available[0] : undefined);
      if (position) occupied.push([position[0], position[1], position[0] + w, position[1] + h]);
      element.style.visibility = position ? "visible" : "hidden";
      if (position) { element.style.left = `${position[0]}px`; element.style.top = `${position[1]}px`; }
    }
  };
  map.on("move", place);
  map.on("resize", place);
  place();
  return () => { map.off("move", place); map.off("resize", place); labels.forEach(({ element, dot }) => { element.remove(); dot?.remove(); }); };
}

