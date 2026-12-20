import React from "react";

type P = { size: number; color?: string };
const S: React.FC<P & { children: React.ReactNode }> = ({ size, color = "#fff", children }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);

export const ShareIcon: React.FC<P> = (p) => (
  <S {...p}>
    <path d="M12 3.5v11M8 7.5l4-4 4 4M6.5 11H5.5a1 1 0 0 0-1 1v7.5a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1V12a1 1 0 0 0-1-1h-1" />
  </S>
);
export const HeartIcon: React.FC<P & { fill?: number }> = ({ fill = 0, ...p }) => (
  <S {...p}>
    <path d="M12 20s-7.5-4.4-7.5-10.1A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.5C19.5 15.6 12 20 12 20z" fill={p.color ?? "#fff"} fillOpacity={fill} />
  </S>
);
export const InfoIcon: React.FC<P> = (p) => (
  <S {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 11v5.2M12 7.9v.1" strokeWidth={2} />
  </S>
);
export const TrashIcon: React.FC<P> = (p) => (
  <S {...p}>
    <path d="M4.5 6.5h15M9.5 6.5V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1.5M6.5 6.5l.8 12.6a1 1 0 0 0 1 .9h7.4a1 1 0 0 0 1-.9l.8-12.6" />
  </S>
);
export const ChevronLeft: React.FC<P> = (p) => (
  <S {...p}>
    <path d="M14.5 5.5 8 12l6.5 6.5" strokeWidth={2.2} />
  </S>
);
export const Flashlight: React.FC<P> = (p) => (
  <S {...p}>
    <path d="M8 3.5h8v3.2l-2 3V20a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V9.7l-2-3z" />
    <path d="M12 13v2" />
  </S>
);
export const Camera: React.FC<P> = (p) => (
  <S {...p}>
    <path d="M4 8.5a1.5 1.5 0 0 1 1.5-1.5h2.2l1.5-2h5.6l1.5 2h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
    <circle cx="12" cy="12.8" r="3.4" />
  </S>
);
/** Cadenas ; open 0..1 fait monter l'anse. */
export const Padlock: React.FC<P & { open?: number }> = ({ open = 0, ...p }) => (
  <S {...p}>
    <rect x="5.5" y="10.5" width="13" height="9.5" rx="2" fill={p.color ?? "#fff"} />
    <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0V10.5" transform={`translate(${open * 3.5} ${-open * 3})`} strokeWidth={2} />
  </S>
);
