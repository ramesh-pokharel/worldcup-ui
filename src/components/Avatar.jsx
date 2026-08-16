export default function Avatar({ name }) {
  const letter = name?.[0]?.toUpperCase() ?? '?'
  return (
    <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-xs font-semibold text-gray-300 shrink-0">
      {letter}
    </div>
  )
}
