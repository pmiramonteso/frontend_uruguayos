import { TestBed } from '@angular/core/testing';

import { provideHttpClient } from '@angular/common/http';
import { AuthService, tokenCaducado } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AuthService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

describe('tokenCaducado', () => {
  // JWT de prueba (sin firma válida: solo importa la fecha de caducidad de la carga)
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
  });
  afterEach(() => localStorage.clear());

  const jwt = (exp?: number) => 'cabecera.' + btoa(JSON.stringify(exp === undefined ? {} : { exp })) + '.firma';

  it('caducado si la fecha exp ya ha pasado', () => {
    const ahora = Date.parse('2026-12-07T12:00:00Z');
    expect(tokenCaducado(jwt(ahora / 1000 - 60), ahora)).toBe(true);
    expect(tokenCaducado(jwt(ahora / 1000 + 3600), ahora)).toBe(false);
  });

  it('un token sin exp o que no se puede leer no se da por caducado (lo decide el backend)', () => {
    expect(tokenCaducado(jwt())).toBe(false);
    expect(tokenCaducado('esto-no-es-un-jwt')).toBe(false);
  });

  it('getToken cierra la sesión guardada si el token ha caducado', () => {
    localStorage.setItem('token', jwt(Date.now() / 1000 - 60));
    localStorage.setItem('user', JSON.stringify({ nombre: 'Paola' }));
    const auth = TestBed.inject(AuthService);
    expect(auth.getToken()).toBeNull();
    expect(auth.obtenerUsuario()).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });
});
