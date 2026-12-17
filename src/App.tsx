
import type { RouteObject } from "react-router-dom";
import { useRoutes } from "react-router-dom";

import Home from "@/pages/Home";
import Artists from "@/pages/Artists";
import About from "@/pages/About";
import SignUp from "@/pages/SingUp";

import Feed from "@/pages/Feed";
import Login from "@/pages/Login";
import { rotasMarketplace } from "@/marketplace/rotas";
import Perfil from "@/pages/Perfil";
import ArtistaPublico from "@/pages/ArtistaPublico";
import PublicArtist from "@/pages/PublicArtist";
import Contratar from "@/pages/Contratar";
import Contratacoes from "@/pages/Contratacoes";
import ContratacaoDetalhe from "@/pages/ContratacaoDetalhe";

// Used in @/prerender.tsx
export const routes: RouteObject[] = [
  { path: "/", element: <Home /> },
  { path: "/artists", element: <Artists /> },
  { path: "/about", element: <About /> },
  { path: "/signup", element: <SignUp /> },
  { path: "/login", element: <Login /> },
  { path: "/perfil", element: <Perfil /> },
  { path: "/artista/:slug", element: <ArtistaPublico /> },
  // Rotas do fluxo de contratação.
  { path: "/artist/:id", element: <PublicArtist /> },
  { path: "/artist/:id/contratar", element: <Contratar /> },
  { path: "/contratacoes", element: <Contratacoes /> },
  { path: "/contratacoes/:id", element: <ContratacaoDetalhe /> },
  { path: "/feed", element: <Feed /> },

  // Marketplace geral e marketplaces individuais.
  ...rotasMarketplace,


];

function App() {
  return useRoutes(routes);
}

export default App;
