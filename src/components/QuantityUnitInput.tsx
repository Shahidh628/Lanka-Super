"use client";
import { useState, useEffect } from "react";
import { subUnitLabel } from "@/utils/unit";

const BIG_LABEL: Record<string, string> = { g: "kg", ml: "L" };

type Mode = "sub" | "big";

export default function QuantityUnitInput({
  unit, min, value, onChange, disabled,
}: {
  unit: string;
  min: number;
  value: number; // always in grams/ml, regardless of which unit is currently displayed
  onChange: (gramsOrMl: number) => void;
  disabled?: boolean;
}) {
  const subLabel = subUnitLabel(unit);
  const bigLabel = BIG_LABEL[subLabel] ?? subLabel;
  const [mode, setMode] = useState<Mode>("sub");
  const [text, setText] = useState(String(value));

  // Keep the box in sync if the underlying value changes from outside (e.g. cart quantity refreshed).
  useEffect(() => {
    const expected = mode === "big" ? value / 1000 : value;
    if (Number(text) !== expected) setText(String(expected));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  function handleTyped(raw: string) {
    setText(raw);
    const n = Number(raw);
    if (Number.isFinite(n)) onChange(mode === "big" ? n * 1000 : n);
  }

  function switchMode(next: Mode) {
    if (next === mode) return;
    const n = Number(text);
    if (Number.isFinite(n)) {
      const grams = mode === "big" ? n * 1000 : n;
      const converted = next === "big" ? grams / 1000 : grams;
      setText(String(converted));
    }
    setMode(next);
  }

  return (
    <div className="flex gap-2 items-center">
      <input
        type="number"
        min={mode === "big" ? min / 1000 : min}
        step="any"
        value={text}
        disabled={disabled}
        onChange={(e) => handleTyped(e.target.value)}
        className="w-24 text-center border rounded px-2 py-1.5 focus:ring-2 focus:ring-emerald-500 focus:outline-none disabled:opacity-50"
      />
      <div className="inline-flex rounded-lg border overflow-hidden shrink-0">
        <button type="button" onClick={() => switchMode("sub")} disabled={disabled}
          className={`px-2.5 py-1.5 text-xs font-medium ${mode === "sub" ? "bg-emerald-600 text-white" : "bg-white text-gray-700 hover:bg-gray-50"}`}>
          {subLabel}
        </button>
        <button type="button" onClick={() => switchMode("big")} disabled={disabled}
          className={`px-2.5 py-1.5 text-xs font-medium border-l ${mode === "big" ? "bg-emerald-600 text-white" : "bg-white text-gray-700 hover:bg-gray-50"}`}>
          {bigLabel}
        </button>
      </div>
    </div>
  );
}
