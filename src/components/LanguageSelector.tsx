"use client";

import { useState, useMemo } from "react";
import { APP_STORE_LANGUAGES, POPULAR_LANGUAGES, Language } from "@/lib/languages";

interface LanguageSelectorProps {
  selectedLanguages: string[];
  onSelectionChange: (codes: string[]) => void;
  disabled?: boolean;
}

export default function LanguageSelector({
  selectedLanguages,
  onSelectionChange,
  disabled,
}: LanguageSelectorProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [showAll, setShowAll] = useState(false);

  const popularLangs = useMemo(() => {
    return APP_STORE_LANGUAGES.filter((lang) =>
      POPULAR_LANGUAGES.includes(lang.code)
    );
  }, []);

  const filteredLanguages = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return APP_STORE_LANGUAGES.filter(
      (lang) =>
        lang.name.toLowerCase().includes(query) ||
        lang.nativeName.toLowerCase().includes(query) ||
        lang.code.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  const displayedLanguages = showAll || searchQuery ? filteredLanguages : popularLangs;

  const toggleLanguage = (code: string) => {
    if (disabled) return;
    
    if (selectedLanguages.includes(code)) {
      onSelectionChange(selectedLanguages.filter((c) => c !== code));
    } else {
      onSelectionChange([...selectedLanguages, code]);
    }
  };

  const selectAll = () => {
    if (disabled) return;
    onSelectionChange(APP_STORE_LANGUAGES.map((l) => l.code));
  };

  const clearAll = () => {
    if (disabled) return;
    onSelectionChange([]);
  };

  const selectPopular = () => {
    if (disabled) return;
    onSelectionChange(POPULAR_LANGUAGES);
  };

  return (
    <div className={`space-y-4 ${disabled ? "opacity-50 pointer-events-none" : ""}`}>
      {/* Search and quick actions */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            type="text"
            placeholder="Search languages..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input pl-10"
          />
        </div>
        <div className="flex gap-2">
          <button
            onClick={selectPopular}
            className="btn-secondary text-sm whitespace-nowrap"
          >
            Popular
          </button>
          <button
            onClick={selectAll}
            className="btn-secondary text-sm whitespace-nowrap"
          >
            All
          </button>
          <button
            onClick={clearAll}
            className="btn-secondary text-sm whitespace-nowrap"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Selected count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-[var(--text-secondary)]">
          <span className="text-[var(--accent-primary)] font-semibold">
            {selectedLanguages.length}
          </span>{" "}
          languages selected
        </p>
        {!searchQuery && (
          <button
            onClick={() => setShowAll(!showAll)}
            className="text-sm text-[var(--accent-primary)] hover:underline"
          >
            {showAll ? "Show popular only" : `Show all ${APP_STORE_LANGUAGES.length} languages`}
          </button>
        )}
      </div>

      {/* Language grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 max-h-[400px] overflow-y-auto p-1">
        {displayedLanguages.map((lang) => (
          <LanguageTag
            key={lang.code}
            language={lang}
            isSelected={selectedLanguages.includes(lang.code)}
            onClick={() => toggleLanguage(lang.code)}
          />
        ))}
      </div>

      {filteredLanguages.length === 0 && searchQuery && (
        <p className="text-center text-[var(--text-muted)] py-8">
          No languages found for &ldquo;{searchQuery}&rdquo;
        </p>
      )}
    </div>
  );
}

interface LanguageTagProps {
  language: Language;
  isSelected: boolean;
  onClick: () => void;
}

function LanguageTag({ language, isSelected, onClick }: LanguageTagProps) {
  return (
    <button
      onClick={onClick}
      className={`
        flex items-center gap-2 px-3 py-2.5 rounded-xl
        border transition-all duration-200
        text-left text-sm
        ${
          isSelected
            ? "bg-[var(--accent-glow)] border-[var(--accent-primary)] text-[var(--accent-primary)]"
            : "bg-[var(--bg-tertiary)] border-[var(--border-color)] text-[var(--text-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--text-primary)]"
        }
      `}
    >
      <span className="text-lg">{language.flag}</span>
      <div className="flex flex-col min-w-0">
        <span className="font-medium truncate">{language.nativeName}</span>
        <span className="text-xs opacity-70 truncate">{language.code}</span>
      </div>
      {isSelected && (
        <svg
          className="w-4 h-4 ml-auto flex-shrink-0"
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path
            fillRule="evenodd"
            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
            clipRule="evenodd"
          />
        </svg>
      )}
    </button>
  );
}

