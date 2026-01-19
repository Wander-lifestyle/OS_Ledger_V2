import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { ApiResponse, LedgerEntry, LedgerStatus, UpdateStatusRequest } from '@/lib/types'

// POST /api/ledger/[id]/status - Change campaign status (state machine)
export async function POST(
  request: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const ledger_id = context.params.id
    const body: UpdateStatusRequest = await request.json()

    if (!body.status) {
      return NextResponse.json<ApiResponse<null>>({
        success: false,
        error: 'status is required'
      }, { status: 400 })
    }

    // Get current status
    const { data: current, error: fetchError } = await supabaseAdmin
      .from('ledger_entries')
      .select('status')
      .eq('ledger_id', ledger_id)
      .single()

    if (fetchError || !current) {
      return NextResponse.json<ApiResponse<null>>({
        success: false,
        error: 'Campaign not found'
      }, { status: 404 })
    }

    const currentStatus = current.status as LedgerStatus
    const newStatus = body.status

    // Update status
    const { data, error } = await supabaseAdmin
      .from('ledger_entries')
      .update({ 
        status: newStatus,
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

    // Log the status change event (critical for AI reasoning)
    const event_id = `EVT-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`
    await supabaseAdmin
      .from('ledger_events')
      .insert({
        event_id,
        ledger_id,
        event_type: 'status_changed',
        actor: body.actor || 'user',
        payload: { from: currentStatus, to: newStatus },
        created_at: new Date().toISOString()
      })

    return NextResponse.json<ApiResponse<LedgerEntry>>({
      success: true,
      data
    })

  } catch (err) {
    console.error('POST /api/ledger/[id]/status error:', err)
    return NextResponse.json<ApiResponse<null>>({
      success: false,
      error: 'Internal server error'
    }, { status: 500 })
  }
}
