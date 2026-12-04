import { Injectable } from '@angular/core';
import { HttpClient, HttpEvent, HttpRequest } from '@angular/common/http';
import { Observable, from, switchMap } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class ArchivoProyectoService {
  private apiUrl = 'http://localhost:8080/sis/Proyectos';

  constructor(private http: HttpClient) {}

  subirArchivoProyecto(proyectoPk: number, file: File): Observable<HttpEvent<any>> {
    if (file.type.startsWith('image/')) {
      return from(this.comprimirImagen(file, 1280, 0.75)).pipe(
        switchMap((compressedFile) => this.enviarMultipart(proyectoPk, compressedFile))
      );
    }
    return this.enviarMultipart(proyectoPk, file);
  }

  private enviarMultipart(proyectoPk: number, file: File): Observable<HttpEvent<any>> {
    const formData = new FormData();
    formData.append('archivo', file, file.name);

    const req = new HttpRequest(
      'POST',
      `${this.apiUrl}/${proyectoPk}/archivo`,
      formData,
      {
        reportProgress: true,
      }
    );

    return this.http.request(req);
  }

  eliminarArchivoProyecto(proyectoPk: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${proyectoPk}/archivo`);
  }

  getUrlDescarga(proyectoPk: number): string {
    return `${this.apiUrl}/${proyectoPk}/archivo`;
  }

  private comprimirImagen(file: File, maxWidth: number, quality: number): Promise<File> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);

      reader.onload = (event: any) => {
        const img = new Image();
        img.src = event.target.result;

        img.onload = () => {
          let width = img.width;
          let height = img.height;

          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(file);
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              if (!blob) {
                resolve(file);
                return;
              }
              const nombreBase = file.name.replace(/\.[^/.]+$/, '');
              const archivoOptimizado = new File([blob], `${nombreBase}.jpg`, {
                type: 'image/jpeg',
                lastModified: Date.now(),
              });
              resolve(archivoOptimizado);
            },
            'image/jpeg',
            quality
          );
        };

        img.onerror = (err) => reject(err);
      };

      reader.onerror = (err) => reject(err);
    });
  }
}