
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Briefcase, MapPin, Store } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAuth } from "@/hooks/useAuth";
import {
  buscarPerfilArtista,
  obterPerfilArtistaLocal,
  salvarPerfilArtistaLocal,
} from "@/lib/artistProfiles";
import type { PerfilArtista } from "@/lib/artistProfiles";

export default function PublicArtist() {
  const { id = "" } = useParams();
  const { user } = useAuth();

  const [perfil, setPerfil] = useState<PerfilArtista | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let ativo = true;

    async function carregarPerfil() {
      setCarregando(true);
      setErro(false);

      const perfilLocal = obterPerfilArtistaLocal(id);

      if (perfilLocal && ativo) {
        setPerfil(perfilLocal);
      }

      try {
        const perfilServidor = await buscarPerfilArtista(id);

        if (!ativo) return;

        setPerfil(perfilServidor);
        salvarPerfilArtistaLocal(perfilServidor);
      } catch {
        if (!ativo) return;

        if (!perfilLocal) {
          setErro(true);
        }
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    if (id) {
      carregarPerfil();
    } else {
      setCarregando(false);
    }

    return () => {
      ativo = false;
    };
  }, [id]);

  return (
    <div className="min-h-screen bg-neutral-50">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-10">
        {carregando ? (
          <div className="rounded-3xl bg-white p-12 text-center text-neutral-500">
            Carregando perfil...
          </div>
        ) : erro || !perfil ? (
          <div className="rounded-3xl bg-white p-12 text-center">
            <h1 className="text-2xl font-bold">Perfil não encontrado</h1>

            <p className="mt-2 text-neutral-500">
              Não foi possível encontrar esse artista.
            </p>

            <Link
              to="/artists"
              className="mt-4 inline-block text-purple-700"
            >
              Voltar aos artistas
            </Link>
          </div>
        ) : (
          <>
            <section className="flex flex-col items-center gap-6 rounded-3xl border border-neutral-200 bg-white p-8 text-center sm:flex-row sm:text-left">
              {perfil.foto ? (
                <img
                  src={perfil.foto}
                  alt={perfil.nome}
                  className="h-36 w-36 rounded-full object-cover"
                />
              ) : (
                <div className="grid h-36 w-36 place-items-center rounded-full bg-purple-100 text-5xl font-bold text-purple-600">
                  {perfil.nome.charAt(0)}
                </div>
              )}

              <div>
                <p className="text-sm font-bold uppercase tracking-widest text-purple-600">
                  Perfil de artista
                </p>

                <h1 className="mt-2 text-4xl font-black">
                  {perfil.nome}
                </h1>

                <p className="mt-2 flex items-center justify-center gap-2 text-neutral-500 sm:justify-start">
                  <MapPin size={16} />
                  {perfil.cidade || "Artista da comunidade"} ·{" "}
                  {perfil.categoria || "Arte"}
                </p>

                <p className="mt-4 max-w-2xl text-neutral-600">
                  {perfil.biografia || "Artista da comunidade AWAW."}
                </p>

                {user?.id !== perfil.id && (
                  <Link
                    to={`/artist/${perfil.id}/contratar`}
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-purple-600 px-6 py-3 text-sm font-bold text-white hover:bg-purple-700"
                  >
                    <Briefcase size={16} />
                    Contratar artista
                  </Link>
                )}

                {perfil.website && (
                  <a
                    href={perfil.website}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-block text-sm font-semibold text-purple-700 hover:underline"
                  >
                    Portfólio externo
                  </a>
                )}
              </div>
            </section>

            <section className="mt-8">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-2xl font-bold">Obras</h2>

                <Link
                  to={`/${perfil.id}/marketplace`}
                  className="inline-flex items-center gap-2 rounded-full bg-purple-600 px-4 py-2 text-sm font-bold text-white"
                >
                  <Store size={15} />
                  Marketplace
                </Link>
              </div>

              {perfil.obras.length > 0 ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {perfil.obras.map((obra) => (
                    <article
                      key={obra.id}
                      className="overflow-hidden rounded-2xl border border-neutral-200 bg-white"
                    >
                      {obra.imagem && (
                        <img
                          src={obra.imagem}
                          alt={obra.titulo}
                          className="aspect-[4/3] w-full object-cover"
                        />
                      )}

                      <div className="p-4">
                        <p className="text-xs font-semibold text-purple-700">
                          {obra.categoria}
                        </p>

                        <h3 className="mt-1 font-bold">
                          {obra.titulo}
                        </h3>

                        <p className="mt-2 text-sm text-neutral-600">
                          {obra.descricao}
                        </p>

                        <p className="mt-3 font-bold">
                          {obra.preco
                            ? `R$ ${obra.preco.toFixed(2)}`
                            : "Consultar preço"}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="rounded-2xl border border-dashed border-neutral-300 bg-white p-12 text-center text-neutral-500">
                  Este artista ainda não publicou obras.
                </p>
              )}
            </section>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
