import type { ComponentProps } from "react"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

type LoadingButtonProps = ComponentProps<typeof Button> & { loading?: boolean }

export function LoadingButton({ loading = false, disabled, children, ...props }: LoadingButtonProps) {
  return (
    <Button disabled={disabled || loading} aria-busy={loading} {...props}>
      {loading && <Spinner role="presentation" aria-hidden aria-label={undefined} />}
      {children}
    </Button>
  )
}
