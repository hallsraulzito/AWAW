import { Link, useParams } from "react-router-dom";
import { MapPin, Store } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getArtistProfile } from "@/lib/artistProfiles";
export default function PublicArtist() {
  const { id = "" } = useParams();
  const profile = getArtistProfile(id);
  return (
    <div className="min-h-screen bg-neutral-50">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-10">
        {!profile ? (
          <div className="rounded-3xl bg-white p-12 text-center">
            <h1 className="text-2xl font-bold">Perfil não encontrado</h1>
            <Link to="/artists" className="mt-4 inline-block text-purple-700">
              Voltar aos artistas
            </Link>
          </div>
        ) : (
          <>
            <section className="flex flex-col items-center gap-6 rounded-3xl border border-neutral-200 bg-white p-8 text-center sm:flex-row sm:text-left">
              {profile.photo ? (
                <img
                  src={profile.photo}
                  alt={profile.name}
                  className="h-36 w-36 rounded-full object-cover"
                />
              ) : (
                <div className="grid h-36 w-36 place-items-center rounded-full bg-purple-100 text-5xl font-bold text-purple-600">
                  {profile.name.charAt(0)}
                </div>
              )}
              <div>
                <p className="text-sm font-bold uppercase tracking-widest text-purple-600">
                  Perfil de artista
                </p>
                <h1 className="mt-2 text-4xl font-black">{profile.name}</h1>
                <p className="mt-2 flex items-center justify-center gap-2 text-neutral-500 sm:justify-start">
                  <MapPin size={16} />
                  {profile.city || "Artista da comunidade"} ·{" "}
                  {profile.category || "Arte"}
                </p>
                <p className="mt-4 max-w-2xl text-neutral-600">
                  {profile.bio || "Artista da comunidade AWAW."}
                </p>
                {profile.website && (
                  <a
                    href={profile.website}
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
                  to={`/${profile.id}/marketplace`}
                  className="inline-flex items-center gap-2 rounded-full bg-purple-600 px-4 py-2 text-sm font-bold text-white"
                >
                  <Store size={15} />
                  Marketplace
                </Link>
              </div>
              {profile.artworks.length ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {profile.artworks.map((work) => (
                    <article
                      key={work.id}
                      className="overflow-hidden rounded-2xl border border-neutral-200 bg-white"
                    >
                      {work.image && (
                        <img
                          src={work.image}
                          alt={work.title}
                          className="aspect-[4/3] w-full object-cover"
                        />
                      )}
                      <div className="p-4">
                        <p className="text-xs font-semibold text-purple-700">
                          {work.category}
                        </p>
                        <h3 className="mt-1 font-bold">{work.title}</h3>
                        <p className="mt-2 text-sm text-neutral-600">
                          {work.description}
                        </p>
                        <p className="mt-3 font-bold">
                          {work.price
                            ? `R$ ${work.price.toFixed(2)}`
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
