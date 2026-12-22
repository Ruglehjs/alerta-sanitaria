import { SiGithub } from '@icons-pack/react-simple-icons'
import { Button } from '@/components/ui/button'

export function Repository({ compact = false }: { compact?: boolean }) {
  return (
    <Button
      asChild
      variant={compact ? 'ghost' : 'outline'}
      className={compact ? 'githubIcon' : 'githubLink'}
    >
      <a
        href="https://github.com/Ruglehjs/alerta-sanitaria"
        target="_blank"
        rel="noopener noreferrer"
        title="Contribuir en GitHub"
        aria-label="Contribuir en GitHub, abre una pestaña nueva"
      >
        <SiGithub aria-hidden="true" />
        {!compact && 'Contribuir en GitHub'}
      </a>
    </Button>
  )
}
