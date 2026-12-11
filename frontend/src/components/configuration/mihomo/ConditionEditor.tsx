import { useId } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { changeMihomoConditionType, MIHOMO_RULE_TYPES, type MihomoConditionNode } from '@/lib/mihomo-rules'
import { IconPlus, IconTrash } from '@tabler/icons-react'
import { NetworkSelect } from './NetworkSelect'
import { RoutingSelectContent } from './RoutingSelectContent'

const LOGICAL = ['AND', 'OR', 'NOT']
export const CONDITION_TYPES = ['RULE-SET', ...MIHOMO_RULE_TYPES, ...LOGICAL]

export function emptyCondition(type = 'DOMAIN-SUFFIX'): MihomoConditionNode {
  return LOGICAL.includes(type)
    ? { type, children: [emptyCondition(), ...(type === 'NOT' ? [] : [emptyCondition('NETWORK')])] }
    : { type, value: '' }
}

interface Props {
  node: MihomoConditionNode
  onChange: (node: MihomoConditionNode) => void
  providers: string[]
  types?: readonly string[]
  nested?: boolean
}

export function ConditionEditor({ node, onChange, providers, types = CONDITION_TYPES, nested = false }: Props) {
  const id = useId()
  const logical = LOGICAL.includes(node.type)
  const children = node.children ?? []
  const choices = [...new Set([...types, node.type])]
  const providerChoices = [...new Set([...providers, ...(node.value ? [node.value] : [])])]
  const flags = node.options ?? []
  const showFlags = !logical && (flags.length > 0 || /^(?:IP-|GEOIP$|RULE-SET$)/.test(node.type))
  function changeType(type: string) {
    onChange(changeMihomoConditionType(node, type))
  }
  return (
    <FieldSet className="min-w-0 gap-3">
      <FieldGroup className="min-w-0 gap-3">
        <Field>
          <FieldLabel htmlFor={id + '-type'}>{nested ? 'Тип условия' : 'Тип правила'}</FieldLabel>
          <Select items={choices.map((value) => ({ value, label: value }))} value={node.type} onValueChange={changeType}>
            <SelectTrigger id={id + '-type'} className="w-full min-w-0">
              <SelectValue />
            </SelectTrigger>
            <RoutingSelectContent>
              {choices.map((type) => <SelectItem key={type} value={type}>{type}</SelectItem>)}
            </RoutingSelectContent>
          </Select>
          {logical && <FieldDescription>{node.type === 'AND' ? 'Все условия' : node.type === 'OR' ? 'Хотя бы одно условие' : 'Отрицание одного условия или группы'}</FieldDescription>}
        </Field>
        {!logical && (
          <Field>
            <FieldLabel htmlFor={id + '-value'}>{node.type === 'RULE-SET' ? 'Rule-provider' : 'Значение'}</FieldLabel>
            {node.type === 'RULE-SET' ? (
              <Select items={providerChoices.map((value) => ({ value, label: value }))} value={node.value || null} onValueChange={(value) => onChange({ ...node, value })}>
                <SelectTrigger id={id + '-value'} className="w-full min-w-0"><SelectValue placeholder="Выберите rule-provider" /></SelectTrigger>
                <RoutingSelectContent>
                  {providerChoices.map((name) => <SelectItem key={name} value={name}>{name}</SelectItem>)}
                </RoutingSelectContent>
              </Select>
            ) : node.type === 'NETWORK' ? (
              <NetworkSelect id={id + '-value'} value={node.value ?? ''} onValueChange={(value) => onChange({ ...node, value })} />
            ) : (
              <Input id={id + '-value'} value={node.value ?? ''} placeholder={node.type.includes('CIDR') ? '192.168.1.0/24' : node.type.startsWith('DOMAIN') ? 'example.com' : 'Значение'} onChange={(event) => onChange({ ...node, value: event.target.value })} />
            )}
          </Field>
        )}
        {showFlags && (
          <FieldSet className="gap-2">
            <FieldLegend variant="label">Параметры</FieldLegend>
            {['no-resolve', 'src'].map((flag) => (
              <Field key={flag} orientation="horizontal">
                <Checkbox id={id + flag} checked={flags.includes(flag)} onCheckedChange={(checked) => onChange({ ...node, options: checked ? [...flags, flag] : flags.filter((item) => item !== flag) })} />
                <FieldLabel htmlFor={id + flag}>{flag}</FieldLabel>
              </Field>
            ))}
            {flags.some((flag) => !['no-resolve', 'src'].includes(flag)) && <FieldDescription>{flags.filter((flag) => !['no-resolve', 'src'].includes(flag)).join(', ')}</FieldDescription>}
          </FieldSet>
        )}
        {logical && (
          <FieldSet className="min-w-0 gap-3">
            <FieldLegend variant="label">Условия</FieldLegend>
            {children.map((child, index) => (
              <div key={index} className="flex min-w-0 flex-col gap-2 rounded-md border p-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground text-sm">Условие {index + 1}</span>
                  {node.type !== 'NOT' && (
                    <Button size="icon-sm" variant="ghost" disabled={children.length <= 1} aria-label={`Удалить условие ${index + 1}`} onClick={() => onChange({ ...node, children: children.filter((_, i) => i !== index) })}><IconTrash /></Button>
                  )}
                </div>
                <ConditionEditor node={child} providers={providers} nested onChange={(next) => onChange({ ...node, children: children.map((item, i) => i === index ? next : item) })} />
              </div>
            ))}
            {node.type !== 'NOT' && (
              <Button size="sm" variant="outline" onClick={() => onChange({ ...node, children: [...children, emptyCondition()] })}><IconPlus data-icon="inline-start" />Добавить условие</Button>
            )}
          </FieldSet>
        )}
      </FieldGroup>
    </FieldSet>
  )
}
