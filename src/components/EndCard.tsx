import { RotateCcw } from 'lucide-react';

interface EndCardProps {
  totalCount: number;
  onRestart: () => void;
  onOpenRequest: () => void;
}

export function EndCard({ totalCount, onRestart, onOpenRequest }: EndCardProps) {
  return (
    <div className="animate-gallery-in flex h-full w-full flex-col items-center justify-between bg-[#18181A] px-7 py-12 text-center text-[#F3EFE8]">
      <span className="text-[11px] tracking-[0.22em] text-white/40 uppercase tabular-nums">
        {totalCount} / {totalCount}
      </span>

      <div className="flex flex-col items-center">
        <div className="mb-7 h-px w-8 bg-white/25" />
        <h2
          className="text-[28px] leading-[1.3] font-medium tracking-[0.04em] text-[#F5F2EC]"
          style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
        >
          今日展厅已逛完
        </h2>
        <p className="mt-3 text-[13px] tracking-[0.06em] text-white/55">
          首批精选馆藏 · 持续策展中
        </p>
        <div className="mt-7 h-px w-8 bg-white/25" />
      </div>

      <div className="flex w-full flex-col items-center gap-4">
        <button
          type="button"
          onClick={onRestart}
          className="glass-btn-primary inline-flex min-h-[38px] w-full max-w-[168px] items-center justify-center gap-1.5 rounded-full px-5 py-2 text-[12px] font-medium tracking-[0.06em] transition-all duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>回到第一件</span>
        </button>

        <button
          type="button"
          onClick={onOpenRequest}
          className="min-h-[44px] px-4 text-[12px] tracking-[0.04em] text-white/60 underline underline-offset-4 decoration-white/25 transition-colors hover:text-white/90 hover:decoration-white/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap"
        >
          告诉我你想看哪位画家
        </button>
      </div>
    </div>
  );
}
