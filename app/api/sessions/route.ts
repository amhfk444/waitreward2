import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { calcPoints } from '@/lib/points'
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'waitreward_secret_2025'

function getUser(req: NextRequest) {
  const auth = req.headers.get('authorization')
  if (!auth) return null
  try { return jwt.verify(auth.replace('Bearer ', ''), JWT_SECRET) as { id: string, role: string } }
  catch { return null }
}

export async function GET(req: NextRequest) {
  const user = getUser(req)
  if (!user) return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  const type = new URL(req.url).searchParams.get('type')

  if (type === 'active') {
    const { data } = await supabaseAdmin.from('wait_sessions')
      .select('*, restaurants(name, branch)').eq('driver_id', user.id).eq('status', 'waiting').single()
    return NextResponse.json(data || null)
  }
  if (type === 'history') {
    const { data } = await supabaseAdmin.from('wait_sessions')
      .select('*, restaurants(name, branch)').eq('driver_id', user.id)
      .order('created_at', { ascending: false }).limit(20)
    return NextResponse.json(data || [])
  }
  if (type === 'restaurant') {
    const { data } = await supabaseAdmin.from('wait_sessions')
      .select('*, drivers(name, phone, platform)').eq('restaurant_id', user.id).eq('status', 'waiting')
    return NextResponse.json(data || [])
  }
  return NextResponse.json([])
}

export async function POST(req: NextRequest) {
  const user = getUser(req)
  if (!user) return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  const { action, restaurant_id, session_id } = await req.json()

  if (action === 'start') {
    const { data: existing } = await supabaseAdmin.from('wait_sessions')
      .select('id').eq('driver_id', user.id).eq('status', 'waiting').single()
    if (existing) return NextResponse.json({ error: 'لديك جلسة قائمة', session_id: existing.id }, { status: 409 })
    const { data, error } = await supabaseAdmin.from('wait_sessions')
      .insert({ driver_id: user.id, restaurant_id, status: 'waiting' }).select().single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ session: data })
  }

  if (action === 'complete') {
    const { data: session } = await supabaseAdmin.from('wait_sessions')
      .select('*').eq('id', session_id).eq('driver_id', user.id).single()
    if (!session) return NextResponse.json({ error: 'الجلسة غير موجودة' }, { status: 404 })
    const seconds = Math.floor((Date.now() - new Date(session.started_at).getTime()) / 1000)
    const points = calcPoints(seconds)
    await supabaseAdmin.from('wait_sessions').update({
      ended_at: new Date().toISOString(), status: 'completed',
      points_earned: points, wait_seconds: seconds
    }).eq('id', session_id)
    const { data: driver } = await supabaseAdmin.from('drivers').select('total_points').eq('id', user.id).single()
    await supabaseAdmin.from('drivers').update({ total_points: (driver?.total_points || 0) + points }).eq('id', user.id)
    return NextResponse.json({ points_earned: points, session_id, prompt_review: true })
  }

  return NextResponse.json({ error: 'action غير معروف' }, { status: 400 })
}
