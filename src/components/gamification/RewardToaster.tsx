"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { CATEGORY_STYLES } from "@/lib/gamification";
import LevelUpCelebration from "./LevelUpCelebration";
import {
  REWARD_EVENT,
  clearPendingReward,
  takePendingReward,
  type RewardPayload,
} from "@/lib/reward-bus";

interface Toast {
  id: number;
  text: string;
  emoji: string;
}

const VISIBLE_MS = 4500;

/**
 * Celebrates what she just earned. Mounted once in the app layout, so it works
 * on whichever page the reward lands on — including the page AFTER a save that
 * navigates (the check-in), via the sessionStorage hand-off in reward-bus.
 *
 * Polite live region, not an alert: a reward must never interrupt a screen
 * reader mid-sentence on a health form.
 */
export default function RewardToaster() {
  const t = useTranslations("Gamification");
  const [toasts, setToasts] = useState<Toast[]>([]);
  // A level-up is the one reward that gets a screen of its own, not a toast.
  const [celebrateLevel, setCelebrateLevel] = useState<number | null>(null);
  const closeCelebration = useCallback(() => setCelebrateLevel(null), []);
  const nextId = useRef(1);

  const show = useCallback(
    (reward: RewardPayload) => {
      const items: { text: string; emoji: string }[] = [];

      // Plan ticks pay in their own currency (Nutras, Vitality, Aura); every
      // other award, and anything left over, is plain XP.
      let tickXp = 0;
      for (const event of reward.events ?? []) {
        if (event.action === "plan_tick" && event.category) {
          tickXp += event.xp;
          items.push({
            emoji: CATEGORY_STYLES[event.category].emoji,
            text: t(`toast.points.${event.category}`, { xp: event.xp }),
          });
        }
      }
      const otherXp = reward.gained - tickXp;
      if (otherXp > 0)
        items.push({ emoji: "✨", text: t("toast.xp", { xp: otherXp }) });
      if (reward.restDayUsed)
        items.push({ emoji: "🛌", text: t("toast.restDay") });
      for (const days of reward.milestones) {
        items.push({ emoji: "🔥", text: t("toast.milestone", { days }) });
      }
      for (const id of reward.completedChallenges) {
        items.push({
          emoji: "🏅",
          text: t("toast.challenge", { title: t(`challenges.${id}.title`) }),
        });
      }
      for (const badge of reward.newBadges) {
        items.push({
          emoji: "🎖️",
          text: t("toast.badge", {
            badge: t(`badgeNames.${badge.key}`),
            tier: t(`tiers.${badge.tier}`),
          }),
        });
      }
      if (reward.leveledUp) setCelebrateLevel(reward.level);

      const created = items.map((item) => ({ id: nextId.current++, ...item }));
      if (created.length === 0) return;
      setToasts((current) => [...current, ...created].slice(-4));
      for (const toast of created) {
        window.setTimeout(
          () =>
            setToasts((current) => current.filter((c) => c.id !== toast.id)),
          VISIBLE_MS,
        );
      }
    },
    [t],
  );

  useEffect(() => {
    const parked = takePendingReward();
    if (parked) show(parked);

    const onReward = (event: Event) => {
      show((event as CustomEvent<RewardPayload>).detail);
      // Shown live; drop the parked copy so the NEXT page does not repeat it.
      clearPendingReward();
    };
    window.addEventListener(REWARD_EVENT, onReward);
    return () => window.removeEventListener(REWARD_EVENT, onReward);
  }, [show]);

  return (
    <>
      {celebrateLevel !== null && (
        <LevelUpCelebration level={celebrateLevel} onClose={closeCelebration} />
      )}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-16 z-[60] flex flex-col items-center gap-2 px-4"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto flex max-w-sm items-center gap-2 rounded-2xl border border-brand-200 bg-white px-4 py-2.5 text-sm font-semibold text-brand-900 shadow-lg"
          >
            <span aria-hidden="true" className="text-lg">
              {toast.emoji}
            </span>
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() =>
                setToasts((current) => current.filter((c) => c.id !== toast.id))
              }
              aria-label={t("toast.dismiss")}
              className="-mr-2 ml-1 flex h-8 w-8 items-center justify-center rounded-full text-gray-400 hover:text-gray-700"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
