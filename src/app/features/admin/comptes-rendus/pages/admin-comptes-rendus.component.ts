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
import { BackgroundSaveService, BackgroundJob } from '../../../../core/services/background-save.service';
import { MOBILE_KIT } from '../../../../shared/components/mobile-kit/mobile-kit';

@Component({
  selector: 'app-admin-comptes-rendus',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, AlertPopupComponent, ConfirmDialogComponent, BulkActionsBarComponent, ...MOBILE_KIT],
  styles: [`
    ::ng-deep #cr-editor { font-size: 15px; line-height: 1.6; color: #1f2937; }
    ::ng-deep #cr-editor h1 { font-size: 2em !important; font-weight: 800 !important; margin-top: 1em; margin-bottom: 0.5em; line-height: 1.2; display: block; }
    ::ng-deep #cr-editor h2 { font-size: 1.5em !important; font-weight: 700 !important; margin-top: 1em; margin-bottom: 0.5em; line-height: 1.3; display: block; }
    ::ng-deep #cr-editor h3 { font-size: 1.25em !important; font-weight: 600 !important; margin-top: 1em; margin-bottom: 0.5em; line-height: 1.4; display: block; }
    ::ng-deep #cr-editor h4 { font-size: 1.1em !important; font-weight: 600 !important; margin-top: 1em; margin-bottom: 0.5em; display: block; }
    ::ng-deep #cr-editor p { margin-bottom: 1em; display: block; }
    ::ng-deep #cr-editor ul { list-style-type: disc !important; margin-left: 1.5em !important; margin-bottom: 1em; display: block; }
    ::ng-deep #cr-editor ol { list-style-type: decimal !important; margin-left: 1.5em !important; margin-bottom: 1em; display: block; }
    ::ng-deep #cr-editor li { margin-bottom: 0.25em; display: list-item; }
    ::ng-deep #cr-editor blockquote { border-left: 4px solid #e5e7eb; padding-left: 1em; color: #4b5563; font-style: italic; display: block; }
    ::ng-deep #cr-editor a { color: #2563eb; text-decoration: underline; }
    ::ng-deep #cr-editor img { max-width: 100%; height: auto; border-radius: 8px; margin: 1em 0; border: 1px solid #e5e7eb; }
  `],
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
    <app-bulk-actions-bar *ngIf="rbac.hasPermission('comptes_rendus.delete')"
      [selectedCount]="selectedIds.size"
      [loading]="loadingBulk"
      (deleteSelected)="bulkDeleteSelected()"
      (deleteAll)="bulkDeleteAll()"
      (clear)="clearSelection()">
    </app-bulk-actions-bar>

    <!-- ===== Téléphone : présentation de la page Adhérents ===== -->
    <app-m-hero icon="fa-file-contract" title="Comptes-Rendus" [subtitle]="total + ' rapports et synthèses disponibles'" [loading]="isLoading" (refresh)="refreshMobile()"></app-m-hero>
    <div class="m-stats">
      <app-m-stat icon="fa-solid fa-file-contract" [value]="total" label="Total rapports"></app-m-stat>
      <app-m-stat icon="fa-solid fa-circle-check" tone="teal" [value]="mStats.publies" label="Publiés"></app-m-stat>
      <app-m-stat icon="fa-solid fa-lock" tone="violet" [value]="mStats.internes" label="Internes"></app-m-stat>
      <app-m-stat icon="fa-solid fa-pen" tone="gray" [value]="mStats.brouillons" label="Brouillons"></app-m-stat>
      <app-m-stat icon="fa-solid fa-paperclip" tone="blue" [value]="mStats.pieces" label="Pièces jointes" [extra]="mStats.ceMois + ' ce mois-ci'" [wide]="true"></app-m-stat>
    </div>
    <button *ngIf="rbac.hasPermission('comptes_rendus.create')" (click)="action('Rédiger')" class="m-cta"><i class="fa-solid fa-pen-nib"></i> Rédiger</button>
    <div *ngIf="rbac.hasPermission('comptes_rendus.export')" class="md:hidden mb-3">
      <button (click)="exportExcel()" class="m-btn-soft"><i class="fa-solid fa-file-excel"></i> Exporter en Excel</button>
    </div>
    <app-m-search [(value)]="mSearch" placeholder="Rechercher un compte-rendu..."></app-m-search>
    <div class="m-chips chip-scroller">
      <app-m-chip [primary]="true" icon="fa-solid fa-table-cells-large" label="Tous" allLabel="Tous les statuts" [options]="mStatutOptions" [(value)]="mFilterStatut"></app-m-chip>
      <app-m-chip icon="fa-solid fa-bullseye" label="Audience" allLabel="Toutes les audiences" [options]="mVisibiliteOptions" [(value)]="mFilterVisibilite"></app-m-chip>
      <app-m-chip icon="fa-solid fa-user-pen" label="Auteur" allLabel="Tous les auteurs" [options]="mAuteurOptions" [(value)]="mFilterAuteur"></app-m-chip>
      <button *ngIf="mSearch || mFilterStatut || mFilterVisibilite || mFilterAuteur" (click)="mResetFilters()" class="shrink-0 rounded-full flex items-center gap-2 px-3 py-2 text-[13px] font-bold bg-[#e6f3eb] text-[#0b7a35] border border-[#d1e8d9]">
        <i class="fa-solid fa-filter-circle-xmark text-xs"></i> Effacer
      </button>
    </div>

    <!-- Header (tablette et ordinateur) -->
    <div class="hidden md:flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
      <div class="flex items-center gap-4">
        <div class="w-14 h-14 rounded-2xl bg-[#e6f3eb] flex items-center justify-center shrink-0">
          <i class="fa-solid fa-file-contract text-[#008d36] text-2xl"></i>
        </div>
        <div>
          <h2 class="text-2xl font-black text-gray-900 tracking-tight">Comptes-Rendus</h2>
          <p class="text-[13px] text-gray-500 font-medium mt-0.5">{{ total }} rapports et synthèses disponibles.</p>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <button *ngIf="rbac.hasPermission('comptes_rendus.export')" (click)="exportExcel()" class="px-5 py-2.5 bg-[#107c41] text-white rounded-xl text-sm font-bold shadow-sm hover:bg-[#0c5e31] transition-colors flex items-center gap-2" title="Exporter la liste en Excel">
          <i class="fa-solid fa-file-excel"></i> Excel
        </button>
        <button *ngIf="rbac.hasPermission('comptes_rendus.create')" (click)="action('Rédiger')" class="px-5 py-2.5 bg-[#022c16] text-white rounded-xl text-sm font-bold shadow-sm hover:bg-[#008d36] transition-colors flex items-center gap-2">
          <i class="fa-solid fa-pen-nib"></i> Rédiger
        </button>
      </div>
    </div>

    <!-- Loading state -->
    <div *ngIf="isLoading" class="flex items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
      <div class="text-center">
        <i class="fa-solid fa-circle-notch fa-spin text-4xl text-[#008d36] mb-4"></i>
        <p class="text-gray-500 text-sm font-medium">Chargement des comptes-rendus...</p>
      </div>
    </div>

    <div *ngIf="!isLoading && comptesRendus.length === 0" class="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
      <div class="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4">
        <i class="fa-solid fa-file-contract text-3xl text-gray-300"></i>
      </div>
      <h3 class="text-lg font-bold text-gray-900 mb-1">Aucun compte-rendu</h3>
      <p class="text-sm text-gray-500">Rédigez le premier rapport pour cette instance.</p>
    </div>

    <!-- Select All Bar -->
    <div *ngIf="!isLoading && comptesRendus.length > 0" class="mb-4 flex items-center gap-3 bg-white p-4 rounded-2xl border border-gray-100">
      <input type="checkbox" [checked]="selectedIds.size === comptesRendus.length && comptesRendus.length > 0" (change)="toggleAllSelection()" class="w-4 h-4 cursor-pointer accent-[#008d36]">
      <span class="text-sm font-semibold text-gray-600">Sélectionner tout ({{ comptesRendus.length }})</span>
    </div>

    <!-- Liste en cartes : téléphone -->
    <div *ngIf="!isLoading && comptesRendus.length > 0" class="m-list mb-8">
      <app-m-card *ngFor="let cr of mFilteredComptesRendus; trackBy: trackById" [title]="cr.titre" [image]="mCover(cr)" icon="fa-regular fa-file-lines"
        [badge]="mStatutLabel(cr.statut)" [badgeClass]="getStatutClass(cr.statut)" [selected]="isSelected(cr.id)" (tap)="openSheet(cr)">
        <p *ngIf="cr.lieu"><i class="fa-solid fa-location-dot"></i><span>{{ cr.lieu }}</span></p>
        <p><i class="fa-solid fa-user-pen"></i><span>{{ cr.auteur || 'N/A' }}</span></p>
        <p><i class="fa-regular fa-calendar"></i><span>{{ (cr.date || cr.createdAt) | date:'dd/MM/yyyy' }}</span></p>
        <p *ngIf="cr.attachments?.length"><i class="fa-solid fa-paperclip"></i><span>{{ cr.attachments.length }} pièce(s) jointe(s)</span></p>
      </app-m-card>
      <div *ngIf="mFilteredComptesRendus.length === 0" class="m-empty">Aucun compte-rendu ne correspond à ces filtres</div>
    </div>

    <!-- Fiche d'actions : téléphone -->
    <app-m-sheet [open]="!!sheet" [label]="'Actions pour ' + (sheet?.titre || '')" (closed)="closeSheet()">
      <ng-container *ngIf="sheet">
        <div class="m-sheet-head">
          <div class="m-sheet-avatar"><i class="fa-regular fa-file-lines"></i></div>
          <p class="m-sheet-title flex-1 min-w-0">{{ sheet.titre }}</p>
          <span class="text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0" [ngClass]="getStatutClass(sheet.statut)">{{ mStatutLabel(sheet.statut) }}</span>
        </div>
        <div class="m-sheet-info">
          <p *ngIf="mExcerpt(sheet)" class="text-gray-700">{{ mExcerpt(sheet) }}</p>
          <p *ngIf="sheet.lieu"><i class="fa-solid fa-location-dot"></i>{{ sheet.lieu }}</p>
          <p><i class="fa-solid fa-user-pen"></i>{{ sheet.auteur || 'N/A' }}</p>
          <p><i class="fa-regular fa-calendar"></i>{{ (sheet.date || sheet.createdAt) | date:'dd/MM/yyyy' }}</p>
          <p><i class="fa-solid fa-bullseye"></i>{{ mVisibiliteLabel(sheet) }}</p>
          <p *ngFor="let a of sheet.attachments || []"><i class="fa-solid fa-paperclip"></i>{{ a.name }}</p>
        </div>
        <div class="m-actions">
          <button *ngIf="rbac.hasPermission('comptes_rendus.export')" (click)="sheetAction('pdf')" class="m-btn-primary"><i class="fa-solid fa-file-pdf"></i> Exporter en PDF</button>
          <div class="m-actions-2">
            <button (click)="sheetAction('select')" class="m-btn-gray"><i class="fa-regular fa-square-check text-sm"></i> {{ isSelected(sheet.id) ? 'Désélectionner' : 'Sélectionner' }}</button>
            <button *ngIf="rbac.hasPermission('comptes_rendus.delete')" (click)="sheetAction('delete')" class="m-btn-danger"><i class="fa-solid fa-trash text-sm"></i> Supprimer</button>
          </div>
        </div>
      </ng-container>
    </app-m-sheet>

    <!-- Grille : tablette et ordinateur -->
    <div *ngIf="!isLoading && comptesRendus.length > 0" class="hidden md:grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
      <div *ngFor="let cr of comptesRendus; trackBy: trackById" class="relative bg-white rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 p-5 group hover:shadow-lg transition-all relative overflow-hidden flex flex-col"
           [class.bg-red-50]="isSelected(cr.id)"
           [class.ring-2]="isSelected(cr.id)"
           [class.ring-red-400]="isSelected(cr.id)">
        
        <div class="absolute top-3 right-3 flex items-center gap-2 z-10">
          <button *ngIf="rbac.hasPermission('comptes_rendus.export')" (click)="exportPDF(cr)" class="w-7 h-7 rounded-lg bg-red-50 text-red-500 flex items-center justify-center hover:bg-red-100 transition-colors" title="Exporter en PDF">
            <i class="fa-solid fa-file-pdf"></i>
          </button>
          <input type="checkbox" [checked]="isSelected(cr.id)" (change)="toggleSelection(cr.id)" class="w-4 h-4 cursor-pointer accent-[#008d36]">
        </div>
        
        <div class="flex items-start justify-between gap-4 mb-4 mt-2">
          <div class="flex-1">
            <div class="flex items-center gap-2 mb-2">
              <span [class]="getStatutClass(cr.statut)" class="text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">{{ cr.statut }}</span>
            </div>
            <h3 class="text-[16px] font-bold text-gray-900 leading-snug line-clamp-2">{{ cr.titre }}</h3>
            <p class="text-[13px] text-gray-500 font-medium mt-2 flex items-center gap-1.5"><i class="fa-solid fa-location-dot text-gray-400"></i> {{ cr.lieu }}</p>
            <p class="text-[13px] text-gray-500 font-medium mt-1 flex items-center gap-1.5"><i class="fa-solid fa-user-pen text-gray-400"></i> {{ cr.auteur }}</p>
          </div>
          <div class="w-12 h-12 rounded-full bg-[#e6f3eb] flex items-center justify-center shrink-0">
             <i class="fa-regular fa-file-lines text-[#008d36] text-xl"></i>
          </div>
        </div>
        
        <div class="mt-auto flex items-center justify-between pt-4 border-t border-gray-100">
          <span class="text-xs font-bold text-gray-400 flex items-center gap-1.5"><i class="fa-regular fa-calendar"></i> {{ cr.date | date:'dd/MM/yyyy' }}</span>
          <div class="flex gap-2">
            <button class="w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 transition-colors">
               <i class="fa-solid fa-eye text-xs"></i>
            </button>
            <button *ngIf="rbac.hasPermission('comptes_rendus.delete')" (click)="action('Supprimer', cr.id)" class="w-8 h-8 rounded-lg bg-red-50 hover:bg-red-100 flex items-center justify-center text-red-500 transition-colors">
              <i class="fa-solid fa-trash text-xs"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
    
    <!-- Modal Création -->
    <div *ngIf="showModal" class="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 overflow-y-auto">
      <div class="bg-white rounded-3xl w-full max-w-4xl shadow-2xl animate-fade-in-up my-4 overflow-hidden flex flex-col max-h-[90vh]">
        
        <!-- Header Modale -->
        <div class="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/50 shrink-0">
          <h3 class="font-black text-xl text-gray-900 flex items-center gap-3">
             <div class="w-10 h-10 rounded-xl bg-[#e6f3eb] flex items-center justify-center">
               <i class="fa-solid fa-pen-nib text-[#008d36]"></i>
             </div>
             Nouveau compte-rendu détaillé
          </h3>
          <button (click)="showModal = false" class="text-gray-400 hover:text-gray-600 w-8 h-8 flex items-center justify-center rounded-xl hover:bg-gray-100 transition-colors">
            <i class="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>
        
        <!-- Corps de la Modale -->
        <div class="p-6 overflow-y-auto flex-1 custom-scrollbar space-y-6">
          
          <!-- Infos de base -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div class="md:col-span-2">
              <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Titre <span class="text-red-500">*</span></label>
              <input type="text" [(ngModel)]="formData.titre" class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 font-medium focus:border-[#022c16] focus:ring-1 focus:ring-[#022c16] transition-all outline-none" placeholder="Titre du rapport (ex: Réunion de Bureau)">
            </div>
            <div>
              <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Auteur</label>
              <input type="text" [(ngModel)]="formData.auteur" class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 font-medium focus:border-[#022c16] focus:ring-1 focus:ring-[#022c16] transition-all outline-none" placeholder="Nom de l'auteur">
            </div>
            <div class="md:col-span-3">
              <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Lieu / Date</label>
              <input type="text" [(ngModel)]="formData.lieu" class="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 font-medium focus:border-[#022c16] focus:ring-1 focus:ring-[#022c16] transition-all outline-none" placeholder="Lieu, Réunion Zoom, etc.">
            </div>
          </div>

          <hr class="border-gray-100">

          <!-- Éditeur de Texte Riche (Style Word) -->
          <div>
            <label class="block text-[13px] font-bold text-gray-700 mb-1.5 flex justify-between items-center">
              <span>Contenu du rapport <span class="text-red-500">*</span></span>
              <span class="text-[10px] font-normal text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">Copier-collez depuis Word supporté</span>
            </label>
            <div class="border border-gray-200 rounded-xl overflow-hidden focus-within:border-[#022c16] focus-within:ring-1 focus-within:ring-[#022c16] transition-all">
              
              <!-- Toolbar WYSIWYG -->
              <div class="bg-gray-50 border-b border-gray-200 p-2 flex flex-wrap items-center gap-1">
                <!-- Text formatting -->
                <button (click)="execCommand('bold')" class="w-8 h-8 rounded hover:bg-gray-200 flex items-center justify-center text-gray-700 transition-colors" title="Gras (Ctrl+B)"><i class="fa-solid fa-bold"></i></button>
                <button (click)="execCommand('italic')" class="w-8 h-8 rounded hover:bg-gray-200 flex items-center justify-center text-gray-700 transition-colors" title="Italique (Ctrl+I)"><i class="fa-solid fa-italic"></i></button>
                <button (click)="execCommand('underline')" class="w-8 h-8 rounded hover:bg-gray-200 flex items-center justify-center text-gray-700 transition-colors" title="Souligné (Ctrl+U)"><i class="fa-solid fa-underline"></i></button>
                
                <div class="w-px h-6 bg-gray-300 mx-1"></div>
                
                <!-- Alignments -->
                <button (click)="execCommand('justifyLeft')" class="w-8 h-8 rounded hover:bg-gray-200 flex items-center justify-center text-gray-700 transition-colors" title="Aligner à gauche"><i class="fa-solid fa-align-left"></i></button>
                <button (click)="execCommand('justifyCenter')" class="w-8 h-8 rounded hover:bg-gray-200 flex items-center justify-center text-gray-700 transition-colors" title="Centrer"><i class="fa-solid fa-align-center"></i></button>
                <button (click)="execCommand('justifyRight')" class="w-8 h-8 rounded hover:bg-gray-200 flex items-center justify-center text-gray-700 transition-colors" title="Aligner à droite"><i class="fa-solid fa-align-right"></i></button>
                <button (click)="execCommand('justifyFull')" class="w-8 h-8 rounded hover:bg-gray-200 flex items-center justify-center text-gray-700 transition-colors" title="Justifier"><i class="fa-solid fa-align-justify"></i></button>

                <div class="w-px h-6 bg-gray-300 mx-1"></div>
                
                <!-- Lists -->
                <button (click)="execCommand('insertUnorderedList')" class="w-8 h-8 rounded hover:bg-gray-200 flex items-center justify-center text-gray-700 transition-colors" title="Liste à puces"><i class="fa-solid fa-list-ul"></i></button>
                <button (click)="execCommand('insertOrderedList')" class="w-8 h-8 rounded hover:bg-gray-200 flex items-center justify-center text-gray-700 transition-colors" title="Liste numérotée"><i class="fa-solid fa-list-ol"></i></button>
                
                <div class="w-px h-6 bg-gray-300 mx-1"></div>
                
                <!-- Colors -->
                <div class="flex items-center gap-1 relative group cursor-pointer h-8 px-1 hover:bg-gray-200 rounded" title="Couleur du texte">
                  <i class="fa-solid fa-palette text-gray-700"></i>
                  <input type="color" (input)="onColorChange($event)" class="w-5 h-5 p-0 border-0 cursor-pointer bg-transparent">
                </div>
                
                <div class="w-px h-6 bg-gray-300 mx-1"></div>

                <!-- Media -->
                <button (click)="fileInputImage.click()" class="w-8 h-8 rounded hover:bg-gray-200 flex items-center justify-center text-gray-700 transition-colors" title="Insérer une image">
                  <i class="fa-solid fa-image"></i>
                </button>
                <input #fileInputImage type="file" accept="image/*" class="hidden" (change)="insertImageEditor($event)">

                <div class="w-px h-6 bg-gray-300 mx-1"></div>

                <!-- Headings -->
                <select (change)="onFormatBlockChange($event)" class="h-8 px-2 bg-transparent border-none text-sm text-gray-700 hover:bg-gray-200 rounded cursor-pointer outline-none">
                  <option value="P">Paragraphe</option>
                  <option value="H1">Grand Titre (H1)</option>
                  <option value="H2">Titre Moyen (H2)</option>
                  <option value="H3">Petit Titre (H3)</option>
                  <option value="BLOCKQUOTE">Citation</option>
                </select>

                <button (click)="execCommand('removeFormat')" class="w-8 h-8 rounded hover:bg-gray-200 flex items-center justify-center text-red-500 transition-colors ml-auto" title="Effacer le formatage"><i class="fa-solid fa-eraser"></i></button>
              </div>
              
              <!-- Zone Editable -->
              <div #editor id="cr-editor" contenteditable="true" (input)="onEditorInput()" (paste)="onEditorPaste($event)"
                   class="p-4 min-h-[300px] max-h-[500px] overflow-y-auto bg-white outline-none text-gray-800 text-left" dir="ltr">
              </div>
            </div>
          </div>

          <hr class="border-gray-100">

          <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
            <!-- Pièces jointes -->
            <div>
              <label class="block text-[13px] font-bold text-gray-700 mb-1.5 flex items-center gap-2">
                <i class="fa-solid fa-paperclip text-blue-500"></i> Pièces jointes (PDF, Word, etc.)
              </label>
              <div class="border-2 border-dashed border-gray-200 rounded-xl p-4 text-center hover:bg-gray-50 transition-colors relative">
                <input type="file" multiple (change)="onFilesSelected($event)" class="absolute inset-0 w-full h-full opacity-0 cursor-pointer">
                <i class="fa-regular fa-file-pdf text-3xl text-gray-400 mb-2"></i>
                <p class="text-sm font-bold text-gray-700">Cliquez ou glissez vos fichiers ici</p>
                <p class="text-xs text-gray-500 mt-1">Taille max : 5Mo par fichier</p>
              </div>
              <!-- Liste des fichiers -->
              <div *ngIf="formData.attachments.length > 0" class="mt-3 space-y-2">
                <div *ngFor="let file of formData.attachments; let i = index" class="flex items-center justify-between bg-blue-50/50 border border-blue-100 rounded-lg p-2 px-3">
                  <div class="flex items-center gap-2 truncate">
                    <i class="fa-regular fa-file-lines text-blue-500"></i>
                    <span class="text-xs font-bold text-gray-700 truncate max-w-[150px]">{{ file.name }}</span>
                  </div>
                  <button (click)="removeFile(i)" class="text-red-400 hover:text-red-600 p-1"><i class="fa-solid fa-xmark"></i></button>
                </div>
              </div>
            </div>

            <!-- Audience (Ciblage) -->
            <div>
              <label class="block text-[13px] font-bold text-gray-700 mb-2 flex items-center gap-2">
                <i class="fa-solid fa-bullseye text-orange-500"></i> Visibilité et Audience
              </label>
              <div class="space-y-3 bg-gray-50 p-4 rounded-xl border border-gray-100">
                <label class="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="visibilite" value="PUBLIC" [(ngModel)]="formData.visibilite" class="text-[#008d36] focus:ring-[#008d36] w-4 h-4">
                  <span class="text-sm font-bold text-gray-800">Public (Tout le monde)</span>
                </label>
                <label class="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="visibilite" value="GROUPES" [(ngModel)]="formData.visibilite" class="text-[#008d36] focus:ring-[#008d36] w-4 h-4">
                  <span class="text-sm font-bold text-gray-800">Seulement certains rôles</span>
                </label>
                <label class="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="visibilite" value="PERSONNES" [(ngModel)]="formData.visibilite" class="text-[#008d36] focus:ring-[#008d36] w-4 h-4">
                  <span class="text-sm font-bold text-gray-800">Personnes spécifiques</span>
                </label>
                
                <!-- Si Groupes -->
                <div *ngIf="formData.visibilite === 'GROUPES'" class="pl-6 pt-2 animate-fade-in-up">
                  <p class="text-[11px] text-gray-500 mb-2">Sélectionnez les rôles autorisés :</p>
                  <div class="flex flex-wrap gap-2">
                    <label *ngFor="let role of ['Admin', 'Agent', 'Adhérent']" class="flex items-center gap-1.5 bg-white px-2 py-1 border border-gray-200 rounded shadow-sm cursor-pointer">
                      <input type="checkbox" (change)="toggleRole(role)" [checked]="formData.groupesCibles.includes(role)" class="rounded text-[#008d36] focus:ring-[#008d36]">
                      <span class="text-xs font-bold text-gray-700">{{ role }}</span>
                    </label>
                  </div>
                </div>

                <!-- Si Personnes -->
                <div *ngIf="formData.visibilite === 'PERSONNES'" class="pl-6 pt-2 animate-fade-in-up">
                  <p class="text-[11px] text-gray-500 mb-2">Identifiants ou Noms des personnes :</p>
                  <input type="text" placeholder="Entrez les noms séparés par des virgules..."
                         (change)="updatePersonnesCibles($event)"
                         [value]="formData.personnesCibles.join(', ')"
                         class="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs font-medium focus:border-[#022c16] focus:ring-1 focus:ring-[#022c16] outline-none">
                </div>
              </div>
            </div>
          </div>
          
        </div>
        
        <!-- Footer Modale -->
        <div class="px-6 py-4 border-t border-gray-100 flex justify-end gap-3 bg-gray-50/50 shrink-0">
          <button (click)="showModal = false" class="px-5 py-2.5 text-sm font-bold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl transition-colors shadow-sm">Annuler</button>
          <button (click)="submitForm()" [disabled]="isLoading" class="px-6 py-2.5 text-sm font-bold text-white bg-[#022c16] hover:bg-[#008d36] rounded-xl transition-colors shadow-sm flex items-center gap-2 disabled:opacity-50">
            <i *ngIf="!isLoading" class="fa-solid fa-paper-plane"></i>
            <i *ngIf="isLoading" class="fa-solid fa-spinner fa-spin"></i>
            {{ isLoading ? 'Enregistrement...' : 'Publier le compte-rendu' }}
          </button>
        </div>

      </div>
    </div>
  </div>
  `
})
export class AdminComptesRendusComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  comptesRendus: any[] = [];
  total = 0;
  isLoading = true;

  showModal = false;
  formData: any = {
    titre: '',
    lieu: '',
    auteur: 'Admin',
    contenu: '',
    visibilite: 'PUBLIC',
    groupesCibles: [],
    personnesCibles: [],
    attachments: []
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
    if (this.selectedIds.size === this.comptesRendus.length) this.selectedIds.clear();
    else this.comptesRendus.forEach((i: any) => this.selectedIds.add(i.id));
    this.cdr.markForCheck();
  }

  isSelected(id: string): boolean { return this.selectedIds.has(id); }

  clearSelection() {
    this.selectedIds.clear();
    this.cdr.markForCheck();
  }

  bulkDeleteSelected() {
    if (this.selectedIds.size === 0) return;
    this.openConfirm('Supprimer la selection ?', 'Vous allez supprimer ' + this.selectedIds.size + ' compte(s)-rendu. Cette action est irreversible.', 'bulk_delete_selected');
  }

  bulkDeleteAll() {
    this.openConfirm('Supprimer TOUS les compte(s)-rendu ?', 'ATTENTION: Cette action supprimera TOUS les compte(s)-rendu de la base.', 'bulk_delete_all');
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
      this.adminData.deleteEntity('comptes-rendus', this.confirmActionId).pipe(
        takeUntil(this.destroy$)
      ).subscribe({
        next: () => {
          this.refreshData();
          this.showAlert('Compte-rendu supprimé avec succès');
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
      Promise.all(ids.map(id => this.adminData.deleteEntity('comptes-rendus', id).toPromise()))
        .then(() => {
          this.comptesRendus = this.comptesRendus.filter((cr: any) => !this.selectedIds.has(cr.id));
          this.total = this.comptesRendus.length;
          this.selectedIds.clear();
          this.loadingBulk = false;
          this.cdr.markForCheck();
          this.showAlert(ids.length + ' compte(s)-rendu supprimé(s)');
        })
        .catch(() => { this.loadingBulk = false; this.cdr.markForCheck(); this.showAlert('Erreur', 'error'); });
    } else if (this.confirmActionType === 'bulk_delete_all') {
      this.loadingBulk = true;
      Promise.all(this.comptesRendus.map((cr: any) => this.adminData.deleteEntity('comptes-rendus', cr.id).toPromise()))
        .then(() => {
          this.comptesRendus = [];
          this.total = 0;
          this.selectedIds.clear();
          this.loadingBulk = false;
          this.cdr.markForCheck();
          this.showAlert('Tous les comptes-rendus supprimés');
        })
        .catch(() => { this.loadingBulk = false; this.cdr.markForCheck(); this.showAlert('Erreur', 'error'); });
    }
  }

  constructor(
    private adminData: AdminDataService,
    public rbac: RbacService,
    private cdr: ChangeDetectorRef,
    private bgSave: BackgroundSaveService
  ) {}

  ngOnInit() {
    this.refreshData();
    // Rafraîchir la liste quand un enregistrement en arrière-plan réussit
    this.bgSave.completed$.pipe(takeUntil(this.destroy$)).subscribe((job) => {
      if (job.spec.module === 'comptes-rendus') {
        this.refreshData();
        this.showAlert('Compte-rendu publié avec succès !');
      }
    });
    // « Corriger » depuis le panneau des enregistrements
    this.bgSave.editRequested$.pipe(takeUntil(this.destroy$)).subscribe((module) => {
      if (module === 'comptes-rendus') this.restoreFromJob(this.bgSave.takeEditRequest('comptes-rendus'));
    });
    this.restoreFromJob(this.bgSave.takeEditRequest('comptes-rendus'));
  }

  private emptyForm() {
    return { titre: '', lieu: '', auteur: 'Admin', contenu: '', visibilite: 'PUBLIC', groupesCibles: [], personnesCibles: [], attachments: [] };
  }

  /** Remet le HTML dans l'éditeur (contenteditable) une fois la modale affichée. */
  private setEditorContent(html: string) {
    setTimeout(() => {
      const editor = document.getElementById('cr-editor');
      if (editor) editor.innerHTML = html || '';
    }, 50);
  }

  /** Rouvre le formulaire à l'identique après un enregistrement en échec (« Corriger »). */
  private restoreFromJob(job: BackgroundJob | null) {
    const snap = job?.spec.snapshot;
    if (!snap?.formData) return;
    const f = snap.formData;
    this.formData = {
      ...f,
      groupesCibles: [...(f.groupesCibles || [])],
      personnesCibles: [...(f.personnesCibles || [])],
      attachments: (f.attachments || []).map((a: any) => ({ ...a })),
    };
    this.showModal = true;
    this.cdr.markForCheck();
    this.setEditorContent(this.formData.contenu);
  }

  refreshData() {
    this.adminData.getComptesRendus().pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (res: any) => { 
        this.comptesRendus = res.data; 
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

  // === Téléphone : actualiser, recherche, filtres, statistiques, fiche d'actions ===
  mSearch = '';
  mFilterStatut = '';
  mFilterVisibilite = '';
  mFilterAuteur = '';
  sheet: any = null;
  readonly mStatutOptions = [
    { value: 'PUBLIE', label: 'Publié' },
    { value: 'INTERNE', label: 'Interne' },
    { value: 'BROUILLON', label: 'Brouillon' },
  ];
  readonly mVisibiliteOptions = [
    { value: 'PUBLIC', label: 'Public (tout le monde)' },
    { value: 'GROUPES', label: 'Certains rôles' },
    { value: 'PERSONNES', label: 'Personnes spécifiques' },
  ];
  private mCoverCache = new WeakMap<object, string | null>();
  private mExcerptCache = new WeakMap<object, string>();

  /** Actualiser (téléphone) : vide le cache avant de recharger. */
  refreshMobile() {
    this.adminData.invalidate('comptes-rendus');
    this.isLoading = true;
    this.cdr.markForCheck();
    this.refreshData();
  }

  mStatutLabel(s: string): string {
    return this.mStatutOptions.find((o) => o.value === s)?.label || s || '—';
  }

  mVisibiliteLabel(cr: any): string {
    const v = cr.visibilite || 'PUBLIC';
    if (v === 'GROUPES') return 'Seulement certains rôles' + (cr.groupesCibles?.length ? ' : ' + cr.groupesCibles.join(', ') : '');
    if (v === 'PERSONNES') return 'Personnes spécifiques' + (cr.personnesCibles?.length ? ' : ' + cr.personnesCibles.join(', ') : '');
    return 'Public (tout le monde)';
  }

  get mAuteurOptions() {
    const list = Array.from(new Set((this.comptesRendus || []).map((cr: any) => cr.auteur).filter(Boolean))).sort();
    return list.map((a) => ({ value: a, label: a }));
  }

  get mFilteredComptesRendus(): any[] {
    const q = this.mSearch.trim().toLowerCase();
    return (this.comptesRendus || []).filter((cr: any) =>
      (!this.mFilterStatut || cr.statut === this.mFilterStatut) &&
      (!this.mFilterVisibilite || (cr.visibilite || 'PUBLIC') === this.mFilterVisibilite) &&
      (!this.mFilterAuteur || cr.auteur === this.mFilterAuteur) &&
      (!q || [cr.titre, cr.lieu, cr.auteur, this.mExcerpt(cr)].some((v) => String(v || '').toLowerCase().includes(q))));
  }

  get mStats() {
    const list = this.comptesRendus || [];
    const count = (st: string) => list.filter((cr: any) => cr.statut === st).length;
    const now = new Date();
    return {
      publies: count('PUBLIE'),
      internes: count('INTERNE'),
      brouillons: count('BROUILLON'),
      pieces: list.reduce((n: number, cr: any) => n + (cr.attachments?.length || 0), 0),
      ceMois: list.filter((cr: any) => {
        const d = new Date(cr.date || cr.createdAt);
        return !isNaN(d.getTime()) && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }).length,
    };
  }

  /** Image de couverture : première image jointe, sinon première image du contenu. */
  mCover(cr: any): string | null {
    if (!cr || typeof cr !== 'object') return null;
    if (this.mCoverCache.has(cr)) return this.mCoverCache.get(cr)!;
    const att = (cr.attachments || []).find((a: any) => a?.url && String(a.type || '').startsWith('image/'));
    const img = att?.url || /<img[^>]+src=["']([^"']+)["']/i.exec(cr.contenu || '')?.[1] || null;
    this.mCoverCache.set(cr, img);
    return img;
  }

  /** Début du texte du rapport (sans mise en forme). */
  mExcerpt(cr: any): string {
    if (!cr || typeof cr !== 'object') return '';
    if (this.mExcerptCache.has(cr)) return this.mExcerptCache.get(cr)!;
    const text = String(cr.contenu || '').replace(/<img[^>]*>/gi, ' ').replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"')
      .replace(/\s+/g, ' ').trim();
    const excerpt = text.length > 300 ? text.slice(0, 300) + '…' : text;
    this.mExcerptCache.set(cr, excerpt);
    return excerpt;
  }

  mResetFilters() { this.mSearch = ''; this.mFilterStatut = ''; this.mFilterVisibilite = ''; this.mFilterAuteur = ''; this.cdr.markForCheck(); }
  openSheet(cr: any) { this.sheet = cr; this.cdr.markForCheck(); }
  closeSheet() { this.sheet = null; this.cdr.markForCheck(); }
  sheetAction(type: 'pdf' | 'select' | 'delete') {
    const cr = this.sheet;
    this.closeSheet();
    if (!cr) return;
    if (type === 'pdf') this.exportPDF(cr);
    else if (type === 'select') this.toggleSelection(cr.id);
    else this.action('Supprimer', cr.id);
  }

  trackById(index: number, item: any): string {
    return item.id;
  }

  getStatutClass(statut: string): string {
    const map: any = {
      'PUBLIE': 'bg-[#e6f3eb] text-[#008d36]',
      'INTERNE': 'bg-purple-50 text-purple-600',
      'BROUILLON': 'bg-gray-100 text-gray-500'
    };
    return map[statut] || 'bg-gray-100 text-gray-500';
  }

  action(type: string, id?: string) {
    if (type === 'Rédiger') {
      this.formData = this.emptyForm();
      this.showModal = true;
      this.setEditorContent('');
    } else if (type === 'Supprimer' && id) {
      this.openConfirm('Supprimer ce compte-rendu ?', 'Êtes-vous sûr de vouloir supprimer définitivement ce compte-rendu ?', 'delete', id);
    }
  }

  // === EXPORT LOGIC ===

  exportExcel() {
    if (!this.comptesRendus || this.comptesRendus.length === 0) {
      this.showAlert('Aucun compte-rendu à exporter', 'info');
      return;
    }
    
    // Create CSV content
    const headers = ['ID', 'Titre', 'Auteur', 'Lieu', 'Date', 'Statut', 'Visibilité'];
    const rows = this.comptesRendus.map(cr => [
      cr.id,
      `"${(cr.titre || '').replace(/"/g, '""')}"`,
      `"${(cr.auteur || '').replace(/"/g, '""')}"`,
      `"${(cr.lieu || '').replace(/"/g, '""')}"`,
      cr.createdAt,
      cr.statut,
      cr.visibilite || 'PUBLIC'
    ]);
    
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    // Download
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' }); // BOM for Excel UTF-8
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `comptes_rendus_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    
    this.showAlert('Export Excel réussi !');
  }

  exportPDF(cr: any) {
    // Generate an HTML page to print
    const printWindow = window.open('', '', 'width=800,height=900');
    if (!printWindow) {
      this.showAlert('Veuillez autoriser les pop-ups pour imprimer', 'error');
      return;
    }

    const htmlContent = `
      <html>
        <head>
          <title>Compte Rendu - ${cr.titre}</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #1f2937; line-height: 1.6; }
            .header { border-bottom: 2px solid #008d36; padding-bottom: 20px; margin-bottom: 30px; }
            h1.title { color: #022c16; font-size: 28px; margin: 0 0 10px 0; }
            .meta { font-size: 14px; color: #6b7280; display: flex; gap: 20px; flex-wrap: wrap; }
            .meta div { background: #f3f4f6; padding: 5px 10px; border-radius: 5px; }
            .content { margin-top: 30px; }
            .content h1 { font-size: 24px; font-weight: bold; margin-top: 1.5em; margin-bottom: 0.5em; }
            .content h2 { font-size: 20px; font-weight: bold; margin-top: 1.2em; margin-bottom: 0.5em; }
            .content h3 { font-size: 18px; font-weight: bold; margin-top: 1em; margin-bottom: 0.5em; }
            .content p { margin-bottom: 1em; }
            .content ul { list-style-type: disc; margin-left: 1.5em; margin-bottom: 1em; }
            .content ol { list-style-type: decimal; margin-left: 1.5em; margin-bottom: 1em; }
            .content blockquote { border-left: 4px solid #e5e7eb; padding-left: 1em; font-style: italic; color: #4b5563; }
            .footer { margin-top: 50px; text-align: center; font-size: 12px; color: #9ca3af; border-top: 1px solid #e5e7eb; padding-top: 20px; }
            @media print {
              body { padding: 0; }
              @page { margin: 2cm; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1 class="title">${cr.titre}</h1>
            <div class="meta">
              <div><strong>Auteur :</strong> ${cr.auteur || 'N/A'}</div>
              <div><strong>Lieu :</strong> ${cr.lieu || 'N/A'}</div>
              <div><strong>Date :</strong> ${new Date(cr.createdAt).toLocaleDateString()}</div>
              <div><strong>Statut :</strong> ${cr.statut}</div>
            </div>
          </div>
          <div class="content">
            ${cr.contenu || '<p>Aucun contenu détaillé.</p>'}
          </div>
          
          ${cr.attachments && cr.attachments.length > 0 ? `
          <div style="margin-top: 40px; border: 1px dashed #ccc; padding: 15px;">
            <strong>Pièces jointes (${cr.attachments.length}) :</strong> 
            ${cr.attachments.map((a: any) => a.name).join(', ')}
          </div>
          ` : ''}

          <div class="footer">
            Document généré le ${new Date().toLocaleString()} par le système d'administration.
          </div>
          
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            }
          </script>
        </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  }

  // === WYSISYG & UPLOAD LOGIC ===
  
  execCommand(command: string, value: string = '') {
    document.execCommand(command, false, value);
    this.onEditorInput();
  }

  onColorChange(event: any) {
    const color = event.target.value;
    this.execCommand('foreColor', color);
  }

  onFormatBlockChange(event: any) {
    const format = event.target.value;
    this.execCommand('formatBlock', format);
  }

  insertImageEditor(event: any) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        // Automatically focuses and inserts image at the cursor position
        document.getElementById('cr-editor')?.focus();
        document.execCommand('insertImage', false, e.target.result);
        this.onEditorInput();
      };
      reader.readAsDataURL(file);
    }
    event.target.value = ''; // Reset input
  }

  onEditorInput() {
    const editor = document.getElementById('cr-editor');
    if (editor) {
      this.formData.contenu = editor.innerHTML;
    }
  }

  onEditorPaste(e: ClipboardEvent) {
    // Laisse le navigateur gérer le paste HTML natif de Word
    setTimeout(() => this.onEditorInput(), 10);
  }

  onFilesSelected(event: any) {
    const files = event.target.files;
    if (files) {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (file.size > 5 * 1024 * 1024) {
          this.showAlert(`Le fichier ${file.name} dépasse 5Mo`, 'error');
          continue;
        }
        // Simulation encodage b64 ou simple reference
        const reader = new FileReader();
        reader.onload = (e: any) => {
          this.formData.attachments.push({
            name: file.name,
            type: file.type,
            url: e.target.result // Base64 content
          });
          this.cdr.markForCheck();
        };
        reader.readAsDataURL(file);
      }
    }
    event.target.value = '';
  }

  removeFile(index: number) {
    this.formData.attachments.splice(index, 1);
  }

  toggleRole(role: string) {
    const idx = this.formData.groupesCibles.indexOf(role);
    if (idx > -1) this.formData.groupesCibles.splice(idx, 1);
    else this.formData.groupesCibles.push(role);
  }

  updatePersonnesCibles(event: any) {
    const val = event.target.value;
    this.formData.personnesCibles = val.split(',').map((s: string) => s.trim()).filter((s: string) => !!s);
  }

  submitForm() {
    if (!this.formData.titre) {
      this.showAlert('Veuillez saisir un titre', 'info');
      return;
    }
    if (!this.formData.contenu || this.formData.contenu.trim() === '') {
      this.showAlert('Veuillez rédiger un contenu', 'info');
      return;
    }
    // Payload identique à l'envoi direct d'origine (pièces jointes et images en base64)
    const payload = {
      titre: this.formData.titre,
      contenu: this.formData.contenu,
      lieu: this.formData.lieu,
      auteur: this.formData.auteur,
      statut: 'PUBLIE',
      date: new Date().toISOString(),
      visibilite: this.formData.visibilite,
      groupesCibles: this.formData.groupesCibles,
      personnesCibles: this.formData.personnesCibles,
      attachments: this.formData.attachments
    };

    this.bgSave.enqueue({
      module: 'comptes-rendus',
      route: '/admin/comptes-rendus',
      label: `Ajout du compte-rendu « ${this.formData.titre} »`,
      payload,
      save: (data) => this.adminData.createEntity('comptes-rendus', data),
      snapshot: {
        formData: {
          ...this.formData,
          groupesCibles: [...this.formData.groupesCibles],
          personnesCibles: [...this.formData.personnesCibles],
          attachments: this.formData.attachments.map((a: any) => ({ ...a })),
        },
      },
    });

    // Le formulaire est libéré immédiatement pour la saisie suivante
    this.showModal = false;
    this.formData = this.emptyForm();
    this.cdr.markForCheck();
  }

  ngOnDestroy() {
    this.destroy$!.next();
    this.destroy$!.complete();
  }
}
