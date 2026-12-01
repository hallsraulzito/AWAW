
import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Camera, Plus, Trash2, UserRound, Store } from "lucide-react";
import { upload } from "@vercel/blob/client";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/hooks/useAuth";
import { api, getToken } from "@/lib/api";
import {
  buscarPerfilArtista,
  obterPerfilArtistaLocal,
  salvarPerfilArtistaLocal,
} from "@/lib/artistProfiles";
import type { PerfilArtista, ObraArtista } from "@/lib/artistProfiles";

const API_BASE = import.meta.env.VITE_API_URL || "";

type DadosPerfil = {
  biografia: string;
  foto: string;
  categoria: string;
  cidade: string;
  website: string;
  obras: ObraArtista[];
};

const dadosVazios: DadosPerfil = {
  biografia: "",
  foto: "",
  categoria: "",
  cidade: "",
  website: "",
  obras: [],
};

type NovaObra = {
  titulo: string;
  descricao: string;
  imagem: string;
  preco: string;
  categoria: string;
};

const novaObraVazia: NovaObra = {
  titulo: "",
  descricao: "",
  imagem: "",
  preco: "",
  categoria: "",
};

type RespostaPortfolio = {
  artista: string;
  titulo: string;
  trabalhos: {
    _id: string;
    titulo: string;
    descricao?: string;
    imagem?: string;
    tipoTrabalho?: string;
    preco?: number | null;
  }[];
};

