export class AppError extends Error {
  constructor(public status: number, message: string, public code: string) {
    super(message);
  }
}

export const BadRequest = (m: string) => new AppError(400, m, 'BAD_REQUEST');
export const Unauthorized = (m = 'Unauthorized') => new AppError(401, m, 'UNAUTHORIZED');
export const Forbidden = (m = 'Forbidden') => new AppError(403, m, 'FORBIDDEN');
export const NotFound = (m = 'Not found') => new AppError(404, m, 'NOT_FOUND');
export const Conflict = (m: string) => new AppError(409, m, 'CONFLICT');
export const TooManyRequests = (m: string, code = 'TOO_MANY_REQUESTS') => new AppError(429, m, code);
export const BadGateway = (m: string, code = 'BAD_GATEWAY') => new AppError(502, m, code);