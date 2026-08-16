import { useState, useEffect } from 'react'
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { logout } from '../services/api'
import { useAuth } from '../context/AuthContext'

const MOBILE_TITLES = {
  '/':            'World Cup 2026 ⚽',
  '/teams':       'Teams',
  '/matches':     'Matches',
  '/leaderboard': 'Leaderboard',
  '/community':   'Community',
  '/login':       'Welcome back',
  '/register':    'Create account',
  '/profile':     'Profile',
  '/admin':       'Admin',
  '/verify-email': 'Verify Email',
  '/about':        'About',
}

function getMobileTitle(pathname) {
  if (MOBILE_TITLES[pathname]) return MOBILE_TITLES[pathname]
  if (pathname.startsWith('/teams/'))   return 'Teams'
  if (pathname.startsWith('/matches/')) return 'Matches'
  return null
}

const navLinkClass = ({ isActive }) =>
  `text-sm transition ${isActive ? 'text-white underline underline-offset-4' : 'text-gray-400 hover:text-white'}`

function MobileLink({ to, label }) {
  return (
    <NavLink
      to={to}
      onClick={() => console.log(`[Navbar] mobile link clicked: "${label}"`)}
      className={({ isActive }) =>
        `block px-3 py-2.5 rounded-lg text-sm transition
         ${isActive
           ? 'bg-gray-800 text-white font-medium'
           : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`
      }
    >
      {label}
    </NavLink>
  )
}

export default function Navbar() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()

  const [isOpen, setIsOpen] = useState(false)

  const toggleMenu = () => {
    const next = !isOpen
    setIsOpen(next)
    console.log(`[Navbar] hamburger menu ${next ? 'opened' : 'closed'}`)
  }

  useEffect(() => {
    console.log('[Navbar] route changed →', location.pathname, '— closing menu')
    setIsOpen(false)
  }, [location.pathname])

  const { mutate: handleLogout } = useMutation({
    mutationFn: logout,
    onSettled: () => {
      queryClient.setQueryData(['me'], null)
      queryClient.clear()
      navigate('/login')
    },
  })

  return (
    <nav className="bg-gray-900 border-b border-gray-800 sticky top-0 z-10">
      {/* ── Top bar ── */}
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center gap-8">
        {/* Primary nav — desktop only */}
        <div className="hidden md:flex items-center gap-6 flex-1">
          <NavLink to="/"            className={navLinkClass} end>Home</NavLink>
          <NavLink to="/teams"       className={navLinkClass}>Teams</NavLink>
          <NavLink to="/matches"     className={navLinkClass}>Matches</NavLink>
          <NavLink to="/leaderboard" className={navLinkClass}>Leaderboard</NavLink>
          <NavLink to="/community"   className={navLinkClass}>Community</NavLink>
          <NavLink to="/about"       className={navLinkClass}>About</NavLink>
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin" className={navLinkClass}>Admin</NavLink>
          )}
        </div>

        {/* Auth section — desktop only */}
        <div className="hidden md:flex items-center gap-4 shrink-0">
          {user ? (
            <>
              <NavLink to="/profile" className={navLinkClass}>
                {user.email}
              </NavLink>
              <button
                onClick={() => handleLogout()}
                className="bg-gray-800 hover:bg-gray-700 text-white text-sm px-4 py-2 rounded-lg transition cursor-pointer"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login"    className={navLinkClass}>Login</NavLink>
              <NavLink to="/register" className={navLinkClass}>Register</NavLink>
            </>
          )}
        </div>

        {/* Mobile title — mobile only */}
        <div className="md:hidden flex-1 min-w-0">
          {location.pathname === '/' ? (
            <>
              <p className="text-white font-bold text-base leading-tight truncate">World Cup 2026 ⚽</p>
              {!user && (
                <p className="text-gray-400 text-xs mt-0.5 leading-tight">
                  <Link to="/login" className="text-green-400 hover:underline">Sign in</Link>
                  {' '}to make predictions
                </p>
              )}
            </>
          ) : (
            <>
              {!['/profile', '/admin'].includes(location.pathname) && (
                <p className="text-gray-400 text-xs leading-tight truncate">World Cup 2026 ⚽</p>
              )}
              <p className="text-white font-bold text-base leading-tight truncate">
                {getMobileTitle(location.pathname)}
              </p>
            </>
          )}
        </div>

        {/* Hamburger button — mobile only */}
        <button
          onClick={toggleMenu}
          aria-label={isOpen ? 'Close menu' : 'Open menu'}
          className="md:hidden p-2 text-gray-400 hover:text-white transition cursor-pointer"
        >
          {isOpen ? (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none"
                 viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none"
                 viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>
      </div>

      {/* ── Mobile drawer ── */}
      <div
        className={`md:hidden overflow-hidden transition-all duration-300 ease-in-out bg-gray-900 border-t border-gray-800 ${
          isOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="flex flex-col px-4 py-3 gap-1">
          <MobileLink to="/"            label="Home" />
          <MobileLink to="/teams"       label="Teams" />
          <MobileLink to="/matches"     label="Matches" />
          <MobileLink to="/leaderboard" label="Leaderboard" />
          <MobileLink to="/community"   label="Community" />
          <MobileLink to="/about"       label="About" />
          {user?.role === 'ADMIN' && (
            <MobileLink to="/admin" label="Admin" />
          )}

          <hr className="border-gray-700 my-2" />

          {user ? (
            <>
              <MobileLink to="/profile" label={user.email} />
              <button
                onClick={() => {
                  console.log('[Navbar] mobile link clicked: "Logout"')
                  handleLogout()
                }}
                className="block w-full text-left px-3 py-2.5 rounded-lg text-sm text-gray-400 hover:bg-gray-800 hover:text-white transition cursor-pointer"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <MobileLink to="/login"    label="Login" />
              <MobileLink to="/register" label="Register" />
            </>
          )}
        </div>
      </div>
    </nav>
  )
}
