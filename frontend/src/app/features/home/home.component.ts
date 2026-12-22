import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { AuthService } from '../../core/auth/auth.service';
import { KycService } from '../../core/kyc/kyc.service';

@Component({
  selector: 'app-home',
  imports: [RouterLink, MatCardModule, MatButtonModule],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
})
export class HomeComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly kyc = inject(KycService);

  readonly kycStatus = this.kyc.status;

  ngOnInit(): void {
    this.kyc.loadStatus().subscribe({ error: () => {} });
  }
}
