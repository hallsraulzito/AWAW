import { Moon, Sun } from "lucide-react"
import { useTheme } from "@/hooks/useTheme"

interface Props {
  className?: string
  // Mostra também o texto ao lado do ícone (útil em menus laterais amplos).
  comRotulo?: boolean
  rotuloClassName?: string
}

export default function ThemeToggle({ className = "", comRotulo = false, rotuloClassName = "" }: Props) {
  const { escuro, alternar } = useTheme()
  const rotulo = escuro ? "Modo claro" : "Modo escuro"

  return (
    <button
      type="button"
      onClick={alternar}
      title={escuro ? "Ativar modo claro" : "Ativar modo escuro"}
      aria-label={escuro ? "Ativar modo claro" : "Ativar modo escuro"}
      aria-pressed={escuro}
      className={`inline-flex items-center justify-center transition-colors ${className}`}
    >
      {escuro ? <Sun className="h-5 w-5 shrink-0" /> : <Moon className="h-5 w-5 shrink-0" />}
      {comRotulo && <span className={rotuloClassName}>{rotulo}</span>}
    </button>
  )
}
