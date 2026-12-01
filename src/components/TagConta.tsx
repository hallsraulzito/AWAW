import { Palette, Building2, User, ShieldCheck } from "lucide-react"

/*
  A "tag" da conta: mostra se é uma conta de ARTISTA ou não.
  Aparece no perfil, nos posts do feed, nos comentários e na Navbar.
*/
const TAGS = {
  artista: { rotulo: "Artista", Icone: Palette, classe: "bg-purple-100 text-purple-700" },
  empresa: { rotulo: "Empresa", Icone: Building2, classe: "bg-emerald-100 text-emerald-700" },
  cliente: { rotulo: "Membro", Icone: User, classe: "bg-neutral-100 text-neutral-600" },
  admin: { rotulo: "Admin", Icone: ShieldCheck, classe: "bg-amber-100 text-amber-700" },
}

// Converte o "role" guardado no navegador (ARTIST, COMPANY...) para o tipo da conta
export function tipoDoRole(role?: string): string | undefined {
  return ({ ARTIST: "artista", COMPANY: "empresa", ADMIN: "admin", CLIENT: "cliente" } as Record<string, string>)[role ?? ""]
}

interface Props {
  tipo?: string
  pequena?: boolean
}

export default function TagConta({ tipo, pequena = false }: Props) {
  const tag = tipo ? TAGS[tipo as keyof typeof TAGS] : undefined
  if (!tag) return null
  const { rotulo, Icone, classe } = tag
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full font-bold ${classe} ${
        pequena ? "px-2 py-0.5 text-[10px]" : "px-3 py-1 text-xs"
      }`}
    >
      <Icone className={pequena ? "h-2.5 w-2.5" : "h-3.5 w-3.5"} />
      {rotulo}
    </span>
  )
}
