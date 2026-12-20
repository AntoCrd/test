import React from "react";

export const Bookmark: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M6 3.5h12a1 1 0 0 1 1 1V21l-7-4.2L5 21V4.5a1 1 0 0 1 1-1z" fill={color} />
  </svg>
);

export const Verified: React.FC<{ size: number; color: string }> = ({ size, color }) => {
  // rosette à 12 pointes arrondies
  const pts: string[] = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? 11.5 : 9.6;
    pts.push(`${12 + r * Math.cos(a)},${12 + r * Math.sin(a)}`);
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <polygon points={pts.join(" ")} fill={color} stroke={color} strokeWidth={1.6} strokeLinejoin="round" />
      <path d="M7.6 12.3l2.9 2.9 5.9-6" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export const Heart: React.FC<{ size: number; color: string; fill?: string }> = ({ size, color, fill = "none" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path
      d="M12 20.5s-7.5-4.4-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.8-7.5 10.2-7.5 10.2z"
      fill={fill}
      stroke={color}
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
  </svg>
);

export const Bubble: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M4.5 11.5a7.5 7 0 1 1 3.3 5.8L4 18.5l1.1-3.6a6.8 6.8 0 0 1-.6-3.4z" fill="none" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
  </svg>
);

export const Repeat: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 10V8.5A2.5 2.5 0 0 1 7.5 6H18l-3-3M19 14v1.5a2.5 2.5 0 0 1-2.5 2.5H6l3 3" />
  </svg>
);

export const Share: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3.5v11M7.5 8 12 3.5 16.5 8M5 13v5.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V13" />
  </svg>
);
