import { useCallback, useSyncExternalStore } from "react"

export type Tema = "light" | "dark"

const CHAVE = "awaw-theme"
const MEDIA = "(prefers-color-scheme: dark)"

const ouvintes = new Set<() => void>()
const avisar = () => ouvintes.forEach((o) => o())

function preferenciaSalva(): Tema | null {
  try {
    const v = localStorage.getItem(CHAVE)
    return v === "dark" || v === "light" ? v : null
  } catch {
    return null
  }
}

function sistemaEscuro(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(MEDIA).matches
}

function aplicar(tema: Tema) {
  const raiz = document.documentElement
  raiz.classList.toggle("dark", tema === "dark")
  raiz.style.colorScheme = tema
}

function temaAtual(): Tema {
  if (typeof document === "undefined") return "light"
  return document.documentElement.classList.contains("dark") ? "dark" : "light"
}

function inscrever(aoMudar: () => void) {
  ouvintes.add(aoMudar)

  // Sem escolha salva, acompanha o tema do sistema operacional.
  const mq = window.matchMedia?.(MEDIA)
  const aoMudarSistema = () => {
    if (!preferenciaSalva()) {
      aplicar(sistemaEscuro() ? "dark" : "light")
      avisar()
    }
  }
  mq?.addEventListener?.("change", aoMudarSistema)

  // Mantém várias abas sincronizadas.
  const aoMudarArmazenamento = (e: StorageEvent) => {
    if (e.key === CHAVE) {
      aplicar(preferenciaSalva() ?? (sistemaEscuro() ? "dark" : "light"))
      avisar()
    }
  }
  window.addEventListener("storage", aoMudarArmazenamento)

  return () => {
    ouvintes.delete(aoMudar)
    mq?.removeEventListener?.("change", aoMudarSistema)
    window.removeEventListener("storage", aoMudarArmazenamento)
  }
}

export function useTheme() {
  const tema = useSyncExternalStore(inscrever, temaAtual, () => "light" as Tema)

  const definir = useCallback((novo: Tema) => {
    try {
      localStorage.setItem(CHAVE, novo)
    } catch {
      /* navegação privada: o tema vale apenas nesta sessão */
    }
    aplicar(novo)
    avisar()
  }, [])

  const alternar = useCallback(() => definir(temaAtual() === "dark" ? "light" : "dark"), [definir])

  return { tema, escuro: tema === "dark", definir, alternar }
}
