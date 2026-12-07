import { Injectable, inject } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest
} from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, throwError } from 'rxjs';
import { AuthService } from '../service/auth.service';
import { ModalService } from './modal.service';
import { NotificacionesService } from './notificaciones.service';
import { environment } from '../environments/environment';

/**
 * Añade el token de sesión a las peticiones y, si el backend lo rechaza (401: token inválido o
 * caducado), cierra la sesión en el navegador, lleva a la portada con el formulario de entrar
 * abierto y avisa. Un 403 (sesión válida pero sin permiso) no cierra la sesión.
 */
@Injectable()
export class AuthInterceptorService implements HttpInterceptor {
  private authService = inject(AuthService);
  private router = inject(Router);
  private modal = inject(ModalService);
  private notificaciones = inject(NotificacionesService);
  /** Evita repetir el aviso si fallan a la vez varias peticiones con el mismo token */
  private avisando = false;

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    // El token solo va a la propia API, nunca a otros dominios
    const aLaApi = req.url.startsWith(environment.endpoint) || !/^https?:\/\//.test(req.url);
    const token = aLaApi ? this.authService.getToken() : null;
    const peticion = token
      ? req.clone({
          setHeaders: { Authorization: token.startsWith('Bearer ') ? token : `Bearer ${token}` },
          withCredentials: true,
        })
      : req;

    return next.handle(peticion).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status === 401 && token) {
          this.sesionCaducada();
        }
        return throwError(() => error);
      })
    );
  }

  private sesionCaducada(): void {
    if (this.avisando) return;
    this.avisando = true;
    this.authService.cerrarSesionLocal();
    // El aviso, después de navegar: así no lo tapa el mensaje de error del componente que hizo la petición
    this.router.navigate(['/home']).then(() => {
      this.notificaciones.mostrarError('Tu sesión ha caducado. Vuelve a entrar para seguir.', 6000);
      this.modal.openModal();
      this.avisando = false;
    });
  }
}
