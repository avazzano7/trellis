import { useId } from "react";
import "./logo.css";

const DIAMOND = "M167 133.5L193 159.5L167 185.5L141 159.5Z";
const ARMS = [
  { line: "M167 42V107L119.7 154.3", ring: [167, 33] },
  { line: "M289 159.5H219.5L175.5 115.5", ring: [298, 159.5] },
  { line: "M167 276V213L211 169", ring: [167, 285] },
  { line: "M45 159.5H111.5L157.7 205.7", ring: [36, 159.5] },
];
const CORNERS = [
  {
    line: "M141.5 76V101.5L112.5 130.5H74",
    rings: [
      [141.5, 69.5],
      [67, 130.5],
    ],
  },
  {
    line: "M193 76V102L221.5 130.5H261",
    rings: [
      [193, 69.5],
      [267.5, 130.5],
    ],
  },
  {
    line: "M193 243V216.5L221.5 188H261",
    rings: [
      [193, 249.5],
      [267.5, 188],
    ],
  },
  {
    line: "M141.5 243V217L112.5 188H74",
    rings: [
      [141.5, 249.5],
      [67, 188],
    ],
  },
];
const THIN = { line: 9, arm: [11.5, 8], corner: [8.6, 7.3] };
const BOLD = { line: 13, arm: [12.5, 11.5], corner: [10, 10.5] };

// Small logos use bolder lines so that they stay readable.
export default function Logo({ size, className = "" }) {
  const gradient = useId();
  const weight = size < 60 ? BOLD : THIN;

  function drawRing([x, y], [radius, width], order) {
    return (
      <circle
        key={`${x} ${y}`}
        cx={x}
        cy={y}
        r={radius}
        strokeWidth={width}
        style={{ "--order": order }}
      />
    );
  }

  return (
    <svg
      className={`logo ${className}`}
      width={size}
      height={size}
      viewBox="17 9 300 301"
      fill="none"
      stroke={`url(#${gradient})`}
      strokeWidth={weight.line}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={gradient}
          gradientUnits="userSpaceOnUse"
          x1="167"
          y1="18"
          x2="167"
          y2="300"
        >
          <stop offset="0" stopColor="#45cdf2" />
          <stop offset="0.28" stopColor="#4f9ff7" />
          <stop offset="0.45" stopColor="#6f70f8" />
          <stop offset="0.62" stopColor="#8a52f5" />
          <stop offset="1" stopColor="#9a4df2" />
        </linearGradient>
      </defs>
      <path className="logo-diamond" d={DIAMOND} />
      <g className="logo-arms">
        {ARMS.map(({ line }) => (
          <path key={line} pathLength="1" d={line} />
        ))}
      </g>
      <g className="logo-corners">
        {CORNERS.map(({ line }) => (
          <path key={line} pathLength="1" d={line} />
        ))}
      </g>
      <g className="logo-rings">
        {ARMS.map(({ ring }, index) => drawRing(ring, weight.arm, index))}
        {CORNERS.flatMap(({ rings }) => rings).map((ring, index) =>
          drawRing(ring, weight.corner, ARMS.length + index),
        )}
      </g>
    </svg>
  );
}
