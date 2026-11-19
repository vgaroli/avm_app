import { Arvore, FotoArvore, SituacaoArvore, TIPO_FOTO_ARVORE_LABEL } from '../models/arvore.model';

/** Lista de fotos, normalizando docs legados (fotoUrl único) para o novo formato. */
export function obterFotosArvore(arvore: Arvore): FotoArvore[] {
  if (arvore.fotos?.length) {
    return arvore.fotos;
  }
  return arvore.fotoUrl ? [{ url: arvore.fotoUrl, tipo: 'inteira' }] : [];
}

/** Foto de capa (grid/mapa/popup): a primeira do tipo 'inteira', senão a primeira disponível. */
export function obterFotoPrincipal(arvore: Arvore): string | null {
  const fotos = obterFotosArvore(arvore);
  return fotos.find((foto) => foto.tipo === 'inteira')?.url ?? fotos[0]?.url ?? null;
}

export interface ItemGaleriaArvore {
  url: string;
  rotulo: string;
}

export const ROTULO_FOTO_BASE = 'Base da árvore';

/** Itens da galeria: fotos de `fotos[]` (ou `fotosOverride`, ex.: reclassificadas na moderação) + foto da base. */
export function montarItensGaleria(arvore: Arvore, fotosOverride?: FotoArvore[]): ItemGaleriaArvore[] {
  const itens: ItemGaleriaArvore[] = (fotosOverride ?? obterFotosArvore(arvore)).map((foto) => ({
    url: foto.url,
    rotulo: TIPO_FOTO_ARVORE_LABEL[foto.tipo],
  }));
  if (arvore.fotoBaseUrl) {
    itens.push({ url: arvore.fotoBaseUrl, rotulo: ROTULO_FOTO_BASE });
  }
  return itens;
}

/** Situação normalizada: docs anteriores ao monitoramento não têm o campo e são tratados como 'ativa'. */
export function obterSituacaoArvore(arvore: Arvore): SituacaoArvore {
  return arvore.situacao ?? 'ativa';
}
