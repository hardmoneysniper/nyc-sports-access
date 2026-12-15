"use client";

import { useEffect, useState } from "react";
import { withBasePath } from "@/lib/basePath";

type Metric = { label: string; value: string };

function formatMetric(data: GeoJSON.FeatureCollection, ntaCode: string, property: string, label: string, unit: string, decimals: number): Metric {
  const value = data.features.find((feature) => feature.properties?.NTA2020 === ntaCode)?.properties?.[property] as number | undefined;
  if (typeof value !== "number" || !Number.isFinite(value)) return { label, value: "No data" };
  return {
    label,
    value: `${value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${unit}`,
  };
}

export default function NtaInfoPanel({ ntaCode, sport }: { ntaCode: string; sport: string | null }) {
  const [info, setInfo] = useState<{ name: string; metrics: Metric[] } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    Promise.all(["travel_time", "demographics"].map(async (file) => {
      const response = await fetch(withBasePath(`/data/${file}.geojson`), { signal: controller.signal });
      if (!response.ok) throw new Error("Unable to load neighborhood statistics");
      return response.json() as Promise<GeoJSON.FeatureCollection>;
    })).then(([travel, demographics]) => {
      if (controller.signal.aborted) return;
      const name = demographics.features.find((feature) => feature.properties?.NTA2020 === ntaCode)?.properties?.NTAName ?? ntaCode;
      setInfo({ name, metrics: [
        ...(sport ? [
          formatMetric(travel, ntaCode, `travel_time_${sport}`, "Average travel time", " min", 1),
        ] : []),
        formatMetric(demographics, ntaCode, "density", "Population density", "/mi²", 0),
      ] });
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [ntaCode, sport]);

  return <section aria-label="Neighborhood statistics" style={{ width: "100%", padding: 0, background: "#000", color: "#fff" }}>
    {!info ? <p style={{ fontSize: 13 }}>{failed ? "Neighborhood statistics could not be loaded." : "Loading neighborhood statistics…"}</p> : <>
      <dl style={{ margin: 0 }}>
        {info.metrics.map((metric, index) => <div key={metric.label} style={{ borderTop: index === 0 ? "none" : "1px solid #333", paddingTop: index === 0 ? 0 : 12, marginTop: index === 0 ? 0 : 12 }}>
          <dt style={{ color: "#bbb", fontSize: 12 }}>{metric.label}</dt>
          <dd style={{ margin: "5px 0 0", fontSize: 15, fontWeight: 600 }}>{metric.value}</dd>
        </div>)}
      </dl>
    </>}
  </section>;
}
