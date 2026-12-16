let activeCtx: AudioContext | null = null;
let ringInterval: ReturnType<typeof setInterval> | null = null;
let ringTimeout: ReturnType<typeof setTimeout> | null = null;

function playToneBurst(
  frequencies: number[],
  durationMs: number,
  gainValue: number,
) {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    if (!activeCtx || activeCtx.state === 'closed') {
      activeCtx = new AudioCtx();
    }
    if (activeCtx.state === 'suspended') {
      void activeCtx.resume().catch(() => {});
    }

    const ctx = activeCtx;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(gainValue, ctx.currentTime + 0.03);
    gain.gain.setValueAtTime(
      gainValue,
      ctx.currentTime + Math.max(0.05, durationMs / 1000 - 0.05),
    );
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      ctx.currentTime + durationMs / 1000,
    );
    gain.connect(ctx.destination);

    const oscillators = frequencies.map((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.connect(gain);
      osc.start();
      return osc;
    });

    ringTimeout = setTimeout(() => {
      oscillators.forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // ignore
        }
      });
      try {
        gain.disconnect();
      } catch {
        // ignore
      }
    }, durationMs);
  } catch {
    // Graceful autoplay fallback — visual modal remains active
  }
}

export function startIncomingRingtone(): void {
  stopRingtone();
  playToneBurst([440, 480], 950, 0.14);
  ringInterval = setInterval(() => {
    playToneBurst([440, 480], 950, 0.14);
  }, 2200);
}

export function startOutgoingRingback(): void {
  stopRingtone();
  playToneBurst([425], 700, 0.08);
  ringInterval = setInterval(() => {
    playToneBurst([425], 700, 0.08);
  }, 2400);
}

export function stopRingtone(): void {
  if (ringInterval) {
    clearInterval(ringInterval);
    ringInterval = null;
  }
  if (ringTimeout) {
    clearTimeout(ringTimeout);
    ringTimeout = null;
  }
  if (activeCtx && activeCtx.state !== 'closed') {
    void activeCtx.close().catch(() => {});
    activeCtx = null;
  }
}
