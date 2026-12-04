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

  constructor(
    private route: ActivatedRoute, 
    private proyectoService: ProyectoService,
    private archivoService: ArchivoProyectoService,
    private location: Location,
    private http: HttpClient
  ) {}
  
  ngOnInit(): void {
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