import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { KycService } from '../kyc/kyc.service';

export const kycGuard: CanActivateFn = () => {
  const kyc = inject(KycService);
  const router = inject(Router);
  const toKyc = router.createUrlTree(['/kyc']);

  // Always ask the server, so the answer is never stale.
  return kyc.loadStatus().pipe(
    map((s) => (s.status === 'VERIFIED' ? true : toKyc)),
    catchError(() => of(toKyc)),
  );
};
