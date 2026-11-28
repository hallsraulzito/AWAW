import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Camera, Plus, Trash2, UserRound, Store } from "lucide-react";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/hooks/useAuth";
import { getArtistProfile, saveArtistProfile } from "@/lib/artistProfiles";
import type { ArtistArtwork } from "@/lib/artistProfiles";

type ProfileData = {
  bio: string;
  photo: string;
  category: string;
  city: string;
  website: string;
  artworks: ArtistArtwork[];
};
const empty: ProfileData = {
  bio: "",
  photo: "",
  category: "",
  city: "",
  website: "",
  artworks: [],
};
export default function Profile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<ProfileData>(empty);
  const [saved, setSaved] = useState(false);
  const [artwork, setArtwork] = useState({
    title: "",
    description: "",
    image: "",
    price: "",
    category: "",
  });
  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    const stored = getArtistProfile(user.id);
    if (stored)
      setData({
        bio: stored.bio,
        photo: stored.photo,
        category: stored.category,
        city: stored.city,
        website: stored.website || "",
        artworks: stored.artworks || [],
      });
  }, [user, navigate]);
  if (!user) return null;
  const currentUser = user;
  const isArtist = currentUser.role === "ARTIST";
  const update = (field: keyof ProfileData, value: string) =>
    setData((prev) => ({ ...prev, [field]: value }));
  const readImage = (
    e: ChangeEvent<HTMLInputElement>,
    cb: (image: string) => void,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    if (file.size > 12 * 1024 * 1024) {
      window.alert("A imagem deve ter menos de 12 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const scale = Math.min(1, 1400 / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        canvas
          .getContext("2d")
          ?.drawImage(image, 0, 0, canvas.width, canvas.height);
        cb(canvas.toDataURL("image/jpeg", 0.82));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };
  function save(e: FormEvent) {
    e.preventDefault();
    if (isArtist)
      saveArtistProfile({
        id: currentUser.id,
        name: currentUser.name,
        ...data,
      });
    else
      localStorage.setItem(
        `awaw_profile_${currentUser.id}`,
        JSON.stringify(data),
      );
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2600);
  }
  function addArtwork(e: FormEvent) {
    e.preventDefault();
    if (!artwork.title.trim()) return;
    setData((prev) => ({
      ...prev,
      artworks: [
        ...prev.artworks,
        {
          id: crypto.randomUUID(),
          title: artwork.title,
          description: artwork.description,
          image: artwork.image,
          price: Number(artwork.price) || 0,
          category: artwork.category || data.category || "Arte",
        },
      ],
    }));
    setArtwork({
      title: "",
      description: "",
      image: "",
      price: "",
      category: "",
    });
  }
  return (
    <div className="min-h-screen bg-neutral-50">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-10">
        <header className="mb-8">
          <p className="text-sm font-bold uppercase tracking-widest text-purple-600">
            A minha conta
          </p>
          <h1 className="mt-2 text-3xl font-black text-neutral-900">
            Perfil {isArtist ? "de artista" : "pessoal"}
          </h1>
          <p className="mt-2 text-neutral-600">
            Adiciona uma apresentação e uma foto. O perfil de artista pode ser
            descoberto na área de artistas.
          </p>
        </header>
        <form
          onSubmit={save}
          className="space-y-6 rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8"
        >
          <section className="flex flex-col items-center gap-5 sm:flex-row">
            <div className="relative grid h-28 w-28 shrink-0 place-items-center overflow-hidden rounded-full bg-purple-50 text-purple-500">
              {data.photo ? (
                <img
                  src={data.photo}
                  alt="Pré-visualização do perfil"
                  className="h-full w-full object-cover"
                />
              ) : (
                <UserRound className="h-12 w-12" />
              )}
              <label
                className="absolute bottom-0 right-0 cursor-pointer rounded-full bg-purple-600 p-2 text-white"
                aria-label="Escolher foto"
              >
                <Camera size={16} />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    readImage(e, (value) => update("photo", value))
                  }
                />
              </label>
            </div>
            <div className="flex-1">
              <label className="mb-2 block text-sm font-semibold">
                Foto de perfil
              </label>
              <input
                value={data.photo.startsWith("data:") ? "" : data.photo}
                onChange={(e) => update("photo", e.target.value)}
                placeholder="Ou cola o URL da imagem"
                className="w-full rounded-xl border border-neutral-300 px-4 py-3"
              />
              <p className="mt-2 text-xs text-neutral-500">
                Ficheiros selecionados ficam guardados neste navegador. Para
                publicação duradoura, configura armazenamento no servidor.
              </p>
            </div>
          </section>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-semibold">
              Nome público
              <input
                value={currentUser.name}
                readOnly
                className="mt-2 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-neutral-500"
              />
            </label>
            <label className="text-sm font-semibold">
              Categoria
              {isArtist && (
                <input
                  value={data.category}
                  onChange={(e) => update("category", e.target.value)}
                  placeholder="Ex.: Ilustração"
                  className="mt-2 w-full rounded-xl border border-neutral-300 px-4 py-3"
                />
              )}
              {!isArtist && (
                <span className="mt-2 block rounded-xl bg-neutral-50 px-4 py-3 font-normal text-neutral-500">
                  Conta não artista
                </span>
              )}
            </label>
            <label className="text-sm font-semibold">
              Cidade
              <input
                value={data.city}
                onChange={(e) => update("city", e.target.value)}
                placeholder="Cidade, país"
                className="mt-2 w-full rounded-xl border border-neutral-300 px-4 py-3"
              />
            </label>
            <label className="text-sm font-semibold">
              Portfólio / site
              <input
                type="url"
                value={data.website}
                onChange={(e) => update("website", e.target.value)}
                placeholder="https://"
                className="mt-2 w-full rounded-xl border border-neutral-300 px-4 py-3"
              />
            </label>
          </div>
          <label className="block text-sm font-semibold">
            Bio
            <textarea
              rows={5}
              maxLength={600}
              value={data.bio}
              onChange={(e) => update("bio", e.target.value)}
              placeholder="Conta-nos quem és e o que crias…"
              className="mt-2 w-full resize-y rounded-xl border border-neutral-300 px-4 py-3"
            />
            <span className="text-xs font-normal text-neutral-400">
              {data.bio.length}/600
            </span>
          </label>
          <div className="flex flex-wrap items-center gap-4">
            <button className="rounded-full bg-purple-600 px-6 py-3 font-bold text-white hover:bg-purple-700">
              Guardar perfil
            </button>
            {saved && (
              <span
                role="status"
                className="text-sm font-medium text-emerald-700"
              >
                Perfil guardado.
              </span>
            )}
            {isArtist && (
              <Link
                to="/artists"
                className="text-sm font-semibold text-purple-700 hover:underline"
              >
                Ver área de artistas
              </Link>
            )}
          </div>
        </form>
        {isArtist && (
          <section className="mt-8 rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-6 flex items-center gap-3">
              <Store className="text-purple-600" />
              <div>
                <h2 className="text-xl font-bold">As minhas obras</h2>
                <p className="text-sm text-neutral-500">
                  Adiciona obras autorais ao marketplace.
                </p>
              </div>
            </div>
            <form onSubmit={addArtwork} className="grid gap-4 sm:grid-cols-2">
              <input
                required
                value={artwork.title}
                onChange={(e) =>
                  setArtwork({ ...artwork, title: e.target.value })
                }
                placeholder="Título da obra"
                className="rounded-xl border border-neutral-300 px-4 py-3"
              />
              <input
                value={artwork.category}
                onChange={(e) =>
                  setArtwork({ ...artwork, category: e.target.value })
                }
                placeholder="Categoria"
                className="rounded-xl border border-neutral-300 px-4 py-3"
              />
              <textarea
                value={artwork.description}
                onChange={(e) =>
                  setArtwork({ ...artwork, description: e.target.value })
                }
                placeholder="Descrição"
                rows={3}
                className="rounded-xl border border-neutral-300 px-4 py-3 sm:col-span-2"
              />
              <div className="flex items-center gap-3">
                <label className="cursor-pointer rounded-xl border border-neutral-300 px-4 py-3 text-sm">
                  {artwork.image ? "Imagem selecionada" : "Escolher imagem"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      readImage(e, (image) =>
                        setArtwork((prev) => ({ ...prev, image })),
                      )
                    }
                  />
                </label>
                <input
                  type="url"
                  value={artwork.image.startsWith("data:") ? "" : artwork.image}
                  onChange={(e) =>
                    setArtwork({ ...artwork, image: e.target.value })
                  }
                  placeholder="ou URL da imagem"
                  className="min-w-0 flex-1 rounded-xl border border-neutral-300 px-4 py-3"
                />
              </div>
              <input
                type="number"
                min="0"
                step="0.01"
                value={artwork.price}
                onChange={(e) =>
                  setArtwork({ ...artwork, price: e.target.value })
                }
                placeholder="Preço em R$ (opcional)"
                className="rounded-xl border border-neutral-300 px-4 py-3"
              />
              <button className="inline-flex items-center justify-center gap-2 rounded-full bg-neutral-900 px-5 py-3 font-bold text-white hover:bg-neutral-700 sm:col-span-2">
                <Plus size={17} />
                Adicionar obra
              </button>
            </form>
            {data.artworks.length > 0 && (
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {data.artworks.map((item) => (
                  <article
                    key={item.id}
                    className="flex gap-4 rounded-2xl border border-neutral-200 p-3"
                  >
                    {item.image && (
                      <img
                        src={item.image}
                        alt=""
                        className="h-20 w-20 rounded-xl object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold">{item.title}</h3>
                      <p className="line-clamp-2 text-sm text-neutral-500">
                        {item.description}
                      </p>
                      <p className="mt-1 text-xs text-purple-700">
                        {item.price
                          ? `R$ ${item.price.toFixed(2)}`
                          : "Sem preço indicado"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setData((prev) => ({
                          ...prev,
                          artworks: prev.artworks.filter(
                            (a) => a.id !== item.id,
                          ),
                        }))
                      }
                      aria-label={`Remover ${item.title}`}
                      className="self-start p-2 text-neutral-400 hover:text-red-600"
                    >
                      <Trash2 size={17} />
                    </button>
                  </article>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                saveArtistProfile({
                  id: currentUser.id,
                  name: currentUser.name,
                  ...data,
                });
                setSaved(true);
              }}
              className="mt-5 rounded-full border border-purple-200 px-5 py-2.5 text-sm font-bold text-purple-700 hover:bg-purple-50"
            >
              Guardar obras no marketplace
            </button>
          </section>
        )}
      </main>
    </div>
  );
}
