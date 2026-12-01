import { useEffect, useState } from "react";
import { carregarCatalogo, CATALOGO_FIXO } from "./catalogo";
import type { Catalogo } from "./catalogo";

// Devolve o catálogo. Começa com os artistas fixos (aparece na hora) e,
// quando a API responde, acrescenta os artistas e obras cadastrados no banco.
export function useCatalogo(): Catalogo & { carregando: boolean } {
  const [catalogo, setCatalogo] = useState<Catalogo>(CATALOGO_FIXO);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let vivo = true;
    carregarCatalogo().then((c) => {
      if (vivo) {
        setCatalogo(c);
        setCarregando(false);
      }
    });
    return () => {
      vivo = false;
    };
  }, []);

  return { ...catalogo, carregando };
}
