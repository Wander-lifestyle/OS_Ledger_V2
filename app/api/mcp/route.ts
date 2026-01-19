import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

// =============================================================================
// MCP ROUTE - The Bridge for Claude Agents
// =============================================================================
// This endpoint is what Claude Code agents call via MCP protocol.
// It provides a simple action-based interface for:
// - Creating campaigns
// - Reading campaign state
// - Updating status
// - Attaching assets
// - Adding outputs
// =============================================================================

interface McpRequest {
  action: string
  params?: Record<string, any>
}

interface McpResponse {
  success: boolean
  data?: any
  error?: string
}

export async function POST(request: NextRequest): Promise<NextResponse<McpResponse>> {
  try {
    const body: McpRequest = await request.json()
    const { action, params = {} } = body

    switch (action) {
      // =========================================
      // CREATE - Brief Engine calls this
      // =========================================
      case 'create_campaign': {
        const ledger_id = `LED-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`
        
        const { data, error } = await supabaseAdmin
          .from('ledger_entries')
          .insert({
            ledger_id,
            project_name: params.project_name,
            brief_id: params.brief_id || null,
            status: 'intake',
            owner_name: params.owner_name || null,
            owner_email: params.owner_email || null,
            channels: params.channels || null,
            metadata: params.metadata || null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
          .select()
          .single()

        if (error) throw new Error(error.message)

        // Log creation event
        await supabaseAdmin.from('ledger_events').insert({
          event_id: `EVT-${Date.now()}`,
          ledger_id,
          event_type: 'created',
          actor: params.actor || 'brief-engine',
          payload: { project_name: params.project_name },
          created_at: new Date().toISOString()
        })

        return NextResponse.json({ success: true, data })
      }

      // =========================================
      // READ - Chat and Agents call this
      // =========================================
      case 'get_campaign': {
        const { data, error } = await supabaseAdmin
          .from('ledger_entries')
          .select('*')
          .eq('ledger_id', params.ledger_id)
          .single()

        if (error) throw new Error('Campaign not found')
        return NextResponse.json({ success: true, data })
      }

      case 'list_campaigns': {
        let query = supabaseAdmin
          .from('ledger_entries')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(params.limit || 20)

        if (params.status) {
          query = query.eq('status', params.status)
        }

        const { data, error } = await query
        if (error) throw new Error(error.message)
        return NextResponse.json({ success: true, data })
      }

      // =========================================
      // UPDATE STATUS - Agents call this
      // =========================================
      case 'update_status': {
        const { data: current } = await supabaseAdmin
          .from('ledger_entries')
          .select('status')
          .eq('ledger_id', params.ledger_id)
          .single()

        const { data, error } = await supabaseAdmin
          .from('ledger_entries')
          .update({ 
            status: params.status,
            updated_at: new Date().toISOString()
          })
          .eq('ledger_id', params.ledger_id)
          .select()
          .single()

        if (error) throw new Error(error.message)

        // Log status change
        await supabaseAdmin.from('ledger_events').insert({
          event_id: `EVT-${Date.now()}`,
          ledger_id: params.ledger_id,
          event_type: 'status_changed',
          actor: params.actor || 'agent',
          payload: { from: current?.status, to: params.status },
          created_at: new Date().toISOString()
        })

        return NextResponse.json({ success: true, data })
      }

      // =========================================
      // ASSETS - DAM Agent calls this
      // =========================================
      case 'attach_asset': {
        const asset_id = `AST-${Date.now()}`
        
        const { data, error } = await supabaseAdmin
          .from('ledger_assets')
          .insert({
            asset_id,
            ledger_id: params.ledger_id,
            dam_ref: params.dam_ref,
            asset_type: params.asset_type,
            filename: params.filename,
            role: params.role,
            channels: params.channels,
            added_at: new Date().toISOString(),
            added_by: params.actor || 'dam-agent'
          })
          .select()
          .single()

        if (error) throw new Error(error.message)
        return NextResponse.json({ success: true, data })
      }

      // =========================================
      // OUTPUTS - Newsletter/Social agents call this
      // =========================================
      case 'add_output': {
        const output_id = `OUT-${Date.now()}`
        
        const { data, error } = await supabaseAdmin
          .from('ledger_outputs')
          .insert({
            output_id,
            ledger_id: params.ledger_id,
            channel: params.channel,
            output_type: params.output_type,
            status: params.status || 'draft',
            external_id: params.external_id,
            external_url: params.external_url,
            created_at: new Date().toISOString()
          })
          .select()
          .single()

        if (error) throw new Error(error.message)

        // Log output event
        await supabaseAdmin.from('ledger_events').insert({
          event_id: `EVT-${Date.now()}`,
          ledger_id: params.ledger_id,
          event_type: 'output_generated',
          actor: params.actor || 'agent',
          payload: { output_id, channel: params.channel },
          created_at: new Date().toISOString()
        })

        return NextResponse.json({ success: true, data })
      }

      // =========================================
      // EVENTS - For AI reasoning (Level 5)
      // =========================================
      case 'get_events': {
        const { data, error } = await supabaseAdmin
          .from('ledger_events')
          .select('*')
          .eq('ledger_id', params.ledger_id)
          .order('created_at', { ascending: false })
          .limit(params.limit || 50)

        if (error) throw new Error(error.message)
        return NextResponse.json({ success: true, data })
      }

      default:
        return NextResponse.json({
          success: false,
          error: `Unknown action: ${action}. Valid actions: create_campaign, get_campaign, list_campaigns, update_status, attach_asset, add_output, get_events`
        }, { status: 400 })
    }

  } catch (err: any) {
    console.error('MCP route error:', err)
    return NextResponse.json({
      success: false,
      error: err.message || 'Internal server error'
    }, { status: 500 })
  }
}

// Health check
export async function GET() {
  return NextResponse.json({
    success: true,
    data: {
      service: 'campaign-ledger',
      version: '2.0.0',
      mcp_actions: [
        'create_campaign',
        'get_campaign', 
        'list_campaigns',
        'update_status',
        'attach_asset',
        'add_output',
        'get_events'
      ]
    }
  })
}
