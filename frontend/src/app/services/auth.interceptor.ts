import { HttpInterceptorFn } from '@angular/common/http';
import { readAndValidateStoredSession } from '../shared/utils/auth-session.util';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const user = readAndValidateStoredSession(typeof localStorage !== 'undefined' ? localStorage : null);
  const headersToSet: Record<string, string> = {};

  if (user && user.token) {
    headersToSet['Authorization'] = `Bearer ${user.token}`;
  }

  if (req.url.toLowerCase().includes('.ngrok')) {
    headersToSet['ngrok-skip-browser-warning'] = 'true';
  }

  if (Object.keys(headersToSet).length > 0) {
    return next(req.clone({ setHeaders: headersToSet }));
  }

  return next(req);
};
