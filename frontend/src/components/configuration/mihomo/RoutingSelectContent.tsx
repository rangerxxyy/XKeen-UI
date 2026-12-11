import type { ReactNode } from 'react'
import { SelectContent, SelectGroup } from '@/components/ui/select'

export function RoutingSelectContent({ children, align = 'start', position = 'popper' }: {
  children: ReactNode
  align?: 'start' | 'center' | 'end'
  position?: 'item-aligned' | 'popper'
}) {
  return (
    <SelectContent align={align} position={position} className="max-w-[calc(100vw-2rem)]">
      <SelectGroup>{children}</SelectGroup>
    </SelectContent>
  )
}
