import { AlertPopupComponent, AlertType } from '../../../../shared/components/alert-popup/alert-popup.component';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { BulkDeleteService } from '../../../../core/services/bulk-delete.service';
import { BulkActionsBarComponent } from '../../../../shared/components/bulk-actions-bar/bulk-actions-bar.component';
import { Component, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { Subject, takeUntil } from 'rxjs';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminDataService } from '../../../../core/services/admin-data.service';
import { MOBILE_KIT } from '../../../../shared/components/mobile-kit/mobile-kit';

@Component({
  selector: 'app-admin-commissions',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, AlertPopupComponent, ConfirmDialogComponent, BulkActionsBarComponent, ...MOBILE_KIT],
  template: `
  <div class="animate-fade-in-up max-w-[1600px] mx-auto">

    <!-- Alert Popup -->
    <app-alert-popup 
      [message]="alertMessage" 
      [type]="alertType" 
      [visible]="showAlertPopup" 
      (close)="showAlertPopup = false">
    </app-alert-popup>

    <!-- Confirm Dialog -->
    <app-confirm-dialog
      [title]="confirmTitle"
      [message]="confirmMessage"
      [visible]="showConfirmDialog"
      (confirm)="onConfirmAction()"
      (cancel)="showConfirmDialog = false">
    </app-confirm-dialog>


    

    <!-- Bulk Actions Bar -->
    <app-bulk-actions-bar
      [selectedCount]="selectedIds.size"
      [loading]="loadingBulk"
      (deleteSelected)="bulkDeleteSelected()"
      (deleteAll)="bulkDeleteAll()"
      (clear)="clearSelection()">
    </app-bulk-actions-bar>

<!-- ===== Téléphone : présentation de la page Adhérents ===== -->
    <app-m-hero icon="fa-users-gear" title="Commissions" subtitle="Les commissions thématiques du mouvement" [loading]="isLoading" (refresh)="refreshData(true)"></app-m-hero>
    <div class="m-stats">
      <app-m-stat icon="fa-solid fa-users-gear" [value]="total" label="Total commissions"></app-m-stat>
      <app-m-stat icon="fa-regular fa-circle-check" tone="blue" [value]="mStats.actives" label="Actives"></app-m-stat>
      <app-m-stat icon="fa-solid fa-pause" tone="amber" [value]="mStats.inactives" label="Non actives"></app-m-stat>
      <app-m-stat icon="fa-solid fa-users" tone="violet" [value]="mStats.membres" label="Membres"></app-m-stat>
      <app-m-stat icon="fa-regular fa-calendar-check" tone="teal" [value]="mStats.reunions" label="Réunions tenues" [extra]="mStats.sansResponsable + ' sans responsable'" [wide]="true"></app-m-stat>
    </div>
    <button (click)="action('Nouvelle commission')" class="m-cta"><i class="fa-solid fa-plus"></i> Nouvelle commission</button>
    <app-m-search [(value)]="searchTerm" placeholder="Rechercher une commission..."></app-m-search>
    <div class="m-chips chip-scroller">
      <app-m-chip [primary]="true" icon="fa-solid fa-table-cells-large" label="Tous" allLabel="Tous les statuts" [options]="statutOptions" [(value)]="filterStatut"></app-m-chip>
      <app-m-chip icon="fa-solid fa-user-tie" label="Responsable" allLabel="Tous" [options]="responsableOptions" [(value)]="filterResponsable"></app-m-chip>
      <button *ngIf="searchTerm || filterStatut || filterResponsable" (click)="resetFilters()" class="shrink-0 rounded-full flex items-center gap-2 px-3 py-2 text-[13px] font-bold bg-[#e6f3eb] text-[#0b7a35] border border-[#d1e8d9]">
        <i class="fa-solid fa-filter-circle-xmark text-xs"></i> Effacer
      </button>
    </div>

<!-- Header (tablette et ordinateur) -->
    <div class="hidden md:flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
      <div class="flex items-center gap-4">
        <div class="w-14 h-14 rounded-2xl bg-[#e6f3eb] flex items-center justify-center shrink-0">
          <i class="fa-solid fa-users-gear text-[#008d36] text-2xl"></i>
        </div>
        <div>
          <h2 class="text-2xl font-black text-gray-900 tracking-tight">Commissions</h2>
          <p class="text-[13px] text-gray-500 font-medium mt-0.5">{{ total }} commissions thématiques actives dans le mouvement.</p>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <button (click)="action('Nouvelle commission')" class="px-5 py-2.5 bg-[#022c16] text-white rounded-xl text-sm font-bold shadow-sm hover:bg-[#008d36] transition-colors flex items-center gap-2">
          <i class="fa-solid fa-plus"></i> Nouvelle commission
        </button>
      </div>
    </div>

    <!-- Loading state -->
    <div *ngIf="isLoading" class="flex items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
      <div class="text-center">
        <i class="fa-solid fa-circle-notch fa-spin text-4xl text-[#008d36] mb-4"></i>
        <p class="text-gray-500 text-sm font-medium">Chargement des commissions...</p>
      </div>
    </div>

    <div *ngIf="!isLoading && commissions.length === 0" class="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
      <div class="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4">
        <i class="fa-solid fa-users-gear text-3xl text-gray-300"></i>
      </div>
      <h3 class="text-lg font-bold text-gray-900 mb-1">Aucune commission</h3>
      <p class="text-sm text-gray-500">Créez votre première commission.</p>
    </div>

    <!-- Select All Bar -->
    <div *ngIf="!isLoading && commissions.length > 0" class="mb-4 flex items-center gap-3 bg-white p-4 rounded-2xl border border-gray-100">
      <input type="checkbox" [checked]="selectedIds.size === commissions.length && commissions.length > 0" (change)="toggleAllSelection()" class="w-4 h-4 cursor-pointer accent-[#008d36]">
      <span class="text-sm font-semibold text-gray-600">Sélectionner tout ({{ commissions.length }})</span>
    </div>

    <!-- Liste en cartes : téléphone -->
    <div *ngIf="!isLoading && commissions.length > 0" class="m-list mb-8">
      <app-m-card *ngFor="let c of filteredCommissions" [title]="c.nom"
        [badge]="statutLabel(c.statut)" [badgeClass]="statutClass(c.statut)" [selected]="isSelected(c.id)" (tap)="openSheet(c)">
        <p><i class="fa-solid fa-user-tie"></i><span>{{ c.responsable || 'Non assigné' }}</span></p>
        <p><i class="fa-solid fa-users"></i><span>{{ c.membresCount || 0 }} membre(s) · {{ c.reunions || 0 }} réunion(s)</span></p>
        <p><i class="fa-solid fa-diagram-project"></i><span>{{ c.dernierProjet || 'Aucun projet' }}</span></p>
      </app-m-card>
      <div *ngIf="filteredCommissions.length === 0" class="m-empty">Aucune commission ne correspond à ces filtres</div>
    </div>

    <!-- Fiche d'actions : téléphone -->
    <app-m-sheet [open]="!!sheet" [label]="'Actions pour ' + (sheet?.nom || '')" (closed)="closeSheet()">
      <ng-container *ngIf="sheet">
        <div class="m-sheet-head">
          <div class="m-sheet-avatar">{{ (sheet.nom || '?').charAt(0) }}</div>
          <p class="m-sheet-title flex-1 min-w-0">{{ sheet.nom }}</p>
          <span class="text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0" [ngClass]="statutClass(sheet.statut)">{{ statutLabel(sheet.statut) }}</span>
        </div>
        <div class="m-sheet-info">
          <p><i class="fa-solid fa-user-tie"></i>Responsable : {{ sheet.responsable || 'Non assigné' }}</p>
          <p><i class="fa-solid fa-users"></i>{{ sheet.membresCount || 0 }} membre(s)</p>
          <p><i class="fa-regular fa-calendar-check"></i>{{ sheet.reunions || 0 }} réunion(s)</p>
          <p><i class="fa-solid fa-diagram-project"></i>Dernier projet : {{ sheet.dernierProjet || '-' }}</p>
          <p *ngIf="sheet.createdAt"><i class="fa-regular fa-calendar"></i>Créée le {{ sheet.createdAt | date:'dd/MM/yyyy' }}</p>
        </div>
        <div class="m-actions">
          <button (click)="sheetAction('Voir détails')" class="m-btn-primary"><i class="fa-solid fa-eye"></i> Détails</button>
          <div class="m-actions-2">
            <button (click)="sheetAction('Éditer')" class="m-btn-gray"><i class="fa-solid fa-pen text-sm"></i> Modifier</button>
            <button (click)="sheetAction('Sélectionner')" class="m-btn-gray"><i class="fa-regular fa-square-check text-sm"></i> {{ isSelected(sheet.id) ? 'Désélectionner' : 'Sélectionner' }}</button>
            <button (click)="sheetAction('Supprimer')" class="m-btn-danger col-span-2"><i class="fa-solid fa-trash text-sm"></i> Supprimer</button>
          </div>
        </div>
      </ng-container>
    </app-m-sheet>

    <!-- Cards Grid : tablette et ordinateur -->
    <div *ngIf="!isLoading && commissions.length > 0" class="hidden md:grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
      <div *ngFor="let c of commissions" 
           class="relative bg-white rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.04)] border-y border-r border-y-gray-100 border-r-gray-100 p-5 group hover:shadow-lg transition-all border-l-[6px]"
           [class.bg-red-50]="isSelected(c.id)"
           [ngClass]="isSelected(c.id) ? 'border-l-red-500' : (c.statut === 'ACTIVE' ? 'border-l-[#008d36]' : 'border-l-yellow-400')">
        <input type="checkbox" [checked]="isSelected(c.id)" (change)="toggleSelection(c.id)" class="absolute top-3 right-3 w-4 h-4 cursor-pointer accent-[#008d36] z-10">
        
        <div class="flex items-start justify-between mb-4">
          <div class="w-12 h-12 rounded-xl bg-[#e6f3eb] text-[#008d36] flex items-center justify-center text-xl font-black shrink-0">
            {{ c.nom.charAt(0) }}
          </div>
          <span *ngIf="c.statut === 'ACTIVE'" class="bg-[#e6f3eb] text-[#008d36] text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">ACTIVE</span>
          <span *ngIf="c.statut !== 'ACTIVE'" class="bg-yellow-50 text-yellow-600 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">{{ c.statut }}</span>
        </div>

        <h3 class="text-base font-bold text-gray-900 mb-1 leading-snug truncate">{{ c.nom }}</h3>
        <p class="text-xs text-gray-500 mb-4 flex items-center gap-1.5 font-medium">
          <i class="fa-solid fa-user-tie text-gray-400"></i> {{ c.responsable || 'Non assigné' }}
        </p>

        <div class="grid grid-cols-2 gap-3 mb-4">
          <div class="bg-gray-50 rounded-xl p-3 text-center border border-gray-100">
            <p class="text-xl font-black text-[#022c16]">{{ c.membresCount }}</p>
            <p class="text-[10px] font-bold text-gray-500 uppercase tracking-wider mt-0.5">Membres</p>
          </div>
          <div class="bg-gray-50 rounded-xl p-3 text-center border border-gray-100">
            <p class="text-xl font-black text-[#022c16]">{{ c.reunions }}</p>
            <p class="text-[10px] font-bold text-gray-500 uppercase tracking-wider mt-0.5">Réunions</p>
          </div>
        </div>

        <div class="pt-4 border-t border-gray-100 mb-5">
          <p class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Dernier projet</p>
          <p class="text-sm text-gray-700 font-medium truncate">{{ c.dernierProjet || '-' }}</p>
        </div>

        <div class="flex gap-2">
          <button (click)="action('Voir détails', c.id)" class="flex-1 py-2 text-xs font-bold text-[#008d36] bg-[#e6f3eb] hover:bg-[#d1e8d9] rounded-xl transition-colors">Détails</button>
          <button (click)="action('Éditer', c.id)" class="w-10 h-9 flex items-center justify-center text-gray-500 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors">
            <i class="fa-solid fa-pen text-xs"></i>
          </button>
          <button (click)="action('Supprimer', c.id)" class="w-10 h-9 flex items-center justify-center text-red-500 bg-red-50 hover:bg-red-100 rounded-xl transition-colors">
            <i class="fa-solid fa-trash text-xs"></i>
          </button>
        </div>
      </div>
    </div>

    <!-- Modal Création -->
    <div *ngIf="showModal" class="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 overflow-y-auto">
      <div class="bg-white rounded-3xl w-full max-w-lg shadow-2xl animate-fade-in-up my-4 overflow-hidden">
        <div class="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <h3 class="font-black text-xl text-gray-900 flex items-center gap-3">
             <div class="w-10 h-10 rounded-xl bg-[#e6f3eb] flex items-center justify-center">
               <i class="fa-solid fa-plus text-[#008d36]" *ngIf="!isEditing"></i>
               <i class="fa-solid fa-pen text-[#008d36]" *ngIf="isEditing"></i>
             </div>
             {{ isEditing ? 'Modifier la commission' : 'Nouvelle Commission' }}
          </h3>
          <button (click)="showModal = false" class="text-gray-400 hover:text-gray-600 w-8 h-8 flex items-center justify-center rounded-xl hover:bg-gray-100 transition-colors">
            <i class="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>
        <div class="p-6">
          <div class="mb-5">
            <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Nom de la commission <span class="text-red-500">*</span></label>
            <input type="text" [(ngModel)]="formData.nom" class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 font-medium focus:border-[#022c16] focus:ring-1 focus:ring-[#022c16] transition-all outline-none" placeholder="Ex: Commission Santé">
          </div>
          <div class="flex justify-end gap-3 pt-2">
            <button (click)="showModal = false" class="px-5 py-2.5 text-sm font-bold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl transition-colors shadow-sm">Annuler</button>
            <button (click)="submitForm()" class="px-6 py-2.5 text-sm font-bold text-white bg-[#022c16] hover:bg-[#008d36] rounded-xl transition-colors shadow-sm flex items-center gap-2">
              <i class="fa-solid fa-check"></i> {{ isEditing ? 'Enregistrer' : 'Créer' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
  `
})
export class AdmincommissionsComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  commissions: any[] = [];
  total = 0;
  isLoading = true;

  showModal = false;
  isEditing = false;
  editingId: string | null = null;
  formData = {
    nom: ''
  };

  
  // Alert State
  alertMessage = '';
  alertType: AlertType = 'success';
  showAlertPopup = false;

  showAlert(message: string, type: AlertType = 'success') {
    this.alertMessage = message;
    this.alertType = type;
    this.showAlertPopup = true;
    setTimeout(() => this.showAlertPopup = false, 3000);
  }


  // === BULK DELETE STATE ===
  selectedIds: Set<string> = new Set();
  loadingBulk = false;

  toggleSelection(id: string) {
    if (this.selectedIds.has(id)) this.selectedIds.delete(id);
    else this.selectedIds.add(id);
    this.cdr.markForCheck();
  }

  toggleAllSelection() {
    if (this.selectedIds.size === this.commissions.length) this.selectedIds.clear();
    else this.commissions.forEach((i: any) => this.selectedIds.add(i.id));
    this.cdr.markForCheck();
  }

  isSelected(id: string): boolean { return this.selectedIds.has(id); }

  clearSelection() {
    this.selectedIds.clear();
    this.cdr.markForCheck();
  }

  bulkDeleteSelected() {
    if (this.selectedIds.size === 0) return;
    this.openConfirm('Supprimer la selection ?', 'Vous allez supprimer ' + this.selectedIds.size + ' commission(s). Cette action est irreversible.', 'bulk_delete_selected');
  }

  bulkDeleteAll() {
    this.openConfirm('Supprimer TOUS les commission(s) ?', 'ATTENTION: Cette action supprimera TOUS les commission(s) de la base.', 'bulk_delete_all');
  }

  // Confirm State
  showConfirmDialog = false;
  confirmTitle = '';
  confirmMessage = '';
  confirmActionType = '';
  confirmActionId: any = null;

  openConfirm(title: string, message: string, actionType: string, id: any = null) {
    this.confirmTitle = title;
    this.confirmMessage = message;
    this.confirmActionType = actionType;
    this.confirmActionId = id;
    this.showConfirmDialog = true;
  }

  onConfirmAction() {
    this.showConfirmDialog = false;
    if (this.confirmActionType === 'delete' && this.confirmActionId) {
      this.isLoading = true;
      this.adminData.deleteEntity('commissions', this.confirmActionId).subscribe({
        next: () => {
          this.refreshData();
          this.showAlert('Commission supprimée avec succès');
        },
        error: () => {
          this.isLoading = false;
          this.cdr.markForCheck();
          this.showAlert('Erreur lors de la suppression', 'error');
        }
      });
    } else if (this.confirmActionType === 'bulk_delete_selected') {
      this.loadingBulk = true;
      const ids = Array.from(this.selectedIds);
      Promise.all(ids.map(id => this.adminData.deleteEntity('commissions', id).toPromise()))
        .then(() => {
          this.commissions = this.commissions.filter((c: any) => !this.selectedIds.has(c.id));
          this.total = this.commissions.length;
          this.selectedIds.clear();
          this.loadingBulk = false;
          this.cdr.markForCheck();
          this.showAlert(ids.length + ' commission(s) supprimée(s)');
        })
        .catch(() => { this.loadingBulk = false; this.cdr.markForCheck(); this.showAlert('Erreur', 'error'); });
    } else if (this.confirmActionType === 'bulk_delete_all') {
      this.loadingBulk = true;
      Promise.all(this.commissions.map((c: any) => this.adminData.deleteEntity('commissions', c.id).toPromise()))
        .then(() => {
          this.commissions = [];
          this.total = 0;
          this.selectedIds.clear();
          this.loadingBulk = false;
          this.cdr.markForCheck();
          this.showAlert('Toutes les commissions supprimées');
        })
        .catch(() => { this.loadingBulk = false; this.cdr.markForCheck(); this.showAlert('Erreur', 'error'); });
    }
  }

  constructor(private adminData: AdminDataService,
    private bulkDelete: BulkDeleteService,
    private cdr: ChangeDetectorRef) {}

  ngOnInit() { this.refreshData(); }

  refreshData(force = false) {
    if (force) { this.adminData.invalidate('commissions'); this.isLoading = true; this.cdr.markForCheck(); }
    this.adminData.getCommissions().subscribe({
      next: (res: any) => { this.commissions = res.data; this.total = res.total; this.isLoading = false; this.cdr.markForCheck(); },
      error: () => { this.isLoading = false; this.cdr.markForCheck(); }
    });
  }

  // === Téléphone : recherche, filtres, statistiques, fiche d'actions ===
  searchTerm = '';
  filterStatut = '';
  filterResponsable = '';
  sheet: any = null;
  readonly responsableOptions = [
    { value: 'AVEC', label: 'Avec responsable' },
    { value: 'SANS', label: 'Sans responsable' },
  ];

  private hasResponsable(c: any): boolean { return !!c.responsable && c.responsable !== 'Non assigné'; }

  statutLabel(s: string): string {
    if (s === 'ACTIVE') return 'Active';
    if (s === 'INACTIVE') return 'Inactive';
    return (s || '').replace(/_/g, ' ');
  }

  statutClass(s: string): string { return s === 'ACTIVE' ? 'bg-[#e6f3eb] text-[#008d36]' : 'bg-yellow-50 text-yellow-600'; }

  get statutOptions() {
    const sts = Array.from(new Set(['ACTIVE', ...(this.commissions || []).map((c: any) => c.statut).filter(Boolean)]));
    return sts.map((s) => ({ value: s, label: this.statutLabel(s) }));
  }

  get filteredCommissions(): any[] {
    const q = this.searchTerm.trim().toLowerCase();
    return (this.commissions || []).filter((c: any) =>
      (!this.filterStatut || c.statut === this.filterStatut) &&
      (!this.filterResponsable || (this.filterResponsable === 'AVEC') === this.hasResponsable(c)) &&
      (!q || [c.nom, c.responsable, c.dernierProjet].some((v) => String(v || '').toLowerCase().includes(q))));
  }

  get mStats() {
    const list = this.commissions || [];
    const actives = list.filter((c: any) => c.statut === 'ACTIVE').length;
    return {
      actives,
      inactives: list.length - actives,
      membres: list.reduce((n: number, c: any) => n + (Number(c.membresCount) || 0), 0),
      reunions: list.reduce((n: number, c: any) => n + (Number(c.reunions) || 0), 0),
      sansResponsable: list.filter((c: any) => !this.hasResponsable(c)).length,
    };
  }

  resetFilters() { this.searchTerm = ''; this.filterStatut = ''; this.filterResponsable = ''; this.cdr.markForCheck(); }
  openSheet(c: any) { this.sheet = c; this.cdr.markForCheck(); }
  closeSheet() { this.sheet = null; this.cdr.markForCheck(); }
  sheetAction(type: string) {
    const c = this.sheet;
    this.closeSheet();
    if (!c) return;
    if (type === 'Sélectionner') this.toggleSelection(c.id);
    else this.action(type, c.id);
  }

  action(type: string, id?: string) {
    if (type === 'Nouvelle commission') {
      this.isEditing = false;
      this.editingId = null;
      this.formData = { nom: '' };
      this.showModal = true;
    } else if (type === 'Supprimer' && id) {
      this.openConfirm('Supprimer la commission ?', 'Voulez-vous vraiment supprimer définitivement cette commission ?', 'delete', id);
    } else if (type === 'Éditer' && id) {
      const commission = this.commissions.find(c => c.id === id);
      if (commission) {
        this.isEditing = true;
        this.editingId = id;
        this.formData = { nom: commission.nom };
        this.showModal = true;
      }
    } else {
      this.showAlert(type + ' : Formulaire en cours de développement.', 'info');
    }
  }

  submitForm() {
    if (!this.formData.nom) {
      this.showAlert('Veuillez saisir un nom', 'info');
      return;
    }
    this.isLoading = true;
    this.showModal = false;
    
    if (this.isEditing && this.editingId) {
      this.adminData.updateEntity('commissions', this.editingId, { nom: this.formData.nom }).subscribe({
        next: () => {
          this.refreshData();
          this.showAlert('Commission modifiée avec succès');
        },
        error: () => {
          this.isLoading = false;
          this.cdr.markForCheck();
          this.showAlert('Erreur lors de la modification', 'error');
        }
      });
    } else {
      this.adminData.createEntity('commissions', { nom: this.formData.nom, responsable: 'Non assigné' }).subscribe({
        next: () => {
          this.refreshData();
          this.showAlert('Commission créée avec succès');
        },
        error: () => {
          this.isLoading = false;
          this.cdr.markForCheck();
          this.showAlert('Erreur lors de la création', 'error');
        }
      });
    }
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
