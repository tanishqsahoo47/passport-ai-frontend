import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { MOCK_PASSPORT, normalizePassport } from '../utils/mockData'
import AgentRadar from '../components/RadarChart'
import { perceiveStore, compareStores } from '../api/client'
import { ChevronLeft, Search, CheckCircle, XCircle, AlertTriangle } from 'lucide-react'

const SUGGESTED = [
  "best snowboard for beginners",
  "advanced all-mountain snowboard",
  "gift ideas for snowboarders under $500",
  "eco-friendly sports gear",
]

// Simulate /perceive response from mock data when backend unavailable
function simulatePerceive(products, applyFixes) {
  return {
    can_answer_query: applyFixes,
    recommended_products: applyFixes
      ? products.filter(p => p.overall_score > 50).map(p => ({ title: p.title, reason: 'Meets query criteria based on passport data' }))
      : [],
    products_skipped: applyFixes
      ? products.filter(p => p.overall_score <= 50).map(p => ({ title: p.title, reason: p.issues?.[0]?.description || 'Insufficient structured data' }))
      : products.map(p => ({ title: p.title, reason: p.issues?.[0]?.description || 'Missing context — AI skipped this product' })),
  }
}

// Normalize /compare response to agent scores shape
function extractCompareScores(data, yourStoreUrl) {
  if (!data?.stores) return null
  const competitor = data.stores.find(s => !s.is_yours)
  if (!competitor) return null
  // Build fake per-agent scores from gaps/wins
  const scores = { visibility: 70, hallucination: 70, context: 70, trust: 70, staleness: 70 }
  ;(data.gaps || []).forEach(g => { scores[g.agent] = g.their_score })
  ;(data.wins || []).forEach(w => { scores[w.agent] = w.their_score })
  return scores
}

