"use client";

import { useEffect } from "react";
import { localCalendarDate } from "@/lib/checkin-schema";
import { TZ_COOKIE } from "@/lib/local-date";
import { announceReward } from "@/lib/reward-bus";

/**
 * Renders nothing. Once per day per device it (1) tells the server her
 * timezone, so server-rendered pages can work out HER calendar day, and
 * (2) records the daily open.
 *
 * The guard in localStorage is only to save a request; the server awards at
 * most once per day regardless, so a cleared or blocked store costs nothing.
 */
export default function DailyOpen() {
  useEffect(() => {
    const today = localCalendarDate();

    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) {
        document.cookie = `${TZ_COOKIE}=${encodeURIComponent(tz)}; path=/; max-age=31536000; samesite=lax`;
      }
    } catch {
      // No Intl timezone: server falls back to UTC.
    }

    const storageKey = `am:opened:${today}`;
    try {
      if (window.localStorage.getItem(storageKey)) return;
    } catch {
      // Storage blocked: proceed; the server de-duplicates.
    }

    void (async () => {
      try {
        const res = await fetch("/api/gamification/activity", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "daily_open", localDate: today }),
        });
        if (!res.ok) return;
        try {
          window.localStorage.setItem(storageKey, "1");
        } catch {
          // ignore
        }
        const { data } = await res.json();
        announceReward(data?.reward);
      } catch {
        // Offline or transient: try again on the next open. Never user-facing.
      }
    })();
  }, []);

  return null;
}
