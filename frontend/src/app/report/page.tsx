"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { ThreeStage } from "@/components/ThreeStage";
import { useApp } from "@/components/AppProviders";
import { createRescueTicket, presignPhotoUpload } from "@/lib/api";
import type { TicketSeverity } from "@/lib/types";

const ZONES = [
  { geohash: "9q8yy", lat: 37.781, lng: -122.412, label: "9q8yy · 37.781, -122.412" },
  { geohash: "9q8yz", lat: 37.794, lng: -122.403, label: "9q8yz · 37.794, -122.403" },
  { geohash: "9q8yx", lat: 37.768, lng: -122.429, label: "9q8yx · 37.768, -122.429" },
];

const SEVERITIES: TicketSeverity[] = ["COLD_EXPOSURE", "HUNGER", "INJURY_CRITICAL"];

export default function ReportStrayPage() {
  const { showToast } = useApp();
  const router = useRouter();

  const [severity, setSeverity] = useState<TicketSeverity>("COLD_EXPOSURE");
  const [landmark, setLandmark] = useState("North Pier Freight Yard");
  const [zoneIdx, setZoneIdx] = useState(0);
  const [notes, setNotes] = useState(
    "Medium-sized shepherd shivering near east gate, limping on front left paw."
  );
  const [needsVet, setNeedsVet] = useState(false);
  const [photoKey, setPhotoKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handlePresign = async () => {
    try {
      const res = await presignPhotoUpload("image/jpeg", 420_000);
      setPhotoKey(res.photoS3Key);
      showToast("S3 presigned PUT URL verified · Photo staged.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Presign failed");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const zone = ZONES[zoneIdx];
      const ticket = await createRescueTicket({
        severity,
        lat: zone.lat,
        lng: zone.lng,
        landmark,
        notes,
        needsVet,
        photoS3Key: photoKey,
      });
      showToast(`Ticket ${ticket.ticketId} created · Masked to ${ticket.geohash5}.`);
      router.push("/map");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to submit ticket");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Intake Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 p-8 rounded-3xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-[0_2px_6px_0_rgba(30,26,23,0.05)] flex flex-col gap-6"
        >
          <div className="flex flex-col gap-3">
            <h1 className="font-display text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              Report a winter stray alert.
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Exact coordinates stay masked until a verified responder claims a 30-minute lease.
            </p>
          </div>

          {/* Severity Selector */}
          <div className="flex flex-col gap-2">
            <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
              Severity Classification
            </span>
            <div
              className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
              role="radiogroup"
              aria-label="Severity classification"
            >
              {SEVERITIES.map((sev) => {
                const on = severity === sev;
                return (
                  <button
                    key={sev}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setSeverity(sev)}
                    className={
                      on
                        ? "px-3.5 py-2.5 rounded-2xl border font-mono text-label-sm cursor-pointer bg-light-surface-container-low dark:bg-dark-surface-container border-light-primary dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface"
                        : "px-3.5 py-2.5 rounded-2xl border font-mono text-label-sm cursor-pointer bg-transparent border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    }
                  >
                    {sev}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Location & Description */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="landmark-input"
                className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
              >
                Nearest Landmark
              </label>
              <input
                id="landmark-input"
                type="text"
                required
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                className="px-4 py-2.5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="zone-select"
                className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
              >
                Geohash5 Zone
              </label>
              <select
                id="zone-select"
                value={zoneIdx}
                onChange={(e) => setZoneIdx(Number(e.target.value))}
                className="px-4 py-2.5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                {ZONES.map((z, idx) => (
                  <option key={z.geohash} value={idx}>
                    {z.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="notes-input"
              className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
            >
              Condition &amp; Field Notes
            </label>
            <textarea
              id="notes-input"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="px-4 py-2.5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            />
          </div>

          {/* S3 Presigned Photo + Vet Triage Toggle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handlePresign}
              className="p-3.5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-dashed border-light-outline dark:border-dark-outline flex items-center gap-3 hover:border-light-primary cursor-pointer text-left"
            >
              <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary">
                cloud_upload
              </span>
              <div>
                <span className="block font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                  {photoKey ? "Photo Staged ✓" : "Attach S3 Photo"}
                </span>
                <span className="block font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Presigned PUT (60s TTL)
                </span>
              </div>
            </button>

            <button
              type="button"
              aria-pressed={needsVet}
              onClick={() => setNeedsVet((v) => !v)}
              className="p-3.5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2 cursor-pointer text-left"
            >
              <div>
                <span className="block font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                  Needs Vet Triage
                </span>
                <span className="block font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Notify verified vets
                </span>
              </div>
              <span
                className={
                  needsVet
                    ? "px-2.5 py-0.5 rounded-full bg-error text-on-error font-mono text-label-sm"
                    : "px-2.5 py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high font-mono text-label-sm"
                }
              >
                {needsVet ? "ON" : "OFF"}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
            <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              MASKED PUBLIC PIN: ±250M
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container font-label text-label-lg shadow-[0_2px_4px_0_rgba(30,26,23,0.16)] cursor-pointer disabled:opacity-60"
            >
              {submitting ? "Submitting..." : "Submit Rescue Ticket →"}
            </button>
          </div>
        </form>

        {/* Right 3D Geohash Privacy Pin Drop Visualizer */}
        <div className="lg:col-span-6">
          <ThreeStage
            kind="pin"
            badgeText={`SEVERITY: ${severity}`}
            bottomLabel="FUZZ DOME: ±250M ACTIVE"
            footerLeft="EXACT PIN HIDDEN UNTIL CLAIMED"
          />
        </div>
      </section>
    </AppShell>
  );
}

