'use client'
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { formatTime, calcPoints } from '@/lib/points'

export default function DriverPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [restaurants, setRestaurants] = useState<any[]>([])
  const [selectedRest, setSelectedRest] = useState('')
  const [session, setSession] = useState<any>(null)
  const [seconds, setSeconds] = useState(0)
  const [result, setResult] = useState<any>(null)
  const [tab, setTab] = useState('wait')
  const [history, setHistory] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const intervalRef = useRef<any>(null)

  const token = () => localStorage.getItem('wr_token') || ''
  const headers = () => ({ 'Content-Type': 'application/json', 'Authorization': `Bearer ${token()}` })

  useEffect(() => {
    const u = localStorage.getItem('wr_user')
    if (!u) { router.push('/'); return }
    setUser(JSON.parse(u))
    fetch('/api/restaurants').then(r => r.json()).then(setRestaurants)
    fetch('/api/sessions?type=active', { headers: headers() }).then(r => r.json()).then(s => {
      if (s) { setSession(s); setSeconds(Math.floor((Date.now() - new Date(s.started_at).getTime()) / 1000)) }
    })
  }, [])

  useEffect(() => {
    if (session) {
      intervalRef.current = setInterval(() => setSeconds(s => s + 1), 1000)
    } else { clearInterval(intervalRef.current) }
    return () => clearInterval(intervalRef.current)
  }, [session])

  const startSession = async () => {
    if (!selectedRest) return alert('اختر المطعم')
    setLoading(true)
    const res = await fetch('/api/sessions', { method: 'POST', headers: headers(), body: JSON.stringify({ action: 'start', restaurant_id: selectedRest }) })
    const data = await res.json()
    if (data.error) { alert(data.error); setLoading(false); return }
    setSession(data.session); setSeconds(0); setLoading(false)
  }

  const completeSession = async () => {
    setLoading(true)
    const res = await fetch('/api/sessions', { method: 'POST', headers: headers(), body: JSON.stringify({ action: 'complete', session_id: session.id }) })
    const data = await res.json()
    setSession(null); setSeconds(0); setResult(data); setLoading(false)
    const u = JSON.parse(localStorage.getItem('wr_user') || '{}')
    u.total_points = (u.total_points || 0) + data.points_earned
    localStorage.setItem('wr_user', JSON.stringify(u))
    setUser({ ...u })
  }

  const loadHistory = async () => {
    const res = await fetch('/api/sessions?type=history', { headers: headers() })
    setHistory(await res.json())
  }

  const pts = calcPoints(seconds)
  const r = 54, circ = 2 * Math.PI * r
  const dash = circ - (Math.min(seconds/1200,1) * circ)

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      <div className="max-w-md mx-auto p-4">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h1 className="text-lg font-bold">⏱ WaitReward</h1>
            <p className="text-xs text-gray-500">مرحباً {user?.name}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-medium">🪙 {user?.total_points || 0}</span>
            <button onClick={() => { localStorage.clear(); router.push('/') }} className="text-xs text-gray-400">خروج</button>
          </div>
        </div>

        <div className="flex border-b mb-4">
          {[['wait','⏱ انتظار'],['history','📋 سجل'],['redeem','🎁 صرف']].map(([k,v]) => (
            <button key={k} onClick={() => { setTab(k); if(k==='history') loadHistory() }}
              className={`flex-1 py-2.5 text-sm transition-all ${tab===k ? 'border-b-2 border-gray-900 font-medium' : 'text-gray-500'}`}>{v}</button>
          ))}
        </div>

        {tab === 'wait' && (
          <div>
            {!session && !result && (
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <h2 className="font-semibold mb-4">ابدأ تسجيل الانتظار</h2>
                <select value={selectedRest} onChange={e => setSelectedRest(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm mb-4 focus:outline-none">
                  <option value="">اختر المطعم...</option>
                  {restaurants.map(r => <option key={r.id} value={r.id}>{r.name} {r.branch}</option>)}
                </select>
                <button onClick={startSession} disabled={loading}
                  className="w-full bg-gray-900 text-white py-3 rounded-xl text-sm font-medium disabled:opacity-50">
                  {loading ? 'جاري...' : '▶ ابدأ الانتظار'}
                </button>
              </div>
            )}

            {session && (
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 text-center">
                <div className="inline-block bg-amber-50 text-amber-700 px-4 py-2 rounded-full text-sm mb-4">
                  ⏳ ينتظر في {session.restaurants?.name}
                </div>
                <svg width="140" height="140" viewBox="0 0 140 140" className="mx-auto">
                  <circle cx="70" cy="70" r={r} fill="none" stroke="#f3f4f6" strokeWidth="10"/>
                  <circle cx="70" cy="70" r={r} fill="none" stroke="#16a34a" strokeWidth="10"
                    strokeDasharray={circ} strokeDashoffset={dash} strokeLinecap="round"
                    transform="rotate(-90 70 70)" style={{transition:'stroke-dashoffset 1s linear'}}/>
                  <text x="70" y="64" textAnchor="middle" fontSize="26" fontWeight="600" fill="#111">{formatTime(seconds)}</text>
                  <text x="70" y="82" textAnchor="middle" fontSize="11" fill="#888">دقيقة : ثانية</text>
                </svg>
                <p className="text-green-600 font-semibold mt-3">+{pts} نقطة حتى الآن</p>
                <p className="text-xs text-gray-400 mt-1">كل دقيقة = 3 نقاط</p>
                <button onClick={completeSession} disabled={loading}
                  className="w-full mt-4 bg-green-600 text-white py-3 rounded-xl text-sm font-medium disabled:opacity-50">
                  {loading ? 'جاري...' : '✅ استلمت الطلب'}
                </button>
              </div>
            )}

            {result && (
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 text-center">
                <div className="text-5xl mb-3">🏆</div>
                <h2 className="font-bold text-lg">أحسنت!</h2>
                <p className="text-gray-500 text-sm">كسبت</p>
                <p className="text-4xl font-bold text-green-600 my-2">{result.points_earned} نقطة</p>
                <button onClick={() => router.push(`/review?session=${result.session_id}`)}
                  className="w-full mt-3 border border-gray-200 py-2.5 rounded-xl text-sm hover:bg-gray-50">
                  🗺 اكسب 50 نقطة إضافية بتعليق Maps
                </button>
                <button onClick={() => setResult(null)} className="w-full mt-2 text-gray-400 text-sm py-2">طلب جديد</button>
              </div>
            )}
          </div>
        )}

        {tab === 'history' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
            {history.length === 0 ? <p className="text-center text-gray-400 py-8">لا توجد جلسات بعد</p> :
              history.map(s => (
                <div key={s.id} className="flex justify-between items-center p-4 border-b last:border-0">
                  <div>
                    <p className="font-medium text-sm">{s.restaurants?.name}</p>
                    <p className="text-xs text-gray-400">{new Date(s.created_at).toLocaleDateString('ar-SA')}</p>
                  </div>
                  <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full text-xs">+{s.points_earned} نقطة</span>
                </div>
              ))
            }
          </div>
        )}

        {tab === 'redeem' && (
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 text-center">
            <div className="text-4xl mb-2">🎁</div>
            <p className="font-semibold">رصيدك: {user?.total_points || 0} نقطة</p>
            <p className="text-sm text-gray-500 mt-2">{((user?.total_points || 0) * 0.05).toFixed(2)} ريال متاح</p>
            <p className="text-xs text-gray-400 mt-4">قريباً — صرف نقدي ورصيد موبايل</p>
          </div>
        )}
      </div>
    </div>
  )
}
