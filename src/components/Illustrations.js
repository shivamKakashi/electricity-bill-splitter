// Drawings for the landing page. Colours come from the theme (--ill-* in index.css).

function Window({ x, y, w = 44, h = 38, lit = true }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="4" fill={lit ? "var(--ill-light)" : "var(--ill-dark)"} stroke="var(--ill-frame)" strokeWidth="3" />
      <path d={`M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}`} stroke="var(--ill-frame)" strokeWidth="2" />
    </g>
  );
}

function Tag({ y, floor, amount }) {
  return (
    <g>
      <path d={`M334 ${y + 17}h30`} stroke="var(--ill-frame)" strokeWidth="2" strokeDasharray="3 4" />
      <rect x="364" y={y} width="104" height="36" rx="10" fill="var(--card)" stroke="var(--border)" strokeWidth="2" />
      <text x="376" y={y + 15} className="ill-label">{floor}</text>
      <text x="376" y={y + 30} className="ill-amount">{amount}</text>
    </g>
  );
}

// A three-floor house: one room on the first floor is empty (dark window), and
// each floor has its share of the bill tagged beside it.
export function HouseIllustration({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 480 380"
      role="img"
      aria-label="A three-floor house with each floor's share of the electricity bill beside it"
    >
      <circle cx="200" cy="190" r="165" fill="var(--highlight)" opacity="0.18" />
      <rect x="24" y="336" width="440" height="6" rx="3" fill="var(--ill-wall-2)" />

      {/* chimney, roof and walls */}
      <rect x="262" y="52" width="26" height="44" fill="var(--ill-wall-2)" stroke="var(--ill-frame)" strokeWidth="4" />
      <path d="M52 116 200 40l148 76z" fill="var(--ill-roof)" stroke="var(--ill-frame)" strokeWidth="4" strokeLinejoin="round" />
      <rect x="70" y="114" width="260" height="222" fill="var(--ill-wall)" stroke="var(--ill-frame)" strokeWidth="4" />
      <path d="M70 188h260M70 262h260" stroke="var(--ill-frame)" strokeWidth="3" />

      {/* second floor: one room and a bathroom */}
      <Window x={98} y={132} />
      <Window x={250} y={138} w={30} h={26} />

      {/* first floor: two rooms (one empty this month), kitchen and bathroom */}
      <Window x={98} y={206} />
      <Window x={168} y={206} lit={false} />
      <Window x={250} y={212} w={30} h={26} />

      {/* ground floor */}
      <Window x={98} y={280} />
      <Window x={168} y={280} />
      <rect x="246" y="280" width="44" height="56" rx="4" fill="var(--ill-wall-2)" stroke="var(--ill-frame)" strokeWidth="3" />
      <circle cx="281" cy="310" r="3" fill="var(--ill-frame)" />

      {/* electricity meter */}
      <rect x="22" y="232" width="34" height="44" rx="6" fill="var(--card)" stroke="var(--ill-frame)" strokeWidth="3" />
      <path d="M41 240 33 255h6l-3 13 10-17h-6z" fill="var(--highlight)" stroke="var(--ill-frame)" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M56 254h14" stroke="var(--ill-frame)" strokeWidth="3" />

      <Tag y={133} floor="Second floor" amount="₹316.50" />
      <Tag y={207} floor="First floor" amount="₹1,257.05" />
      <Tag y={281} floor="Ground floor" amount="₹707.45" />
    </svg>
  );
}

const ICONS = {
  upload: "M12 16V4m0 0-4 4m4-4 4 4M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4",
  meter: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 9 4-4M7 15h10",
  share: "M8 12h8M14 6l6 6-6 6M4 5v14",
  rooms: "M3 21V10l9-6 9 6v11M9 21v-6h6v6",
  empty: "M4 4l16 16M7 7v13h10V9M11 3h6v4",
  carry: "M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5",
  paid: "M5 12l4 4 10-10",
  scan: "M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10",
};

export function Icon({ name, size = 24 }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[name]} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
