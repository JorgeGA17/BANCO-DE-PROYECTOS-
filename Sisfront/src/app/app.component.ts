import { Component, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import { AuthService } from './service/auth.service';

declare let gtag: Function;

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {
  title = 'Banco de Proyectos - Poder Judicial';
  isMobileMenuOpen: boolean = false;

  constructor(
    public authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Envía cada cambio de ruta en Angular hacia Google Analytics / Tag Manager
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        if (typeof gtag === 'function') {
          gtag('event', 'page_view', {
            page_title: `Sisgestion - ${event.urlAfterRedirects}`,
            page_path: event.urlAfterRedirects,
            page_location: window.location.href
          });
        }
      });
  }

  /**
   * Cierra sesión y redirige a la vista inicial
   */
  logout(): void {
    this.authService.logout();
    this.closeMobileMenu();
    this.router.navigate(['/']);
  }

  /**
   * Alternar menú responsive para móviles
   */
  toggleMobileMenu(): void {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

  /**
   * Cerrar menú responsive tras hacer clic
   */
  closeMobileMenu(): void {
    this.isMobileMenuOpen = false;
  }

  /**
   * Fallback visual si el logo local no carga
   */
  onLogoError(event: Event): void {
    const imgElement = event.target as HTMLImageElement;
    imgElement.src = 'assets/carrusel/palacio1.jpg';
  }
}