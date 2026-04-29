const FEATURES = [
  {
    title: 'Predict & Compete',
    body: 'Log in to predict match scores and climb the leaderboard as results come in.',
  },
  {
    title: 'Personalize',
    body: 'Star your favourite teams and players to keep your personal dashboard updated.',
  },
  {
    title: 'Discuss',
    body: 'Share thoughts, match-day reactions, and predictions in real-time comment sections.',
  },
]

const STACK = [
  { label: 'Backend',             detail: 'Java & Spring Boot — robust, scalable REST API' },
  { label: 'Database',            detail: 'PostgreSQL — handles users, matches, and predictions' },
  { label: 'Frontend',            detail: 'React styled with Tailwind CSS' },
  { label: 'Data Synchronization',detail: 'React Query — keeps match data fresh without page reloads' },
]

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">

        {/* ── Hero ── */}
        <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6 flex flex-col sm:flex-row items-center sm:items-start gap-6">
          <img
            src="/my_profile.png"
            alt="Ramesh"
            className="w-28 h-28 rounded-full object-cover border-2 border-gray-700 shrink-0"
          />
          <div>
            <h2 className="text-xl font-bold text-white mb-1">Hi, I'm Ramesh</h2>
            <p className="text-gray-400 text-sm leading-relaxed">
              This platform is a passion project designed for the 2026 FIFA World Cup. I wanted to
              create a space where fans can interact with the tournament on a deeper level through
              data and community.
            </p>
          </div>
        </div>

        {/* ── Key Features ── */}
        <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6 space-y-4">
          <div>
            <p className="text-xs font-semibold text-green-400 uppercase tracking-widest mb-1">What you can do</p>
            <h2 className="text-lg font-bold text-white">Key Features</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {FEATURES.map(f => (
              <div key={f.title} className="bg-gray-800 rounded-xl p-4">
                <p className="text-white font-semibold text-sm mb-1">{f.title}</p>
                <p className="text-gray-400 text-xs leading-relaxed">{f.body}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── Behind the Scenes ── */}
        <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6 space-y-4">
          <div>
            <p className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-1">Tech stack</p>
            <h2 className="text-lg font-bold text-white">Behind the Scenes</h2>
          </div>
          <div className="divide-y divide-gray-800">
            {STACK.map(s => (
              <div key={s.label} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                <span className="text-xs font-semibold text-gray-300 w-36 shrink-0 pt-0.5">{s.label}</span>
                <span className="text-gray-400 text-sm">{s.detail}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Closing ── */}
        <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6 text-center">
          <p className="text-gray-300 text-sm leading-relaxed italic">
            "I built this for the love of the game and the challenge of the code — I hope you enjoy
            using it as much as I enjoyed building it. Let's have a party! 🎉"
          </p>
        </div>

      </div>
    </div>
  )
}
