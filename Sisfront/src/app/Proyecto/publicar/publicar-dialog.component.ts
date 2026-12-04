import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';

import { Proyecto } from '../../models/proyecto';
import { Personal } from '../../models/Personal';
import { PublicacionProyectoPayload } from '../../service/proyecto.service';

export interface PublicarDialogData {
  proyecto: Proyecto;
  personal: Personal[];
}

@Component({
  selector: 'app-publicar-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatChipsModule,
    MatIconModule,
    MatButtonModule,
    MatDividerModule,
  ],
  template: `
    <div class="dialog-header">
      <div class="dialog-title-row">
        <div class="dialog-icon-wrapper">
          <mat-icon>publish</mat-icon>
        </div>
        <div>
          <h2 mat-dialog-title class="dialog-title">
            Evaluar y Publicar Proyecto
          </h2>
          <p class="dialog-subtitle">{{ data.proyecto.xnombreProyecto }}</p>
        </div>
      </div>
    </div>

    <mat-divider></mat-divider>

    <form [formGroup]="evalForm" (ngSubmit)="confirmarPublicacion()">
      <mat-dialog-content class="dialog-content">
        <p class="section-hint">
          Complete la calificación técnica, el concepto de evaluación y asigne al personal responsable antes de publicar.
        </p>

        <!-- Calificaciones Cuantitativas -->
        <div class="scores-grid">
          <mat-form-field appearance="outline">
            <mat-label>Innovación</mat-label>
            <input
              matInput
              type="number"
              min="0"
              step="1"
              formControlName="xinnovacion"
              placeholder="Ej. 5"
            />
            <mat-icon matSuffix>lightbulb</mat-icon>
            <mat-error *ngIf="evalForm.get('xinnovacion')?.hasError('required')">
              Campo obligatorio.
            </mat-error>
            <mat-error *ngIf="evalForm.get('xinnovacion')?.hasError('min')">
              Mínimo 0.
            </mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Impacto</mat-label>
            <input
              matInput
              type="number"
              min="0"
              step="1"
              formControlName="ximpacto"
              placeholder="Ej. 4"
            />
            <mat-icon matSuffix>insights</mat-icon>
            <mat-error *ngIf="evalForm.get('ximpacto')?.hasError('required')">
              Campo obligatorio.
            </mat-error>
            <mat-error *ngIf="evalForm.get('ximpacto')?.hasError('min')">
              Mínimo 0.
            </mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Sostenibilidad</mat-label>
            <input
              matInput
              type="number"
              min="0"
              step="1"
              formControlName="xsostenibilidad"
              placeholder="Ej. 5"
            />
            <mat-icon matSuffix>eco</mat-icon>
            <mat-error *ngIf="evalForm.get('xsostenibilidad')?.hasError('required')">
              Campo obligatorio.
            </mat-error>
            <mat-error *ngIf="evalForm.get('xsostenibilidad')?.hasError('min')">
              Mínimo 0.
            </mat-error>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Replicabilidad</mat-label>
            <input
              matInput
              type="number"
              min="0"
              step="1"
              formControlName="xreplicabilidad"
              placeholder="Ej. 4"
            />
            <mat-icon matSuffix>content_copy</mat-icon>
            <mat-error *ngIf="evalForm.get('xreplicabilidad')?.hasError('required')">
              Campo obligatorio.
            </mat-error>
            <mat-error *ngIf="evalForm.get('xreplicabilidad')?.hasError('min')">
              Mínimo 0.
            </mat-error>
          </mat-form-field>
        </div>

        <!-- Concepto de Evaluación -->
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Concepto de Evaluación</mat-label>
          <input
            matInput
            formControlName="xconceptoEval"
            placeholder="Ej. Buena práctica recomendada / Proyecto viable"
          />
          <mat-icon matSuffix>rate_review</mat-icon>
          <mat-error *ngIf="evalForm.get('xconceptoEval')?.hasError('required')">
            El concepto de evaluación es obligatorio.
          </mat-error>
        </mat-form-field>

        <!-- Descripción de Evaluación -->
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Descripción de Evaluación</mat-label>
          <textarea
            matInput
            formControlName="xdescripEval"
            rows="3"
            placeholder="Describa el sustento técnico o detalle de la evaluación..."
          ></textarea>
          <mat-error *ngIf="evalForm.get('xdescripEval')?.hasError('required')">
            La descripción de evaluación es obligatoria.
          </mat-error>
        </mat-form-field>

        <!-- Personal Asignado -->
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Personal Asignado al Proyecto</mat-label>
          <mat-select
            formControlName="personalIds"
            multiple
            placeholder="Seleccione a los integrantes del equipo..."
          >
            <mat-select-trigger>
              <mat-chip-grid>
                <mat-chip-row
                  *ngFor="let id of evalForm.get('personalIds')?.value"
                  (removed)="removePersonal(id)"
                >
                  <mat-icon class="chip-avatar-icon">person</mat-icon>
                  {{ getNombrePersonal(id) }}
                  <button
                    matChipRemove
                    type="button"
                    aria-label="Remover persona"
                  >
                    <mat-icon>cancel</mat-icon>
                  </button>
                </mat-chip-row>
              </mat-chip-grid>
            </mat-select-trigger>
            <mat-option *ngFor="let p of data.personal" [value]="p.personalPk">
              {{ p.xnombre }} {{ p.xapellido }}
            </mat-option>
          </mat-select>
        </mat-form-field>
      </mat-dialog-content>

      <mat-divider></mat-divider>

      <mat-dialog-actions align="end" class="dialog-actions">
        <button mat-button type="button" (click)="cancelar()">Cancelar</button>
        <button
          mat-raised-button
          type="submit"
          class="btn-confirm-publish"
          [disabled]="evalForm.invalid"
        >
          <mat-icon>publish</mat-icon>
          Aprobar y Publicar
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: [
    `
      .dialog-header {
        padding: 20px 24px 16px 24px;
      }
      .dialog-title-row {
        display: flex;
        align-items: center;
        gap: 14px;
      }
      .dialog-icon-wrapper {
        width: 42px;
        height: 42px;
        border-radius: 50%;
        background-color: rgba(22, 163, 74, 0.1);
        color: #16a34a;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .dialog-title {
        margin: 0 !important;
        padding: 0 !important;
        font-size: 1.2rem !important;
        font-weight: 700 !important;
        color: #111827 !important;
      }
      .dialog-subtitle {
        margin: 2px 0 0 0;
        font-size: 0.875rem;
        color: #6b7280;
      }
      .dialog-content {
        padding: 20px 24px !important;
        display: flex;
        flex-direction: column;
        gap: 12px;
        max-height: 72vh;
      }
      .section-hint {
        margin: 0 0 4px 0;
        font-size: 0.875rem;
        color: #4b5563;
      }
      .scores-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 8px 16px;
      }
      .full-width {
        width: 100%;
      }
      .chip-avatar-icon {
        font-size: 14px;
        width: 14px;
        height: 14px;
        color: #6b7280;
        margin-right: 4px;
      }
      .dialog-actions {
        padding: 14px 24px !important;
        gap: 8px;
      }
      .btn-confirm-publish {
        background-color: #16a34a !important;
        color: #ffffff !important;
        font-weight: 600 !important;
      }
      .btn-confirm-publish[disabled] {
        background-color: #e5e7eb !important;
        color: #9ca3af !important;
      }
      @media (max-width: 600px) {
        .scores-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class PublicarDialogComponent {
  evalForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private dialogRef: MatDialogRef<PublicarDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: PublicarDialogData,
  ) {
    this.evalForm = this.fb.group({
      xinnovacion: [
        data.proyecto.xinnovacion ?? null,
        [Validators.required, Validators.min(0)],
      ],
      ximpacto: [
        data.proyecto.ximpacto ?? null,
        [Validators.required, Validators.min(0)],
      ],
      xsostenibilidad: [
        data.proyecto.xsostenibilidad ?? null,
        [Validators.required, Validators.min(0)],
      ],
      xreplicabilidad: [
        data.proyecto.xreplicabilidad ?? null,
        [Validators.required, Validators.min(0)],
      ],
      xconceptoEval: [
        data.proyecto.xconceptoEval ??
          (data.proyecto as any).xconcepoEval ??
          '',
        [Validators.required],
      ],
      xdescripEval: [data.proyecto.xdescripEval ?? '', [Validators.required]],
      personalIds: [data.proyecto.personalIds ?? []],
    });
  }

  removePersonal(id: number): void {
    const control = this.evalForm.get('personalIds');
    if (control) {
      const updated = (control.value as number[]).filter(
        (itemId) => itemId !== id,
      );
      control.setValue(updated);
    }
  }

  getNombrePersonal(id: number): string {
    const item = this.data.personal.find((p) => p.personalPk === id);
    return item ? `${item.xnombre} ${item.xapellido}` : '';
  }

  cancelar(): void {
    this.dialogRef.close();
  }

  confirmarPublicacion(): void {
    if (this.evalForm.invalid) {
      this.evalForm.markAllAsTouched();
      return;
    }

    const payload: PublicacionProyectoPayload = {
      publicado: true,
      xinnovacion: Number(this.evalForm.value.xinnovacion),
      ximpacto: Number(this.evalForm.value.ximpacto),
      xsostenibilidad: Number(this.evalForm.value.xsostenibilidad),
      xreplicabilidad: Number(this.evalForm.value.xreplicabilidad),
      xconceptoEval: this.evalForm.value.xconceptoEval?.trim(),
      xdescripEval: this.evalForm.value.xdescripEval?.trim(),
      personalIds: this.evalForm.value.personalIds ?? [],
    };

    this.dialogRef.close(payload);
  }
}