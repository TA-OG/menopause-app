"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  CATEGORY_STYLES,
  XP_CATEGORIES,
  type XpCategory,
} from "@/lib/gamification";
import { announceReward } from "@/lib/reward-bus";

export interface TrackerItem {
  id: string;
  title: string;
}

interface Props {
  /** HER calendar day, resolved on the server so the page and the saves agree. */
  today: string;
  groups: Record<XpCategory, TrackerItem[]>;
  initialDone: string[];
  /** Her running totals: Nutras (diet), Vitality points (lifestyle), Aura points (mindset). */
  points: Record<XpCategory, number>;
}

/**
 * The daily plan / diet tracker: tick off the plan cards she actually did.
 *
 * Colour-coded by category to match the plan tabs, but never by colour alone:
 * every group has a text heading and an emoji.
 *
 * Optimistic: the box flips at once and rolls back with a message if the save
 * fails, so a flaky connection never silently loses a tick.
 */
export default function PlanTracker({
  today,
  groups,
  initialDone,
  points,
}: Props) {
  const t = useTranslations("Gamification");
  const [done, setDone] = useState<Set<string>>(() => new Set(initialDone));
  const [pending, setPending] = useState<Set<string>>(new Set());
  const [error, setError] = useState("");

  const total = XP_CATEGORIES.reduce((n, c) => n + groups[c].length, 0);
  const doneCount = XP_CATEGORIES.reduce(
    (n, c) => n + groups[c].filter((item) => done.has(item.id)).length,
    0,
  );

  async function toggle(category: XpCategory, item: TrackerItem) {
    if (pending.has(item.id)) return;
    const next = !done.has(item.id);
    setError("");
    setPending((p) => new Set(p).add(item.id));
    setDone((d) => {
      const copy = new Set(d);
      if (next) copy.add(item.id);
      else copy.delete(item.id);
      return copy;
    });

    try {
      const res = await fetch("/api/gamification/plan-tick", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recId: item.id,
          category,
          localDate: today,
          done: next,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const { data } = await res.json();
      if (next) announceReward(data?.reward);
    } catch {
      setDone((d) => {
        const copy = new Set(d);
        if (next) copy.delete(item.id);
        else copy.add(item.id);
        return copy;
      });
      setError(t("trackerError"));
    } finally {
      setPending((p) => {
        const copy = new Set(p);
        copy.delete(item.id);
        return copy;
      });
    }
  }

  if (total === 0) {
    return (
      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <h2 className="font-bold text-brand-900">{t("trackerTitle")}</h2>
        <p className="mt-2 text-base text-gray-600">{t("trackerEmpty")}</p>
      </section>
    );
  }

  return (
    <section aria-labelledby="tracker-heading" className="space-y-4">
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="tracker-heading" className="font-bold text-brand-900">
            {t("trackerTitle")}
          </h2>
          <p className="text-sm font-medium text-brand-700">
            {t("trackerDone", { done: doneCount, total })}
          </p>
        </div>
        <p className="mt-1 text-sm text-gray-600">{t("trackerSubtitle")}</p>
      </div>

      {XP_CATEGORIES.filter((c) => groups[c].length > 0).map((category) => {
        const style = CATEGORY_STYLES[category];
        return (
          <div
            key={category}
            className={`rounded-2xl border bg-white p-4 shadow-sm ${style.ring}`}
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${style.chip}`}
              >
                <span aria-hidden="true">{style.emoji}</span>
                {t(`categories.${category}`)}
              </h3>
              <p className={`text-sm font-semibold tabular-nums ${style.text}`}>
                {t(`pointsCount.${category}`, { count: points[category] })}
              </p>
            </div>
            <ul className="space-y-2">
              {groups[category].map((item) => {
                const checked = done.has(item.id);
                return (
                  <li key={item.id}>
                    <label
                      className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-xl p-2 transition-colors ${
                        checked ? style.soft : "hover:bg-gray-50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={pending.has(item.id)}
                        onChange={() => toggle(category, item)}
                        aria-label={t("tickAria", { title: item.title })}
                        className="mt-0.5 h-6 w-6 flex-shrink-0 accent-brand-600"
                      />
                      <span
                        className={`text-base leading-snug ${
                          checked
                            ? "text-gray-500 line-through"
                            : "text-gray-900"
                        }`}
                      >
                        {item.title}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}

      {error && (
        <p role="alert" className="text-sm font-medium text-blush-700">
          {error}
        </p>
      )}
      <p className="text-sm text-gray-600">{t("fullCircleHint")}</p>
      <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
        <span aria-hidden="true">💊 </span>
        {t("supplementNote")}
      </p>
    </section>
  );
}
