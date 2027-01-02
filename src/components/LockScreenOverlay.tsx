import { useEffect, useState } from 'react';

interface LockScreenOverlayProps {
  showTime: boolean;
  showLabel: boolean;
  showMaxHint: boolean;
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'] as const;

function formatLockScreenClock(now: Date): { dateText: string; timeText: string } {
  const month = now.getMonth() + 1;
  const day = now.getDate();
  const weekday = WEEKDAYS[now.getDay()];
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return {
    dateText: `${month}月${day}日 星期${weekday}`,
    timeText: `${hours}:${minutes}`,
  };
}

export function LockScreenOverlay({
  showTime,
  showLabel,
  showMaxHint,
}: LockScreenOverlayProps) {
  const [clock, setClock] = useState(() => formatLockScreenClock(new Date()));

  useEffect(() => {
    let timerId: number | null = null;

    const syncClock = () => {
      const now = new Date();
      setClock(formatLockScreenClock(now));
      const msUntilNextMinute =
        (60 - now.getSeconds()) * 1000 - now.getMilliseconds() + 40;
      timerId = window.setTimeout(syncClock, Math.max(250, msUntilNextMinute));
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (timerId !== null) window.clearTimeout(timerId);
        syncClock();
      }
    };

    syncClock();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between">
      {/* Gentle top scrim visible only when the preview clock is shown */}
      <div
        className={`flex flex-col items-center px-5 pt-11 pb-12 text-center transition-opacity duration-300 ease-out ${
          showTime ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background:
            'linear-gradient(to bottom, rgba(0,0,0,0.40) 0%, rgba(0,0,0,0.16) 58%, rgba(0,0,0,0) 100%)',
        }}
      >
        {/* Minimal iOS-inspired lock screen time preview (pure HTML, never drawn to Canvas) */}
        <div
          aria-hidden={!showTime}
          className={`flex flex-col items-center transition-transform duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            showTime ? 'translate-y-0' : '-translate-y-1.5'
          }`}
        >
          <span className="text-[13px] font-medium tracking-[0.04em] text-white/88 drop-shadow-[0_1px_8px_rgba(0,0,0,0.32)]">
            {clock.dateText}
          </span>
          <span className="mt-0.5 text-[clamp(3.3rem,10vw,4.35rem)] leading-[0.98] font-semibold tracking-[-0.03em] text-white/92 tabular-nums drop-shadow-[0_2px_16px_rgba(0,0,0,0.28)]">
            {clock.timeText}
          </span>
        </div>
      </div>

      {/* Restrained native-resolution hint positioned clear of the exhibition label */}
      <div
        className={`flex justify-center transition-all duration-200 ${
          showLabel ? 'pb-[31%]' : 'pb-5'
        }`}
      >
        <div
          role="status"
          aria-live="polite"
          className={`rounded-full border border-[#F2EBDD]/20 bg-black/58 px-3.5 py-1.5 text-[11px] tracking-[0.06em] text-[#F2EBDD]/92 transition-all duration-250 ease-out ${
            showMaxHint
              ? 'translate-y-0 opacity-100'
              : 'translate-y-1.5 opacity-0'
          }`}
        >
          已达原图精度
        </div>
      </div>
    </div>
  );
}
