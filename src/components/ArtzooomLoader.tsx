import { useEffect, useState } from 'react';

interface ArtzooomLoaderProps {
  visible: boolean;
}

export function ArtzooomLoader({ visible }: ArtzooomLoaderProps) {
  // Keep stroke animation active while fading out (200ms), then pause cleanly to save GPU cycles
  const [animating, setAnimating] = useState(visible);

  useEffect(() => {
    if (visible) {
      setAnimating(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setAnimating(false);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [visible]);

  return (
    <div
      id="loader"
      role="status"
      aria-hidden={!visible}
      aria-label="加载中"
      className={`artzooom-loader-overlay pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-8 transition-opacity duration-200 ease-out ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <svg
        className={`artzooom-loader ${animating ? 'is-animating' : 'is-paused'}`}
        viewBox="0 0 450 200"
        role="img"
        aria-label="加载中"
      >
        <g className="artzooom-o1">
          <circle className="artzooom-track" cx="62" cy="100" r="40" />
          <circle
            className="artzooom-draw"
            cx="62"
            cy="100"
            r="40"
            pathLength={1}
            transform="rotate(-90 62 100)"
          />
        </g>
        <g className="artzooom-o2">
          <circle className="artzooom-track" cx="185" cy="100" r="56" />
          <circle
            className="artzooom-draw"
            cx="185"
            cy="100"
            r="56"
            pathLength={1}
            transform="rotate(-90 185 100)"
          />
        </g>
        <g className="artzooom-o3">
          <circle className="artzooom-track" cx="348" cy="100" r="78" />
          <circle
            className="artzooom-draw"
            cx="348"
            cy="100"
            r="78"
            pathLength={1}
            transform="rotate(-90 348 100)"
          />
        </g>
      </svg>
    </div>
  );
}