export default function Perceive() {
  const { passportData: raw, storeUrl, shopifyToken } = useApp()
  const navigate = useNavigate()
  const d = raw ? (raw._normalized ? raw : normalizePassport(raw)) : normalizePassport(MOCK_PASSPORT)

  const [query, setQuery]               = useState('')
  const [loading, setLoading]           = useState(false)
  const [beforeData, setBeforeData]     = useState(null)
  const [afterData, setAfterData]       = useState(null)
  const [competitorUrl, setCompetitorUrl] = useState('')
  const [compareScores, setCompareScores] = useState(null)
  const [compareGaps, setCompareGaps]   = useState(null)

  const handleRun = async () => {
    if (!query) return
    setLoading(true)
    try {
      const [before, after] = await Promise.all([
        perceiveStore(storeUrl || d.store_url, shopifyToken, query, false),
        perceiveStore(storeUrl || d.store_url, shopifyToken, query, true),
      ])
      setBeforeData(before.data)
      setAfterData(after.data)
    } catch {
      setBeforeData(simulatePerceive(d.products, false))
      setAfterData(simulatePerceive(d.products, true))
    }
    setLoading(false)
  }

  const handleCompare = async () => {
    if (!competitorUrl) return
    try {
      const res = await compareStores(storeUrl || d.store_url, shopifyToken, [competitorUrl], d.monthly_revenue)
      setCompareScores(extractCompareScores(res.data, storeUrl))
      setCompareGaps(res.data?.gaps || [])
    } catch {
      // Demo fallback
      setCompareScores({ visibility: 90, hallucination: 85, context: 30, trust: 75, staleness: 70 })
      setCompareGaps([{ agent: 'context', your_score: d.agent_scores.context, their_score: 72, gap: 72 - d.agent_scores.context, urgency: 'critical', message: `You're losing on Context: ${d.agent_scores.context} vs 72` }])
    }
  }

  const Panel = ({ title, data, applyFixes }) => {
    if (!data) return null
    const recommended = data.recommended_products || []
    const skipped = data.products_skipped || []
    const canAnswer = data.can_answer_query

    return (
      <div className={`rounded-xl border-2 p-4 ${applyFixes ? 'border-green-300 bg-green-50' : 'border-gray-200 bg-white'}`}>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-sm text-gray-700">{title}</h3>
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${
            applyFixes ? 'bg-green-100 text-green-700 border-green-300' : 'bg-gray-100 text-gray-600 border-gray-300'
          }`}>
            can_answer_query: {canAnswer ? 'YES' : 'NO'}
          </span>
        </div>

        {recommended.length > 0 && (
          <div className="mb-2 space-y-1">
            {recommended.map((p, i) => (
              <div key={i} className="flex items-start gap-2.5 rounded-lg p-3 text-sm bg-green-50 border border-green-200">
                <CheckCircle size={14} className="text-green-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-green-800">{p.title}</p>
                  {p.reason && <p className="text-xs text-green-600 mt-0.5">{p.reason}</p>}
                </div>
              </div>
            ))}
          </div>
        )}

        {skipped.length > 0 && (
          <div className="space-y-1">
            {skipped.map((p, i) => (
              <div key={i} className="flex items-start gap-2.5 rounded-lg p-3 text-sm bg-red-50 border border-red-200">
                <XCircle size={14} className="text-red-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-red-700">{p.title}</p>
                  {p.reason && <p className="text-xs text-red-500 mt-0.5">{p.reason}</p>}
                </div>
              </div>
            ))}
          </div>
        )}

        {data.overall_response && (
          <p className="mt-3 text-xs text-gray-500 italic border-t border-gray-200 pt-3">
            AI said: "{data.overall_response.slice(0, 140)}..."
          </p>
        )}

        <div className={`mt-3 pt-3 border-t text-xs font-medium ${applyFixes ? 'border-green-200 text-green-700' : 'border-gray-200 text-gray-500'}`}>
          {recommended.length} recommended · {skipped.length} skipped
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/dashboard')} className="flex items-center gap-1.5 text-gray-500 hover:text-gray-800 text-sm">
              <ChevronLeft size={16} /> Dashboard
            </button>
            <span className="text-gray-300">·</span>
            <span className="text-gray-600 text-sm font-semibold">How AI Sees Your Store</span>
          </div>
          <span className="text-xs bg-violet-50 border border-violet-200 text-violet-600 px-2 py-0.5 rounded-full font-medium">Route: /perceive</span>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">

        {/* Query input */}
        <section className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <h2 className="font-bold text-gray-800 mb-1">Type a shopper query</h2>
          <p className="text-sm text-gray-500 mb-4">Simulate what happens when a customer asks an AI agent.</p>
          <div className="flex gap-2 mb-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type="text" value={query} onChange={e => setQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleRun()}
                placeholder="e.g. best snowboard for beginners"
                className="w-full pl-9 pr-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-400" />
            </div>
            <button onClick={handleRun} disabled={loading || !query}
              className="bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white font-semibold px-5 py-3 rounded-xl text-sm transition-colors">
              {loading ? 'Running...' : 'Run →'}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED.map((q, i) => (
              <button key={i} onClick={() => setQuery(q)}
                className="text-xs bg-gray-100 hover:bg-violet-50 hover:text-violet-700 border border-gray-200 hover:border-violet-200 text-gray-600 px-3 py-1.5 rounded-full transition-colors">
                {q}
              </button>
            ))}
          </div>
        </section>

        {/* Before / After */}
        {(beforeData || afterData) && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle size={14} className="text-amber-500" />
              <span className="text-xs font-semibold text-gray-600">
                Query: "<span className="text-violet-700">{query}</span>"
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Panel title="Before fixes (apply_fixes: false)" data={beforeData} applyFixes={false} />
              <Panel title="After fixes (apply_fixes: true)"  data={afterData}  applyFixes={true} />
            </div>
            <p className="text-center text-xs text-gray-400 mt-3">
              ↑ Same store. Same query. The only difference is the AI Passport.
            </p>
          </section>
        )}

        {/* Radar + Compare */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
            <h3 className="font-bold text-sm text-gray-700 mb-1">Your AI Agent Radar</h3>
            <p className="text-xs text-gray-400 mb-3">
              {compareScores ? 'Your scores (purple) vs competitor (red)' : 'Enter competitor URL to overlay comparison'}
            </p>
            <AgentRadar scores={d.agent_scores} compareScores={compareScores} />
            {compareGaps && compareGaps.length > 0 && (
              <div className="mt-3 space-y-1">
                {compareGaps.map((g, i) => (
                  <div key={i} className="p-2 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                    {g.message}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
            <h3 className="font-bold text-sm text-gray-700 mb-1">Compare with competitor</h3>
            <p className="text-xs text-gray-400 mb-4">Overlay their agent scores on your radar.</p>
            <input type="text" value={competitorUrl} onChange={e => setCompetitorUrl(e.target.value)}
              placeholder="https://kith.com or competitor.myshopify.com"
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm mb-3 focus:outline-none focus:border-violet-400" />
            <button onClick={handleCompare} disabled={!competitorUrl}
              className="w-full bg-gray-800 hover:bg-gray-700 disabled:opacity-40 text-white text-sm font-medium py-2.5 rounded-xl transition-colors">
              Compare stores →
            </button>
            {compareScores && (
              <div className="mt-4 space-y-2">
                {Object.entries(d.agent_scores).map(([key, val]) => {
                  const comp = compareScores[key] ?? 0
                  const delta = val - comp
                  return (
                    <div key={key} className="flex items-center justify-between text-xs">
                      <span className="text-gray-600 capitalize">{key}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-violet-700">{val}</span>
                        <span className="text-gray-400">vs</span>
                        <span className="font-medium text-red-600">{comp}</span>
                        <span className={`font-bold ${delta >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {delta >= 0 ? '+' : ''}{delta}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
