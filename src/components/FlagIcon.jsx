export default function FlagIcon({ flagCode, className = '' }) {
  if (!flagCode) return null
  // Handle subdivision codes like "gb-eng" → use "gb" SVG (no subdivision SVGs available)
  const file = flagCode.includes('-') ? flagCode.split('-')[0] : flagCode
  return (
    <img
      src={`/flags/${file}.svg`}
      alt={file.toUpperCase()}
      className={`shrink-0 inline-block ${className}`}
      style={{ height: '1em', width: '1.333em', objectFit: 'cover', borderRadius: '2px', verticalAlign: '-0.1em' }}
    />
  )
}
