import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../service/auth.service'; // Asegúrate de que la ruta sea correcta

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isLoggedIn()) {
    // El usuario no está logueado, redirige a la página de login.
    router.navigate(['/login']);
    return false;
  }

  const allowedRoles = route.data?.['roles'] as string[] | undefined;
  if (allowedRoles && allowedRoles.length > 0 && !authService.hasAnyRole(allowedRoles)) {
    // El usuario no tiene el rol requerido para esta ruta.
    router.navigate(['/']);
    return false;
  }

  // El usuario está logueado y autorizado, permite el acceso a la ruta.
  return true;
};