import React from 'react';
import {
  Apple,
  Beef,
  Carrot,
  Coffee,
  Fish,
  Milk,
  Package,
  UtensilsCrossed,
} from 'lucide-react';

/**
 * Returns a food-category-specific icon for crisp visual scanning across tables and cards.
 */
export function CategoryIcon({ category, size = 18 }) {
  switch (category) {
    case 'Dairy':
      return <Milk size={size} />;
    case 'Meat & Poultry':
      return <Beef size={size} />;
    case 'Seafood':
      return <Fish size={size} />;
    case 'Vegetables':
      return <Carrot size={size} />;
    case 'Fruits':
      return <Apple size={size} />;
    case 'Cooked / Prepared':
      return <UtensilsCrossed size={size} />;
    case 'Beverages':
      return <Coffee size={size} />;
    default:
      return <Package size={size} />;
  }
}

/**
 * Custom forest-green & beige cold-storage illustration for the brand header and Dashboard hero.
 */
export function ColdStorageHeroIllustration() {
  return (
    <svg
      width="176"
      height="118"
      viewBox="0 0 176 118"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Background rounded beige plate */}
      <rect x="8" y="10" width="160" height="98" rx="18" fill="#F7F4EB" fillOpacity="0.14" />
      {/* Cold storage cabinet */}
      <rect
        x="24"
        y="18"
        width="64"
        height="82"
        rx="10"
        fill="#F7F4EB"
        stroke="#B7E4C7"
        strokeWidth="2"
      />
      <line x1="24" y1="46" x2="88" y2="46" stroke="#D3CBB9" strokeWidth="1.5" />
      <line x1="24" y1="72" x2="88" y2="72" stroke="#D3CBB9" strokeWidth="1.5" />
      {/* Shelf food items inside chiller */}
      {/* Milk carton */}
      <rect x="33" y="26" width="12" height="16" rx="2" fill="#2D6A4F" />
      <path d="M33 26L39 21L45 26H33Z" fill="#52B788" />
      {/* Apple & greens */}
      <circle cx="57" cy="36" r="6" fill="#E76F51" />
      <path d="M57 30C57 28 59 27 61 27" stroke="#2D6A4F" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="74" cy="36" r="6" fill="#52B788" />
      {/* Tray on middle shelf */}
      <rect x="33" y="56" width="24" height="10" rx="3" fill="#40916C" />
      <rect x="62" y="54" width="17" height="12" rx="3" fill="#E9C46A" />
      {/* Bottom crate */}
      <rect x="33" y="79" width="46" height="13" rx="3" fill="#D8F3DC" stroke="#2D6A4F" strokeWidth="1.2" />

      {/* Sensor & Thermometer Card */}
      <rect
        x="100"
        y="24"
        width="56"
        height="70"
        rx="12"
        fill="#FFFFFF"
        fillOpacity="0.96"
      />
      {/* Leaf emblem */}
      <path
        d="M118 42C118 35.5 123.5 31 131 31C131 38.5 125.5 44 118 44V42Z"
        fill="#2D6A4F"
      />
      <path d="M118 44L114 48" stroke="#2D6A4F" strokeWidth="1.8" strokeLinecap="round" />
      {/* Snowflake circle */}
      <circle cx="141" cy="38" r="7" fill="#E8F5EE" />
      <path
        d="M141 33V43M136 38H146M137.5 34.5L144.5 41.5M144.5 34.5L137.5 41.5"
        stroke="#2D6A4F"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      {/* Mini gauge bars */}
      <rect x="111" y="56" width="34" height="6" rx="3" fill="#EFEAE0" />
      <rect x="111" y="56" width="24" height="6" rx="3" fill="#40916C" />
      <rect x="111" y="68" width="34" height="6" rx="3" fill="#EFEAE0" />
      <rect x="111" y="68" width="28" height="6" rx="3" fill="#52B788" />
      <rect x="111" y="80" width="22" height="5" rx="2.5" fill="#B7E4C7" />
    </svg>
  );
}

/**
 * Compact vector illustration for empty states.
 */
export function FreshBasketIllustration({ size = 76 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="40" cy="40" r="36" fill="#EFEAE0" />
      <path
        d="M22 36H58L53 56C52.5 58 50.8 59.5 48.7 59.5H31.3C29.2 59.5 27.5 58 27 56L22 36Z"
        fill="#2D6A4F"
      />
      <path d="M29 36L35 23M51 36L45 23" stroke="#1B4332" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="34" cy="31" r="6" fill="#E76F51" />
      <circle cx="46" cy="31" r="6" fill="#52B788" />
      <rect x="19" y="34" width="42" height="5" rx="2.5" fill="#1B4332" />
    </svg>
  );
}
