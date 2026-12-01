import { upload } from "@vercel/blob/client"
import { getToken } from "@/lib/api"

// Envio de imagens (foto de perfil, obras do marketplace). Usa o mesmo upload do feed:
// a imagem vai direto para o Vercel Blob e o servidor só autoriza o envio (/api/upload).

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "")

export const TIPOS_IMAGEM = ["image/jpeg", "image/png", "image/webp", "image/gif"]
export const MAX_MB = 8

// Devolve uma mensagem de erro, ou null se a imagem estiver ok
export function validarImagem(arquivo: File): string | null {
  if (!TIPOS_IMAGEM.includes(arquivo.type)) return "Use uma imagem JPG, PNG, WEBP ou GIF."
  if (arquivo.size > MAX_MB * 1024 * 1024) return `A imagem pode ter no máximo ${MAX_MB} MB.`
  return null
}

// Envia a imagem e devolve o endereço (URL) dela
export async function enviarImagem(arquivo: File): Promise<string> {
  const erro = validarImagem(arquivo)
  if (erro) throw new Error(erro)

  const token = getToken()
  if (!token) throw new Error("Faça login novamente para enviar imagens.")

  try {
    const blob = await upload(arquivo.name, arquivo, {
      access: "public",
      handleUploadUrl: `${API_BASE}/api/upload`,
      headers: { Authorization: `Bearer ${token}` },
    })
    return blob.url
  } catch {
    throw new Error("Não foi possível enviar a imagem. Tente novamente.")
  }
}
