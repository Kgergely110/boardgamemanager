import { useState } from "react";
import { Button } from "./ui";

interface ScoreAccumulatorProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function ScoreAccumulator({ value, onChange, disabled = false }: ScoreAccumulatorProps) {
  const [adjustment, setAdjustment] = useState("");
  const currentScore = value === "" ? 0 : Number(value);
  const adjustmentValue = adjustment.trim() === "" ? null : Number(adjustment);
  const canAdjust = !disabled
    && adjustmentValue !== null
    && Number.isInteger(adjustmentValue)
    && adjustmentValue >= 0
    && Number.isFinite(currentScore);

  function applyAdjustment(direction: 1 | -1) {
    if (!canAdjust || adjustmentValue === null) return;
    const nextScore = currentScore + adjustmentValue * direction;
    if (!Number.isFinite(nextScore)) return;
    onChange(String(nextScore));
    setAdjustment("");
  }

  return (
    <div className="score-accumulator">
      <label className="score-accumulator__entry">
        <span>Points to add or subtract</span>
        <input
          disabled={disabled}
          min="0"
          onChange={(event) => setAdjustment(event.target.value)}
          step="1"
          type="number"
          value={adjustment}
        />
      </label>
      <Button
        className="button button--quiet score-accumulator__action"
        disabled={!canAdjust || !Number.isFinite(currentScore + (adjustmentValue ?? 0))}
        onClick={() => applyAdjustment(1)}
        type="button"
      >
        Add
      </Button>
      <Button
        className="button button--quiet score-accumulator__action"
        disabled={!canAdjust || !Number.isFinite(currentScore - (adjustmentValue ?? 0))}
        onClick={() => applyAdjustment(-1)}
        type="button"
      >
        Subtract
      </Button>
      <Button
        aria-label="Clear score"
        className="button button--quiet score-accumulator__action"
        disabled={disabled || value === ""}
        onClick={() => {
          onChange("");
          setAdjustment("");
        }}
        type="button"
      >
        Clear
      </Button>
      <output aria-label="Current total score" aria-live="polite" className="score-accumulator__total">
        Total: {currentScore.toLocaleString()}
      </output>
    </div>
  );
}
