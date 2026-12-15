"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Map as CityMap } from "mapbox-gl";
import MenuTopBar from "@/components/MenuTopBar";
import MapPageSidebar from "@/components/MapPageSidebar";
import { ntaCodeToFeatureId } from "@/lib/ntaId";
import MapLegend from "@/components/explore/MapLegend";
import { DropdownField, PANEL_WIDTH } from "@/components/explore/MapMenuPanel";
import { SPORT_TYPES, useSelection } from "@/lib/selectionContext";
import { BURDEN_BIN_COLORS, BURDEN_SCORE_BIN_EDGES, BURDEN_SCORE_BAND_LABELS } from "@/lib/colorScale";
import { NTA_SOURCE_ID } from "@/lib/mapboxConfig";
import { withBasePath } from "@/lib/basePath";
import { rankInvestmentPriorities } from "@/lib/investmentPriorities";
import "./policy.css";

const InteractiveMap = dynamic(() => import("@/components/InteractiveMap"), { ssr: false });
const scoreText = (n: number) => n > 0 && n < 0.05 ? "<0.1" : n.toFixed(1);

export default function PolicyView() {
  const { sportType, setSportType } = useSelection();
  const [menuOpen, setMenuOpen] = useState(true);
  const sport = sportType;
  const label = SPORT_TYPES.find(s => s.value === sport)?.label;
  const [hover, setHover] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const selectedRow = useRef<HTMLTableRowElement>(null);
  const [map, setMap] = useState<CityMap | null>(null);
  const [data, setData] = useState<GeoJSON.FeatureCollection | null>(null);

  const rankings = useMemo(() => {
    if (!sport || !data) return [];
    const rows = rankInvestmentPriorities(data, "burden_index_" + sport, Infinity);
    let rank = 0;
    return rows.map((row, i) => {
      if (row.score !== rows[i - 1]?.score) rank = i + 1;
      return { ...row, rank };
    });
  }, [data, sport]);

  useEffect(() => {
    if (!map || !hover) return;
    const target = { source: NTA_SOURCE_ID, id: ntaCodeToFeatureId(hover) };
    map.setFeatureState(target, { hover: true });
    return () => {
      if (map.getSource(NTA_SOURCE_ID)) map.setFeatureState(target, { hover: false });
    };
  }, [map, hover]);

  useEffect(() => {
    if (!map) return;
    map.setFilter("policy-selection", ["==", ["get", "NTA2020"], selected ?? ""]);
  }, [map, selected]);

  useEffect(() => {
    selectedRow.current?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  function toggle(id: string) {
    setSelected(current => current === id ? null : id);
  }

  const unranked = selected && !rankings.some(row => row.id === selected)
    ? data?.features.find(f => f.properties?.NTA2020 === selected)?.properties?.NTAName
    : null;

  return <div className="policy">
    <MapPageSidebar />
    <div className="policy-body">
      <aside className="policy-menu" inert={!menuOpen} style={{ flexBasis: menuOpen ? PANEL_WIDTH : 0 }}>
        <div style={{ width: PANEL_WIDTH, maxWidth: "100%" }}>
          <header>
            <h1>Access Burden Score</h1>
            <DropdownField
              value={sport}
              options={SPORT_TYPES}
              placeholder="Select sports facility"
              onChange={value => {
                setHover(null);
                setSelected(null);
                setSportType(value);
              }}
            />
          </header>
          <section>
              <h2>Where investment should be prioritized</h2>
              <p>Our Access Burden Score informs policy decisions about where to prioritize investment in public sports facilities. It assumes that travel times should decrease as population density increases.</p>
              <p>Scores rise with the number of residents and the extra minutes it takes to reach a facility compared with what we’d expect at that density.</p>
            <Link href="/methodology?tab=burden-score">How we calculate the score</Link>
          </section>
        </div>
      </aside>
      <div className="policy-map">
        <MenuTopBar open={menuOpen} left={0} onToggle={() => setMenuOpen(open => !open)} />
        <InteractiveMap slot="travel-time" geojsonUrl={withBasePath("/data/burden_index.geojson")}
          baseOnly={!sport} valueProperty={sport ? "burden_index_" + sport : null} binEdges={sport ? BURDEN_SCORE_BIN_EDGES : null} colorMode="positiveQuantile"
          onDataReady={setData}
          onMapReady={(_, m) => {
            m?.addLayer({
              id: "policy-selection", type: "line", source: NTA_SOURCE_ID,
              filter: ["==", ["get", "NTA2020"], ""],
              paint: { "line-color": "#f5c65d", "line-width": 3 },
            });
            setMap(m);
          }}
          onHover={(_, info) => setHover(info?.ntaCode ?? null)}
          onNtaClick={(_, info) => toggle(info.ntaCode)}
        />
        {sport && <div className="policy-legend"><MapLegend title={label + " Access Burden Score"} colors={BURDEN_BIN_COLORS} labels={BURDEN_SCORE_BAND_LABELS} /></div>}
      </div>
      <aside className="policy-rankings" aria-label="Neighborhood rankings">
        <header>
          <h2>Neighborhood rankings</h2>
          <p>{sport ? label + " · Positive scores only" : "Select a sports facility to see neighborhoods ranked by Access Burden Score."}</p>
          {unranked && <p role="status">{unranked} · 0.0 (unranked)</p>}
        </header>
        {sport && (!data ? <p role="status">Loading scores…</p> : !rankings.length ?
          <p>No positive scores for this sport.</p> :
          <div key={sport} className="rank-scroll" tabIndex={0}>
            <table>
              <thead><tr><th>Rank</th><th>Neighborhood</th><th>Score</th></tr></thead>
              <tbody>{rankings.map(row => (
                <tr key={row.id} ref={selected === row.id ? selectedRow : null}
                  data-active={hover === row.id} data-selected={selected === row.id}
                  onMouseEnter={() => setHover(row.id)} onMouseLeave={() => setHover(null)}
                  onClick={() => toggle(row.id)}>
                  <td>{row.rank}</td>
                  <td><button type="button" aria-pressed={selected === row.id}>{row.name}</button></td>
                  <td>{scoreText(row.score)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </aside>
    </div>
  </div>;
}
