"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { localCalendarDate } from "@/lib/checkin-schema";
import { announceReward } from "@/lib/reward-bus";

/**
 * "I've finished this article". An honest button rather than scroll-tracking:
 * it cannot be satisfied by flicking to the bottom, and it costs nothing to
 * press twice, because the server pays once per article for life.
 */
export default function ArticleCompleteButton({ slug }: { slug: string }) {
  const t = useTranslations("Gamification");
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );

  async function complete() {
    setState("saving");
    try {
      const res = await fetch("/api/gamification/activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "article_complete",
          slug,
          localDate: localCalendarDate(),
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const { data } = await res.json();
      announceReward(data?.reward);
      setState("saved");
    } catch {
      setState("error");
    }
  }

  if (state === "saved") {
    return (
      <p className="text-sm font-medium text-emerald-800">
        ✓ {t("article.saved")}
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={complete}
        disabled={state === "saving"}
        className="min-h-11 rounded-xl border border-brand-300 bg-white px-4 text-sm font-semibold text-brand-900 hover:bg-brand-50 disabled:opacity-60"
      >
        {t("article.markRead")}
      </button>
      {state === "error" && (
        <p role="alert" className="text-sm font-medium text-blush-700">
          {t("lbErrors.generic")}
        </p>
      )}
    </div>
  );
}
