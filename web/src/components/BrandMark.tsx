/**
 * Symbole ÉLECTRO ASSIST 24H : une maison stylisée qui protège un éclair jaune.
 */
export function BrandMark({
  size = 40,
  tone = 'brand',
  className,
}: {
  size?: number
  tone?: 'brand' | 'onDark' | 'mono'
  className?: string
}) {
  const badge =
    tone === 'mono' ? 'none' : tone === 'onDark' ? '#ffffff' : '#06245C'
  const houseFill =
    tone === 'mono' ? 'none' : tone === 'onDark' ? '#EDF4FC' : '#0645BF'
  const line =
    tone === 'mono' ? 'currentColor' : tone === 'onDark' ? '#06245C' : '#ffffff'
  const bolt =
    tone === 'mono'
      ? 'currentColor'
      : tone === 'onDark'
        ? '#D9AC1B'
        : '#F5C62D'

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="48" height="48" rx="12" fill={badge} />
      <path
        d="M11 23L24 12.5L37 23V35.5C37 36.6046 36.1046 37.5 35 37.5H13C11.8954 37.5 11 36.6046 11 35.5V23Z"
        fill={houseFill}
        stroke={line}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M26.5 17.5H20.8L17.5 27H21.8L20 35.5L28.5 24.5H23.8L26.5 17.5Z" fill={bolt} />
    </svg>
  )
}
