'use client';

import React, { useRef } from 'react';

export function OtpInput({
  value,
  onChange,
  length = 6,
  disabled = false,
  error,
}: {
  value: string;
  onChange: (val: string) => void;
  length?: number;
  disabled?: boolean;
  error?: string;
}) {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] ?? '');

  const handleDigitChange = (idx: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, '');
    if (!cleaned) {
      const next = digits.map((d, i) => (i === idx ? '' : d)).join('');
      onChange(next);
      return;
    }

    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, length);
      onChange(pasted);
      const focusIdx = Math.min(pasted.length, length - 1);
      inputsRef.current[focusIdx]?.focus();
      return;
    }

    const nextDigits = [...digits];
    nextDigits[idx] = cleaned;
    onChange(nextDigits.join(''));
    if (idx < length - 1) {
      inputsRef.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (
    idx: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputsRef.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      inputsRef.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < length - 1) {
      inputsRef.current[idx + 1]?.focus();
    }
  };

  return (
    <div className="space-y-1.5">
      <div
        className="flex flex-wrap items-center gap-1.5 sm:gap-2"
        role="group"
        aria-label="One-time verification code"
      >
        {digits.map((digit, idx) => (
          <input
            key={idx}
            ref={(el) => {
              inputsRef.current[idx] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={idx === 0 ? 'one-time-code' : 'off'}
            maxLength={length}
            value={digit}
            disabled={disabled}
            aria-label={`OTP digit ${idx + 1}`}
            onChange={(e) => handleDigitChange(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            className={`edu-input w-9 sm:w-11 h-11 sm:h-12 text-center text-base font-bold bg-white text-[var(--color-text)] border rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)] ${
              error
                ? 'border-[var(--color-error)]'
                : digit
                  ? 'border-indigo-400 bg-indigo-50/40'
                  : 'border-[var(--color-border-strong)]'
            }`}
          />
        ))}
      </div>
      {error && (
        <p role="alert" className="text-xs text-[var(--color-error)]">
          {error}
        </p>
      )}
    </div>
  );
}
