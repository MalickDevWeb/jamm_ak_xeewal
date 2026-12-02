import { AlertPopupComponent, AlertType } from '../../../../shared/components/alert-popup/alert-popup.component';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { BulkDeleteService } from '../../../../core/services/bulk-delete.service';
import { BulkActionsBarComponent } from '../../../../shared/components/bulk-actions-bar/bulk-actions-bar.component';
import { Component, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { Subject, takeUntil } from 'rxjs';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminDataService } from '../../../../core/services/admin-data.service';
import { RbacService } from '../../../../core/services/rbac.service';
import { CloudinaryUploadService } from '../../../../core/services/cloudinary-upload.service';
import { BackgroundSaveService, BackgroundFile, BackgroundJob } from '../../../../core/services/background-save.service';

import { PublicVisibilityComponent } from '../../../../shared/components/public-visibility/public-visibility.component';

@Component({
  selector: 'app-admin-sondages',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, AlertPopupComponent, ConfirmDialogComponent, BulkActionsBarComponent, PublicVisibilityComponent],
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
    <app-bulk-actions-bar *ngIf="rbac.hasPermission('sondages.delete')"
      [selectedCount]="selectedIds.size"
      [loading]="loadingBulk"
      (deleteSelected)="bulkDeleteSelected()"
      (deleteAll)="bulkDeleteAll()"
      (clear)="clearSelection()">
    </app-bulk-actions-bar>

<!-- Header -->
    <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
      <div class="flex items-center gap-4">
        <div class="w-14 h-14 rounded-2xl bg-[#e6f3eb] flex items-center justify-center shrink-0">
          <i class="fa-solid fa-chart-bar text-[#008d36] text-2xl"></i>
        </div>
        <div>
          <h2 class="text-2xl font-black text-gray-900 tracking-tight">Sondages</h2>
          <p class="text-[13px] text-gray-500 font-medium mt-0.5">{{ total }} sondages créés pour consulter les citoyens.</p>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <button *ngIf="rbac.hasPermission('sondages.create')" (click)="action('Créer un sondage')" class="px-5 py-2.5 bg-[#022c16] text-white rounded-xl text-sm font-bold shadow-sm hover:bg-[#008d36] transition-colors flex items-center gap-2">
          <i class="fa-solid fa-plus"></i> Créer un sondage
        </button>
      </div>
    </div>

    <!-- Loading state -->
    <div *ngIf="isLoading" class="flex items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
      <div class="text-center">
        <i class="fa-solid fa-circle-notch fa-spin text-4xl text-[#008d36] mb-4"></i>
        <p class="text-gray-500 text-sm font-medium">Chargement des sondages...</p>
      </div>
    </div>
    
    <!-- Empty state -->
    <div *ngIf="!isLoading && sondages.length === 0" class="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
      <div class="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4">
        <i class="fa-solid fa-chart-pie text-3xl text-gray-300"></i>
      </div>
      <h3 class="text-lg font-bold text-gray-900 mb-1">Aucun sondage</h3>
      <p class="text-sm text-gray-500">Créez votre premier sondage pour interroger les citoyens.</p>
    </div>

    <!-- Select All Bar -->
    <!-- Visibilité sur le site public (même principe que l'Agenda) -->
    <app-public-visibility module="sondages" [items]="sondages" [canEdit]="rbac.hasPermission('sondages.update')"></app-public-visibility>

    <div *ngIf="!isLoading && sondages.length > 0" class="mb-4 flex items-center gap-3 bg-white p-4 rounded-2xl border border-gray-100">
      <input type="checkbox" [checked]="selectedIds.size === sondages.length && sondages.length > 0" (change)="toggleAllSelection()" class="w-4 h-4 cursor-pointer accent-[#008d36]">
      <span class="text-sm font-semibold text-gray-600">Sélectionner tout ({{ sondages.length }})</span>
    </div>

    <!-- Cards Grid -->
    <div *ngIf="!isLoading && sondages.length > 0" class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
      <div *ngFor="let s of sondages; trackBy: trackById" 
           class="relative bg-white rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.04)] border-y border-r border-y-gray-100 border-r-gray-100 p-0 transition-all border-l-[6px] overflow-hidden flex flex-col"
           [class.bg-red-50]="isSelected(s.id)"
           [ngClass]="isSelected(s.id) ? 'border-l-red-500' : (s.statut === 'ACTIF' ? 'border-l-[#008d36]' : 'border-l-gray-300')">
        <input type="checkbox" [checked]="isSelected(s.id)" (change)="toggleSelection(s.id)" class="absolute top-3 right-3 w-4 h-4 cursor-pointer accent-[#008d36] z-10 bg-white rounded">
        
        <!-- Image Bannière Optionnelle -->
        <div *ngIf="s.imageUrl" class="w-full h-32 bg-gray-100 relative">
          <img [src]="s.imageUrl" alt="Image du sondage" class="w-full h-full object-cover">
          <div class="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
        </div>

        <div class="p-6 flex-1 flex flex-col">
          <!-- Header carte -->
          <div class="flex items-start justify-between gap-4 mb-5" [ngClass]="{'mt-[-40px] relative z-10': s.imageUrl}">
            <div class="flex-1">
              <div class="flex items-center gap-3 mb-2">
                <span *ngIf="s.statut === 'ACTIF'" class="bg-[#e6f3eb] text-[#008d36] text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider flex items-center shadow-sm">
                  <i class="fa-solid fa-circle-dot text-[8px] mr-1.5 animate-pulse"></i> ACTIF
                </span>
                <span *ngIf="s.statut !== 'ACTIF'" class="bg-gray-100 text-gray-500 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider flex items-center shadow-sm">
                  <i class="fa-solid fa-circle-xmark mr-1.5"></i> CLÔTURÉ
                </span>
                <span class="text-xs text-gray-600 font-medium bg-white px-2.5 py-1 rounded-full border border-gray-200 shadow-sm">{{ s.participants }} participants</span>
              </div>
              <h3 class="text-lg font-bold text-gray-900 leading-snug" [ngClass]="{'mt-2': s.imageUrl}">{{ s.question }}</h3>
            </div>
          </div>

          <!-- Options / Barres -->
          <div class="space-y-4 mb-6 flex-1">
            <div *ngFor="let option of s.options; trackBy: trackByOptionId" class="group">
              <div class="flex items-center justify-between mb-1.5">
                <span class="text-[13px] font-bold text-gray-700">{{ option.texte }}</span>
                <div class="flex items-center gap-2">
                  <span class="text-[13px] font-black text-gray-900">{{ option.votes }}</span>
                  <span class="text-xs font-bold text-gray-400 w-10 text-right">({{ getPct(option.votes, s.participants) }}%)</span>
                </div>
              </div>
              <div class="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                <div class="h-full rounded-full transition-all duration-1000 ease-out"
                     [ngClass]="s.statut === 'ACTIF' ? 'bg-[#008d36]' : 'bg-gray-400'"
                     [style.width]="getPct(option.votes, s.participants) + '%'"></div>
              </div>
            </div>
          </div>

          <!-- Footer carte -->
          <div class="flex items-center justify-between pt-4 border-t border-gray-100 mt-auto">
            <div class="flex items-center gap-2 text-xs font-medium text-gray-400">
              <i class="fa-regular fa-calendar"></i>
              Créé le {{ s.createdAt | date:'dd/MM/yyyy' }}
            </div>
            <div class="flex gap-2">
              <button (click)="action('Clôturer', s.id)" *ngIf="s.statut === 'ACTIF' && rbac.hasPermission('sondages.update')" class="px-4 py-2 text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors">
                Clôturer
              </button>
              <button *ngIf="rbac.hasPermission('sondages.delete')" (click)="action('Supprimer', s.id)" class="w-9 h-9 flex items-center justify-center text-red-500 bg-red-50 hover:bg-red-100 rounded-xl transition-colors">
                <i class="fa-solid fa-trash text-xs"></i>
              </button>
            </div>
          </div>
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
             Créer un sondage
          </h3>
          <button (click)="closeFormModal()" class="text-gray-400 hover:text-gray-600 w-8 h-8 flex items-center justify-center rounded-xl hover:bg-gray-100 transition-colors">
            <i class="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>
        
        <div class="p-6 space-y-5">
          <!-- Image Upload (Optionnel) -->
          <div>
            <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Image d'illustration <span class="text-gray-400 font-normal">(Optionnel)</span></label>
            <div class="relative group cursor-pointer" (click)="fileInput.click()">
              <input #fileInput type="file" accept="image/*" class="hidden" (change)="onFileSelected($event)">
              
              <div *ngIf="!selectedImagePreview && !formData.imageUrl" class="w-full h-32 border-2 border-dashed border-gray-300 rounded-xl bg-gray-50 hover:bg-gray-100 flex flex-col items-center justify-center transition-colors">
                <i class="fa-solid fa-cloud-arrow-up text-2xl text-gray-400 mb-2"></i>
                <span class="text-sm font-medium text-gray-500">Cliquez pour ajouter une image</span>
              </div>
              
              <div *ngIf="selectedImagePreview || formData.imageUrl" class="w-full h-32 border border-gray-200 rounded-xl relative overflow-hidden group-hover:border-[#022c16] transition-colors">
                <img [src]="selectedImagePreview || formData.imageUrl" class="w-full h-full object-cover">
                <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <span class="text-white text-sm font-bold"><i class="fa-solid fa-pen mr-2"></i>Changer l'image</span>
                </div>
              </div>
            </div>
            <button *ngIf="selectedImagePreview || formData.imageUrl" (click)="removeImage($event)" class="mt-2 text-xs font-bold text-red-500 hover:text-red-700 flex items-center gap-1">
              <i class="fa-solid fa-trash-can"></i> Supprimer l'image
            </button>
          </div>

          <div>
            <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Question du sondage <span class="text-red-500">*</span></label>
            <input type="text" [(ngModel)]="formData.question" class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 font-medium focus:border-[#022c16] focus:ring-1 focus:ring-[#022c16] transition-all outline-none" placeholder="Ex: Quel est le projet prioritaire ?">
          </div>
          
          <div>
            <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Options (séparées par une virgule) <span class="text-red-500">*</span></label>
            <input type="text" [(ngModel)]="formData.optionsStr" class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:border-[#022c16] focus:ring-1 focus:ring-[#022c16] transition-all outline-none" placeholder="Ex: Hôpital, Ecole, Route">
            <p class="text-[11px] text-gray-400 font-medium mt-2"><i class="fa-solid fa-circle-info mr-1"></i> Séparez chaque choix par une virgule.</p>
          </div>
          
          <div class="flex justify-end gap-3 pt-2">
            <button (click)="closeFormModal()" class="px-5 py-2.5 text-sm font-bold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl transition-colors shadow-sm">Annuler</button>
            <button (click)="submitForm()" class="px-6 py-2.5 text-sm font-bold text-white bg-[#022c16] hover:bg-[#008d36] rounded-xl transition-colors shadow-sm flex items-center gap-2">
              <i class="fa-solid fa-check"></i> Publier
            </button>
          </div>
        </div>
      </div>
    </div>
  
  </div>
  `
})
export class AdminsondagesComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  sondages: any[] = [];
  total = 0;
  isLoading = true;

  showModal = false;
  formData = {
    question: '',
    optionsStr: '',
    imageUrl: ''
  };

  // Upload State
  selectedImageFile: File | null = null;
  selectedImagePreview: string | null = null;
  
  // Alert State
  alertMessage = '';
  alertType: AlertType = 'success';
  showAlertPopup = false;

  showAlert(message: string, type: AlertType = 'success') {
    this.alertMessage = message;
    this.alertType = type;
    this.showAlertPopup = true;
    setTimeout(() => this.showAlertPopup = false, 3000);
    this.cdr.markForCheck();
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
    if (this.selectedIds.size === this.sondages.length) this.selectedIds.clear();
    else this.sondages.forEach((i: any) => this.selectedIds.add(i.id));
    this.cdr.markForCheck();
  }

  isSelected(id: string): boolean { return this.selectedIds.has(id); }

  clearSelection() {
    this.selectedIds.clear();
    this.cdr.markForCheck();
  }

  bulkDeleteSelected() {
    if (this.selectedIds.size === 0) return;
    this.openConfirm('Supprimer la selection ?', 'Vous allez supprimer ' + this.selectedIds.size + ' sondage(s). Cette action est irreversible.', 'bulk_delete_selected');
  }

  bulkDeleteAll() {
    this.openConfirm('Supprimer TOUS les sondage(s) ?', 'ATTENTION: Cette action supprimera TOUS les sondage(s) de la base.', 'bulk_delete_all');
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

  constructor(
    private adminData: AdminDataService,
    public rbac: RbacService,
    private uploadService: CloudinaryUploadService,
    private cdr: ChangeDetectorRef,
    private bgSave: BackgroundSaveService
  ) {}

  ngOnInit() {
    this.refreshData();
    // Rafraîchir la liste quand un enregistrement en arrière-plan réussit
    this.bgSave.completed$.pipe(takeUntil(this.destroy$)).subscribe((job) => {
      if (job.spec.module === 'sondages') this.refreshData();
    });
    // « Corriger » depuis le panneau des enregistrements
    this.bgSave.editRequested$.pipe(takeUntil(this.destroy$)).subscribe((module) => {
      if (module === 'sondages') this.restoreFromJob(this.bgSave.takeEditRequest('sondages'));
    });
    this.restoreFromJob(this.bgSave.takeEditRequest('sondages'));
  }

  refreshData() {
    this.adminData.getSondages().pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (res: any) => { 
        this.sondages = res.data; 
        this.total = res.total; 
        this.isLoading = false; 
        this.cdr.markForCheck();
      },
      error: () => { 
        this.isLoading = false; 
        this.cdr.markForCheck();
      }
    });
  }

  trackById(index: number, item: any): string {
    return item.id;
  }

  trackByOptionId(index: number, item: any): string {
    return item.id;
  }

  getPct(votes: number, total: number): number {
    return total > 0 ? Math.round((votes / total) * 100) : 0;
  }

  action(type: string, id?: string) {
    if (type === 'Créer un sondage') {
      this.resetForm();
      this.showModal = true;
      this.cdr.markForCheck();
    } else if (type === 'Clôturer' && id) {
      this.isLoading = true;
      this.adminData.updateEntity('sondages', id, { statut: 'CLOS' }).pipe(
        takeUntil(this.destroy$)
      ).subscribe(() => {
        this.showAlert('Sondage clôturé avec succès', 'success');
        this.refreshData();
      });
    } else if (type === 'Supprimer' && id) {
      this.openConfirm('Supprimer', 'Voulez-vous vraiment supprimer ce sondage ?', 'Supprimer', id);
    }
  }

  onConfirmAction() {
    this.showConfirmDialog = false;
    if (this.confirmActionType === 'Supprimer' && this.confirmActionId) {
      this.isLoading = true;
      this.adminData.deleteEntity('sondages', this.confirmActionId).pipe(
        takeUntil(this.destroy$)
      ).subscribe(() => {
        this.showAlert('Sondage supprimé avec succès', 'success');
        this.refreshData();
      });
    } else if (this.confirmActionType === 'bulk_delete_selected') {
      this.loadingBulk = true;
      const ids = Array.from(this.selectedIds);
      Promise.all(ids.map(id => this.adminData.deleteEntity('sondages', id).toPromise()))
        .then(() => {
          this.sondages = this.sondages.filter((s: any) => !this.selectedIds.has(s.id));
          this.total = this.sondages.length;
          this.selectedIds.clear();
          this.loadingBulk = false;
          this.cdr.markForCheck();
          this.showAlert(ids.length + ' sondage(s) supprimé(s)');
        })
        .catch(() => { this.loadingBulk = false; this.cdr.markForCheck(); this.showAlert('Erreur', 'error'); });
    } else if (this.confirmActionType === 'bulk_delete_all') {
      this.loadingBulk = true;
      Promise.all(this.sondages.map((s: any) => this.adminData.deleteEntity('sondages', s.id).toPromise()))
        .then(() => {
          this.sondages = [];
          this.total = 0;
          this.selectedIds.clear();
          this.loadingBulk = false;
          this.cdr.markForCheck();
          this.showAlert('Tous les sondages supprimés');
        })
        .catch(() => { this.loadingBulk = false; this.cdr.markForCheck(); this.showAlert('Erreur', 'error'); });
    }
  }

  onFileSelected(event: any) {
    const file = event.target.files?.[0];
    if (file) this.setImageFile(file);
    // Permet de re-sélectionner le même fichier après une suppression
    if (event.target) event.target.value = '';
  }

  /** Garde l'image EN LOCAL (aperçu uniquement) : elle ne sera envoyée qu'à l'enregistrement. */
  private setImageFile(file: File | null) {
    this.selectedImageFile = file;
    this.selectedImagePreview = null;
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        if (this.selectedImageFile !== file) return; // image changée entre-temps
        this.selectedImagePreview = e.target.result;
        this.cdr.markForCheck();
      };
      reader.readAsDataURL(file);
    }
    this.cdr.markForCheck();
  }

  removeImage(event?: Event) {
    if (event) {
      event.stopPropagation();
    }
    this.setImageFile(null);
    this.formData.imageUrl = '';
    this.cdr.markForCheck();
  }

  private resetForm() {
    this.formData = { question: '', optionsStr: '', imageUrl: '' };
    this.setImageFile(null);
  }

  closeFormModal() {
    this.showModal = false;
    this.resetForm();
    this.cdr.markForCheck();
  }

  /** Rouvre le formulaire à l'identique après un enregistrement en échec (« Corriger »). */
  private restoreFromJob(job: BackgroundJob | null) {
    const snap = job?.spec.snapshot;
    if (!snap) return;
    this.formData = { ...snap.formData };
    this.setImageFile(snap.imageFile || null);
    this.showModal = true;
    this.cdr.markForCheck();
  }

  /**
   * Enregistrement en ARRIÈRE-PLAN : le formulaire se ferme tout de suite, l'admin peut saisir
   * le sondage suivant. L'image est envoyée puis le sondage est enregistré ; en cas d'échec,
   * l'image envoyée est supprimée et « Corriger » rouvre ce formulaire avec tout ce qui a été saisi.
   */
  submitForm() {
    if (!this.formData.question || !this.formData.optionsStr) {
      this.showAlert('Veuillez remplir tous les champs obligatoires', 'error');
      return;
    }

    const options = this.formData.optionsStr.split(',').map(o => o.trim()).filter(o => o.length > 0);
    if (options.length < 2) {
      this.showAlert('Veuillez renseigner au moins 2 options', 'error');
      return;
    }

    const data: Record<string, any> = {
      question: this.formData.question,
      options,
      imageUrl: this.formData.imageUrl || undefined
    };

    const files: BackgroundFile[] = [];
    if (this.selectedImageFile) {
      files.push({
        field: 'imageUrl',
        file: this.selectedImageFile,
        uploader: async (file) => (await this.uploadService.uploadDirect(file, file.name)).url,
      });
    }

    this.bgSave.enqueue({
      module: 'sondages',
      route: '/admin/sondages',
      label: `Création du sondage « ${this.formData.question} »`,
      payload: data,
      files,
      save: (payload) => this.adminData.createEntity('sondages', payload),
      snapshot: {
        formData: { ...this.formData },
        imageFile: this.selectedImageFile,
      },
    });

    // Le formulaire est libéré immédiatement pour la saisie suivante
    this.closeFormModal();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
