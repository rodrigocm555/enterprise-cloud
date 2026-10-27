import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/compartido/utilidades/clases'

const variants = cva('inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50', {
  variants: {
    variant: { default: 'bg-primary text-white hover:brightness-110', outline: 'border bg-surface hover:bg-background', ghost: 'hover:bg-black/5', danger: 'bg-danger text-white hover:brightness-90' },
    size: { default: 'h-10 px-4', sm: 'h-8 px-3 text-xs', icon: 'h-9 w-9' },
  },
  defaultVariants: { variant: 'default', size: 'default' },
})
interface Props extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof variants> { asChild?: boolean }
export const Button = forwardRef<HTMLButtonElement, Props>(({ asChild, className, variant, size, type = 'button', ...props }, ref) => {
  const Component = asChild ? Slot : 'button'
  return <Component ref={ref} type={asChild ? undefined : type} className={cn(variants({ variant, size }), className)} {...props} />
})
Button.displayName = 'Button'
