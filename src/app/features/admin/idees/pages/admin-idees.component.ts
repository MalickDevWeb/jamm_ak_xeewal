import { AlertPopupComponent, AlertType } from '../../../../shared/components/alert-popup/alert-popup.component';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { Component, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { Subject, takeUntil } from 'rxjs';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminDataService } from '../../../../core/services/admin-data.service';
import { BulkDeleteService } from '../../../../core/services/bulk-delete.service';
import { BulkActionsBarComponent } from '../../../../shared/components/bulk-actions-bar/bulk-actions-bar.component';
import { MOBILE_KIT } from '../../../../shared/components/mobile-kit/mobile-kit';

@Component({
  selector: 'app-admin-idees',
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
    <app-m-hero icon="fa-lightbulb" title="Boîte à idées" subtitle="Les idées proposées par les citoyens" [loading]="isLoading" (refresh)="refreshData(true)"></app-m-hero>
    <div class="m-stats">
      <app-m-stat icon="fa-solid fa-lightbulb" [value]="total" label="Total idées"></app-m-stat>
      <app-m-stat icon="fa-solid fa-star" tone="amber" [value]="stats.nouvelles" label="Nouvelles"></app-m-stat>
      <app-m-stat icon="fa-regular fa-circle-check" tone="blue" [value]="stats.validees" label="Validées"></app-m-stat>
      <app-m-stat icon="fa-solid fa-xmark" tone="red" [value]="stats.rejetees" label="Rejetées"></app-m-stat>
      <app-m-stat icon="fa-solid fa-thumbs-up" tone="violet" [value]="stats.votes" label="Votes reçus" [extra]="stats.categories + ' catégorie(s)'" [wide]="true"></app-m-stat>
    </div>
    <button (click)="action('Nouvelle idée')" class="m-cta"><i class="fa-solid fa-plus"></i> Nouvelle idée</button>
    <app-m-search [(value)]="searchTerm" placeholder="Rechercher une idée..."></app-m-search>
    <div class="m-chips chip-scroller">
      <app-m-chip [primary]="true" icon="fa-solid fa-table-cells-large" label="Tous" allLabel="Tous les statuts" [options]="statutOptions" [(value)]="filterStatut"></app-m-chip>
      <app-m-chip icon="fa-solid fa-tag" label="Catégorie" allLabel="Toutes les catégories" [options]="categorieOptions" [(value)]="filterCategorie"></app-m-chip>
      <button *ngIf="searchTerm || filterStatut || filterCategorie" (click)="resetFilters()" class="shrink-0 rounded-full flex items-center gap-2 px-3 py-2 text-[13px] font-bold bg-[#e6f3eb] text-[#0b7a35] border border-[#d1e8d9]">
        <i class="fa-solid fa-filter-circle-xmark text-xs"></i> Effacer
      </button>
    </div>

    <!-- Header (tablette et ordinateur) -->
    <div class="hidden md:flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
      <div class="flex items-center gap-4">
        <div class="w-14 h-14 rounded-2xl bg-[#e6f3eb] flex items-center justify-center shrink-0">
          <i class="fa-solid fa-lightbulb text-[#008d36] text-2xl"></i>
        </div>
        <div>
          <h2 class="text-2xl font-black text-gray-900 tracking-tight">Boîte à Idées</h2>
          <p class="text-[13px] text-gray-500 font-medium mt-0.5">{{ total }} idées proposées par les citoyens.</p>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <button (click)="action('Nouvelle idée')" class="px-5 py-2.5 bg-[#022c16] text-white rounded-xl text-sm font-bold shadow-sm hover:bg-[#008d36] transition-colors flex items-center gap-2">
          <i class="fa-solid fa-plus"></i> Nouvelle idée
        </button>
      </div>
    </div>

    <!-- Loading state -->
    <div *ngIf="isLoading" class="flex items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
      <div class="text-center">
        <i class="fa-solid fa-circle-notch fa-spin text-4xl text-[#008d36] mb-4"></i>
        <p class="text-gray-500 text-sm font-medium">Chargement des idées...</p>
      </div>
    </div>

    <!-- Empty state -->
    <!-- Échec du chargement : la vraie raison, au lieu d'un chargement sans fin -->
    <div *ngIf="!isLoading && loadError" class="flex flex-col items-center justify-center text-center gap-3 py-12 px-6 bg-red-50 rounded-2xl border border-red-100 mb-6" role="alert">
      <i class="fa-solid fa-triangle-exclamation text-2xl text-red-500"></i>
      <p class="text-sm font-semibold text-red-700">{{ loadError }}</p>
      <button type="button" (click)="refreshData(true)" class="px-4 py-2 rounded-xl bg-white border border-red-200 text-sm font-bold text-red-700 hover:bg-red-100"><i class="fa-solid fa-rotate-right mr-1.5"></i>Réessayer</button>
    </div>

    <div *ngIf="!isLoading && !loadError && idees.length === 0" class="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
      <div class="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4">
        <i class="fa-regular fa-lightbulb text-3xl text-gray-300"></i>
      </div>
      <h3 class="text-lg font-bold text-gray-900 mb-1">Aucune idée</h3>
      <p class="text-sm text-gray-500">La boîte à idées est vide pour le moment.</p>
    </div>

    <!-- Select All Bar -->
    <div *ngIf="!isLoading && idees.length > 0" class="mb-4 flex items-center gap-3 bg-white p-4 rounded-2xl border border-gray-100">
      <input type="checkbox" [checked]="selectedIds.size === idees.length && idees.length > 0" (change)="toggleAllSelection()" class="w-4 h-4 cursor-pointer accent-[#008d36]">
      <span class="text-sm font-semibold text-gray-600">Sélectionner tout ({{ idees.length }})</span>
    </div>

    <!-- Liste en cartes : téléphone -->
    <div *ngIf="!isLoading && idees.length > 0" class="m-list mb-8">
      <app-m-card *ngFor="let idee of filteredIdees" [title]="idee.titre" icon="fa-solid fa-lightbulb"
        [badge]="statutLabel(idee.statut)" [badgeClass]="getStatutClass(idee.statut)" [selected]="isSelected(idee.id)" (tap)="openSheet(idee)">
        <p><i class="fa-solid fa-tag"></i><span>{{ idee.categorie || 'Sans catégorie' }}</span></p>
        <p><i class="fa-solid fa-user"></i><span>{{ idee.auteur || 'Anonyme' }}</span></p>
        <p><i class="fa-regular fa-calendar"></i><span>{{ idee.createdAt | date:'dd/MM/yyyy à HH:mm' }}</span></p>
        <p><i class="fa-solid fa-thumbs-up"></i><span>{{ idee.votes || 0 }} vote(s)</span></p>
      </app-m-card>
      <div *ngIf="filteredIdees.length === 0" class="m-empty">Aucune idée ne correspond à ces filtres</div>
    </div>

    <!-- Fiche d'actions : téléphone -->
    <app-m-sheet [open]="!!sheet" [label]="'Actions pour ' + (sheet?.titre || '')" (closed)="closeSheet()">
      <ng-container *ngIf="sheet">
        <div class="m-sheet-head">
          <div class="m-sheet-avatar"><i class="fa-solid fa-lightbulb"></i></div>
          <p class="m-sheet-title flex-1 min-w-0">{{ sheet.titre }}</p>
          <span class="text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0" [ngClass]="getStatutClass(sheet.statut)">{{ statutLabel(sheet.statut) }}</span>
        </div>
        <div class="m-sheet-info">
          <p *ngIf="sheet.description" class="text-gray-700 whitespace-pre-line">{{ sheet.description }}</p>
          <p><i class="fa-solid fa-tag"></i>{{ sheet.categorie || 'Sans catégorie' }}</p>
          <p><i class="fa-solid fa-user"></i>{{ sheet.auteur || 'Anonyme' }}</p>
          <p><i class="fa-regular fa-calendar"></i>Proposée le {{ sheet.createdAt | date:'dd/MM/yyyy à HH:mm' }}</p>
          <p><i class="fa-solid fa-thumbs-up"></i>{{ sheet.votes || 0 }} vote(s)</p>
        </div>
        <div class="m-actions">
          <button *ngIf="sheet.statut !== 'VALIDEE'" (click)="sheetAction('Approuver')" class="m-btn-primary"><i class="fa-solid fa-check"></i> Approuver</button>
          <div class="m-actions-2">
            <button *ngIf="sheet.statut !== 'REJETEE'" (click)="sheetAction('Rejeter')" class="m-btn-amber"><i class="fa-solid fa-xmark"></i> Rejeter</button>
            <button (click)="sheetAction('Sélectionner')" class="m-btn-gray"><i class="fa-regular fa-square-check text-sm"></i> {{ isSelected(sheet.id) ? 'Désélectionner' : 'Sélectionner' }}</button>
            <button (click)="sheetAction('Supprimer')" class="m-btn-danger"><i class="fa-solid fa-trash text-sm"></i> Supprimer</button>
          </div>
        </div>
      </ng-container>
    </app-m-sheet>

    <!-- Cards Grid : tablette et ordinateur -->
    <div *ngIf="!isLoading && idees.length > 0" class="hidden md:grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
      <div *ngFor="let idee of idees" class="bg-white rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 overflow-hidden flex flex-col p-5 group hover:shadow-lg transition-all border-l-[6px] relative"
           [class.border-l-[#008d36]]="!isSelected(idee.id)"
           [class.border-l-red-500]="isSelected(idee.id)"
           [class.bg-red-50]="isSelected(idee.id)">
        <input type="checkbox" [checked]="isSelected(idee.id)" (change)="toggleSelection(idee.id)" class="absolute top-3 right-3 w-4 h-4 cursor-pointer accent-[#008d36] z-10">
        
        <div class="flex items-center justify-between mb-4">
          <span class="px-2.5 py-1 rounded-full text-[10px] font-black bg-[#e6f3eb] text-[#008d36] uppercase tracking-wide truncate max-w-[150px]">{{ idee.categorie }}</span>
          <span [class]="getStatutClass(idee.statut)" class="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wide shrink-0">{{ idee.statut.replace('_', ' ') }}</span>
        </div>

        <div class="flex items-center gap-3 mb-3">
          <div class="w-10 h-10 rounded-full bg-[#e6f3eb] flex items-center justify-center shrink-0">
            <i class="fa-solid fa-lightbulb text-[#008d36] text-lg"></i>
          </div>
          <h3 class="font-bold text-[16px] text-gray-900 line-clamp-1" [title]="idee.titre">{{ idee.titre }}</h3>
        </div>

        <p class="text-[13px] text-gray-500 font-medium mb-4 line-clamp-2 min-h-[40px]">{{ idee.description }}</p>

        <div class="flex items-center justify-between mt-auto mb-4">
          <div class="flex items-center gap-3 text-[11px] font-medium text-gray-400">
            <span class="flex items-center gap-1"><i class="fa-solid fa-user"></i> {{ idee.auteur || 'Anonyme' }}</span>
            <span class="flex items-center gap-1"><i class="fa-regular fa-calendar"></i> {{ idee.createdAt | date:'dd/MM/yyyy' }}</span>
          </div>
          <div class="flex items-center gap-1.5 bg-yellow-50 text-yellow-600 px-3 py-1 rounded-full font-black text-xs border border-yellow-100">
            <i class="fa-solid fa-thumbs-up"></i>
            <span>{{ idee.votes || 0 }}</span>
          </div>
        </div>

        <!-- Actions -->
        <div class="pt-4 border-t border-gray-50 flex gap-2">
          <button (click)="action('Approuver', idee.id)" class="flex-1 py-2 text-xs font-black text-white bg-[#022c16] hover:bg-[#008d36] rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-sm">
            <i class="fa-solid fa-check"></i> Approuver
          </button>
          <button (click)="action('Rejeter', idee.id)" class="flex-1 py-2 text-xs font-black text-red-500 bg-red-50 hover:bg-red-100 rounded-lg transition-colors flex items-center justify-center gap-1.5">
            <i class="fa-solid fa-xmark"></i> Rejeter
          </button>
          <button (click)="action('Supprimer', idee.id)" class="w-10 h-9 flex items-center justify-center text-red-500 bg-red-50 hover:bg-red-100 rounded-lg transition-colors shrink-0">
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
               <i class="fa-solid fa-plus text-[#008d36]"></i>
             </div>
             Nouvelle Idée
          </h3>
          <button (click)="showModal = false" class="text-gray-400 hover:text-gray-600 w-8 h-8 flex items-center justify-center rounded-xl hover:bg-gray-100 transition-colors">
            <i class="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>
        
        <div class="p-6 space-y-5">
          <div>
            <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Titre de l'idée <span class="text-red-500">*</span></label>
            <input type="text" [(ngModel)]="formData.titre" class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:border-[#022c16] focus:ring-1 focus:ring-[#022c16] transition-all outline-none" placeholder="Ex: Créer un parc...">
          </div>
          
          <div>
            <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Catégorie</label>
            <select [(ngModel)]="formData.categorie" class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:border-[#022c16] focus:ring-1 focus:ring-[#022c16] transition-all outline-none appearance-none">
              <option value="Environnement">Environnement</option>
              <option value="Santé">Santé</option>
              <option value="Éducation">Éducation</option>
              <option value="Sport">Sport</option>
              <option value="Social">Social</option>
              <option value="Économie">Économie</option>
              <option value="Culture">Culture</option>
            </select>
          </div>
          
          <div>
            <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Description <span class="text-red-500">*</span></label>
            <textarea [(ngModel)]="formData.description" rows="3" class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:border-[#022c16] focus:ring-1 focus:ring-[#022c16] transition-all outline-none resize-none" placeholder="Description de l'idée..."></textarea>
          </div>
          
          <div class="flex justify-end gap-3 pt-2">
            <button (click)="showModal = false" class="px-5 py-2.5 text-sm font-bold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl transition-colors shadow-sm">Annuler</button>
            <button (click)="submitForm()" class="px-6 py-2.5 text-sm font-bold text-white bg-[#022c16] hover:bg-[#008d36] rounded-xl transition-colors shadow-sm flex items-center gap-2">
              <i class="fa-solid fa-plus"></i> Créer
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
  `
})
export class AdminideesComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  idees: any[] = [];
  total = 0;
  isLoading = true;

  showModal = false;
  formData = {
    titre: '',
    categorie: 'Environnement',
    description: ''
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
    if (this.selectedIds.size === this.idees.length) this.selectedIds.clear();
    else this.idees.forEach((i: any) => this.selectedIds.add(i.id));
    this.cdr.markForCheck();
  }

  isSelected(id: string): boolean { return this.selectedIds.has(id); }

  clearSelection() {
    this.selectedIds.clear();
    this.cdr.markForCheck();
  }

  bulkDeleteSelected() {
    if (this.selectedIds.size === 0) return;
    this.openConfirm('Supprimer la selection ?', 'Vous allez supprimer ' + this.selectedIds.size + ' idee(s).', 'bulk_delete_selected');
  }

  bulkDeleteAll() {
    this.openConfirm('Supprimer TOUTES les idees ?', 'ATTENTION: Toutes les idees seront supprimees.', 'bulk_delete_all');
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
      this.adminData.deleteEntity('idees', this.confirmActionId).subscribe({
        next: () => { this.refreshData(true); this.showAlert('Idée supprimée'); },
        error: () => { this.isLoading = false; this.cdr.markForCheck(); this.showAlert('Erreur', 'error'); }
      });
    } else if (this.confirmActionType === 'bulk_delete_selected') {
      this.loadingBulk = true;
      this.bulkDelete.deleteSelected('idees', Array.from(this.selectedIds)).subscribe({
        next: (res) => {
          this.idees = this.idees.filter((i: any) => !this.selectedIds.has(i.id));
          this.selectedIds.clear();
          this.loadingBulk = false;
          this.total = this.idees.length;
          this.cdr.markForCheck();
          this.showAlert(res.message);
        },
        error: (err) => { this.loadingBulk = false; this.cdr.markForCheck(); this.showAlert(err.error?.message || 'Erreur', 'error'); }
      });
    } else if (this.confirmActionType === 'bulk_delete_all') {
      this.loadingBulk = true;
      this.bulkDelete.deleteAll('idees').subscribe({
        next: (res) => {
          this.idees = [];
          this.selectedIds.clear();
          this.loadingBulk = false;
          this.total = 0;
          this.cdr.markForCheck();
          this.showAlert(res.message);
        },
        error: (err) => { this.loadingBulk = false; this.cdr.markForCheck(); this.showAlert(err.error?.message || 'Erreur', 'error'); }
      });
    }
  }

  constructor(private adminData: AdminDataService,
    private bulkDelete: BulkDeleteService,
    private cdr: ChangeDetectorRef) {}

  ngOnInit() { this.refreshData(); }

  /** Message affiché si les idées ne se chargent pas. */
  loadError = '';
  private describeLoadError(err: any): string {
    if (err?.name === 'TimeoutError') return 'Le serveur ne répond pas (plus de 30 s). Réessayez dans un instant.';
    if (err?.status === 0) return 'Serveur injoignable : vérifiez votre connexion internet.';
    if (err?.status === 401) return 'Votre session a expiré : reconnectez-vous.';
    if (err?.status === 403) return "Votre profil n'a pas le droit de consulter les idées (droit « Consulter les idées »).";
    return `Impossible de charger les idées (erreur ${err?.status || '?'}${err?.error?.message ? ' : ' + err.error.message : ''}).`;
  }

  refreshData(force = false) {
    if (force) { this.adminData.invalidate('idees'); this.isLoading = true; this.cdr.markForCheck(); }
    this.loadError = '';
    this.adminData.getIdees().subscribe({
      next: (res: any) => { this.idees = res.data || []; this.total = res.total ?? this.idees.length; this.isLoading = false; this.cdr.markForCheck(); },
      error: (err: any) => { this.isLoading = false; this.loadError = this.describeLoadError(err); this.cdr.markForCheck(); }
    });
  }

  // === Téléphone : recherche, filtres, statistiques, fiche d'actions ===
  searchTerm = '';
  filterStatut = '';
  filterCategorie = '';
  sheet: any = null;
  readonly statutOptions = [
    { value: 'NOUVELLE', label: 'Nouvelle' },
    { value: 'A_LETUDE', label: "À l'étude" },
    { value: 'VALIDEE', label: 'Validée' },
    { value: 'REJETEE', label: 'Rejetée' },
  ];

  statutLabel(s: string): string {
    return this.statutOptions.find((o) => o.value === s)?.label || (s || '').replace(/_/g, ' ');
  }

  get categorieOptions() {
    const cats = Array.from(new Set(this.idees.map((i: any) => i.categorie).filter(Boolean))).sort();
    return cats.map((c) => ({ value: c, label: c }));
  }

  get filteredIdees(): any[] {
    const q = this.searchTerm.trim().toLowerCase();
    return this.idees.filter((i: any) =>
      (!this.filterStatut || i.statut === this.filterStatut) &&
      (!this.filterCategorie || i.categorie === this.filterCategorie) &&
      (!q || [i.titre, i.description, i.auteur, i.categorie].some((v) => String(v || '').toLowerCase().includes(q))));
  }

  get stats() {
    const count = (st: string) => this.idees.filter((i: any) => i.statut === st).length;
    return {
      nouvelles: count('NOUVELLE'),
      validees: count('VALIDEE'),
      rejetees: count('REJETEE'),
      votes: this.idees.reduce((n: number, i: any) => n + (Number(i.votes) || 0), 0),
      categories: new Set(this.idees.map((i: any) => i.categorie).filter(Boolean)).size,
    };
  }

  resetFilters() { this.searchTerm = ''; this.filterStatut = ''; this.filterCategorie = ''; this.cdr.markForCheck(); }
  openSheet(idee: any) { this.sheet = idee; this.cdr.markForCheck(); }
  closeSheet() { this.sheet = null; this.cdr.markForCheck(); }
  sheetAction(type: string) {
    const idee = this.sheet;
    this.closeSheet();
    if (!idee) return;
    if (type === 'Sélectionner') this.toggleSelection(idee.id);
    else this.action(type, idee.id);
  }

  getStatutClass(s: string): string {
    const map: any = { 
       'NOUVELLE': 'bg-yellow-50 text-yellow-600', 
       'A_LETUDE': 'bg-[#e6f3eb] text-[#008d36]', 
       'VALIDEE': 'bg-[#e6f3eb] text-[#008d36]', 
       'REJETEE': 'bg-red-50 text-red-500' 
    };
    return map[s] || 'bg-gray-100 text-gray-500';
  }

  action(type: string, id?: string) {
    if (type === 'Nouvelle idée') {
      this.formData = { titre: '', categorie: 'Environnement', description: '' };
      this.showModal = true;
    } else if (id && type === 'Approuver') {
      this.isLoading = true;
      this.adminData.updateEntity('idees', id, { statut: 'VALIDEE' }).subscribe({ next: () => this.refreshData(true), error: () => { this.isLoading = false; this.cdr.markForCheck(); this.showAlert('Erreur', 'error'); } });
    } else if (id && type === 'Rejeter') {
      this.isLoading = true;
      this.adminData.updateEntity('idees', id, { statut: 'REJETEE' }).subscribe({ next: () => this.refreshData(true), error: () => { this.isLoading = false; this.cdr.markForCheck(); this.showAlert('Erreur', 'error'); } });
    } else if (id && type === 'Supprimer') {
      this.openConfirm('Supprimer cette idée ?', 'Voulez-vous vraiment supprimer définitivement cette idée ?', 'delete', id);
    }
  }

  submitForm() {
    if (!this.formData.titre) {
      this.showAlert('Veuillez saisir un titre', 'info');
      return;
    }
      this.isLoading = true;
    this.showModal = false;
    this.adminData.createEntity('idees', {
      titre: this.formData.titre,
      categorie: this.formData.categorie,
      description: this.formData.description,
      statut: 'NOUVELLE',
      votes: 0,
      createdAt: new Date().toISOString()
    }).subscribe({ next: () => this.refreshData(true), error: () => { this.isLoading = false; this.cdr.markForCheck(); this.showAlert('Erreur', 'error'); } });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
