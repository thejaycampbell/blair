import { auth } from '@/auth'
import { NextResponse } from 'next/server'

// Computed once at module load; avoids repeated env reads per request.
const authConfigured = !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)

export default auth((req) => {
  const isAuthRoute = req.nextUrl.pathname.startsWith('/api/auth/')

  // Fail closed: a production deploy missing the OAuth envs must not serve open APIs.
  if (!isAuthRoute && !authConfigured && process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Auth not configured' }, { status: 503 })
  }

  if (!isAuthRoute && authConfigured && !req.auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  return NextResponse.next()
})

export const config = {
  matcher: ['/api/:path*'],
}
