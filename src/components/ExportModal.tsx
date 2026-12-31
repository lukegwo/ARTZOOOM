import { Download, X } from 'lucide-react';
import { useEffect } from 'react';
import type { Artwork } from '../data/artworks';

interface ExportModalProps {
  artwork: Artwork;
  dataUrl: string | null;
  errorMessage: string | null;
  onClose: () => void;
}

export function ExportModal({
  artwork,
  dataUrl,
  errorMessage,
  onClose,
}: ExportModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const cleanTitle = artwork.titleZh.replace(/[《》]/g, '').trim() || 'artzooom';
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `ARTZOOOM-${cleanTitle}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="壁纸预览与保存"
      className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#0B0C0E]/92 px-6 py-6 backdrop-blur-xl"
      style={{
        paddingTop: 'max(20px, env(safe-area-inset-top))',
        paddingBottom: 'max(24px, env(safe-area-inset-bottom))',
      }}
      onClick={onClose}
    >
      {/* Top close bar */}
      <div
        className="flex w-full max-w-[420px] items-center justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="truncate text-[12px] tracking-[0.06em] text-white/65">
          {artwork.titleZh} · {artwork.artist}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭预览"
          className="glass-btn-subtle inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Wallpaper preview image */}
      <div
        className="flex min-h-0 flex-1 flex-col items-center justify-center py-3"
        onClick={(e) => e.stopPropagation()}
      >
        {dataUrl ? (
          <div className="relative flex max-h-full items-center justify-center">
            <img
              src={dataUrl}
              alt={`${artwork.titleZh} 裁切壁纸预览`}
              className="wallpaper-preview-img max-h-[64dvh] w-auto rounded-[18px] object-contain shadow-[0_24px_80px_-16px_rgba(0,0,0,0.85)] ring-1 ring-white/12"
            />
          </div>
        ) : (
          <div className="flex max-w-[300px] flex-col items-center gap-4 text-center">
            <img
              src={artwork.imageUrl}
              alt={artwork.titleZh}
              referrerPolicy="no-referrer"
              className="wallpaper-preview-img max-h-[42dvh] w-auto rounded-[14px] object-contain opacity-85 ring-1 ring-white/12"
            />
            <p className="text-[13px] leading-relaxed tracking-[0.03em] text-white/80">
              {errorMessage || '该在线图源不支持跨域导出，请长按保存或更换图源。'}
            </p>
          </div>
        )}
      </div>

      {/* Bottom instructions & fallback download button */}
      <div
        className="flex w-full max-w-[360px] flex-col items-center gap-3.5"
        onClick={(e) => e.stopPropagation()}
      >
        {dataUrl ? (
          <>
            <p className="text-[13px] tracking-[0.06em] text-white/85">
              长按保存壁纸
            </p>
            <div className="flex w-full items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleDownload}
                className="glass-btn-primary inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full px-5 py-2 text-[12px] font-medium tracking-[0.06em] transition-all duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>下载图片</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="glass-btn-subtle inline-flex min-h-[38px] items-center justify-center rounded-full px-5 py-2 text-[12px] tracking-[0.06em] transition-all active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap"
              >
                返回裁切
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="glass-btn-subtle inline-flex min-h-[38px] items-center justify-center rounded-full px-6 py-2 text-[12px] tracking-[0.06em] transition-all active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap"
          >
            返回展厅
          </button>
        )}
      </div>
    </div>
  );
}
