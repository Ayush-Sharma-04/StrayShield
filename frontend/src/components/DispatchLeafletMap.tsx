"use client";

import React, { useEffect, useRef } from "react";
import type { RescueTicket, Shelter } from "@/lib/types";

interface DispatchLeafletMapProps {
  tickets: RescueTicket[];
  shelters: Shelter[];
  onSelectTicket?: (ticket: RescueTicket) => void;
}

export function DispatchLeafletMap({
  tickets,
  shelters,
  onSelectTicket,
}: DispatchLeafletMapProps) {
  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<import("leaflet").Map | null>(null);
  const layerGroupRef = useRef<import("leaflet").LayerGroup | null>(null);

  useEffect(() => {
    let mounted = true;

    async function initMap() {
      if (!mapElRef.current || mapInstanceRef.current) return;
      const L = await import("leaflet");
      if (!mounted || !mapElRef.current) return;

      const map = L.map(mapElRef.current, {
        center: [37.781, -122.415],
        zoom: 13,
        zoomControl: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      const group = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
      layerGroupRef.current = group;
    }

    initMap();

    return () => {
      mounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    async function renderLayers() {
      const L = await import("leaflet");
      const group = layerGroupRef.current;
      if (!group) return;

      group.clearLayers();

      // Fuzzed neighborhood circles for rescue tickets
      tickets.forEach((t) => {
        const color =
          t.severity === "INJURY_CRITICAL"
            ? "#BA1A1A"
            : t.severity === "COLD_EXPOSURE"
              ? "#C45127"
              : "#9E6312";

        const circle = L.circle([t.approxLat, t.approxLng], {
          radius: 250,
          color,
          fillColor: color,
          fillOpacity: 0.22,
          weight: 2,
        });

        circle.bindPopup(
          `<div style="font-family: 'Instrument Sans', sans-serif; min-width: 180px;">
            <div style="font-family: 'Spline Sans Mono', monospace; font-size: 11px; color: ${color};">${t.ticketId} · ${t.severity}</div>
            <div style="font-weight: 600; margin-top: 2px;">${t.landmark}</div>
            <div style="font-size: 12px; margin-top: 4px;">Zone: ${t.geohash5} (±250m fuzzed)</div>
            <div style="font-size: 11px; margin-top: 2px;">Status: ${t.status}</div>
          </div>`
        );

        circle.on("click", () => {
          onSelectTicket?.(t);
        });

        circle.addTo(group);
      });

      // Shelter pins
      shelters.forEach((s) => {
        const hasCritical = s.items.some((i) => i.urgency === "CRITICAL");
        const color = hasCritical ? "#BA1A1A" : "#2E6B4E";
        const marker = L.circleMarker([s.lat, s.lng], {
          radius: 9,
          color: "#FBF9F5",
          weight: 2,
          fillColor: color,
          fillOpacity: 0.95,
        });

        const totalDeficit = s.items.reduce((acc, i) => acc + i.neededQty, 0);
        marker.bindPopup(
          `<div style="font-family: 'Instrument Sans', sans-serif; min-width: 180px;">
            <div style="font-family: 'Spline Sans Mono', monospace; font-size: 11px; color: ${color};">SHELTER · ${s.geohash5}</div>
            <div style="font-weight: 600; margin-top: 2px;">${s.name}</div>
            <div style="font-size: 12px; margin-top: 4px;">Total Deficit: ${totalDeficit} units</div>
          </div>`
        );

        marker.addTo(group);
      });
    }

    renderLayers();
  }, [tickets, shelters, onSelectTicket]);

  return (
    <div
      ref={mapElRef}
      className="w-full h-[380px] rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden z-10"
      aria-label="Live Leaflet.js Dispatch Map"
    />
  );
}

