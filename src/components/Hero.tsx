import { Link } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
export default function Hero() {
  const { isAuthenticated } = useAuth();
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-purple-950 via-purple-800 to-fuchsia-800 text-white">
      <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-widest">
            <Sparkles size={15} /> Arte, comunidade e oportunidade
          </span>
          <h1 className="mt-6 text-5xl font-black leading-[1.04] sm:text-6xl">
            ARTE <span className="text-fuchsia-200">SEM PAREDES.</span>
            <br />
            ONDE SUA PAIXÃO ENCONTRA OPORTUNIDADES
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-purple-100">
            A arte além de limites e padrões. Um espaço digital para valorizar a
            diversidade cultural brasileira, conectar portfólios a empresas e
            fortalecer projetos sociais.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/artists"
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-bold text-purple-800 hover:bg-purple-50"
            >
              Explorar artistas <ArrowRight size={17} />
            </Link>
            {isAuthenticated ? (
              <Link
                to="/feed"
                className="rounded-full border border-white/40 px-6 py-3 font-bold text-white hover:bg-white/10"
              >
                Ir para a comunidade
              </Link>
            ) : (
              <Link
                to="/signup?type=artist"
                className="rounded-full border border-white/40 px-6 py-3 font-bold text-white hover:bg-white/10"
              >
                Criar perfil
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
