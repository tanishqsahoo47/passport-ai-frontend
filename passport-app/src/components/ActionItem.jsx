import { useState } from 'react'
import { severityBadge, severityBorderColor } from '../utils/score'
import { Copy, Check } from 'lucide-react'

export default function ActionItem({ item }) {
  const [copied, setCopied] = useState(false)

  const copy = () => {
    navigator.clipboard.writeText(item.copy)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className={`bg-white rounded-xl p-4 border ${severityBorderColor(item.severity)} shadow-sm`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-6 h-6 rounded-full bg-gray-100 text-gray-700 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
            {item.priority}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className={`text-xs font-semibold px-1.5 py-0.5 rounded-full ${severityBadge(item.severity)}`}>
                {item.severity.toUpperCase()}
              </span>
              <span className="text-xs text-gray-500">{item.agent}</span>
              <span className="text-xs text-gray-400">· {item.product}</span>
            </div>
            <p className="text-sm font-medium text-gray-800 mb-1">{item.fix}</p>
            <p className="text-xs text-violet-700 bg-violet-50 rounded px-2 py-1.5 font-mono leading-relaxed">
              {item.copy}
            </p>
          </div>
        </div>
        <div className="shrink-0 flex flex-col items-end gap-2">
          <div className="text-xs font-bold text-green-600 bg-green-50 border border-green-200 rounded px-2 py-0.5 whitespace-nowrap">
            +{item.score_gain} pts
          </div>
          <button
            onClick={copy}
            className="flex items-center gap-1 text-xs text-gray-500 hover:text-violet-600 transition-colors"
          >
            {copied ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy</>}
          </button>
        </div>
      </div>
    </div>
  )
}
