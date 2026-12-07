import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, catchError, BehaviorSubject, tap, throwError } from 'rxjs';
import { environment } from '../environments/environment';
import { Access } from '../interface/access';

/** true si el JWT tiene fecha de caducidad (exp) y ya ha pasado. Un token que no se puede leer no se da por caducado: lo decide el backend. */
export function tokenCaducado(token: string, ahora = Date.now()): boolean {
  try {
    const carga = token.replace(/^Bearer /, '').split('.')[1];
    const json = JSON.parse(atob(carga.replace(/-/g, '+').replace(/_/g, '/')));
    return typeof json.exp === 'number' && json.exp * 1000 <= ahora;
  } catch {
    return false;
  }
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private apiUrl = `${environment.endpoint}`
  private usuarioLogueado = new BehaviorSubject<any>(this.obtenerUsuario());
  usuarioLogueado$ = this.usuarioLogueado.asObservable();

  constructor(private http: HttpClient) {}
  
  actualizarUsuarioLogueado() {
    const user = this.obtenerUsuario();
    console.log('Actualizando usuario logueado:', user);
    this.usuarioLogueado.next(user);
  }

  registro(formData: FormData): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}auth/registro`, formData).pipe(
      map((response) => response),
      catchError((error) => {
        console.error('Error en el registro:', error);
        throw error;
      })
    );
  }
 /*     map((response: Access) => {
        const { accessToken, data } = response;
  
        if (accessToken && data?.user) {
          console.log('Datos del usuario registrado:', data.user);
          
          localStorage.setItem('token', accessToken);
          localStorage.setItem('user', JSON.stringify(data.user));
        } else {
          console.error('La respuesta no contiene un token o datos de usuario válidos.');
        }
  
        return response;
      }),
      catchError(error => {
        console.error('Error en el registro:', error);
        throw error;
      })
    );
  }*/

  login(email: string, password: string): Observable<Access> {
    return this.http.post<Access>(`${this.apiUrl}auth/login`, { email, password }, { withCredentials: true }).pipe(
      tap(response => {
      
        if (response && response.data) {
          const token = response.data.accessToken;
          const user = response.data.user;

          if (token) {
            if (user && !Array.isArray(user.roles)) {
              user.roles = [user.roles];
            }
          localStorage.setItem('token', token);
          localStorage.setItem('user', JSON.stringify(user));
 
          const esAdmin = user?.roles?.includes('admin') ?? false;
          localStorage.setItem('isAdmin', JSON.stringify(esAdmin));
  
          this.actualizarUsuarioLogueado();
        } else {
          console.warn('Respuesta del login no contiene el token esperado');
        }
      }
      }),
      catchError(error => {
        console.error('Error en login:', error);
        return throwError(() => new Error('Error en login: ' + (error.error?.message || error.message)));
      })
    );
  }
  

  /**
   * El token de sesión (o null si no hay o ha caducado). El backend lo firma con una validez de
   * 2 horas: si ya ha caducado se cierra la sesión aquí, para que la web no siga actuando como si
   * hubiera alguien dentro y cada guardado falle con «Token inválido o expirado».
   */
  getToken(): string | null {
    const token = localStorage.getItem('token');
    if (token && tokenCaducado(token)) {
      this.cerrarSesionLocal();
      return null;
    }
    return token;
  }

  /** Borra la sesión guardada en el navegador (sin llamar al backend). */
  cerrarSesionLocal(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('isAdmin');
    // Puede llamarse mientras se crea el servicio, antes de existir usuarioLogueado
    this.usuarioLogueado?.next(null);
  }

  uploadPhoto(formData: FormData): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}user/upload-photo`, formData, { withCredentials: true }).pipe(
      map(response => {
      if (response.photo) {
        // Se guarda solo el nombre del archivo: cada componente monta la URL con environment.endpoint
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        user.photo = response.photo;
        localStorage.setItem('user', JSON.stringify(user));
        this.actualizarUsuarioLogueado();
      }
      return response;
      })
    );
  }

  isLoggedIn(): boolean {
    const loggedIn = !!this.getToken();
    console.log('¿Está logueado?:', loggedIn);
    return loggedIn;
  }
  
  obtenerUsuario(): any {
    // Sin token válido no hay sesión, aunque quede el usuario guardado de una sesión caducada
    if (!this.getToken()) return null;
    const usuarioStr = localStorage.getItem('user');
    try {
      const user = usuarioStr ? JSON.parse(usuarioStr) : null;
      return user;
    } catch (error) {
      console.error('Error al parsear usuario:', error);
      return null;
    }
  }

  solicitarCambioPassword(email: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}auth/forgot-password`, { email });
  }

  cambiarPassword(token: string, password: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}auth/change-password`, { token, password });
  }

  logout(): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}auth/logout`, {}, { withCredentials: true }).pipe(
      tap(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        this.usuarioLogueado.next(null);
      }),
      catchError(error => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        this.usuarioLogueado.next(null);
        throw error;
      })
    );
  }
}
