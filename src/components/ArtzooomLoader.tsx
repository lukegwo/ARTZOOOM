interface ArtzooomLoaderProps {
  hidden: boolean;
}

export function ArtzooomLoader({ hidden }: ArtzooomLoaderProps) {
  return (
    <div
      id="loader"
      hidden={hidden}
      role="status"
      aria-label="加载中"
      className="artzooom-loader-overlay pointer-events-none absolute inset-0 z-20 flex items-center justify-center px-8"
    >
      <svg
        className="artzooom-loader"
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
