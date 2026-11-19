import { Component, effect, inject, input, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ItemGaleriaArvore } from '../../../core/utils/arvore-foto.util';
import { ARVORE_FOTO_VIEWER_CONFIG, ArvoreFotoViewerComponent } from './arvore-foto-viewer.component';

/** Foto principal grande + faixa de miniaturas; tocar na principal abre o visualizador em tela cheia. */
@Component({
  selector: 'app-arvore-galeria',
  standalone: true,
  template: `
    @if (itens().length) {
      <button type="button" class="principal" aria-label="Ampliar foto" (click)="abrir()">
        <img [src]="itens()[selecionado()].url" [alt]="itens()[selecionado()].rotulo" />
        <span class="rotulo">{{ itens()[selecionado()].rotulo }}</span>
      </button>

      @if (itens().length > 1) {
        <div class="miniaturas">
          @for (item of itens(); track item.url; let i = $index) {
            <button
              type="button"
              class="miniatura"
              [class.ativa]="i === selecionado()"
              [attr.aria-label]="item.rotulo"
              (click)="selecionado.set(i)"
            >
              <img [src]="item.url" [alt]="item.rotulo" />
              <span>{{ item.rotulo }}</span>
            </button>
          }
        </div>
      }
    }
  `,
  styles: `
    :host {
      display: block;
      margin-bottom: 16px;
    }
    button {
      padding: 0;
      border: none;
      background: none;
      cursor: pointer;
    }
    .principal {
      position: relative;
      display: block;
      width: 100%;
      aspect-ratio: 4 / 3;
      border-radius: 16px;
      overflow: hidden;
      background: #e5e7eb;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
    }
    .rotulo {
      position: absolute;
      left: 8px;
      bottom: 8px;
      background: rgba(0, 0, 0, 0.6);
      color: #fff;
      font-size: 0.8rem;
      padding: 3px 10px;
      border-radius: 999px;
    }
    .miniaturas {
      display: flex;
      gap: 8px;
      margin-top: 8px;
      overflow-x: auto;
      padding-bottom: 4px;
    }
    .miniatura {
      flex: 0 0 84px;
      text-align: center;
      border-radius: 12px;
      border: 2px solid transparent;
      overflow: hidden;

      img {
        width: 100%;
        height: 64px;
        object-fit: cover;
        display: block;
      }
      span {
        display: block;
        font-size: 0.65rem;
        color: #6b7280;
        padding: 2px 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      &.ativa {
        border-color: #1e3a8a;
      }
    }
  `,
})
export class ArvoreGaleriaComponent {
  private readonly dialog = inject(MatDialog);

  readonly itens = input.required<ItemGaleriaArvore[]>();
  protected readonly selecionado = signal(0);

  constructor() {
    // Se a lista encolher (ex.: foto trocada), mantém o índice válido.
    effect(() => {
      const total = this.itens().length;
      if (this.selecionado() >= total) {
        this.selecionado.set(Math.max(total - 1, 0));
      }
    });
  }

  protected abrir(): void {
    this.dialog.open(ArvoreFotoViewerComponent, {
      ...ARVORE_FOTO_VIEWER_CONFIG,
      data: { itens: this.itens(), indice: this.selecionado() },
    });
  }
}
