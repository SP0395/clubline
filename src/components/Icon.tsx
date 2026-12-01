import type { SVGProps } from "react";

export type IconName =
  | "grid"
  | "globe"
  | "layout"
  | "users"
  | "user"
  | "trophy"
  | "calendar"
  | "whistle"
  | "list"
  | "news"
  | "image"
  | "spark"
  | "palette"
  | "search"
  | "cart"
  | "credit"
  | "shield"
  | "chat"
  | "bell"
  | "chart"
  | "history"
  | "settings"
  | "layers"
  | "puzzle"
  | "monitor"
  | "database"
  | "folder"
  | "domain"
  | "home"
  | "plus"
  | "arrow"
  | "check"
  | "bolt"
  | "external"
  | "logout"
  | "eye"
  | "menu"
  | "close"
  | "trash"
  | "copy"
  | "up"
  | "down"
  | "drag"
  | "undo"
  | "redo"
  | "publish"
  | "mobile"
  | "tablet"
  | "desktop"
  | "lock"
  | "star";

const paths: Record<IconName, string> = {
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c2.4 2.5 3.6 5.5 3.6 9s-1.2 6.5-3.6 9c-2.4-2.5-3.6-5.5-3.6-9S9.6 5.5 12 3Z",
  layout: "M4 5h16v14H4zM4 10h16M10 10v9",
  users: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 19c0-3 2.7-5 6-5s6 2 6 5M16 11a3 3 0 1 0 0-6M16 14c3 0 6 2 6 5",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 20c0-3.6 3.6-6 8-6s8 2.4 8 6",
  trophy: "M8 4h8v4a4 4 0 0 1-8 0zM8 5H4v2a4 4 0 0 0 4 4M16 5h4v2a4 4 0 0 1-4 4M12 12v5M8 21h8M9 21v-4h6v4",
  calendar: "M4 5h16v15H4zM4 9h16M8 3v4M16 3v4",
  whistle: "M14 8h6l-2 4h-4M4 13a5 5 0 1 0 10 0 5 5 0 0 0-10 0ZM14 13h6",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  news: "M4 5h13v14H4zM17 9h3v8a2 2 0 0 1-3 2M7 8h7M7 12h7M7 16h4",
  image: "M4 5h16v14H4zM4 15l4-4 3 3 3-3 6 5M15 9h.01",
  spark: "M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3",
  palette: "M12 21a9 9 0 1 1 9-9c0 2.5-2 3-4 3h-2a2 2 0 0 0-1 3.8A2 2 0 0 1 12 21ZM8 8h.01M6 12h.01M9 16h.01M13 7h.01",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16 16l4 4",
  cart: "M3 4h2l2.4 11h11L21 8H6M9 20h.01M18 20h.01",
  credit: "M3 6h18v12H3zM3 10h18M7 15h3",
  shield: "M12 3l8 3v6c0 4.5-3.2 7.6-8 9-4.8-1.4-8-4.5-8-9V6z",
  chat: "M4 5h16v11H9l-5 4z",
  bell: "M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4",
  chart: "M4 20V6M4 20h16M8 16v-4M12 16V9M16 16v-7",
  history: "M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 8v5l3 2",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19 12a7 7 0 0 0-.1-1l2-1.6-2-3.4-2.3.9a7 7 0 0 0-1.7-1L14.6 3h-4l-.4 2.9a7 7 0 0 0-1.7 1L6 6 4 9.4 6.1 11a7 7 0 0 0 0 2L4 14.6 6 18l2.4-.9a7 7 0 0 0 1.7 1l.4 2.9h4l.4-2.9a7 7 0 0 0 1.7-1l2.4.9 2-3.4-2.1-1.6c.06-.3.1-.6.1-1Z",
  layers: "M12 3 3 8l9 5 9-5zM3 13l9 5 9-5M3 18l9 5 9-5",
  puzzle: "M9 4h6v3a2 2 0 1 0 4 0h2v5h-3a2 2 0 1 0 0 4h3v4h-6v-2a2 2 0 1 0-4 0v2H5v-5h2a2 2 0 1 0 0-4H5V4h4V2a2 2 0 1 1 4 0z",
  monitor: "M3 5h18v11H3zM8 21h8M12 16v5",
  database: "M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3ZM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3",
  folder: "M3 6h6l2 2h10v11H3z",
  domain: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c2.4 2.5 3.6 5.5 3.6 9s-1.2 6.5-3.6 9",
  home: "M4 11 12 4l8 7v9H4zM9 20v-6h6v6",
  plus: "M12 5v14M5 12h14",
  arrow: "M5 12h14M13 6l6 6-6 6",
  check: "M5 13l4 4L19 7",
  bolt: "M13 3 5 14h6l-1 7 8-11h-6z",
  external: "M14 4h6v6M20 4l-8 8M18 14v6H4V6h6",
  logout: "M15 4h5v16h-5M10 8l4 4-4 4M14 12H3",
  eye: "M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6L6 18",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6",
  copy: "M8 8h12v12H8zM4 16V4h12",
  up: "M12 19V5M6 11l6-6 6 6",
  down: "M12 5v14M6 13l6 6 6-6",
  drag: "M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01",
  undo: "M9 7 4 12l5 5M4 12h10a6 6 0 0 1 0 12",
  redo: "M15 7l5 5-5 5M20 12H10a6 6 0 0 0 0 12",
  publish: "M12 19V5M6 11l6-6 6 6M4 21h16",
  mobile: "M8 3h8v18H8zM11 18h2",
  tablet: "M5 3h14v18H5zM11 18h2",
  desktop: "M3 4h18v12H3zM8 20h8M12 16v4",
  lock: "M6 10h12v10H6zM9 10V7a3 3 0 0 1 6 0v3M12 14v3",
  star: "M12 3l2.8 5.9 6.2.9-4.5 4.4 1.1 6.3L12 17.6 6.4 20.5l1.1-6.3L3 9.8l6.2-.9z",
};

export function Icon({ name, size = 16, ...props }: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d={paths[name]} />
    </svg>
  );
}
