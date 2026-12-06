import type { ReactNode } from "react";

const SCALE = 256 / 24;

/**
 * Every icon is authored in a 24x24 coordinate grid (4px padding, artwork in
 * 4..20), then scaled into a 256x256 SVG. CSS renders the toolbar icon at the
 * same 24px size as before.
 */
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width={256}
      height={256}
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g transform={`scale(${SCALE})`}>{children}</g>
    </svg>
  );
}

export const BoldIcon = () => (
  <Icon>
    <path d="M7 5h5.4a3.3 3.3 0 0 1 0 6.6H7z" />
    <path d="M7 11.6h6.2a3.7 3.7 0 0 1 0 7.4H7z" />
  </Icon>
);

export const HeaderIcon = () => (
  <Icon>
    <path d="M5 5v12M12 5v12M5 11h7" />
    <text
      x="13.2"
      y="18.5"
      fill="currentColor"
      stroke="none"
      fontSize="6.5"
      fontWeight="700"
      fontFamily="ui-sans-serif, system-ui, sans-serif"
    >
      3
    </text>
  </Icon>
);

export const ItalicIcon = () => (
  <Icon>
    <path d="M10 5h7M7 19h7M13.5 5l-3 14" />
  </Icon>
);

export const QuoteIcon = () => (
  <Icon>
    <path d="M6 7h5v5H8l-2 4zM13 7h5v5h-3l-2 4z" />
  </Icon>
);

export const LinkIcon = () => (
  <Icon>
    <path d="M10.5 13.5a3.5 3.5 0 0 0 5 0l2-2a3.5 3.5 0 0 0-5-5l-1 1" />
    <path d="M13.5 10.5a3.5 3.5 0 0 0-5 0l-2 2a3.5 3.5 0 0 0 5 5l1-1" />
  </Icon>
);

export const UnorderedListIcon = () => (
  <Icon>
    <circle cx="6" cy="7" r="1" fill="currentColor" stroke="none" />
    <circle cx="6" cy="12" r="1" fill="currentColor" stroke="none" />
    <circle cx="6" cy="17" r="1" fill="currentColor" stroke="none" />
    <path d="M10 7h8M10 12h8M10 17h8" />
  </Icon>
);

export const OrderedListIcon = () => (
  <Icon>
    <path d="M10 7h8M10 12h8M10 17h8" />
    <text
      x="5"
      y="9"
      fill="currentColor"
      stroke="none"
      fontSize="5"
      fontFamily="ui-monospace, monospace"
    >
      1
    </text>
    <text
      x="5"
      y="14"
      fill="currentColor"
      stroke="none"
      fontSize="5"
      fontFamily="ui-monospace, monospace"
    >
      2
    </text>
    <text
      x="5"
      y="19"
      fill="currentColor"
      stroke="none"
      fontSize="5"
      fontFamily="ui-monospace, monospace"
    >
      3
    </text>
  </Icon>
);

export const TaskListIcon = () => (
  <Icon>
    <rect x="5" y="5.5" width="4" height="4" rx="1" />
    <path d="M6 7.5l1 1 2-2M11.5 7.5h7" />
    <rect x="5" y="10.5" width="4" height="4" rx="1" />
    <path d="M11.5 12.5h7" />
    <rect x="5" y="15.5" width="4" height="4" rx="1" />
    <path d="M11.5 17.5h7" />
  </Icon>
);
