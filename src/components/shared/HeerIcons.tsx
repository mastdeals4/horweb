/**
 * Unified fine-line antique-gold & aubergine SVG brand marks,
 * interactive 8-direction Vastu compass, directional glyphs,
 * element symbols, botanical ornaments, and service icons.
 */

export function HeerLotusLogo({ className = "w-9 h-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 44" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <path
        d="M32 6C27 14 25 22 32 32C39 22 37 14 32 6Z"
        stroke="#B58A50"
        strokeWidth="1.5"
        strokeLinejoin="round"
        fill="#E8CBB5"
        fillOpacity="0.4"
      />
      <path
        d="M32 32C22 28 17 20 19 12C24 16 28 23 32 32Z"
        stroke="#B58A50"
        strokeWidth="1.4"
        strokeLinejoin="round"
        fill="#E8CBB5"
        fillOpacity="0.25"
      />
      <path
        d="M32 32C42 28 47 20 45 12C40 16 36 23 32 32Z"
        stroke="#B58A50"
        strokeWidth="1.4"
        strokeLinejoin="round"
        fill="#E8CBB5"
        fillOpacity="0.25"
      />
      <path
        d="M32 33C19 32 10 26 8 18C14 19 23 24 32 33Z"
        stroke="#51283F"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path
        d="M32 33C45 32 54 26 56 18C50 19 41 24 32 33Z"
        stroke="#51283F"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path d="M18 37C24 39.5 40 39.5 46 37" stroke="#B58A50" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  );
}

const COMPASS_POINTS = [
  { dir: "North", abbr: "N", angle: 0, major: true },
  { dir: "North-East", abbr: "NE", angle: 45, major: false },
  { dir: "East", abbr: "E", angle: 90, major: true },
  { dir: "South-East", abbr: "SE", angle: 135, major: false },
  { dir: "South", abbr: "S", angle: 180, major: true },
  { dir: "South-West", abbr: "SW", angle: 225, major: false },
  { dir: "West", abbr: "W", angle: 270, major: true },
  { dir: "North-West", abbr: "NW", angle: 315, major: false },
] as const;

