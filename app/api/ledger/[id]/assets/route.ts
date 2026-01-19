import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { ApiResponse, LedgerAsset, AttachAssetRequest } from '@/lib/types'

// GET /api/ledger/[id]/assets - List assets for a campaign
export async function GET(
  request: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const ledger_id = context.params.id

    const { data, error } = await supabaseAdmin
      .from('ledger_assets')
      .select('*')
      .eq('ledger_id', ledger_id)
      .order('added_at', { ascending: false })

    if (error) {
      return NextResponse.json<ApiResponse<null>>({
        success: false,
        error: error.message
      }, { status: 500 })
    }

    return NextResponse.json<ApiResponse<LedgerAsset[]>>({
      success: true,
      data: data || []
    })

  } catch (err) {
    console.error('GET /api/ledger/[id]/assets error:', err)
    return NextResponse.json<ApiResponse<null>>({
      success: false,
      error: 'Internal server error'
    }, { status: 500 })
  }
}

// POST /api/ledger/[id]/assets - Attach asset to campaign
export async function POST(
  request: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const ledger_id = context.params.id
    const body: AttachAssetRequest = await request.json()

    const asset_id = `AST-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`

    const { data, error } = await supabaseAdmin
      .from('ledger_assets')
      .insert({
        asset_id,
        ledger_id,
        dam_ref: body.dam_ref || null,
        asset_type: body.asset_type || null,
        filename: body.filename || null,
        role: body.role || null,
        channels: body.channels || null,
        added_at: new Date().toISOString(),
        added_by: body.added_by || 'user'
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json<ApiResponse<null>>({
        success: false,
        error: error.message
      }, { status: 500 })
    }

    // Log the event
    const event_id = `EVT-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`
    await supabaseAdmin
      .from('ledger_events')
      .insert({
        event_id,
        ledger_id,
        event_type: 'asset_attached',
        actor: body.added_by || 'user',
        payload: { asset_id, filename: body.filename, role: body.role },
        created_at: new Date().toISOString()
      })

    // Update ledger timestamp
    await supabaseAdmin
      .from('ledger_entries')
      .update({ updated_at: new Date().toISOString() })
      .eq('ledger_id', ledger_id)

    return NextResponse.json<ApiResponse<LedgerAsset>>({
      success: true,
      data
    }, { status: 201 })

  } catch (err) {
    console.error('POST /api/ledger/[id]/assets error:', err)
    return NextResponse.json<ApiResponse<null>>({
      success: false,
      error: 'Internal server error'
    }, { status: 500 })
  }
}
