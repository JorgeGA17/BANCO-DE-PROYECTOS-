import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpEventType } from '@angular/common/http';
import { ProyectoService } from '../../service/proyecto.service';
import { CorteService } from '../../service/corte.service';
import { EstadoService } from '../../service/estado.service';
import { EspecialidadService } from '../../service/especialidad.service';
import { JerarquiaService } from '../../service/jerarquia.service';
import { EjeService } from '../../service/eje.service';
import { EtiquetaService } from '../../service/etiqueta.service';
import { ArchivoProyectoService } from '../../service/archivo-proyecto.service';
import { forkJoin } from 'rxjs';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-creacion',
  templateUrl: './creacion.component.html',
  styleUrls: ['./creacion.component.css']
})
export class CreacionComponent implements OnInit {

  creacion: FormGroup;
  cortes: any[] = [];
  estados: any[] = [];
  especialidades: any[] = [];
  jerarquias: any[] = [];
  ejes: any[] = [];
  etiquetas: any[] = [];

  archivoSeleccionado: File | null = null;
  isSaving = false;

  private readonly allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
  private readonly maxFileSizeMB = 15;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private proyectoService: ProyectoService,
    private cortesService: CorteService,
    private estadosService: EstadoService,
    private especialidadesService: EspecialidadService,
    private jerarquiasService: JerarquiaService,
    private ejesService: EjeService,
    private etiquetasService: EtiquetaService,
    private archivoService: ArchivoProyectoService
  ) {
    this.creacion = this.fb.group({
      xnombreProyecto: ['', Validators.required],
      xproblematica: ['', Validators.required],
      xresumen: ['', Validators.required],
      xobjetivoGeneral: ['', Validators.required],
      xconceptoEval: [''],
      xdescripEval: [''],
      corteId: [null, Validators.required],
      estadoId: [null, Validators.required],
      especialidadIds: [[]],
      jerarquiaIds: [[]],
      ejeIds: [[]],
      etiquetaIds: [[]]
    });
  }

  ngOnInit(): void {
    forkJoin({
      cortes: this.cortesService.getAllCortes(),
      estados: this.estadosService.getAllEstados(),
      especialidades: this.especialidadesService.getAllEspecialidades(),
      jerarquias: this.jerarquiasService.getAllJerarquias(),
      ejes: this.ejesService.getAllEjes(),
      etiquetas: this.etiquetasService.getAllEtiquetas()
    }).subscribe(
      (data) => {
        this.cortes = data.cortes;
        this.estados = data.estados;
        this.especialidades = data.especialidades;
        this.jerarquias = data.jerarquias;
        this.ejes = data.ejes;
        this.etiquetas = data.etiquetas;
      },
      (error) => {
        console.error('Error al cargar datos:', error);
      }
    );
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      input.value = '';

      if (!this.allowedTypes.includes(file.type)) {
        Swal.fire({
          icon: 'warning',
          title: 'Formato no permitido',
          text: 'Seleccione únicamente archivos PDF o imágenes (JPG, PNG).',
          confirmButtonColor: '#C00000'
        });
        return;
      }

      if (file.size / (1024 * 1024) > this.maxFileSizeMB) {
        Swal.fire({
          icon: 'warning',
          title: 'Archivo muy pesado',
          text: `El archivo supera el límite máximo de ${this.maxFileSizeMB} MB.`,
          confirmButtonColor: '#C00000'
        });
        return;
      }

      this.archivoSeleccionado = file;
    }
  }

  quitarArchivoSeleccionado(): void {
    this.archivoSeleccionado = null;
  }

  removeSeleccionado(arrayName: string, id: number): void {
    const control = this.creacion.get(arrayName);
    if (control) {
      const updatedArray = control.value.filter((itemId: number) => itemId !== id);
      control.setValue(updatedArray);
    }
  }

  getNombreEspecialidad(id: number): string {
    const item = this.especialidades.find(i => i.especialidadPk === id);
    return item ? item.xnombre : '';
  }

  getNombreJerarquia(id: number): string {
    const item = this.jerarquias.find(i => i.jerarquiaPk === id);
    return item ? item.xnombre : '';
  }

  getNombreEje(id: number): string {
    const item = this.ejes.find(i => i.ejePk === id);
    return item ? item.xnombre : '';
  }

  getNombreEtiqueta(id: number): string {
    const item = this.etiquetas.find(i => i.etiquetaPk === id);
    return item ? item.xnombre : '';
  }

  onSubmit(): void {
    if (!this.creacion.valid) {
      Swal.fire({
        title: 'Atención',
        text: 'El formulario no es válido. Por favor, revise los campos.',
        icon: 'warning',
        confirmButtonColor: '#C00000'
      });
      return;
    }

    this.isSaving = true;
    const proyectoData = this.creacion.value;

    this.proyectoService.createProyecto(proyectoData).subscribe({
      next: (createdProyecto) => {
        const nuevoId = createdProyecto?.proyectoPk;

        if (this.archivoSeleccionado && nuevoId) {
          this.archivoService.subirArchivoProyecto(nuevoId, this.archivoSeleccionado).subscribe({
            next: (event) => {
              if (event.type === HttpEventType.Response) {
                this.isSaving = false;
                Swal.fire({
                  title: '¡Éxito!',
                  text: 'El proyecto y su documento adjunto se registraron correctamente.',
                  icon: 'success',
                  confirmButtonText: 'Aceptar',
                  confirmButtonColor: '#C00000'
                }).then(() => {
                  this.router.navigate(['/lista-proyectos']);
                });
              }
            },
            error: () => {
              this.isSaving = false;
              Swal.fire({
                title: 'Proyecto creado con advertencia',
                text: 'El proyecto se registró, pero no se pudo subir el archivo adjunto. Puede intentarlo desde Editar Proyecto.',
                icon: 'warning',
                confirmButtonText: 'Aceptar',
                confirmButtonColor: '#C00000'
              }).then(() => {
                this.router.navigate(['/lista-proyectos']);
              });
            }
          });
        } else {
          this.isSaving = false;
          Swal.fire({
            title: '¡Éxito!',
            text: 'El proyecto ha sido creado correctamente.',
            icon: 'success',
            confirmButtonText: 'Aceptar',
            confirmButtonColor: '#C00000'
          }).then(() => {
            this.router.navigate(['/lista-proyectos']);
          });
        }
      },
      error: (error) => {
        this.isSaving = false;
        console.error('Error al crear el proyecto', error);
        Swal.fire({
          title: 'Error',
          text: 'Hubo un problema al crear el proyecto.',
          icon: 'error',
          confirmButtonText: 'Cerrar',
          confirmButtonColor: '#C00000'
        });
      }
    });
  }
}