import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

export interface PaymentProviderConfig {
  id?: string;
  provider: string; // 'WAVE' | 'ORANGE_MONEY' | 'MANUAL'
  enabled: boolean;
  mode: 'SANDBOX' | 'PRODUCTION';
  /** Champ de saisie : NOUVELLE clé API (vide = conserver celle enregistrée). */
  credentialsEncrypted?: string;
  /** Champ de saisie : NOUVEAU secret webhook (vide = conserver celui enregistré). */
  webhookSecretEncrypted?: string;
  /** Renvoyés par le serveur : une clé / un secret est déjà enregistré (jamais la valeur). */
  credentialsConfigured?: boolean;
  webhookSecretConfigured?: boolean;
  lastTestedAt?: string;
  lastTestStatus?: string;
}

/**
 * Moyens de paiement (Wave, Orange Money, Manuel) : API /admin/payment-providers.
 * L'ancienne adresse /payment-providers/config est désactivée (réponse 410) : la page
 * affichait « Erreur lors du chargement des configurations » pour tout le monde.
 */
@Injectable({
  providedIn: 'root'
})
export class FinanceConfigService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/admin/payment-providers`;

  getConfigs(): Observable<PaymentProviderConfig[]> {
    return this.http.get<any>(this.base).pipe(
      map((res) =>
        (res?.data || []).map((c: any) => ({
          id: c.id,
          provider: c.provider,
          enabled: !!c.enabled,
          mode: c.mode,
          credentialsConfigured: !!c.credentialsConfigured,
          webhookSecretConfigured: !!c.webhookSecretConfigured,
          lastTestedAt: c.lastTestedAt,
          lastTestStatus: c.lastTestStatus,
          // Les champs de saisie restent vides : les secrets ne reviennent jamais au navigateur
          credentialsEncrypted: '',
          webhookSecretEncrypted: '',
        }))
      )
    );
  }

  /** Enregistre clés + environnement, puis active ou désactive le moyen de paiement. */
  saveConfig(config: PaymentProviderConfig): Observable<any> {
    const apiKey = (config.credentialsEncrypted || '').trim();
    const webhookSecret = (config.webhookSecretEncrypted || '').trim();
    const body: any = { provider: config.provider, mode: config.mode };
    if (apiKey) body.credentials = { api_key: apiKey };
    if (webhookSecret) body.webhookSecret = webhookSecret;

    return this.http.post<any>(this.base, body).pipe(
      switchMap((saved) => {
        const alreadyEnabled = !!saved?.data?.enabled;
        if (config.enabled === alreadyEnabled) return of(saved);
        const action = config.enabled ? 'enable' : 'disable';
        return this.http.post<any>(`${this.base}/${config.provider}/${action}`, {});
      })
    );
  }
}
