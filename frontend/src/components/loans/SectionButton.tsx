import { ChevronRight, type LucideIcon } from "lucide-react"
import { forwardRef, type ComponentProps } from "react"

import { cn } from "@/lib/utils"

type SectionButtonProps = ComponentProps<"button"> & { icon: LucideIcon; title: string; detail: string }

export const SectionButton = forwardRef<HTMLButtonElement, SectionButtonProps>(function SectionButton(
  { icon: Icon, title, detail, className, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      className={cn(
        "flex min-h-16 w-full cursor-pointer items-center gap-3 rounded-xl border bg-card px-4 py-3 text-left transition-[translate,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md hover:shadow-primary/10 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        className,
      )}
      {...props}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="block truncate text-sm text-muted-foreground">{detail}</span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
    </button>
  )
})
