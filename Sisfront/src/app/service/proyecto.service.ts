import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Proyecto } from '../models/proyecto';

export interface PublicacionProyectoPayload {
  publicado: boolean;
  xinnovacion: number;
  ximpacto: number;
  xsostenibilidad: number;
  xreplicabilidad: number;
  xconceptoEval?: string;
  xdescripEval?: string;
  personalIds: number[];
}

@Injectable({
  providedIn: 'root',
})
export class ProyectoService {
  [x: string]: any;
  private urlEndPoint: string = 'http://localhost:8080/sis/Proyectos';

  constructor(private http: HttpClient) {}

  getAllProyectos(): Observable<Proyecto[]> {
    return this.http.get<Proyecto[]>(this.urlEndPoint);
  }

  getAllProyectosGestion(): Observable<Proyecto[]> {
    return this.http.get<Proyecto[]>(`${this.urlEndPoint}/gestion`);
  }

  getProyectosPendientes(): Observable<Proyecto[]> {
    return this.http.get<Proyecto[]>(`${this.urlEndPoint}/pendientes`);
  }

  publicarProyecto(
    proyectoPk: number,
    payload: PublicacionProyectoPayload,
  ): Observable<Proyecto> {
    return this.http.patch<Proyecto>(
      `${this.urlEndPoint}/${proyectoPk}/publicacion`,
      payload,
    );
  }

  cambiarEstadoPublicacion(
    proyectoPk: number,
    payload: PublicacionProyectoPayload,
  ): Observable<Proyecto> {
    return this.publicarProyecto(proyectoPk, payload);
  }
  
  getProyectoById(proyectopk: number): Observable<Proyecto> {
    return this.http.get<Proyecto>(this.urlEndPoint + '/' + proyectopk);
  }

  createProyecto(proyecto: Proyecto): Observable<Proyecto> {
    return this.http.post<Proyecto>(this.urlEndPoint, proyecto);
  }

  updateProyecto(proyecto: Proyecto): Observable<Proyecto> {
    return this.http.put<Proyecto>(
      this.urlEndPoint + '/' + proyecto.proyectoPk,
      proyecto,
    );
  }

  deleteProyecto(proyectoPk: number): Observable<any> {
    return this.http.delete(this.urlEndPoint + '/' + proyectoPk);
  }
}