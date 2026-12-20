import { Component, inject } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-home',
  imports: [MatCardModule],
  template: `
    <mat-card>
      <mat-card-header>
        <mat-card-title>
          Welcome{{ auth.user() ? ', ' + auth.user()!.name : '' }}
        </mat-card-title>
      </mat-card-header>
      <mat-card-content>
        <p>You are logged in. More features are coming soon.</p>
      </mat-card-content>
    </mat-card>
  `,
})
export class HomeComponent {
  readonly auth = inject(AuthService);
}
