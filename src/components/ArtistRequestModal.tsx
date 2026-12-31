import { X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';

const STORAGE_KEY = 'artzooom_artist_requests_v1';

interface ArtistRequestModalProps {
  onClose: () => void;
}

export function ArtistRequestModal({ onClose }: ArtistRequestModalProps) {
  const [value, setValue] = useState('');
  const [submittedName, setSubmittedName] = useState<string | null>(null);
  const [savedList, setSavedList] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setSavedList(parsed.filter((item): item is string => typeof item === 'string'));
        }
      }
    } catch {
      // Ignore storage read errors in private browsing
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;

    const updated = [trimmed, ...savedList.filter((item) => item !== trimmed)].slice(0, 6);
    setSavedList(updated);
    setSubmittedName(trimmed);
    setValue('');
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage write errors in private browsing
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="告诉我们你想看哪位画家"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/68 px-5 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="animate-gallery-in w-full max-w-[340px] rounded-[24px] bg-[#1E1E21] p-6 text-[#F5F2EC] shadow-[0_24px_70px_-16px_rgba(0,0,0,0.85)] ring-1 ring-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              className="text-[22px] leading-snug font-medium tracking-[0.02em]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              想看哪位画家？
            </h3>
            <p className="mt-1 text-[12px] tracking-[0.03em] text-white/55">
              写下画家或画作名称，下期策展优先收录
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="glass-btn-subtle inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all active:scale-95"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {submittedName ? (
          <div className="mt-6 flex flex-col items-center py-4 text-center">
            <p className="text-[14px] leading-relaxed tracking-[0.03em] text-[#F5F2EC]">
              已记下「{submittedName}」
            </p>
            <p className="mt-1.5 text-[12px] text-white/50">
              感谢你的策展建议
            </p>
            <button
              type="button"
              onClick={onClose}
              className="glass-btn-primary mt-6 inline-flex min-h-[38px] w-full items-center justify-center rounded-full px-5 text-[12px] font-medium tracking-[0.06em] transition-all active:scale-[0.97]"
            >
              完成
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
            <input
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="例如：莫兰迪、爱德华·霍珀、马蒂斯"
              maxLength={40}
              autoFocus
              className="min-h-[44px] w-full rounded-xl bg-white/8 px-4 text-[14px] text-white placeholder:text-white/35 focus:bg-white/12 focus:outline-none focus:ring-1 focus:ring-white/35"
            />
            {savedList.length > 0 && (
              <p className="text-[11px] leading-relaxed text-white/40">
                已提交心愿：{savedList.join(' · ')}
              </p>
            )}
            <button
              type="submit"
              disabled={!value.trim()}
              className="glass-btn-primary inline-flex min-h-[38px] w-full items-center justify-center rounded-full px-5 text-[12px] font-medium tracking-[0.06em] transition-all active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40"
            >
              提交心愿
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
