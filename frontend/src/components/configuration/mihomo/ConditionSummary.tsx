import { summarizeMihomoCondition } from '@/lib/mihomo-rules'

export function ConditionSummary({ raw, fallback }: { raw: string; fallback: string }) {
  try {
    return <>{summarizeMihomoCondition(raw)}</>
  } catch {
    return <>{fallback}</>
  }
}
