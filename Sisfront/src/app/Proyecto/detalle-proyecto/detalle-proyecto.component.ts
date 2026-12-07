import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Location } from '@angular/common';
import { HttpClient } from '@angular/common/http';

// Services & Models
import { ProyectoService } from '../../service/proyecto.service';
import { ArchivoProyectoService } from '../../service/archivo-proyecto.service';
import { Proyecto } from '../../models/proyecto';

@Component({
  selector: 'app-detalle-proyecto',
  templateUrl: './detalle-proyecto.component.html',
  styleUrls: ['./detalle-proyecto.component.css']
})
export class DetalleProyectoComponent implements OnInit {
  proyecto!: Proyecto;
  proyectopk!: number;
  existeArchivoBackend: boolean = false;
  urlDescargaArchivo: string = '';
  esAdmin: boolean = false;

  constructor(
    private route: ActivatedRoute, 
    private proyectoService: ProyectoService,
    private archivoService: ArchivoProyectoService,
    private location: Location,
    private http: HttpClient
  ) {}
  
  ngOnInit(): void {
    this.verificarRolAdmin();
    this.route.paramMap.subscribe(params => {
      const proyectopkParam = params.get('proyectopk');
      if (proyectopkParam) {
        this.proyectopk = parseInt(proyectopkParam, 10);
        this.urlDescargaArchivo = this.archivoService.getUrlDescarga(this.proyectopk);

        this.proyectoService.getProyectoById(this.proyectopk).subscribe(data => {
          this.proyecto = data;
          this.verificarExistenciaArchivo();
        });
      } else {
        console.error('El parámetro proyectopk no está presente');
      }
    });
  }

  private verificarRolAdmin(): void {
    // Revisar todas las claves posibles en localStorage y sessionStorage
    const allStorageValues: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) allStorageValues.push(localStorage.getItem(key) || '');
    }
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key) allStorageValues.push(sessionStorage.getItem(key) || '');
    }

    for (const val of allStorageValues) {
      if (!val) continue;
      // 1. Si es un JWT (tiene 3 partes separadas por punto)
      if (val.split('.').length === 3) {
        try {
          const base64Url = val.split('.')[1];
          const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
          const payload = JSON.parse(atob(base64));
          if (JSON.stringify(payload).toUpperCase().includes('ADMIN')) {
            this.esAdmin = true;
            return;
          }
        } catch {}
      }
      // 2. Si está guardado como texto plano o JSON de usuario
      if (val.toUpperCase().includes('ADMIN')) {
        this.esAdmin = true;
        return;
      }
    }

    this.esAdmin = false;
  }

  /**
   * Consulta silenciosamente al backend si este proyecto tiene un archivo adjunto en disco.
   * Usa GET verificando el status 200 para evitar bloqueos por peticiones HEAD o CORS.
   */
  private verificarExistenciaArchivo(): void {
    this.existeArchivoBackend = false;
    this.http.get(this.urlDescargaArchivo, { observe: 'response', responseType: 'blob' }).subscribe({
      next: (response) => {
        this.existeArchivoBackend = response.status === 200;
      },
      error: () => {
        this.existeArchivoBackend = false;
      }
    });
  }

  volver(): void {
    this.location.back();
  }
}