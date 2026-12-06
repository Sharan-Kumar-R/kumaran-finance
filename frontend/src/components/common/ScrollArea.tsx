import { forwardRef, type HTMLAttributes } from "react"

import { cn } from "@/lib/utils"

type ScrollAreaProps = HTMLAttributes<HTMLDivElement> & { axis?: "y" | "x" | "both" }

const AXIS = { y: "overflow-y-auto overflow-x-hidden", x: "overflow-x-auto overflow-y-hidden", both: "overflow-auto" }

export const ScrollArea = forwardRef<HTMLDivElement, ScrollAreaProps>(function ScrollArea({ axis = "y", className, ...props }, ref) {
  return <div ref={ref} className={cn("scroll-area", AXIS[axis], className)} {...props} />
})
