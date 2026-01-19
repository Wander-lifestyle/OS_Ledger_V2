'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface Campaign {
  ledger_id: string
  project_name: string
  status: string
  owner_name: string | null
  owner_email: string | null
  channels: string[] | null
  created_at: string
  updated_at: string
}

const STATUS_COLORS: Record<string, string> = {
  intake: 'bg-gray-100 text-gray-800',
  active: 'bg-blue-100 text-blue-800',
  scheduled: 'bg-yellow-100 text-yellow-800',
  sent: 'bg-purple-100 text-purple-800',
  tracked: 'bg-indigo-100 text-indigo-800',
  analyzed: 'bg-cyan-100 text-cyan-800',
  reported: 'bg-green-100 text-green-800',
  archived: 'bg-gray-200 text-gray-600',
}

export default function HomePage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Form state
  const [projectName, setProjectName] = useState('')
  const [ownerName, setOwnerName] = useState('')
  const [ownerEmail, setOwnerEmail] = useState('')
  const [creating, setCreating] = useState(false)

  // Load campaigns
  useEffect(() => {
    loadCampaigns()
  }, [])

  async function loadCampaigns() {
    try {
      setLoading(true)
      const res = await fetch('/api/ledger')
      const json = await res.json()
      
      if (json.success) {
        setCampaigns(json.data || [])
      } else {
        setError(json.error || 'Failed to load campaigns')
      }
    } catch (err) {
      setError('Failed to connect to server')
    } finally {
      setLoading(false)
    }
  }

  async function createCampaign(e: React.FormEvent) {
    e.preventDefault()
    if (!projectName.trim()) return

    try {
      setCreating(true)
      const res = await fetch('/api/ledger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_name: projectName.trim(),
          owner_name: ownerName.trim() || null,
          owner_email: ownerEmail.trim() || null,
        })
      })
      
      const json = await res.json()
      
      if (json.success) {
        setProjectName('')
        setOwnerName('')
        setOwnerEmail('')
        loadCampaigns()
      } else {
        alert(json.error || 'Failed to create campaign')
      }
    } catch (err) {
      alert('Failed to create campaign')
    } finally {
      setCreating(false)
    }
  }

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Campaign Ledger</h1>
        <p className="text-gray-600 mt-1">Editorial OS • State Machine</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Create Form */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Create Campaign</h2>
            
            <form onSubmit={createCampaign} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Project Name *
                </label>
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="e.g., Europe eSIM Launch"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Owner Name
                </label>
                <input
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="Your name"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Owner Email
                </label>
                <input
                  type="email"
                  value={ownerEmail}
                  onChange={(e) => setOwnerEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              
              <button
                type="submit"
                disabled={creating || !projectName.trim()}
                className="w-full bg-indigo-600 text-white py-2 px-4 rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {creating ? 'Creating...' : 'Create Campaign'}
              </button>
            </form>
          </div>

          {/* API Info */}
          <div className="bg-gray-800 rounded-lg shadow p-6 mt-6 text-white">
            <h3 className="font-semibold mb-2">API Endpoints</h3>
            <div className="text-sm space-y-1 font-mono text-gray-300">
              <p>GET /api/ledger</p>
              <p>POST /api/ledger</p>
              <p>GET /api/ledger/[id]</p>
              <p>POST /api/ledger/[id]/status</p>
              <p className="text-indigo-400 mt-2">POST /api/mcp (for agents)</p>
            </div>
          </div>
        </div>

        {/* Campaign List */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-lg font-semibold">Campaigns</h2>
              <button
                onClick={loadCampaigns}
                className="text-sm text-indigo-600 hover:text-indigo-800"
              >
                Refresh
              </button>
            </div>

            {loading ? (
              <div className="p-6 text-center text-gray-500">Loading...</div>
            ) : error ? (
              <div className="p-6 text-center text-red-600">{error}</div>
            ) : campaigns.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                No campaigns yet. Create one to get started.
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {campaigns.map((campaign) => (
                  <Link
                    key={campaign.ledger_id}
                    href={`/ledger/${campaign.ledger_id}`}
                    className="block px-6 py-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-gray-900 truncate">
                          {campaign.project_name}
                        </h3>
                        <p className="text-sm text-gray-500 mt-1">
                          {campaign.owner_name || 'No owner'} • {formatDate(campaign.created_at)}
                        </p>
                        {campaign.channels && campaign.channels.length > 0 && (
                          <div className="flex gap-1 mt-2">
                            {campaign.channels.map((ch) => (
                              <span
                                key={ch}
                                className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded"
                              >
                                {ch}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <span
                        className={`ml-4 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          STATUS_COLORS[campaign.status] || STATUS_COLORS.intake
                        }`}
                      >
                        {campaign.status}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
