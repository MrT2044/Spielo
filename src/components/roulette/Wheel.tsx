"use client";

import { useImperativeHandle, useRef, useState, type Ref } from "react";
import { colorOf, WHEEL_ORDER } from "@/games/roulette/wheel";

const STEP = 360 / 37;
const FILL = { red: "#c8102e", black: "#141414", green: "#0a8a3a" };

export type WheelHandle = { spinTo: (n: number, ms: number) => Promise<void> };

function wedge(i: number, r1: number, r2: number) {
  const a0 = ((i - 0.5) * STEP - 90) * (Math.PI / 180);
  const a1 = ((i + 0.5) * STEP - 90) * (Math.PI / 180);
  const p = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  return `M ${p(r1, a0)} L ${p(r2, a0)} A ${r2} ${r2} 0 0 1 ${p(r2, a1)} L ${p(r1, a1)} A ${r1} ${r1} 0 0 0 ${p(r1, a0)} Z`;
}

/** Roulettekessel als SVG. Dreht mit Easing aus und stoppt exakt auf der Server-Zahl (Zeiger oben). */
export function Wheel({ ref, highlight }: { ref?: Ref<WheelHandle>; highlight: number | null }) {
  const [wheelDeg, setWheelDeg] = useState(0);
  const [ballDeg, setBallDeg] = useState(0);
  const [dur, setDur] = useState(0);
  const cur = useRef({ wheel: 0, ball: 0 });

  useImperativeHandle(ref, () => ({
    spinTo(n, ms) {
      const i = WHEEL_ORDER.indexOf(n as (typeof WHEEL_ORDER)[number]);
      const w = cur.current.wheel;
      const target = w + 4 * 360 + ((((-i * STEP - w) % 360) + 360) % 360);
      const b = cur.current.ball;
      const ballTarget = b - 6 * 360 - (((b % 360) + 360) % 360);
      cur.current = { wheel: target, ball: ballTarget };
      setDur(ms);
      setWheelDeg(target);
      setBallDeg(ballTarget);
      return new Promise((r) => setTimeout(r, ms + 50));
    },
  }));

  const ease = "cubic-bezier(0.1, 0.55, 0.12, 1)";
  return (
    <svg viewBox="-100 -100 200 200" className="h-full w-full drop-shadow-[0_6px_20px_rgba(0,0,0,0.8)]" role="img" aria-label="Roulettekessel">
      <defs>
        <radialGradient id="rw-wood" cx="50%" cy="50%" r="50%">
          <stop offset="0.75" stopColor="#5a3214" />
          <stop offset="1" stopColor="#2a1406" />
        </radialGradient>
        <radialGradient id="rw-cone" cx="45%" cy="40%" r="60%">
          <stop offset="0" stopColor="#f3d27a" />
          <stop offset="0.6" stopColor="#a8792a" />
          <stop offset="1" stopColor="#4a3210" />
        </radialGradient>
      </defs>
      <circle r="99" fill="url(#rw-wood)" />
      <g style={{ transform: `rotate(${wheelDeg}deg)`, transformBox: "view-box", transformOrigin: "0px 0px", transition: dur ? `transform ${dur}ms ${ease}` : undefined }}>
        <circle r="91" fill="#c9a24a" />
        {WHEEL_ORDER.map((n, i) => (
          <g key={n}>
            <path d={wedge(i, 58, 89)} fill={FILL[colorOf(n)]} stroke={highlight === n ? "#ffe14d" : "#d8b45a"} strokeWidth={highlight === n ? 2.5 : 0.8} />
            <text
              x="0"
              y="-79"
              transform={`rotate(${i * STEP})`}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="7.5"
              fontWeight="700"
              fill="#fff"
              fontFamily="ui-sans-serif, system-ui, sans-serif"
            >
              {n}
            </text>
          </g>
        ))}
        <circle r="58" fill="none" stroke="#d8b45a" strokeWidth="1.2" />
        <circle r="50" fill="url(#rw-cone)" stroke="#3a250c" strokeWidth="1.5" />
        {[0, 90, 180, 270].map((a) => (
          <rect key={a} x="-3" y="-46" width="6" height="30" rx="3" fill="#e9c66b" stroke="#3a250c" strokeWidth="1" transform={`rotate(${a + 45})`} />
        ))}
        <circle r="12" fill="#e9c66b" stroke="#3a250c" strokeWidth="1.5" />
      </g>
      <g style={{ transform: `rotate(${ballDeg}deg)`, transformBox: "view-box", transformOrigin: "0px 0px", transition: dur ? `transform ${dur}ms ${ease}` : undefined }}>
        <circle cx="0" cy="-64" r="4.2" fill="#fafafa" stroke="#999" strokeWidth="0.6" />
        <circle cx="-1.2" cy="-65.3" r="1.3" fill="#fff" />
      </g>
      {/* Zeiger */}
      <path d="M -6 -100 L 6 -100 L 0 -89 Z" fill="#ffe14d" stroke="#3a250c" strokeWidth="1" />
    </svg>
  );
}
