import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type TouchEvent as ReactTouchEvent,
  type RefObject,
} from 'react'
import { IconPlus, IconListDetails } from '@tabler/icons-react'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import {
  deleteMihomoRoutingRule,
  getMihomoRoutingRules,
  getMihomoRuleInsertionIndex,
  getMihomoRoutingTargets,
  inspectMihomoRuleConfig,
  reorderMihomoRoutingRules,
  updateMihomoRoutingRule,
  updateMihomoRoutingRuleTargets,
  insertMihomoRoutingRuleAt,
  completeMihomoRoutingDraft,
  describeMihomoRoutingRule,
  parseMihomoCondition,
  serializeMihomoRoutingCondition,
  changeMihomoConditionType,
  getMihomoRuleOptions,
  type MihomoConditionNode,
} from '@/lib/mihomo-rules'
import type { CodeMirrorRef } from '../CodeMirror'
import { MihomoRoutingRuleRow } from './RoutingRuleRow'
import { ConditionEditor, emptyCondition } from './ConditionEditor'

interface RoutingProps {
  content: string
  file: string
  editorRef: RefObject<CodeMirrorRef | null>
  onAddRule: () => void
  showToast: (msg: string, type?: 'success' | 'error') => void
}
export function MihomoRouting({ content, file, editorRef, onAddRule, showToast }: RoutingProps) {
  const [dragRuleOrder, setDragRuleOrder] = useState<number[] | null>(null)
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null)
  const ruleRowsRef = useRef<(HTMLDivElement | null)[]>([])
  const cleanupDragRef = useRef<(() => void) | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const pendingRef = useRef<HTMLDivElement>(null)
  const [newRule, setNewRule] = useState<string | null>(null)
  const [draft, setDraft] = useState<{ index: number; raw: string; snapshot: string; logical?: MihomoConditionNode } | null>(null)
  const [draftValue, setDraftValue] = useState('')
  useEffect(() => {
    if (newRule !== null) pendingRef.current?.scrollIntoView({ block: 'nearest' })
  }, [newRule])
  const parsed = useMemo(() => {
    try {
      return { rules: getMihomoRoutingRules(content), error: '' }
    } catch (error) {
      return { rules: [] as string[], error: error instanceof Error ? error.message : String(error) }
    }
  }, [content])
  const { rules, error } = parsed
  const targets = useMemo(() => getMihomoRoutingTargets(content), [content])
  const options = useMemo(() => inspectMihomoRuleConfig(content), [content])
  const providers = options.providers.map((p) => p.name)
  const insertionIndex = getMihomoRuleInsertionIndex(rules)
  const getContent = useCallback(() => editorRef.current?.getValue() ?? content, [content, editorRef])
  const write = (next: string) => {
    if (!editorRef.current) throw new Error('Редактор ещё не готов')
    editorRef.current.replaceAll(next)
    if (file) editorRef.current.validate(file)
  }
  const attempt = (action: () => string) => {
    try {
      write(action())
      return true
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Не удалось изменить правило', 'error')
      return false
    }
  }
  useEffect(() => () => cleanupDragRef.current?.(), [])
  const openEdit = (index: number, raw: string, type?: string) => {
    const rule = describeMihomoRoutingRule(raw)
    let logical: MihomoConditionNode | undefined
    try {
      if (['AND', 'OR', 'NOT'].includes(rule.type)) {
        logical = parseMihomoCondition(`${rule.type},${rule.matcher}`)
      } else if (rule.matcher && !['MATCH', 'SUB-RULE'].includes(rule.type)) {
        logical = parseMihomoCondition([rule.type, rule.matcher, ...getMihomoRuleOptions(raw)].join(','))
      }
      if (type) logical = logical ? changeMihomoConditionType(logical, type) : emptyCondition(type)
    } catch {
      // Rules from newer cores or complex syntax remain editable as raw text.
      if (type) logical = emptyCondition(type)
    }
    setDraft({ index, raw, snapshot: getContent(), logical })
    setDraftValue(raw)
  }
  let draftError = ''
  let nextRaw = draftValue.trim()
  if (draft?.logical) {
    try {
      const rule = describeMihomoRoutingRule(draft.raw)
      nextRaw = serializeMihomoRoutingCondition(draft.logical, rule.target)
    } catch (error) {
      draftError = error instanceof Error ? error.message : 'Заполните условия'
    }
  } else if (!nextRaw || /[\r\n]/.test(nextRaw)) draftError = 'Введите одно правило в одну строку'

  const saveDraft = () => {
    if (!draft || draftError) return
    if (getContent() !== draft.snapshot || (draft.index < 0 && newRule !== draft.raw)) {
      showToast('Конфигурация изменилась. Откройте правило заново', 'error')
      return
    }
    if (draft.index < 0) setNewRule(nextRaw)
    else if (!attempt(() => updateMihomoRoutingRule(draft.snapshot, draft.index, nextRaw))) return
    setDraft(null)
  }

  let pendingRule: string | null = null
  if (newRule !== null) {
    try { pendingRule = completeMihomoRoutingDraft(newRule) } catch { /* Incomplete draft stays outside YAML. */ }
  }

  const insertPendingRule = () => {
    const validated = pendingRule
    if (!validated) return
    const current = getContent()
    const target = describeMihomoRoutingRule(validated).target
    if (attempt(() => insertMihomoRoutingRuleAt(current, getMihomoRuleInsertionIndex(getMihomoRoutingRules(current), target), validated))) {
      setNewRule(null)
    }
  }

  const startDrag = (event: ReactMouseEvent | ReactTouchEvent, fromIndex: number) => {
    if (event.cancelable) event.preventDefault()
    cleanupDragRef.current?.()
    const initialContent = getContent()
    let order = rules.map((_, index) => index)
    const setOrder = setDragRuleOrder
    const refs = ruleRowsRef
    let position = fromIndex
    setOrder(order)
    setDraggingIndex(fromIndex)
    const onMove = (moveEvent: MouseEvent | TouchEvent) => {
      if (moveEvent.cancelable) moveEvent.preventDefault()
      const y = 'touches' in moveEvent ? moveEvent.touches[0]?.clientY : moveEvent.clientY
      if (y == null) return
      for (let i = 0; i < order.length; i++) {
        if (i === position) continue
        const rect = refs.current[i]?.getBoundingClientRect()
        if (!rect || y < rect.top || y > rect.bottom) continue
        const next = [...order]
        const [moved] = next.splice(position, 1)
        next.splice(i, 0, moved)
        order = next
        position = i
        setOrder(next)
        setDraggingIndex(i)
        break
      }
      const scroll = scrollRef.current
      if (scroll) {
        const rect = scroll.getBoundingClientRect()
        if (y < rect.top + 40) scroll.scrollTop -= 12
        if (y > rect.bottom - 40) scroll.scrollTop += 12
      }
    }
    const cleanup = () => {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onEnd)
      document.removeEventListener('touchmove', onMove)
      document.removeEventListener('touchend', onEnd)
      document.removeEventListener('touchcancel', onCancel)
      setDragRuleOrder(null)
      setDraggingIndex(null)
      cleanupDragRef.current = null
    }
    const onCancel = () => cleanup()
    const onEnd = () => {
      cleanup()
      if (order.every((value, index) => value === index)) return
      if (getContent() !== initialContent) {
        showToast('Конфигурация изменилась во время перемещения. Повторите действие', 'error')
        return
      }
      const nextOrder = order
      attempt(() => reorderMihomoRoutingRules(initialContent, nextOrder))
    }
    cleanupDragRef.current = cleanup
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onEnd)
    document.addEventListener('touchmove', onMove, { passive: false })
    document.addEventListener('touchend', onEnd)
    document.addEventListener('touchcancel', onCancel)
  }

  const pending =
    newRule !== null ? (
      <div ref={pendingRef} className="flex flex-col gap-2">
        <p className="text-muted-foreground px-1 text-xs">
          Новое правило будет записано в черновик после нажатия «Добавить».
        </p>
        <MihomoRoutingRuleRow
          raw={newRule}
          index={rules.length}
          targets={targets}
          providers={providers}
          icons={options.groupIcons}
          dragging={false}
          draft
          onDragStart={() => {}}
          onChange={setNewRule}
          onTargetChange={(target) => {
            const r = describeMihomoRoutingRule(newRule)
            setNewRule(r.type === 'MATCH' ? `MATCH,${target}` : [r.type, r.matcher, target, ...getMihomoRuleOptions(newRule)].join(','))
          }}
          onEdit={() => openEdit(-1, newRule)}
          onConstruct={(type) => openEdit(-1, newRule, type)}
          onDelete={() => setNewRule(null)}
          onError={(message) => showToast(message, 'error')}
        />
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setNewRule(null)}>Отмена</Button>
          <Button disabled={!pendingRule} onClick={insertPendingRule}>Добавить</Button>
        </div>
      </div>
    ) : null
  return (
    <div className="absolute inset-0 flex min-h-0 min-w-0 flex-col gap-3">
      <div ref={scrollRef} className="flex min-h-0 flex-1 scrollbar-thin flex-col gap-2 overflow-y-auto pb-1">
        {error ? (
          <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>
        ) : (
          <>
            {(dragRuleOrder ?? rules.map((_, index) => index)).map((index, position) => (
              <div key={index}>
                {index === insertionIndex && pending}
                <div
                  ref={(element) => {
                    ruleRowsRef.current[position] = element
                  }}
                >
                  <MihomoRoutingRuleRow
                    raw={rules[index]}
                    index={index}
                    targets={targets}
                    providers={providers}
                    icons={options.groupIcons}
                    dragging={draggingIndex === position}
                    onDragStart={(event) => startDrag(event, position)}
                    onChange={(raw) => attempt(() => updateMihomoRoutingRule(getContent(), index, raw))}
                    onTargetChange={(target) =>
                      attempt(() => updateMihomoRoutingRuleTargets(getContent(), [index], target))
                    }
                    onEdit={() => openEdit(index, rules[index])}
                    onConstruct={(type) => openEdit(index, rules[index], type)}
                    onDelete={() => attempt(() => deleteMihomoRoutingRule(getContent(), index))}
                    onError={(message) => showToast(message, 'error')}
                  />
                </div>
              </div>
            ))}
            {insertionIndex === rules.length && pending}
            {rules.length === 0 && !pending && (
              <Empty><EmptyHeader><EmptyTitle>Правил маршрутизации пока нет</EmptyTitle></EmptyHeader></Empty>
            )}
          </>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2 pt-1">
        <Button variant="outline" disabled={!!error || newRule !== null} onClick={() => setNewRule('DOMAIN-SUFFIX,,')}>
          <IconPlus data-icon="inline-start" />
          Добавить правило
        </Button>
        <Button variant="outline" disabled={!!error} onClick={onAddRule}>
          <IconListDetails data-icon="inline-start" />
          Конструктор правил
        </Button>
      </div>
      <Dialog
        open={draft !== null}
        onOpenChange={(open) => {
          if (!open) setDraft(null)
        }}
      >
        <DialogContent className="flex max-h-[90dvh] min-w-0 flex-col gap-4 sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {draft?.logical ? 'Конструктор условий' : 'Изменить правило'}
              {draft && draft.index >= 0 ? ` #${draft.index + 1}` : ''}
            </DialogTitle>
          </DialogHeader>
          <FieldGroup className="min-h-0 min-w-0 gap-4 overflow-y-auto">
            {draft?.logical ? (
              <>
                <ConditionEditor node={draft.logical} providers={providers} onChange={(logical) => setDraft({ ...draft, logical })} />
                <Button variant="outline" disabled={!!draftError} onClick={() => {
                  setDraftValue(nextRaw)
                  setDraft({ ...draft, logical: undefined })
                }}>Исходная строка</Button>
              </>
            ) : (
              <Field data-invalid={!!draftError}>
                <FieldLabel htmlFor="mihomo-raw-rule">Правило Mihomo</FieldLabel>
                <Textarea id="mihomo-raw-rule" aria-invalid={!!draftError} value={draftValue} onChange={(event) => setDraftValue(event.target.value)} />
              </Field>
            )}
            <Field data-invalid={!!draftError}>
              <FieldLabel>Предпросмотр</FieldLabel>
              {draftError ? <FieldError>{draftError}</FieldError> : <pre className="min-w-0 overflow-x-auto whitespace-pre-wrap break-words">{nextRaw}</pre>}
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDraft(null)}>
              Отмена
            </Button>
            <Button disabled={!!draftError} onClick={saveDraft}>
              Сохранить правило
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
