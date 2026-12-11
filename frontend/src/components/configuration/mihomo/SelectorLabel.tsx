export function SelectorLabel({ name, icon }: { name: string; icon?: string }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      {icon && <img src={icon} alt="" className="size-4 shrink-0 rounded-sm object-contain" onError={(event) => { event.currentTarget.hidden = true }} />}
      <span className="truncate">{name}</span>
    </span>
  )
}
