import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpEventType } from '@angular/common/http';

// Angular Material
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';

import { ArchivoProyectoService } from '../../app/service/archivo-proyecto.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-archivos-proyecto',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatDividerModule,
    MatTooltipModule
  ],
  templateUrl: './archivos-proyecto.component.html',
  styleUrl: './archivos-proyecto.component.css'
})
export class ArchivosProyectoComponent implements OnInit {
  @Input({ required: true }) proyectoPk!: number;
  @Input() archivoActual: string | null = null;
  @Input() soloLectura: boolean = false;

  @Output() archivoSubido = new EventEmitter<string>();
  @Output() archivoEliminado = new EventEmitter<void>(); // <-- FALTABA ESTO

  selectedFile: File | null = null;
  isDragging = false;
  isUploading = false;
  isDeleting = false; // <-- FALTABA ESTO
  uploadProgress = 0;

  private readonly allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
  private readonly maxFileSizeMB = 15;

  constructor(private archivoService: ArchivoProyectoService) {}

  ngOnInit(): void {}

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.validarYPrepararArchivo(input.files[0]);
      input.value = '';
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (!this.soloLectura) {
      this.isDragging = true;
    }
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;

    if (this.soloLectura) return;

    if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
      this.validarYPrepararArchivo(event.dataTransfer.files[0]);
    }
  }

  private validarYPrepararArchivo(file: File): void {
    if (!this.allowedTypes.includes(file.type)) {
      Swal.fire({
        icon: 'warning',
        title: 'Formato no permitido',
        text: 'Por favor seleccione únicamente archivos PDF o imágenes (JPG, PNG).',
        confirmButtonColor: '#C00000'
      });
      return;
    }

    const sizeInMB = file.size / (1024 * 1024);
    if (sizeInMB > this.maxFileSizeMB) {
      Swal.fire({
        icon: 'warning',
        title: 'Archivo demasiado pesado',
        text: `El archivo supera el límite máximo permitido de ${this.maxFileSizeMB} MB.`,
        confirmButtonColor: '#C00000'
      });
      return;
    }

    this.selectedFile = file;
    this.uploadProgress = 0;
  }

  cancelarSeleccion(): void {
    this.selectedFile = null;
    this.uploadProgress = 0;
  }

  subirArchivo(): void {
    if (!this.selectedFile || !this.proyectoPk) return;

    this.isUploading = true;
    this.uploadProgress = 0;

    this.archivoService.subirArchivoProyecto(this.proyectoPk, this.selectedFile).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress && event.total) {
          this.uploadProgress = Math.round((100 * event.loaded) / event.total);
        } else if (event.type === HttpEventType.Response) {
          this.isUploading = false;
          const nuevoNombre = event.body?.nombreArchivo || this.selectedFile?.name;
          this.archivoActual = nuevoNombre;
          this.selectedFile = null;

          Swal.fire({
            icon: 'success',
            title: 'Documento guardado',
            text: 'La ficha técnica / evidencia se ha almacenado correctamente.',
            timer: 2000,
            showConfirmButton: false
          });

          this.archivoSubido.emit(nuevoNombre);
        }
      },
      error: (err) => {
        this.isUploading = false;
        this.uploadProgress = 0;
        Swal.fire({
          icon: 'error',
          title: 'Error al subir archivo',
          text: err.error?.mensaje || 'No se pudo guardar el documento en el servidor.',
          confirmButtonColor: '#C00000'
        });
      }
    });
  }

  // <-- MÉTODO QUE FALTABA PARA ELIMINAR EL ARCHIVO DEL SERVIDOR
  quitarArchivo(): void {
    if (!this.proyectoPk || !this.archivoActual || this.isDeleting) return;

    Swal.fire({
      title: '¿Quitar archivo adjunto?',
      text: `Se eliminará permanentemente "${this.archivoActual}" del servidor.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#C00000',
      cancelButtonColor: '#6B7280',
      confirmButtonText: 'Sí, quitar archivo',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.isDeleting = true;
        this.archivoService.eliminarArchivoProyecto(this.proyectoPk).subscribe({
          next: () => {
            this.isDeleting = false;
            this.archivoActual = null;
            this.archivoEliminado.emit();

            Swal.fire({
              icon: 'success',
              title: 'Archivo eliminado',
              text: 'El documento ha sido quitado del proyecto.',
              timer: 1800,
              showConfirmButton: false
            });
          },
          error: (err) => {
            this.isDeleting = false;
            Swal.fire({
              icon: 'error',
              title: 'Error al eliminar',
              text: err.error?.mensaje || 'No se pudo quitar el archivo del servidor.',
              confirmButtonColor: '#C00000'
            });
          }
        });
      }
    });
  }

  get urlDescargaActual(): string {
    return this.archivoService.getUrlDescarga(this.proyectoPk);
  }

  formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  esImagen(nombreArchivo: string | null): boolean {
    if (!nombreArchivo) return false;
    return /\.(jpg|jpeg|png)$/i.test(nombreArchivo);
  }
}