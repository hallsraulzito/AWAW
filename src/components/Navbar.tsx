import { useState } from "react"
import { Link } from "react-router-dom"
import { Menu, X, UserPlus } from "lucide-react"
import { useAuth } from "@/hooks/useAuth"
import Avatar from "@/components/feed/Avatar"
import TagConta, { tipoDoRole } from "@/components/TagConta"
import ThemeToggle from "@/components/ThemeToggle"

function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { isAuthenticated, user, logout } = useAuth()

  return (
    <nav className="sticky top-0 z-50 w-full bg-white/90 backdrop-blur-md border-b border-neutral-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Logo */}
          <div className="flex-shrink-0">
            <Link to="/" className="text-3xl font-black text-purple-600 hover:text-purple-700 tracking-tight transition-colors">
              AWAW
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            <Link to="/" className="text-neutral-700 hover:text-purple-600 font-medium text-sm transition-colors">
              Início
            </Link>
            <Link to="/artists" className="text-neutral-700 hover:text-purple-600 font-medium text-sm transition-colors">
              Artistas
            </Link>
            <Link to="/marketplace" className="text-neutral-700 hover:text-purple-600 font-medium text-sm transition-colors">
              Marketplace
            </Link>
            <Link to="/feed" className="text-neutral-700 hover:text-purple-600 font-medium text-sm transition-colors">
              Comunidade
            </Link>
            <Link to="/companies" className="text-neutral-700 hover:text-purple-600 font-medium text-sm transition-colors">
              Empresas
            </Link>
            <Link to="/social-projects" className="text-neutral-700 hover:text-purple-600 font-medium text-sm transition-colors">
              Projetos Sociais
            </Link>
            <Link to="/about" className="text-neutral-700 hover:text-purple-600 font-medium text-sm transition-colors">
              Sobre Nós
            </Link>
            {isAuthenticated && (
              <Link to="/contratacoes" className="text-neutral-700 hover:text-purple-600 font-medium text-sm transition-colors">
                Contratações
              </Link>
            )}
          </div>

          {/* CTA Button */}
          <div className="hidden md:flex items-center gap-3">
            <ThemeToggle className="h-10 w-10 rounded-full text-neutral-700 hover:bg-neutral-100" />
            {!isAuthenticated && (
              <Link to="/login" className="text-sm font-semibold text-neutral-700 hover:text-purple-600 transition-colors px-2">
                Entrar
              </Link>
            )}
            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                <Link
                  to="/perfil"
                  title="Meu perfil"
                  className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-4 transition-colors hover:bg-neutral-100"
                >
                  <Avatar nome={user?.name ?? ""} foto={user?.foto} tamanho={36} />
                  <span className="leading-tight">
                    <span className="block max-w-[140px] truncate text-sm font-bold text-neutral-900">{user?.name}</span>
                    <TagConta tipo={tipoDoRole(user?.role)} pequena />
                  </span>
                </Link>
                <button
                  onClick={logout}
                  className="text-xs font-semibold text-neutral-500 hover:text-red-600 transition-colors px-2 py-1"
                >
                  Sair
                </button>
              </div>
            ) : (
              <Link 
                to="/signup?type=artist"
                className="px-6 py-2.5 bg-[#8b5cf6] hover:bg-[#7c3aed] text-white font-bold text-xs uppercase tracking-wider rounded-full shadow-md hover:shadow-lg transition-all flex items-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Comece Agora
              </Link>
            )}
          </div>

          {/* Mobile: tema + botão do menu */}
          <div className="md:hidden flex items-center gap-1">
            <ThemeToggle className="h-10 w-10 rounded-xl text-neutral-700 hover:bg-neutral-100" />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? "Fechar menu" : "Abrir menu"}
              className="p-2 rounded-xl text-neutral-700 hover:bg-neutral-100 transition-colors"
            >
              {mobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-t border-neutral-100 px-6 py-6 space-y-4 shadow-lg">
          <Link to="/" className="block text-neutral-700 font-medium py-1.5" onClick={() => setMobileMenuOpen(false)}>Início</Link>
          <Link to="/artists" className="block text-neutral-700 font-medium py-1.5" onClick={() => setMobileMenuOpen(false)}>Artistas</Link>
          <Link to="/marketplace" className="block text-neutral-700 font-medium py-1.5" onClick={() => setMobileMenuOpen(false)}>Marketplace</Link>
          <Link to="/feed" className="block text-neutral-700 font-medium py-1.5" onClick={() => setMobileMenuOpen(false)}>Comunidade</Link>
          <Link to="/companies" className="block text-neutral-700 font-medium py-1.5" onClick={() => setMobileMenuOpen(false)}>Empresas</Link>
          <Link to="/social-projects" className="block text-neutral-700 font-medium py-1.5" onClick={() => setMobileMenuOpen(false)}>Projetos Sociais</Link>
          <Link to="/about" className="block text-neutral-700 font-medium py-1.5" onClick={() => setMobileMenuOpen(false)}>Sobre Nós</Link>
          
          {!isAuthenticated && (
            <Link to="/login" className="block text-neutral-700 font-medium py-1.5" onClick={() => setMobileMenuOpen(false)}>Entrar</Link>
          )}

          <div className="pt-2">
            <Link 
              to={isAuthenticated ? "/perfil" : "/signup?type=artist"}
              className="block w-full py-3 bg-purple-600 text-white font-bold text-center text-sm rounded-full"
              onClick={() => setMobileMenuOpen(false)}
            >
              {isAuthenticated ? "MEU PERFIL" : "COMECE AGORA"}
            </Link>
          </div>
        </div>
      )}
    </nav>
  )
}

export default Navbar