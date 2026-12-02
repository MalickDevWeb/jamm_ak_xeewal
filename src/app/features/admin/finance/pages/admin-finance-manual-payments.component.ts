import { Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FinanceManualPaymentsService, ManualPayment } from '../../../../core/services/finance-manual-payments.service';
import { HasPermissionDirective } from '../../../../shared/directives/has-permission.directive';
import { MOBILE_KIT } from '../../../../shared/components/mobile-kit/mobile-kit';

@Component({
  selector: 'app-admin-finance-manual-payments',
  standalone: true,
  imports: [CommonModule, HasPermissionDirective, ...MOBILE_KIT],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="animate-fade-in-up">
      <!-- ===== Téléphone : présentation de la page Adhérents ===== -->
      <app-m-hero icon="fa-hand-holding-dollar" title="Paiements manuels" subtitle="Confirmation de la réception physique des fonds (espèces)" [loading]="isLoading" (refresh)="loadPayments()"></app-m-hero>
      <div class="m-stats">
        <app-m-stat icon="fa-solid fa-hourglass-half" tone="amber" [value]="payments.length" label="En attente"></app-m-stat>
        <app-m-stat icon="fa-solid fa-users" tone="blue" [value]="memberCount" label="Membres concernés"></app-m-stat>
        <app-m-stat icon="fa-solid fa-coins" tone="green" [value]="formatCurrency(totalAmount)" label="Montant à confirmer" [wide]="true"></app-m-stat>
      </div>
      <app-m-search [(value)]="searchTerm" placeholder="Rechercher un membre..."></app-m-search>

      <!-- Liste en cartes : téléphone -->
      <div class="m-list mb-8">
        <div *ngIf="isLoading" class="m-empty"><i class="fa-solid fa-circle-notch fa-spin text-[#008d36]"></i> Chargement...</div>
        <ng-container *ngIf="!isLoading">
          <app-m-card *ngFor="let p of filteredPayments" [title]="memberName(p)" icon="fa-solid fa-hand-holding-dollar"
            avatarClass="bg-gradient-to-br from-yellow-500 to-amber-600" badge="En attente" badgeClass="bg-yellow-100 text-yellow-700" (tap)="openSheet(p)">
            <p><i class="fa-solid fa-coins"></i><span class="font-bold text-gray-700">{{ formatCurrency(p.amount) }}</span></p>
            <p *ngIf="typeLabel(p)"><i class="fa-solid fa-tag"></i><span>{{ typeLabel(p) }}</span></p>
            <p><i class="fa-regular fa-calendar"></i><span>{{ formatDate(p.createdAt) }}</span></p>
          </app-m-card>
          <div *ngIf="filteredPayments.length === 0" class="m-empty">Aucun paiement manuel en attente de confirmation.</div>
        </ng-container>
      </div>

      <!-- Fiche d'actions : téléphone -->
      <app-m-sheet [open]="!!sheet" [label]="'Actions pour ' + (sheet ? memberName(sheet) : '')" (closed)="closeSheet()">
        <ng-container *ngIf="sheet">
          <div class="m-sheet-head">
            <div class="m-sheet-avatar !from-yellow-500 !to-amber-600"><i class="fa-solid fa-hand-holding-dollar"></i></div>
            <p class="m-sheet-title flex-1 min-w-0">{{ memberName(sheet) }}</p>
            <span class="text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0 bg-yellow-100 text-yellow-700">En attente</span>
          </div>
          <div class="m-sheet-info">
            <p><i class="fa-solid fa-coins"></i>Montant : {{ formatCurrency(sheet.amount) }}</p>
            <p *ngIf="typeLabel(sheet)"><i class="fa-solid fa-tag"></i>{{ typeLabel(sheet) }}</p>
            <p><i class="fa-regular fa-calendar"></i>{{ formatDate(sheet.createdAt) }}</p>
          </div>
          <div class="m-actions">
            <button *appHasPermission="'finance.payments.write'" (click)="sheetAction('confirm')" class="m-btn-primary"><i class="fa-solid fa-check"></i> Confirmer la réception</button>
            <button *appHasPermission="'finance.payments.write'" (click)="sheetAction('reject')" class="m-btn-danger"><i class="fa-solid fa-xmark"></i> Rejeter</button>
          </div>
        </ng-container>
      </app-m-sheet>

      <!-- Header (tablette et ordinateur) -->
      <div class="hidden md:flex items-center justify-between mb-8 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm gap-4">
        <div class="flex items-center gap-4">
          <div class="w-14 h-14 rounded-2xl bg-yellow-50 flex items-center justify-center shrink-0">
            <i class="fa-solid fa-hand-holding-dollar text-yellow-600 text-2xl"></i>
          </div>
          <div>
            <h2 class="text-2xl font-black text-gray-900 tracking-tight">Paiements Manuels en attente</h2>
            <p class="text-[13px] text-gray-500 font-medium mt-0.5">Confirmation de la réception physique des fonds (espèces)</p>
          </div>
        </div>
      </div>

      <div class="hidden md:block bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div *ngIf="isLoading" class="p-10 flex justify-center">
          <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-[#022c16]"></div>
        </div>

        <div *ngIf="!isLoading && payments.length === 0" class="p-10 text-center text-gray-500">
          <i class="fa-solid fa-check-circle text-4xl text-green-200 mb-3 block"></i>
          Aucun paiement manuel en attente de confirmation.
        </div>

        <div class="overflow-x-auto" *ngIf="!isLoading && payments.length > 0">
          <table class="w-full text-left text-sm">
            <thead class="bg-gray-50 text-gray-500 border-b border-gray-100 uppercase tracking-wider text-[11px]">
              <tr>
                <th class="px-6 py-4 font-bold">Date</th>
                <th class="px-6 py-4 font-bold">Membre</th>
                <th class="px-6 py-4 font-bold">Type</th>
                <th class="px-6 py-4 font-bold text-right">Montant</th>
                <th class="px-6 py-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-50">
              <tr *ngFor="let p of payments" class="hover:bg-gray-50 transition-colors">
                <td class="px-6 py-4 text-gray-500 font-medium">{{ formatDate(p.createdAt) }}</td>
                <td class="px-6 py-4 font-bold text-gray-900">
                  <ng-container *ngIf="p.contributionPayments && p.contributionPayments.length > 0">
                    {{ p.contributionPayments[0].contribution.Adherent?.prenom }} {{ p.contributionPayments[0].contribution.Adherent?.nom }}
                  </ng-container>
                  <ng-container *ngIf="!p.contributionPayments || p.contributionPayments.length === 0">
                    N/A
                  </ng-container>
                </td>
                <td class="px-6 py-4 text-gray-600 font-medium">
                  <ng-container *ngIf="p.contributionPayments && p.contributionPayments.length > 0">
                    Cotisation (Année {{ p.contributionPayments[0].contribution.year }})
                  </ng-container>
                </td>
                <td class="px-6 py-4 text-right font-black text-[#022c16]">{{ formatCurrency(p.amount) }}</td>
                <td class="px-6 py-4 text-right">
                  <div class="flex items-center justify-end gap-2">
                    <button *appHasPermission="'finance.payments.write'" (click)="confirm(p)" class="text-xs font-bold px-3 py-1.5 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 transition-colors">
                      Confirmer la réception
                    </button>
                    <button *appHasPermission="'finance.payments.write'" (click)="reject(p)" class="text-xs font-bold px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors">
                      Rejeter
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `
})
export class AdminFinanceManualPaymentsComponent implements OnInit {
  payments: ManualPayment[] = [];
  isLoading = true;

  constructor(
    private manualPaymentsService: FinanceManualPaymentsService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.loadPayments();
  }

  loadPayments() {
    this.isLoading = true;
    this.cdr.markForCheck();
    this.manualPaymentsService.getPendingPayments().subscribe({
      next: (res) => {
        this.payments = res.data || [];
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

  confirm(payment: ManualPayment) {
    if (confirm("Confirmez-vous avoir reçu ce montant physiquement ?")) {
      this.manualPaymentsService.confirmPayment(payment.id).subscribe({
        next: () => this.loadPayments(),
        error: (err) => alert("Erreur: " + err.message)
      });
    }
  }

  reject(payment: ManualPayment) {
    const reason = prompt("Raison du rejet :");
    if (reason !== null) {
      this.manualPaymentsService.rejectPayment(payment.id, reason).subscribe({
        next: () => this.loadPayments(),
        error: (err) => alert("Erreur: " + err.message)
      });
    }
  }

  // === Téléphone : recherche, statistiques, fiche d'actions ===
  searchTerm = '';
  sheet: ManualPayment | null = null;

  memberName(p: ManualPayment): string {
    const a = p.contributionPayments?.[0]?.contribution?.Adherent;
    return a ? `${a.prenom || ''} ${a.nom || ''}`.trim() || 'N/A' : 'N/A';
  }
  typeLabel(p: ManualPayment): string {
    const c = p.contributionPayments?.[0]?.contribution;
    return c ? `Cotisation (Année ${c.year})` : '';
  }
  get filteredPayments(): ManualPayment[] {
    const q = this.searchTerm.trim().toLowerCase();
    if (!q) return this.payments;
    return this.payments.filter((p) => [this.memberName(p), this.typeLabel(p)].some((v) => v.toLowerCase().includes(q)));
  }
  get totalAmount(): number { return this.payments.reduce((n, p) => n + (Number(p.amount) || 0), 0); }
  get memberCount(): number { return new Set(this.payments.map((p) => this.memberName(p)).filter((n) => n !== 'N/A')).size; }

  openSheet(p: ManualPayment) { this.sheet = p; this.cdr.markForCheck(); }
  closeSheet() { this.sheet = null; this.cdr.markForCheck(); }
  sheetAction(type: 'confirm' | 'reject') {
    const p = this.sheet;
    this.closeSheet();
    if (!p) return;
    if (type === 'confirm') this.confirm(p); else this.reject(p);
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(value);
  }

  formatDate(dateString: string): string {
    const d = new Date(dateString);
    return new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d);
  }
}
