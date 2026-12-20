"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { ThreeStage } from "@/components/ThreeStage";
import { fetchSheltersInventory, fetchTickets } from "@/lib/api";

const LOOP_STEPS = [
  {
    step: "01",
    title: "Report & Fuzz",
    desc: "Citizens upload an S3 presigned photo and severity tag. Coordinates are fuzzed to ±250m geohash5 zones.",
    href: "/report",
    cta: "Open /report",
  },
  {
    step: "02",
    title: "Weighted Allocate",
    desc: "Donors pledge kibble, blankets, or sealed first-aid kits. Greedy scoring splits stock across shelters within 15 km.",
    href: "/donate",
    cta: "Open /donate",
  },
  {
    step: "03",
    title: "Atomic Claim",
    desc: "Volunteers and verified vets claim 30-minute conditional DynamoDB leases, unlocking exact coordinates.",
    href: "/responder",
    cta: "Open /responder",
  },
  {
    step: "04",
    title: "Detour & Handoff",
    desc: "DynamoDB Streams propose non-destructive mid-route detours when a shelter escalates to CRITICAL.",
    href: "/shelter",
    cta: "Open /shelter",
  },
];

const ROLES = [
  {
    badge: "CITIZEN · DONOR",
    title: "Report & Pledge",
    desc: "Log cold-exposed strays or run the Weighted Allocation Engine to split winter supplies.",
    href: "/donate",
    icon: "volunteer_activism",
  },
  {
    badge: "VOLUNTEER",
    title: "Field Responder",
    desc: "Claim 30-minute rescue leases, unlock exact street coordinates, and accept detour proposals.",
    href: "/responder",
    icon: "explore",
  },
  {
    badge: "VERIFIED VET",
    title: "Medical Triage",
    desc: "Filter active INJURY_CRITICAL tickets by radius and coordinate emergency veterinary care.",
    href: "/responder?vet=true",
    icon: "medical_services",
  },
  {
    badge: "SHELTER",
    title: "Stock Coordinator",
    desc: "Manage itemized deficits and escalate urgent winter needs to trigger Stream alerts.",
    href: "/shelter",
    icon: "home_work",
  },
];

export default function OverviewPage() {
  const [openTickets, setOpenTickets] = useState(14);
  const [vetTickets, setVetTickets] = useState(3);
  const [totalDeficit, setTotalDeficit] = useState(245);
  const [shelterCount, setShelterCount] = useState(3);

  useEffect(() => {
    Promise.all([fetchTickets(), fetchSheltersInventory()])
      .then(([tickets, shelters]) => {
        setOpenTickets(tickets.filter((t) => t.status !== "RESOLVED").length);
        setVetTickets(tickets.filter((t) => t.needsVet && t.status !== "RESOLVED").length);
        setShelterCount(shelters.length);
        const deficit = shelters.reduce(
          (acc, s) => acc + s.items.reduce((a, i) => a + i.neededQty, 0),
          0
        );
        setTotalDeficit(deficit);
      })
      .catch(() => {
        // retain initial summary values
      });
  }, []);

  return (
    <AppShell>
      {/* Sculpted Organic Bento Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Organic Editorial Container */}
        <div className="lg:col-span-6 p-8 lg:p-10 rounded-3xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-[0_2px_6px_0_rgba(30,26,23,0.05)] flex flex-col justify-between gap-8">
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm text-light-primary dark:text-dark-primary">
                WINTER RELIEF · -4°C
              </span>
              <span className="px-3 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                GEOHASH 9Q8YY
              </span>
            </div>

            <h1 className="font-display text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              Warmth in winter, coordinated in real time.
            </h1>

            <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose text-pretty">
              StrayShield connects community donors, field volunteers, shelters, and verified veterinarians with atomic claim leases, weighted supply routing, and server-side location privacy.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/donate"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container shadow-[0_2px_4px_0_rgba(30,26,23,0.16)] active:translate-y-px cursor-pointer"
              >
                <span className="font-label text-label-lg">Pledge Supplies</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
              <Link
                href="/map"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high cursor-pointer"
              >
                <span className="font-label text-label-lg">Open Dispatch Map</span>
              </Link>
            </div>
          </div>

          {/* 3-Column Live Public Telemetry */}
          <div className="grid grid-cols-3 gap-3 pt-5 border-t border-light-outline-variant dark:border-dark-outline-variant">
            <div>
              <span className="block font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                ACTIVE TICKETS
              </span>
              <span className="block font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {openTickets}
              </span>
            </div>
            <div>
              <span className="block font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                VET TRIAGE
              </span>
              <span className="block font-headline text-headline-lg text-error tabular-nums">
                {vetTickets}
              </span>
            </div>
            <div>
              <span className="block font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                SHELTER DEFICIT
              </span>
              <span className="block font-headline text-headline-lg text-light-primary dark:text-dark-primary tabular-nums">
                {totalDeficit}
              </span>
            </div>
          </div>
        </div>

        {/* Right 3D Hearth Emblem Stage */}
        <div className="lg:col-span-6">
          <ThreeStage
            kind="overview"
            badgeText="3D HEARTH DISPATCH EMBLEM"
            bottomLabel={`${shelterCount} VERIFIED SHELTERS · REAL-TIME SYNC`}
            footerLeft="SERVER-SIDE GEOHASH5 MASKING ACTIVE"
          />
        </div>
      </section>

      {/* Four-Step Rescue & Supply Loop */}
      <section className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary">
              EVENT-DRIVEN COORDINATION
            </span>
            <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-1">
              Four-step winter rescue &amp; supply loop
            </h2>
          </div>
          <Link
            href="/loop"
            className="font-label text-label-lg text-light-primary dark:text-dark-primary hover:underline inline-flex items-center gap-1"
          >
            <span>Explore Interactive Loop</span>
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              arrow_forward
            </span>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {LOOP_STEPS.map((item) => (
            <div
              key={item.step}
              className="p-6 rounded-3xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-5"
            >
              <div className="flex flex-col gap-3">
                <span className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm text-light-primary dark:text-dark-primary inline-flex items-center justify-center">
                  {item.step}
                </span>
                <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {item.title}
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {item.desc}
                </p>
              </div>
              <Link
                href={item.href}
                className="font-mono text-label-sm text-light-primary dark:text-dark-primary hover:underline"
              >
                {item.cta} →
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Role-Specific Workspaces */}
      <section className="flex flex-col gap-5">
        <div>
          <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary">
            COGNITO RBAC WORKSPACES
          </span>
          <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-1">
            Enter your operational console
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ROLES.map((role) => (
            <Link
              key={role.title}
              href={role.href}
              className="p-6 rounded-3xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors flex flex-col justify-between gap-5"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary">
                    {role.badge}
                  </span>
                  <span className="material-symbols-outlined text-[20px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {role.icon}
                  </span>
                </div>
                <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {role.title}
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {role.desc}
                </p>
              </div>
              <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface inline-flex items-center gap-1">
                <span>Launch Workspace</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  arrow_forward
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </AppShell>
  );
}

