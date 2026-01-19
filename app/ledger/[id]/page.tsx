'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'

interface Campaign {
  ledger_id: string
  project_name: string
  brief_id: string | null
  status: string
  owner_name: string | null
  owner_email: string | null
  channels: string[] | null
  created_at: string
  updated_at: string
  metadata: any
  events: LedgerEvent[]
  assets: Asset[]
  outputs: Output[]
}

interface LedgerEvent {
  event_id: string
  event_type: string
  actor: string | null
  payload: any
  created_at: string
}

interface Asset {
  asset_id: string
  filename: string | null
  role: string | null
  asset_type: string | null
}

interface Output {
  output_id: string
  channel: string | null
  output_type: string | null
  status: string | null
  external_url: string | null
}

const STATUSES = ['intake', 'active', 'scheduled', 'sent', 'tracked', 'analyzed', 'reported', 'archived']

const STATUS_COLORS: Record<string, string> = {
  intake: 'bg-gray-100 text-gray-800 border-gray-300',
  active: 'bg-blue-100 text-blue-800 border-blue-300',
  scheduled: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  sent: 'bg-purple-100 text-purple-800 border-purple-300',
  tracked: 'bg-indigo-100 text-indigo-800 border-indigo-300',
  analyzed: 'bg-cyan-100 text-cyan-800 border-cyan-300',
  reported: 'bg-green-100 text-green-800 border-green-300',
  archived: 'bg-gray-200 text-gray-600 border-gray-400',
}

export default function CampaignDetailPage() {
  const params = useParams()
  const ledgerId = params.id as string
  
  const [campaign, setCampaign] = useState<Campaign | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    loadCampaign()
  }, [ledgerId])

  async function loadCampaign() {
    try {
      setLoading(true)
      const res = await fetch(`/api/ledger/${ledgerId}`)
      const json = await res.json()
      
      if (json.success) {
        setCampaign(json.data)
      } else {
        setError(json.error || 'Campaign not found')
      }
    } catch (err) {
      setError('Failed to load campaign')
    } finally {
      setLoading(false)
    }
  }

  async function updateStatus(newStatus: string) {
    if (!campaign || updating) return
    
    try {
      setUpdating(true)
      const res = await fetch(`/api/ledger/${ledgerId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, actor: 'user' })
      })
      
      const json = await res.json()
      
      if (json.success) {
        loadCampaign()
      } else {
        alert(json.error || 'Failed to update status')
      }
    } catch (err) {
      alert('Failed to update status')
    } finally {
      setUpdating(false)
    }
  }

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  function formatEventPayload(payload: any): string {
    if (!payload) return ''
    if (payload.from && payload.to) {
      return `${payload.from} → ${payload.to}`
    }
    if (payload.project_name) {
      return payload.project_name
    }
    if (payload.channel) {
      return payload.channel
    }
    return JSON.stringify(payload)
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <p className="text-gray-500">Loading...</p>
      </div>
    )
  }

  if (error || !campaign) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <p className="text-red-600">{error || 'Campaign not found'}</p>
        <Link href="/" className="text-indigo-600 hover:underline mt-4 inline-block">
          ← Back to list
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Back link */}
      <Link href="/" className="text-indigo-600 hover:underline text-sm">
        ← All Campaigns
      </Link>

      {/* Header */}
      <div className="mt-4 mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{campaign.project_name}</h1>
        <p className="text-gray-500 text-sm mt-1">
          {campaign.ledger_id} • Created {formatDate(campaign.created_at)}
        </p>
      </div>

      {/* Status State Machine */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">Status</h2>
        
        <div className="flex flex-wrap gap-2">
          {STATUSES.map((status) => (
            <button
              key={status}
              onClick={() => updateStatus(status)}
              disabled={updating || campaign.status === status}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-all ${
                campaign.status === status
                  ? STATUS_COLORS[status] + ' ring-2 ring-offset-2 ring-indigo-500'
                  : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
              } disabled:cursor-not-allowed`}
            >
              {status}
            </button>
          ))}
        </div>

        <p className="text-xs text-gray-500 mt-3">
          Click a status to transition. Events are logged automatically.
        </p>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {/* Basic Info */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Details</h2>
          <dl className="space-y-3">
            <div>
              <dt className="text-sm text-gray-500">Owner</dt>
              <dd className="font-medium">{campaign.owner_name || '—'}</dd>
            </div>
            <div>
              <dt className="text-sm text-gray-500">Email</dt>
              <dd className="font-medium">{campaign.owner_email || '—'}</dd>
            </div>
            <div>
              <dt className="text-sm text-gray-500">Brief ID</dt>
              <dd className="font-medium font-mono text-sm">{campaign.brief_id || '—'}</dd>
            </div>
            <div>
              <dt className="text-sm text-gray-500">Channels</dt>
              <dd>
                {campaign.channels && campaign.channels.length > 0 ? (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {campaign.channels.map((ch) => (
                      <span key={ch} className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded">
                        {ch}
                      </span>
                    ))}
                  </div>
                ) : (
                  '—'
                )}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-gray-500">Last Updated</dt>
              <dd className="font-medium">{formatDate(campaign.updated_at)}</dd>
            </div>
          </dl>
        </div>

        {/* Outputs */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Outputs ({campaign.outputs?.length || 0})</h2>
          {campaign.outputs && campaign.outputs.length > 0 ? (
            <ul className="space-y-2">
              {campaign.outputs.map((output) => (
                <li key={output.output_id} className="text-sm border-b pb-2">
                  <span className="font-medium">{output.output_type}</span>
                  <span className="text-gray-500"> • {output.channel}</span>
                  {output.status && (
                    <span className="ml-2 text-xs bg-gray-100 px-1.5 py-0.5 rounded">
                      {output.status}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-gray-500 text-sm">No outputs yet</p>
          )}
        </div>
      </div>

      {/* Assets */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">Assets ({campaign.assets?.length || 0})</h2>
        {campaign.assets && campaign.assets.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {campaign.assets.map((asset) => (
              <div key={asset.asset_id} className="border rounded p-3 text-sm">
                <p className="font-medium truncate">{asset.filename || 'Unnamed'}</p>
                <p className="text-gray-500 text-xs">{asset.role || asset.asset_type}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-sm">No assets attached</p>
        )}
      </div>

      {/* Event Log */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4">Event Log ({campaign.events?.length || 0})</h2>
        {campaign.events && campaign.events.length > 0 ? (
          <ul className="space-y-3">
            {campaign.events.map((event) => (
              <li key={event.event_id} className="flex items-start gap-3 text-sm">
                <span className="text-gray-400 text-xs whitespace-nowrap mt-0.5">
                  {formatDate(event.created_at)}
                </span>
                <div>
                  <span className="font-medium">{event.event_type}</span>
                  {event.actor && (
                    <span className="text-gray-500"> by {event.actor}</span>
                  )}
                  {event.payload && (
                    <span className="text-gray-600 ml-1">
                      ({formatEventPayload(event.payload)})
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-gray-500 text-sm">No events recorded</p>
        )}
      </div>
    </div>
  )
}
