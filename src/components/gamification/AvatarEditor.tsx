"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import Avatar from "./Avatar";
import {
  ACCESSORIES,
  HAIR_COLORS,
  HAIR_HEX,
  HAIR_STYLES,
  OUTFITS,
  OUTFIT_HEX,
  SKIN_HEX,
  SKIN_TONES,
  type AvatarConfig,
} from "@/lib/avatar";

interface Props {
  initial: AvatarConfig;
  level: number;
  totalXp: number;
  starsEarned: number;
}

type Field = keyof AvatarConfig;

/**
 * Dress her avatar. A live preview sits above the choices; nothing is saved
 * until she presses Save.
 *
 * Every choice is a radio button with a text label (colour is never the only
 * cue), at least 44px square.
 */
export default function AvatarEditor({
  initial,
  level,
  totalXp,
  starsEarned,
}: Props) {
  const t = useTranslations("Gamification");
  const [config, setConfig] = useState<AvatarConfig>(initial);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );

  const alt = t("avatar.alt", { level, stars: starsEarned });

  function choose<F extends Field>(field: F, value: AvatarConfig[F]) {
    setConfig((c) => ({ ...c, [field]: value }));
    setState("idle");
  }

  async function save() {
    setState("saving");
    try {
      const res = await fetch("/api/gamification/avatar", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      if (!res.ok) throw new Error(String(res.status));
      setState("saved");
      // Server-rendered avatars elsewhere (dashboard, progress header) need the
      // new look: a full navigation, not router.refresh() — see the check-in
      // page for why the client router cache cannot be trusted here.
      window.location.assign("/progress");
    } catch {
      setState("error");
    }
  }

  // A plain function, not a component: a component defined inside render would
  // remount on every choice and drop keyboard focus from the radio just pressed.
  function renderGroup<F extends Field>(
    field: F,
    values: readonly AvatarConfig[F][],
    swatch?: Record<string, string>,
  ) {
    return (
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold text-gray-800">
          {t(`avatar.groups.${String(field)}`)}
        </legend>
        <div className="flex flex-wrap gap-2">
          {values.map((value) => {
            const selected = config[field] === value;
            const name = t(`avatar.options.${String(field)}.${String(value)}`);
            return (
              <label
                key={value}
                className={`flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium ${
                  selected
                    ? "border-brand-600 bg-brand-50 text-brand-900 ring-2 ring-brand-300"
                    : "border-gray-300 bg-white text-gray-700"
                }`}
              >
                <input
                  type="radio"
                  name={field}
                  value={value}
                  checked={selected}
                  onChange={() => choose(field, value)}
                  className="sr-only"
                />
                {swatch && (
                  <span
                    aria-hidden="true"
                    className="h-5 w-5 rounded-full border border-black/10"
                    style={{ backgroundColor: swatch[value as string] }}
                  />
                )}
                <span>{name}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex justify-center">
        <Avatar
          config={config}
          level={level}
          totalXp={totalXp}
          starsEarned={starsEarned}
          label={alt}
          size={180}
        />
      </div>

      {renderGroup("skin", SKIN_TONES, SKIN_HEX)}
      {renderGroup("hairStyle", HAIR_STYLES)}
      {renderGroup("hairColor", HAIR_COLORS, HAIR_HEX)}
      {renderGroup("outfit", OUTFITS, OUTFIT_HEX)}
      {renderGroup("accessory", ACCESSORIES)}

      <p className="text-sm text-gray-600">{t("avatar.growHelp")}</p>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={state === "saving"}
          className="min-h-11 rounded-xl bg-brand-900 px-5 text-base font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
        >
          {t("avatar.save")}
        </button>
        {state === "error" && (
          <p role="alert" className="text-sm font-medium text-blush-700">
            {t("lbErrors.generic")}
          </p>
        )}
      </div>
    </div>
  );
}
