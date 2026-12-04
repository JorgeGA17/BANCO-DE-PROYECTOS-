import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxPaginationModule } from 'ngx-pagination';

// Services & Models
import { ProyectoService, PublicacionProyectoPayload } from '../../service/proyecto.service';
import { PersonalService } from '../../service/personal.service';
import { AuthService } from '../../service/auth.service';
import { Proyecto } from '../../models/proyecto';
import { Personal } from '../../models/Personal';
import { PublicarDialogComponent } from '../publicar/publicar-dialog.component';

// Angular Material Modules
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-editar',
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
    MatDialogModule
  ],
  templateUrl: './editar.component.html',
  styleUrls: ['./editar.component.css']
})
export class EditarComponent implements OnInit {
  proyectos: Proyecto[] = [];
  personal: Personal[] = [];
  page: number = 1;
  noOfRows: number = 10;
  datas: any;
  searchText: string = '';
  soloPendientes: boolean = false;
  esAdmin: boolean = false;

  constructor(
    private proyectoService: ProyectoService,
    private personalService: PersonalService,
    private authService: AuthService,
    private dialog: MatDialog,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.verificarRolAdmin();
    this.cargarPersonal();

    this.route.queryParams.subscribe((params) => {
      const filtro = params['filtro'];
      this.getProyectos(filtro);
    });
  }

  private verificarRolAdmin(): void {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (!token) {
      this.esAdmin = false;
      return;
    }
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const rolesStr = JSON.stringify(payload).toUpperCase();
      this.esAdmin = rolesStr.includes('ADMIN');
    } catch {
      this.esAdmin = false;
    }
  }

  private cargarPersonal(): void {
    this.personalService.getAllPersonas().subscribe({
      next: (data) => (this.personal = data),
      error: (err) => console.error('Error al cargar personal:', err)
    });
  }

  filteredProyectos(): Proyecto[] {
    let lista = this.proyectos || [];

    if (this.soloPendientes) {
      lista = lista.filter((p) => !p.publicado);
    }

    if (!this.searchText) {
      return lista;
    }

    const searchTextLower = this.searchText.toLowerCase();
    return lista.filter((proyecto) => {
      return (
        (proyecto.xnombreProyecto &&
          proyecto.xnombreProyecto.toLowerCase().includes(searchTextLower)) ||
        (proyecto.nombreCorte &&
          proyecto.nombreCorte.toLowerCase().includes(searchTextLower))
      );
    });
  }

  private getProyectos(filtro?: string): void {
    this.proyectoService.getAllProyectosGestion().subscribe({
      next: (data) => {
        this.proyectos = data.sort((a, b) => a.proyectoPk - b.proyectoPk);
        this.datas = this.proyectos;

        if (filtro) {
          this.proyectos = this.proyectos.filter((p) => p.nombreCorte === filtro);
        }
      },
      error: () => {
        this.proyectoService.getAllProyectos().subscribe((data) => {
          this.proyectos = data.sort((a, b) => a.proyectoPk - b.proyectoPk);
          this.datas = this.proyectos;
        });
      }
    });
  }

  toggleSoloPendientes(): void {
    this.soloPendientes = !this.soloPendientes;
    this.page = 1;
  }

  abrirDialogoPublicar(proyecto: Proyecto): void {
    const dialogRef = this.dialog.open(PublicarDialogComponent, {
      width: '650px',
      maxWidth: '95vw',
      data: {
        proyecto,
        personal: this.personal
      }
    });

    dialogRef.afterClosed().subscribe((payload: PublicacionProyectoPayload | undefined) => {
      if (payload) {
        this.proyectoService.cambiarEstadoPublicacion(proyecto.proyectoPk, payload).subscribe({
          next: (proyectoActualizado) => {
            const idx = this.proyectos.findIndex((p) => p.proyectoPk === proyecto.proyectoPk);
            if (idx !== -1) {
              this.proyectos[idx] = { ...this.proyectos[idx], ...proyectoActualizado, publicado: true };
            }

            Swal.fire({
              icon: 'success',
              title: '¡Proyecto Publicado!',
              text: 'La evaluación ha sido registrada y el proyecto ya es visible en el banco público.',
              confirmButtonColor: '#C00000'
            });
          },
          error: (err) => {
            console.error('Error al publicar proyecto:', err);
            Swal.fire({
              icon: 'error',
              title: 'Error al publicar',
              text: err.error?.mensaje || 'No se pudo completar la evaluación y publicación del proyecto.',
              confirmButtonColor: '#C00000'
            });
          }
        });
      }
    });
  }

  getStartIndex(currentPage: number, lastPage: number): string {
    const total = this.filteredProyectos().length;
    if (total === 0) return '0';
    let firstIndex = 1;
    if (currentPage !== lastPage || (currentPage > 0 && lastPage > 0)) {
      firstIndex = Number(this.noOfRows) * (Number(currentPage) - 1) + 1;
    }
    return firstIndex.toString();
  }

  getLastIndex(currentPage: number, lastPage: number): string {
    const total = this.filteredProyectos().length;
    if (total === 0) return '0';
    let lastIndex = Number(this.noOfRows) * Number(currentPage);
    if (lastIndex > total) {
      lastIndex = total;
    }
    return lastIndex.toString();
  }

  editarProyecto(id: number): void {
    this.router.navigate(['/editar-proyecto', id]);
  }

  buscar(): void {
    this.page = 1;
  }
}