import { HttpInterceptorFn } from '@angular/common/http';
import { Observable } from 'rxjs';
import { timeout } from 'rxjs/operators';

/** Une lecture qui ne répond pas en 30 s échoue : l'écran affiche une erreur au lieu de tourner sans fin. */
const READ_TIMEOUT_MS = 30_000;

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('admin_token') : null;
  const isApiUrl = req.url.includes('/api/v1');

  if (token && isApiUrl && !req.headers.has('Authorization')) {
    const authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
    return withReadTimeout(req.method, next(authReq));
  }

  return withReadTimeout(req.method, next(req));
};

/** Seulement les lectures (GET) : un envoi de fichier ou un enregistrement peut durer plus longtemps. */
function withReadTimeout<T>(method: string, obs: Observable<T>): Observable<T> {
  return method === 'GET' ? obs.pipe(timeout(READ_TIMEOUT_MS)) : obs;
}
