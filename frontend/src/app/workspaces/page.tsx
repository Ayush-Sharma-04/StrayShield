"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { ThreeStage } from "@/components/ThreeStage";

type WorkspaceKey = "citizen" | "volunteer" | "vet" | "shelter";

const WORKSPACES: {
  key: WorkspaceKey;
  title: string;
  routeHint: string;
  icon: string;
  group: string;
  emblemLabel: string;
  authNote: string;
  eyebrow: string;
  heading: string;
  description: string;
  cards: { api: string; title: string; desc: string; href: string; cta: string }[];
}[] = [
  {
    key: "citizen",
    title: "Citizen & Donor",
    routeHint: "/report · /donate",
    icon: "volunteer_activism",
    group: "GROUP: CITIZEN",
    emblemLabel: "EMBLEM: WARM PLEDGE",
    authNote: "JWT GROUP: CITIZEN · S3 PRESIGN & ALLOCATION",
    eyebrow: "CITIZEN & DONOR WORKSPACE",
    heading: "Log cold-weather alerts & pledge winter stock",
    description:
      "Submit fuzzed stray reports with direct S3 presigned photos or pledge kibble and blankets to shelters within 15 km.",
    cards: [
      {
        api: "POST /TICKETS",
        title: "Report Stray Ticket",
        desc: "Severity tag + S3 photo upload with automatic geohash5 masking.",
        href: "/report",
        cta: "Open /report",
      },
      {
        api: "POST /ALLOCATIONS/COMMIT",
        title: "Smart Allocation UI",
        desc: "Priority-weighted split across nearby shelters with TransactWriteCommand.",
        href: "/donate",
        cta: "Open /donate",
      },
    ],
  },
  {
    key: "volunteer",
    title: "Field Volunteer",
    routeHint: "/responder",
    icon: "explore",
    group: "GROUP: VOLUNTEER",
    emblemLabel: "EMBLEM: ROUTE COMPASS",
    authNote: "JWT GROUP: VOLUNTEER · 30M LEASE LOCKS",
    eyebrow: "FIELD VOLUNTEER WORKSPACE",
    heading: "Claim 30-minute rescue leases & supply bundles",
    description:
      "Execute atomic claims on open tickets to unlock exact coordinates, and respond to mid-route detour proposals.",
    cards: [
      {
        api: "POST /TICKETS/{ID}/CLAIM",
        title: "Responder Console",
        desc: "Claim tickets, view exact GPS, and accept or decline DynamoDB Stream detours.",
        href: "/responder",
        cta: "Open /responder",
      },
      {
        api: "GET /TICKETS",
        title: "Live Dispatch Map",
        desc: "Inspect fuzzed neighborhood zones and active shelter deficits.",
        href: "/map",
        cta: "Open /map",
      },
    ],
  },
  {
    key: "vet",
    title: "Verified Vet",
    routeHint: "/responder?vet=true",
    icon: "medical_services",
    group: "GROUP: VET",
    emblemLabel: "EMBLEM: MEDICAL TRIAGE",
    authNote: "JWT GROUP: VET · PRE-SIGN-UP LICENSE VERIFIED",
    eyebrow: "VERIFIED VETERINARIAN WORKSPACE",
    heading: "Triage INJURY_CRITICAL emergencies by radius",
    description:
      "Filter active medical cases requiring veterinary attention, claim critical tickets, and record treatment status.",
    cards: [
      {
        api: "GET /TICKETS?NEEDS_VET=TRUE",
        title: "Vet Triage Queue",
        desc: "Focus exclusively on critical cold-weather injuries and medical dispatches.",
        href: "/responder",
        cta: "Open Vet Console",
      },
      {
        api: "GET /SHELTERS/INVENTORY",
        title: "Clinic First-Aid Stock",
        desc: "Monitor sealed first-aid kit deficits across verified clinics.",
        href: "/map",
        cta: "View Map",
      },
    ],
  },
  {
    key: "shelter",
    title: "Shelter Coordinator",
    routeHint: "/shelter",
    icon: "home_work",
    group: "GROUP: SHELTER",
    emblemLabel: "EMBLEM: HEARTH LEDGER",
    authNote: "JWT GROUP: SHELTER · INVENTORY STREAMS",
    eyebrow: "SHELTER COORDINATOR WORKSPACE",
    heading: "Manage winter deficits & trigger Stream detours",
    description:
      "Update itemized stock counts and escalate urgent deficits to CRITICAL to notify nearby in-transit volunteers.",
    cards: [
      {
        api: "PATCH /SHELTERS/{ID}/STOCK",
        title: "Shelter Stock Console",
        desc: "Adjust blanket, kibble, coat, and first-aid deficits with live Streams.",
        href: "/shelter",
        cta: "Open /shelter",
      },
      {
        api: "GET /SHELTERS/INVENTORY",
        title: "Public Deficit Ledger",
        desc: "Review how donor allocations are scored across the 15 km radius.",
        href: "/donate",
        cta: "Preview Allocation",
      },
    ],
  },
];

