import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Sparkles, ArrowRight, ShoppingBag } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { api } from "@/lib/api";
import { CATEGORIAS_ARTE } from "@/lib/categorias";

interface Artist {
  id: string;
  name: string;
  category: string;
  image: string | null;
  description: string;
  portfolio: string; // linha de destaque do cartão
  location: string;
  profileUrl: string; // página do artista
  marketplaceUrl: string; // marketplace do artista
}

// Artistas com página própria. Para adicionar um artista fixo novo, inclua aqui.
// (Os artistas que se cadastram na plataforma aparecem sozinhos, abaixo dos fixos.)
const FIXED_ARTISTS: Artist[] = [
  {
    id: "katz",
    name: "Katz",
    category: "Desenho & Ilustração",
    image: "/img/Katz/Retrato Kat(teste).jpeg",
    description:
      "Artista que transforma moda, arte e criatividade em traços, formas e ideias, dando vida a inspirações através de desenhos, croquis e projetos visuais.",
    portfolio: "Desenhista de moda",
    location: "Peruibe-SP, Brasil",
    profileUrl: "/katz",
    marketplaceUrl: "/katz/marketplace",
  },
  {
    id: "mazz",
    name: "Mazz",
    category: "Música & Composição",
    image: "/img/Mazz/Retrato Mazz.jpg",
    description:
      "Artista com várias composições envolvendo poemas e músicas, abordando temas como amor, desilusão, superação e reflexões internas.",
    portfolio: "Músico com obras a serem gravadas em breve",
    location: "Peruibe-SP, Brasil",
    profileUrl: "/mazz",
    marketplaceUrl: "/mazz/marketplace",
  },
];

// Formato que a API (GET /api/artistas) devolve
interface ArtistApi {
  slug: string;
  nome: string;
  categoria: string;
  foto: string | null;
  bio: string;
  cidade: string;
  estado: string;
  disponibilidade: "disponivel" | "ocupado" | "indisponivel";
  valorHora: number | null;
}

const DISPONIBILIDADE = {
  disponivel: "Disponível para projetos",
  ocupado: "Ocupado no momento",
  indisponivel: "Indisponível",
};

const fromApi = (a: ArtistApi): Artist => ({
  id: a.slug,
  name: a.nome,
  category: a.categoria || "Artista",
  image: a.foto,
  description: a.bio || "Artista da comunidade AWAW.",
  portfolio:
    DISPONIBILIDADE[a.disponibilidade] +
    (a.valorHora != null ? ` · R$ ${a.valorHora.toLocaleString("pt-BR")}/h` : ""),
  location: [a.cidade, a.estado].filter(Boolean).join(" - ") || "Brasil",
  profileUrl: `/artista/${a.slug}`,
  marketplaceUrl: `/artista/${a.slug}/marketplace`,
});

