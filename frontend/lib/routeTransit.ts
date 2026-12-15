// Names from MTA GTFS stops.txt and routes.txt, keyed by feed to avoid ID
// collisions. Retired bus IDs use MTA Bus Stops (NY Open Data 2ucp-7wg5)
// valid on 2026-09-01. Route IDs already equal to their short names are omitted.
import names from "./transitNames.json";

const feeds: Record<string, { stops: Record<string, string>; lines: Record<string, string> }> = names;
export type StopLabel = { name: string; point: [number, number]; color: string };
const modes = [
  { mode: "TransportMode.WALK", label: "Walk", color: "#ff7f00" },
  { mode: "TransportMode.BUS", label: "Bus", color: "#38bdf8" },
  { mode: "TransportMode.SUBWAY", label: "Subway", color: "#c084fc" },
  { mode: "TransportMode.RAIL", label: "Rail", color: "#facc15" },
  { mode: "TransportMode.FERRY", label: "Ferry", color: "#f472b6" },
];

export function routeTransit(routes: GeoJSON.FeatureCollection) {
  const stops = new Map<string, StopLabel>();
  const legend = [];
  for (const mode of modes) {
    const legs = routes.features.filter(f => f.properties?.transport_mode === mode.mode);
    if (!legs.length) continue;
    const lines = new Set<string>();
    if (mode.label === "Bus" || mode.label === "Subway") {
      for (const { properties: p, geometry } of legs) {
        if (!p) continue;
        const feed = feeds[p.feed];
        if (p.route_id) lines.add(feed?.lines[p.route_id] || String(p.route_id));
        if (geometry.type !== "LineString") continue;
        const path = geometry.coordinates;
        for (const [id, point] of [[p.start_stop_id, path[0]], [p.end_stop_id, path.at(-1)]] as const) {
          const name = feed?.stops[id];
          if (!name || !point) continue;
          stops.set(name + ":" + point.join(","), { name, point: [point[0], point[1]], color: mode.color });
        }
      }
    }
    legend.push({ ...mode, label: lines.size ? mode.label + " (" + [...lines].join(", ") + ")" : mode.label });
  }
  return { legend, stops: [...stops.values()] };
}
