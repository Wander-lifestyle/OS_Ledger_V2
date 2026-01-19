import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { CreateCampaignRequest, ApiResponse, LedgerEntry } from '@/lib/types'

// GET /api/ledger - List all campaigns (with optional filters)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const search = searchParams.get('search')
    const limit = parseInt(searchParams.get('limit') || '50')

    let query = supabaseAdmin
      .from('ledger_entries')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit)

    // Filter by status if provided
    if (status) {
      query = query.eq('status', status)
    }

    // Search by project name if provided
    if (search) {
      query = query.ilike('project_name', `%${search}%`)
    }

    const { data, error } = await query

    if (error) {
      console.error('Supabase error:', error)
      return NextResponse.json<ApiResponse<null>>({
        success: false,
        error: error.message
      }, { status: 500 })
    }

    return NextResponse.json<ApiResponse<LedgerEntry[]>>({
      success: true,
      data: data || []
    })

  } catch (err) {
    console.error('GET /api/ledger error:', err)
    return NextResponse.json<ApiResponse<null>>({
      success: false,
      error: 'Internal server error'
    }, { status: 500 })
  }
}

// POST /api/ledger - Create new campaign
export async function POST(request: NextRequest) {
  try {
    const body: CreateCampaignRequest = await request.json()

    // Validate required fields
    if (!body.project_name || body.project_name.trim() === '') {
      return NextResponse.json<ApiResponse<null>>({
        success: false,
        error: 'project_name is required'
      }, { status: 400 })
    }

    // Generate ledger ID
    const ledger_id = `LED-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`

    // Create the entry
    const { data: entry, error: entryError } = await supabaseAdmin
      .from('ledger_entries')
      .insert({
        ledger_id,
        project_name: body.project_name.trim(),
        brief_id: body.brief_id || null,
        status: 'intake',
        owner_name: body.owner_name || null,
        owner_email: body.owner_email || null,
        channels: body.channels || null,
        metadata: body.metadata || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single()

    if (entryError) {
      console.error('Create entry error:', entryError)
      return NextResponse.json<ApiResponse<null>>({
        success: false,
        error: entryError.message
      }, { status: 500 })
    }

    // Log the creation event (for AI audit trail)
    const event_id = `EVT-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`
    await supabaseAdmin
      .from('ledger_events')
      .insert({
        event_id,
        ledger_id,
        event_type: 'created',
        actor: body.metadata?.actor || 'user',
        payload: { project_name: body.project_name, channels: body.channels },
        created_at: new Date().toISOString()
      })

    return NextResponse.json<ApiResponse<LedgerEntry>>({
      success: true,
      data: entry
    }, { status: 201 })

  } catch (err) {
    console.error('POST /api/ledger error:', err)
    return NextResponse.json<ApiResponse<null>>({
      success: false,
      error: 'Internal server error'
    }, { status: 500 })
  }
}
