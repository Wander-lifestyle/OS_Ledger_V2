import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { ApiResponse, LedgerEntry } from '@/lib/types'

// GET /api/ledger/[id] - Get single campaign with all related data
export async function GET(
  request: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const ledger_id = context.params.id

    // Get the main entry
    const { data: entry, error: entryError } = await supabaseAdmin
      .from('ledger_entries')
      .select('*')
      .eq('ledger_id', ledger_id)
      .single()

    if (entryError || !entry) {
      return NextResponse.json<ApiResponse<null>>({
        success: false,
        error: 'Campaign not found'
      }, { status: 404 })
    }

    // Get events (audit trail)
    const { data: events } = await supabaseAdmin
      .from('ledger_events')
      .select('*')
      .eq('ledger_id', ledger_id)
      .order('created_at', { ascending: false })

    // Get assets
    const { data: assets } = await supabaseAdmin
      .from('ledger_assets')
      .select('*')
      .eq('ledger_id', ledger_id)
      .order('added_at', { ascending: false })

    // Get outputs
    const { data: outputs } = await supabaseAdmin
      .from('ledger_outputs')
      .select('*')
      .eq('ledger_id', ledger_id)
      .order('created_at', { ascending: false })

    return NextResponse.json({
      success: true,
      data: {
        ...entry,
        events: events || [],
        assets: assets || [],
        outputs: outputs || []
      }
    })

  } catch (err) {
    console.error('GET /api/ledger/[id] error:', err)
    return NextResponse.json<ApiResponse<null>>({
      success: false,
      error: 'Internal server error'
    }, { status: 500 })
  }
}

// PATCH /api/ledger/[id] - Update campaign metadata
export async function PATCH(
  request: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const ledger_id = context.params.id
    const body = await request.json()

    // Only allow updating certain fields
    const allowedFields = ['project_name', 'owner_name', 'owner_email', 'channels', 'metadata']
    const updates: Record<string, any> = { updated_at: new Date().toISOString() }

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updates[field] = body[field]
      }
    }

    const { data, error } = await supabaseAdmin
      .from('ledger_entries')
      .update(updates)
      .eq('ledger_id', ledger_id)
      .select()
      .single()

    if (error) {
      return NextResponse.json<ApiResponse<null>>({
        success: false,
        error: error.message
      }, { status: 500 })
    }

    return NextResponse.json<ApiResponse<LedgerEntry>>({
      success: true,
      data
    })

  } catch (err) {
    console.error('PATCH /api/ledger/[id] error:', err)
    return NextResponse.json<ApiResponse<null>>({
      success: false,
      error: 'Internal server error'
    }, { status: 500 })
  }
}

// DELETE /api/ledger/[id] - Delete campaign (soft delete via archive)
export async function DELETE(
  request: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const ledger_id = context.params.id

    // Get current status first
    const { data: current } = await supabaseAdmin
      .from('ledger_entries')
      .select('status')
      .eq('ledger_id', ledger_id)
      .single()

    // Soft delete: set status to archived
    const { data, error } = await supabaseAdmin
      .from('ledger_entries')
      .update({ 
        status: 'archived',
        updated_at: new Date().toISOString()
      })
      .eq('ledger_id', ledger_id)
      .select()
      .single()

    if (error) {
      return NextResponse.json<ApiResponse<null>>({
        success: false,
        error: error.message
      }, { status: 500 })
    }

    // Log the archive event
    const event_id = `EVT-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`
    await supabaseAdmin
      .from('ledger_events')
      .insert({
        event_id,
        ledger_id,
        event_type: 'status_changed',
        actor: 'user',
        payload: { from: current?.status, to: 'archived' },
        created_at: new Date().toISOString()
      })

    return NextResponse.json<ApiResponse<LedgerEntry>>({
      success: true,
      data
    })

  } catch (err) {
    console.error('DELETE /api/ledger/[id] error:', err)
    return NextResponse.json<ApiResponse<null>>({
      success: false,
      error: 'Internal server error'
    }, { status: 500 })
  }
}
