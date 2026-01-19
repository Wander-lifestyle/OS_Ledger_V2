// =============================================================================
// CAMPAIGN LEDGER TYPES - Editorial OS
// =============================================================================
// These types support the full Level 1-5 progression:
// - Level 1: Basic CRUD (create, read, update campaigns)
// - Level 2: Orchestration (Brief Engine creates entries, Chat reads them)
// - Level 3: Simple Track (status transitions, events logged)
// - Level 4: Connected Track (assets attached, outputs tracked)
// - Level 5: Autonomous Agent (learned patterns, performance data)
// =============================================================================

// Valid campaign statuses - the state machine
export type LedgerStatus = 
  | 'intake'      // Brief created, not yet started
  | 'active'      // Work in progress
  | 'scheduled'   // Content scheduled for delivery
  | 'sent'        // Content delivered
  | 'tracked'     // Performance data collected
  | 'analyzed'    // AI has analyzed results
  | 'reported'    // VP report generated
  | 'archived'    // Campaign complete

// Valid status transitions (for Level 3+)
export const VALID_TRANSITIONS: Record<LedgerStatus, LedgerStatus[]> = {
  intake: ['active', 'archived'],
  active: ['scheduled', 'archived'],
  scheduled: ['sent', 'archived'],
  sent: ['tracked', 'archived'],
  tracked: ['analyzed', 'archived'],
  analyzed: ['reported', 'archived'],
  reported: ['archived'],
  archived: []
}

// Event types for audit trail (for AI reasoning in Level 5)
export type EventType = 
  | 'created'
  | 'status_changed'
  | 'asset_attached'
  | 'asset_removed'
  | 'output_generated'
  | 'performance_tracked'
  | 'pattern_learned'
  | 'report_generated'

// Core ledger entry - matches your Supabase schema
export interface LedgerEntry {
  ledger_id: string
  project_name: string
  brief_id: string | null
  status: LedgerStatus
  owner_name: string | null
  owner_email: string | null
  channels: string[] | null
  created_at: string
  updated_at: string
  metadata: Record<string, any> | null
}

// Event log entry - for audit trail and AI reasoning
export interface LedgerEvent {
  event_id: string
  ledger_id: string
  event_type: EventType
  actor: string | null  // 'user', 'brief-engine', 'newsletter-agent', etc.
  payload: Record<string, any> | null
  created_at: string
}

// Asset attachment - for DAM integration (Level 4+)
export interface LedgerAsset {
  asset_id: string
  ledger_id: string
  dam_ref: string | null     // Reference to Light DAM
  asset_type: string | null  // 'image', 'video', 'document'
  filename: string | null
  role: string | null        // 'hero', 'support', 'background'
  channels: string[] | null  // Which channels this asset is for
  added_at: string
  added_by: string | null
}

// Output tracking - for generated content (Level 4+)
export interface LedgerOutput {
  output_id: string
  ledger_id: string
  channel: string | null      // 'email', 'social', 'landing'
  output_type: string | null  // 'newsletter', 'post', 'page'
  status: string | null       // 'draft', 'scheduled', 'sent'
  external_id: string | null  // Beehiiv post ID, Buffer post ID, etc.
  external_url: string | null // Link to the output
  created_at: string
}

// API response wrapper
export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
}

// Create campaign request (from Brief Engine)
export interface CreateCampaignRequest {
  project_name: string
  brief_id?: string
  owner_name?: string
  owner_email?: string
  channels?: string[]
  metadata?: Record<string, any>
}

// Update status request (for state machine)
export interface UpdateStatusRequest {
  status: LedgerStatus
  actor?: string  // Who/what is making this change
}

// Attach asset request
export interface AttachAssetRequest {
  dam_ref?: string
  asset_type?: string
  filename?: string
  role?: string
  channels?: string[]
  added_by?: string
}

// Add output request
export interface AddOutputRequest {
  channel: string
  output_type: string
  status?: string
  external_id?: string
  external_url?: string
}
