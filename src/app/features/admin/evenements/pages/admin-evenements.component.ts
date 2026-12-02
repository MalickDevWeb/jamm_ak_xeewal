import { BulkDeleteService } from '../../../../core/services/bulk-delete.service';
import { BulkActionsBarComponent } from '../../../../shared/components/bulk-actions-bar/bulk-actions-bar.component';
import { Component, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Subject, takeUntil } from 'rxjs';
import { AdminDataService } from '../../../../core/services/admin-data.service';
import { RbacService } from '../../../../core/services/rbac.service';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { AlertPopupComponent, AlertType } from '../../../../shared/components/alert-popup/alert-popup.component';
import { environment } from '../../../../../environments/environment';
import { CategoryPickerComponent } from '../../../../shared/components/category-picker/category-picker.component';
import { MOBILE_KIT } from '../../../../shared/components/mobile-kit/mobile-kit';

@Component({
  selector: 'app-admin-evenements',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, ConfirmDialogComponent, AlertPopupComponent, BulkActionsBarComponent, CategoryPickerComponent, ...MOBILE_KIT],
  template: `
    <div class="animate-fade-in-up min-h-screen md:bg-gradient-to-br md:from-gray-50 md:to-gray-100 md:p-6">
      <!-- ===== Téléphone : présentation de la page Adhérents ===== -->
      <app-m-hero icon="fa-calendar-days" title="Agenda" [subtitle]="total + ' événement(s)'" [loading]="isLoading" (refresh)="refreshEvenements()"></app-m-hero>
      <div class="m-stats">
        <app-m-stat icon="fa-solid fa-calendar-days" [value]="total" label="Total événements"></app-m-stat>
        <app-m-stat icon="fa-solid fa-hourglass-start" tone="blue" [value]="countByStatus('A_VENIR')" label="À venir"></app-m-stat>
        <app-m-stat icon="fa-solid fa-play" tone="teal" [value]="countByStatus('EN_COURS')" label="En cours"></app-m-stat>
        <app-m-stat icon="fa-solid fa-flag-checkered" tone="gray" [value]="countByStatus('TERMINE')" label="Terminés"></app-m-stat>
        <app-m-stat icon="fa-solid fa-eye" tone="violet" [value]="visibleOnSiteCount" label="Visibles sur le site" [extra]="(evenements.length - visibleOnSiteCount) + ' masqué(s)'" [wide]="true"></app-m-stat>
      </div>
      <button *ngIf="rbac.hasPermission('events.create')" (click)="openCreateModal()" class="m-cta"><i class="fa-solid fa-plus"></i> Nouvel événement</button>
      <app-m-search [(value)]="mSearch" placeholder="Rechercher un événement..."></app-m-search>
      <div class="m-chips chip-scroller">
        <app-m-chip [primary]="true" icon="fa-solid fa-table-cells-large" label="Tous" allLabel="Tous les statuts" [options]="mStatutOptions" [(value)]="mFilterStatut"></app-m-chip>
        <app-m-chip icon="fa-solid fa-tag" label="Catégorie" allLabel="Toutes les catégories" [options]="mCategorieOptions" [(value)]="mFilterCategorie"></app-m-chip>
        <app-m-chip icon="fa-solid fa-globe" label="Site public" allLabel="Visibles et masqués" [options]="mSiteOptions" [(value)]="mFilterSite"></app-m-chip>
        <button *ngIf="mSearch || mFilterStatut || mFilterCategorie || mFilterSite" (click)="mResetFilters()" class="shrink-0 rounded-full flex items-center gap-2 px-3 py-2 text-[13px] font-bold bg-[#e6f3eb] text-[#0b7a35] border border-[#d1e8d9]">
          <i class="fa-solid fa-filter-circle-xmark text-xs"></i> Effacer
        </button>
      </div>

      <!-- Header (tablette et ordinateur) -->
      <div class="hidden md:flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
        <div class="flex items-center gap-4 min-w-0">
          <div class="w-14 h-14 rounded-2xl bg-[#e6f3eb] flex items-center justify-center shrink-0">
            <i class="fa-solid fa-calendar-days text-[#008d36] text-2xl"></i>
          </div>
          <div class="min-w-0">
            <h2 class="text-2xl font-black text-gray-900 tracking-tight">Agenda</h2>
            <p class="text-[13px] text-gray-500 font-medium mt-0.5">{{ total }} événement(s)</p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <button (click)="loadEvenements()" class="flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-200 text-[#022c16] text-sm font-bold rounded-xl hover:bg-gray-50 transition-colors shadow-sm">
            <i [class]="isLoading ? 'fa-solid fa-circle-notch fa-spin text-[#008d36]' : 'fa-solid fa-rotate text-[#008d36]'"></i> Actualiser
          </button>
          <button *ngIf="rbac.hasPermission('events.create')" (click)="openCreateModal()" class="px-5 py-2.5 bg-[#022c16] text-white rounded-xl text-sm font-bold shadow-sm hover:bg-[#008d36] transition-colors flex items-center gap-2">
            <i class="fa-solid fa-plus"></i>
            <span>Nouvel événement</span>
          </button>
        </div>
      </div>

      <!-- Visibilité sur le site public (réglée par l'admin) -->
      <div class="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 mb-6">
        <div class="flex flex-col md:flex-row md:items-start md:justify-between gap-3 mb-4">
          <div>
            <h3 class="text-[16px] font-black text-gray-900 flex items-center gap-2"><i class="fa-solid fa-eye text-[#008d36]"></i> Visibilité sur le site public</h3>
            <p class="text-[13px] text-gray-500 mt-0.5">Choisissez les statuts d'événements que les visiteurs peuvent voir (page d'accueil et Agenda). Les événements des statuts décochés restent dans l'admin mais disparaissent du site.</p>
          </div>
          <span *ngIf="visibilityDirty" class="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full shrink-0">Modification non enregistrée</span>
        </div>
        <div class="flex flex-wrap gap-2">
          <button *ngFor="let st of statusList" type="button" (click)="toggleVisibility(st)" [disabled]="!rbac.hasPermission('events.update') || savingVisibility"
            [attr.aria-pressed]="draftVisible.has(st)"
            class="px-3.5 py-2 rounded-full text-[13px] font-bold border flex items-center gap-2 transition disabled:cursor-not-allowed"
            [ngClass]="draftVisible.has(st) ? 'bg-[#e6f3eb] border-[#008d36] text-[#0b7a35]' : 'bg-gray-50 border-gray-200 text-gray-400 line-through'">
            <i class="fa-solid" [ngClass]="draftVisible.has(st) ? 'fa-eye' : 'fa-eye-slash'"></i>
            {{ statutLabel(st) }}
            <span class="text-[11px] font-semibold px-1.5 rounded-full" [ngClass]="draftVisible.has(st) ? 'bg-white text-[#0b7a35]' : 'bg-gray-200 text-gray-500 no-underline'">{{ countByStatus(st) }}</span>
          </button>
        </div>
        <div *ngIf="rbac.hasPermission('events.update')" class="flex flex-wrap items-center justify-between gap-3 mt-4">
          <p class="text-[12px] text-gray-500">
            {{ visibleOnSiteCount }} événement(s) visible(s) sur le site · {{ evenements.length - visibleOnSiteCount }} masqué(s)
          </p>
          <div class="flex gap-2">
            <button *ngIf="visibilityDirty" type="button" (click)="resetVisibility()" class="px-4 py-2 rounded-xl text-sm font-bold text-gray-600 bg-gray-100">Annuler</button>
            <button type="button" (click)="saveVisibility()" [disabled]="!visibilityDirty || savingVisibility"
              class="px-4 py-2 rounded-xl text-sm font-bold text-white bg-[#022c16] hover:bg-[#008d36] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2">
              <i class="fa-solid" [ngClass]="savingVisibility ? 'fa-circle-notch fa-spin' : 'fa-check'"></i> Enregistrer la visibilité
            </button>
          </div>
        </div>
      </div>

      <div *ngIf="isLoading" class="flex items-center justify-center py-20">
        <div class="text-center">
          <i class="fa-solid fa-circle-notch fa-spin text-5xl text-[#022c16] mb-4"></i>
          <p class="text-gray-500 text-lg">Chargement...</p>
        </div>
      </div>

      <div *ngIf="!isLoading && evenements.length === 0" class="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-gray-200">
        <i class="fa-solid fa-calendar text-7xl text-gray-300 mb-4"></i>
        <p class="text-gray-500 text-xl mb-2">Aucun événement</p>
        <button *ngIf="rbac.hasPermission('events.create')" (click)="openCreateModal()" class="text-[#022c16] font-bold hover:underline text-lg">Créer le premier événement →</button>
      </div>

      <!-- Select All Bar -->
      <div *ngIf="!isLoading && evenements.length > 0" class="mb-4 flex items-center gap-3 bg-white p-4 rounded-2xl border border-gray-100">
        <input type="checkbox" [checked]="selectedIds.size === evenements.length && evenements.length > 0" (change)="toggleAllSelection()" class="w-4 h-4 cursor-pointer accent-[#022c16]">
        <span class="text-sm font-semibold text-gray-600">Sélectionner tout ({{ evenements.length }})</span>
      </div>

      <!-- Liste en cartes : téléphone -->
      <div *ngIf="!isLoading && evenements.length > 0" class="m-list mb-8">
        <app-m-card *ngFor="let e of mFilteredEvenements" [title]="e.titre" icon="fa-solid fa-calendar-day"
          [badge]="statutLabel(e.statut)" [badgeClass]="getStatutClass(e.statut)" [selected]="isSelected(e.id)" (tap)="openSheet(e)">
          <p><i class="fa-regular fa-calendar"></i><span>{{ e.date | date:'dd/MM/yyyy' }}<ng-container *ngIf="e.heureDebut"> · {{ e.heureDebut }}<ng-container *ngIf="e.heureFin"> - {{ e.heureFin }}</ng-container></ng-container></span></p>
          <p *ngIf="e.lieu"><i class="fa-solid fa-location-dot"></i><span>{{ e.lieu }}</span></p>
          <p><i class="fa-solid fa-tag"></i><span>{{ e.categorie || 'Général' }}</span></p>
          <p *ngIf="!publicVisible.has(e.statut)"><i class="fa-solid fa-eye-slash"></i><span>Masqué sur le site</span></p>
        </app-m-card>
        <div *ngIf="mFilteredEvenements.length === 0" class="m-empty">Aucun événement ne correspond à ces filtres</div>
      </div>

      <!-- Fiche d'actions : téléphone -->
      <app-m-sheet [open]="!!sheet" [label]="'Actions pour ' + (sheet?.titre || '')" (closed)="closeSheet()">
        <ng-container *ngIf="sheet">
          <div class="m-sheet-head">
            <div class="m-sheet-avatar"><i class="fa-solid fa-calendar-day"></i></div>
            <p class="m-sheet-title flex-1 min-w-0">{{ sheet.titre }}</p>
            <span class="text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0" [ngClass]="getStatutClass(sheet.statut)">{{ statutLabel(sheet.statut) }}</span>
          </div>
          <div class="m-sheet-info">
            <p *ngIf="sheet.description" class="text-gray-700 whitespace-pre-line">{{ sheet.description }}</p>
            <p><i class="fa-solid fa-calendar-days"></i>{{ sheet.date | date:'dd MMMM yyyy' }}</p>
            <p *ngIf="sheet.heureDebut"><i class="fa-solid fa-clock"></i>{{ sheet.heureDebut }}<ng-container *ngIf="sheet.heureFin"> - {{ sheet.heureFin }}</ng-container></p>
            <p *ngIf="sheet.lieu"><i class="fa-solid fa-location-dot"></i>{{ sheet.lieu }}</p>
            <p><i class="fa-solid fa-tag"></i>{{ sheet.categorie || 'Général' }}</p>
            <p><i class="fa-solid" [ngClass]="sheet.statutAuto ? 'fa-wand-magic-sparkles' : 'fa-hand-pointer'"></i>{{ sheet.statutAuto ? 'Statut automatique : calculé à partir de la date' : 'Statut choisi à la main' }}</p>
            <p><i class="fa-solid" [ngClass]="publicVisible.has(sheet.statut) ? 'fa-eye' : 'fa-eye-slash'"></i>{{ publicVisible.has(sheet.statut) ? 'Visible sur le site public' : 'Masqué sur le site public' }}</p>
          </div>
          <div class="m-actions">
            <button *ngIf="rbac.hasPermission('events.update')" (click)="sheetAction('edit')" class="m-btn-primary"><i class="fa-solid fa-pen"></i> Modifier</button>
            <button (click)="sheetAction('view')" class="m-btn-soft"><i class="fa-solid fa-eye"></i> Voir les détails</button>
            <div class="m-actions-2">
              <button *ngIf="rbac.hasPermission('events.update')" (click)="sheetAction('toggle')" [ngClass]="sheet.statut !== 'ANNULE' ? 'm-btn-amber' : 'm-btn-blue'">
                <i class="fa-solid" [ngClass]="sheet.statut !== 'ANNULE' ? 'fa-ban' : 'fa-rotate-left'"></i> {{ sheet.statut !== 'ANNULE' ? 'Annuler' : 'Rétablir' }}
              </button>
              <button (click)="sheetAction('select')" class="m-btn-gray"><i class="fa-regular fa-square-check text-sm"></i> {{ isSelected(sheet.id) ? 'Désélectionner' : 'Sélectionner' }}</button>
              <button *ngIf="rbac.hasPermission('events.delete')" (click)="sheetAction('delete')" class="m-btn-danger"><i class="fa-solid fa-trash text-sm"></i> Supprimer</button>
            </div>
          </div>
        </ng-container>
      </app-m-sheet>

      <!-- Grille : tablette et ordinateur -->
      <div *ngIf="!isLoading" class="hidden md:grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        <div *ngFor="let e of evenements" class="relative group bg-white rounded-3xl shadow-lg border border-gray-100 overflow-hidden hover:shadow-2xl hover:scale-[1.02] transition-all duration-300 flex flex-col"
             [class.ring-2]="isSelected(e.id)" [class.ring-red-400]="isSelected(e.id)" [class.bg-red-50]="isSelected(e.id)">
          <input type="checkbox" [checked]="isSelected(e.id)" (change)="toggleSelection(e.id)" class="absolute top-3 right-3 w-4 h-4 cursor-pointer accent-[#022c16] z-10">
          <div class="p-6 flex-1 flex flex-col">
            <div class="flex flex-wrap items-center gap-2 mb-3 pr-6">
              <span class="bg-gradient-to-r from-purple-100 to-indigo-100 text-purple-700 text-[10px] font-black px-3 py-1.5 rounded-full uppercase tracking-wider">{{ e.categorie || 'Général' }}</span>
              <span class="text-xs text-gray-400">{{ e.date | date:'dd/MM/yyyy' }}</span>
              <span *ngIf="!publicVisible.has(e.statut)" class="whitespace-nowrap text-[10px] font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full inline-flex items-center gap-1" title="Ce statut est masqué sur le site public"><i class="fa-solid fa-eye-slash"></i> Masqué sur le site</span>
            </div>
            <h3 class="text-xl font-black text-gray-900 mb-2 line-clamp-1">{{ e.titre }}</h3>
            <p *ngIf="e.description" class="text-sm text-gray-600 line-clamp-3 mb-4 flex-1">{{ e.description }}</p>
            <div class="flex items-center justify-between pt-4 border-t border-gray-100">
              <button *ngIf="rbac.hasPermission('events.update')" (click)="toggleStatus(e)"
                [ngClass]="e.statut !== 'ANNULE' ? 'bg-[#e6f3eb] text-[#008d36] hover:bg-[#d1e8d9]' : 'bg-red-100 text-red-700 hover:bg-red-200'"
                class="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer border-none"
                [title]="e.statut === 'ANNULE' ? 'Rétablir : le statut suivra de nouveau la date' : 'Marquer comme annulé'">
                <i class="fa-solid mr-1.5" [ngClass]="e.statut !== 'ANNULE' ? 'fa-check-circle' : 'fa-ban'"></i>
                {{ statutLabel(e.statut) }}
                <i *ngIf="e.statutAuto" class="fa-solid fa-wand-magic-sparkles ml-1.5 text-[9px] opacity-60" title="Calculé à partir de la date"></i>
              </button>
              <div class="flex gap-1.5">
                <button (click)="viewEvenement(e)" class="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 hover:bg-[#022c16] hover:text-white flex items-center justify-center transition-all shadow-sm" title="Voir les détails">
                  <i class="fa-solid fa-eye text-sm"></i>
                </button>
                <button *ngIf="rbac.hasPermission('events.update')" (click)="openEditModal(e)" class="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white flex items-center justify-center transition-all shadow-sm" title="Modifier">
                  <i class="fa-solid fa-pen text-sm"></i>
                </button>
                <button *ngIf="rbac.hasPermission('events.delete')" (click)="deleteItem(e.id)" class="w-9 h-9 rounded-xl bg-red-50 text-red-600 hover:bg-red-600 hover:text-white flex items-center justify-center transition-all shadow-sm" title="Supprimer">
                  <i class="fa-solid fa-trash text-sm"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Modal Création / Modification -->
      <div *ngIf="showModal" class="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 sm:p-6" (click)="closeModal()">
        <div class="bg-white rounded-3xl w-full max-w-xl shadow-2xl animate-fade-in-up flex flex-col max-h-[90vh] overflow-hidden border border-gray-100" (click)="$event.stopPropagation()">
          <!-- Modal Header (Fixe) -->
          <div class="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-gray-50/80 to-white shrink-0">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-2xl bg-[#e6f3eb] text-[#008d36] flex items-center justify-center font-bold shadow-sm border border-[#008d36]/10">
                <i class="fa-solid text-base" [class.fa-calendar-plus]="!isEditing" [class.fa-calendar-check]="isEditing"></i>
              </div>
              <div>
                <h3 class="font-black text-lg text-gray-900 leading-tight">
                  {{ isEditing ? "Modifier l'événement" : 'Nouvel événement' }}
                </h3>
                <p class="text-xs text-gray-500 font-medium">Programmation et gestion de l'événement</p>
              </div>
            </div>
            <button (click)="closeModal()" class="text-gray-400 hover:text-gray-600 w-8 h-8 flex items-center justify-center rounded-xl hover:bg-gray-100 transition-colors">
              <i class="fa-solid fa-xmark text-lg"></i>
            </button>
          </div>

          <!-- Modal Body (Défilable, compact, très joli) -->
          <div class="p-6 space-y-4 overflow-y-auto flex-1">
            <!-- Titre -->
            <div>
              <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Titre de l'événement <span class="text-red-500">*</span></label>
              <input type="text" [(ngModel)]="formData.titre" placeholder="Ex: Rencontre citoyenne, Campagne de reboisement..." class="w-full px-4 py-2.5 bg-gray-50/60 border border-gray-200 rounded-xl text-sm text-gray-900 font-medium focus:bg-white focus:border-[#022c16] focus:ring-2 focus:ring-[#022c16]/15 transition-all outline-none">
            </div>

            <!-- Description -->
            <div>
              <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Description</label>
              <textarea [(ngModel)]="formData.description" rows="2" placeholder="Brève description ou ordre du jour de l'événement..." class="w-full px-4 py-2 bg-gray-50/60 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:border-[#022c16] focus:ring-2 focus:ring-[#022c16]/15 transition-all outline-none resize-none"></textarea>
            </div>

            <!-- Date & Catégorie (2 colonnes) -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Date <span class="text-red-500">*</span></label>
                <input type="date" [(ngModel)]="formData.date" class="w-full px-3.5 py-2.5 bg-gray-50/60 border border-gray-200 rounded-xl text-sm text-gray-900 font-medium focus:bg-white focus:border-[#022c16] focus:ring-2 focus:ring-[#022c16]/15 transition-all outline-none">
              </div>
              <div>
                <label for="evenement-categorie" class="block text-[13px] font-bold text-gray-700 mb-1.5">Catégorie</label>
                <!-- Liste gérée dans « Quartiers & Catégories » ; « + Nouvelle » crée une catégorie sans quitter le formulaire -->
                <app-category-picker type="categorie_evenement" inputId="evenement-categorie" emptyLabel="Général"
                  [(value)]="formData.categorie" [canCreate]="canCreateCategory"></app-category-picker>
              </div>
            </div>

            <!-- Heure début & Heure fin (2 colonnes) -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Heure de début</label>
                <input type="time" [(ngModel)]="formData.heureDebut" class="w-full px-3.5 py-2.5 bg-gray-50/60 border border-gray-200 rounded-xl text-sm text-gray-900 font-medium focus:bg-white focus:border-[#022c16] focus:ring-2 focus:ring-[#022c16]/15 transition-all outline-none">
              </div>
              <div>
                <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Heure de fin</label>
                <input type="time" [(ngModel)]="formData.heureFin" class="w-full px-3.5 py-2.5 bg-gray-50/60 border border-gray-200 rounded-xl text-sm text-gray-900 font-medium focus:bg-white focus:border-[#022c16] focus:ring-2 focus:ring-[#022c16]/15 transition-all outline-none">
              </div>
            </div>

            <!-- Lieu & Statut (2 colonnes) -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Lieu</label>
                <input type="text" [(ngModel)]="formData.lieu" placeholder="Ex: Maison de quartier..." class="w-full px-3.5 py-2.5 bg-gray-50/60 border border-gray-200 rounded-xl text-sm text-gray-900 font-medium focus:bg-white focus:border-[#022c16] focus:ring-2 focus:ring-[#022c16]/15 transition-all outline-none">
              </div>
              <div>
                <label for="evenement-statut" class="block text-[13px] font-bold text-gray-700 mb-1.5">Statut</label>
                <!-- À venir / En cours / Terminé se calculent tout seuls à partir de la date et des heures -->
                <select id="evenement-statut" [(ngModel)]="formData.statut" class="w-full px-3.5 py-2.5 bg-gray-50/60 border border-gray-200 rounded-xl text-sm text-gray-900 font-medium focus:bg-white focus:border-[#022c16] focus:ring-2 focus:ring-[#022c16]/15 transition-all outline-none cursor-pointer">
                  <option value="AUTO">Automatique (selon la date)</option>
                  <option value="ANNULE">Annulé</option>
                  <option value="BROUILLON">Brouillon (non publié)</option>
                </select>
                <p *ngIf="formData.statut === 'AUTO'" class="mt-1.5 text-[12px] text-gray-500 flex items-center gap-1.5">
                  <i class="fa-solid fa-wand-magic-sparkles text-[#008d36] text-[11px]"></i>
                  Statut actuel :
                  <span class="font-bold px-2 py-0.5 rounded-full text-[11px]" [ngClass]="getStatutClass(previewStatut)">{{ statutLabel(previewStatut) }}</span>
                </p>
                <p *ngIf="formData.statut !== 'AUTO'" class="mt-1.5 text-[12px] text-gray-500">Choix manuel : la date ne change plus ce statut.</p>
              </div>
            </div>
          </div>

          <!-- Modal Footer (Fixe) -->
          <div class="px-6 py-3.5 border-t border-gray-100 flex items-center justify-end gap-3 bg-gray-50/60 shrink-0">
            <button (click)="closeModal()" class="px-5 py-2.5 text-sm font-bold text-gray-600 bg-white border border-gray-200 hover:bg-gray-100 rounded-xl transition-all shadow-sm">
              Annuler
            </button>
            <button (click)="submitForm()" [disabled]="isSubmitting || !formData.titre || !formData.date" class="px-6 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-[#022c16] to-[#034256] hover:opacity-95 rounded-xl shadow-md hover:shadow-lg transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
              <i *ngIf="isSubmitting" class="fa-solid fa-circle-notch fa-spin text-sm"></i>
              <i *ngIf="!isSubmitting" class="fa-solid" [class.fa-check]="isEditing" [class.fa-plus]="!isEditing"></i>
              <span>{{ isEditing ? 'Enregistrer' : 'Créer l\\'événement' }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Modal Affichage Détails Événement -->
      <div *ngIf="showViewModal && selectedEvenementForView" class="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 sm:p-6" (click)="closeViewModal()">
        <div class="bg-white rounded-3xl w-full max-w-lg shadow-2xl animate-fade-in-up flex flex-col max-h-[90vh] overflow-hidden border border-gray-100" (click)="$event.stopPropagation()">
          <!-- Header -->
          <div class="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-gray-50/80 to-white shrink-0">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-2xl bg-[#e6f3eb] text-[#008d36] flex items-center justify-center font-bold shadow-sm border border-[#008d36]/10">
                <i class="fa-solid fa-calendar-day text-base"></i>
              </div>
              <div>
                <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800">
                  {{ selectedEvenementForView.categorie || 'Général' }}
                </span>
                <h3 class="font-black text-base text-gray-900 leading-tight mt-0.5">Détails de l'événement</h3>
              </div>
            </div>
            <button (click)="closeViewModal()" class="w-8 h-8 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 flex items-center justify-center transition-colors">
              <i class="fa-solid fa-xmark text-lg"></i>
            </button>
          </div>

          <!-- Body -->
          <div class="p-6 space-y-4 overflow-y-auto flex-1">
            <div>
              <h2 class="text-xl font-black text-gray-900 mb-2">{{ selectedEvenementForView.titre }}</h2>
              <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold" [ngClass]="getStatutClass(selectedEvenementForView.statut)">
                {{ statutLabel(selectedEvenementForView.statut) }}
              </span>
            </div>

            <div class="grid grid-cols-2 gap-3 py-3 border-y border-gray-100">
              <div class="flex items-center gap-2.5 text-gray-700 text-sm">
                <i class="fa-solid fa-calendar-days text-[#008d36] w-4"></i>
                <span class="font-medium">{{ selectedEvenementForView.date | date:'dd MMMM yyyy' }}</span>
              </div>
              <div class="flex items-center gap-2.5 text-gray-700 text-sm" *ngIf="selectedEvenementForView.heureDebut">
                <i class="fa-solid fa-clock text-[#008d36] w-4"></i>
                <span class="font-medium">{{ selectedEvenementForView.heureDebut }} <span *ngIf="selectedEvenementForView.heureFin">- {{ selectedEvenementForView.heureFin }}</span></span>
              </div>
              <div class="col-span-2 flex items-center gap-2.5 text-gray-700 text-sm" *ngIf="selectedEvenementForView.lieu">
                <i class="fa-solid fa-location-dot text-[#008d36] w-4"></i>
                <span class="font-medium">{{ selectedEvenementForView.lieu }}</span>
              </div>
            </div>

            <div *ngIf="selectedEvenementForView.description">
              <h4 class="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1.5">Description</h4>
              <p class="text-sm text-gray-700 leading-relaxed whitespace-pre-line bg-gray-50/50 p-4 rounded-2xl border border-gray-100">{{ selectedEvenementForView.description }}</p>
            </div>
          </div>

          <!-- Footer -->
          <div class="px-6 py-3.5 border-t border-gray-100 flex items-center justify-end gap-3 bg-gray-50/60 shrink-0">
            <button (click)="closeViewModal()" class="px-4 py-2 text-sm font-bold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl transition-all shadow-sm">
              Fermer
            </button>
            <button (click)="openEditFromView()" class="px-5 py-2 text-sm font-bold text-white bg-[#022c16] hover:bg-[#008d36] rounded-xl shadow-sm transition-all flex items-center gap-2">
              <i class="fa-solid fa-pen text-xs"></i>
              <span>Modifier</span>
            </button>
          </div>
        </div>
      </div>

      <app-confirm-dialog [visible]="showConfirmDialog" [title]="confirmTitle" message="Cette action est irréversible." (confirm)="confirmDelete()" (cancel)="showConfirmDialog = false"></app-confirm-dialog>
      

    <!-- Bulk Actions Bar -->
    <app-bulk-actions-bar *ngIf="rbac.hasPermission('events.delete')"
      [selectedCount]="selectedIds.size"
      [loading]="loadingBulk"
      (deleteSelected)="bulkDeleteSelected()"
      (deleteAll)="bulkDeleteAll()"
      (clear)="clearSelection()">
    </app-bulk-actions-bar>

<app-alert-popup [visible]="showAlert" [type]="alertType" [title]="alertTitle" [message]="alertMessage" (close)="showAlert = false"></app-alert-popup>
    </div>
  `,
  styles: [`
    .line-clamp-1 { display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
    .line-clamp-3 { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
    .animate-fade-in-up { animation: fadeInUp 0.5s ease-out; }
    @keyframes fadeInUp {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `]
})
export class AdminEvenementsComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  evenements: any[] = [];
  total = 0;
  isLoading = true;
  isSubmitting = false;

  showModal = false;
  isEditing = false;
  editingId: string | null = null;
  showViewModal = false;
  selectedEvenementForView: any = null;

  // === BULK DELETE STATE ===
  selectedIds: Set<string> = new Set();
  loadingBulk = false;

  toggleSelection(id: string) {
    if (this.selectedIds.has(id)) this.selectedIds.delete(id);
    else this.selectedIds.add(id);
    this.cdr.markForCheck();
  }

  toggleAllSelection() {
    if (this.selectedIds.size === this.evenements.length) this.selectedIds.clear();
    else this.evenements.forEach((i: any) => this.selectedIds.add(i.id));
    this.cdr.markForCheck();
  }

  isSelected(id: string): boolean { return this.selectedIds.has(id); }

  clearSelection() {
    this.selectedIds.clear();
    this.cdr.markForCheck();
  }

  bulkDeleteSelected() {
    if (this.selectedIds.size === 0) return;
    this.openConfirm('Supprimer la selection ?', 'Vous allez supprimer ' + this.selectedIds.size + ' evenement(s). Cette action est irreversible.', 'bulk_delete_selected');
  }

  bulkDeleteAll() {
    this.openConfirm('Supprimer TOUS les evenement(s) ?', 'ATTENTION: Cette action supprimera TOUS les evenement(s) de la base.', 'bulk_delete_all');
  }

  showConfirmDialog = false;
  showAlert = false;
  alertType: AlertType = 'info';
  alertTitle = 'Information';
  alertMessage = '';
  itemToDelete: string | null = null;
  confirmTitle = 'Confirmer la suppression';
  confirmMessage = '';
  confirmActionType = '';
  confirmActionId: any = null;

  formData = {
    titre: '',
    description: '',
    date: '',
    heureDebut: '',
    heureFin: '',
    lieu: '',
    categorie: '',
    statut: 'AUTO'
  };

  /** Peut créer une catégorie depuis le formulaire (droit sur les événements ou sur les paramètres). */
  get canCreateCategory(): boolean {
    return ['events.create', 'events.update', 'settings.update'].some((p) => this.rbac.hasPermission(p));
  }

  constructor(
    private adminData: AdminDataService,
    public rbac: RbacService,
    private bulkDelete: BulkDeleteService,
    private cdr: ChangeDetectorRef,
    private http: HttpClient
  ) {}

  ngOnInit() { this.loadEvenements(); this.loadVisibility(); }

  // ===== Visibilité des statuts sur le site public =====
  readonly statusList = ['BROUILLON', 'A_VENIR', 'EN_COURS', 'TERMINE', 'ANNULE'];
  publicVisible = new Set<string>(['A_VENIR', 'EN_COURS', 'TERMINE', 'ANNULE']);
  draftVisible = new Set<string>(this.publicVisible);
  savingVisibility = false;

  statutLabel(s: string): string {
    const map: Record<string, string> = { BROUILLON: 'Brouillon', A_VENIR: 'À venir', EN_COURS: 'En cours', TERMINE: 'Terminé', ANNULE: 'Annulé' };
    return map[s] || s || '—';
  }
  countByStatus(s: string): number { return this.evenements.filter((e: any) => e.statut === s).length; }
  get visibleOnSiteCount(): number { return this.evenements.filter((e: any) => this.publicVisible.has(e.statut)).length; }
  get visibilityDirty(): boolean {
    return this.draftVisible.size !== this.publicVisible.size || [...this.draftVisible].some((s) => !this.publicVisible.has(s));
  }

  loadVisibility() {
    this.http.get<any>(`${environment.apiUrl}/evenements/visibility`).subscribe({
      next: (res) => {
        const list: string[] = res?.data?.statuses || [];
        this.publicVisible = new Set(list);
        this.draftVisible = new Set(list);
        this.cdr.markForCheck();
      },
    });
  }
  toggleVisibility(s: string) {
    if (this.draftVisible.has(s)) this.draftVisible.delete(s); else this.draftVisible.add(s);
    this.draftVisible = new Set(this.draftVisible);
    this.cdr.markForCheck();
  }
  resetVisibility() { this.draftVisible = new Set(this.publicVisible); this.cdr.markForCheck(); }
  saveVisibility() {
    const statuses = this.statusList.filter((s) => this.draftVisible.has(s));
    if (statuses.length === 0 && !confirm("Aucun statut coché : plus aucun événement ne sera visible sur le site. Continuer ?")) return;
    this.savingVisibility = true;
    this.http.put<any>(`${environment.apiUrl}/evenements/visibility`, { statuses }).subscribe({
      next: (res) => {
        this.savingVisibility = false;
        this.publicVisible = new Set(res?.data?.statuses || statuses);
        this.draftVisible = new Set(this.publicVisible);
        this.showAlertMethod('success', 'Visibilité enregistrée', 'Le site public affiche maintenant : ' + (statuses.map((s) => this.statutLabel(s)).join(', ') || 'aucun événement') + '.');
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.savingVisibility = false;
        this.showAlertMethod('error', 'Erreur', err?.error?.message || "Impossible d'enregistrer la visibilité.");
        this.cdr.markForCheck();
      },
    });
  }

  loadEvenements() {
    this.isLoading = true;
    this.adminData.getEvenements().subscribe({
      next: (res: any) => { this.evenements = res.data || []; this.total = res.total || this.evenements.length; this.isLoading = false; this.cdr.markForCheck(); },
      error: () => { this.isLoading = false; this.cdr.markForCheck(); }
    });
  }

  /** Actualiser (téléphone) : vide le cache avant de recharger. */
  refreshEvenements() {
    this.adminData.invalidate('evenements');
    this.loadEvenements();
    this.loadVisibility();
  }

  // === Téléphone : recherche, filtres, fiche d'actions ===
  mSearch = '';
  mFilterStatut = '';
  mFilterCategorie = '';
  mFilterSite = '';
  sheet: any = null;
  readonly mSiteOptions = [
    { value: 'visible', label: 'Visibles sur le site' },
    { value: 'masque', label: 'Masqués sur le site' },
  ];

  get mStatutOptions() { return this.statusList.map((s) => ({ value: s, label: this.statutLabel(s) })); }

  get mCategorieOptions() {
    const cats = Array.from(new Set(this.evenements.map((e: any) => e.categorie || 'Général'))).sort();
    return cats.map((c) => ({ value: c, label: c }));
  }

  get mFilteredEvenements(): any[] {
    const q = this.mSearch.trim().toLowerCase();
    return this.evenements.filter((e: any) =>
      (!this.mFilterStatut || e.statut === this.mFilterStatut) &&
      (!this.mFilterCategorie || (e.categorie || 'Général') === this.mFilterCategorie) &&
      (!this.mFilterSite || (this.mFilterSite === 'visible') === this.publicVisible.has(e.statut)) &&
      (!q || [e.titre, e.description, e.lieu, e.categorie].some((v) => String(v || '').toLowerCase().includes(q))));
  }

  mResetFilters() { this.mSearch = ''; this.mFilterStatut = ''; this.mFilterCategorie = ''; this.mFilterSite = ''; this.cdr.markForCheck(); }
  openSheet(e: any) { this.sheet = e; this.cdr.markForCheck(); }
  closeSheet() { this.sheet = null; this.cdr.markForCheck(); }
  sheetAction(type: 'edit' | 'view' | 'toggle' | 'select' | 'delete') {
    const e = this.sheet;
    this.closeSheet();
    if (!e) return;
    if (type === 'edit') this.openEditModal(e);
    else if (type === 'view') this.viewEvenement(e);
    else if (type === 'toggle') this.toggleStatus(e);
    else if (type === 'select') this.toggleSelection(e.id);
    else this.deleteItem(e.id);
  }

  /**
   * Même règle que le serveur : avant le début → À venir, pendant → En cours, après → Terminé.
   * Dakar est en UTC+0 : date à minuit UTC, heures « HH:MM » en UTC ; sans heures = toute la journée.
   */
  computeStatut(date: string | Date | null | undefined, heureDebut?: string | null, heureFin?: string | null): string {
    if (!date) return 'A_VENIR';
    const d = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(date + 'T00:00:00Z') : new Date(date);
    if (isNaN(d.getTime())) return 'A_VENIR';
    const day = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    const toMs = (t?: string | null) => {
      const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec((t || '').trim());
      return m ? (Number(m[1]) * 60 + Number(m[2])) * 60_000 : null;
    };
    const so = toMs(heureDebut), eo = toMs(heureFin);
    const start = day + (so ?? 0);
    let end = eo !== null ? day + eo : day + 86_400_000 - 1;
    if (eo !== null && so !== null && eo <= so) end += 86_400_000;
    const now = Date.now();
    return now < start ? 'A_VENIR' : now <= end ? 'EN_COURS' : 'TERMINE';
  }

  /** Statut calculé affiché sous le champ « Statut » du formulaire. */
  get previewStatut(): string {
    return this.computeStatut(this.formData?.date, this.formData?.heureDebut, this.formData?.heureFin);
  }

  getStatutClass(s: string): string {
    const map: any = { 'BROUILLON': 'bg-amber-100 text-amber-700', 'A_VENIR': 'bg-blue-100 text-blue-700', 'EN_COURS': 'bg-green-100 text-green-700', 'TERMINE': 'bg-gray-100 text-gray-700', 'ANNULE': 'bg-red-100 text-red-700' };
    return map[s] || 'bg-gray-100 text-gray-700';
  }

  openCreateModal() {
    if (!this.rbac.hasPermission('events.create')) return;
    this.isEditing = false;
    this.editingId = null;
    this.formData = { titre: '', description: '', date: new Date().toISOString().split('T')[0], heureDebut: '', heureFin: '', lieu: '', categorie: '', statut: 'AUTO' };
    this.showModal = true;
  }

  openEditModal(e: any) {
    if (!this.rbac.hasPermission('events.update')) return;
    this.isEditing = true;
    this.editingId = e.id;
    this.formData = {
      ...e,
      date: e.date ? new Date(e.date).toISOString().split('T')[0] : '',
      // Annulé / Brouillon restent des choix manuels ; sinon le statut suit la date
      statut: ['ANNULE', 'BROUILLON'].includes(e.statut) ? e.statut : 'AUTO',
    };
    this.showModal = true;
  }

  closeModal() { this.showModal = false; this.isSubmitting = false; }
  
  viewEvenement(e: any) {
    this.selectedEvenementForView = e;
    this.showViewModal = true;
    this.cdr.markForCheck();
  }

  closeViewModal() {
    this.showViewModal = false;
    this.selectedEvenementForView = null;
    this.cdr.markForCheck();
  }

  openEditFromView() {
    if (this.selectedEvenementForView) {
      const item = this.selectedEvenementForView;
      this.closeViewModal();
      this.openEditModal(item);
    }
  }

  /** Message d'erreur lisible renvoyé par le serveur (validation, droits…). */
  private serverError(err: any): string {
    const e = err?.error;
    if (err?.status === 403) return "Vous n'avez pas le droit d'effectuer cette action.";
    if (err?.status === 0) return 'Serveur injoignable : vérifiez votre connexion.';
    if (err?.status === 504) return 'Le serveur met trop de temps à répondre. Réessayez dans un instant.';
    return (e?.error || e?.message || 'Erreur inconnue').toString();
  }

  submitForm() {
    if (!this.formData.titre || !this.formData.date) {
      this.showAlertMethod('warning', 'Attention', 'Veuillez remplir les champs obligatoires (titre et date)');
      return;
    }

    // Validation côté frontend
    if (this.formData.heureDebut) {
      const timeRegex = /^([01]?\d|2[0-3]):([0-5]\d)$/;
      if (!timeRegex.test(this.formData.heureDebut)) {
        this.showAlertMethod('warning', 'Attention', 'Format heure invalide (HH:MM)');
        return;
      }
    }
    if (this.formData.heureFin) {
      const timeRegex = /^([01]?\d|2[0-3]):([0-5]\d)$/;
      if (!timeRegex.test(this.formData.heureFin)) {
        this.showAlertMethod('warning', 'Attention', 'Format heure de fin invalide (HH:MM)');
        return;
      }
    }

    this.formData.categorie = (this.formData.categorie || '').trim();

    if (!['AUTO', 'ANNULE', 'BROUILLON'].includes(this.formData.statut)) this.formData.statut = 'AUTO';
    const visibleAfterSave = this.formData.statut === 'AUTO' && ['A_VENIR', 'EN_COURS'].includes(this.previewStatut);

    this.isSubmitting = true;
    // « Automatique » : aucun statut envoyé, le serveur le calcule à partir de la date et des heures
    const { statut, statutAuto, ...rest } = this.formData as any;
    const data: any = { ...rest, date: new Date(this.formData.date).toISOString() };
    if (statut !== 'AUTO') data.statut = statut;

    if (this.isEditing && this.editingId) {
      this.adminData.updateEntity('evenements', this.editingId, data).subscribe({
        next: (res: any) => {
          this.isSubmitting = false;
          this.closeModal();
          this.loadEvenements();
          // Push si événement visible
          if (visibleAfterSave) {
            this.sendPushNotification(res?.data || data, false);
          }
        },
        error: (err: any) => { this.isSubmitting = false; this.showAlertMethod('error', 'Impossible de modifier l\'événement', this.serverError(err)); }
      });
    } else {
      this.adminData.createEntity('evenements', data).subscribe({
        next: (res: any) => {
          this.isSubmitting = false;
          this.closeModal();
          this.loadEvenements();
          // Push si événement visible
          if (visibleAfterSave) {
            this.sendPushNotification(res?.data || data, true);
          }
        },
        error: (err: any) => { this.isSubmitting = false; this.showAlertMethod('error', 'Impossible de créer l\'événement', this.serverError(err)); }
      });
    }
  }

  private sendPushNotification(event: any, isNew: boolean) {
    const titre = event?.titre || this.formData.titre || 'Nouvel événement';
    const dateStr = event?.date
      ? new Date(event.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
      : '';
    const lieu = event?.lieu || this.formData.lieu || '';
    const heure = (event?.heureDebut || this.formData.heureDebut) || '';

    let body = isNew ? `📅 ${dateStr}` : `✅ Mis à jour — ${dateStr}`;
    if (heure) body += ` à ${heure}`;
    if (lieu) body += ` — ${lieu}`;

    const pushPayload = {
      title: `🚨 ${isNew ? 'Nouvel événement' : 'Événement mis à jour'} : ${titre}`,
      body,
      icon: '${environment.publicUrl}/assets/icons/icon-192x192.png',
      url: '/'
    };

    const token = localStorage.getItem('admin_token') || '';
    this.http.post(`${environment.bacOfficeUrl}/api/v1/push/send`, pushPayload, {
      headers: { Authorization: `Bearer ${token}` }
    }).subscribe({
      next: (res: any) => console.log(`[Push Agenda] Notifié: ${res?.sent ?? 0} abonné(s)`),
      error: (err) => console.warn('[Push Agenda] Erreur:', err?.message)
    });
  }

  deleteItem(id: string) {
    if (!this.rbac.hasPermission('events.delete')) return;
    const previous = [...this.evenements];
    this.evenements = this.evenements.filter(e => e.id !== id);
    this.total = Math.max(0, this.total - 1);
    this.cdr.markForCheck();

    this.adminData.deleteEntity('evenements', id).subscribe({
      next: () => {},
      error: () => {
        this.evenements = previous;
        this.total = previous.length;
        this.showAlertMethod('error', 'Erreur', 'Impossible de supprimer.');
      }
    });
  }

  toggleStatus(e: any) {
    // Annuler, ou rétablir : le statut redevient celui de la date (calculé par le serveur)
    const cancelling = e.statut !== 'ANNULE';
    const restored = this.computeStatut(e.date, e.heureDebut, e.heureFin);

    // Mise à jour optimiste
    const previous = [...this.evenements];
    this.evenements = this.evenements.map(ev => ev.id === e.id
      ? { ...ev, statut: cancelling ? 'ANNULE' : restored, statutAuto: !cancelling } : ev);
    this.cdr.markForCheck();

    const { statutAuto, ...rest } = e;
    const dataToSend: any = { ...rest };
    if (cancelling) dataToSend.statut = 'ANNULE'; else delete dataToSend.statut;
    this.adminData.updateEntity('evenements', e.id, dataToSend).subscribe({
      next: (res: any) => {
        if (res?.data) {
          this.evenements = this.evenements.map(ev => ev.id === e.id ? { ...ev, ...res.data } : ev);
          this.cdr.markForCheck();
        }
      },
      error: () => {
        this.evenements = previous;
        this.cdr.markForCheck();
        this.showAlertMethod('error', 'Erreur', 'Impossible de changer le statut.');
      }
    });
  }

  confirmDelete() {
    if (this.itemToDelete) {
      this.deleteItem(this.itemToDelete);
      this.itemToDelete = null;
      this.showConfirmDialog = false;
    } else if (this.confirmActionType === 'bulk_delete_selected') {
      this.showConfirmDialog = false;
      this.loadingBulk = true;
      const ids = Array.from(this.selectedIds);
      Promise.all(ids.map(id => this.adminData.deleteEntity('evenements', id).toPromise()))
        .then(() => {
          this.evenements = this.evenements.filter((e: any) => !this.selectedIds.has(e.id));
          this.total = this.evenements.length;
          this.selectedIds.clear();
          this.loadingBulk = false;
          this.cdr.markForCheck();
          this.showAlertMethod('success', 'Succès', ids.length + ' événement(s) supprimé(s)');
        })
        .catch(() => { this.loadingBulk = false; this.cdr.markForCheck(); });
    } else if (this.confirmActionType === 'bulk_delete_all') {
      this.showConfirmDialog = false;
      this.loadingBulk = true;
      Promise.all(this.evenements.map((e: any) => this.adminData.deleteEntity('evenements', e.id).toPromise()))
        .then(() => {
          this.evenements = [];
          this.total = 0;
          this.selectedIds.clear();
          this.loadingBulk = false;
          this.cdr.markForCheck();
          this.showAlertMethod('success', 'Succès', 'Tous les événements supprimés');
        })
        .catch(() => { this.loadingBulk = false; this.cdr.markForCheck(); });
    }
  }

  showAlertMethod(type: AlertType, title: string, message: string) {
    this.alertType = type;
    this.alertTitle = title;
    this.alertMessage = message;
    this.showAlert = true;
    this.cdr.markForCheck();
  }

  ngOnDestroy() { this.destroy$.next(); this.destroy$.complete(); }
  openConfirm(title: string, message: string, actionType: string, actionId: any = null) {
    this.confirmTitle = title;
    this.confirmMessage = message;
    this.confirmActionType = actionType;
    this.confirmActionId = actionId;
    this.showConfirmDialog = true;
  }


}
