import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Palette, UserRound } from "lucide-react";
import Navbar from "@/components/Navbar";
import { api, salvarSessao } from "@/lib/api";
import type { UsuarioApi } from "@/lib/api";
import { CATEGORIAS_ARTE } from "@/lib/categorias";

/*
  Cadastro. A pessoa escolhe se é artista ou não (isso define a "tag" da conta).
  O link de origem escolhe a opção inicial:
    /signup?type=artist   -> começa em "Sou artista"
    /signup?type=company  -> conta de empresa
    qualquer outro (business, social, volunteer...) -> "Não sou artista"
*/
const campo = "mt-2 w-full rounded-xl border border-neutral-300 px-4 py-3";

export default function SignUp() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const tipoDaUrl = params.get("type");

  const [artista, setArtista] = useState(!tipoDaUrl || tipoDaUrl === "artist");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "", category: "", bio: "" });

  const mudar = (chave: keyof typeof form, valor: string) => setForm((anterior) => ({ ...anterior, [chave]: valor }));

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    setOcupado(true);

    const tipoUsuario = artista ? "artista" : tipoDaUrl === "company" ? "empresa" : "cliente";

    try {
      const resultado = await api<{ token: string; usuario: UsuarioApi }>("/api/auth/registrar", {
        method: "POST",
        corpo: {
          nome: form.name,
          email: form.email,
          senha: form.password,
          tipoUsuario,
          ...(tipoUsuario === "artista"
            ? { artista: { nomeArtistico: form.name, biografia: form.bio, categoriaArtistica: form.category } }
            : {}),
          ...(tipoUsuario === "empresa" ? { empresa: { razaoSocial: form.name, nomeFantasia: form.name } } : {}),
        },
      });

      // Já deixa a pessoa logada e leva para completar o perfil (foto, bio...)
      salvarSessao(resultado.token, resultado.usuario);
      navigate("/perfil");
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível concluir o cadastro.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-10">
        <section className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-9">
          <p className="text-sm font-bold uppercase tracking-widest text-purple-600">Bem-vindo à AWAW</p>
          <h1 className="mt-2 text-3xl font-black">Criar conta</h1>
          <p className="mt-2 text-neutral-600">Escolha como você quer participar. Você pode completar o perfil depois.</p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setArtista(true)}
              className={`rounded-2xl border p-4 text-left ${
                artista ? "border-purple-500 bg-purple-50 ring-2 ring-purple-100" : "border-neutral-200"
              }`}
            >
              <Palette className="mb-3 text-purple-600" />
              <b>Sou artista</b>
              <span className="mt-1 block text-sm text-neutral-600">Publico obras e crio meu portfólio.</span>
            </button>
            <button
              type="button"
              onClick={() => setArtista(false)}
              className={`rounded-2xl border p-4 text-left ${
                !artista ? "border-purple-500 bg-purple-50 ring-2 ring-purple-100" : "border-neutral-200"
              }`}
            >
              <UserRound className="mb-3 text-purple-600" />
              <b>Não sou artista</b>
              <span className="mt-1 block text-sm text-neutral-600">Exploro, guardo e acompanho trabalhos.</span>
            </button>
          </div>

          <form onSubmit={enviar} className="mt-7 space-y-4">
            <label className="block text-sm font-semibold">
              {tipoDaUrl === "company" && !artista ? "Nome da empresa" : "Nome"}
              <input
                required
                minLength={2}
                value={form.name}
                onChange={(e) => mudar("name", e.target.value)}
                className={campo}
                placeholder={tipoDaUrl === "company" && !artista ? "Nome da sua empresa" : "Seu nome"}
              />
            </label>

            <label className="block text-sm font-semibold">
              E-mail
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => mudar("email", e.target.value)}
                className={campo}
                placeholder="nome@email.com"
              />
            </label>

            <label className="block text-sm font-semibold">
              Senha
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => mudar("password", e.target.value)}
                className={campo}
                placeholder="Pelo menos 6 caracteres"
              />
            </label>

            {artista && (
              <>
                <label className="block text-sm font-semibold">
                  Categoria artística
                  <select value={form.category} onChange={(e) => mudar("category", e.target.value)} className={campo}>
                    <option value="">Selecione...</option>
                    {CATEGORIAS_ARTE.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-sm font-semibold">
                  Bio breve
                  <textarea
                    rows={3}
                    maxLength={600}
                    value={form.bio}
                    onChange={(e) => mudar("bio", e.target.value)}
                    className={campo}
                    placeholder="O que você cria?"
                  />
                </label>
              </>
            )}

            {erro && (
              <p role="alert" className="text-sm text-red-700">
                {erro}
              </p>
            )}

            <button
              disabled={ocupado}
              className="w-full rounded-full bg-purple-600 py-3 font-bold text-white hover:bg-purple-700 disabled:opacity-60"
            >
              {ocupado ? "Criando conta…" : "Criar conta"}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-neutral-600">
            Já tem conta?{" "}
            <Link to="/login" className="font-semibold text-purple-700 hover:underline">
              Entrar
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}
