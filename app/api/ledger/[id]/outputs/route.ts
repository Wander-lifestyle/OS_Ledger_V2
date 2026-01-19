import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { ApiResponse, LedgerOutput, AddOutputRequest } from '@/lib/types'

// GET /api/ledger/[id]/outputs - List outputs for a campaign
export async function GET(
  request: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const ledger_id = context.params.id

    const { data, error } = await supabaseAdmin
      .from('ledger_outputs')
      .select('*')
      .eq('ledger_id', ledger_id)
      .order('created_at', { ascending: false })

    if (error) {
      return NextResponse.json<ApiResponse<null>>({
        success: false,
        error: error.message
      }, { status: 500 })
    }

    return NextResponse.json<ApiResponse<LedgerOutput[]>>({
      success: true,
      data: data || []
    })

  } catch (err) {
    console.error('GET /api/ledger/[id]/outputs error:', err)
    return NextResponse.json<ApiResponse<null>>({
      success: false,
      error: 'Internal server error'
    }, { status: 500 })
  }
}

// POST /api/ledger/[id]/outputs - Add output to campaign
export async function POST(
  request: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const ledger_id = context.params.id
    const body: AddOutputRequest = await request.json()

    if (!body.channel || !body.output_type) {
      return NextResponse.json<ApiResponse<null>>({
        success: false,
        error: 'channel and output_type are required'
      }, { status: 400 })
    }

    const output_id = `OUT-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`

    const { data, error } = await supabaseAdmin
      .from('ledger_outputs')
      .insert({
        output_id,
        ledger_id,
        channel: body.channel,
        output_type: body.output_type,
        status: body.status || 'draft',
        external_id: body.external_id || null,
        external_url: body.external_url || null,
        created_at: new Date().toISOString()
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
        event_type: 'output_generated',
        actor: 'system',
        payload: { output_id, channel: body.channel, output_type: body.output_type },
        created_at: new Date().toISOString()
      })

    // Update ledger timestamp
    await supabaseAdmin
      .from('ledger_outputs')
      .update({ updated_at: new Date().toISOString() })
      .eq('ledger_id', ledger_id)

    return NextResponse.json<ApiResponse<LedgerOutput>>({
      success: true,
      data
    }, { status: 201 })

  } catch (err) {
    console.error('POST /api/ledger/[id]/outputs error:', err)
    return NextResponse.json<ApiResponse<null>>({
      success: false,
      error: 'Internal server error'
    }, { status: 500 })
  }
}
