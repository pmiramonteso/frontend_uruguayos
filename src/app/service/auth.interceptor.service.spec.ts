import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { AuthInterceptorService } from './auth.interceptor.service';

describe('AuthInterceptorService', () => {
  let service: AuthInterceptorService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [AuthInterceptorService, provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    });
    service = TestBed.inject(AuthInterceptorService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

describe('AuthInterceptorService registrado en la app', () => {
  it('añade el token a las peticiones a la API y, ante un 401, cierra la sesión', async () => {
    const { appConfig } = await import('../app.config');
    const { HttpClient } = await import('@angular/common/http');
    const { HttpTestingController, provideHttpClientTesting } = await import('@angular/common/http/testing');
    const { environment } = await import('../environments/environment');

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [...appConfig.providers, provideHttpClientTesting()] });
    localStorage.setItem('token', 'cabecera.' + btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 })) + '.firma');
    localStorage.setItem('user', JSON.stringify({ id_user: 1, nombre: 'Ana', roles: ['admin'] }));

    const http = TestBed.inject(HttpClient);
    const ctrl = TestBed.inject(HttpTestingController);

    http.get(`${environment.endpoint}user/todos`).subscribe({ error: () => {} });
    const req = ctrl.expectOne(`${environment.endpoint}user/todos`);
    expect(req.request.headers.get('Authorization')).toMatch(/^Bearer /);
    req.flush({ message: 'Token inválido o expirado' }, { status: 401, statusText: 'Unauthorized' });
    expect(localStorage.getItem('token')).toBeNull();

    // Con sesión válida, el token tampoco sale hacia otros dominios
    localStorage.setItem('token', 'cabecera.' + btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 })) + '.firma');
    http.get('https://otro-dominio.example/datos').subscribe();
    expect(ctrl.expectOne('https://otro-dominio.example/datos').request.headers.has('Authorization')).toBe(false);
    localStorage.clear();
  });
});
