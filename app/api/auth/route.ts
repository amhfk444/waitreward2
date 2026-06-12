import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'waitreward_secret_2025'

export async function POST(req: NextRequest) {
  const { phone, name, platform, role } = await req.json()
  if (!phone) return NextResponse.json({ error: 'رقم الهاتف مطلوب' }, { status: 400 })

  if (role === 'restaurant') {
    const { data, error } = await supabaseAdmin
      .from('restaurants').select('*').eq('phone', phone).single()
    if (error || !data) return NextResponse.json({ error: 'المطعم غير موجود' }, { status: 404 })
    const token = jwt.sign({ id: data.id, role: 'restaurant' }, JWT_SECRET, { expiresIn: '7d' })
    return NextResponse.json({ token, user: data })
  }

  const { data: existing } = await supabaseAdmin
    .from('drivers').select('*').eq('phone', phone).single()
  if (existing) {
    const token = jwt.sign({ id: existing.id, role: 'driver' }, JWT_SECRET, { expiresIn: '7d' })
    return NextResponse.json({ token, user: existing })
  }

  if (!name) return NextResponse.json({ error: 'الاسم مطلوب للتسجيل' }, { status: 400 })
  const { data: newDriver, error } = await supabaseAdmin
    .from('drivers').insert({ name, phone, platform: platform || 'other' }).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const token = jwt.sign({ id: newDriver.id, role: 'driver' }, JWT_SECRET, { expiresIn: '7d' })
  return NextResponse.json({ token, user: newDriver })
}
