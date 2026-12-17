"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

interface Props {
  initialOptIn: boolean;
  initialNickname: string | null;
}

const KNOWN_ERRORS = [
  "format",
  "reserved",
  "taken",
  "nickname_required",
] as const;

/**
 * Join or leave the leaderboard. Opt-in only. The copy says plainly what is
 * shared (nickname and XP, nothing about health) BEFORE she can press Join —
 * the consent is the point of this control.
 */
export default function LeaderboardSettings({
  initialOptIn,
  initialNickname,
}: Props) {
  const t = useTranslations("Gamification");
  const [optIn, setOptIn] = useState(initialOptIn);
  const [nickname, setNickname] = useState(initialNickname ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(nextOptIn: boolean) {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/gamification/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          optIn: nextOptIn,
          nickname: nickname.trim() || null,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const code = (KNOWN_ERRORS as readonly string[]).includes(body?.error)
          ? body.error
          : "generic";
        setError(t(`lbErrors.${code}`));
        return;
      }
      setOptIn(nextOptIn);
      // Reload so the board reflects the change straight away. A full
      // navigation, not router.refresh(): the same router-cache caution the
      // check-in page documents.
      window.location.assign("/progress");
    } catch {
      setError(t("lbErrors.generic"));
    } finally {
      setSaving(false);
    }
  }

  if (optIn) {
    return (
      <div className="space-y-2 rounded-2xl border border-gray-100 bg-white p-4">
        <p className="text-sm text-gray-700">
          {t("lbOn", { nickname: initialNickname ?? nickname })}
        </p>
        <button
          type="button"
          disabled={saving}
          onClick={() => save(false)}
          className="min-h-11 rounded-xl border border-gray-300 px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
        >
          {t("lbLeave")}
        </button>
        {error && (
          <p role="alert" className="text-sm font-medium text-blush-700">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <form
      className="space-y-3 rounded-2xl border border-brand-200 bg-brand-50 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save(true);
      }}
    >
      <h3 className="font-semibold text-brand-900">{t("lbJoinTitle")}</h3>
      <p className="text-sm text-brand-800">{t("lbJoinBody")}</p>
      <div>
        <label
          htmlFor="lb-nickname"
          className="block text-sm font-medium text-gray-800"
        >
          {t("lbNickname")}
        </label>
        <input
          id="lb-nickname"
          type="text"
          value={nickname}
          maxLength={20}
          autoComplete="off"
          aria-describedby="lb-nickname-help"
          onChange={(e) => setNickname(e.target.value)}
          placeholder={t("lbPlaceholder")}
          className="mt-1 min-h-11 w-full rounded-xl border border-gray-300 bg-white px-3 text-base"
        />
        <p id="lb-nickname-help" className="mt-1 text-xs text-gray-600">
          {t("lbNicknameHelp")}
        </p>
      </div>
      <button
        type="submit"
        disabled={saving}
        className="min-h-11 rounded-xl bg-brand-900 px-5 text-base font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
      >
        {t("lbJoin")}
      </button>
      {error && (
        <p role="alert" className="text-sm font-medium text-blush-700">
          {error}
        </p>
      )}
    </form>
  );
}
