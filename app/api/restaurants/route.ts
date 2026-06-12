import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function GET() {
  const { data } = await supabaseAdmin.from('restaurants')
    .select('id, name, branch, city').eq('is_active', true)
  return NextResponse.json(data || [])
}
