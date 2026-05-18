// Mock data shaped to match the REAL backend /analyze response exactly
export const MOCK_PASSPORT = {
  success: true,
  store: "ai-commerce-cs1dhfyl.myshopify.com",
  store_score: 67,
  revenue_at_risk: {
    formatted_monthly: "$1,054",
    formatted_annually: "$12,648",
    at_risk_pct: 10.2
  },
  store_summary: {
    products_analyzed: 3,
    invisible_products: 2,
    invisible_pct: 67,
    top_missing_fields: ["seo_title", "description", "sku"],
    worst_product: "The Inventory Not Tracked Snowboard"
  },
  products: [
    {
      id: "p1",
      title: "The Inventory Not Tracked Snowboard",
      overall_score: 34,
      worst_agent: "context",
      scores: { visibility: 75, hallucination: 100, context: 20, trust: 30, staleness: 100 },
      action_plan: [
        { priority: 1, agent: "context", label: "Add use-case context and tags", severity: "critical", score: 20, score_gain: 12,
          fixes: { use_case_tags: ["Advanced", "All-Mountain", "High-Speed"], context_description: "Designed for experienced riders tackling all-mountain terrain at high speed. Built for confident carving and responsive edge control." } },
        { priority: 2, agent: "trust", label: "Add trust signals", severity: "critical", score: 30, score_gain: 10,
          fixes: { metafields_to_add: ["review_count", "warranty_years"], review_prompt: "Ask your top customers to leave a review mentioning terrain type." } }
      ]
    },
    {
      id: "p2",
      title: "Premium All-Mountain Snowboard",
      overall_score: 72,
      worst_agent: "staleness",
      scores: { visibility: 85, hallucination: 90, context: 70, trust: 65, staleness: 40 },
      action_plan: [
        { priority: 1, agent: "staleness", label: "Refresh product data", severity: "medium", score: 40, score_gain: 8,
          fixes: { update_checklist: ["Update description with current season specs", "Refresh images", "Confirm inventory count"] } }
      ]
    },
    {
      id: "p3",
      title: "Beginner Freestyle Board",
      overall_score: 51,
      worst_agent: "hallucination",
      scores: { visibility: 60, hallucination: 30, context: 55, trust: 70, staleness: 65 },
      action_plan: [
        { priority: 1, agent: "hallucination", label: "Ground unverifiable claims", severity: "high", score: 30, score_gain: 14,
          fixes: { rewritten_description: "A forgiving, playful board built for beginners and park riders. Soft flex makes learning easier and reduces fatigue." } },
        { priority: 2, agent: "visibility", label: "Add missing structured fields", severity: "medium", score: 60, score_gain: 8,
          fixes: { suggested_tags: ["beginner", "freestyle", "park", "soft-flex"], seo_title: "Beginner Freestyle Snowboard — Soft Flex for Learning & Park Riding" } }
      ]
    }
  ]
}

function formatFix(fixes) {
  if (!fixes) return ''
  if (typeof fixes === 'string') return fixes
  return fixes.context_description || fixes.rewritten_description || fixes.review_prompt
    || (fixes.use_case_tags ? 'Tags: ' + fixes.use_case_tags.join(', ') : '')
    || (fixes.suggested_tags ? 'Tags: ' + fixes.suggested_tags.join(', ') : '')
    || (fixes.update_checklist ? fixes.update_checklist.join(' · ') : '')
    || (fixes.seo_title ? 'SEO title: ' + fixes.seo_title : '')
    || (fixes.metafields_to_add ? 'Add metafields: ' + fixes.metafields_to_add.join(', ') : '')
    || JSON.stringify(fixes)
}

function parseRevenueStr(str) {
  if (!str) return null
  return Number(str.replace(/[$,]/g, ''))
}

export function normalizePassport(data) {
  if (data._normalized) return data

  const products = (data.products || []).map(p => ({
    id: p.id || p.title,
    title: p.title,
    overall_score: p.overall_score,
    worst_agent: p.worst_agent || (p.action_plan?.[0]?.agent ?? 'unknown'),
    fixed: false,
    mini_scores: p.scores || p.mini_scores || {},
    issues: (p.action_plan || []).map(a => ({
      severity: a.severity,
      agent: a.agent,
      description: a.label,
      fix: formatFix(a.fixes)
    }))
  }))

  const action_plan = []
  ;(data.products || []).forEach(p => {
    ;(p.action_plan || []).forEach(a => {
      action_plan.push({
        priority: a.priority,
        severity: a.severity,
        agent: a.agent,
        product: p.title,
        fix: a.label,
        score_gain: a.score_gain || 0,
        copy: formatFix(a.fixes)
      })
    })
  })
  action_plan.sort((a, b) => a.priority - b.priority)

  const agentKeys = ['visibility', 'hallucination', 'context', 'trust', 'staleness']
  const agent_scores = {}
  agentKeys.forEach(k => {
    const vals = products.map(p => p.mini_scores[k]).filter(v => v != null)
    agent_scores[k] = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0
  })

  return {
    _normalized: true,
    store_url: data.store || data.store_url,
    analyzed_at: data.analyzed_at || new Date().toISOString(),
    store_score: data.store_score,
    products_analyzed: data.store_summary?.products_analyzed ?? products.length,
    products_invisible: data.store_summary?.invisible_products ?? 0,
    monthly_revenue: data.monthly_revenue,
    revenue_at_risk_formatted: data.revenue_at_risk?.formatted_monthly,
    revenue_at_risk_num: parseRevenueStr(data.revenue_at_risk?.formatted_monthly),
    agent_scores,
    products,
    action_plan
  }
}
