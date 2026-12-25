"use client";

import { useEffect, useState } from "react";
import { doc, getDoc, increment, setDoc } from "firebase/firestore";
import { getFirebase, isFirebaseConfigured } from "@/lib/firebase";

const COLLECTION = "play_counts";
const STORAGE_KEY = "ulsome-play-counts";

function readLocalCounts(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === "number" && Number.isFinite(v) && v >= 0) {
        out[k] = Math.floor(v);
      }
    }
    return out;
  } catch {
    return {};
  }
}

function writeLocalCounts(counts: Record<string, number>) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(counts));
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

function incrementLocal(gameId: string) {
  const counts = readLocalCounts();
  counts[gameId] = (counts[gameId] ?? 0) + 1;
  writeLocalCounts(counts);
  return counts[gameId];
}

/**
 * Records a play event for a prototype.
 * Always updates localStorage immediately (so navigation is never delayed),
 * and also increments Firestore when Firebase is configured.
 */
export function recordPlay(gameId: string): void {
  incrementLocal(gameId);
  if (!isFirebaseConfigured()) return;
  try {
    const { db } = getFirebase();
    void setDoc(
      doc(db, COLLECTION, gameId),
      { count: increment(1) },
      { merge: true }
    ).catch(() => {
      // Keep local count if Firestore rules/network reject the write.
    });
  } catch {
    // Ignore initialization errors when offline.
  }
}

/**
 * Loads play counts for the given prototype IDs.
 * Uses Firestore counts when available, falling back to localStorage counts.
 */
export function usePlayCounts(gameIds: string[]): Record<string, number> {
  const idsKey = gameIds.join(",");
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    const local = readLocalCounts();
    const initial: Record<string, number> = {};
    for (const id of gameIds) {
      if (local[id] != null) initial[id] = local[id];
    }
    setCounts(initial);

    if (!isFirebaseConfigured() || gameIds.length === 0) return;

    let cancelled = false;
    (async () => {
      try {
        const { db } = getFirebase();
        const entries = await Promise.all(
          gameIds.map(async (id) => {
            try {
              const snap = await getDoc(doc(db, COLLECTION, id));
              const remote = snap.exists() ? snap.data()?.count : undefined;
              return [id, typeof remote === "number" ? remote : (local[id] ?? 0)] as const;
            } catch {
              return [id, local[id] ?? 0] as const;
            }
          })
        );
        if (cancelled) return;
        const merged: Record<string, number> = {};
        for (const [id, value] of entries) {
          merged[id] = Math.max(value, local[id] ?? 0);
        }
        setCounts(merged);
      } catch {
        // Keep local fallback counts.
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey]);

  return counts;
}
