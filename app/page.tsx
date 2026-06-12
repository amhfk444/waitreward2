'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const router = useRouter()
  const [role, setRole] = useState<'driver'|'restaurant'>('driver')
  const [isNew, setIsNew] = useState(false)
  const [phone, setPhone] = useState('')
  const [name, setName] = useState('')
  const [platform, setPlatform] = useState('hungerstation')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async () => {
    setError(''); setLoading(true)
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, name, platform, role })
      })
      const data = await res.json()
      if (data.error) { setError(data.error); setLoading(false); return }
      localStorage.setItem('wr_token', data.token)
      localStorage.setItem('wr_role', role)
      localStorage.setItem('wr_user', JSON.stringify(data.user))
      router.push(role === 'driver' ? '/driver' : '/restaurant')
    } catch { setError('خطأ في الاتصال'); setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">⏱ WaitReward</h1>
          <p className="text-gray-500 text-sm mt-1">حوّل وقت الانتظار إلى مكافآت</p>
        </div>
        <div className="flex gap-2 mb-6">
          {(['driver','restaurant'] as const).map(r => (
            <button key={r} onClick={() => setRole(r)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all ${role===r ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600'}`}>
              {r === 'driver' ? '🛵 مندوب' : '🏪 مطعم'}
            </button>
          ))}
        </div>
        {role === 'driver' && (
          <div className="flex gap-2 mb-4">
            {[false,true].map(n => (
              <button key={String(n)} onClick={() => setIsNew(n)}
                className={`flex-1 py-2 rounded-lg text-sm transition-all ${isNew===n ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600'}`}>
                {n ? 'تسجيل جديد' : 'دخول'}
              </button>
            ))}
          </div>
        )}
        <div className="space-y-3">
          {isNew && role === 'driver' && (
            <input value={name} onChange={e => setName(e.target.value)} placeholder="الاسم الكامل"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-gray-400" />
          )}
          <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="رقم الهاتف"
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-gray-400" />
          {isNew && role === 'driver' && (
            <select value={platform} onChange={e => setPlatform(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none">
              <option value="hungerstation">HungerStation</option>
              <option value="jahez">Jahez</option>
              <option value="marsool">مرسول</option>
              <option value="careem">كريم</option>
            </select>
          )}
        </div>
        {error && <p className="text-red-500 text-xs mt-3 text-center">{error}</p>}
        <button onClick={submit} disabled={loading}
          className="w-full mt-4 bg-gray-900 text-white py-3 rounded-xl text-sm font-medium hover:bg-gray-700 disabled:opacity-50 transition-all">
          {loading ? 'جاري...' : 'دخول'}
        </button>
        <p className="text-xs text-gray-400 text-center mt-4">للتجربة: مندوب 0501111111 · مطعم 0122345678</p>
      </div>
    </div>
  )
}
