"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ThreeStage } from "@/components/ThreeStage";
import { useApp } from "@/components/AppProviders";
import { fetchSheltersInventory, updateShelterStock } from "@/lib/api";
import type { ItemType, Shelter, UrgencyLevel } from "@/lib/types";

const ITEM_LABELS: Record<ItemType, string> = {
  "ITEM#BLANKET": "Winter Blankets",
  "ITEM#JUTE_COAT": "Jute Coats",
  "ITEM#KIBBLE_KG": "Dry Kibble (kg)",
  "ITEM#FIRST_AID": "Sealed First-Aid Kits",
};

export default function ShelterStockPage() {
  const { showToast } = useApp();
  const [shelters, setShelters] = useState<Shelter[]>([]);
  const [selectedShelterId, setSelectedShelterId] = useState("hearthstone-haven");

  useEffect(() => {
    fetchSheltersInventory()
      .then((data) => {
        setShelters(data);
        if (data.length > 0) setSelectedShelterId(data[0].shelterId);
      })
      .catch(() => {});
  }, []);

  const currentShelter = shelters.find((s) => s.shelterId === selectedShelterId);

  const adjustDeficit = async (itemType: ItemType, delta: number) => {
    if (!currentShelter) return;
    const item = currentShelter.items.find((i) => i.itemType === itemType);
    if (!item) return;
    const nextNeeded = Math.max(0, item.neededQty + delta);
    await updateShelterStock(currentShelter.shelterId, {
      itemType,
      neededQty: nextNeeded,
    });
    setShelters((prev) =>
      prev.map((s) =>
        s.shelterId === currentShelter.shelterId
          ? {
              ...s,
              items: s.items.map((i) =>
                i.itemType === itemType ? { ...i, neededQty: nextNeeded } : i
              ),
            }
          : s
      )
    );
  };

  const escalateUrgency = async (itemType: ItemType, urgency: UrgencyLevel) => {
    if (!currentShelter) return;
    await updateShelterStock(currentShelter.shelterId, { itemType, urgency });
    setShelters((prev) =>
      prev.map((s) =>
        s.shelterId === currentShelter.shelterId
          ? {
              ...s,
              items: s.items.map((i) =>
                i.itemType === itemType ? { ...i, urgency } : i
              ),
            }
          : s
      )
    );
    showToast(
      `${itemType} escalated to ${urgency} · DynamoDB Stream detour check triggered.`
    );
  };

  return (
    <AppShell>
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Shelter Stock Ledger */}
        <div className="lg:col-span-6 p-8 rounded-3xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-[0_2px_6px_0_rgba(30,26,23,0.05)] flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary">
                SHELTER INVENTORY LEDGER
              </span>
              <select
                aria-label="Select shelter"
                value={selectedShelterId}
                onChange={(e) => setSelectedShelterId(e.target.value)}
                className="px-3 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm"
              >
                {shelters.map((s) => (
                  <option key={s.shelterId} value={s.shelterId}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <h1 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              {currentShelter?.name || "Shelter Stock Console"}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Adjust itemized winter deficits or escalate urgency to CRITICAL to emit a DynamoDB Stream detour alert.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {(currentShelter?.items || []).map((item) => {
              const step = item.itemType === "ITEM#KIBBLE_KG" ? 10 : 2;
              return (
                <div
                  key={item.itemType}
                  className="p-4 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-between gap-3"
                >
                  <div>
                    <span
                      className={
                        item.urgency === "CRITICAL"
                          ? "font-mono text-label-sm text-error"
                          : item.urgency === "HIGH"
                            ? "font-mono text-label-sm text-light-primary dark:text-dark-primary"
                            : "font-mono text-label-sm text-success"
                      }
                    >
                      {item.itemType} · {item.urgency}
                    </span>
                    <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {ITEM_LABELS[item.itemType]} · Deficit:{" "}
                      <span className="font-mono tabular-nums">{item.neededQty}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => adjustDeficit(item.itemType, -step)}
                      className="w-8 h-8 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-mono cursor-pointer"
                    >
                      -
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustDeficit(item.itemType, step)}
                      className="w-8 h-8 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-mono cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
            <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              HUB: {currentShelter?.geohash5?.toUpperCase() || "9Q8YY"} · VERIFIED
            </span>
            <button
              type="button"
              onClick={() => escalateUrgency("ITEM#BLANKET", "CRITICAL")}
              className="px-5 py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg cursor-pointer"
            >
              Escalate Urgency →
            </button>
          </div>
        </div>

        {/* Right 3D Shelter Stock Stack */}
        <div className="lg:col-span-6">
          <ThreeStage
            kind="shelter"
            badgeText="3D INVENTORY DEFICIT CUBES"
            bottomLabel="NEW_AND_OLD_IMAGES STREAM"
            footerLeft="MEDICAL SUPPLIES RESTRICTED TO VERIFIED WISHLIST"
          />
        </div>
      </section>
    </AppShell>
  );
}

