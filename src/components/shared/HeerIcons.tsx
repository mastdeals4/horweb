/**
 * Unified fine-line antique-gold & aubergine SVG brand marks and Vastu icons.
 */

export function HeerLotusLogo({ className = "w-9 h-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 44" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      {/* Center lotus petal */}
      <path
        d="M32 6C27 14 25 22 32 32C39 22 37 14 32 6Z"
        stroke="#B58A50"
        strokeWidth="1.6"
        strokeLinejoin="round"
        fill="#E8CBB5"
        fillOpacity="0.35"
      />
      {/* Inner left & right petals */}
      <path
        d="M32 32C22 28 17 20 19 12C24 16 28 23 32 32Z"
        stroke="#B58A50"
        strokeWidth="1.5"
        strokeLinejoin="round"
        fill="#E8CBB5"
        fillOpacity="0.22"
      />
      <path
        d="M32 32C42 28 47 20 45 12C40 16 36 23 32 32Z"
        stroke="#B58A50"
        strokeWidth="1.5"
        strokeLinejoin="round"
        fill="#E8CBB5"
        fillOpacity="0.22"
      />
      {/* Outer petals */}
      <path
        d="M32 33C19 32 10 26 8 18C14 19 23 24 32 33Z"
        stroke="#51283F"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M32 33C45 32 54 26 56 18C50 19 41 24 32 33Z"
        stroke="#51283F"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Delicate base arc */}
      <path d="M18 37C24 39.5 40 39.5 46 37" stroke="#B58A50" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export function HeerVastuCompass({ className = "w-full h-full" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <g className="origin-center animate-compass-slow">
        <circle cx="200" cy="200" r="186" stroke="#B58A50" strokeWidth="1" strokeDasharray="5 7" opacity="0.45" />
        <circle cx="200" cy="200" r="158" stroke="#B58A50" strokeWidth="0.9" opacity="0.4" />
        <circle cx="200" cy="200" r="120" stroke="#C98F91" strokeWidth="0.8" strokeDasharray="3 5" opacity="0.45" />
        {Array.from({ length: 32 }).map((_, i) => {
          const a = (i * 360) / 32;
          const r = (a * Math.PI) / 180;
          const r1 = 158;
          const r2 = i % 4 === 0 ? 142 : 151;
          return (
            <line
              key={i}
              x1={200 + r1 * Math.sin(r)}
              y1={200 - r1 * Math.cos(r)}
              x2={200 + r2 * Math.sin(r)}
              y2={200 - r2 * Math.cos(r)}
              stroke="#B58A50"
              strokeWidth={i % 4 === 0 ? "1.3" : "0.7"}
              opacity="0.55"
            />
          );
        })}
      </g>
      <line x1="200" y1="20" x2="200" y2="380" stroke="#B58A50" strokeWidth="0.8" opacity="0.35" />
      <line x1="20" y1="200" x2="380" y2="200" stroke="#B58A50" strokeWidth="0.8" opacity="0.35" />
      <line x1="72" y1="72" x2="328" y2="328" stroke="#C98F91" strokeWidth="0.7" opacity="0.35" />
      <line x1="328" y1="72" x2="72" y2="328" stroke="#C98F91" strokeWidth="0.7" opacity="0.35" />
      {/* 8-point aubergine & rose star */}
      <polygon points="200,44 214,158 200,174 186,158" fill="#51283F" opacity="0.85" />
      <polygon points="200,356 186,242 200,226 214,242" fill="#C98F91" opacity="0.7" />
      <polygon points="356,200 242,186 226,200 242,214" fill="#51283F" opacity="0.72" />
      <polygon points="44,200 158,214 174,200 158,186" fill="#C98F91" opacity="0.6" />
      <polygon points="304,96 228,184 212,188 216,172" fill="#E8CBB5" opacity="0.85" />
      <polygon points="96,304 172,216 188,212 184,228" fill="#E8CBB5" opacity="0.85" />
      <polygon points="96,96 184,172 188,188 172,184" fill="#E8CBB5" opacity="0.85" />
      <polygon points="304,304 216,228 212,212 228,216" fill="#E8CBB5" opacity="0.85" />
      {/* Center home motif */}
      <circle cx="200" cy="200" r="28" fill="#F7F2EA" stroke="#B58A50" strokeWidth="1.5" />
      <path d="M188 203L200 191L212 203V213H188V203Z" stroke="#51283F" strokeWidth="1.6" strokeLinejoin="round" fill="#E8CBB5" fillOpacity="0.45" />
    </svg>
  );
}
