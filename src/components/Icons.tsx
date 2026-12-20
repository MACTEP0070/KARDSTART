import type { ReactNode, SVGProps } from 'react'

type IconName =
  | 'home'
  | 'cases'
  | 'merge'
  | 'battle'
  | 'auction'
  | 'sparkle'
  | 'arrow'
  | 'chest'
  | 'wallet'
  | 'flame'
  | 'check'
  | 'snowflake'
  | 'anvil'
  | 'back'
  | 'copy'
  | 'mail'
  | 'telegram'
  | 'volume'
  | 'chevron'
  | 'close'
  | 'map'

const paths: Record<IconName, ReactNode> = {
  home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-6h6v6" /></>,
  cases: <><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" /><path d="m4.5 7.5 7.5 4 7.5-4M12 12v9" /></>,
  merge: <><path d="M7 3v5a4 4 0 0 0 4 4h2a4 4 0 0 1 4 4v5" /><path d="m13 18 4 3 4-3M17 3v5a4 4 0 0 1-4 4" /><path d="M7 3 4 6m3-3 3 3" /></>,
  battle: <><path d="m14.5 6.5 3-3a2.1 2.1 0 0 1 3 3l-3 3M5 19l4-4M3 21l4-4M8 16l-4-4 8-8 4 4-8 8ZM12 12l4 4 4-4" /></>,
  auction: <><path d="m14 4 6 6M5 13l6 6M3 21l8-8M14 4l-3 3 6 6 3-3-6-6ZM4 10l6 6" /></>,
  sparkle: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" /></>,
  arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
  chest: <><path d="M4 10h16v10H4zM3 7h18v4H3z" /><path d="M12 7v13M10 14h4" /><path d="M8 7c-2.8-2 0-5 2-2l2 2 2-2c2-3 4.8 0 2 2" /></>,
  wallet: <><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H20v16H6a3 3 0 0 1-3-3V7a.5.5 0 0 1 1-.5Z" /><path d="M3 8h17M16 13h4M16.5 13.5h.01" /></>,
  flame: <><path d="M12 22c4 0 7-3 7-7 0-3.5-2.5-6-4-7.5.2 2-1 3.5-2 4.5C13 8 11 5 8 3c.4 4-3 6.5-3 12 0 4 3 7 7 7Z" /><path d="M12 22c-2 0-3.5-1.5-3.5-3.5 0-1.5 1-2.5 2-3.5.2 1.5 1.3 2 1.5 2.5.5-.8.8-1.5.8-2.5 1.5 1 2.7 2 2.7 3.5 0 2-1.5 3.5-3.5 3.5Z" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  snowflake: <><path d="M12 2v20M4 6l16 12M4 18 20 6" /><path d="m9 5 3-3 3 3M9 19l3 3 3-3M4 10l-1-4 4 1M17 17l4 1-1-4M7 17l-4 1 1-4M17 7l4-1-1 4" /></>,
  anvil: <><path d="M3 9h7l3 3-2 2H8l-1 4h11l1-4h-3l-3-3 3-2h5V5H8L6 7H3z" /><path d="M9 18v2M17 18v2" /></>,
  back: <><path d="m15 18-6-6 6-6" /><path d="M9 12h12" /></>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
  telegram: <><path d="m21 4-4 16-6-5-3 3v-5l9-8-12 7-4-1 20-7Z" /></>,
  volume: <><path d="M4 10v4h4l5 4V6l-5 4H4Z" /><path d="M17 9a5 5 0 0 1 0 6M19 6a9 9 0 0 1 0 12" /></>,
  chevron: <path d="m9 18 6-6-6-6" />,
  close: <><path d="m6 6 12 12M18 6 6 18" /></>,
  map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z" /><path d="M9 3v15M15 6v15" /></>,
}

export function Icon({ name, ...props }: SVGProps<SVGSVGElement> & { name: IconName }) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
      {...props}
    >
      {paths[name]}
    </svg>
  )
}
