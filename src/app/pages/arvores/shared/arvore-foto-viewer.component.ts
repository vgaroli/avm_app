import { Component, HostListener, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { ItemGaleriaArvore } from '../../../core/utils/arvore-foto.util';

export interface ArvoreFotoViewerData {
  itens: ItemGaleriaArvore[];
  indice: number;
}

const LIMITE_SWIPE_PX = 50;

/** Visualizador em tela cheia (abrir via MatDialog com `ARVORE_FOTO_VIEWER_CONFIG`). Esc fecha (padrão do MatDialog). */
@Component({
  selector: 'app-arvore-foto-viewer',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <div class="viewer" (touchstart)="aoIniciarToque($event)" (touchend)="aoFinalizarToque($event)">
      <button type="button" class="fechar" aria-label="Fechar" (click)="fechar()">
        <mat-icon>close</mat-icon>
      </button>

      <div class="topo">
        <span class="rotulo">{{ itemAtual().rotulo }}</span>
        <span class="contador">{{ indice() + 1 }} / {{ data.itens.length }}</span>
      </div>

      <div class="palco">
        <img [src]="itemAtual().url" [alt]="itemAtual().rotulo" />
      </div>

      @if (data.itens.length > 1) {
        <button type="button" class="nav anterior" aria-label="Foto anterior" (click)="anterior()">
          <mat-icon>chevron_left</mat-icon>
        </button>
        <button type="button" class="nav proximo" aria-label="Próxima foto" (click)="proximo()">
          <mat-icon>chevron_right</mat-icon>
        </button>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
      height: 100%;
    }
    .viewer {
      position: relative;
      width: 100%;
      height: 100%;
      background: #000;
      color: #fff;
      display: flex;
      flex-direction: column;
    }
    .palco {
      flex: 1;
      min-height: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: auto;
    }
    img {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
      touch-action: pinch-zoom;
      user-select: none;
    }
    .topo {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      z-index: 2;
      padding: 14px 64px 14px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      background: linear-gradient(rgba(0, 0, 0, 0.7), transparent);
      pointer-events: none;
      font-size: 0.95rem;
    }
    .rotulo {
      font-weight: 600;
    }
    .contador {
      opacity: 0.85;
    }
    .fechar {
      position: absolute;
      top: 8px;
      right: 8px;
      z-index: 3;
      width: 48px;
      height: 48px;
      border-radius: 50%;
      border: none;
      background: rgba(255, 255, 255, 0.25);
      color: #fff;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .nav {
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      z-index: 2;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      border: none;
      background: rgba(255, 255, 255, 0.25);
      color: #fff;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .anterior {
      left: 8px;
    }
    .proximo {
      right: 8px;
    }
  `,
})
export class ArvoreFotoViewerComponent {
  protected readonly data = inject<ArvoreFotoViewerData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<ArvoreFotoViewerComponent>);

  protected readonly indice = signal(Math.min(Math.max(this.data.indice, 0), this.data.itens.length - 1));
  protected readonly itemAtual = () => this.data.itens[this.indice()];

  private toqueInicialX: number | null = null;
  private multitoque = false;

  proximo(): void {
    this.indice.update((i) => (i + 1) % this.data.itens.length);
  }

  anterior(): void {
    this.indice.update((i) => (i - 1 + this.data.itens.length) % this.data.itens.length);
  }

  fechar(): void {
    this.dialogRef.close();
  }

  @HostListener('document:keydown', ['$event'])
  aoTeclar(evento: KeyboardEvent): void {
    if (evento.key === 'ArrowRight') {
      this.proximo();
    } else if (evento.key === 'ArrowLeft') {
      this.anterior();
    }
  }

  aoIniciarToque(evento: TouchEvent): void {
    if (evento.touches.length > 1) {
      this.multitoque = true; // pinça: não tratar como swipe
    } else {
      this.multitoque = false;
      this.toqueInicialX = evento.touches[0].clientX;
    }
  }

  aoFinalizarToque(evento: TouchEvent): void {
    if (this.multitoque || this.toqueInicialX === null || evento.touches.length > 0) {
      return;
    }
    const delta = evento.changedTouches[0].clientX - this.toqueInicialX;
    this.toqueInicialX = null;
    // Com a página ampliada pela pinça, o arrasto é pan e não troca de foto.
    if ((window.visualViewport?.scale ?? 1) > 1.01) {
      return;
    }
    if (delta <= -LIMITE_SWIPE_PX) {
      this.proximo();
    } else if (delta >= LIMITE_SWIPE_PX) {
      this.anterior();
    }
  }
}

export const ARVORE_FOTO_VIEWER_CONFIG = {
  width: '100vw',
  maxWidth: '100vw',
  height: '100vh',
  maxHeight: '100vh',
  panelClass: 'arvore-foto-viewer-panel',
  hasBackdrop: false,
  autoFocus: false,
} as const;