export default function WorkspacesPage() {
  const [activeKey, setActiveKey] = useState<WorkspaceKey>("shelter");
  const current = WORKSPACES.find((w) => w.key === activeKey) || WORKSPACES[3];

  return (
    <AppShell>
      {/* Top Bento: Role Switcher + Interactive 3D Role Emblem */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 p-8 rounded-3xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-[0_2px_6px_0_rgba(30,26,23,0.05)] flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm text-light-primary dark:text-dark-primary">
                COGNITO RBAC GROUPS
              </span>
              <span className="px-3 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                4 SCOPED CONSOLES
              </span>
            </div>

            <h1 className="font-display text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              Four roles, one winter grid.
            </h1>

            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose text-pretty">
              Switch Cognito role groups to inspect each workspace&apos;s 3D emblem, scoped permissions, and live operational tools.
            </p>
          </div>

          <div className="flex flex-col gap-2" role="tablist" aria-label="Role workspaces">
            {WORKSPACES.map((w, idx) => {
              const selected = w.key === activeKey;
              return (
                <button
                  key={w.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveKey(w.key)}
                  className={
                    selected
                      ? "w-full text-left p-3.5 rounded-2xl border flex items-center justify-between gap-3 cursor-pointer transition-colors bg-light-surface-container-low dark:bg-dark-surface-container border-light-primary dark:border-dark-primary"
                      : "w-full text-left p-3.5 rounded-2xl border hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container flex items-center justify-between gap-3 cursor-pointer transition-colors bg-transparent border-light-outline-variant dark:border-dark-outline-variant"
                  }
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={
                        selected
                          ? "w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
                          : "w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface"
                      }
                    >
                      <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                        {w.icon}
                      </span>
                    </span>
                    <div>
                      <span className="block font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {w.title}
                      </span>
                      <span className="block font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {w.routeHint}
                      </span>
                    </div>
                  </div>
                  <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary shrink-0">
                    [{idx + 1}]
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7">
          <ThreeStage
            kind="role"
            badgeText={current.group}
            bottomLabel={current.emblemLabel}
            footerLeft={current.authNote}
          />
        </div>
      </section>

      {/* Active Role Console Preview */}
      <section className="p-6 sm:p-8 rounded-3xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-[0_2px_6px_0_rgba(30,26,23,0.05)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 flex flex-col gap-3">
            <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary">
              {current.eyebrow}
            </span>
            <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              {current.heading}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {current.description}
            </p>
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {current.cards.map((card) => (
              <div
                key={card.title}
                className="p-5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-4"
              >
                <div>
                  <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary">
                    {card.api}
                  </span>
                  <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mt-1">
                    {card.title}
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                    {card.desc}
                  </p>
                </div>
                <Link
                  href={card.href}
                  className="self-start px-4 py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer inline-block"
                >
                  {card.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>
    </AppShell>
  );
}