export function HeerInteractiveVastuCompass({
  selectedDirection,
  onSelectDirection,
  className = "w-full h-full",
}: {
  selectedDirection?: string;
  onSelectDirection?: (dir: string) => void;
  className?: string;
}) {
  const interactive = typeof onSelectDirection === "function";

  return (
    <svg
      viewBox="0 0 420 420"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role={interactive ? "img" : undefined}
      aria-label={interactive ? "Interactive 8-Direction Vastu Compass" : undefined}
      aria-hidden={!interactive}
    >
      {/* Outer heritage degree ring */}
      <g className="origin-center animate-compass-slow">
        <circle cx="210" cy="210" r="196" stroke="#B58A50" strokeWidth="0.9" strokeDasharray="3 5" opacity="0.55" />
        <circle cx="210" cy="210" r="174" stroke="#B58A50" strokeWidth="1" opacity="0.45" />
        <circle cx="210" cy="210" r="142" stroke="#C98F91" strokeWidth="0.8" strokeDasharray="2 4" opacity="0.5" />
        {Array.from({ length: 64 }).map((_, i) => {
          const a = (i * 360) / 64;
          const rad = (a * Math.PI) / 180;
          const r1 = 174;
          const r2 = i % 8 === 0 ? 156 : i % 2 === 0 ? 164 : 169;
          return (
            <line
              key={i}
              x1={210 + r1 * Math.sin(rad)}
              y1={210 - r1 * Math.cos(rad)}
              x2={210 + r2 * Math.sin(rad)}
              y2={210 - r2 * Math.cos(rad)}
              stroke="#B58A50"
              strokeWidth={i % 8 === 0 ? "1.35" : "0.65"}
              opacity={i % 8 === 0 ? "0.7" : "0.42"}
            />
          );
        })}
      </g>

      {/* Inner sacred Vastu lotus petals & mandala ring */}
      <circle cx="210" cy="210" r="112" fill="#F7F2EA" fillOpacity="0.72" stroke="#B58A50" strokeWidth="1" opacity="0.8" />
      <circle cx="210" cy="210" r="96" stroke="#C98F91" strokeWidth="0.7" strokeDasharray="2 3" opacity="0.5" />
      {/* 8-petal lotus wreath behind compass points (rotated 22.5deg between needles) */}
      {Array.from({ length: 8 }).map((_, idx) => {
        const angle = idx * 45 + 22.5;
        return (
          <g key={`petal-${idx}`} transform={`rotate(${angle} 210 210)`}>
            <path
              d="M210 108C225 130 227 162 210 182C193 162 195 130 210 108Z"
              fill="#E8CBB5"
              fillOpacity="0.52"
              stroke="#B58A50"
              strokeWidth="0.75"
            />
            <path d="M210 118V176" stroke="#C98F91" strokeWidth="0.65" strokeOpacity="0.65" />
          </g>
        );
      })}

      {/* 8-point interactive directional needles */}
      {COMPASS_POINTS.map((pt) => {
        const isSelected = selectedDirection === pt.dir;
        const tipR = pt.major ? 148 : 132;
        const baseR = pt.major ? 46 : 42;
        const spread = pt.major ? 13 : 10;
        const rad = (pt.angle * Math.PI) / 180;
        const radLeft = ((pt.angle - spread) * Math.PI) / 180;
        const radRight = ((pt.angle + spread) * Math.PI) / 180;

        const tipX = 210 + tipR * Math.sin(rad);
        const tipY = 210 - tipR * Math.cos(rad);
        const leftX = 210 + baseR * Math.sin(radLeft);
        const leftY = 210 - baseR * Math.cos(radLeft);
        const rightX = 210 + baseR * Math.sin(radRight);
        const rightY = 210 - baseR * Math.cos(radRight);
        const midX = 210 + 30 * Math.sin(rad);
        const midY = 210 - 30 * Math.cos(rad);

        const labelR = 192;
        const labelX = 210 + labelR * Math.sin(rad);
        const labelY = 210 - labelR * Math.cos(rad);

        const fillMain = isSelected
          ? "#51283F"
          : pt.major
          ? "#6B3855"
          : "#E8CBB5";
        const fillFacet = isSelected
          ? "#B58A50"
          : pt.major
          ? "#C98F91"
          : "#D8B397";

        return (
          <g
            key={pt.dir}
            onClick={interactive ? () => onSelectDirection(pt.dir) : undefined}
            className={interactive ? "cursor-pointer group" : undefined}
          >
            {/* Left facet */}
            <polygon
              points={`${tipX},${tipY} ${leftX},${leftY} ${midX},${midY}`}
              fill={fillMain}
              fillOpacity={isSelected ? 0.96 : pt.major ? 0.85 : 0.88}
              stroke="#B58A50"
              strokeWidth={isSelected ? "1.1" : "0.6"}
            />
            {/* Right facet for sculpted 3D bevel */}
            <polygon
              points={`${tipX},${tipY} ${midX},${midY} ${rightX},${rightY}`}
              fill={fillFacet}
              fillOpacity={isSelected ? 0.92 : pt.major ? 0.68 : 0.72}
              stroke="#B58A50"
              strokeWidth={isSelected ? "1.1" : "0.6"}
            />
            {/* Direction badge */}
            <circle
              cx={labelX}
              cy={labelY}
              r={pt.major ? 14 : 12.5}
              fill={isSelected ? "#51283F" : "#F7F2EA"}
              stroke={isSelected ? "#B58A50" : "#B58A50"}
              strokeWidth={isSelected ? "1.5" : "0.9"}
            />
            <text
              x={labelX}
              y={labelY + 3.5}
              textAnchor="middle"
              fill={isSelected ? "#FFFFFF" : "#51283F"}
              fontSize={pt.major ? "10.5" : "9"}
              fontWeight="600"
              letterSpacing="0.04em"
              style={{ fontFamily: "var(--font-accent)" }}
            >
              {pt.abbr}
            </text>
          </g>
        );
      })}

      {/* Center sanctuary emblem */}
      <circle cx="210" cy="210" r="34" fill="#F7F2EA" stroke="#B58A50" strokeWidth="1.5" />
      <circle cx="210" cy="210" r="28" fill="#E8CBB5" fillOpacity="0.32" stroke="#C98F91" strokeWidth="0.8" />
      <path
        d="M198 214L210 202L222 214V224H198V214Z"
        stroke="#51283F"
        strokeWidth="1.5"
        strokeLinejoin="round"
        fill="#FFFFFF"
      />
      <path d="M207 224V217H213V224" stroke="#B58A50" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function HeerVastuCompass({ className = "w-full h-full" }: { className?: string }) {
  return <HeerInteractiveVastuCompass className={className} />;
}

/**
 * Custom fine-line SVG glyphs for all 8 Vastu directions (zero emoji).
 */
export function HeerDirectionGlyph({
  direction,
  className = "w-5 h-5",
}: {
  direction: string;
  className?: string;
}) {
  const d = direction.toLowerCase();
  if (d === "north") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M12 3V21M12 3L8 8M12 3L16 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M5 17C7 15.5 9.5 15.5 12 17C14.5 18.5 17 18.5 19 17" stroke="#B58A50" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }
  if (d === "north-east") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M12 4C9.5 8 9 11.5 12 15C15 11.5 14.5 8 12 4Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M12 15C7.5 14 5.5 10.5 6 7.5C8.5 9 10.5 11.5 12 15Z" stroke="#B58A50" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M12 15C16.5 14 18.5 10.5 18 7.5C15.5 9 13.5 11.5 12 15Z" stroke="#B58A50" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M6 19H18" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }
  if (d === "east") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M4 17H20" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M7 17A5 5 0 0 1 17 17" stroke="#B58A50" strokeWidth="1.5" />
        <path d="M12 5V8M6.5 8.5L8.5 10.5M17.5 8.5L15.5 10.5" stroke="#B58A50" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }
  if (d === "south-east") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M12 3.5C12 3.5 17 8.5 17 13.5A5 5 0 1 1 7 13.5C7 10.5 9 7.8 10.5 6.5C10.5 8.5 11.8 9.5 12 3.5Z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path d="M12 13C10.7 14.2 10.5 15.8 12 17C13.5 15.8 13.3 14.2 12 13Z" stroke="#B58A50" strokeWidth="1.3" />
      </svg>
    );
  }
  if (d === "south") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <polygon
          points="12,3 14.6,8.6 20.6,9.4 16.2,13.6 17.3,19.6 12,16.7 6.7,19.6 7.8,13.6 3.4,9.4 9.4,8.6"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="12" r="2.2" stroke="#B58A50" strokeWidth="1.2" />
      </svg>
    );
  }
  if (d === "south-west") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M3 18L9.5 8L14 14.5L16.5 11L21 18H3Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M5 20.5H19" stroke="#B58A50" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }
  if (d === "west") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="7.5" stroke="currentColor" strokeWidth="1.35" />
        <circle cx="12" cy="12" r="3" stroke="#B58A50" strokeWidth="1.3" />
        <path d="M12 4.5V7.5M12 16.5V19.5M4.5 12H7.5M16.5 12H19.5" stroke="#B58A50" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    );
  }
  // North-West
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M4 9H15.5A2.5 2.5 0 1 0 13 6.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M4 13H18.5A2.5 2.5 0 1 1 16 15.5" stroke="#B58A50" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M6 17H11.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Fine-line SVG icons for service & trust highlights.
 */
