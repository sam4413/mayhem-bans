// app/[caseid]/page.tsx
import { headers } from "next/headers"
import { Pool }    from "pg"
import Script      from "next/script"
import Starfield   from "../components/starfield"
import { SubPageLander } from "../components/navigation"
import { notFound }      from "next/navigation"
import { ColoredTextCard, TextCard } from "../components/cards"

// ─── Postgres pool ──────────────────────────────────────────────────────────
const pool = new Pool({
  host:     process.env.PGHOST,
  port:     Number(process.env.PGPORT),
  database: process.env.PGDATABASE,
  user:     process.env.PGUSER,
  password: process.env.PGPASSWORD,
  ssl:      process.env.PGSSLMODE === "require",
})

// ─── Rate‐limit config & state ──────────────────────────────────────────────
const MAX_REQUESTS   = parseInt(process.env.RATE_LIMIT_MAX || "50",   10)
const WINDOW_SIZE_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS || "60000", 10)
const ipRateLimitMap = new Map<string, number[]>()

type Ban = {
  SteamID:     string
  CaseID:      string
  BannedDate:  string
  ExpireDate:  string | null
  Reason:      string
  IsPermanent: boolean
  IsExpired:   boolean
  EnforceIP:   boolean
}

// ← Updated signature to include searchParams (avoids Next.js build error)
export default async function BanPage({
  params,
  searchParams,
}: {
  params: { caseid: string }
  searchParams: Record<string, string | string[] | undefined>
}) {
  // ─── Rate‐limit check ──────────────────────────────────────────────────────
  const hdrs       = await headers()
  const ip         = (
    hdrs.get("x-forwarded-for")?.split(",")[0] ||
    hdrs.get("x-real-ip") ||
    "unknown"
  ).trim()

  const now         = Date.now()
  const windowStart = now - WINDOW_SIZE_MS
  const timestamps  = ipRateLimitMap.get(ip) || []
  const recent      = timestamps.filter(ts => ts > windowStart)
  recent.push(now)
  ipRateLimitMap.set(ip, recent)

  if (recent.length > MAX_REQUESTS) {
    throw new Response("Too Many Requests", { status: 429 })
  }

  // ─── Fetch ban ────────────────────────────────────────────────────────────
  const { rows } = await pool.query<Ban>(
    `SELECT * FROM "bans" WHERE "CaseID" = $1`,
    [params.caseid]
  )
  if (rows.length === 0) notFound()
  const ban = rows[0]

  // ─── Render hero with embedded ban info ───────────────────────────────────
  return (
    <div className="relative overflow-hidden">
      {/* Starfield Background */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="h-full w-full bg-orange-950">
          <div className="fadeInSlowly absolute inset-0 bg-[radial-gradient(circle_800px_at_50%_500px,#17000080,transparent)]">
            <Starfield />
          </div>
        </div>
      </div>

      {/* Hero / Title Area */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center min-h-screen px-4 py-16">
        {/* Big Title */}
        <h1 className="text-4xl xl:text-8xl lg:text-6xl md:text-4xl font-bold tracking-tight text-white">
          <span
            data-ban-title
            className="lexend-mega-landing bg-rose-600 bg-clip-text text-transparent"
          >
            {ban.IsExpired
              ? "BAN EXPIRED"
              : ban.IsPermanent
              ? "PERMANENT BAN"
              : "BANNED"}
          </span>
        </h1>

        {/* Subtitle */}
        <p className="lexend-mega-landing mx-auto mb-8 text-2xl text-gray-400">
          {ban.IsExpired
            ? "You can now rejoin Mayhem Industries."
            : "Your account has been suspended from Mayhem Industries."}
        </p>

        {/* Ban Info Container */}
        <div className="w-full max-w-2xl space-y-6 bg-opacity-75 rounded-lg">
          <ColoredTextCard
            title={
              <span className="text-3xl font-bold text-white">
                BAN DETAILS
              </span>
            }
            properties="bg-slate-800 shadow-2xl"
            description={
              <>
                {/* Countdown */}
                {!ban.IsPermanent && !ban.IsExpired && ban.ExpireDate && (
                  <p
                    id="countdown"
                    data-expire={ban.ExpireDate}
                    className="text-lg sm:text-xl text-yellow-300 font-medium"
                  >
                    Expires in:{" "}
                    <span id="countdown-text">Loading…</span>
                  </p>
                )}
                {ban.IsExpired && (
                  <p className="text-lg sm:text-xl text-red-400 font-semibold">
                    This ban has already expired.
                  </p>
                )}

                {/* Steam Mini-Profile Iframe */}
                <div className="flex justify-center my-4">
                  <div
                    className="overflow-hidden rounded-md w-full max-w-xs"
                    style={{ aspectRatio: "1/1" }}
                  >
                    <iframe
                      id="steamFrame"
                      src={`https://gamer2810.github.io/steam-miniprofile/?accountId=${ban.SteamID}`}
                      title="Steam Mini Profile"
                      width="100%"
                      height="100%"
                      className="block border-0"
                      scrolling="no"
                      style={{ overflow: "hidden" }}
                    />
                  </div>
                </div>

                {/* Details & Appeal */}
                <p className="text-center text-3xl font-bold">
                  Reason:
                  <br />
                  <span className="font-normal text-xl text-lime-300">
                    {ban.Reason}
                  </span>
                </p>
                <br />
                <p className="text-center text-2xl font-bold">
                  Case ID:{" "}
                  <span className="text-lime-300">{ban.CaseID}</span>
                  <br />
                  <span className="font-normal text-xl">
                    Please save your Case ID to look up or appeal your ban!
                  </span>
                </p>
                <hr
                  className="mt-4 mb-4 mx-auto w-50 justify-center rounded-2xl"
                  style={{
                    color: "#334155",
                    backgroundColor: "#334155",
                    height: 5,
                  }}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-white text-sm sm:text-base shadow-2xl rounded-2xl p-5 bg-slate-950">
                  <div className="font-bold">Steam / Console ID</div>
                  <div>{ban.SteamID}</div>
                  <div className="font-bold">Banned On</div>
                  <div>
                    {new Date(ban.BannedDate).toLocaleString()}
                  </div>
                  <div className="font-bold">Expires</div>
                  <div>
                    {ban.ExpireDate
                      ? new Date(ban.ExpireDate).toLocaleString()
                      : "Never"}
                  </div>
                  <div className="font-bold">IP Ban</div>
                  <div>{ban.EnforceIP ? "Yes" : "No"}</div>
                </div>

                {/* Appeal Button */}
                <div className="flex justify-center mt-6">
                  <a
                    href="https://forums.mayhem-gaming.com/forumdisplay.php?fid=13"
                    className="inline-flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-2 sm:px-6 sm:py-3 rounded-md transition"
                  >
                    APPEAL
                  </a>
                </div>
              </>
            }
          />
        </div>
      </div>

      {/* ─── Client-only hook for countdown & iframe probe ───────────────────────── */}
      <Script id="ban-page-hook" strategy="afterInteractive">
        {`
          // Countdown
          const cd = document.getElementById('countdown');
          if (cd) {
            const txt = document.getElementById('countdown-text');
            const expire = new Date(cd.dataset.expire).getTime();
            let iv = setInterval(() => {
              const diff = expire - Date.now();
              if (diff <= 0) {
                txt.textContent = '0d 0h 0m 0s';
                clearInterval(iv);
                const title = document.querySelector('[data-ban-title]');
                if (title) title.textContent = 'BAN EXPIRED';
                return;
              }
              const d = Math.floor(diff / 86400000),
                    h = Math.floor((diff % 86400000) / 3600000),
                    m = Math.floor((diff % 3600000) / 60000),
                    s = Math.floor((diff % 60000) / 1000);
              txt.textContent = \`\${d}d \${h}h \${m}m \${s}s\`;
            }, 1000);
          }

          // Steam-iframe probe
          const iframe = document.getElementById('steamFrame');
          if (iframe) {
            fetch(iframe.src, { method: 'HEAD' })
              .then(res => { if (res.status < 500) iframe.style.display = 'block'; })
              .catch(() => {});
          }
        `}
      </Script>
    </div>
  )
}
