import { useId } from 'react'
import type { CardRarity } from '../data/mockCasesAndMerge'

interface CardArtworkProps {
  name: string
  archetype?: string
  rarity?: CardRarity | 'легенд.'
  className?: string
}

const palettes: Record<string, [string, string, string]> = {
  обычная: ['#f59e0b', '#451a03', '#fed7aa'],
  редкая: ['#34d399', '#052e2b', '#a7f3d0'],
  эпическая: ['#a78bfa', '#1e1b4b', '#ddd6fe'],
  легендарная: ['#fbbf24', '#4c0519', '#fef3c7'],
  'легенд.': ['#fbbf24', '#4c0519', '#fef3c7'],
}

function hashName(value: string) {
  return Array.from(value).reduce((hash, character) => (hash * 31 + character.charCodeAt(0)) >>> 0, 7)
}

export function CardArtwork({ name, archetype = '', rarity = 'редкая', className = '' }: CardArtworkProps) {
  const gradientId = `card-art-${useId().replace(/:/g, '')}`
  const [glow, shadow, accent] = palettes[rarity] ?? palettes.редкая
  const seed = hashName(`${name}:${archetype}`)
  const isMage = /маг|ведьм|оракул|палач|хранитель/i.test(`${name} ${archetype}`)
  const isArcher = /охотник|стрелок|лучник/i.test(`${name} ${archetype}`)
  const isCrowned = /король|владыка|оракул/i.test(name)
  const isHooded = /ведьм|ночной|теневой|сумрачный/i.test(`${name} ${archetype}`)
  const rune = ['ᚱ', '✦', 'ᚷ', '◇'][seed % 4]

  return (
    <svg
      aria-label={`Фэнтези-иллюстрация: ${name}`}
      className={className}
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      viewBox="0 0 180 220"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={gradientId} x1="20" x2="160" y1="8" y2="214" gradientUnits="userSpaceOnUse">
          <stop stopColor={glow} stopOpacity=".72" />
          <stop offset=".46" stopColor={shadow} />
          <stop offset="1" stopColor="#090812" />
        </linearGradient>
        <radialGradient id={`${gradientId}-halo`}>
          <stop stopColor={glow} stopOpacity=".65" />
          <stop offset="1" stopColor={glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d="M0 0h180v220H0z" fill={`url(#${gradientId})`} />
      <circle cx={90 + (seed % 17) - 8} cy="76" r="72" fill={`url(#${gradientId}-halo)`} />
      <path d="m0 170 34-28 25 17 31-37 34 31 25-23 31 26v64H0z" fill="#080a13" fillOpacity=".76" />
      <path d="M18 45h2m19 32h2m113-38h2m-13 81h2" stroke={accent} strokeOpacity=".65" strokeWidth="2" />
      <circle cx="90" cy="82" r="47" stroke={glow} strokeOpacity=".34" />
      <circle cx="90" cy="82" r="39" stroke={accent} strokeOpacity=".2" strokeDasharray="2 7" />
      <text fill={accent} fillOpacity=".68" fontSize="14" fontWeight="700" x="21" y="115">{rune}</text>
      <text fill={accent} fillOpacity=".58" fontSize="12" fontWeight="700" x="145" y="63">{rune}</text>
      {isArcher ? (
        <path d="M31 99c-24 29-19 73 4 91m-2-2c20-36 19-69-2-89m0 0 5 19m-4-16-11-3" stroke={accent} strokeLinecap="round" strokeWidth="3" />
      ) : isMage ? (
        <path d="M34 205V84m-9 13c4-17 16-28 25-35m-16 13c7 0 18 2 26 9m-29 1c-8-1-15 2-20 8" stroke={accent} strokeLinecap="round" strokeWidth="4" />
      ) : (
        <path d="m145 55 5 15 13 3-13 4-5 15-5-15-13-4 13-3z" fill={accent} fillOpacity=".85" />
      )}
      <path d="M42 220c2-42 17-64 43-70h11c27 7 42 29 44 70z" fill="#11111b" stroke={glow} strokeOpacity=".65" strokeWidth="2" />
      <path d="m62 165 28 17 28-17 12 55H50z" fill={shadow} stroke={accent} strokeOpacity=".5" strokeWidth="2" />
      <path d="m76 159 14 17 14-17-4 32H80z" fill={glow} fillOpacity=".45" />
      <ellipse cx="90" cy="105" rx="28" ry="35" fill="#17111a" stroke={accent} strokeOpacity=".8" strokeWidth="2" />
      {isHooded ? (
        <path d="M60 106 54 68 90 38l36 30-6 39-12-34-18 12-18-12z" fill="#100f1a" stroke={glow} strokeOpacity=".76" strokeWidth="2" />
      ) : (
        <path d={isCrowned ? 'm61 80 7-31 13 15 9-28 10 28 14-15 6 31z' : 'm62 82 6-29 22-12 22 12 6 29-13-13-15 8-15-8z'} fill="#17131d" stroke={glow} strokeOpacity=".8" strokeWidth="2" />
      )}
      <path d="M75 105h8m14 0h8" stroke={accent} strokeLinecap="round" strokeWidth="3" />
      <path d="M83 125q7 5 14 0" stroke={glow} strokeLinecap="round" strokeOpacity=".75" strokeWidth="2" />
      <path d="m72 147 18 15 18-15" stroke={accent} strokeOpacity=".65" strokeWidth="2" />
      <path d="M8 207h164" stroke={glow} strokeOpacity=".36" />
    </svg>
  )
}
