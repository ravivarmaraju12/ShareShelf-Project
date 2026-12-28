import { HttpErrorResponse } from '@angular/common/http';

export function apiErrorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'Cannot reach the server. Please try again.';
    const body = err.error;
    if (body?.code === 'VALIDATION_ERROR' && Array.isArray(body.issues) && body.issues.length) {
      const first = body.issues[0];
      const field = Array.isArray(first.path) ? first.path.join('.') : '';
      return field ? `${field}: ${first.message}` : first.message;
    }
    if (typeof body?.message === 'string') return body.message;
  }
  return 'Something went wrong. Please try again.';
}
