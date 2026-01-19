"use client";

import { useState } from "react";

interface TextInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export default function TextInput({ value, onChange, disabled }: TextInputProps) {
  const [isFocused, setIsFocused] = useState(false);

  // Count emphasized words (wrapped in * or **)
  const emphasisCount = (value.match(/\*\*[^*]+\*\*|\*[^*]+\*/g) || []).length;

  return (
    <div className={`space-y-3 ${disabled ? "opacity-50" : ""}`}>
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-[var(--text-primary)]">
          Screenshot Text
        </label>
        <div className="flex items-center gap-3 text-xs">
          <span className="text-[var(--text-muted)]">
            {value.length} characters
          </span>
          {emphasisCount > 0 && (
            <span className="px-2 py-0.5 bg-[var(--accent-glow)] text-[var(--accent-primary)] rounded-full">
              {emphasisCount} emphasized
            </span>
          )}
        </div>
      </div>

      <div
        className={`
          relative rounded-xl border transition-all duration-200
          ${
            isFocused
              ? "border-[var(--accent-primary)] shadow-[0_0_0_3px_var(--accent-glow)]"
              : "border-[var(--border-color)]"
          }
        `}
      >
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          disabled={disabled}
          placeholder="Enter your screenshot text here...

Use *asterisks* or **double asterisks** to emphasize important words that should be preserved in translations."
          className="
            w-full min-h-[150px] p-4
            bg-transparent text-[var(--text-primary)]
            placeholder:text-[var(--text-muted)]
            resize-y rounded-xl
            focus:outline-none
            disabled:cursor-not-allowed
          "
          style={{ fontFamily: "var(--font-sora)" }}
        />
      </div>

      {/* Help text */}
      <div className="flex items-start gap-2 p-3 bg-[var(--bg-tertiary)] rounded-xl border border-[var(--border-color)]">
        <svg
          className="w-5 h-5 text-[var(--accent-primary)] flex-shrink-0 mt-0.5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <div className="text-sm text-[var(--text-secondary)]">
          <p className="font-medium text-[var(--text-primary)] mb-1">
            Emphasis Tips
          </p>
          <ul className="space-y-1 text-xs">
            <li>
              • Wrap key words in <code className="px-1.5 py-0.5 bg-[var(--bg-hover)] rounded">*asterisks*</code> to emphasize them
            </li>
            <li>
              • These words will be prioritized in translations
            </li>
            <li>
              • Example: <code className="px-1.5 py-0.5 bg-[var(--bg-hover)] rounded">Track your *fitness* goals</code>
            </li>
          </ul>
        </div>
      </div>

      {/* Preview of parsed text */}
      {value && (
        <div className="p-4 bg-[var(--bg-secondary)] rounded-xl border border-[var(--border-color)]">
          <p className="text-xs text-[var(--text-muted)] mb-2">Preview:</p>
          <p className="text-[var(--text-primary)]">
            {renderWithEmphasis(value)}
          </p>
        </div>
      )}
    </div>
  );
}

function renderWithEmphasis(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <span
          key={index}
          className="font-bold text-[var(--accent-primary)] bg-[var(--accent-glow)] px-1 rounded"
        >
          {part.slice(2, -2)}
        </span>
      );
    } else if (part.startsWith("*") && part.endsWith("*")) {
      return (
        <span
          key={index}
          className="font-semibold text-[var(--accent-secondary)]"
        >
          {part.slice(1, -1)}
        </span>
      );
    }
    return part;
  });
}

