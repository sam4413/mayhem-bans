// app/api/search/caseid/route.ts
import { NextResponse } from 'next/server'
import { Pool } from 'pg'

// — your existing Pool setup —
const pool = new Pool({
  host:     process.env.PGHOST,
  port:     Number(process.env.PGPORT),
  database: process.env.PGDATABASE,
  user:     process.env.PGUSER,
  password: process.env.PGPASSWORD,
  ssl:      process.env.PGSSLMODE === 'require',
})

// — rate limit config & state —
const MAX_REQUESTS       = parseInt(process.env.RATE_LIMIT_MAX  || '50',   10)
const WINDOW_SIZE_IN_MS  = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10)
// map: IP → array of timestamps (ms)
const ipRateLimitMap = new Map<string, number[]>()

export async function POST(request: Request) {
    try {
  // 1) identify the client IP
  const ip = (request.headers.get('x-forwarded-for')?.split(',')[0]
            || request.headers.get('x-real-ip')
            || 'unknown'
           ).trim()

  // 2) prune old timestamps & record this one
  const now       = Date.now()
  const windowStart = now - WINDOW_SIZE_IN_MS
  const timestamps  = ipRateLimitMap.get(ip) || []
  const recent      = timestamps.filter(ts => ts > windowStart)
  recent.push(now)
  ipRateLimitMap.set(ip, recent)

  // 3) enforce limit
  if (recent.length > MAX_REQUESTS) {
    return NextResponse.json(
      { error: 'Too many requests - please try again later.' },
      { status: 429 }
    )
  }

  // 4) parse + validate
  const form   = await request.formData()
    const steamid = form.get('steamid')
  if (typeof steamid !== 'string' || !steamid.trim()) {
    return NextResponse.json({ error: 'Missing Steam/Crossplay ID!' }, { status: 400 })
  }
  const { rows } = await pool.query(
    `SELECT * FROM "bans" WHERE "SteamID" = $1`,
    [steamid]
  )
  return NextResponse.json({ bans: rows })
} catch (error) {
    console.error('Error processing request:', error)
    return NextResponse.json({ error: 'Invalid input!' }, { status: 500 })
}
}
