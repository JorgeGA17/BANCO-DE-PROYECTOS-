import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NgxPaginationModule } from 'ngx-pagination';
import Swal from 'sweetalert2';

// Service & Models
import { ProyectoService, PublicacionProyectoPayload } from '../../service/proyecto.service';
import { PersonalService } from '../../service/personal.service';
import { Proyecto } from '../../models/proyecto';
import { Personal } from '../../models/Personal';
import { PublicarDialogComponent } from './publicar-dialog.component';

// Angular Material Modules
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';

@Component({
  selector: 'app-publicar',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NgxPaginationModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatDialogModule
  ],
  templateUrl: './publicar.component.html',
  styleUrl: './publicar.component.css'
})
export class PublicarComponent implements OnInit {
  proyectos: Proyecto[] = [];
  personal: Personal[] = [];
  page: number = 1;
  noOfRows: number = 10;
  searchText: string = '';
  isLoading: boolean = false;
  publishingId: number | null = null;

  constructor(
    private proyectoService: ProyectoService,
    private personalService: PersonalService,
    private dialog: MatDialog,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.cargarPendientes();
    this.cargarPersonal();
  }

  cargarPersonal(): void {
    this.personalService.getAllPersonas().subscribe({
      next: (data) => {
        this.personal = data ?? [];
      },
      error: (err) => {
        console.error('Error al cargar personal:', err);
      }
    });
  }

  cargarPendientes(): void {
    this.isLoading = true;
    this.proyectoService.getProyectosPendientes().subscribe({
      next: (data) => {
        this.proyectos = (data ?? []).sort((a, b) => a.proyectoPk - b.proyectoPk);
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error al cargar proyectos pendientes:', err);
        this.isLoading = false;
        Swal.fire({
          icon: 'error',
          title: 'Error al cargar pendientes',
          text: 'No se pudo obtener la lista de proyectos pendientes.',
          confirmButtonColor: '#C00000'
        });
      }
    });
  }

  filteredProyectos(): Proyecto[] {
    if (!this.searchText) {
      return this.proyectos;
    }
    const searchTextLower = this.searchText.toLowerCase();
    return this.proyectos.filter((proyecto) =>
      (proyecto.xnombreProyecto &&
        proyecto.xnombreProyecto.toLowerCase().includes(searchTextLower)) ||
      (proyecto.nombreCorte &&
        proyecto.nombreCorte.toLowerCase().includes(searchTextLower))
    );
  }

  verDetalle(proyectoPk: number): void {
    this.router.navigate(['/detalle-proyecto', proyectoPk]);
  }

  publicarProyecto(proyecto: Proyecto): void {
    const dialogRef = this.dialog.open(PublicarDialogComponent, {
      width: '620px',
      maxWidth: '95vw',
      data: {
        proyecto,
        personal: this.personal
      }
    });

    dialogRef.afterClosed().subscribe((payload?: PublicacionProyectoPayload) => {
      if (!payload) {
        return;
      }

      this.publishingId = proyecto.proyectoPk;
      this.proyectoService.publicarProyecto(proyecto.proyectoPk, payload).subscribe({
        next: () => {
          this.proyectos = this.proyectos.filter(p => p.proyectoPk !== proyecto.proyectoPk);
          const totalFiltered = this.filteredProyectos().length;
          const maxPage = Math.max(1, Math.ceil(totalFiltered / Number(this.noOfRows)));
          if (this.page > maxPage) {
            this.page = maxPage;
          }
          this.publishingId = null;

          Swal.fire({
            icon: 'success',
            title: '¡Proyecto publicado!',
            text: `El proyecto "${proyecto.xnombreProyecto}" ahora es público.`,
            timer: 1800,
            showConfirmButton: false
          });
        },
        error: (err) => {
          console.error('Error al publicar proyecto:', err);
          this.publishingId = null;
          Swal.fire({
            icon: 'error',
            title: 'No se pudo publicar',
            text: err?.status === 403
              ? 'No tienes permisos suficientes para publicar proyectos.'
              : 'Ocurrió un error al intentar publicar el proyecto.',
            confirmButtonColor: '#C00000'
          });
        }
      });
    });
  }

  getStartIndex(currentPage: number, lastPage: number): string {
    const total = this.filteredProyectos().length;
    if (total === 0) {
      return '0';
    }
    let firstIndex = 1;
    if (currentPage !== lastPage || (currentPage > 0 && lastPage > 0)) {
      firstIndex = Number(this.noOfRows) * (Number(currentPage) - 1) + 1;
    }
    return firstIndex.toString();
  }

  getLastIndex(currentPage: number): string {
    const total = this.filteredProyectos().length;
    if (total === 0) {
      return '0';
    }
    const lastIndex = Number(this.noOfRows) * Number(currentPage);
    return Math.min(lastIndex, total).toString();
  }

  buscar(): void {
    this.page = 1;
  }
}
