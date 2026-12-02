import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environments/environment';
import { MOBILE_KIT } from '../../../../shared/components/mobile-kit/mobile-kit';
import { RbacService } from '../../../../core/services/rbac.service';

@Component({
  selector: 'app-provider-manager',
  standalone: true,
  imports: [CommonModule, FormsModule, ...MOBILE_KIT],
  template: `
    <div class="space-y-6">
      <!-- ===== Téléphone : présentation de la page Adhérents ===== -->
      <div class="md:hidden">
        <app-m-hero icon="fa-credit-card" title="Moyens de Paiement" subtitle="Configurez les connecteurs de paiement (Wave, Orange Money, Manuel)" [loading]="isLoading" (refresh)="loadConfigs()"></app-m-hero>
        <div class="m-stats">
          <app-m-stat icon="fa-solid fa-credit-card" [value]="providers.length" label="Moyens de paiement"></app-m-stat>
          <app-m-stat icon="fa-solid fa-toggle-on" tone="blue" [value]="countEnabled(true)" label="Activés"></app-m-stat>
          <app-m-stat icon="fa-solid fa-rocket" tone="teal" [value]="countMode('PRODUCTION')" label="En production"></app-m-stat>
          <app-m-stat icon="fa-solid fa-flask" tone="amber" [value]="countMode('SANDBOX')" label="En test (Sandbox)"></app-m-stat>
        </div>
        <app-m-search [(value)]="searchTerm" placeholder="Rechercher un moyen de paiement..."></app-m-search>
        <div class="m-chips chip-scroller">
          <app-m-chip [primary]="true" icon="fa-solid fa-table-cells-large" label="Tous" allLabel="Tous" [options]="etatOptions" [(value)]="filterEtat"></app-m-chip>
          <button *ngIf="searchTerm || filterEtat" (click)="resetFilters()" class="shrink-0 rounded-full flex items-center gap-2 px-3 py-2 text-[13px] font-bold bg-[#e6f3eb] text-[#0b7a35] border border-[#d1e8d9]">
            <i class="fa-solid fa-filter-circle-xmark text-xs"></i> Effacer
          </button>
        </div>

        <!-- Liste en cartes : téléphone -->
        <div class="m-list">
          <app-m-card *ngFor="let provider of filteredProviders" [title]="provider.name" icon="fa-solid fa-credit-card"
            [avatarClass]="provider.enabled ? '' : 'bg-gray-300'"
            [badge]="provider.enabled ? 'Activé' : 'Désactivé'" [badgeClass]="provider.enabled ? 'bg-[#e6f3eb] text-[#0b7a35]' : 'bg-gray-100 text-gray-500'" (tap)="openSheet(provider)">
            <p><i class="fa-solid fa-server"></i><span>{{ provider.mode === 'PRODUCTION' ? 'Production' : 'Sandbox (test)' }}</span></p>
            <p><i class="fa-solid fa-key"></i><span>{{ provider.id === 'MANUAL' ? 'Aucune clé nécessaire' : 'Clé API et secret webhook' }}</span></p>
          </app-m-card>
          <div *ngIf="filteredProviders.length === 0" class="m-empty">Aucun moyen de paiement ne correspond à ces filtres</div>
        </div>
      </div>

      <!-- Fiche d'actions : téléphone -->
      <app-m-sheet [open]="!!sheet" [label]="'Actions pour ' + (sheet?.name || '')" (closed)="closeSheet()">
        <ng-container *ngIf="sheet">
          <div class="m-sheet-head">
            <div class="m-sheet-avatar" [ngClass]="sheet.enabled ? '' : '!bg-none bg-gray-300'"><i class="fa-solid fa-credit-card"></i></div>
            <p class="m-sheet-title flex-1 min-w-0">{{ sheet.name }}</p>
            <span class="text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0"
              [ngClass]="sheet.mode === 'PRODUCTION' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'">{{ sheet.mode }}</span>
          </div>
          <div class="m-sheet-info">
            <p><i class="fa-solid fa-power-off"></i>{{ sheet.enabled ? 'Activé' : 'Désactivé' }}</p>
            <p><i class="fa-solid fa-server"></i>Mode : {{ sheet.mode }}</p>
          </div>
          <p *ngIf="!canEdit" class="text-[12px] text-gray-500 bg-gray-50 rounded-xl p-3 mb-4"><i class="fa-solid fa-lock mr-1"></i> Consultation seule : votre profil ne permet pas de modifier les moyens de paiement.</p>
          <div *ngIf="sheet.id !== 'MANUAL' && canEdit" class="space-y-3 mb-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Clé API / Token (Masqué)</label>
              <input type="password" [(ngModel)]="sheet.credentials" placeholder="Entrez la nouvelle clé pour modifier..."
                     class="w-full rounded-lg border-gray-300 focus:border-[#022c16] focus:ring-[#022c16] text-sm">
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Webhook Secret</label>
              <input type="password" [(ngModel)]="sheet.webhookSecret" placeholder="Secret Webhook..."
                     class="w-full rounded-lg border-gray-300 focus:border-[#022c16] focus:ring-[#022c16] text-sm">
            </div>
          </div>
          <div *ngIf="canEdit" class="m-actions">
            <button *ngIf="sheet.id !== 'MANUAL'" (click)="saveConfig(sheet)" class="m-btn-primary"><i class="fa-solid fa-floppy-disk"></i> Enregistrer Config</button>
            <button (click)="toggleProvider(sheet)" [ngClass]="sheet.enabled ? 'm-btn-danger' : 'm-btn-soft'">
              <i class="fa-solid" [ngClass]="sheet.enabled ? 'fa-toggle-off' : 'fa-toggle-on'"></i> {{ sheet.enabled ? 'Désactiver' : 'Activer' }}
            </button>
          </div>
        </ng-container>
      </app-m-sheet>

      <!-- Header (tablette et ordinateur) -->
      <div class="hidden md:flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
        <div class="flex items-center gap-4 min-w-0">
          <div class="w-14 h-14 rounded-2xl bg-[#e6f3eb] flex items-center justify-center shrink-0">
            <i class="fa-solid fa-credit-card text-[#008d36] text-2xl"></i>
          </div>
          <div class="min-w-0">
            <h2 class="text-2xl font-black text-gray-900 tracking-tight">Moyens de Paiement</h2>
            <p class="text-[13px] text-gray-500 font-medium mt-0.5">Configurez les connecteurs de paiement (Wave, Orange Money, Manuel)</p>
          </div>
        </div>
      </div>

      <div class="hidden md:grid grid-cols-1 md:grid-cols-2 gap-6">
        <div *ngFor="let provider of providers" class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div class="p-6 border-b border-gray-100 flex items-center justify-between">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                   [class.bg-[#022c16]]="provider.enabled" [class.text-white]="provider.enabled"
                   [class.bg-gray-100]="!provider.enabled" [class.text-gray-400]="!provider.enabled">
                <i class="fa-solid fa-credit-card"></i>
              </div>
              <div>
                <h3 class="font-bold text-gray-900">{{ provider.name }}</h3>
                <span class="text-xs px-2 py-0.5 rounded-full"
                      [class.bg-green-100]="provider.mode === 'PRODUCTION'" [class.text-green-700]="provider.mode === 'PRODUCTION'"
                      [class.bg-yellow-100]="provider.mode === 'SANDBOX'" [class.text-yellow-700]="provider.mode === 'SANDBOX'">
                  {{ provider.mode }}
                </span>
              </div>
            </div>
            
            <label class="relative inline-flex items-center" [class.cursor-pointer]="canEdit" [class.opacity-60]="!canEdit" [title]="canEdit ? '' : 'Consultation seule'">
              <input type="checkbox" class="sr-only peer" [checked]="provider.enabled" [disabled]="!canEdit" (change)="toggleProvider(provider)">
              <div class="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#022c16]"></div>
            </label>
          </div>
          
          <p *ngIf="!canEdit && provider.id !== 'MANUAL'" class="px-6 py-4 text-[13px] text-gray-500"><i class="fa-solid fa-lock mr-1"></i> Consultation seule : votre profil ne permet pas de modifier les clés de ce moyen de paiement.</p>
          <div class="p-6 space-y-4" *ngIf="provider.id !== 'MANUAL' && canEdit">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Clé API / Token (Masqué)</label>
              <input type="password" [(ngModel)]="provider.credentials" placeholder="Entrez la nouvelle clé pour modifier..." 
                     class="w-full rounded-lg border-gray-300 focus:border-[#022c16] focus:ring-[#022c16] sm:text-sm">
            </div>
            
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Webhook Secret</label>
              <input type="password" [(ngModel)]="provider.webhookSecret" placeholder="Secret Webhook..." 
                     class="w-full rounded-lg border-gray-300 focus:border-[#022c16] focus:ring-[#022c16] sm:text-sm">
            </div>
            
            <div class="flex justify-end">
              <button (click)="saveConfig(provider)" class="px-4 py-2 bg-[#022c16] text-white rounded-lg text-sm font-medium hover:bg-[#011a0d] transition-colors">
                Enregistrer Config
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class ProviderManagerComponent implements OnInit {
  providers: any[] = [
    { id: 'MANUAL', name: 'Paiement Manuel', enabled: true, mode: 'PRODUCTION' },
    { id: 'WAVE', name: 'Wave Mobile Money', enabled: false, mode: 'SANDBOX' },
    { id: 'ORANGE_MONEY', name: 'Orange Money', enabled: false, mode: 'SANDBOX' }
  ];

  /** Modifier les moyens de paiement exige « finance.providers.write » (vérifié aussi par le serveur). */
  get canEdit(): boolean { return this.rbac.hasPermission('finance.providers.write'); }

  constructor(private http: HttpClient, private rbac: RbacService) {}

  ngOnInit() {
    this.loadConfigs();
  }

  loadConfigs() {
    this.isLoading = true;
    this.http.get<any>(`${environment.apiUrl}/admin/payment-providers`).subscribe({
      error: () => { this.isLoading = false; },
      next: (res) => {
        this.isLoading = false;
        if (res.success && res.data) {
          res.data.forEach((config: any) => {
            const p = this.providers.find(x => x.id === config.provider);
            if (p) {
              p.enabled = config.enabled;
              p.mode = config.mode;
            }
          });
        }
      }
    });
  }

  // === Téléphone : recherche, filtre, statistiques, fiche d'actions ===
  isLoading = false;
  searchTerm = '';
  filterEtat = '';
  sheet: any = null;
  readonly etatOptions = [
    { value: 'on', label: 'Activés' },
    { value: 'off', label: 'Désactivés' },
  ];
  countEnabled(on: boolean): number { return this.providers.filter((p) => !!p.enabled === on).length; }
  countMode(mode: string): number { return this.providers.filter((p) => p.mode === mode).length; }
  get filteredProviders(): any[] {
    const q = this.searchTerm.trim().toLowerCase();
    return this.providers.filter((p) =>
      (!this.filterEtat || (this.filterEtat === 'on') === !!p.enabled) &&
      (!q || [p.name, p.id, p.mode].some((v) => String(v || '').toLowerCase().includes(q))));
  }
  resetFilters() { this.searchTerm = ''; this.filterEtat = ''; }
  openSheet(p: any) { this.sheet = p; }
  closeSheet() { this.sheet = null; }

  toggleProvider(provider: any) {
    provider.enabled = !provider.enabled;
    this.saveConfig(provider);
  }

  saveConfig(provider: any) {
    this.http.post<any>(`${environment.apiUrl}/admin/payment-providers`, {
      provider: provider.id,
      enabled: provider.enabled,
      mode: provider.mode,
      credentials: provider.credentials ? { token: provider.credentials } : undefined,
      webhookSecret: provider.webhookSecret
    }).subscribe({
      next: (res) => {
        if (res.success) {
          alert('Configuration sauvegardée avec succès');
          provider.credentials = '';
          provider.webhookSecret = '';
        }
      }
    });
  }
}
