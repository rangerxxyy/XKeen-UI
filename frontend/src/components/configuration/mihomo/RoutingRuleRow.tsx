import { useEffect, useId, useRef, useState, type MouseEvent, type TouchEvent } from 'react'
import { IconPencil, IconGripVertical, IconTrash } from '@tabler/icons-react'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { describeMihomoRoutingRule, editMihomoRuleMatcher, getMihomoRuleOptions, setMihomoRuleOptions, MIHOMO_RULE_TYPES } from '@/lib/mihomo-rules'
import { cn } from '@/lib/utils'
import { IndexBadge } from '../xray/IndexBadge'
import { ConditionSummary } from './ConditionSummary'
import { NetworkSelect } from './NetworkSelect'
import { RoutingSelectContent } from './RoutingSelectContent'
import { SelectorLabel } from './SelectorLabel'

interface Props {
  draft?: boolean
  onConstruct: (type: string) => void
  raw: string
  index: number
  targets: string[]
  providers: string[]
  icons: Record<string, string>
  dragging: boolean
  onDragStart: (event: MouseEvent | TouchEvent) => void
  onChange: (raw: string) => void
  onTargetChange: (target: string) => void
  onEdit: () => void
  onDelete: () => void
  onError: (message: string) => void
}

export function MihomoRoutingRuleRow({ draft = false, onConstruct, raw, index, targets, providers, icons, dragging, onDragStart, onChange, onTargetChange, onEdit, onDelete, onError }: Props) {
  const id = useId()
  const rule = describeMihomoRoutingRule(raw)
  const type = rule.type.toUpperCase()
  const flags = getMihomoRuleOptions(raw)
  const knownFlags = flags.filter((flag) => ['no-resolve', 'src'].includes(flag))
  const unknownFlags = flags.filter((flag) => !knownFlags.includes(flag))
  const hasOptions = flags.length > 0 || /^(?:IP-|GEOIP$|RULE-SET$)/.test(type)
  const optionChoices = { none: 'Без параметров', 'no-resolve': 'no-resolve', src: 'src', 'no-resolve,src': 'no-resolve · src' }
  const optionValue = knownFlags.includes('no-resolve') && knownFlags.includes('src') ? 'no-resolve,src' : knownFlags[0] ?? 'none'
  const logical = ['AND', 'OR', 'NOT'].includes(type)
  const fixedType = ['SUB-RULE', 'MATCH'].includes(type)
  const types = fixedType ? [type] : [...new Set(['RULE-SET', ...MIHOMO_RULE_TYPES, 'AND', 'OR', 'NOT', type])]
  const routes = [...new Set([...targets, ...(rule.target ? [rule.target] : [])])]
  const providerChoices = [...new Set([...providers, ...(rule.matcher ? [rule.matcher] : [])])]
  const [value, setValue] = useState(rule.matcher)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const cancelBlur = useRef(false)
  useEffect(() => { setValue(rule.matcher) }, [rule.matcher])

  function edit(nextType: string, nextValue: string) {
    try {
      if (['AND', 'OR', 'NOT'].includes(nextType)) {
        onConstruct(nextType)
        return
      }
      onChange(draft ? [nextType, nextValue.trim(), rule.target, ...getMihomoRuleOptions(raw)].join(',') : editMihomoRuleMatcher(raw, nextType, nextValue))
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Не удалось изменить правило')
      setValue(rule.matcher)
    }
  }

  function commit() {
    if (cancelBlur.current) {
      cancelBlur.current = false
      return
    }
    if (value !== rule.matcher) edit(type, value)
  }

  return (
    <Card size="sm" className={cn('min-w-0', dragging && 'opacity-70')} aria-label={`Правило ${index + 1}`}>
      <CardHeader>
        <CardTitle className="flex min-w-0 items-center gap-2">
          {!draft && <Button variant="ghost" size="icon-sm" className="touch-none cursor-grab" aria-label={`Переместить правило ${index + 1}`} onMouseDown={onDragStart} onTouchStart={onDragStart}><IconGripVertical /></Button>}
          {draft ? <Badge variant="secondary">Новое</Badge> : <IndexBadge index={index} />}
          <span className="truncate">{type}</span>
        </CardTitle>
        <CardAction className="flex gap-1">
          <Button variant="outline" size="icon-sm" aria-label={`Изменить правило ${index + 1}`} onClick={onEdit}><IconPencil /></Button>
          <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
            <AlertDialogTrigger render={<Button variant="destructive" size="icon-sm" aria-label={`Удалить правило ${index + 1}`} />}><IconTrash /></AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Удалить правило #{index + 1}?</AlertDialogTitle>
                <AlertDialogDescription>Изменение останется в черновике до сохранения конфигурации.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Отмена</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={() => { setConfirmOpen(false); onDelete() }}>Удалить</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardAction>
      </CardHeader>
      <CardContent>
        <FieldGroup className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)]">
          <Field data-disabled={fixedType}>
            <FieldLabel htmlFor={id + '-type'}>Тип</FieldLabel>
            <Select value={type} items={types.map((value) => ({ value, label: value }))} onValueChange={(next) => edit(next, value)}>
              <SelectTrigger id={id + '-type'} disabled={fixedType} className="w-full min-w-0"><SelectValue /></SelectTrigger>
              <RoutingSelectContent>{types.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</RoutingSelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel htmlFor={id + '-matcher'}>Условие</FieldLabel>
            {logical ? (
              <Button id={id + '-matcher'} variant="outline" className="w-full min-w-0 justify-start" onClick={onEdit}>
                <span className="truncate"><ConditionSummary raw={`${type},${rule.matcher}`} fallback={rule.matcher} /></span>
              </Button>
            ) : type === 'RULE-SET' ? (
              <Select value={rule.matcher || null} items={providerChoices.map((value) => ({ value, label: value }))} onValueChange={(next) => edit(type, next)}>
                <SelectTrigger id={id + '-matcher'} className="w-full min-w-0"><SelectValue placeholder="Выберите rule-provider" /></SelectTrigger>
                <RoutingSelectContent>{providerChoices.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</RoutingSelectContent>
              </Select>
            ) : type === 'NETWORK' ? (
              <NetworkSelect id={id + '-matcher'} value={rule.matcher} onValueChange={(next) => edit(type, next)} />
            ) : (
              <Input id={id + '-matcher'} className="min-w-0" value={value} readOnly={type === 'MATCH'} placeholder={type === 'MATCH' ? 'Любой трафик' : 'Значение'} onFocus={() => { cancelBlur.current = false }} onChange={(event) => setValue(event.target.value)} onBlur={commit} onKeyDown={(event) => {
                if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur() }
                if (event.key === 'Escape') { cancelBlur.current = true; setValue(rule.matcher); event.currentTarget.blur() }
              }} />
            )}
          </Field>
          <Field data-disabled={type === 'SUB-RULE'}>
            <FieldLabel htmlFor={id + '-target'}>{type === 'SUB-RULE' ? 'Подправило' : 'Маршрут'}</FieldLabel>
            <Select value={rule.target || null} items={routes.map((value) => ({ value, label: value }))} onValueChange={onTargetChange}>
              <SelectTrigger id={id + '-target'} disabled={type === 'SUB-RULE'} className="w-full min-w-0">
                <SelectValue placeholder="Выберите маршрут">{rule.target ? <SelectorLabel name={rule.target} icon={icons[rule.target]} /> : 'Выберите маршрут'}</SelectValue>
              </SelectTrigger>
              <RoutingSelectContent>{routes.map((target) => <SelectItem key={target} value={target}><SelectorLabel name={target} icon={icons[target]} /></SelectItem>)}</RoutingSelectContent>
            </Select>
          </Field>
          {hasOptions && (
            <Field className="md:col-span-3">
              <FieldLabel htmlFor={id + '-options'}>Параметры</FieldLabel>
              <Select value={optionValue} items={Object.entries(optionChoices).map(([value, label]) => ({ value, label }))} onValueChange={(next) => {
                try {
                  const selected = next === 'none' ? [] : next.split(',')
                  onChange(draft ? [type, rule.matcher, rule.target, ...unknownFlags, ...selected].join(',') : setMihomoRuleOptions(raw, selected))
                }
                catch (error) { onError(error instanceof Error ? error.message : 'Не удалось изменить параметры') }
              }}>
                <SelectTrigger id={id + '-options'} className="w-full min-w-0 md:w-fit"><SelectValue /></SelectTrigger>
                <RoutingSelectContent>{Object.entries(optionChoices).map(([key, label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}</RoutingSelectContent>
              </Select>
              {unknownFlags.length > 0 && <FieldDescription>{unknownFlags.join(', ')}</FieldDescription>}
            </Field>
          )}
        </FieldGroup>
      </CardContent>
    </Card>
  )
}
