import { ProviderLabel } from '../configuration/mihomo/ProviderLabel'
import { cn } from '@/lib/utils'
import { NetworkSelect } from '../configuration/mihomo/NetworkSelect'
import { useEffect, useMemo, useState } from 'react'
import { IconListDetails } from '@tabler/icons-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  addMihomoRule,
  inspectMihomoRuleConfig,
  normalizeMihomoRuleValues,
  serializeMihomoCondition,
  changeMihomoConditionType,
  type MihomoConditionNode,
  type MihomoRuleType,
} from '@/lib/mihomo-rules'
import { SelectorLabel } from '../configuration/mihomo/SelectorLabel'
import { ConditionEditor, CONDITION_TYPES, emptyCondition } from '../configuration/mihomo/ConditionEditor'

interface Props {
  open: boolean
  content: string
  initialOperation?: 'rules' | 'inline' | 'payload'
  initialProviderName?: string
  initialTarget?: string
  initialGroupName?: string
  onOpenChange: (open: boolean) => void
  onInsert: (content: string) => void
  showToast: (message: string, type?: 'success' | 'error') => void
}

export function AddMihomoRuleDialog({
  open,
  content,
  initialOperation,
  initialProviderName,
  initialTarget,
  initialGroupName,
  onOpenChange,
  onInsert,
  showToast,
}: Props) {
  const options = useMemo(() => inspectMihomoRuleConfig(content), [content])
  const [operation, setOperation] = useState<'rules' | 'inline' | 'payload'>('rules')
  const [type, setType] = useState('DOMAIN-SUFFIX')
  const [value, setValue] = useState('')
  const [providerName, setProviderName] = useState('')
  const [target, setTarget] = useState('')
  const [condition, setCondition] = useState<MihomoConditionNode>(emptyCondition('AND'))
  useEffect(() => {
    if (!open) return
    setOperation(initialOperation ?? 'rules')
    setProviderName(initialProviderName ?? '')
    setType('DOMAIN-SUFFIX')
    setValue('')
    setTarget(initialTarget === 'REJECT-DROP' ? '' : (initialTarget ?? ''))
    setCondition(emptyCondition('AND'))
  }, [open, initialOperation, initialProviderName, initialTarget])
  const inlineProviders = options.providers.filter((p) => p.type === 'inline')
  const selectedProvider = options.providers.find((p) => p.name === providerName)
  const behavior = operation === 'inline' ? selectedProvider?.behavior : 'classical'
  const types =
    operation === 'inline' && behavior === 'domain'
      ? ['DOMAIN-SUFFIX', 'DOMAIN']
      : operation === 'inline' && behavior === 'ipcidr'
        ? ['IP-CIDR', 'IP-CIDR6']
        : CONDITION_TYPES.filter((t) => operation === 'rules' || t !== 'RULE-SET')
  const targets = [...new Set(['DIRECT', 'REJECT', ...options.groups])].filter((t) => t !== 'REJECT-DROP')
  const logical = ['AND', 'OR', 'NOT'].includes(type)
  let error = options.error ?? ''
  let preview = ''
  let input = value
  try {
    if (logical) input = serializeMihomoCondition(condition).slice(type.length + 1)
    const values = type === 'RULE-SET' ? [providerName] : normalizeMihomoRuleValues(input, type as MihomoRuleType)
    if (type === 'RULE-SET' && !options.providers.some((p) => p.name === providerName)) throw new Error('Выберите rule-provider')
    if (operation === 'rules' && !target) throw new Error('Выберите маршрут')
    if (operation === 'inline' && (!selectedProvider || selectedProvider.type !== 'inline')) throw new Error('Выберите inline-провайдер')
    preview = values
      .map((item) => {
        if (operation === 'inline' && behavior === 'domain') return type === 'DOMAIN-SUFFIX' ? `.${item.replace(/^\.+/, '')}` : item
        if (operation === 'inline' && behavior === 'ipcidr') return item
        return `${type},${item}${operation === 'rules' ? `,${target}` : ''}`
      })
      .join('\n')
  } catch (cause) {
    error = cause instanceof Error ? cause.message : 'Заполните правило'
  }
  const destinations = [
    ['rules', 'В rules'],
    ...(inlineProviders.length ? [['inline', 'В payload inline-провайдера']] : []),
    ...(options.hasRootPayload ? [['payload', 'В payload текущего файла']] : []),
  ]
  function changeType(next: string) {
    setType(next)
    if (['AND', 'OR', 'NOT'].includes(next)) {
      const currentValue = type === 'RULE-SET' ? providerName : value
      setCondition(currentValue.trim() && !/[\r\n]/.test(currentValue)
        ? changeMihomoConditionType({ type, value: currentValue }, next)
        : emptyCondition(next))
    }
  }
  function submit() {
    if (error) return
    try {
      onInsert(
        addMihomoRule(content, {
          operation: operation === 'rules' && type === 'RULE-SET' ? 'rule-set' : operation,
          ruleType: type as MihomoRuleType,
          value: input,
          providerName,
          target,
          groupName: initialGroupName,
        })
      )
      onOpenChange(false)
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : 'Не удалось добавить правило', 'error')
    }
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn('flex max-h-[90dvh] min-w-0 flex-col gap-4', logical ? 'sm:max-w-3xl' : 'sm:max-w-lg')}>
          <DialogHeader className="shrink-0">
            <DialogTitle className="flex items-center gap-2 pr-8">
              <IconListDetails />
              Конструктор правил
            </DialogTitle>
            <DialogDescription>Изменения добавляются в редактор. Для применения конфигурации нажмите «Применить».</DialogDescription>
          </DialogHeader>
          <FieldGroup className="min-h-0 min-w-0 gap-4 overflow-y-auto">
            <Field>
              <FieldLabel htmlFor="mihomo-rule-operation">Куда добавить</FieldLabel>
              <Select
                value={operation}
                items={Object.fromEntries(destinations)}
                onValueChange={(next) => {
                  setOperation(next as typeof operation)
                  changeType('DOMAIN-SUFFIX')
                  if (next === 'inline') {
                    const p = inlineProviders[0]
                    setProviderName(p?.name ?? '')
                    if (p?.behavior === 'ipcidr') changeType('IP-CIDR')
                  }
                }}
              >
                <SelectTrigger id="mihomo-rule-operation" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {destinations.map(([key, label]) => (
                      <SelectItem key={key} value={key}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            {operation === 'inline' && (
              <Field>
                <FieldLabel htmlFor="mihomo-rule-provider">Rule-provider</FieldLabel>
                <Select
                  value={providerName || null}
                  items={inlineProviders.map((p) => ({ value: p.name, label: p.name }))}
                  onValueChange={(name) => {
                    setProviderName(name)
                    changeType(options.providers.find((p) => p.name === name)?.behavior === 'ipcidr' ? 'IP-CIDR' : 'DOMAIN-SUFFIX')
                  }}
                >
                  <SelectTrigger id="mihomo-rule-provider" className="w-full">
                    <SelectValue placeholder="Выберите провайдер">
                      {providerName ? <ProviderLabel name={providerName} /> : 'Выберите провайдер'}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {inlineProviders.map((p) => (
                        <SelectItem key={p.name} value={p.name}>
                          <ProviderLabel name={p.name} />
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            )}
            {logical ? (
              <ConditionEditor
                node={condition}
                providers={options.providers.map((p) => p.name)}
                types={types}
                onChange={(node) => {
                  setCondition(node)
                  setType(node.type)
                  setValue(node.value ?? '')
                  if (node.type === 'RULE-SET') setProviderName(node.value ?? '')
                }}
              />
            ) : (
              <>
                <Field>
                  <FieldLabel htmlFor="mihomo-rule-type">Тип правила</FieldLabel>
                  <Select value={type} items={types.map((value) => ({ value, label: value }))} onValueChange={changeType}>
                    <SelectTrigger id="mihomo-rule-type" className="w-full min-w-0">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {types.map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>
                {type === 'RULE-SET' ? (
                  <Field>
                    <FieldLabel htmlFor="mihomo-rule-provider">Rule-provider</FieldLabel>
                    <Select value={providerName || null} items={options.providers.map((p) => ({ value: p.name, label: p.name }))} onValueChange={setProviderName}>
                      <SelectTrigger id="mihomo-rule-provider" className="w-full">
                        <SelectValue placeholder="Выберите провайдер">
                          {providerName ? <ProviderLabel name={providerName} /> : 'Выберите провайдер'}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {options.providers.map((p) => (
                            <SelectItem key={p.name} value={p.name}>
                              <ProviderLabel name={p.name} />
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                ) : (
                  <Field>
                    <FieldLabel htmlFor="mihomo-rule-value">Значение</FieldLabel>
                    {type === 'NETWORK' ? (
                      <NetworkSelect id="mihomo-rule-value" value={value} onValueChange={setValue} />
                    ) : (
                      <>
                        <Textarea
                          id="mihomo-rule-value"
                          rows={1}
                          className="max-h-60 resize-y"
                          value={value}
                          onChange={(event) => setValue(event.target.value)}
                          placeholder={type.startsWith('IP-') ? '192.168.1.0/24' : 'google.com'}
                        />
                        <FieldDescription>Одно значение на строку</FieldDescription>
                      </>
                    )}
                  </Field>
                )}
              </>
            )}
            {operation === 'rules' && (
              <Field>
                <FieldLabel htmlFor="mihomo-rule-target">Селектор / маршрут</FieldLabel>
                <Select value={target} items={Object.fromEntries(targets.map((t) => [t, t]))} onValueChange={setTarget}>
                  <SelectTrigger id="mihomo-rule-target" className="w-full">
                    <SelectValue placeholder="Выберите селектор">
                      {target ? <SelectorLabel name={target} icon={options.groupIcons[target]} /> : 'Выберите селектор'}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {targets.map((t) => (
                        <SelectItem key={t} value={t}>
                          <SelectorLabel name={t} icon={options.groupIcons[t]} />
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            )}
            <Field data-invalid={!!error}>
              <FieldLabel>Предпросмотр</FieldLabel>
              {error ? <FieldError>{error}</FieldError> : <pre className="min-w-0 overflow-x-auto whitespace-pre-wrap break-words">{preview}</pre>}
            </Field>
          </FieldGroup>
          <DialogFooter className="shrink-0">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Отмена
            </Button>
            <Button disabled={!!error} onClick={submit}>
              Добавить правило
            </Button>
          </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
