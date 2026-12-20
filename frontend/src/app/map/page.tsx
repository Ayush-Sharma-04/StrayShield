"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ThreeStage } from "@/components/ThreeStage";
import { DispatchLeafletMap } from "@/components/DispatchLeafletMap";
import { useApp } from "@/components/AppProviders";
import { claimRescueTicket, fetchSheltersInventory, fetchTickets } from "@/lib/api";
import type { RescueTicket, Shelter } from "@/lib/types";

export default function LiveDispatchMapPage() {
  const { showToast } = useApp();
  const [tickets, setTickets] = useState<RescueTicket[]>([]);
  const [shelters, setShelters] = useState<Shelter[]>([]);
  const [vetOnly, setVetOnly] = useState(false);

  const loadData = async (vetFilter: boolean) => {
    try {
      const [tList, sList] = await Promise.all([
        fetchTickets({ needsVet: vetFilter ? true : undefined }),
        fetchSheltersInventory(),
      ]);
      setTickets(tList);
      setShelters(sList);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load dispatch data");
    }
  };

  useEffect(() => {
    loadData(vetOnly);
  }, [vetOnly]);

  const handleClaim = async (ticketId: string) => {
    try {
      const updated = await claimRescueTicket(ticketId);
      setTickets((prev) => prev.map((t) => (t.ticketId === ticketId ? updated : t)));
      showToast(
        `Claimed ${ticketId} · Exact GPS unlocked (${updated.exactLat}, ${updated.exactLng})`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Claim conflict");
    }
  };

  const openCount = tickets.filter((t) => t.status === "OPEN").length;
  const vetCount = tickets.filter((t) => t.needsVet).length;

  return (
    <AppShell>
      {/* Top Bento: Editorial Summary + 3D Geohash Spatial Radar */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 p-8 rounded-3xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-[0_2px_6px_0_rgba(30,26,23,0.05)] flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-4">
            <h1 className="font-display text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              Live neighborhood dispatch ledger.
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose text-pretty">
              Inspect active cold-weather stray tickets, shelter deficits, and committed supply bundles. Exact street pins stay masked behind geohash5 zones until claimed.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
            <div className="p-3.5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container">
              <span className="block font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                OPEN TICKETS
              </span>
              <span className="block font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {openCount}
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container">
              <span className="block font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                VET TRIAGE
              </span>
              <span className="block font-headline text-headline-lg text-error tabular-nums">
                {vetCount}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <ThreeStage
            kind="radar"
            badgeText="3D GEOHASH5 SPATIAL RADAR"
            bottomLabel="FUZZED NEIGHBORHOOD ZONES (±250M)"
            footerLeft="GET /TICKETS · GEOHASHINDEX"
          />
        </div>
      </section>

      {/* Interactive Leaflet.js OpenStreetMap */}
      <section className="p-6 rounded-3xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary">
              LEAFLET.JS · OPENSTREETMAP
            </span>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Spatial Dispatch Map
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setVetOnly((v) => !v)}
              aria-pressed={vetOnly}
              className={
                vetOnly
                  ? "px-4 py-1.5 rounded-full bg-error text-on-error font-mono text-label-sm cursor-pointer"
                  : "px-4 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm text-light-on-surface dark:text-dark-on-surface cursor-pointer"
              }
            >
              {vetOnly ? "Vet Filter: ON" : "Vet Filter: OFF"}
            </button>
          </div>
        </div>

        <DispatchLeafletMap tickets={tickets} shelters={shelters} />
      </section>

      {/* Active Rescue Tickets Ledger Table */}
      <section className="p-6 sm:p-8 rounded-3xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Active Rescue Tickets
          </h2>
          <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {tickets.length} RECORDS
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th className="py-3 pr-4">Ticket</th>
                <th className="py-3 pr-4">Severity</th>
                <th className="py-3 pr-4">Landmark &amp; Zone</th>
                <th className="py-3 pr-4">Coordinates</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {tickets.map((t) => (
                <tr key={t.ticketId} className="font-body text-body-md">
                  <td className="py-3.5 pr-4 font-mono text-label-sm text-light-on-surface dark:text-dark-on-surface">
                    {t.ticketId}
                  </td>
                  <td className="py-3.5 pr-4">
                    <span
                      className={
                        t.severity === "INJURY_CRITICAL"
                          ? "px-2.5 py-0.5 rounded-full bg-error/15 text-error font-mono text-label-sm"
                          : "px-2.5 py-0.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container font-mono text-label-sm text-light-primary dark:text-dark-primary"
                      }
                    >
                      {t.severity}
                    </span>
                  </td>
                  <td className="py-3.5 pr-4">
                    <div className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {t.landmark}
                    </div>
                    <div className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {t.geohash5} {t.needsVet ? "· VET" : ""}
                    </div>
                  </td>
                  <td className="py-3.5 pr-4 font-mono text-label-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {t.locationPrecision === "EXACT"
                      ? `${t.exactLat}, ${t.exactLng} (EXACT)`
                      : `${t.approxLat}, ${t.approxLng} (±250m)`}
                  </td>
                  <td className="py-3.5 pr-4 font-mono text-label-sm">
                    {t.status}
                  </td>
                  <td className="py-3.5 text-right">
                    {t.status === "OPEN" ? (
                      <button
                        type="button"
                        onClick={() => handleClaim(t.ticketId)}
                        className="px-3.5 py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
                      >
                        Claim Lease
                      </button>
                    ) : (
                      <span className="font-mono text-label-sm text-success">
                        {t.status}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
}

