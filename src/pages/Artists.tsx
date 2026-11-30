import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Sparkles, ExternalLink, Plus } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  buscarPerfilArtista,
  obterPerfisArtistasLocais,
  salvarPerfilArtistaLocal,
} from "@/lib/artistProfiles";
import type { PerfilArtista } from "@/lib/artistProfiles";
import { api } from "@/lib/api";

type ArtistaExibicao = {
  id: string;
  nome: string;
  categoria: string;
  imagem: string;
  descricao: string;
  detalhe: string;
  localizacao: string;
  url: string;
};

export default function Artists() {
  const [categoriaSelecionada, setCategoriaSelecionada] = useState("Todos");
  const [artistasComunidade, setArtistasComunidade] = useState<
    ArtistaExibicao[]
  >([]);

  const artistasOficiais: ArtistaExibicao[] = [
    {
      id: "katz",
      nome: "Katz",
      categoria: "Desenho & Ilustração",
      imagem: "/img/Katz/Retrato Kat(teste).jpeg",
      descricao:
        "Artista que transforma moda, arte e criatividade em traços, formas e ideias, dando vida a inspirações através de desenhos, croquis e projetos visuais.",
      detalhe: "Desenhista de moda",
      localizacao: "Peruíbe-SP, Brasil",
      url: "/katz",
    },
    {
      id: "mazz",
      nome: "Mazzone",
      categoria: "Música & Composição",
      imagem: "/img/Mazz/Retrato Mazz 2.png",
      descricao:
        "Artista com composições que exploram temas como amor, superação e reflexões internas.",
      detalhe: "Músico e compositor",
      localizacao: "Peruíbe-SP, Brasil",
      url: "/mazz",
    },
  ];

  useEffect(() => {
    let ativo = true;

    async function carregarArtistas() {
      try {
        const resposta = await api<{
          artistas: {
            _id: string;
            artista?: {
              nomeArtistico?: string;
              biografia?: string;
              fotoPerfil?: string;
              categoriaArtistica?: string;
              cidade?: string;
              website?: string;
            };
          }[];
        }>("/api/artistas");

        if (!ativo) return;

        const artistas = resposta.artistas.map((artista) => ({
          id: artista._id,
          nome: artista.artista?.nomeArtistico || "Artista AWAW",
          categoria:
            artista.artista?.categoriaArtistica || "Artista independente",
          imagem: artista.artista?.fotoPerfil || "",
          descricao:
            artista.artista?.biografia || "Artista da comunidade AWAW.",
          detalhe: artista.artista?.website || "Perfil de artista AWAW",
          localizacao: artista.artista?.cidade || "",
          url: `/artist/${artista._id}`,
        }));

        setArtistasComunidade(artistas);
      } catch {
        const perfisLocais: PerfilArtista[] = obterPerfisArtistasLocais();

        if (!ativo) return;

        setArtistasComunidade(
          perfisLocais.map((perfil) => ({
            id: perfil.id,
            nome: perfil.nome,
            categoria: perfil.categoria || "Artista independente",
            imagem: perfil.foto,
            descricao: perfil.biografia || "Artista da comunidade AWAW.",
            detalhe: perfil.website || "Perfil de artista AWAW",
            localizacao: perfil.cidade || "",
            url: `/artist/${perfil.id}`,
          })),
        );
      }
    }

    carregarArtistas();

    return () => {
      ativo = false;
    };
  }, []);

  const artistas = [...artistasOficiais, ...artistasComunidade];

  const categorias = [
    "Todos",
    ...new Set(artistas.map((artista) => artista.categoria)),
  ];

  const artistasFiltrados =
    categoriaSelecionada === "Todos"
      ? artistas
      : artistas.filter(
          (artista) => artista.categoria === categoriaSelecionada,
        );

  return (
    <div className="flex min-h-screen flex-col bg-white text-neutral-900">
      <Navbar />

      <main className="flex-1 px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <header className="mx-auto mb-10 max-w-3xl text-center">
            <p className="text-xs font-bold uppercase tracking-[.22em] text-purple-600">
              AWAW • comunidade criativa
            </p>

            <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
              Artistas em <span className="text-purple-600">destaque.</span>
            </h1>

            <p className="mt-4 text-neutral-600">
              Conhece os artistas oficiais e descobre criadores que publicaram o
              próprio perfil.
            </p>
          </header>

          <div className="mb-10 flex flex-wrap justify-center gap-2">
            {categorias.map((categoria) => (
              <button
                key={categoria}
                onClick={() => setCategoriaSelecionada(categoria)}
                className={`rounded-full px-4 py-2 text-xs font-semibold ${
                  categoria === categoriaSelecionada
                    ? "bg-purple-600 text-white"
                    : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
                }`}
              >
                {categoria}
              </button>
            ))}
          </div>

          <div className="mb-14 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {artistasFiltrados.map((artista) => (
              <article
                key={artista.id}
                className="flex overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex w-full flex-col">
                  {artista.imagem ? (
                    <img
                      src={artista.imagem}
                      alt={artista.nome}
                      className="h-56 w-full bg-neutral-100 object-cover object-top"
                    />
                  ) : (
                    <div className="grid h-56 place-items-center bg-gradient-to-br from-purple-100 to-fuchsia-100 text-5xl font-black text-purple-600">
                      {artista.nome.charAt(0)}
                    </div>
                  )}

                  <div className="flex flex-1 flex-col p-6">
                    <span className="mb-3 w-fit rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">
                      {artista.categoria}
                    </span>

                    <div className="flex items-center gap-1 text-xs text-neutral-400">
                      <MapPin size={14} className="text-purple-600" />
                      {artista.localizacao || "Artista AWAW"}
                    </div>

                    <h2 className="mt-2 text-xl font-bold">{artista.nome}</h2>

                    <p className="mt-2 flex-1 text-sm leading-relaxed text-neutral-600">
                      {artista.descricao}
                    </p>

                    <div className="mt-4 flex items-center gap-2 rounded-xl bg-neutral-50 p-3 text-xs font-semibold">
                      <Sparkles
                        size={16}
                        className="shrink-0 text-purple-600"
                      />

                      <span className="truncate">{artista.detalhe}</span>
                    </div>

                    <Link
                      to={artista.url}
                      className="mt-4 flex items-center justify-center gap-2 rounded-full border border-purple-200 bg-purple-50 py-2.5 text-sm font-semibold text-purple-700 hover:bg-purple-100"
                    >
                      Ver perfil <ExternalLink size={15} />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <section className="mx-auto max-w-3xl rounded-3xl border border-neutral-200 bg-neutral-50 p-8 text-center">
            <h2 className="text-2xl font-extrabold">
              É artista? Cria o teu espaço.
            </h2>

            <p className="mx-auto mt-3 max-w-xl text-sm text-neutral-600">
              Cria um perfil, apresenta as tuas obras e publica-as no
              marketplace da comunidade.
            </p>

            <Link
              to="/signup?type=artist"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-purple-600 px-6 py-3 text-sm font-bold text-white hover:bg-purple-700"
            >
              <Plus size={17} />
              Criar perfil de artista
            </Link>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
