import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';

@Injectable({
  providedIn: 'root'
})


export class AuthService {
  private apiUrl = 'http://localhost:8080/sis/auth/login'; 
  private tokenKey = 'jwt_token';

  constructor(private http: HttpClient) { }

  login(credentials: any): Observable<any> {
  return this.http.post<any>(this.apiUrl, credentials).pipe(
    tap(response => {
      if (response && response.token) {
        localStorage.setItem(this.tokenKey, response.token);
      }
    })
  );
}

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  private getTokenPayload(): Record<string, any> | null {
    const token = this.getToken();
    if (!token) {
      return null;
    }

    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }

    try {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + (4 - (base64.length % 4)) % 4, '=');
      const jsonPayload = decodeURIComponent(
        atob(padded)
          .split('')
          .map(char => '%' + ('00' + char.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      return JSON.parse(jsonPayload);
    } catch {
      return null;
    }
  }

  getRole(): string | null {
    const rawRole = this.getTokenPayload()?.['role'];
    if (typeof rawRole !== 'string' || !rawRole.trim()) {
      return null;
    }
    return rawRole.replace(/^ROLE_/, '').trim().toUpperCase();
  }

  hasAnyRole(allowedRoles: string[]): boolean {
    if (!this.isLoggedIn()) {
      return false;
    }
    const currentRole = this.getRole();
    if (!currentRole) {
      return false;
    }
    return allowedRoles.some(role => role.toUpperCase() === currentRole);
  }

  isLoggedIn(): boolean {
    const payload = this.getTokenPayload();
    if (!payload) {
      return false;
    }
    if (typeof payload['exp'] === 'number') {
      return payload['exp'] * 1000 > Date.now();
    }
    return true;
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
  }
}