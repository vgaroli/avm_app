import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { firstValueFrom } from 'rxjs';
import { ArvoresService } from '../../../core/services/arvores.service';
import { Arvore, EstadoArvore } from '../../../core/models/arvore.model';
import { montarItensGaleria } from '../../../core/utils/arvore-foto.util';
import { comprimirImagem } from '../../../core/utils/imagem.util';
import { ArvoreGaleriaComponent } from '../shared/arvore-galeria.component';
import { BackButtonComponent } from '../../../shared/components/back-button.component';
import {
  ENDERECO_REFERENCIA_VALIDATORS,
  ArvoreCamposFormComponent,
  ArvoreCamposFormGroup,
} from '../shared/arvore-campos-form.component';

@Component({
  selector: 'app-arvore-editar',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatCardModule, MatIconModule, BackButtonComponent, ArvoreCamposFormComponent, ArvoreGaleriaComponent],
  templateUrl: './arvore-editar.component.html',
  styleUrl: './arvore-editar.component.scss',
})
export class ArvoreEditarComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly arvoresService = inject(ArvoresService);
  private readonly snackBar = inject(MatSnackBar);

  private readonly id = this.route.snapshot.paramMap.get('id')!;

  readonly arvore = signal<Arvore | null>(null);
  readonly carregando = signal(true);
  readonly salvando = signal(false);
  readonly excluindo = signal(false);
  readonly erro = signal<string | null>(null);

  readonly itensGaleria = computed(() => {
    const arvore = this.arvore();
    return arvore ? montarItensGaleria(arvore) : [];
  });

  readonly novaFotoBase = signal<File | null>(null);
  readonly previewNovaFotoBase = signal<string | null>(null);
  readonly comprimindoBase = signal(false);
  readonly salvandoBase = signal(false);
  readonly erroBase = signal<string | null>(null);

  readonly form: ArvoreCamposFormGroup = this.fb.nonNullable.group({
    especie: [''],
    diametroCm: this.fb.control<number | null>(null),
    estado: this.fb.nonNullable.control<EstadoArvore>('saudavel', Validators.required),
    enderecoReferencia: ['', ENDERECO_REFERENCIA_VALIDATORS],
    observacoes: [''],
  });

  async ngOnInit(): Promise<void> {
    const arvore = await firstValueFrom(this.arvoresService.obterArvore$(this.id));
    if (!arvore) {
      this.erro.set('Árvore não encontrada.');
      this.carregando.set(false);
      return;
    }

    this.arvore.set(arvore);
    this.form.patchValue({
      especie: arvore.especie ?? '',
      diametroCm: arvore.diametroCm,
      estado: arvore.estado,
      enderecoReferencia: arvore.enderecoReferencia ?? '',
      observacoes: arvore.observacoes,
    });
    this.carregando.set(false);
  }

  async salvar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.salvando.set(true);
    this.erro.set(null);
    try {
      const dados = this.form.getRawValue();
      await this.arvoresService.atualizarArvore(this.id, {
        especie: dados.especie.trim() || null,
        diametroCm: dados.diametroCm,
        estado: dados.estado,
        observacoes: dados.observacoes.trim(),
        enderecoReferencia: dados.enderecoReferencia.trim() || null,
      });
      this.snackBar.open('Alterações salvas com sucesso.', 'Fechar', { duration: 4000 });
      this.router.navigateByUrl('/arvores');
    } catch {
      this.erro.set('Não foi possível salvar as alterações. Tente novamente.');
    } finally {
      this.salvando.set(false);
    }
  }

  async selecionarFotoBase(evento: Event): Promise<void> {
    const input = evento.target as HTMLInputElement;
    const arquivo = input.files?.[0] ?? null;
    input.value = '';
    if (!arquivo) {
      return;
    }

    this.comprimindoBase.set(true);
    try {
      const comprimido = await comprimirImagem(arquivo).catch(() => arquivo);
      this.limparNovaFotoBase();
      this.novaFotoBase.set(comprimido);
      this.previewNovaFotoBase.set(URL.createObjectURL(comprimido));
    } finally {
      this.comprimindoBase.set(false);
    }
  }

  limparNovaFotoBase(): void {
    const preview = this.previewNovaFotoBase();
    if (preview) {
      URL.revokeObjectURL(preview);
    }
    this.novaFotoBase.set(null);
    this.previewNovaFotoBase.set(null);
  }

  async salvarFotoBase(): Promise<void> {
    const arvore = this.arvore();
    const arquivo = this.novaFotoBase();
    if (!arvore || !arquivo) {
      return;
    }

    this.salvandoBase.set(true);
    this.erroBase.set(null);
    try {
      const url = await this.arvoresService.definirFotoBase(arvore, arquivo);
      this.arvore.set({ ...arvore, fotoBaseUrl: url });
      this.limparNovaFotoBase();
      this.snackBar.open('Foto da base salva.', 'Fechar', { duration: 4000 });
    } catch (erro) {
      console.error('[ArvoreEditar] Falha ao salvar a foto da base', erro);
      this.erroBase.set('Não foi possível salvar a foto da base. Tente novamente.');
    } finally {
      this.salvandoBase.set(false);
    }
  }

  verNoMapa(): void {
    this.router.navigate(['/arvores/mapa'], { queryParams: { destacar: this.id } });
  }

  verVisitas(): void {
    this.router.navigate(['/arvores', this.id, 'visitas']);
  }

  async excluir(): Promise<void> {
    const arvore = this.arvore();
    if (!arvore) {
      return;
    }

    const confirmado = confirm(
      "Excluir apaga o registro por completo. Use apenas para cadastros feitos por engano. Se a árvore foi cortada, registre uma visita marcando 'Removida'. Deseja excluir mesmo assim?",
    );
    if (!confirmado) {
      return;
    }

    this.excluindo.set(true);
    this.erro.set(null);
    try {
      await this.arvoresService.excluirArvore(arvore);
      this.snackBar.open('Registro excluído com sucesso.', 'Fechar', { duration: 4000 });
      this.router.navigateByUrl('/arvores');
    } catch {
      this.erro.set('Não foi possível excluir o registro. Tente novamente.');
      this.excluindo.set(false);
    }
  }
}
