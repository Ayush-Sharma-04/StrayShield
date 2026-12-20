"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ThreeStage } from "@/components/ThreeStage";
import { useApp } from "@/components/AppProviders";
import {
  claimRescueTicket,
  fetchBundles,
  fetchTickets,
  respondToDetour,
  updateTicketStatus,
} from "@/lib/api";
import type { DispatchBundle, RescueTicket } from "@/lib/types";

export default function ResponderConsolePage() {
  const { showToast } = useApp();
  const [tickets, setTickets] = useState<RescueTicket[]>([]);
  const [bundles, setBundles] = useState<DispatchBundle[]>([]);
  const [vetOnly, setVetOnly] = useState(false);

  useEffect(() => {
    Promise.all([fetchTickets(), fetchBundles()])
      .then(([t, b]) => {
        setTickets(t);
        setBundles(b);
      })
      .catch(() => {});
  }, []);

  const detourBundle = bundles.find((b) => b.status === "REDIRECT_PROPOSED");

  const handleDetour = async (accept: boolean) => {
    if (!detourBundle) return;
    try {
      const updated = await respondToDetour(detourBundle.bundleId, accept);
      setBundles((prev) =>
        prev.map((b) => (b.bundleId === updated.bundleId ? updated : b))
      );
      showToast(
        accept
          ? `Detour accepted · Bundle ${detourBundle.bundleId} redirected to ${detourBundle.proposedShelterName || detourBundle.proposedShelterId}.`
          : "Original route preserved."
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Detour response failed");
    }
  };

  const handleClaim = async (ticketId: string) => {
    try {
      const updated = await claimRescueTicket(ticketId);
      setTickets((prev) => prev.map((t) => (t.ticketId === ticketId ? updated : t)));
      showToast(`30m lease claimed for ${ticketId} · Exact GPS unlocked.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Claim failed");
    }
  };

  const handleResolve = async (ticketId: string) => {
    try {
      const updated = await updateTicketStatus(ticketId, "RESOLVED");
      setTickets((prev) => prev.map((t) => (t.ticketId === ticketId ? updated : t)));
      showToast(`Ticket ${ticketId} marked RESOLVED.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Status update failed");
    }
  };

  const visibleTickets = tickets.filter((t) => (vetOnly ? t.needsVet : true));

  return (
    <AppShell>
      {/* Mid-Route Detour Banner */}
      {detourBundle && (
        <section className="p-5 rounded-3xl bg-warning/15 border border-warning/40 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[24px] text-warning">
              alt_route
            </span>
            <div>
              <span className="block font-mono text-label-sm text-warning">
                REDIRECT_PROPOSED · DYNAMODB STREAM ALERT
              </span>
              <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                {detourBundle.proposedShelterName || detourBundle.proposedShelterId} escalated to CRITICAL. Redirect bundle {detourBundle.bundleId}?
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleDetour(true)}
              className="px-4 py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
            >
              Accept Detour
            </button>
            <button
              type="button"
              onClick={() => handleDetour(false)}
              className="px-4 py-2 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg cursor-pointer"
            >
              Keep Route
            </button>
          </div>
        </section>
      )}

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Responder & Vet Queue */}
        <div className="lg:col-span-6 p-8 rounded-3xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-[0_2px_6px_0_rgba(30,26,23,0.05)] flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                Responder &amp; Vet Console
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Atomic 30-minute claim leases and medical triage queue.
              </p>
            </div>
            <button
              type="button"
              aria-pressed={vetOnly}
              onClick={() => setVetOnly((v) => !v)}
              className={
                vetOnly
                  ? "px-4 py-1.5 rounded-full bg-error text-on-error font-mono text-label-sm cursor-pointer"
                  : "px-4 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm cursor-pointer"
              }
            >
              {vetOnly ? "Vet Triage: ON" : "Vet Triage: OFF"}
            </button>
          </div>

          <div className="flex flex-col gap-3">
            {visibleTickets.map((t) => (
              <div
                key={t.ticketId}
                className="p-4 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={
                      t.severity === "INJURY_CRITICAL"
                        ? "font-mono text-label-sm text-error"
                        : "font-mono text-label-sm text-light-primary dark:text-dark-primary"
                    }
                  >
                    {t.ticketId} · {t.severity} {t.needsVet ? "· VET" : ""}
                  </span>
                  <span className="font-mono text-label-sm text-success">
                    {t.status}
                  </span>
                </div>
                <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {t.landmark} — {t.notes}
                </p>
                <div className="flex items-center justify-between pt-1">
                  <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {t.locationPrecision === "EXACT"
                      ? `EXACT: ${t.exactLat}, ${t.exactLng}`
                      : `${t.geohash5} · ±250m until claimed`}
                  </span>
                  {t.status === "OPEN" ? (
                    <button
                      type="button"
                      onClick={() => handleClaim(t.ticketId)}
                      className="px-3.5 py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
                    >
                      Claim 30m Lease
                    </button>
                  ) : t.status !== "RESOLVED" ? (
                    <button
                      type="button"
                      onClick={() => handleResolve(t.ticketId)}
                      className="px-3.5 py-1.5 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg cursor-pointer"
                    >
                      Mark Resolved
                    </button>
                  ) : (
                    <span className="font-mono text-label-sm text-success">
                      RESOLVED ✓
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right 3D Field Route Beacon */}
        <div className="lg:col-span-6">
          <ThreeStage
            kind="route"
            badgeText="3D FIELD ROUTE BEACON"
            bottomLabel={`ACTIVE TICKETS: ${visibleTickets.length}`}
            footerLeft="CONDITIONAL WRITE LOCK ACTIVE"
          />
        </div>
      </section>
    </AppShell>
  );
}