export default function Profile() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [dados, setDados] = useState<DadosPerfil>(dadosVazios);
  const [obra, setObra] = useState<NovaObra>(novaObraVazia);
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [salvandoObra, setSalvandoObra] = useState(false);

  const usuarioArtista = user?.role === "ARTIST";

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }

    const usuarioAtual = user;
    let ativo = true;

    async function carregarPerfil() {
      if (usuarioArtista) {
        const perfilLocal = obterPerfilArtistaLocal(usuarioAtual.id);

        if (perfilLocal && ativo) {
          setDados({
            biografia: perfilLocal.biografia,
            foto: perfilLocal.foto,
            categoria: perfilLocal.categoria,
            cidade: perfilLocal.cidade,
            website: perfilLocal.website || "",
            obras: perfilLocal.obras || [],
          });
        }

        try {
          const perfil = await buscarPerfilArtista(usuarioAtual.id);

          if (!ativo) return;

          setDados({
            biografia: perfil.biografia,
            foto: perfil.foto,
            categoria: perfil.categoria,
            cidade: perfil.cidade,
            website: perfil.website || "",
            obras: perfil.obras || [],
          });

          salvarPerfilArtistaLocal(perfil);
        } catch {
          if (!ativo) return;

          if (!perfilLocal) {
            setErro(
              "Não foi possível carregar o perfil do servidor. Você pode preencher os dados e tentar salvar novamente.",
            );
          }
        }

        return;
      }

      try {
        const perfilSalvo = localStorage.getItem(
          `awaw_profile_${usuarioAtual.id}`,
        );

        if (perfilSalvo && ativo) {
          setDados({
            ...dadosVazios,
            ...JSON.parse(perfilSalvo),
          });
        }
      } catch {
        if (ativo) {
          setErro("Não foi possível carregar os dados do perfil.");
        }
      }
    }

    carregarPerfil();

    return () => {
      ativo = false;
    };
  }, [user, navigate, usuarioArtista]);

  if (!user) return null;

  const usuarioAtual = user;

  function atualizarCampo(campo: keyof DadosPerfil, valor: string) {
    setDados((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));
  }

  // Envia imagens diretamente para o Vercel Blob.
  async function lerImagem(
    evento: ChangeEvent<HTMLInputElement>,
    aoLer: (imagem: string) => void,
  ) {
    const input = evento.currentTarget;
    const arquivo = input.files?.[0];

    if (!arquivo) return;

    const tiposPermitidos = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ];

    if (!tiposPermitidos.includes(arquivo.type)) {
      setErro("Formato inválido. Utilize JPEG, PNG, WEBP ou GIF.");
      input.value = "";
      return;
    }

    if (arquivo.size > 8 * 1024 * 1024) {
      setErro("A imagem deve ter no máximo 8 MB.");
      input.value = "";
      return;
    }

    setErro("");
    setMensagem("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Sua sessão expirou. Entre novamente.");
      }

      const extensao = arquivo.name.split(".").pop() || "jpg";

      const resultado = await upload(
        `artistas/${usuarioAtual.id}/${Date.now()}.${extensao}`,
        arquivo,
        {
          access: "public",
          handleUploadUrl: `${API_BASE.replace(/\/+$/, "")}/api/upload`,
          contentType: arquivo.type,
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      aoLer(resultado.url);
      setMensagem("Imagem enviada com sucesso!");
    } catch (erroApi) {
      setErro(
        erroApi instanceof Error
          ? erroApi.message
          : "Não foi possível enviar a imagem.",
      );
    } finally {
      input.value = "";
    }
  }

  function montarPerfilLocal(): PerfilArtista {
    return {
      id: usuarioAtual.id,
      nome: usuarioAtual.name,
      biografia: dados.biografia,
      foto: dados.foto,
      categoria: dados.categoria,
      cidade: dados.cidade,
      website: dados.website,
      obras: dados.obras,
    };
  }

  async function salvarPerfil(evento: FormEvent) {
    evento.preventDefault();

    setSalvando(true);
    setMensagem("");
    setErro("");

    try {
      if (usuarioArtista) {
        await api("/api/artistas/me", {
          method: "PUT",
          corpo: {
            nomeArtistico: usuarioAtual.name,
            biografia: dados.biografia,
            fotoPerfil: dados.foto,
            categoriaArtistica: dados.categoria,
            cidade: dados.cidade,
            website: dados.website,
          },
        });

        salvarPerfilArtistaLocal(montarPerfilLocal());

        setMensagem("Perfil atualizado no servidor.");
      } else {
        localStorage.setItem(
          `awaw_profile_${usuarioAtual.id}`,
          JSON.stringify(dados),
        );

        setMensagem("Perfil guardado neste navegador.");
      }
    } catch (erroApi) {
      if (usuarioArtista) {
        setErro(
          erroApi instanceof Error
            ? erroApi.message
            : "Não foi possível sincronizar com o servidor.",
        );
      } else {
        setErro(
          erroApi instanceof Error
            ? erroApi.message
            : "Não foi possível salvar o perfil.",
        );
      }
    } finally {
      setSalvando(false);
    }
  }

  // Salva a obra no MongoDB.
  async function adicionarObra(evento: FormEvent) {
    evento.preventDefault();

    if (!obra.titulo.trim()) {
      setErro("O título da obra é obrigatório.");
      return;
    }

    setSalvandoObra(true);
    setErro("");
    setMensagem("");

    try {
      const resposta = await api<RespostaPortfolio>(
        "/api/artistas/me/obras",
        {
          method: "POST",
          corpo: {
            titulo: obra.titulo.trim(),
            descricao: obra.descricao,
            imagem: obra.imagem,
            tipoTrabalho:
              obra.categoria.trim() || dados.categoria || "Arte",
            preco:
              obra.preco.trim() === "" ? null : Number(obra.preco),
          },
        },
      );

      const trabalhoSalvo =
        resposta.trabalhos?.[resposta.trabalhos.length - 1];

      if (!trabalhoSalvo) {
        throw new Error("O servidor não retornou a obra salva.");
      }

      const obraSalva: ObraArtista = {
        id: trabalhoSalvo._id,
        titulo: trabalhoSalvo.titulo,
        descricao: trabalhoSalvo.descricao || "",
        imagem: trabalhoSalvo.imagem || "",
        preco: trabalhoSalvo.preco ?? 0,
        categoria: trabalhoSalvo.tipoTrabalho || "",
      };

      setDados((anterior) => {
        const atualizado = {
          ...anterior,
          obras: [...anterior.obras, obraSalva],
        };

        salvarPerfilArtistaLocal({
          ...montarPerfilLocal(),
          obras: atualizado.obras,
        });

        return atualizado;
      });

      setObra(novaObraVazia);
      setMensagem("Obra salva no portfólio com sucesso!");
    } catch (erroApi) {
      setErro(
        erroApi instanceof Error
          ? erroApi.message
          : "Não foi possível salvar a obra no servidor.",
      );
    } finally {
      setSalvandoObra(false);
    }
  }

  function removerObra(id: string) {
    setDados((anterior) => ({
      ...anterior,
      obras: anterior.obras.filter((item) => item.id !== id),
    }));
  }

  function guardarObrasLocalmente() {
    salvarPerfilArtistaLocal(montarPerfilLocal());

    setMensagem(
      "Cópia local das obras atualizada. Isso não altera as obras salvas no servidor.",
    );
    setErro("");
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
            Perfil {usuarioArtista ? "de artista" : "pessoal"}
          </h1>

          <p className="mt-2 text-neutral-600">
            Adiciona uma apresentação e uma foto. O perfil de artista pode ser
            descoberto na área de artistas.
          </p>
        </header>

        <form
          onSubmit={salvarPerfil}
          className="space-y-6 rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8"
        >
          <section className="flex flex-col items-center gap-5 sm:flex-row">
            <div className="relative grid h-28 w-28 shrink-0 place-items-center overflow-hidden rounded-full bg-purple-50 text-purple-500">
              {dados.foto ? (
                <img
                  src={dados.foto}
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
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(evento) =>
                    lerImagem(evento, (valor) =>
                      atualizarCampo("foto", valor),
                    )
                  }
                />
              </label>
            </div>

            <div className="flex-1">
              <label className="mb-2 block text-sm font-semibold">
                Foto de perfil
              </label>

              <input
                value={dados.foto.startsWith("data:") ? "" : dados.foto}
                onChange={(evento) =>
                  atualizarCampo("foto", evento.target.value)
                }
                placeholder="Ou cola o URL da imagem"
                className="w-full rounded-xl border border-neutral-300 px-4 py-3"
              />

              <p className="mt-2 text-xs text-neutral-500">
                Imagens JPEG, PNG, WEBP ou GIF de até 8 MB. Os arquivos
                selecionados são enviados ao Vercel Blob.
              </p>
            </div>
          </section>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-semibold">
              Nome público
              <input
                value={usuarioAtual.name}
                readOnly
                className="mt-2 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-neutral-500"
              />
            </label>

            <label className="text-sm font-semibold">
              Categoria
              {usuarioArtista && (
                <input
                  value={dados.categoria}
                  onChange={(evento) =>
                    atualizarCampo("categoria", evento.target.value)
                  }
                  placeholder="Ex.: Ilustração"
                  className="mt-2 w-full rounded-xl border border-neutral-300 px-4 py-3"
                />
              )}
              {!usuarioArtista && (
                <span className="mt-2 block rounded-xl bg-neutral-50 px-4 py-3 font-normal text-neutral-500">
                  Conta não artista
                </span>
              )}
            </label>

            <label className="text-sm font-semibold">
              Cidade
              <input
                value={dados.cidade}
                onChange={(evento) =>
                  atualizarCampo("cidade", evento.target.value)
                }
                placeholder="Cidade, país"
                className="mt-2 w-full rounded-xl border border-neutral-300 px-4 py-3"
              />
            </label>

            <label className="text-sm font-semibold">
              Portfólio / site
              <input
                type="url"
                value={dados.website}
                onChange={(evento) =>
                  atualizarCampo("website", evento.target.value)
                }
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
              value={dados.biografia}
              onChange={(evento) =>
                atualizarCampo("biografia", evento.target.value)
              }
              placeholder="Conta-nos quem és e o que crias…"
              className="mt-2 w-full resize-y rounded-xl border border-neutral-300 px-4 py-3"
            />
            <span className="text-xs font-normal text-neutral-400">
              {dados.biografia.length}/600
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={salvando}
              className="rounded-full bg-purple-600 px-6 py-3 font-bold text-white hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {salvando ? "Salvando..." : "Guardar perfil"}
            </button>

            {usuarioArtista && (
              <Link
                to="/artists"
                className="text-sm font-semibold text-purple-700 hover:underline"
              >
                Ver área de artistas
              </Link>
            )}
          </div>

          {mensagem && (
            <p role="status" className="text-sm font-medium text-emerald-700">
              {mensagem}
            </p>
          )}

          {erro && (
            <p role="alert" className="text-sm font-medium text-red-600">
              {erro}
            </p>
          )}
        </form>

        {usuarioArtista && (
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

            <form
              onSubmit={adicionarObra}
              className="grid gap-4 sm:grid-cols-2"
            >
              <input
                required
                value={obra.titulo}
                onChange={(evento) =>
                  setObra({
                    ...obra,
                    titulo: evento.target.value,
                  })
                }
                placeholder="Título da obra"
                className="rounded-xl border border-neutral-300 px-4 py-3"
              />

              <input
                value={obra.categoria}
                onChange={(evento) =>
                  setObra({
                    ...obra,
                    categoria: evento.target.value,
                  })
                }
                placeholder="Categoria"
                className="rounded-xl border border-neutral-300 px-4 py-3"
              />

              <textarea
                value={obra.descricao}
                onChange={(evento) =>
                  setObra({
                    ...obra,
                    descricao: evento.target.value,
                  })
                }
                placeholder="Descrição"
                rows={3}
                className="rounded-xl border border-neutral-300 px-4 py-3 sm:col-span-2"
              />

              <div className="flex items-center gap-3">
                <label className="cursor-pointer rounded-xl border border-neutral-300 px-4 py-3 text-sm">
                  {obra.imagem ? "Imagem selecionada" : "Escolher imagem"}

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={(evento) =>
                      lerImagem(evento, (imagem) =>
                        setObra((anterior) => ({
                          ...anterior,
                          imagem,
                        })),
                      )
                    }
                  />
                </label>

                <input
                  type="url"
                  value={obra.imagem.startsWith("data:") ? "" : obra.imagem}
                  onChange={(evento) =>
                    setObra({
                      ...obra,
                      imagem: evento.target.value,
                    })
                  }
                  placeholder="Ou URL da imagem"
                  className="min-w-0 flex-1 rounded-xl border border-neutral-300 px-4 py-3"
                />
              </div>

              <input
                type="number"
                min="0"
                step="0.01"
                value={obra.preco}
                onChange={(evento) =>
                  setObra({
                    ...obra,
                    preco: evento.target.value,
                  })
                }
                placeholder="Preço em R$ (opcional)"
                className="rounded-xl border border-neutral-300 px-4 py-3"
              />

              <button
                type="submit"
                disabled={salvandoObra}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-neutral-900 px-5 py-3 font-bold text-white hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2"
              >
                <Plus size={17} />
                {salvandoObra ? "Salvando obra..." : "Adicionar obra"}
              </button>
            </form>

            {dados.obras.length > 0 && (
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {dados.obras.map((item) => (
                  <article
                    key={item.id}
                    className="flex gap-4 rounded-2xl border border-neutral-200 p-3"
                  >
                    {item.imagem && (
                      <img
                        src={item.imagem}
                        alt=""
                        className="h-20 w-20 rounded-xl object-cover"
                      />
                    )}

                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold">{item.titulo}</h3>

                      <p className="line-clamp-2 text-sm text-neutral-500">
                        {item.descricao}
                      </p>

                      <p className="mt-1 text-xs text-purple-700">
                        {item.preco
                          ? `R$ ${item.preco.toFixed(2)}`
                          : "Sem preço indicado"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removerObra(item.id)}
                      aria-label={`Remover ${item.titulo}`}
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
              onClick={guardarObrasLocalmente}
              className="mt-5 rounded-full border border-purple-200 px-5 py-2.5 text-sm font-bold text-purple-700 hover:bg-purple-50"
            >
              Guardar cópia local das obras
            </button>

            <p className="mt-3 text-xs text-neutral-500">
              O cadastro das novas obras é salvo no servidor. A remoção
              definitiva das obras ainda precisa ser integrada ao backend.
            </p>
          </section>
        )}
      </main>
    </div>
  );
}
