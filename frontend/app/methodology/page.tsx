"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import MapPageSidebar from "@/components/MapPageSidebar";
import MethodologyMenuPanel, { type MethodologyTab } from "@/components/methodology/MethodologyMenuPanel";
import TravelTimeTab from "@/components/methodology/TravelTimeTab";
import BurdenScoreTab from "@/components/methodology/BurdenScoreTab";
import SuggestionsTab from "@/components/methodology/SuggestionsTab";
import DataSourceTab from "@/components/methodology/DataSourceTab";


export default function MethodologyPage() {
  return <Suspense fallback={null}><MethodologyRoute /></Suspense>;
}

function MethodologyRoute() {
  const params = useSearchParams();
  const tab = params.get("tab");
  const initialTab: MethodologyTab = tab === "burden-score" || tab === "data-source" || tab === "suggestions" ? tab : "travel-time";
  return <MethodologyContent key={initialTab} initialTab={initialTab} />;
}

function MethodologyContent({ initialTab }: { initialTab: MethodologyTab }) {
  const [activeTab, setActiveTab] = useState<MethodologyTab>(initialTab);

  return (
    <div style={{ position: "relative", height: "100vh", width: "100%", overflow: "hidden", display: "flex", background: "#000" }}>
      <MapPageSidebar />
      <MethodologyMenuPanel open activeTab={activeTab} onSelect={setActiveTab} />
      {/* overscrollBehavior scoped to this specific internal scroll pane
          (not a global html/body rule) -- applying it globally (tried
          first) broke normal scrolling on the landing page entirely,
          which scrolls the document/body itself rather than an inner
          overflow:auto pane like this one. Per project owner instruction,
          2026-10-14 ("I can't scroll the landing page... only change that
          for the landing page to make it scrollable" [i.e. restrict the
          fix's scope back out of it]). */}
      <div key={activeTab} style={{ flex: 1, minWidth: 0, height: "100%", overflowY: "auto", overscrollBehavior: "none", color: "#fff", padding: "64px 80px 120px" }}>
        {activeTab === "travel-time" && <TravelTimeTab />}
        {activeTab === "burden-score" && <BurdenScoreTab />}
        {activeTab === "data-source" && <DataSourceTab />}
        {activeTab === "suggestions" && <SuggestionsTab />}
      </div>
    </div>
  );
}
