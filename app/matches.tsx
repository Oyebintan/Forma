import { cityBriefs, cityIndex } from '../lib/city'
import { briefFor, briefs } from '../lib/studio'
import { useEffect, useState } from 'react'
import { match } from '../lib/match'

export function Matches({ prompt }: { prompt: string }) {
  const [subjects, setSubjects] = useState<Set<string>>()
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/generate', { signal: controller.signal })
      .then((res) => res.json())
      .then((keys) => setSubjects(new Set(keys)))
      .catch(() => {})
    return () => controller.abort()
  }, [])
  if (!subjects || !prompt.trim()) return null
  const brief = cityBriefs[cityIndex(prompt)] || briefs[briefFor(prompt)]
  if (brief) return <small className="matches">Collection · {brief[0]}</small>
  const { names, setting } = match(prompt, subjects)
  const found = [setting, ...names.map((s) => s.replaceAll('-', ' '))].filter(Boolean)
  return (
    <small className="matches" role="status">
      {found.length
        ? 'Local matches · ' + found.join(' + ')
        : 'No local match. Select Free GPU for this prompt.'}
    </small>
  )
}
