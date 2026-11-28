import { useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Sparkles, ExternalLink, Plus } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getArtistProfiles } from "@/lib/artistProfiles";
export default function Artists() {
  const [category, setCategory] = useState("Todos");
  const known = [
    {
      id: "katz",
      name: "Katz",
      category: "Desenho & Ilustração",
      image: "/img/Katz/Retrato Kat(teste).jpeg",
      description:
        "Artista que transforma moda, arte e criatividade em traços, formas e ideias, dando vida a inspirações através de desenhos, croquis e projetos visuais.",
      detail: "Desenhista de moda",
      location: "Peruíbe-SP, Brasil",
      url: "/katz",
    },
    {
      id: "mazz",
      name: "Mazzone",
      category: "Música & Composição",
      image: "/img/Mazz/Retrato Mazz 2.png",
      description:
        "Artista com composições que exploram temas como amor, superação e reflexões internas.",
      detail: "Músico e compositor",
      location: "Peruíbe-SP, Brasil",
      url: "/mazz",
    },
  ];
  const community = getArtistProfiles().map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category || "Artista independente",
    image: p.photo,
    description: p.bio || "Artista da comunidade AWAW.",
    detail: p.website || "Perfil de artista AWAW",
    location: p.city || "",
    url: `/artist/${p.id}`,
  }));
  const artists = [...known, ...community];
  const categories = ["Todos", ...new Set(artists.map((a) => a.category))];
  const filtered =
    category === "Todos"
      ? artists
      : artists.filter((a) => a.category === category);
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
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`rounded-full px-4 py-2 text-xs font-semibold ${c === category ? "bg-purple-600 text-white" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"}`}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="mb-14 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((a) => (
              <article
                key={a.id}
                className="flex overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex w-full flex-col">
                  {a.image ? (
                    <img
                      src={a.image}
                      alt={a.name}
                      className="h-56 w-full bg-neutral-100 object-cover object-top"
                    />
                  ) : (
                    <div className="grid h-56 place-items-center bg-gradient-to-br from-purple-100 to-fuchsia-100 text-5xl font-black text-purple-600">
                      {a.name.charAt(0)}
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-6">
                    <span className="mb-3 w-fit rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">
                      {a.category}
                    </span>
                    <div className="flex items-center gap-1 text-xs text-neutral-400">
                      <MapPin size={14} className="text-purple-600" />
                      {a.location || "Artista AWAW"}
                    </div>
                    <h2 className="mt-2 text-xl font-bold">{a.name}</h2>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-neutral-600">
                      {a.description}
                    </p>
                    <div className="mt-4 flex items-center gap-2 rounded-xl bg-neutral-50 p-3 text-xs font-semibold">
                      <Sparkles
                        size={16}
                        className="shrink-0 text-purple-600"
                      />
                      <span className="truncate">{a.detail}</span>
                    </div>
                    <Link
                      to={a.url}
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
