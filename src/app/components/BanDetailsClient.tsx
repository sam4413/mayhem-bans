// components/BanDetailsClient.tsx
'use client'

import { useState, useEffect } from 'react'
import { ColoredTextCard } from './cards'

export type Ban = {
  SteamID:     string
  CaseID:      string
  BannedDate:  string
  ExpireDate:  string | null
  Reason:      string
  IsPermanent: boolean
  IsExpired:   boolean
  EnforceIP:   boolean
}

export default function BanDetailsClient({ ban }: { ban: Ban }) {
  const [timeLeft, setTimeLeft]   = useState<number>(() => {
    if (ban.IsPermanent || ban.IsExpired || !ban.ExpireDate) return 0
    return new Date(ban.ExpireDate).getTime() - Date.now()
  })
  const [showIframe, setShowIframe] = useState(false)

  // 1️⃣ Countdown timer
  useEffect(() => {
    if (!ban.ExpireDate || ban.IsPermanent || ban.IsExpired) return

    const update = () => {
      const diff = new Date(ban.ExpireDate!).getTime() - Date.now()
      setTimeLeft(diff > 0 ? diff : 0)
    }
    update()
    const iv = setInterval(update, 1000)
    return () => clearInterval(iv)
  }, [ban.ExpireDate, ban.IsPermanent, ban.IsExpired])

  // 2️⃣ Probe the mini-profile iframe
  useEffect(() => {
    fetch(`https://gamer2810.github.io/steam-miniprofile/?accountId=${ban.SteamID}`)
      .then(res => {
        if (res.ok) setShowIframe(true)
      })
      .catch(() => {
        /* network error or 500 → stay hidden */
      })
  }, [ban.SteamID])

  // 3️⃣ Format countdown
  const days    = Math.floor(timeLeft / (1000*60*60*24))
  const hours   = Math.floor((timeLeft % (1000*60*60*24)) / (1000*60*60))
  const minutes = Math.floor((timeLeft % (1000*60*60)) / (1000*60))
  const seconds = Math.floor((timeLeft % (1000*60)) / 1000)
  const countStr = `${days}d ${hours}h ${minutes}m ${seconds}s`

  // 4️⃣ Determine title
  let titleText = 'BANNED'
  if (ban.IsExpired)      titleText = 'BAN EXPIRED'
  else if (ban.IsPermanent) titleText = 'PERMANENT BAN'

  return (
    <ColoredTextCard
      title={<span className="text-3xl font-bold text-white">{titleText}</span>}
      properties="bg-slate-800"
      description={
        <div className="space-y-4">
          {/* Countdown */}
          {!ban.IsPermanent && !ban.IsExpired && ban.ExpireDate && (
            <p className="text-lg text-yellow-300">
              Expires in: <span className="font-mono">{countStr}</span>
            </p>
          )}

          {/* Expired notice */}
          {ban.IsExpired && (
            <p className="text-red-400 font-semibold">
              This ban has already expired.
            </p>
          )}

          {/* Ban details */}
          <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-white">
            <dt className="font-medium">Case ID</dt>
            <dd>{ban.CaseID}</dd>

            <dt className="font-medium">SteamID</dt>
            <dd>{ban.SteamID}</dd>

            <dt className="font-medium">Banned On</dt>
            <dd>{new Date(ban.BannedDate).toLocaleString()}</dd>

            <dt className="font-medium">Expires</dt>
            <dd>{ban.ExpireDate ? new Date(ban.ExpireDate).toLocaleString() : 'Never'}</dd>

            <dt className="font-medium">Reason</dt>
            <dd>{ban.Reason}</dd>

            <dt className="font-medium">Permanent</dt>
            <dd>{ban.IsPermanent ? 'Yes' : 'No'}</dd>

            <dt className="font-medium">Expired</dt>
            <dd>{ban.IsExpired ? 'Yes' : 'No'}</dd>

            <dt className="font-medium">Enforce IP</dt>
            <dd>{ban.EnforceIP ? 'Yes' : 'No'}</dd>
          </dl>

          {/* Steam mini-profile */}
          {showIframe && (
            <iframe
              src={`https://gamer2810.github.io/steam-miniprofile/?accountId=${ban.SteamID}`}
              className="w-full h-64 border-0 rounded-lg mt-4"
              title="Steam Mini Profile"
            />
          )}
        </div>
      }
    />
  )
}
