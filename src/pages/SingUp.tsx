import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Palette, UserRound } from "lucide-react";
import Navbar from "@/components/Navbar";
import { api, salvarSessao } from "@/lib/api";
export default function SignUp() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const initialArtist =
    params.get("type") !== "client" && params.get("type") !== "company";
  const [artist, setArtist] = useState(initialArtist);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    bio: "",
    category: "",
    city: "",
  });
  const change = (key: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await api<{
        token: string;
        usuario: import("@/lib/api").UsuarioApi;
      }>("/api/auth/registrar", {
        method: "POST",
        corpo: {
          nome: form.name,
          email: form.email,
          senha: form.password,
          tipoUsuario: artist ? "artista" : "cliente",
          ...(artist
            ? {
                artista: {
                  nomeArtistico: form.name,
                  biografia: form.bio,
                  categoriaArtistica: form.category,
                  cidade: form.city,
                },
              }
            : {}),
        },
      });
      salvarSessao(result.token, result.usuario);
      navigate("/profile");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível concluir o registo.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="min-h-screen bg-neutral-50">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-10">
        <section className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-9">
          <p className="text-sm font-bold uppercase tracking-widest text-purple-600">
            Bem-vindo à AWAW
          </p>
          <h1 className="mt-2 text-3xl font-black">Criar conta</h1>
          <p className="mt-2 text-neutral-600">
            Escolhe como quer participar. Pode completar o perfil depois.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setArtist(true)}
              className={`rounded-2xl border p-4 text-left ${artist ? "border-purple-500 bg-purple-50 ring-2 ring-purple-100" : "border-neutral-200"}`}
            >
              <Palette className="mb-3 text-purple-600" />
              <b>Sou artista</b>
              <span className="mt-1 block text-sm text-neutral-600">
                Publico obras e crio o meu portfólio.
              </span>
            </button>
            <button
              type="button"
              onClick={() => setArtist(false)}
              className={`rounded-2xl border p-4 text-left ${!artist ? "border-purple-500 bg-purple-50 ring-2 ring-purple-100" : "border-neutral-200"}`}
            >
              <UserRound className="mb-3 text-purple-600" />
              <b>Não sou artista</b>
              <span className="mt-1 block text-sm text-neutral-600">
                Exploro, guardo e acompanho trabalhos.
              </span>
            </button>
          </div>
          <form onSubmit={submit} className="mt-7 space-y-4">
            <label className="block text-sm font-semibold">
              Nome
              <input
                required
                minLength={2}
                value={form.name}
                onChange={(e) => change("name", e.target.value)}
                className="mt-2 w-full rounded-xl border border-neutral-300 px-4 py-3"
                placeholder="O teu nome"
              />
            </label>
            <label className="block text-sm font-semibold">
              E-mail
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => change("email", e.target.value)}
                className="mt-2 w-full rounded-xl border border-neutral-300 px-4 py-3"
                placeholder="nome@email.com"
              />
            </label>
            <label className="block text-sm font-semibold">
              Palavra-passe
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => change("password", e.target.value)}
                className="mt-2 w-full rounded-xl border border-neutral-300 px-4 py-3"
                placeholder="Pelo menos 6 caracteres"
              />
            </label>
            {artist && (
              <>
                <label className="block text-sm font-semibold">
                  Categoria artística
                  <input
                    value={form.category}
                    onChange={(e) => change("category", e.target.value)}
                    className="mt-2 w-full rounded-xl border border-neutral-300 px-4 py-3"
                    placeholder="Ex.: Fotografia"
                  />
                </label>
                <label className="block text-sm font-semibold">
                  Bio breve
                  <textarea
                    rows={3}
                    value={form.bio}
                    onChange={(e) => change("bio", e.target.value)}
                    className="mt-2 w-full rounded-xl border border-neutral-300 px-4 py-3"
                    placeholder="O que cria?"
                  />
                </label>
              </>
            )}
            {error && (
              <p role="alert" className="text-sm text-red-700">
                {error}
              </p>
            )}
            <button
              disabled={busy}
              className="w-full rounded-full bg-purple-600 py-3 font-bold text-white hover:bg-purple-700 disabled:opacity-60"
            >
              {busy ? "A criar conta…" : "Criar conta"}
            </button>
          </form>
          <p className="mt-5 text-center text-sm text-neutral-600">
            Já tem conta?{" "}
            <Link
              to="/login"
              className="font-semibold text-purple-700 hover:underline"
            >
              Entrar
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}
