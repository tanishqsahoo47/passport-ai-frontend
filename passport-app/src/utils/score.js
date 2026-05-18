export const scoreColor = (score) => {
  if (score < 40) return 'text-red-500'
  if (score < 70) return 'text-amber-500'
  return 'text-green-500'
}

export const scoreBg = (score) => {
  if (score < 40) return 'bg-red-50 border-red-200'
  if (score < 70) return 'bg-amber-50 border-amber-200'
  return 'bg-green-50 border-green-200'
}

export const severityBadge = (severity) => ({
  critical: 'bg-red-100 text-red-700',
  high:     'bg-orange-100 text-orange-700',
  medium:   'bg-amber-100 text-amber-700',
  low:      'bg-green-100 text-green-700',
})[severity] ?? 'bg-gray-100 text-gray-700'

export const scoreGrade = (score) => {
  if (score >= 90) return 'A'
  if (score >= 70) return 'B'
  if (score >= 50) return 'C'
  if (score >= 40) return 'D'
  return 'F'
}

export const gradeColor = (score) => {
  if (score >= 90) return 'text-green-600 bg-green-100 border-green-300'
  if (score >= 70) return 'text-green-500 bg-green-50 border-green-200'
  if (score >= 50) return 'text-amber-600 bg-amber-100 border-amber-300'
  if (score >= 40) return 'text-orange-600 bg-orange-100 border-orange-300'
  return 'text-red-600 bg-red-100 border-red-300'
}

export const severityBorderColor = (severity) => ({
  critical: 'border-l-4 border-l-red-500',
  high:     'border-l-4 border-l-orange-500',
  medium:   'border-l-4 border-l-amber-500',
  low:      'border-l-4 border-l-green-500',
})[severity] ?? 'border-l-4 border-l-gray-300'
