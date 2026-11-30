// The site's own line icons, drawn for this project. Decorative: whatever an icon says is also said in words beside it, or in the label of
// the control it sits in.
const PATHS = {
  arrow: "M4 12h15M13 6l6 6-6 6",
  chevron: "M9.5 6l6 6-6 6",
  back: "M14.5 6l-6 6 6 6",
  wallet: "M4 7a2 2 0 0 1 2-2h11v3M4 7v10a2 2 0 0 0 2 2h14V8H6a2 2 0 0 1-2-1zM16 13.5h.01",
  coins: "M12 6c3.9 0 7-1.1 7-2.5S15.900 1 12 1 5 2.100 5 3.500 8.100 6 12 6zM5 3.5V8c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V3.5M5 8v4.5C5 13.9 8.1 15 12 15s7-1.1 7-2.5V8M5 12.5V17c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-4.5",
  code: "M8 8l-4 4 4 4M16 8l4 4-4 4M13.500 5l-3 14",
  braces: "M9 4H8a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2 2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h1M15 4h1a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2 2 2 0 0 0-2 2v4a2 2 0 0 1-2 2h-1",
  check: "M5 12.5l4.5 4.500L19 7",
  checkCircle: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12.200l2.800 2.800L16.2 9.600",
  alert: "M12 4l9 16H3l9-16zM12 10v4.500M12 17.500h.01",
  cross: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 9l6 6M15 9l-6 6",
  help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.600 9.500a2.500 2.500 0 0 1 4.8 1c0 1.700-2.400 2-2.400 3.500M12 17h.01",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01",
  shield: "M12 3l7 3v5.5c0 4.300-2.900 7.800-7 9.500-4.1-1.700-7-5.200-7-9.500V6l7-3zM8.800 12.200l2.300 2.300 4.300-4.600",
  link: "M10 14a4 4 0 0 0 5.700 0l2.800-2.800a4 4 0 0 0-5.700-5.700L11.500 6.800M14 10a4 4 0 0 0-5.700 0l-2.800 2.800a4 4 0 0 0 5.700 5.700l1.300-1.3",
  copy: "M9 9h10v11H9zM5 15V4h10",
  external: "M14 5h5v5M19 5l-8 8M18 14v5H5V6h5",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6L6 18",
  bolt: "M13 3L5 13.500h5.500L10 21l8-10.500h-5.5L13 3z",
  layers: "M12 4l9 4.500-9 4.500-9-4.500L12 4zM3 13l9 4.500 9-4.500M3 17l9 4.500 9-4.500",
  document: "M7 3h7l4 4v14H7zM14 3v4h4M9.500 12h6M9.500 16h6",
  server: "M4 4h16v6H4zM4 14h16v6H4zM7.500 7h.01M7.500 17h.01",
  gauge: "M4 18a8 8 0 1 1 16 0M12 18l4-5",
  power: "M12 3v8M7 6.500a8 8 0 1 0 10 0",
  queue: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.500V12l3 2",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.500 2.500 3.500 5.500 3.500 9s-1 6.500-3.500 9c-2.500-2.500-3.500-5.500-3.500-9s1-6.500 3.500-9z",
  key: "M8.500 19a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM11.700 11.300L20 3M16.500 6.500l3 3M14 9l2 2",
  sliders: "M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4M4 12h13M20 12h.01",
  plug: "M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0V8zM12 17v4",
  user: "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500a7.500 7.500 0 0 1 15 0",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M2 12h2M20 12h2M4.900 19.100l1.400-1.400M17.700 6.300l1.400-1.400",
  moon: "M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z",
  github: "M9 19c-4 1.300-4-2-6-2.500M15 21v-3.200c0-1 .1-1.400-.5-2 2.8-.3 5.500-1.400 5.500-6a4.600 4.600 0 0 0-1.300-3.200 4.300 4.300 0 0 0-.1-3.2s-1.1-.3-3.5 1.300a12 12 0 0 0-6.200 0C6.500 3.100 5.400 3.400 5.400 3.400a4.300 4.300 0 0 0-.1 3.200A4.600 4.600 0 0 0 4 9.800c0 4.6 2.7 5.700 5.500 6-.6.6-.6 1.2-.5 2V21",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg className={className ? `icon ${className}` : "icon"} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  );
}
