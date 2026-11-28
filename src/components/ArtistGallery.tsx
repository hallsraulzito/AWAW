import { Link } from "react-router-dom";
import { ArrowUpRight, Sparkles } from "lucide-react";
const artists = [
  {
    name: "Katz",
    category: "Desenho & Ilustração",
    image: "/img/Katz/Retrato Kat(teste).jpeg",
    url: "/katz",
    description: "Croquis, desenhos e projetos visuais autorais.",
    className: "h-64 w-full rounded-2xl object-cover object-center transition group-hover:scale-[1.02]",
  },
  {
    name: "Mazzone",
    category: "Música & Composição",
    image: "/img/Mazz/Retrato Mazz.jpg",
    url: "/mazz",
    description: "Composições e poemas sobre amor, superação e reflexão.",
    className: "h-64 w-full rounded-2xl object-cover object-[55%_50%] transition group-hover:scale-[1.02]",
  },
];
export default function ArtistGallery() {
  return (
    <section className="bg-neutral-50 px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-purple-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-purple-700">
            <Sparkles size={14} /> Portfólios autorizados
          </span>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-neutral-900 sm:text-4xl">
            Criadores em destaque
          </h2>
          <p className="mt-3 text-neutral-600">
            Conhece os artistas que fazem parte da AWAW.
          </p>
        </div>
        <div className="mx-auto grid max-w-4xl gap-6 sm:grid-cols-2">
          {artists.map((a) => (
            <article
              key={a.name}
              className="overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm"
            >
              <img
                src={a.image}
                alt={a.name}
                className={a.className}
              />
              <div className="p-6">
                <p className="text-xs font-bold uppercase tracking-wider text-purple-600">
                  {a.category}
                </p>
                <h3 className="mt-2 text-2xl font-bold">{a.name}</h3>
                <p className="mt-2 text-sm text-neutral-600">{a.description}</p>
                <Link
                  to={a.url}
                  className="mt-5 inline-flex items-center gap-1 text-sm font-bold text-purple-700 hover:underline"
                >
                  Ver portfólio <ArrowUpRight size={16} />
                </Link>
              </div>
            </article>
          ))}
        </div>
        <div className="mt-8 text-center">
          <Link
            to="/artists"
            className="text-sm font-semibold text-neutral-600 hover:text-purple-700"
          >
            Explorar artistas da comunidade →
          </Link>
        </div>
      </div>
    </section>
  );
}