export function HeerAuthenticIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 3L19 6V11.5C19 16 16 19.5 12 21C8 19.5 5 16 5 11.5V6L12 3Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M9 12L11 14L15.5 9.5" stroke="#B58A50" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function HeerGuidanceIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 3L14.2 9.2L20.5 11.5L14.2 13.8L12 20L9.8 13.8L3.5 11.5L9.8 9.2L12 3Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="12" cy="11.5" r="2" stroke="#B58A50" strokeWidth="1.2" />
    </svg>
  );
}

export function HeerShippingIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M3 7H14V16H3V7Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M14 10H18.5L21 13V16H14V10Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="7" cy="17.5" r="1.8" stroke="#B58A50" strokeWidth="1.3" />
      <circle cx="17.5" cy="17.5" r="1.8" stroke="#B58A50" strokeWidth="1.3" />
    </svg>
  );
}

export function HeerSupportIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M4 12A8 8 0 0 1 20 12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <rect x="3" y="12" width="3.5" height="6" rx="1.5" stroke="#B58A50" strokeWidth="1.3" />
      <rect x="17.5" y="12" width="3.5" height="6" rx="1.5" stroke="#B58A50" strokeWidth="1.3" />
      <path d="M17.5 18C17.5 19.8 15.2 21 12.5 21" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export function HeerWhatsAppIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3.5A8.5 8.5 0 0 0 4.6 16.2L3.5 20.5L7.9 19.4A8.5 8.5 0 1 0 12 3.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M9.3 9.2C9.6 8.8 10.1 8.8 10.4 9.3L11 10.4C11.2 10.8 11.1 11.2 10.7 11.5L10.3 11.9C10.9 12.9 11.6 13.6 12.6 14.2L13 13.8C13.3 13.4 13.7 13.3 14.1 13.5L15.2 14.1C15.7 14.4 15.7 14.9 15.3 15.2C14.7 15.7 13.7 16 12.5 15.5C10.6 14.7 9 13.1 8.2 11.2C7.8 10.2 8.5 9.6 9.3 9.2Z"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HeerBotanicalCorner({ className = "w-28 h-28" }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 140" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <path d="M132 132C96 126 68 98 62 62C98 68 126 96 132 132Z" stroke="#B58A50" strokeWidth="0.9" strokeOpacity="0.45" />
      <path d="M132 132C106 112 88 86 86 48C110 72 126 100 132 132Z" stroke="#C98F91" strokeWidth="0.85" strokeOpacity="0.45" />
      <path d="M132 132C100 126 72 110 48 86C86 88 112 106 132 132Z" stroke="#C98F91" strokeWidth="0.85" strokeOpacity="0.45" />
      <circle cx="86" cy="48" r="2.2" fill="#B58A50" fillOpacity="0.55" />
      <circle cx="48" cy="86" r="2.2" fill="#B58A50" fillOpacity="0.55" />
      <circle cx="62" cy="62" r="2.8" fill="#51283F" fillOpacity="0.4" />
    </svg>
  );
}
