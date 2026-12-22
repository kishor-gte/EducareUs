'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, MapPin, RotateCcw, Search, X } from 'lucide-react';
import {
  fetchGooglePlaceSuggestions,
  getGoogleMapsApiKey,
  loadGooglePlaces,
  normalizeLocationName,
  type LocationLevel,
  type PlaceSuggestion,
} from '@/lib/google-places';

export interface LocationOption {
  id: string;
  name: string;
  code?: string;
}

interface LocationAutocompleteProps {
  id: string;
  level: LocationLevel;
  value: string;
  options: LocationOption[];
  onChange: (id: string) => void;
  placeholder?: string;
  disabled?: boolean;
  isLoadingOptions?: boolean;
  optionsError?: boolean;
  onRetryOptions?: () => void;
  countryCode?: string;
  parentContext?: string;
  displayText?: string;
  allowManualEntry?: boolean;
  onCreateManual?: (name: string) => Promise<void> | void;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
}

export function LocationAutocomplete({
  id,
  level,
  value,
  options,
  onChange,
  placeholder = 'Type to search...',
  disabled = false,
  isLoadingOptions = false,
  optionsError = false,
  onRetryOptions,
  countryCode,
  parentContext,
  displayText,
  allowManualEntry = false,
  onCreateManual,
  ariaInvalid,
  ariaDescribedBy,
}: LocationAutocompleteProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const sessionTokenRef = useRef<unknown>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.id === value) ?? null,
    [options, value],
  );

  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [googleSuggestions, setGoogleSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isSearchingGoogle, setIsSearchingGoogle] = useState(false);
  const [googleError, setGoogleError] = useState(false);
  const [retryTick, setRetryTick] = useState(0);

  const inputValue = isOpen
    ? query
    : (selectedOption?.name ?? displayText ?? '');

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isOpen || disabled) return;
    const trimmed = query.trim();
    if (trimmed.length < 2 || !getGoogleMapsApiKey()) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      if (cancelled) return;
      setIsSearchingGoogle(true);
      setGoogleError(false);
      try {
        if (!sessionTokenRef.current) {
          const places = await loadGooglePlaces();
          if (places?.AutocompleteSessionToken) {
            sessionTokenRef.current = new places.AutocompleteSessionToken();
          }
        }
        const res = await fetchGooglePlaceSuggestions({
          input: trimmed,
          level,
          countryCode,
          parentContext,
          sessionToken: sessionTokenRef.current,
        });
        if (cancelled) return;
        if (res.status === 'ERROR') {
          setGoogleError(true);
          setGoogleSuggestions([]);
        } else {
          setGoogleSuggestions(res.suggestions);
        }
      } catch {
        if (!cancelled) {
          setGoogleError(true);
          setGoogleSuggestions([]);
        }
      } finally {
        if (!cancelled) {
          setIsSearchingGoogle(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, isOpen, disabled, level, countryCode, parentContext, retryTick]);

  const matchedOptions = useMemo(() => {
    const trimmed = query.trim();
    const normQuery = normalizeLocationName(trimmed);

    const masterMatches: Array<PlaceSuggestion & { option: LocationOption }> = [];
    const seenIds = new Set<string>();

    // First, map any Google Places suggestions to canonical DB options
    for (const gs of googleSuggestions) {
      const normPrimary = normalizeLocationName(gs.primaryText);
      const match = options.find((opt) => {
        const normOpt = normalizeLocationName(opt.name);
        return (
          normOpt === normPrimary ||
          normOpt.includes(normPrimary) ||
          normPrimary.includes(normOpt)
        );
      });
      if (match && !seenIds.has(match.id)) {
        seenIds.add(match.id);
        masterMatches.push({
          ...gs,
          masterId: match.id,
          option: match,
        });
      } else if (!match && !seenIds.has(gs.placeId)) {
        seenIds.add(gs.placeId);
        masterMatches.push({
          ...gs,
          option: { id: gs.primaryText, name: gs.primaryText },
        });
      }
    }

    // Also include direct canonical master-data matches (fallback & full coverage)
    for (const opt of options) {
      if (seenIds.has(opt.id)) continue;
      if (!trimmed) {
        seenIds.add(opt.id);
        masterMatches.push({
          placeId: opt.id,
          primaryText: opt.name,
          secondaryText: parentContext ?? '',
          description: opt.name,
          source: 'master',
          masterId: opt.id,
          option: opt,
        });
        if (masterMatches.length >= 40) break;
        continue;
      }
      const normOpt = normalizeLocationName(opt.name);
      if (
        opt.name.toLowerCase().includes(trimmed.toLowerCase()) ||
        (normQuery && normOpt.includes(normQuery))
      ) {
        seenIds.add(opt.id);
        masterMatches.push({
          placeId: opt.id,
          primaryText: opt.name,
          secondaryText: parentContext ?? '',
          description: opt.name,
          source: 'master',
          masterId: opt.id,
          option: opt,
        });
      }
    }

    return masterMatches.slice(0, 40);
  }, [query, googleSuggestions, options, parentContext]);

  const selectOption = (option: LocationOption) => {
    onChange(option.id);
    setQuery(option.name);
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleClear = () => {
    onChange('');
    setQuery('');
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setIsOpen(true);
      return;
    }
    if (!isOpen) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev < matchedOptions.length - 1 ? prev + 1 : 0,
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev > 0 ? prev - 1 : matchedOptions.length - 1,
      );
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      const item = matchedOptions[activeIndex];
      if (item) selectOption(item.option);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setQuery(selectedOption?.name ?? '');
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--color-text-muted)]"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          aria-controls={`${id}-listbox`}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedBy}
          disabled={disabled}
          value={inputValue}
          placeholder={placeholder}
          onFocus={() => {
            if (!disabled) {
              setQuery(selectedOption?.name ?? '');
              setIsOpen(true);
            }
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          className="w-full h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] pl-9 pr-9 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60"
        />
        {(isLoadingOptions || isSearchingGoogle) && (
          <Loader2
            className="absolute right-8 h-4 w-4 animate-spin text-[var(--color-text-muted)]"
            aria-hidden="true"
          />
        )}
        {inputValue && !disabled && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear selection"
            className="absolute right-2.5 rounded p-0.5 text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {isOpen && !disabled && (
        <div
          id={`${id}-listbox`}
          role="listbox"
          className="absolute z-40 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] py-1 shadow-lg"
        >
          {optionsError ? (
            <div className="flex items-center justify-between px-3 py-2.5 text-xs text-[var(--color-error)]">
              <span>Unable to load locations.</span>
              {onRetryOptions && (
                <button
                  type="button"
                  onClick={onRetryOptions}
                  className="inline-flex items-center gap-1 font-medium text-[var(--color-primary)] hover:underline"
                >
                  <RotateCcw className="h-3 w-3" />
                  Retry
                </button>
              )}
            </div>
          ) : isLoadingOptions ? (
            <div className="px-3 py-2.5 text-xs text-[var(--color-text-secondary)]">
              Loading locations...
            </div>
          ) : matchedOptions.length === 0 &&
            !(allowManualEntry && query.trim()) ? (
            <div className="px-3 py-2.5 text-xs text-[var(--color-text-secondary)]">
              No matching locations found.
            </div>
          ) : (
            <>
              {matchedOptions.map((item, idx) => {
                const isSelected = item.option.id === value;
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={item.option.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      selectOption(item.option);
                    }}
                    className={`flex w-full items-start gap-2.5 px-3 py-2 text-left text-sm transition-colors ${
                      isActive || isSelected
                        ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                        : 'text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]'
                    }`}
                  >
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-70" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">
                        {item.option.name}
                      </div>
                      {item.secondaryText && (
                        <div className="truncate text-[11px] text-[var(--color-text-secondary)]">
                          {item.secondaryText}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
              {allowManualEntry &&
                query.trim() &&
                !matchedOptions.some(
                  (m) =>
                    m.option.name.toLowerCase() === query.trim().toLowerCase(),
                ) && (
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      const manualName = query.trim();
                      if (onCreateManual) {
                        void onCreateManual(manualName);
                      } else {
                        selectOption({ id: manualName, name: manualName });
                      }
                    }}
                    className="flex w-full items-center gap-1.5 border-t border-[var(--color-border)] px-3 py-2 text-left text-xs font-medium text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
                  >
                    + Add &ldquo;{query.trim()}&rdquo; manually
                  </button>
                )}
            </>
          )}

          {googleError && (
            <div className="flex items-center justify-between border-t border-[var(--color-border)] bg-[var(--color-surface-muted)] px-3 py-1.5 text-[11px] text-[var(--color-text-secondary)]">
              <span>Google Places unavailable; using directory</span>
              <button
                type="button"
                onClick={() => setRetryTick((t) => t + 1)}
                className="inline-flex items-center gap-1 font-medium text-[var(--color-primary)] hover:underline"
              >
                <RotateCcw className="h-3 w-3" />
                Retry
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
