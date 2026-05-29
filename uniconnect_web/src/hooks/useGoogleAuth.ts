import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '@uniconnect/shared'
import type { User } from '@uniconnect/shared'

/**
 * Google OAuth hook for web.
 *
 * Flow:
 * 1. signInWithGoogle() → redirects browser to GET /auth/google?redirect=web
 * 2. Backend (Passport.js) handles the OAuth dance with Google
 * 3. Backend redirects to <callbackUrl>?name=...&email=...&id_user=...&token=<jwt>
 * 4. On /auth/callback, this hook reads query params, stores the real JWT,
 *    hydrates the auth store, and cleans the URL to remove the token.
 *
 * The redirect intent is saved in sessionStorage before the full-page redirect
 * so it survives the OAuth round-trip.
 */
export function useGoogleAuth() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const location = useLocation()
  const { setUser, setToken } = useAuthStore()

  // Handle OAuth callback — only runs when on /auth/callback
  useEffect(() => {
    if (location.pathname !== '/auth/callback') return

    const params = new URLSearchParams(window.location.search)
    const name = params.get('name')
    const email = params.get('email')
    const userId = params.get('id_user')
    const jwt = params.get('token')
    const errorParam = params.get('error')

    if (errorParam) {
      setError(
        errorParam === 'domain_not_allowed'
          ? 'Your account domain is not allowed. Use your university email.'
          : 'Google authentication failed. Please try again.'
      )
      window.history.replaceState({}, '', '/auth/callback')
      return
    }

    if (!userId || !email || !jwt) return

    setLoading(true)

    const now = new Date()
    const idUser = parseInt(userId, 10) || 0
    const user: User = {
      id_user: idUser,
      uid: String(idUser),
      id: String(idUser),
      email,
      name: name ?? email,
      onboarding_completed: false,
      createdAt: now,
      updatedAt: now,
    }

    setToken(jwt)
    setUser(user)

    window.history.replaceState({}, '', '/auth/callback')

    const redirectTo = sessionStorage.getItem('google_oauth_redirect') ?? '/'
    sessionStorage.removeItem('google_oauth_redirect')

    navigate(redirectTo, { replace: true })
    setLoading(false)
  }, [location.pathname, navigate, setToken, setUser])

  const signInWithGoogle = () => {
    const from = (location.state as { from?: { pathname: string } })?.from?.pathname ?? '/'
    sessionStorage.setItem('google_oauth_redirect', from)

    window.location.href = `${import.meta.env.VITE_BACKEND_URL}/auth/google?redirect=web`
  }

  return { signInWithGoogle, loading, error }
}
