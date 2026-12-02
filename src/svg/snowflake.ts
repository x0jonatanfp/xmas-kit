export const SNOWFLAKE_PATH = [
  "M12 3V21M4.21 7.5L19.79 16.5M4.21 16.5L19.79 7.5",
  "M10.16 4.66L12 6.5L13.84 4.66",
  "M17.44 6.74L16.76 9.25L19.28 9.92",
  "M19.28 14.08L16.76 14.75L17.44 17.26",
  "M13.84 19.34L12 17.5L10.16 19.34",
  "M6.56 17.26L7.24 14.75L4.72 14.08",
  "M4.72 9.92L7.24 9.25L6.56 6.74",
].join("");

export const SNOWFLAKE_ICON = [
  '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"',
  ' stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"',
  ' aria-hidden="true" focusable="false">',
  `<path d="${SNOWFLAKE_PATH}"/>`,
  "</svg>",
].join("");
