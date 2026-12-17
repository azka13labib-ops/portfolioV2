type MarqueeBarProps = {
  text: string
  bgClass?: string
  textClass?: string
  raw?: boolean
}

export function MarqueeBar({
  text,
  bgClass = 'bg-[#A3FF00]',
  textClass = 'text-[#002EFF]',
  raw = false,
}: MarqueeBarProps) {
  const chunk = raw
    ? Array.from({ length: 4 }, () => text).join(' ')
    : Array.from({ length: 8 }, () => `${text} →`).join(' ')

  return (
    <div
      className={`relative h-[42px] w-full shrink-0 overflow-hidden select-none rounded-none border-y border-black/15 ${bgClass} ${textClass}`}
    >
      <div className="animate-marquee flex h-full items-center whitespace-nowrap font-display text-[13.5px] font-extrabold uppercase leading-none tracking-[0.12em]">
        <span className="pr-4">{chunk}</span>
        <span className="pr-4" aria-hidden="true">
          {chunk}
        </span>
      </div>
    </div>
  )
}