export default function Artists() {
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [registered, setRegistered] = useState<Artist[]>([]);

  // Artistas cadastrados na plataforma (com perfil publicado)
  useEffect(() => {
    let alive = true;
    api<{ artistas: ArtistApi[] }>("/api/artistas?limite=200")
      .then((r) => {
        if (!alive) return;
        const fixedSlugs = new Set(FIXED_ARTISTS.map((f) => f.id));
        setRegistered(r.artistas.filter((a) => !fixedSlugs.has(a.slug)).map(fromApi));
      })
      .catch(() => undefined); // sem API, mostra só os artistas fixos
    return () => {
      alive = false;
    };
  }, []);

  const artists = [...FIXED_ARTISTS, ...registered];
  const categories = ["Todos", ...CATEGORIAS_ARTE];

  const filteredArtists =
    selectedCategory === "Todos"
      ? artists
      : artists.filter((artist) => artist.category === selectedCategory);

  return (
    <div className="min-h-screen bg-white text-neutral-900 flex flex-col">
      <Navbar />

      <main className="flex-1 pt-4 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-neutral-900 mb-4">
              CRIADORES EM <span className="text-purple-600">DESTAQUE.</span>
            </h1>
          </div>

          {/* Filtros */}
          <div className="flex flex-wrap gap-2 justify-center mb-14">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-5 py-2 rounded-full text-xs font-semibold transition-all duration-200 ${
                  selectedCategory === category
                    ? "bg-[#8b5cf6] text-white shadow-sm"
                    : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {filteredArtists.length === 0 && (
            <p className="text-center text-neutral-500 mb-20">
              Ainda não há artistas nesta categoria. Que tal ser o primeiro?
            </p>
          )}

          {/* Grid de Artistas */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-20">
            {filteredArtists.map((artist) => (
              <div
                key={artist.id}
                className="group bg-white rounded-3xl border border-neutral-200 overflow-hidden shadow-sm hover:shadow-xl hover:border-purple-300 transition-all duration-300 flex flex-col"
              >
                {/* Box da Imagem Alinhada */}
                <div className="h-56 w-full bg-neutral-100 border-b border-neutral-100 relative overflow-hidden">
                  {artist.image ? (
                    <img
                      src={artist.image}
                      alt={artist.name}
                      className={`w-full h-full object-cover ${
                        artist.id === "mazz" ? "object-[center_30%]" : "object-top"
                      } group-hover:scale-105 transition-transform duration-500`}
                    />
                  ) : (
                    // Artista sem foto: inicial do nome
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-500 to-fuchsia-500 text-white text-7xl font-black select-none">
                      {artist.name.trim().charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
                  <span className="absolute bottom-3 left-4 px-3 py-1 bg-white/95 backdrop-blur-md border border-neutral-200 text-purple-700 font-semibold text-[11px] rounded-full shadow-sm">
                    {artist.category}
                  </span>
                </div>

                {/* Informações */}
                <div className="p-6 flex flex-col justify-between flex-1">
                  <div>
                    <div className="flex items-center gap-1 text-xs text-neutral-400 font-medium mb-2">
                      <MapPin className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                      <span>{artist.location}</span>
                    </div>

                    <h3
                      className="text-xl font-bold text-neutral-900 mb-2 line-clamp-1"
                      title={artist.name}
                    >
                      {artist.name}
                    </h3>

                    <p className="text-neutral-600 text-sm leading-relaxed mb-4 line-clamp-3">
                      {artist.description}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-neutral-700 bg-neutral-50 border border-neutral-200 p-2.5 rounded-xl mb-4">
                      <Sparkles className="w-4 h-4 text-purple-600 shrink-0" />
                      <span className="truncate">{artist.portfolio}</span>
                    </div>

                    <div className="flex gap-2">
                      <Link
                        to={artist.profileUrl}
                        className="flex-1 py-2.5 px-4 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 font-semibold text-xs rounded-full flex items-center justify-center gap-1.5 transition-colors"
                      >
                        Ver perfil
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                      <Link
                        to={artist.marketplaceUrl}
                        className="flex-1 py-2.5 px-4 bg-white hover:bg-neutral-50 text-neutral-700 border border-neutral-300 font-semibold text-xs rounded-full flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        Marketplace
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* CTA */}
          <div className="bg-neutral-50 border border-neutral-200 rounded-3xl p-8 sm:p-12 text-center max-w-3xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-900 mb-3">
              Você também é criador?
            </h2>
            <p className="text-neutral-600 text-sm sm:text-base max-w-xl mx-auto mb-8">
              Monte sua galeria na plataforma AWAW, exponha suas obras e
              construa conexões diretas com empresas e iniciativas culturais.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/signup?type=artist"
                className="px-6 py-3 bg-[#8b5cf6] hover:bg-[#7c3aed] text-white font-semibold text-sm rounded-full shadow-md hover:shadow-lg transition-all"
              >
                Cadastrar Meu Portfólio
              </Link>
              <Link
                to="/social-projects"
                className="px-6 py-3 bg-white border border-neutral-300 text-neutral-700 hover:border-purple-600 hover:text-purple-600 font-semibold text-sm rounded-full transition-all"
              >
                Ver Projetos Sociais
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
