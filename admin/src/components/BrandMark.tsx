/**
 * Symbole ÉLECTRO ASSIST 24H (DA §2) : une maison stylisée qui protège un
 * éclair. Même dessin que le web, pour garder une identité unique entre les
 * quatre espaces.
 */
export function BrandMark({
  size = 36,
  tone = 'brand',
}: {
  size?: number
  tone?: 'brand' | 'mono'
}) {
  const badge = tone === 'mono' ? 'none' : 'var(--primary-500)'
  const line = tone === 'mono' ? 'currentColor' : '#ffffff'
  const bolt = tone === 'mono' ? 'currentColor' : 'var(--accent-500)'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="48" height="48" rx="12" fill={badge} />
      <path
        d="M12 22.5 24 13l12 9.5V35a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V22.5Z"
        stroke={line}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M26.4 18.5h-5.9l-3.2 9.6h4.1l-1.6 8.4 7.9-10.6h-4.3l3-7.4Z" fill={bolt} />
    </svg>
  )
}
