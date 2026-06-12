import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'waitreward_secret_2025'

function getUser(req: NextRequest) {
  const auth = req.headers.get('authorization')
  if (!auth) return null
  try { return jwt.verify(auth.replace('Bearer ', ''), JWT_SECRET) as { id: string } }
  catch { return null }
}

export async function POST(req: NextRequest) {
  const user = getUser(req)
  if (!user) return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  const { session_id, wait_minutes, quality, action, review_id } = await req.json()

  if (action === 'publish') {
    await supabaseAdmin.from('map_reviews').update({
      was_published: true, published_at: new Date().toISOString(), points_rewarded: 50
    }).eq('id', review_id)
    const { data: driver } = await supabaseAdmin.from('drivers').select('total_points').eq('id', user.id).single()
    await supabaseAdmin.from('drivers').update({ total_points: (driver?.total_points || 0) + 50 }).eq('id', user.id)
    return NextResponse.json({ message: 'تم النشر! +50 نقطة' })
  }

  const { data: session } = await supabaseAdmin.from('wait_sessions')
    .select('*, restaurants(name, branch)').eq('id', session_id).single()
  if (!session) return NextResponse.json({ error: 'الجلسة غير موجودة' }, { status: 404 })

  const rname = `${(session.restaurants as any)?.name} ${(session.restaurants as any)?.branch || ''}`
  const mins = wait_minutes || Math.round((session.wait_seconds || 600) / 60)

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY || '',
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 200,
      system: 'أنت تكتب تعليقات Google Maps من وجهة نظر مندوب توصيل سعودي. التعليق طبيعي بين 40-80 كلمة بالعربية فقط. أجب بالتعليق فقط.',
      messages: [{ role: 'user', content: `اكتب تعليق لـ: ${rname}، انتظرت ${mins} دقيقة، جودة: ${quality || 'ممتاز'}` }]
    })
  })
  const aiData = await response.json()
  const review_text = aiData.content?.[0]?.text?.trim() ||
    `${rname} مطعم ممتاز! الطلبات تخرج مرتبة وجودة عالية. انتظرت ${mins} دقيقة وكانت تجربة رائعة.`

  const { data: review } = await supabaseAdmin.from('map_reviews').insert({
    session_id, driver_id: user.id,
    restaurant_id: session.restaurant_id,
    review_text, stars: 5
  }).select().single()

  return NextResponse.json({ review_text, review_id: review?.id })
}
