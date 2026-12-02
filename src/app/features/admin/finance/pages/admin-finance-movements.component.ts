import { Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FinanceMovementsService, FinancialMovement } from '../../../../core/services/finance-movements.service';
import { MOBILE_KIT } from '../../../../shared/components/mobile-kit/mobile-kit';

@Component({
  selector: 'app-admin-finance-movements',
  standalone: true,
  imports: [CommonModule, FormsModule, ...MOBILE_KIT],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="animate-fade-in-up">
      <!-- ===== Téléphone : présentation de la page Adhérents ===== -->
      <app-m-hero icon="fa-clock-rotate-left" title="Journal des mouvements" subtitle="Historique complet des transactions financières" [loading]="isLoading" (refresh)="loadMovements()"></app-m-hero>
      <div class="m-stats">
        <app-m-stat icon="fa-solid fa-list" tone="blue" [value]="meta?.total ?? movements.length" label="Mouvements"></app-m-stat>
        <app-m-stat icon="fa-regular fa-file-lines" tone="gray" [value]="(meta?.page || 1) + ' / ' + (meta?.totalPages || 1)" label="Page"></app-m-stat>
        <app-m-stat icon="fa-solid fa-arrow-down" tone="green" [value]="countDirection('CREDIT')" label="Crédits (page)"></app-m-stat>
        <app-m-stat icon="fa-solid fa-arrow-up" tone="red" [value]="countDirection('DEBIT')" label="Débits (page)"></app-m-stat>
        <ng-container *ngIf="meta">
          <app-m-stat icon="fa-solid fa-arrow-down" tone="green" [value]="'+ ' + formatCurrency(meta.pageCredit)" label="Crédit de la page" [wide]="true"></app-m-stat>
          <app-m-stat icon="fa-solid fa-arrow-up" tone="red" [value]="'- ' + formatCurrency(meta.pageDebit)" label="Débit de la page" [wide]="true"></app-m-stat>
          <app-m-stat icon="fa-solid fa-scale-balanced" tone="gray" [value]="formatCurrency(meta.pageNet)" label="Net de la page" [wide]="true"></app-m-stat>
        </ng-container>
      </div>
      <app-m-search [(value)]="searchTerm" placeholder="Rechercher un mouvement..."></app-m-search>
      <div class="m-chips chip-scroller">
        <app-m-chip [primary]="true" icon="fa-solid fa-arrow-right-arrow-left" label="Tous les flux" allLabel="Tous les flux" [options]="directionOptions" [value]="filters.direction" (valueChange)="filters.direction=$event; loadMovements()"></app-m-chip>
        <app-m-chip icon="fa-solid fa-layer-group" label="Source" allLabel="Toutes les sources" [options]="sourceOptions" [value]="filters.sourceType" (valueChange)="filters.sourceType=$event; loadMovements()"></app-m-chip>
        <button *ngIf="searchTerm || filters.direction || filters.sourceType" (click)="resetFilters()" class="shrink-0 rounded-full flex items-center gap-2 px-3 py-2 text-[13px] font-bold bg-[#e6f3eb] text-[#0b7a35] border border-[#d1e8d9]">
          <i class="fa-solid fa-filter-circle-xmark text-xs"></i> Effacer
        </button>
      </div>

      <!-- Liste en cartes : téléphone -->
      <div class="m-list">
        <div *ngIf="isLoading" class="m-empty"><i class="fa-solid fa-circle-notch fa-spin text-[#008d36]"></i> Chargement...</div>
        <ng-container *ngIf="!isLoading">
          <app-m-card *ngFor="let m of filteredMovements" [title]="(m.direction === 'CREDIT' ? '+ ' : '- ') + formatCurrency(m.amount)"
            [icon]="m.direction === 'CREDIT' ? 'fa-solid fa-arrow-down' : 'fa-solid fa-arrow-up'"
            [avatarClass]="m.direction === 'CREDIT' ? 'bg-gradient-to-br from-[#0b7a35] to-[#008d36]' : 'bg-gradient-to-br from-red-500 to-red-600'"
            [badge]="m.type" [badgeClass]="m.direction === 'CREDIT' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'" (tap)="openSheet(m)">
            <p><i class="fa-regular fa-calendar"></i><span>{{ formatDate(m.createdAt) }}</span></p>
            <p><i class="fa-solid fa-layer-group"></i><span>{{ m.sourceType }}</span></p>
            <p><i class="fa-solid fa-wallet"></i><span>{{ m.account?.name || 'Inconnu' }}</span></p>
          </app-m-card>
          <div *ngIf="filteredMovements.length === 0" class="m-empty">Aucun mouvement trouvé pour ces filtres.</div>
        </ng-container>
      </div>

      <!-- Fiche de détail : téléphone -->
      <app-m-sheet [open]="!!sheet" label="Détail du mouvement" (closed)="closeSheet()">
        <ng-container *ngIf="sheet">
          <div class="m-sheet-head">
            <div class="m-sheet-avatar" [ngClass]="sheet.direction === 'CREDIT' ? '' : '!from-red-500 !to-red-600'"><i class="fa-solid" [ngClass]="sheet.direction === 'CREDIT' ? 'fa-arrow-down' : 'fa-arrow-up'"></i></div>
            <p class="m-sheet-title flex-1 min-w-0" [ngClass]="sheet.direction === 'CREDIT' ? '!text-green-600' : '!text-red-600'">{{ sheet.direction === 'CREDIT' ? '+' : '-' }} {{ formatCurrency(sheet.amount) }}</p>
            <span class="text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0" [ngClass]="sheet.direction === 'CREDIT' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'">{{ sheet.type }}</span>
          </div>
          <div class="m-sheet-info">
            <p><i class="fa-regular fa-calendar"></i>{{ formatDate(sheet.createdAt) }}</p>
            <p><i class="fa-solid fa-arrow-right-arrow-left"></i>{{ sheet.direction === 'CREDIT' ? 'Crédit (+)' : 'Débit (-)' }}</p>
            <p><i class="fa-solid fa-layer-group"></i>Source : {{ sheet.sourceType }}</p>
            <p *ngIf="sheet.externalReference"><i class="fa-solid fa-hashtag"></i><span class="font-mono break-all">Réf : {{ sheet.externalReference }}</span></p>
            <p *ngIf="sheet.internalReference"><i class="fa-solid fa-barcode"></i><span class="font-mono break-all">Réf. interne : {{ sheet.internalReference }}</span></p>
            <p><i class="fa-solid fa-wallet"></i><span class="flex items-center gap-2"><span class="w-2 h-2 rounded-full" [ngClass]="getAccountColor(sheet.account?.type)"></span>{{ sheet.account?.name || 'Inconnu' }}</span></p>
          </div>
        </ng-container>
      </app-m-sheet>

      <!-- Header (tablette et ordinateur) -->
      <div class="hidden md:flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
        <div class="flex items-center gap-4 min-w-0">
          <div class="w-14 h-14 rounded-2xl bg-[#e6f3eb] flex items-center justify-center shrink-0">
            <i class="fa-solid fa-clock-rotate-left text-[#008d36] text-2xl"></i>
          </div>
          <div class="min-w-0">
            <h2 class="text-2xl font-black text-gray-900 tracking-tight">Journal des mouvements</h2>
            <p class="text-[13px] text-gray-500 font-medium mt-0.5">Historique complet des transactions financières</p>
          </div>
        </div>
      </div>

      <!-- Filtres -->
      <div class="hidden md:block bg-white border border-gray-100 rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.02)] p-6 mb-6">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <!-- Flux -->
          <div>
            <label class="block text-[11px] font-black text-gray-500 uppercase tracking-wide mb-2">FLUX</label>
            <div class="relative">
              <select [(ngModel)]="filters.direction" (change)="loadMovements()" class="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-[13px] font-semibold text-gray-700 focus:outline-none focus:border-[#022c16] appearance-none">
                <option value="">Tous les flux</option>
                <option value="CREDIT">Crédit (+)</option>
                <option value="DEBIT">Débit (-)</option>
              </select>
              <i class="fa-solid fa-arrow-right-arrow-left absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"></i>
              <i class="fa-solid fa-chevron-down absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-[10px] pointer-events-none"></i>
            </div>
          </div>

          <!-- Source -->
          <div>
            <label class="block text-[11px] font-black text-gray-500 uppercase tracking-wide mb-2">SOURCE</label>
            <div class="relative">
              <select [(ngModel)]="filters.sourceType" (change)="loadMovements()" class="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-[13px] font-semibold text-gray-700 focus:outline-none focus:border-[#022c16] appearance-none">
                <option value="">Toutes les sources</option>
                <option value="PAYMENT">Paiement / Cotisation</option>
                <option value="EXPENSE">Dépense</option>
                <option value="REFUND">Remboursement</option>
              </select>
              <i class="fa-solid fa-layer-group absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"></i>
              <i class="fa-solid fa-chevron-down absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-[10px] pointer-events-none"></i>
            </div>
          </div>
        </div>
      </div>

      <!-- Résumé de la page (si données dispo) -->
      <div class="hidden md:grid grid-cols-1 md:grid-cols-3 gap-6 mb-8" *ngIf="meta">
        <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p class="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Crédit de la page</p>
            <h3 class="text-xl font-black text-green-600">+ {{ formatCurrency(meta.pageCredit) }}</h3>
          </div>
          <div class="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center text-green-600">
            <i class="fa-solid fa-arrow-down"></i>
          </div>
        </div>
        <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p class="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Débit de la page</p>
            <h3 class="text-xl font-black text-red-600">- {{ formatCurrency(meta.pageDebit) }}</h3>
          </div>
          <div class="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center text-red-600">
            <i class="fa-solid fa-arrow-up"></i>
          </div>
        </div>
        <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p class="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Net de la page</p>
            <h3 class="text-xl font-black text-gray-900">{{ formatCurrency(meta.pageNet) }}</h3>
          </div>
          <div class="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-600">
            <i class="fa-solid fa-scale-balanced"></i>
          </div>
        </div>
      </div>

      <div class="hidden md:block bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div *ngIf="isLoading" class="p-10 flex justify-center">
          <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-[#022c16]"></div>
        </div>

        <div *ngIf="!isLoading && movements.length === 0" class="p-10 text-center text-gray-500">
          Aucun mouvement trouvé pour ces filtres.
        </div>

        <div class="overflow-x-auto" *ngIf="!isLoading && movements.length > 0">
          <table class="w-full text-left text-sm">
            <thead class="bg-gray-50 text-gray-500 border-b border-gray-100 uppercase tracking-wider text-[11px]">
              <tr>
                <th class="px-6 py-4 font-bold">Date & Heure</th>
                <th class="px-6 py-4 font-bold">Type / Direction</th>
                <th class="px-6 py-4 font-bold">Détails Source</th>
                <th class="px-6 py-4 font-bold">Compte Affecté</th>
                <th class="px-6 py-4 font-bold text-right">Montant</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-50">
              <tr *ngFor="let m of movements" class="hover:bg-gray-50 transition-colors">
                <td class="px-6 py-4 text-gray-500 font-medium">
                  {{ formatDate(m.createdAt) }}
                </td>
                <td class="px-6 py-4">
                  <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider"
                        [ngClass]="m.direction === 'CREDIT' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'">
                    <i class="fa-solid" [ngClass]="m.direction === 'CREDIT' ? 'fa-arrow-down' : 'fa-arrow-up'"></i>
                    {{ m.type }}
                  </span>
                </td>
                <td class="px-6 py-4">
                  <div class="font-bold text-gray-900 text-xs">{{ m.sourceType }}</div>
                  <div class="text-[11px] font-mono text-gray-400 mt-1" *ngIf="m.externalReference">Réf: {{ m.externalReference }}</div>
                </td>
                <td class="px-6 py-4 text-gray-600 text-xs font-medium">
                  <div class="flex items-center gap-2">
                    <div class="w-2 h-2 rounded-full" [ngClass]="getAccountColor(m.account?.type)"></div>
                    {{ m.account?.name || 'Inconnu' }}
                  </div>
                </td>
                <td class="px-6 py-4 text-right font-black text-sm" [ngClass]="m.direction === 'CREDIT' ? 'text-green-600' : 'text-red-600'">
                  {{ m.direction === 'CREDIT' ? '+' : '-' }} {{ formatCurrency(m.amount) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      
      <!-- Pagination (simplifiée) -->
      <div class="mt-6 flex justify-between items-center gap-2" *ngIf="meta && meta.totalPages > 1">
        <button (click)="changePage(-1)" [disabled]="meta.page === 1" class="px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-bold disabled:opacity-50 hover:bg-gray-50">Précédent</button>
        <span class="text-sm text-gray-500 font-medium">Page {{ meta.page }} sur {{ meta.totalPages }}</span>
        <button (click)="changePage(1)" [disabled]="meta.page === meta.totalPages" class="px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-bold disabled:opacity-50 hover:bg-gray-50">Suivant</button>
      </div>

    </div>
  `
})
export class AdminFinanceMovementsComponent implements OnInit {
  movements: FinancialMovement[] = [];
  meta: any = null;
  isLoading = true;
  
  filters = {
    page: 1,
    limit: 50,
    direction: '',
    sourceType: ''
  };

  constructor(
    private movementsService: FinanceMovementsService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.loadMovements();
  }

  loadMovements() {
    this.isLoading = true;
    this.cdr.markForCheck();
    this.movementsService.getMovements(this.filters).subscribe({
      next: (res) => {
        this.movements = res.data;
        this.meta = res.meta;
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error(err);
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  changePage(delta: number) {
    if (!this.meta) return;
    const newPage = this.meta.page + delta;
    if (newPage >= 1 && newPage <= this.meta.totalPages) {
      this.filters.page = newPage;
      this.loadMovements();
    }
  }

  // === Téléphone : recherche, filtres en pastilles, fiche de détail ===
  searchTerm = '';
  sheet: FinancialMovement | null = null;
  readonly directionOptions = [
    { value: 'CREDIT', label: 'Crédit (+)' },
    { value: 'DEBIT', label: 'Débit (-)' },
  ];
  readonly sourceOptions = [
    { value: 'PAYMENT', label: 'Paiement / Cotisation' },
    { value: 'EXPENSE', label: 'Dépense' },
    { value: 'REFUND', label: 'Remboursement' },
  ];

  get filteredMovements(): FinancialMovement[] {
    const q = this.searchTerm.trim().toLowerCase();
    if (!q) return this.movements;
    return this.movements.filter((m) =>
      [m.type, m.sourceType, m.externalReference, m.internalReference, m.account?.name].some((v) => String(v ?? '').toLowerCase().includes(q)));
  }

  countDirection(d: string): number { return this.movements.filter((m) => m.direction === d).length; }

  resetFilters() {
    const reload = !!(this.filters.direction || this.filters.sourceType);
    this.searchTerm = '';
    this.filters.direction = '';
    this.filters.sourceType = '';
    if (reload) this.loadMovements(); else this.cdr.markForCheck();
  }
  openSheet(m: FinancialMovement) { this.sheet = m; this.cdr.markForCheck(); }
  closeSheet() { this.sheet = null; this.cdr.markForCheck(); }

  formatCurrency(value: number): string {
    if (value === undefined || value === null) return '0 XOF';
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(value);
  }

  formatDate(dateString: string): string {
    const d = new Date(dateString);
    return new Intl.DateTimeFormat('fr-FR', { 
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    }).format(d);
  }

  getAccountColor(type?: string) {
    switch (type) {
      case 'WAVE': return 'bg-blue-500';
      case 'ORANGE_MONEY': return 'bg-orange-500';
      case 'CAISSE': return 'bg-gray-500';
      case 'BANQUE': return 'bg-indigo-500';
      default: return 'bg-gray-300';
    }
  }
}
