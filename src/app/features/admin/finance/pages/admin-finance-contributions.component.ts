import { Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FinanceContributionsService, Contribution } from '../../../../core/services/finance-contributions.service';
import { HasPermissionDirective } from '../../../../shared/directives/has-permission.directive';
import { MOBILE_KIT } from '../../../../shared/components/mobile-kit/mobile-kit';

@Component({
  selector: 'app-admin-finance-contributions',
  standalone: true,
  imports: [CommonModule, FormsModule, HasPermissionDirective, ...MOBILE_KIT],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="animate-fade-in-up">
      <!-- ===== Téléphone : présentation de la page Adhérents ===== -->
      <app-m-hero icon="fa-hand-holding-dollar" title="Cotisations" subtitle="Suivi des cotisations des membres" [loading]="isLoading" (refresh)="loadContributions()"></app-m-hero>
      <div class="m-stats">
        <app-m-stat icon="fa-solid fa-hand-holding-dollar" [value]="contributions.length" label="Cotisations"></app-m-stat>
        <app-m-stat icon="fa-regular fa-circle-check" tone="blue" [value]="countStatus('PAYEE')" label="Payées"></app-m-stat>
        <app-m-stat icon="fa-solid fa-hourglass-half" tone="amber" [value]="countStatus('EN_ATTENTE')" label="En attente"></app-m-stat>
        <app-m-stat icon="fa-solid fa-circle-half-stroke" tone="violet" [value]="countStatus('PARTIELLEMENT_PAYEE')" label="Partielles"></app-m-stat>
        <app-m-stat icon="fa-solid fa-coins" tone="green" [value]="formatCurrency(totalPaid)" [label]="'Total payé sur ' + formatCurrency(totalExpected) + ' attendus'" [wide]="true"></app-m-stat>
      </div>
      <app-m-search [(value)]="searchTerm" placeholder="Rechercher un membre..."></app-m-search>
      <div class="m-chips chip-scroller">
        <app-m-chip [primary]="true" icon="fa-solid fa-table-cells-large" label="Tous" allLabel="Tous les statuts" [options]="statusOptions" [value]="statusFilter" (valueChange)="statusFilter=$event; loadContributions()"></app-m-chip>
        <button *ngIf="searchTerm || statusFilter" (click)="resetFilters()" class="shrink-0 rounded-full flex items-center gap-2 px-3 py-2 text-[13px] font-bold bg-[#e6f3eb] text-[#0b7a35] border border-[#d1e8d9]">
          <i class="fa-solid fa-filter-circle-xmark text-xs"></i> Effacer
        </button>
      </div>

      <!-- Liste en cartes : téléphone -->
      <div class="m-list mb-8">
        <div *ngIf="isLoading" class="m-empty"><i class="fa-solid fa-circle-notch fa-spin text-[#008d36]"></i> Chargement...</div>
        <ng-container *ngIf="!isLoading">
          <app-m-card *ngFor="let c of filteredContributions" [title]="memberName(c)" icon="fa-solid fa-hand-holding-dollar"
            [badge]="statusLabel(c.status)" [badgeClass]="getStatusClass(c.status)" (tap)="openSheet(c)">
            <p><i class="fa-regular fa-calendar"></i><span>Année {{ c.year }}</span></p>
            <p><i class="fa-solid fa-coins"></i><span>{{ formatCurrency(c.totalPaid) }} payé sur {{ formatCurrency(c.expectedAmount) }}</span></p>
            <p *ngIf="c.member?.telephone"><i class="fa-solid fa-phone"></i><span>{{ c.member?.telephone }}</span></p>
          </app-m-card>
          <div *ngIf="filteredContributions.length === 0" class="m-empty">Aucune cotisation trouvée.</div>
        </ng-container>
      </div>

      <!-- Fiche d'actions : téléphone -->
      <app-m-sheet [open]="!!sheet" [label]="'Actions pour ' + (sheet ? memberName(sheet) : '')" (closed)="closeSheet()">
        <ng-container *ngIf="sheet">
          <div class="m-sheet-head">
            <div class="m-sheet-avatar"><i class="fa-solid fa-hand-holding-dollar"></i></div>
            <p class="m-sheet-title flex-1 min-w-0">{{ memberName(sheet) }}</p>
            <span class="text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0" [ngClass]="getStatusClass(sheet.status)">{{ statusLabel(sheet.status) }}</span>
          </div>
          <div class="m-sheet-info">
            <p *ngIf="sheet.member?.telephone"><i class="fa-solid fa-phone"></i>{{ sheet.member?.telephone }}</p>
            <p><i class="fa-regular fa-calendar"></i>Année {{ sheet.year }}</p>
            <p><i class="fa-solid fa-bullseye"></i>Montant attendu : {{ formatCurrency(sheet.expectedAmount) }}</p>
            <p><i class="fa-solid fa-coins"></i>Payé : {{ formatCurrency(sheet.totalPaid) }}</p>
            <p *ngIf="sheet.remainingAmount !== undefined && sheet.remainingAmount !== null"><i class="fa-solid fa-scale-balanced"></i>Reste : {{ formatCurrency(sheet.remainingAmount) }}</p>
            <p *ngIf="sheet.dueDate"><i class="fa-regular fa-clock"></i>Échéance : {{ sheet.dueDate | date:'dd/MM/yyyy' }}</p>
            <p *ngIf="sheet.notes"><i class="fa-regular fa-note-sticky"></i>{{ sheet.notes }}</p>
          </div>
          <div class="m-actions">
            <button *appHasPermission="'finance.contributions.write'" (click)="sheetCancel()" [disabled]="sheet.status === 'PAYEE' || sheet.status === 'ANNULEE'" class="m-btn-danger"><i class="fa-solid fa-ban"></i> Annuler la cotisation</button>
          </div>
        </ng-container>
      </app-m-sheet>

      <!-- Header (tablette et ordinateur) -->
      <div class="hidden md:flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
        <div class="flex items-center gap-4 min-w-0">
          <div class="w-14 h-14 rounded-2xl bg-[#e6f3eb] flex items-center justify-center shrink-0">
            <i class="fa-solid fa-hand-holding-dollar text-[#008d36] text-2xl"></i>
          </div>
          <div class="min-w-0">
            <h2 class="text-2xl font-black text-gray-900 tracking-tight">Cotisations</h2>
            <p class="text-[13px] text-gray-500 font-medium mt-0.5">Suivi des cotisations des membres</p>
          </div>
        </div>
      </div>

      <!-- Filtres -->
      <div class="hidden md:block bg-white border border-gray-100 rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.02)] p-6 mb-6">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <!-- Statut -->
          <div>
            <label class="block text-[11px] font-black text-gray-500 uppercase tracking-wide mb-2">STATUT</label>
            <div class="relative">
              <select [(ngModel)]="statusFilter" (change)="loadContributions()" class="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-[13px] font-semibold text-gray-700 focus:outline-none focus:border-[#022c16] appearance-none">
                <option value="">Tous les statuts</option>
                <option value="PAYEE">Payée</option>
                <option value="EN_ATTENTE">En attente</option>
                <option value="PARTIELLEMENT_PAYEE">Partielle</option>
                <option value="ANNULEE">Annulée</option>
              </select>
              <i class="fa-solid fa-filter absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"></i>
              <i class="fa-solid fa-chevron-down absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-[10px] pointer-events-none"></i>
            </div>
          </div>
        </div>
      </div>

      <div class="hidden md:block bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div *ngIf="isLoading" class="p-10 flex justify-center">
          <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-[#022c16]"></div>
        </div>

        <div *ngIf="!isLoading && contributions.length === 0" class="p-10 text-center text-gray-500">
          Aucune cotisation trouvée.
        </div>

        <div class="overflow-x-auto" *ngIf="!isLoading && contributions.length > 0">
          <table class="w-full text-left text-sm">
            <thead class="bg-gray-50 text-gray-500 border-b border-gray-100">
              <tr>
                <th class="px-6 py-4 font-bold">Membre</th>
                <th class="px-6 py-4 font-bold">Période</th>
                <th class="px-6 py-4 font-bold">Montant Attendu</th>
                <th class="px-6 py-4 font-bold">Payé</th>
                <th class="px-6 py-4 font-bold text-center">Statut</th>
                <th class="px-6 py-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-50">
              <tr *ngFor="let c of contributions" class="hover:bg-gray-50 transition-colors">
                <td class="px-6 py-4 font-bold text-gray-900">
                  {{ c.member?.prenom }} {{ c.member?.nom }}
                  <div class="text-xs font-normal text-gray-500">{{ c.member?.telephone }}</div>
                </td>
                <td class="px-6 py-4 text-gray-600 font-medium">Année {{ c.year }}</td>
                <td class="px-6 py-4 font-bold text-gray-900">{{ formatCurrency(c.expectedAmount) }}</td>
                <td class="px-6 py-4 font-bold text-green-600">{{ formatCurrency(c.totalPaid) }}</td>
                <td class="px-6 py-4 text-center">
                  <span class="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider"
                        [ngClass]="getStatusClass(c.status)">
                    {{ c.status.replace('_', ' ') }}
                  </span>
                </td>
                <td class="px-6 py-4 text-right">
                  <button *appHasPermission="'finance.contributions.write'" (click)="cancel(c)" [disabled]="c.status === 'PAYEE' || c.status === 'ANNULEE'" class="text-xs font-bold px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-50 transition-colors">
                    Annuler
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `
})
export class AdminFinanceContributionsComponent implements OnInit {
  contributions: Contribution[] = [];
  isLoading = true;
  statusFilter = '';

  constructor(
    private contributionsService: FinanceContributionsService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.loadContributions();
  }

  loadContributions() {
    this.isLoading = true;
    this.cdr.markForCheck();
    this.contributionsService.getContributions(1, 50, this.statusFilter).subscribe({
      next: (res) => {
        this.contributions = res.data;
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

  // === Téléphone : recherche, filtre, statistiques, fiche d'actions ===
  searchTerm = '';
  sheet: Contribution | null = null;
  readonly statusOptions = [
    { value: 'PAYEE', label: 'Payée' },
    { value: 'EN_ATTENTE', label: 'En attente' },
    { value: 'PARTIELLEMENT_PAYEE', label: 'Partielle' },
    { value: 'ANNULEE', label: 'Annulée' },
  ];

  statusLabel(s: string): string {
    return this.statusOptions.find((o) => o.value === s)?.label || (s || '').replace(/_/g, ' ');
  }

  memberName(c: Contribution): string {
    return `${c.member?.prenom || ''} ${c.member?.nom || ''}`.trim() || 'Membre';
  }

  get filteredContributions(): Contribution[] {
    const q = this.searchTerm.trim().toLowerCase();
    if (!q) return this.contributions;
    return this.contributions.filter((c) =>
      [c.member?.prenom, c.member?.nom, c.member?.telephone, c.year].some((v) => String(v ?? '').toLowerCase().includes(q)));
  }

  countStatus(s: string): number { return this.contributions.filter((c) => c.status === s).length; }
  get totalPaid(): number { return this.contributions.reduce((n, c) => n + (Number(c.totalPaid) || 0), 0); }
  get totalExpected(): number { return this.contributions.reduce((n, c) => n + (Number(c.expectedAmount) || 0), 0); }

  resetFilters() {
    const reload = !!this.statusFilter;
    this.searchTerm = '';
    this.statusFilter = '';
    if (reload) this.loadContributions(); else this.cdr.markForCheck();
  }
  openSheet(c: Contribution) { this.sheet = c; this.cdr.markForCheck(); }
  closeSheet() { this.sheet = null; this.cdr.markForCheck(); }
  sheetCancel() {
    const c = this.sheet;
    this.closeSheet();
    if (c) this.cancel(c);
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(value);
  }

  getStatusClass(status: string) {
    switch (status) {
      case 'PAYEE': return 'bg-green-100 text-green-700';
      case 'EN_ATTENTE': return 'bg-yellow-100 text-yellow-700';
      case 'PARTIELLEMENT_PAYEE': return 'bg-blue-100 text-blue-700';
      case 'ANNULEE': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  }

  cancel(contribution: Contribution) {
    if (confirm('Voulez-vous vraiment annuler cette cotisation ?')) {
      this.contributionsService.cancelContribution(contribution.id, 'Annulation par un administrateur').subscribe({
        next: () => {
          this.loadContributions();
        },
        error: (err) => {
          alert("Erreur lors de l'annulation: " + (err.error?.message || err.message));
        }
      });
    }
  }
}
