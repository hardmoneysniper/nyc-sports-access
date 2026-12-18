"use client";

import { useEffect, useRef, type ReactNode } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { withBasePath } from "@/lib/basePath";
import { MAPBOX_STYLE, MAPBOX_TOKEN } from "@/lib/mapboxConfig";

// Frame all five boroughs before the flight into Chinatown.
const NYC_BOUNDS: mapboxgl.LngLatBoundsLike = [[-74.26, 40.49], [-73.7, 40.92]];
const PHOTO_LOCATION: [number, number] = [-73.9887222222, 40.7149722222];
// Center of the Evergreen Park ballfield in the local facilities dataset.
const EVERGREEN_LOCATION: [number, number] = [-73.89667, 40.69775];
type MapTarget = "city" | "chinatown" | "evergreen";
const ROOSEVELT_PARK_CAMERA: mapboxgl.CameraOptions = {
  center: PHOTO_LOCATION,
  zoom: 15.6,
  pitch: 58,
  bearing: -25,
};

export default function StoryMap({ children }: { children: ReactNode }) {
  const storyRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const story = storyRef.current;
    const container = mapRef.current;
    if (!story || !container || !MAPBOX_TOKEN || !mapboxgl.supported()) return;

    const map = new mapboxgl.Map({
      container,
      accessToken: MAPBOX_TOKEN,
      style: MAPBOX_STYLE,
      projection: "mercator",
      bounds: NYC_BOUNDS,
      fitBoundsOptions: { padding: 32 },
      interactive: false,
      renderWorldCopies: false,
      attributionControl: false,
    });
    map.addControl(new mapboxgl.AttributionControl({ compact: true }), "bottom-right");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let target: MapTarget = "city";
    let styleReady = false;
    const pin = document.createElement("div");
    pin.className = "park-photo-pin";
    pin.hidden = true;
    const photo = document.createElement("img");
    photo.src = withBasePath("/imgs/volleyball-chinatown.jpg");
    photo.alt = "Volleyball players on an outdoor court in Chinatown";
    const frameElement = document.createElement("div");
    frameElement.className = "park-photo-pin-frame";
    const ridgewoodPhoto = document.createElement("img");
    ridgewoodPhoto.src = withBasePath("/imgs/volleyball-ridgewood.jpeg");
    ridgewoodPhoto.alt = "Players enjoying outdoor volleyball at night in Ridgewood";
    ridgewoodPhoto.style.objectPosition = "center 60%";
    frameElement.append(photo);
    const parkName = document.createElement("div");
    parkName.className = "park-photo-name";
    parkName.textContent = "Seward Park";
    pin.append(frameElement, parkName);
    const marker = new mapboxgl.Marker({
      element: pin, anchor: "bottom", pitchAlignment: "viewport", rotationAlignment: "viewport",
    }).setLngLat(PHOTO_LOCATION).addTo(map);
    const hidePin = () => { pin.hidden = true; };
    const showPinIfArrived = () => {
      const center = map.getCenter();
      const location = target === "evergreen" ? EVERGREEN_LOCATION : PHOTO_LOCATION;
      pin.hidden = !(styleReady && target !== "city" && !map.isMoving()
        && Math.abs(map.getZoom() - 15.6) < 0.01
        && Math.abs(map.getPitch() - 58) < 0.1
        && Math.abs(center.lng - location[0]) < 0.0001
        && Math.abs(center.lat - location[1]) < 0.0001);
    };
    map.on("movestart", hidePin);
    map.on("moveend", showPinIfArrived);
    const supporting = story.querySelector<HTMLElement>('[data-zoom-cue="end"]');

    const tournament = story.querySelector<HTMLElement>('[data-map-cue="tournament"]');
    const cameraForTarget = (next: MapTarget): mapboxgl.CameraOptions | undefined => {
      if (next !== "city") return {
        ...ROOSEVELT_PARK_CAMERA,
        center: next === "evergreen" ? EVERGREEN_LOCATION : PHOTO_LOCATION,
        padding: {
          top: container.clientHeight * 0.48, bottom: 0, right: 0,
          left: container.clientWidth >= 768 ? container.clientWidth * 0.36 : 0,
        },
      };
      const citywide = map.cameraForBounds(NYC_BOUNDS, { padding: 32, bearing: 0 });
      return citywide ? { ...citywide, pitch: 0, bearing: 0, padding: 0 } : undefined;
    };

    const update = () => {
      frame = 0;
      // Let the entire map and marker leave with the end of the story.
      const exitOffset = Math.min(0, story.getBoundingClientRect().bottom - window.innerHeight);
      if (backdropRef.current) {
        backdropRef.current.style.transform = `translateY(${exitOffset}px)`;
      }
      if (!supporting) return;
      const headline = supporting.querySelector("p");
      if (!headline) return;
      const textBottom = headline.getBoundingClientRect().bottom;
      // A small dead zone prevents jitter around the headline from repeatedly
      // reversing the flight. Each crossing plays independently of scroll speed.
      // Begin only as the supporting sentence is about to leave the viewport.
      const triggerTop = window.innerHeight * 0.10;
      const tournamentBottom = tournament?.querySelector("p")?.getBoundingClientRect().bottom ?? Infinity;
      const passedIntro = textBottom <= triggerTop + (target !== "city" ? 8 : 0);
      const passedTournament = tournamentBottom <= triggerTop + (target === "evergreen" ? 8 : 0);
      const next: MapTarget = !passedIntro ? "city" : passedTournament ? "evergreen" : "chinatown";
      if (next === target) return;
      const destination = cameraForTarget(next);
      if (!destination) return;
      const betweenParks = target !== "city" && next !== "city";
      const enteringChinatown = target === "city" && next === "chinatown";
      target = next;
      hidePin();
      marker.setLngLat(target === "evergreen" ? EVERGREEN_LOCATION : PHOTO_LOCATION);
      frameElement.replaceChildren(target === "evergreen" ? ridgewoodPhoto : photo);
      parkName.textContent = target === "evergreen" ? "Evergreen Park" : "Seward Park";
      if (reducedMotion.matches) {
        map.jumpTo(destination);
      } else {
        map.flyTo({
          ...destination,
          duration: betweenParks || enteringChinatown ? 3000 : 4000,
          // Quicker departure while preserving the brisk arrival easing.
          easing: (t) => 0.65 * (t * t * (3 - 2 * t)) + 0.35 * t
            + 0.2 * t * (1 - t) ** 2,
        });
      }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const resize = () => {
      map.resize();
      const destination = cameraForTarget(target);
      if (destination) map.jumpTo(destination);
      schedule();
    };
    const onMotionChange = () => {
      if (reducedMotion.matches) {
        const destination = cameraForTarget(target);
        if (destination) map.jumpTo(destination);
      }
      schedule();
    };
    map.on("load", () => {
      for (const layer of map.getStyle().layers ?? []) {
        if (layer.type === "symbol") {
          map.setLayoutProperty(layer.id, "visibility", "none");
        } else if (layer.type === "background") {
          map.setPaintProperty(layer.id, "background-color", "#55595d");
        } else if (layer.type === "fill" && /park/.test(layer.id)) {
          map.setPaintProperty(layer.id, "fill-color", "#204d38");
          map.setPaintProperty(layer.id, "fill-opacity", 1);
        } else if (layer.type === "fill" && /^(land|landuse|landcover)/.test(layer.id)) {
          map.setPaintProperty(layer.id, "fill-color", [
            "match", ["get", "class"],
            ["park", "national_park"], "#204d38",
            "#55595d",
          ]);
        } else if (layer.type === "fill" && layer.id === "water") {
          map.setPaintProperty(layer.id, "fill-color", "#242a30");
        }
      }
      const layers = map.getStyle().layers ?? [];
      // The local footprint identifies the asphalt ballfield even where the
      // basemap does not classify it as park land.
      map.addSource("evergreen-ballfield", {
        type: "geojson",
        data: withBasePath("/data/evergreen-ballfield.geojson"),
      });
      map.addLayer({
        id: "evergreen-ballfield-fill",
        type: "fill",
        source: "evergreen-ballfield",
        paint: { "fill-color": "#204d38", "fill-opacity": 1 },
      }, layers.find((layer) => layer.type === "line")?.id);
      const buildings = layers.find((layer) => "source-layer" in layer && layer["source-layer"] === "building");
      if (buildings && "source" in buildings && typeof buildings.source === "string") {
        map.addLayer({
          id: "story-3d-buildings",
          type: "fill-extrusion",
          source: buildings.source,
          "source-layer": "building",
          minzoom: 14,
          paint: {
            "fill-extrusion-color": "#92979c",
            "fill-extrusion-height": ["coalesce", ["get", "height"], 0],
            "fill-extrusion-base": ["coalesce", ["get", "min_height"], 0],
            "fill-extrusion-opacity": 0.9,
          },
        }, layers.find((layer) => layer.type === "symbol")?.id);
      }
      styleReady = true;
      showPinIfArrived();
      schedule();
    });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", resize);
    reducedMotion.addEventListener("change", onMotionChange);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", resize);
      reducedMotion.removeEventListener("change", onMotionChange);
      marker.remove();
      map.remove();
    };
  }, []);

  return (
    <div ref={storyRef} style={{ position: "relative", clipPath: "inset(0)", background: "#080b0e" }}>
      {/* Clip the fixed map to the story without changing native text scrolling. */}
      <div ref={backdropRef} style={{ position: "fixed", inset: 0 }}>
        <div ref={mapRef} style={{ position: "absolute", inset: 0 }} />
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "rgba(0,0,0,0.10)" }} />
      </div>
      <div style={{ position: "relative", pointerEvents: "none", textShadow: "0 2px 16px #000, 0 1px 4px #000" }} className="map-story-copy">
        {children}
      </div>
    </div>
  );
}
