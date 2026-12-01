import type { RouteObject } from "react-router-dom";
import MarketplaceGeral from "./MarketplaceGeral";
import ArtistaMarketplace from "./ArtistaMarketplace";
import ProdutoDetalhe from "./ProdutoDetalhe";
import { ARTISTAS_FIXOS } from "./catalogo";

/*
  Todas as rotas do marketplace.
    - Artistas FIXOS (Katz, Mazz): uma rota para cada, gerada a partir de ARTISTAS_FIXOS
      (/katz/marketplace). Rota fixa tem prioridade sobre rota com parâmetro e assim
      não briga com outras como /katz/:obraId.
    - Artistas CADASTRADOS: uma rota só, com o slug na URL (/artista/<slug>/marketplace).
*/
export const rotasMarketplace: RouteObject[] = [
  { path: "/marketplace", element: <MarketplaceGeral /> },
  { path: "/marketplace/:produtoId", element: <ProdutoDetalhe /> },
  { path: "/artista/:slug/marketplace", element: <ArtistaMarketplace /> },
  ...ARTISTAS_FIXOS.flatMap((a): RouteObject[] => [
    { path: `/${a.slug}/marketplace`, element: <ArtistaMarketplace slug={a.slug} /> },
    { path: `/${a.slug}/marketplace/:obraId`, element: <ProdutoDetalhe artistaSlug={a.slug} /> },
  ]),
];
