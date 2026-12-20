"use client";

import React, { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ThreeStage } from "@/components/ThreeStage";

const STAGES = [
  {
    id: "01",
    short: "Report & Fuzz",
    sub: "S3 presigned photo · geohash5 zone",
    badge: "STAGE 01 · REPORT",
    signal: "SIGNAL: GEOHASH5 FUZZ ACTIVE",
    eyebrow: "STAGE 01 · CITIZEN INTAKE",
    table: "RescueTickets",
    title: "Log stray incident with server-side coordinate fuzzing",
    body: "Citizens upload an incident photo directly to Amazon S3 via a short-lived presigned PUT URL, tag winter severity, and drop a pin. The API rounds public coordinates to ~250m and indexes the record by geohash5.",
    m1Label: "PRIVACY",
    m1Val: "±250m Fuzz",
    m2Label: "INDEX KEY",
    m2Val: "Geohash5",
    m3Label: "MEDIA TTL",
    m3Val: "60s Presign",
  },
  {
    id: "02",
    short: "Weighted Allocate",
    sub: "Greedy split across 15 km shelters",
    badge: "STAGE 02 · ALLOCATE",
    signal: "SIGNAL: WEIGHTED SCORE ENGINE",
    eyebrow: "STAGE 02 · DEMAND ROUTING",
    table: "SheltersAndStock",
    title: "Priority-weighted split across nearby shelters",
    body: "dispatch-service queries UrgencyIndex, filters shelters within 15 km, and ranks each by 0.50·U + 0.35·D - 0.15·Dist. TransactWriteCommand reserves stock and creates DispatchBundles atomically.",
    m1Label: "RADIUS",
    m1Val: "15 km Max",
    m2Label: "ATOMICITY",
    m2Val: "TransactWrite",
    m3Label: "IDEMPOTENCY",
    m3Val: "SHA-256 Key",
  },
  {
    id: "03",
    short: "Atomic Claim",
    sub: "30m conditional lease · exact pin",
    badge: "STAGE 03 · CLAIM",
    signal: "SIGNAL: CONDITIONAL LEASE LOCK",
    eyebrow: "STAGE 03 · RESPONDER LOCK",
    table: "RescueTickets",
    title: "Concurrency-safe claiming with 30-minute lease recovery",
    body: "UpdateCommand enforces status = OPEN OR leaseExpiresAt < now. Winning responders unlock exactLat, exactLng, and reporterContact; stale claims automatically recover after 1800 seconds.",
    m1Label: "LEASE TTL",
    m1Val: "1800 sec",
    m2Label: "CONFLICT",
    m2Val: "409 Guard",
    m3Label: "PRECISION",
    m3Val: "Exact GPS",
  },
  {
    id: "04",
    short: "Detour & Handoff",
    sub: "Streams alert · non-destructive redirect",
    badge: "STAGE 04 · HANDOFF",
    signal: "SIGNAL: DYNAMODB STREAM ACTIVE",
    eyebrow: "STAGE 04 · STREAM DETOURS",
    table: "DispatchBundles",
    title: "Non-destructive mid-route detour proposals via Streams",
    body: "When a shelter escalates to CRITICAL, DynamoDB Streams invokes streamProcessor.js to flag nearby IN_TRANSIT bundles with REDIRECT_PROPOSED and notify volunteers via Amazon SNS.",
    m1Label: "STREAM",
    m1Val: "NEW_AND_OLD",
    m2Label: "DETOUR RADIUS",
    m2Val: "5 km",
    m3Label: "CONSENT",
    m3Val: "Volunteer Opt-In",
  },
];

export default function RescueLoopPage() {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = STAGES[activeIdx];

  return (
    <AppShell>
      {/* Top Bento: Editorial Stage Selector + Interactive 3D Loop Diorama */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 p-8 rounded-3xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-[0_2px_6px_0_rgba(30,26,23,0.05)] flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-4">
            <h1 className="font-display text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              From street alert to warm handoff.
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose text-pretty">
              Select any stage to inspect its 3D orbital node, privacy boundary, and live DynamoDB coordination logic.
            </p>
          </div>

          <div className="flex flex-col gap-2" role="tablist" aria-label="Rescue loop stages">
            {STAGES.map((stage, idx) => {
              const selected = idx === activeIdx;
              return (
                <button
                  key={stage.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveIdx(idx)}
                  className={
                    selected
                      ? "w-full text-left p-3.5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-primary dark:border-dark-primary flex items-center justify-between gap-3 cursor-pointer transition-colors"
                      : "w-full text-left p-3.5 rounded-2xl bg-transparent border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  }
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={
                        selected
                          ? "w-8 h-8 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-mono text-label-sm inline-flex items-center justify-center shrink-0"
                          : "w-8 h-8 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-mono text-label-sm inline-flex items-center justify-center shrink-0"
                      }
                    >
                      {stage.id}
                    </span>
                    <div>
                      <span className="block font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {stage.short}
                      </span>
                      <span className="block font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {stage.sub}
                      </span>
                    </div>
                  </div>
                  <span
                    className={
                      selected
                        ? "font-mono text-label-sm text-light-primary dark:text-dark-primary shrink-0"
                        : "font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0"
                    }
                  >
                    [{idx + 1}]
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col gap-4">
          <ThreeStage
            kind="loop"
            badgeText={current.badge}
            bottomLabel={current.signal}
            footerLeft={`TABLE: ${current.table}`}
            activeIndex={activeIdx}
          />
        </div>
      </section>

      {/* Stage Deep-Dive Inspector */}
      <section className="p-7 rounded-3xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-6">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary">
              {current.eyebrow}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {current.table}
            </span>
          </div>
          <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            {current.title}
          </h2>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose text-pretty">
            {current.body}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
          <div className="p-3.5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container">
            <span className="block font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {current.m1Label}
            </span>
            <span className="block font-title text-title-md text-light-on-surface dark:text-dark-on-surface mt-1 tabular-nums">
              {current.m1Val}
            </span>
          </div>
          <div className="p-3.5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container">
            <span className="block font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {current.m2Label}
            </span>
            <span className="block font-title text-title-md text-light-on-surface dark:text-dark-on-surface mt-1 tabular-nums">
              {current.m2Val}
            </span>
          </div>
          <div className="p-3.5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container">
            <span className="block font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {current.m3Label}
            </span>
            <span className="block font-title text-title-md text-light-on-surface dark:text-dark-on-surface mt-1 tabular-nums">
              {current.m3Val}
            </span>
          </div>
        </div>
      </section>
    </AppShell>
  );
}

