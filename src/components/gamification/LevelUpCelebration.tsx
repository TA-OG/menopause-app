"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { levelUpMoment } from "@/lib/level-up";

/**
 * The level-up moment: one calm, celebratory screen she dismisses herself.
 *
 * Decisions worth keeping:
 *   - It is a real dialog (role, aria-modal, focus moved in, Escape closes,
 *     focus returned) — not a toast — because it is the one reward worth
 *     stopping for, and levels are rare by construction (40·(n−1)² XP).
 *   - No timer. It never disappears under her; she taps "Keep going".
 *   - The confetti is decorative (aria-hidden) and removed under
 *     prefers-reduced-motion; the message is the same either way.
 *   - Positions are fixed, not Math.random(): no hydration mismatch, and the
 *     same celebration every time, which is also what makes it testable.
 *   - It restates that a check-in pays the same on a hard day: the reward is
 *     for showing up, and she should never feel the number rewards feeling well.
 */

const COLOURS = [
  "#fcd34d",
  "#f37ec5",
  "#c653a0",
  "#fde68a",
  "#f9b0de",
  "#a63d82",
];
const PIECES = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: ((i * 53) % 18) / 10,
  dur: 2.6 + ((i * 29) % 12) / 10,
  drift: ((i % 5) - 2) * 18,
  spin: 360 + ((i * 71) % 5) * 90,
  colour: COLOURS[i % COLOURS.length],
  size: 6 + (i % 3) * 3,
}));

export default function LevelUpCelebration({
  level,
  onClose,
}: {
  level: number;
  onClose: () => void;
}) {
  const t = useTranslations("Gamification");
  const moment = levelUpMoment(level);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    buttonRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-brand-950/70 px-6"
      onClick={onClose}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {PIECES.map((p, i) => (
          <span
            key={i}
            className="am-confetti absolute top-0 block rounded-sm"
            style={
              {
                left: `${p.left}%`,
                width: p.size,
                height: p.size * 1.6,
                backgroundColor: p.colour,
                "--am-delay": `${p.delay}s`,
                "--am-dur": `${p.dur}s`,
                "--am-drift": `${p.drift}px`,
                "--am-spin": `${p.spin}deg`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="levelup-title"
        onClick={(e) => e.stopPropagation()}
        className="am-pop relative w-full max-w-sm overflow-hidden rounded-3xl bg-white text-center shadow-2xl"
      >
        <div
          aria-hidden="true"
          className="bg-gradient-to-br from-brand-600 via-blush-500 to-amber-300 pb-6 pt-8 text-7xl"
        >
          <span className="am-twinkle inline-block">
            {moment.titleChanged ? "🌸" : "🎉"}
          </span>
        </div>
        <div className="p-7 pt-5">
          <h2 id="levelup-title" className="text-2xl font-bold text-brand-900">
            {t("levelUp.heading", { level: moment.level })}
          </h2>
          <p className="mt-2 text-base text-gray-700">
            {moment.titleChanged
              ? t("levelUp.newTitle", { title: t(`titles.${moment.title}`) })
              : t("levelUp.body")}
          </p>
          <p className="mt-3 text-sm text-gray-500">{t("howFeelings")}</p>
          <button
            ref={buttonRef}
            type="button"
            onClick={onClose}
            className="mt-6 min-h-11 w-full rounded-xl bg-gradient-to-r from-brand-700 to-brand-600 px-4 py-3 text-base font-semibold text-white shadow-md transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2"
          >
            {t("levelUp.cta")}
          </button>
        </div>
      </div>
    </div>
  );
}
