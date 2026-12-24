import React from "react";
import { DieShape } from "./Die";
import { useSettings } from "./settings";

const star = (x, y, r) => {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = (Math.PI * i) / 5 - Math.PI / 2;
    const radius = i % 2 ? r * 0.42 : r;
    return `${x + Math.cos(angle) * radius},${y + Math.sin(angle) * radius}`;
  });
  return <polygon points={points.join(" ")} />;
};

const SmallDie = ({ x, y, turn, value, numbers }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(0.5)`}>
    <g transform="translate(-50 -50)">
      <DieShape value={value} numbers={numbers} />
    </g>
  </g>
);

// The picture on the front of the box.
export const Label = () => {
  const { numbers } = useSettings();
  return (
    <svg className="emblem" viewBox="0 0 360 204" aria-hidden="true">
      <circle cx="180" cy="106" r="92" className="ring" />
      <circle cx="180" cy="106" r="80" className="disc" />
      <g transform="rotate(38 180 106)">
        <rect x="174" y="22" width="13" height="178" rx="2" className="wood" />
        <g className="flame" style={{ transformOrigin: "180px 26px" }}>
          <path
            d="M180 40c-26-4-24-32-3-64 6 21 29 33 23 52-4 10-12 13-20 12z"
            className="outer"
          />
          <path
            d="M181 36c-12-3-11-17 1-34 3 11 14 18 11 27-2 6-7 8-12 7z"
            className="inner"
          />
        </g>
      </g>
      <g transform="translate(180 112) rotate(-9)">
        <g transform="translate(-50 -50)">
          <DieShape value={5} numbers={numbers} />
        </g>
      </g>
      <SmallDie x={44} y={62} turn={-15} value={1} numbers={numbers} />
      <SmallDie x={58} y={148} turn={11} value={2} numbers={numbers} />
      <SmallDie x={302} y={148} turn={-10} value={3} numbers={numbers} />
      <SmallDie x={316} y={62} turn={14} value={6} numbers={numbers} />
      <g className="stars">
        {star(26, 107, 9)}
        {star(334, 107, 9)}
      </g>
    </svg>
  );
};
