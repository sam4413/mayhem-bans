// app/page.tsx
'use client'

import Image from "next/image";
import Starfield from "./components/starfield";
import { ColoredTextCard } from "./components/cards";
import { SubPageLander } from "./components/navigation";
import { useState } from "react";

export default function Page() {
  const [steamId, setSteamId] = useState('')
  const [caseId, setCaseId]   = useState('')
  const [result, setResult]   = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState<string | null>(null)

  async function searchSteam(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/search/steamid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ steamid: steamId }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Lookup failed')
      setResult(data.bans)
    } catch (err: any) {
      setResult(null)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function searchCase(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/search/caseid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ caseid: caseId }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Lookup failed')
      setResult(data.bans)
    } catch (err: any) {
      setResult(null)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* Starfield */}
      <div className="absolute inset-0 z-0 pointer-events-none"></div>

      <div className="relative h-64">
        <div className="absolute inset-0">
          <div className="relative h-full w-full bg-slate-950 ">
            <div className="fadeInSlowly [&>div]:absolute [&>div]:inset-0 [&>div]:bg-[radial-gradient(circle_800px_at_50%_500px,#17006180,transparent)]">
              <Starfield />
            </div>
          </div>
        </div>
        <SubPageLander
          title="BAN LOOKUP"
          description="Search for player bans across all Mayhem Industries servers."
        />
      </div>

      {/* Text below the main area */}
      <main className="grid grid-cols-1 md:grid-cols-1 gap-8 relative z-10 ml-8 mr-8 lg:ml-36 lg:mr-36 xl:ml-96 xl:mr-96">
        <div className="grid grid-cols-1 md:grid-cols-1 xl:grid-cols-1 gap-8 relative z-10 mt-8">
          <ColoredTextCard
            title={
              <span className="text-2xl lg:text-4xl text-center font-semibold text-white">
                Lookup Ban
              </span>
            }
            properties={"bg-slate-800"}
            description={
              <div className="flex flex-col gap-8">
                {/* Search by Steam/Crossplay ID */}
                
                <form onSubmit={searchSteam} className="flex flex-col gap-2 bg-slate-900 p-6 rounded-lg space-y-2 ">
                  <label className="text-white font-semibold text-lg">
                    Search by Steam/Crossplay ID
                  </label>
                  <input
                    id="steamId"
                    type="text"
                    value={steamId}
                    onChange={e => setSteamId(e.target.value)}
                    className="p-2 rounded bg-slate-800 text-white"
                    placeholder="Enter Steam/Crossplay ID"
                  />
                  <button
                    type="submit"
                    className="mt-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded"
                  >
                    {loading ? 'Searching…' : 'Search'}
                  </button>
                </form>
                <form onSubmit={searchCase} className="flex flex-col gap-2 bg-slate-900 p-6 rounded-lg space-y-2 ">
                  <label className="text-white font-semibold text-lg">
                    Search by Case ID
                  </label>
                  <input
                    id="caseId"
                    type="text"
                    value={caseId}
                    onChange={e => setCaseId(e.target.value)}
                    className="p-2 rounded bg-slate-800 text-white"
                    placeholder="Enter Case ID"
                  />
                  <button
                    type="submit"
                    className="mt-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded"
                  >
                    {loading ? 'Searching…' : 'Search'}
                  </button>
                </form>

                {error && (
          <p className="text-red-500 mb-4 text-center text-2xl font-bold">
            {error}
          </p>
        )}
        
        {result && (
              <ColoredTextCard
              title="Search Results"
              properties="bg-slate-800"
              description={
                loading ? (
                  <p className="text-white">Loading...</p>
                ) : error ? (
                  <p className="text-red-500">{error}</p>
                ) : result && result.length === 0 ? (
                  <p className="text-white text-2xl text-center font-bold">No bans found.</p>
                ) : (
                  <div className="space-y-4">
                    {result && result.map((ban: any) => ( 
                      <div key={ban.CaseID} className="bg-slate-900 p-4 rounded-lg shadow-2xl">
                        <h2 className="text-xl font-bold mb-2"><a href={`/${ban.CaseID}`} className="text-blue-400 hover:underline">
              Case ID: {ban.CaseID}</a></h2>
                        
                        <hr
                        className="mt-4 mb-4 w-50 rounded-2xl"
                          style={{
                              color: "#334155",
                              backgroundColor: "#334155",
                              height: 5
                          }}
                      />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
                          <dt className="font-semibold">SteamID</dt>
                          <dd>{ban.SteamID}</dd>

                          <dt className="font-semibold">Banned On</dt>
                          <dd>{new Date(ban.BannedDate).toLocaleString()}</dd>

                          <dt className="font-semibold">Expires</dt>
                          <dd>{ban.ExpireDate ? new Date(ban.ExpireDate).toLocaleString() : "Never"}</dd>

                          <dt className="font-semibold">Reason</dt>
                          <dd>{ban.Reason}</dd>

                          <dt className="font-semibold">Permanent</dt>
                          <dd>{ban.IsPermanent ? "Yes" : "No"}</dd>

                          <dt className="font-semibold">Expired</dt>
                          <dd>{ban.IsExpired ? "Yes" : "No"}</dd>

                          <dt className="font-semibold">Enforce IP</dt>
                          <dd>{ban.EnforceIP ? "Yes" : "No"}</dd>
                        </div>
                        
                      </div>
                      
                    ))}
                  </div>
                )
              }
            ></ColoredTextCard>
            )}
              </div>
            }
          ></ColoredTextCard>
        </div>
      </main>
    </>
  )
}
