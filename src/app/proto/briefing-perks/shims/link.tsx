import { toast } from 'sonner'

export default function Link({ href, onClick, children, ...rest }: React.ComponentProps<'a'>) {
  return (
    <a
      {...rest}
      href={href}
      onClick={(e) => {
        e.preventDefault()
        onClick?.(e)
        if (href !== '/briefing') toast('Only Briefing works in this prototype.')
      }}
    >
      {children}
    </a>
  )
}
