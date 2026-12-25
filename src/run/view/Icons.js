import React from "react";

// Small one-colour signs, on a 24 x 24 square, filled with the text colour.
const SHAPES = {
  health: (
    <path d="M12 21C4 15 1.5 11 2 7.5 2.6 3 8.5 2 12 6.5 15.5 2 21.4 3 22 7.5c.5 3.5-2 7.5-10 13.5z" />
  ),
  coin: (
    <path
      fillRule="evenodd"
      d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21zm0 3.2a7.3 7.3 0 1 1 0 14.6 7.3 7.3 0 0 1 0-14.6zM10.3 8v1.7h1V16h2.4V8z"
    />
  ),
  block: <path d="M12 1.5l9 3v7c0 6-4 9.5-9 11.5-5-2-9-5.5-9-11.5v-7z" />,
  attack: (
    <path d="M21.5 2.5l-6 .8L7 12l-2-2-2 2 3 3-4 4 3 3 4-4 3 3 2-2-2-2 8.7-8.5z" />
  ),
  heat: (
    <path d="M11.5 23C4 21 3 14 6 9.5c.5 2 1.5 3 3 3.5C8 8 10 3.5 14 1c0 5 6.5 7.5 6.5 14 0 5-4 8.5-9 8z" />
  ),
  web: (
    <path
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      d="M12 1v22M2 6l20 12M22 6L2 18M12 6l5 3v6l-5 3-5-3V9zM12 2.5l8.5 5v9L12 21.5l-8.5-5v-9z"
    />
  ),
  damp: (
    <path d="M12 1.5c3 5.5 7.5 9 7.5 14a7.5 7.5 0 0 1-15 0c0-5 4.5-8.5 7.5-14z" />
  ),
  soot: (
    <path d="M6 18a4.5 4.5 0 0 1-1-8.8A5.5 5.5 0 0 1 15 6a4.5 4.5 0 0 1 5.5 5.5A4 4 0 0 1 19 19c-2 2.5-5 2.5-6.5.8C10.5 21.5 7 21 6 18z" />
  ),
  up: <path d="M12 2l9 9.5h-5V22H8V11.5H3z" />,
  heal: <path d="M9 2.5h6V9h6.5v6H15v6.5H9V15H2.5V9H9z" />,
  steal: (
    <path d="M8 2h8l-2 4.5c5 2 7.5 7 7.5 10.5 0 4-3 5-9.5 5s-9.5-1-9.5-5C2.5 13.5 5 8.5 10 6.5z" />
  ),
  charge: (
    <path d="M3 9h4l7-6v18l-7-6H3zM17 7l5-3v2.5L17.5 9zM17.5 11H23v2h-5.5zM17 17l.5-2 4.5 2.5V20z" />
  ),
  snatch: (
    <path
      d="M4 4h16v16H4zM8.2 6.5a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zm7.6 7.4a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z"
      fillRule="evenodd"
    />
  ),
  // Stops on the map
  fight: (
    <path d="M21.5 2.5l-6 .8L7 12l-2-2-2 2 3 3-4 4 3 3 4-4 3 3 2-2-2-2 8.7-8.5z" />
  ),
  elite: (
    <path
      fillRule="evenodd"
      d="M12 1.5c6.5 0 10 4 10 9 0 3.5-1.5 5.5-4 7v4.5H6v-4.5c-2.5-1.5-4-3.5-4-7 0-5 3.5-9 10-9zM8 9.5a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6zm8 0a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6zM12 14l-1.5 3h3z"
    />
  ),
  shop: (
    <path
      fillRule="evenodd"
      d="M3 2.5h18l2 6.5c0 2-1.5 3-3 3v10H4V12c-1.5 0-3-1-3-3zM7 13v6h6v-6z"
    />
  ),
  event: (
    <path d="M12 1.5c-4.5 0-7.5 2.5-7.5 6.5H9c0-1.7 1-2.7 3-2.7s3 1 3 2.4c0 3-5.2 3-5.2 8h4.4c0-3.7 5.3-3.7 5.3-8.5 0-3.7-3-5.7-7.5-5.7zM12 17.5a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2z" />
  ),
  chest: (
    <path
      fillRule="evenodd"
      d="M2 5h20v14H2zm3 3v8h9V8zm12 0v8h2V8zM9.5 9l1 2 2 .3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1L6.5 11.3l2-.3z"
    />
  ),
  rest: (
    <path d="M12 1c1 4 6 6 6 11 0 3.5-2.7 5.5-6 5.5S6 15.5 6 12c0-2 1-3.5 2-4.5.3 1.2 1 2 2 2.3C9.5 6.5 10.5 3 12 1zM2 18.5l2-1.5 8 2.5 8-2.5 2 1.5-5 2 5 2-2 1-8-2-8 2-2-1 5-2z" />
  ),
  boss: <path d="M2 20L1 6l6 5 5-9 5 9 6-5-1 14z" />,
  dice: (
    <path
      fillRule="evenodd"
      d="M4 2h16l2 2v16l-2 2H4l-2-2V4zM7.5 5.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm4.5 4.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"
    />
  ),
  menu: <path d="M2 4h20v3.5H2zM2 10.25h20v3.5H2zM2 16.5h20V20H2z" />,
  lock: (
    <path
      fillRule="evenodd"
      d="M6 10V7a6 6 0 0 1 12 0v3h2v12H4V10zm3 0h6V7a3 3 0 0 0-6 0z"
    />
  ),
};

export const Icon = ({ name }) => (
  <svg className={`icon i-${name}`} viewBox="0 0 24 24" aria-hidden="true">
    {SHAPES[name]}
  </svg>
);
