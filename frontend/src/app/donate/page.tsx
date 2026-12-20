"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ThreeStage } from "@/components/ThreeStage";
import { useApp } from "@/components/AppProviders";
import { commitAllocations, recommendAllocations } from "@/lib/api";
import type { AllocationRecommendation, ItemType } from "@/lib/types";

const SUPPLY_OPTIONS: { itemType: ItemType; label: string; unit: string; max: number }[] = [
  { itemType: "ITEM#KIBBLE_KG", label: "Dry Kibble", unit: "kg", max: 200 },
  { itemType: "ITEM#BLANKET", label: "Winter Blankets", unit: "units", max: 80 },
  { itemType: "ITEM#JUTE_COAT", label: "Jute Coats", unit: "units", max: 80 },
  { itemType: "ITEM#FIRST_AID", label: "Sealed First-Aid Kits", unit: "kits", max: 40 },
];

export default function DonateAllocationPage() {
  const { showToast } = useApp();
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [quantity, setQuantity] = useState(120);
  const [allocations, setAllocations] = useState<AllocationRecommendation[]>([]);
  const [committing, setCommitting] = useState(false);

  const currentSupply = SUPPLY_OPTIONS[selectedIdx];

  useEffect(() => {
    recommendAllocations({
      itemType: currentSupply.itemType,
      quantity,
      lat: 37.781,
      lng: -122.412,
      radiusKm: 15,
    })
      .then((res) => setAllocations(res.allocations))
      .catch(() => setAllocations([]));
  }, [currentSupply.itemType, quantity]);

  const handleCommit = async () => {
    if (allocations.length === 0) {
      showToast("No eligible shelter deficits within 15 km.");
      return;
    }
    setCommitting(true);
    try {
      const idempotencyKey = `pledge-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const res = await commitAllocations({ idempotencyKey, allocations });
      showToast(
        `TransactWriteCommand committed · ${res.bundles.length} DispatchBundle(s) created.`
      );
      const updated = await recommendAllocations({
        itemType: currentSupply.itemType,
        quantity,
        lat: 37.781,
        lng: -122.412,
        radiusKm: 15,
      });
      setAllocations(updated.allocations);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Commit failed");
    } finally {
      setCommitting(false);
    }
  };

  const barHeights: [number, number, number] = [
    Math.max(0.25, ((allocations[0]?.allocatedQty || 0) / Math.max(1, quantity)) * 2.2),
    Math.max(0.25, ((allocations[1]?.allocatedQty || 0) / Math.max(1, quantity)) * 2.2),
    Math.max(0.25, ((allocations[2]?.allocatedQty || 0) / Math.max(1, quantity)) * 2.2),
  ];

  return (
    <AppShell>
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Weighted Allocation Calculator */}
        <div className="lg:col-span-6 p-8 rounded-3xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-[0_2px_6px_0_rgba(30,26,23,0.05)] flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-3">
            <span className="self-start px-3 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm text-light-primary dark:text-dark-primary">
              WEIGHTED ALLOCATION ENGINE
            </span>
            <h1 className="font-display text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              Pledge winter supplies.
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Medical supplies are restricted to verified shelter wishlists. Priority scoring routes stock to the highest-urgency deficits within 15 km.
            </p>
          </div>

          {/* Item Selector */}
          <div className="grid grid-cols-2 gap-2.5">
            {SUPPLY_OPTIONS.map((opt, idx) => {
              const on = idx === selectedIdx;
              return (
                <button
                  key={opt.itemType}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setSelectedIdx(idx);
                    if (quantity > opt.max) setQuantity(opt.max);
                  }}
                  className={
                    on
                      ? "p-3 rounded-2xl border text-left cursor-pointer bg-light-surface-container-low dark:bg-dark-surface-container border-light-primary dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface"
                      : "p-3 rounded-2xl border text-left cursor-pointer bg-transparent border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  }
                >
                  <span className="block font-title text-title-md">{opt.label}</span>
                  <span className="block font-mono text-label-sm">{opt.itemType}</span>
                </button>
              );
            })}
          </div>

          {/* Quantity Slider */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="donate-range"
                className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
              >
                Pledge Quantity ({currentSupply.label})
              </label>
              <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary tabular-nums">
                {quantity} {currentSupply.unit}
              </span>
            </div>
            <input
              id="donate-range"
              type="range"
              min={5}
              max={currentSupply.max}
              step={5}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="w-full accent-light-primary dark:accent-dark-primary cursor-pointer"
            />
          </div>

          {/* Split Preview */}
          <div className="flex flex-col gap-2.5">
            {allocations.length === 0 ? (
              <div className="p-3.5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                All shelter deficits for {currentSupply.label} are currently fulfilled.
              </div>
            ) : (
              allocations.map((alloc) => (
                <div
                  key={alloc.shelterId}
                  className="p-3.5 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-between"
                >
                  <div>
                    <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {alloc.shelterName}
                    </span>
                    <span className="block font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {alloc.urgency} · {alloc.distanceKm} km · SCORE {alloc.score}
                    </span>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-high font-mono text-label-sm tabular-nums">
                    {alloc.allocatedQty} {currentSupply.unit}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
            <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              IDEMPOTENCY KEY READY
            </span>
            <button
              type="button"
              disabled={committing || allocations.length === 0}
              onClick={handleCommit}
              className="px-6 py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container font-label text-label-lg shadow-[0_2px_4px_0_rgba(30,26,23,0.16)] cursor-pointer disabled:opacity-60"
            >
              {committing ? "Committing..." : "Commit Dispatch Bundle →"}
            </button>
          </div>
        </div>

        {/* Right 3D Bundle Split Visualizer */}
        <div className="lg:col-span-6">
          <ThreeStage
            kind="donate"
            badgeText="3D BUNDLE SPLIT VISUALIZER"
            bottomLabel="SCORE = 0.50·U + 0.35·D − 0.15·DIST"
            footerLeft="3 VERIFIED SHELTERS WITHIN 15 KM"
            barHeights={barHeights}
          />
        </div>
      </section>
    </AppShell>
  );
}

