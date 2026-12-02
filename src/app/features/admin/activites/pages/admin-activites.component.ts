import {
  Component,
  OnInit,
  signal,
  computed,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  DestroyRef,
  inject
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { tap } from 'rxjs';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import {
  AdminDataService,
  Option,
} from '../../../../core/services/admin-data.service';
import { RbacService } from '../../../../core/services/rbac.service';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { BulkActionsBarComponent } from '../../../../shared/components/bulk-actions-bar/bulk-actions-bar.component';
import { CloudinaryUploadService } from '../../../../core/services/cloudinary-upload.service';
import { BackgroundSaveService, BackgroundFile, BackgroundJob } from '../../../../core/services/background-save.service';
import { environment } from '../../../../../environments/environment';

import { CategoryPickerComponent } from '../../../../shared/components/category-picker/category-picker.component';

import { PublicVisibilityComponent } from '../../../../shared/components/public-visibility/public-visibility.component';
import { MOBILE_KIT } from '../../../../shared/components/mobile-kit/mobile-kit';

import { mediaCover, mediaThumbnail, mediaPreviewVideo } from '../../../../shared/utils/media-thumbnail';
@Component({
  selector: 'app-admin-activites',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, ConfirmDialogComponent, BulkActionsBarComponent, CategoryPickerComponent, PublicVisibilityComponent, ...MOBILE_KIT],
  template: `
    <div class="animate-fade-in-up max-w-[1600px] mx-auto">
      <!-- ===== Téléphone : présentation de la page Adhérents ===== -->
      <app-m-hero icon="fa-regular fa-calendar" title="Activités" [subtitle]="total() + ' activité(s) enregistrée(s)'" [loading]="isLoading()" (refresh)="refreshActivites()"></app-m-hero>
      <div class="m-stats">
        <app-m-stat icon="fa-solid fa-image" [value]="photosCount()" label="Photos"></app-m-stat>
        <app-m-stat icon="fa-solid fa-video" tone="red" [value]="videosCount()" label="Vidéos"></app-m-stat>
        <app-m-stat icon="fa-regular fa-calendar" tone="blue" [value]="ceMoisCount()" label="Ce mois"></app-m-stat>
        <app-m-stat icon="fa-solid fa-check-circle" tone="teal" [value]="publieesCount()" label="Publiées"></app-m-stat>
        <app-m-stat icon="fa-solid fa-photo-film" tone="violet" [value]="total()" label="Total activités" [extra]="(publieesPercent() | number:'1.0-0') + '% publiées'" [wide]="true"></app-m-stat>
      </div>
      <button *ngIf="rbac.hasPermission('activities.create')" (click)="openCreateModal()" class="m-cta"><i class="fa-solid fa-plus"></i> Nouvelle activité</button>
      <app-m-search [(value)]="mSearch" placeholder="Rechercher une activité..."></app-m-search>
      <div class="m-chips chip-scroller">
        <app-m-chip [primary]="true" icon="fa-solid fa-table-cells-large" label="Tous" allLabel="Tous les statuts" [options]="mStatutOptions" [(value)]="mFilterStatut"></app-m-chip>
        <app-m-chip icon="fa-solid fa-photo-film" label="Type" allLabel="Tous les types" [options]="mTypeOptions" [(value)]="mFilterType"></app-m-chip>
        <app-m-chip icon="fa-solid fa-tag" label="Catégorie" allLabel="Toutes les catégories" [options]="mCategorieOptions" [(value)]="mFilterCategorie"></app-m-chip>
        <button *ngIf="mSearch || mFilterStatut || mFilterType || mFilterCategorie" (click)="mResetFilters()" class="shrink-0 rounded-full flex items-center gap-2 px-3 py-2 text-[13px] font-bold bg-[#e6f3eb] text-[#0b7a35] border border-[#d1e8d9]">
          <i class="fa-solid fa-filter-circle-xmark text-xs"></i> Effacer
        </button>
      </div>

      <!-- Header (tablette et ordinateur) -->
      <div class="hidden md:flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
        <div class="flex items-center gap-4 min-w-0">
          <div class="w-14 h-14 rounded-2xl bg-[#e6f3eb] flex items-center justify-center shrink-0">
            <i class="fa-regular fa-calendar text-[#008d36] text-2xl"></i>
          </div>
          <div class="min-w-0">
            <h2 class="text-2xl font-black text-gray-900 tracking-tight">Activités</h2>
            <p class="text-[13px] text-gray-500 font-medium mt-0.5">{{ total() }} activité(s) enregistrée(s)</p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <button (click)="loadActivites()" class="flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-200 text-[#022c16] text-sm font-bold rounded-xl hover:bg-gray-50 transition-colors shadow-sm">
            <i [class]="isLoading() ? 'fa-solid fa-circle-notch fa-spin text-[#008d36]' : 'fa-solid fa-rotate text-[#008d36]'"></i> Actualiser
          </button>
          <button *ngIf="rbac.hasPermission('activities.create')" (click)="openCreateModal()" class="px-5 py-2.5 bg-[#022c16] text-white rounded-xl text-sm font-bold shadow-sm hover:bg-[#008d36] transition-colors flex items-center gap-2">
            <i class="fa-solid fa-plus"></i> Nouvelle activité
          </button>
        </div>
      </div>

      <!-- Stats Cards (tablette et ordinateur) -->
      <div class="hidden md:grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <!-- Photos -->
        <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex items-center gap-4">
          <div class="w-12 h-12 rounded-full bg-[#e6f3eb] flex items-center justify-center shrink-0">
            <i class="fa-solid fa-image text-[#008d36] text-xl"></i>
          </div>
          <div>
            <p class="text-[13px] text-gray-500 font-medium">Photos</p>
            <h3 class="text-2xl font-black text-gray-900 leading-tight mt-0.5">{{ photosCount() }}</h3>
            <p class="text-[11px] font-bold text-[#008d36] mt-1">{{ photosPercent() | number:'1.1-1' }}% du total</p>
          </div>
        </div>
        <!-- Vidéos -->
        <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex items-center gap-4">
          <div class="w-12 h-12 rounded-full bg-[#e6f3eb] flex items-center justify-center shrink-0">
            <i class="fa-solid fa-video text-[#008d36] text-xl"></i>
          </div>
          <div>
            <p class="text-[13px] text-gray-500 font-medium">Vidéos</p>
            <h3 class="text-2xl font-black text-gray-900 leading-tight mt-0.5">{{ videosCount() }}</h3>
            <p class="text-[11px] font-bold text-[#008d36] mt-1">{{ videosPercent() | number:'1.1-1' }}% du total</p>
          </div>
        </div>
        <!-- Ce mois -->
        <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex items-center gap-4">
          <div class="w-12 h-12 rounded-full bg-[#e6f3eb] flex items-center justify-center shrink-0">
            <i class="fa-regular fa-calendar text-[#008d36] text-xl"></i>
          </div>
          <div>
            <p class="text-[13px] text-gray-500 font-medium">Ce mois</p>
            <h3 class="text-2xl font-black text-gray-900 leading-tight mt-0.5">{{ ceMoisCount() }}</h3>
            <p class="text-[11px] font-bold text-[#008d36] mt-1">{{ ceMoisPercent() | number:'1.1-1' }}% du total</p>
          </div>
        </div>
        <!-- Publiées -->
        <div class="bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex items-center gap-4">
          <div class="w-12 h-12 rounded-full bg-[#e6f3eb] flex items-center justify-center shrink-0">
            <i class="fa-solid fa-check-circle text-[#008d36] text-xl"></i>
          </div>
          <div>
            <p class="text-[13px] text-gray-500 font-medium">Publiées</p>
            <h3 class="text-2xl font-black text-gray-900 leading-tight mt-0.5">{{ publieesCount() }}</h3>
            <p class="text-[11px] font-bold text-[#008d36] mt-1">{{ publieesPercent() | number:'1.1-1' }}% du total</p>
          </div>
        </div>
      </div>

      <!-- Loading state -->
      <div *ngIf="isLoading()" class="flex items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
        <div class="text-center">
          <i class="fa-solid fa-circle-notch fa-spin text-4xl text-[#008d36] mb-4"></i>
          <p class="text-gray-500 text-sm font-medium">Chargement des activités...</p>
        </div>
      </div>

      <!-- Empty state -->
      <div *ngIf="!isLoading() && activites().length === 0" class="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
        <div class="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4">
          <i class="fa-solid fa-photo-film text-3xl text-gray-300"></i>
        </div>
        <h3 class="text-lg font-bold text-gray-900 mb-1">Aucune activité</h3>
        <p class="text-sm text-gray-500 mb-6">Commencez par ajouter votre première activité.</p>
        <button *ngIf="rbac.hasPermission('activities.create')" (click)="openCreateModal()" class="text-[#008d36] bg-[#e6f3eb] font-bold px-4 py-2 rounded-xl text-sm hover:bg-[#d1e8d9] transition-colors">
          Créer une activité
        </button>
      </div>

      <!-- Select All Bar -->
      <!-- Visibilité sur le site public (même principe que l'Agenda) -->
      <app-public-visibility module="activites" [items]="activites()" [canEdit]="rbac.hasPermission('activities.update')"></app-public-visibility>

      <div *ngIf="!isLoading() && activites().length > 0" class="mb-4 flex items-center gap-3 bg-white p-4 rounded-2xl border border-gray-100">
        <input type="checkbox" [checked]="selectedIds.size === activites().length && activites().length > 0" (change)="toggleAllSelection()" class="w-4 h-4 cursor-pointer accent-[#008d36]">
        <span class="text-sm font-semibold text-gray-600">Sélectionner tout ({{ activites().length }})</span>
      </div>

      <!-- Liste en cartes : téléphone -->
      <div *ngIf="!isLoading() && activites().length > 0" class="m-list mb-8">
        <app-m-card *ngFor="let a of mFilteredActivites; trackBy: trackById" [title]="a.titre" [image]="mCover(a)" [video]="mVideo(a)" icon="fa-solid fa-image"
          [badge]="a.statut === 'PUBLIE' ? 'Publiée' : 'Brouillon'" [badgeClass]="mStatutClass(a.statut)" [selected]="isSelected(a.id)" (tap)="openSheet(a)">
          <p><i class="fa-solid fa-tag"></i><span>{{ a.categorie || 'Sans catégorie' }}</span></p>
          <p><i class="fa-regular fa-calendar"></i><span>{{ a.date | date:'dd/MM/yyyy' }}</span></p>
          <p><i class="fa-solid" [ngClass]="a.typeMedia === 'VIDEOS' ? 'fa-video' : 'fa-image'"></i><span>{{ a.typeMedia === 'VIDEOS' ? 'Vidéo' : 'Photo' }} · {{ a.mediaCount > 0 ? a.mediaCount + ' média(s)' : 'aucun média' }}</span></p>
        </app-m-card>
        <div *ngIf="mFilteredActivites.length === 0" class="m-empty">Aucune activité ne correspond à ces filtres</div>
      </div>

      <!-- Fiche d'actions : téléphone -->
      <app-m-sheet [open]="!!sheet" [label]="'Actions pour ' + (sheet?.titre || '')" (closed)="closeSheet()">
        <ng-container *ngIf="sheet">
          <div *ngIf="mCover(sheet) || mVideo(sheet)" class="relative h-40 rounded-2xl overflow-hidden bg-gray-100 mb-4">
            <img *ngIf="mCover(sheet)" [src]="mCover(sheet)" alt="" class="w-full h-full object-cover" onerror="this.style.display='none'">
            <video *ngIf="!mCover(sheet) && mVideo(sheet)" [src]="mVideo(sheet)" muted playsinline preload="metadata" aria-hidden="true" tabindex="-1" class="w-full h-full object-cover pointer-events-none"></video>
            <div *ngIf="sheet.typeMedia === 'VIDEOS'" class="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div class="w-12 h-12 bg-white/30 backdrop-blur-md rounded-full flex items-center justify-center"><i class="fa-solid fa-play text-white ml-0.5"></i></div>
            </div>
          </div>
          <div class="m-sheet-head">
            <div class="m-sheet-avatar"><i class="fa-solid" [ngClass]="sheet.typeMedia === 'VIDEOS' ? 'fa-video' : 'fa-image'"></i></div>
            <p class="m-sheet-title flex-1 min-w-0">{{ sheet.titre }}</p>
            <span class="text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0" [ngClass]="mStatutClass(sheet.statut)">{{ sheet.statut === 'PUBLIE' ? 'Publiée' : 'Brouillon' }}</span>
          </div>
          <div class="m-sheet-info">
            <p *ngIf="sheet.description" class="text-gray-700 whitespace-pre-line">{{ sheet.description }}</p>
            <p><i class="fa-solid fa-tag"></i>{{ sheet.categorie || 'Sans catégorie' }}</p>
            <p><i class="fa-regular fa-calendar"></i>{{ sheet.date | date:'dd/MM/yyyy' }}</p>
            <p><i class="fa-solid" [ngClass]="sheet.typeMedia === 'VIDEOS' ? 'fa-video' : 'fa-image'"></i>{{ sheet.typeMedia === 'VIDEOS' ? 'Vidéo' : 'Photo' }} · {{ sheet.mediaCount > 0 ? sheet.mediaCount + ' média(s)' : 'aucun média' }}</p>
            <p><i class="fa-solid fa-user"></i>Créé par Admin</p>
          </div>
          <div class="m-actions">
            <button *ngIf="rbac.hasPermission('activities.update')" (click)="sheetAction('edit')" class="m-btn-primary"><i class="fa-solid fa-pen"></i> Modifier</button>
            <a *ngIf="getFirstMedia(sheet)" [href]="getFirstMedia(sheet)" target="_blank" rel="noopener" class="m-btn-gray"><i class="fa-solid fa-eye"></i> Voir le média</a>
            <div class="m-actions-2">
              <button *ngIf="rbac.hasPermission('activities.update')" (click)="sheetAction('toggle')" [ngClass]="sheet.statut === 'PUBLIE' ? 'm-btn-amber' : 'm-btn-soft'">
                <i class="fa-solid" [ngClass]="sheet.statut === 'PUBLIE' ? 'fa-pen' : 'fa-check-circle'"></i> {{ sheet.statut === 'PUBLIE' ? 'Brouillon' : 'Publier' }}
              </button>
              <button (click)="sheetAction('select')" class="m-btn-gray"><i class="fa-regular fa-square-check text-sm"></i> {{ isSelected(sheet.id) ? 'Désélectionner' : 'Sélectionner' }}</button>
              <button (click)="sheetAction('delete')" class="m-btn-danger"><i class="fa-solid fa-trash text-sm"></i> Supprimer</button>
            </div>
          </div>
        </ng-container>
      </app-m-sheet>

      <!-- Activities Grid (tablette et ordinateur) -->
      <div *ngIf="!isLoading() && activites().length > 0" class="hidden md:grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <div *ngFor="let a of activites().slice(0, 3)" class="relative bg-white rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] overflow-hidden flex flex-col group hover:shadow-lg transition-all duration-300"
             [class.ring-2]="isSelected(a.id)" [class.ring-red-400]="isSelected(a.id)">
          <input type="checkbox" [checked]="isSelected(a.id)" (change)="toggleSelection(a.id)" class="absolute top-3 right-3 w-4 h-4 cursor-pointer accent-[#008d36] z-20">
          
          <!-- Image/Video Container -->
          <div class="h-48 relative bg-gray-100 w-full overflow-hidden cursor-pointer" (click)="openEditModal(a)">
            <!-- Vignette : 1re photo, sinon image tirée de la 1re vidéo -->
            <img *ngIf="mCover(a)" [src]="mCover(a)" alt="" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" onerror="this.style.display='none'" />
            <video *ngIf="!mCover(a) && mVideo(a)" [src]="mVideo(a)" muted playsinline preload="metadata" aria-hidden="true" tabindex="-1" class="w-full h-full object-cover pointer-events-none"></video>

            <div *ngIf="!mCover(a) && !mVideo(a)" class="w-full h-full flex items-center justify-center">
               <i class="fa-solid fa-image text-3xl text-gray-300"></i>
            </div>
            
            <!-- Badges overlay -->
            <div class="absolute top-3 left-3 flex items-center gap-2">
              <span *ngIf="a.typeMedia === 'PHOTOS'" class="bg-[#008d36] text-white text-[10px] font-bold px-2 py-1 rounded flex items-center gap-1.5"><i class="fa-solid fa-image"></i> PHOTO</span>
              <span *ngIf="a.typeMedia === 'VIDEOS'" class="bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded flex items-center gap-1.5"><i class="fa-solid fa-video"></i> VIDÉO</span>
            </div>
            <div class="absolute top-3 right-3" *ngIf="a.mediaCount > 1">
              <span class="bg-black/70 backdrop-blur-sm text-white text-[10px] font-bold px-2. py-1 rounded flex items-center gap-1.5 px-2 py-1"><i class="fa-solid fa-images"></i> {{ a.mediaCount }} médias</span>
            </div>

            <!-- Play button for videos -->
            <div *ngIf="a.typeMedia === 'VIDEOS'" class="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div class="w-14 h-14 bg-white/30 backdrop-blur-md rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                 <i class="fa-solid fa-play text-white text-xl ml-1"></i>
              </div>
            </div>
          </div>
          
          <!-- Card content -->
          <div class="p-5 flex-1 flex flex-col">
            <div class="flex items-center gap-3 mb-2.5">
              <span class="bg-orange-100 text-orange-600 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">{{ a.categorie }}</span>
              <span class="text-xs text-gray-400 font-medium">{{ a.date | date:'dd/MM/yyyy' }}</span>
            </div>
            <h3 class="text-[15px] font-bold text-gray-900 mb-4 line-clamp-2 leading-tight">{{ a.titre }}</h3>
            
            <div class="mt-auto flex items-center justify-between pt-4 border-t border-gray-100">
              <button *ngIf="rbac.hasPermission('activities.update')" (click)="toggleStatus(a)" 
                [ngClass]="a.statut === 'PUBLIE' ? 'bg-[#e6f3eb] text-[#008d36] hover:bg-[#d1e8d9]' : 'bg-orange-100 text-orange-600 hover:bg-orange-200'"
                class="text-[10px] font-bold px-2 py-1 rounded flex items-center gap-1.5 uppercase transition-colors"
                title="Cliquer pour changer le statut">
                <i class="fa-solid" [ngClass]="a.statut === 'PUBLIE' ? 'fa-check-circle' : 'fa-pen'"></i> 
                {{ a.statut === 'PUBLIE' ? 'PUBLIÉE' : 'BROUILLON' }}
              </button>
              <button *ngIf="rbac.hasPermission('activities.update')" (click)="openEditModal(a)" class="text-gray-500 text-xs font-bold hover:text-[#022c16] flex items-center gap-1.5 transition-colors"><i class="fa-solid fa-pen"></i> Modifier</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Table View (tablette et ordinateur) -->
      <div *ngIf="!isLoading() && activites().length > 0" class="hidden md:flex bg-white rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)] flex-col overflow-hidden">
        <div class="p-5 border-b border-gray-50 flex items-center justify-between">
          <h3 class="font-bold text-gray-900">Liste des activités</h3>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-gray-50/50 text-[10px] font-black text-gray-400 uppercase tracking-wider">
                <th class="p-4 pl-4 w-10"><input type="checkbox" [checked]="selectedIds.size === activites().length && activites().length > 0" (change)="toggleAllSelection()" class="w-4 h-4 cursor-pointer accent-[#008d36]"></th>
                <th class="p-4 pl-2">TITRE</th>
                <th class="p-4">TYPE</th>
                <th class="p-4">CATÉGORIE</th>
                <th class="p-4">DATE</th>
                <th class="p-4">MÉDIAS</th>
                <th class="p-4">STATUT</th>
                <th class="p-4">CRÉÉ PAR</th>
                <th class="p-4 pr-6 text-center">ACTIONS</th>
              </tr>
            </thead>
            <tbody class="text-sm divide-y divide-gray-50">
              <tr *ngFor="let a of activites()" class="hover:bg-gray-50/50 transition-colors group" [class.bg-red-50]="isSelected(a.id)">
                <td class="p-4 pl-4">
                  <input type="checkbox" [checked]="isSelected(a.id)" (change)="toggleSelection(a.id)" class="w-4 h-4 cursor-pointer accent-[#008d36]">
                </td>
                <td class="p-4 pl-2 py-4">
                  <div class="flex items-center gap-3">
                    <div class="w-14 h-10 rounded-lg overflow-hidden bg-gray-100 shrink-0 relative cursor-pointer" (click)="openEditModal(a)">
                       <img *ngIf="mCover(a)" [src]="mCover(a)" alt="" loading="lazy" class="w-full h-full object-cover" onerror="this.style.display='none'"/>
                       <video *ngIf="!mCover(a) && mVideo(a)" [src]="mVideo(a)" muted playsinline preload="metadata" aria-hidden="true" tabindex="-1" class="w-full h-full object-cover pointer-events-none"></video>
                       <div *ngIf="a.typeMedia === 'VIDEOS'" class="absolute inset-0 flex items-center justify-center bg-black/10">
                          <i class="fa-solid fa-play text-white text-xs opacity-80 shadow-sm"></i>
                       </div>
                       <div *ngIf="!mCover(a) && !mVideo(a)" class="w-full h-full flex items-center justify-center">
                          <i class="fa-solid fa-image text-gray-300"></i>
                       </div>
                    </div>
                    <span class="font-semibold text-gray-800 text-[13px] line-clamp-2 max-w-[200px] hover:text-[#008d36] cursor-pointer" (click)="openEditModal(a)">{{ a.titre }}</span>
                  </div>
                </td>
                <td class="p-4">
                   <span *ngIf="a.typeMedia === 'PHOTOS'" class="text-[10px] font-bold text-[#008d36] bg-[#e6f3eb] px-2.5 py-1 rounded">PHOTO</span>
                   <span *ngIf="a.typeMedia === 'VIDEOS'" class="text-[10px] font-bold text-red-600 bg-red-100 px-2.5 py-1 rounded">VIDÉO</span>
                </td>
                <td class="p-4">
                   <span class="text-[10px] font-bold text-orange-600 bg-orange-100 px-2.5 py-1 rounded-full uppercase">{{ a.categorie }}</span>
                </td>
                <td class="p-4 text-gray-500 font-medium text-[13px]">{{ a.date | date:'dd/MM/yyyy' }}</td>
                <td class="p-4 text-gray-500 text-[13px] font-medium">{{ a.mediaCount > 0 ? a.mediaCount + ' médias' : '-' }}</td>
                <td class="p-4">
                   <button *ngIf="rbac.hasPermission('activities.update')" (click)="toggleStatus(a)" 
                     [ngClass]="a.statut === 'PUBLIE' ? 'bg-[#e6f3eb] text-[#008d36] hover:bg-[#d1e8d9]' : 'bg-orange-100 text-orange-600 hover:bg-orange-200'"
                     class="text-[10px] font-bold px-2.5 py-1 rounded flex items-center gap-1.5 w-max uppercase transition-colors"
                     title="Cliquer pour changer le statut">
                     <i class="fa-solid" [ngClass]="a.statut === 'PUBLIE' ? 'fa-check-circle' : 'fa-pen'"></i> 
                     {{ a.statut === 'PUBLIE' ? 'PUBLIÉE' : 'BROUILLON' }}
                   </button>
                </td>
                <td class="p-4 text-gray-500 text-[13px]">Admin</td>
                <td class="p-4 pr-6">
                   <div class="flex items-center justify-center gap-2">
                     <button class="w-8 h-8 rounded-lg bg-gray-50 hover:bg-gray-100 text-gray-500 flex items-center justify-center transition-colors" title="Voir">
                        <i class="fa-solid fa-eye text-[11px]"></i>
                     </button>
                     <button *ngIf="rbac.hasPermission('activities.update')" (click)="openEditModal(a)" class="w-8 h-8 rounded-lg bg-[#e6f3eb] hover:bg-[#d1e8d9] text-[#008d36] flex items-center justify-center transition-colors" title="Modifier">
                        <i class="fa-solid fa-pen text-[11px]"></i>
                     </button>
                     <button (click)="deleteActivite(a.id)" class="w-8 h-8 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center transition-colors" title="Supprimer">
                        <i class="fa-solid fa-trash text-[11px]"></i>
                     </button>
                   </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        
        <!-- Pagination (Mock for UI) -->
        <div class="p-4 border-t border-gray-50 flex flex-wrap items-center justify-between gap-3 bg-gray-50/30">
          <span class="text-xs font-medium text-gray-500">Affichage de 1 à {{ activites().length > 10 ? 10 : activites().length }} sur {{ total() }} résultats</span>
          <div class="flex items-center gap-4">
            <div class="flex items-center gap-1">
              <button class="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:bg-gray-100 transition-colors"><i class="fa-solid fa-chevron-left text-[10px]"></i></button>
              <button class="w-7 h-7 rounded-lg flex items-center justify-center bg-[#022c16] text-white text-xs font-bold">1</button>
              <button class="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:bg-gray-100 transition-colors"><i class="fa-solid fa-chevron-right text-[10px]"></i></button>
            </div>
            <div class="relative">
              <select class="appearance-none bg-white border border-gray-200 rounded-lg text-xs font-medium text-gray-600 pl-3 pr-8 py-1.5 focus:outline-none focus:border-[#022c16] shadow-sm cursor-pointer">
                <option>10 par page</option>
                <option>25 par page</option>
                <option>50 par page</option>
              </select>
              <i class="fa-solid fa-chevron-down text-[10px] text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"></i>
            </div>
          </div>
        </div>
      </div>

      <!-- Modal: Créer / Modifier -->
      <!-- Fenêtre : feuille en bas sur téléphone, centrée sur ordinateur ; jamais plus haute que l'écran
           (en-tête et boutons fixes, seul le contenu défile) -->
      <div *ngIf="showModal()" class="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex items-end sm:items-center justify-center sm:p-4"
           role="dialog" aria-modal="true" [attr.aria-label]="isCreating() ? 'Nouvelle activité' : 'Modifier l’activité'">
        <div class="relative bg-white w-full sm:max-w-xl shadow-2xl animate-fade-in-up rounded-t-3xl sm:rounded-3xl flex flex-col max-h-[92dvh] sm:max-h-[90vh] overflow-hidden"
             (click)="$event.stopPropagation()">
          <!-- Modal Header -->
          <div class="shrink-0 px-5 py-4 sm:px-6 sm:py-5 border-b border-gray-100 flex items-center justify-between gap-3 bg-gray-50/50">
            <div class="sm:hidden absolute left-1/2 -translate-x-1/2 top-2 w-10 h-1.5 rounded-full bg-gray-200" aria-hidden="true"></div>
            <h3 class="font-black text-lg sm:text-xl text-gray-900 flex items-center gap-3 min-w-0">
              <div class="w-10 h-10 rounded-xl bg-[#e6f3eb] flex items-center justify-center">
                 <i class="fa-solid text-[#008d36]" [class.fa-plus]="isCreating()" [class.fa-pen]="!isCreating()"></i>
              </div>
              {{ isCreating() ? 'Nouvelle activité' : "Modifier l'activité" }}
            </h3>
            <button (click)="closeModal()" aria-label="Fermer" class="shrink-0 text-gray-400 hover:text-gray-600 w-9 h-9 flex items-center justify-center rounded-xl hover:bg-gray-100 transition-colors">
              <i class="fa-solid fa-xmark text-lg"></i>
            </button>
          </div>

          <!-- Modal Body (seule partie qui défile) -->
          <div class="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-5">
            <!-- Titre -->
            <div>
              <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Titre <span class="text-red-500">*</span></label>
              <input type="text" [(ngModel)]="formData.titre" placeholder="Entrez le titre de l'activité..." class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 font-medium focus:border-[#022c16] focus:ring-1 focus:ring-[#022c16] transition-all outline-none" />
            </div>

            <!-- Description -->
            <div>
              <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Description</label>
              <textarea [(ngModel)]="formData.description" rows="4" placeholder="Décrivez l'activité en détail..." class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:border-[#022c16] focus:ring-1 focus:ring-[#022c16] transition-all outline-none resize-none"></textarea>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
               <div>
                 <label for="activite-categorie" class="block text-[13px] font-bold text-gray-700 mb-1.5">Catégorie <span class="text-red-500">*</span></label>
                 <!-- Liste gérée dans « Quartiers & Catégories » ; « + Nouvelle » crée une catégorie sans quitter le formulaire -->
                 <app-category-picker type="categorie_activite" inputId="activite-categorie" emptyLabel="Choisir une catégorie"
                   [(value)]="formData.categorie" [canCreate]="canCreateCategory" (loaded)="categories.set($any($event))"></app-category-picker>
               </div>
               <div>
                 <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Date</label>
                 <input type="date" [(ngModel)]="formData.date" class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:border-[#022c16] focus:ring-1 focus:ring-[#022c16] transition-all outline-none" />
               </div>
            </div>

            <!-- Media Upload -->
            <div>
              <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Médias (Photos ou Vidéos)</label>
              <label class="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer bg-gray-50 hover:bg-gray-100 hover:border-[#008d36] hover:border-solid transition-all group">
                <div class="flex flex-col items-center justify-center py-4">
                  <div class="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm text-gray-400 group-hover:text-[#008d36] transition-colors mb-2">
                    <i class="fa-solid fa-cloud-arrow-up text-lg"></i>
                  </div>
                  <p class="text-sm font-bold text-gray-600">Cliquez pour ajouter des médias</p>
                  <p class="text-xs text-gray-400 mt-1">JPG, PNG, MP4 — max 50MB chacun</p>
                </div>
                <input type="file" #mediaInput (change)="onMediaSelected($event)" accept="image/*,video/*" multiple class="hidden" />
              </label>

              <!-- New Media Preview Grid -->
              <div *ngIf="mediaFiles().length > 0" class="grid grid-cols-3 sm:grid-cols-4 gap-3 mt-4">
                <div *ngFor="let media of mediaFiles(); let i = index" class="relative group rounded-xl overflow-hidden border border-gray-200 bg-gray-100 aspect-square">
                  <img *ngIf="media.type === 'PHOTOS'" [src]="media.previewUrl" class="w-full h-full object-cover" />
                  <video *ngIf="media.type === 'VIDEOS'" [src]="media.previewUrl" class="w-full h-full object-cover" muted></video>
                  <div class="absolute top-1.5 right-1.5">
                    <button (click)="removeMedia(i)" title="Retirer ce média" class="w-7 h-7 bg-red-500 rounded-lg flex items-center justify-center text-white hover:bg-red-600 shadow-sm">
                      <i class="fa-solid fa-trash text-xs"></i>
                    </button>
                  </div>
                  <div class="absolute bottom-1.5 left-1.5 bg-black/70 backdrop-blur-sm text-white text-[8px] px-1.5 py-0.5 rounded font-bold uppercase">
                    {{ media.type === 'VIDEOS' ? 'VIDÉO' : 'PHOTO' }}
                  </div>
                </div>
              </div>

              <!-- Existing media (edit mode) -->
              <div *ngIf="!isCreating() && existingMediaUrls().length > 0" class="mt-4">
                <p class="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">Médias existants</p>
                <div class="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  <div *ngFor="let url of existingMediaUrls(); let i = index" class="relative group rounded-xl overflow-hidden border border-gray-200 bg-gray-100 aspect-square">
                    <img *ngIf="!url.match('\\\\.(mp4|webm|mov|avi)($|\\\\?)')" [src]="url" class="w-full h-full object-cover" />
                    <video *ngIf="url.match('\\\\.(mp4|webm|mov|avi)($|\\\\?)') || url.includes('/video/upload')" [src]="url" class="w-full h-full object-cover" muted></video>
                    <div class="absolute top-1.5 right-1.5">
                      <button (click)="removeExistingMedia(i)" title="Retirer ce média" class="w-7 h-7 bg-red-500 rounded-lg flex items-center justify-center text-white hover:bg-red-600 shadow-sm">
                        <i class="fa-solid fa-trash text-xs"></i>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <p *ngIf="mediaError()" class="text-red-500 text-xs font-bold mt-2 flex items-center gap-1.5 bg-red-50 px-3 py-2 rounded-lg">
                <i class="fa-solid fa-circle-exclamation"></i> {{ mediaError() }}
              </p>
            </div>
          </div>

          <!-- Modal Footer (toujours visible) -->
          <div class="shrink-0 px-5 sm:px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:py-4 border-t border-gray-100 flex justify-end gap-3 bg-white sm:bg-gray-50/50">
            <button (click)="closeModal()" class="flex-1 sm:flex-none px-5 py-3 sm:py-2.5 text-sm font-bold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl transition-colors shadow-sm">
              Annuler
            </button>
            <button (click)="submitForm()" [disabled]="!formData.titre" class="flex-1 sm:flex-none justify-center px-6 py-3 sm:py-2.5 text-sm font-bold text-white bg-[#022c16] hover:bg-[#008d36] rounded-xl shadow-sm transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
              <span class="flex items-center gap-2">
                <i class="fa-solid" [class.fa-plus]="isCreating()" [class.fa-save]="!isCreating()"></i>
                {{ isCreating() ? 'Créer' : 'Enregistrer' }}
              </span>
            </button>
          </div>
        </div>
      </div>

      <!-- Confirmation Dialog -->
      <app-confirm-dialog
        [visible]="showConfirmDialog()"
        [title]="confirmTitle()"
        message="Cette action est irréversible."
        (confirm)="confirmDelete()"
        (cancel)="showConfirmDialog.set(false)">
      </app-confirm-dialog>
    

    <!-- Bulk Actions Bar -->
    <app-bulk-actions-bar *ngIf="rbac.hasPermission('activities.delete')"
      [selectedCount]="selectedIds.size"
      [loading]="loadingBulk"
      (deleteSelected)="bulkDeleteSelected()"
      (deleteAll)="bulkDeleteAll()"
      (clear)="clearSelection()">
    </app-bulk-actions-bar>

</div>
  `,
  styles: [
    `
      .line-clamp-1 {
        display: -webkit-box;
        -webkit-line-clamp: 1;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .line-clamp-3 {
        display: -webkit-box;
        -webkit-line-clamp: 3;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .animate-fade-in-up {
        animation: fadeInUp 0.5s ease-out;
      }
      @keyframes fadeInUp {
        from {
          opacity: 0;
          transform: translateY(20px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }
    `,
  ],
})
export class AdminactivitesComponent implements OnInit {
  private destroyRef = inject(DestroyRef);
  private cdr = inject(ChangeDetectorRef);
  private bgSave = inject(BackgroundSaveService);

  activites = signal<any[]>([]);
  total = computed(() => this.activites().length);
  isLoading = signal(true);

  // Stats computed properties
  photosCount = computed(() => this.activites().filter((a) => a.typeMedia === 'PHOTOS').length);
  photosPercent = computed(() => this.total() > 0 ? (this.photosCount() / this.total()) * 100 : 0);

  videosCount = computed(() => this.activites().filter((a) => a.typeMedia === 'VIDEOS').length);
  videosPercent = computed(() => this.total() > 0 ? (this.videosCount() / this.total()) * 100 : 0);

  ceMoisCount = computed(() => {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    return this.activites().filter((a) => {
      if (!a.date) return false;
      const d = new Date(a.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    }).length;
  });
  ceMoisPercent = computed(() => this.total() > 0 ? (this.ceMoisCount() / this.total()) * 100 : 0);

  publieesCount = computed(() => this.activites().filter((a) => a.statut === 'PUBLIE').length);
  publieesPercent = computed(() => this.total() > 0 ? (this.publieesCount() / this.total()) * 100 : 0);

  categories = signal<Option[]>([]);
  showModal = signal(false);
  showConfirmDialog = signal(false);
  itemToDelete = signal<string | null>(null);
  confirmTitle = signal('Confirmer la suppression');
  confirmActionType = signal<string>('');
  confirmActionId = signal<any>(null);
  currentActiviteId = signal<string | null>(null);
  isCreating = signal(true);

  mediaFiles = signal<
    { blob: File | Blob; previewUrl: string; type: string; name: string }[]
  >([]);
  existingMediaUrls = signal<string[]>([]);
  /** Médias présents à l'ouverture de la modification (pour supprimer de Cloudinary ceux qui sont retirés). */
  private originalMediaUrls: string[] = [];
  mediaError = signal('');

  formData = {
    titre: '',
    description: '',
    categorie: '',
    date: '',
    typeMedia: 'PHOTOS' as 'PHOTOS' | 'VIDEOS',
  };

  
  // === BULK DELETE STATE ===
  selectedIds: Set<string> = new Set();
  loadingBulk = false;

  toggleSelection(id: string) {
    if (this.selectedIds.has(id)) this.selectedIds.delete(id);
    else this.selectedIds.add(id);
    this.cdr.markForCheck();
  }

  toggleAllSelection() {
    if (this.selectedIds.size === this.activites().length) this.selectedIds.clear();
    else this.activites().forEach((i: any) => this.selectedIds.add(i.id));
    this.cdr.markForCheck();
  }

  isSelected(id: string): boolean { return this.selectedIds.has(id); }

  clearSelection() {
    this.selectedIds.clear();
    this.cdr.markForCheck();
  }

  bulkDeleteSelected() {
    if (this.selectedIds.size === 0) return;
    this.openConfirm('Supprimer la selection ?', 'Vous allez supprimer ' + this.selectedIds.size + ' activite(s). Cette action est irreversible.', 'bulk_delete_selected');
  }

  bulkDeleteAll() {
    this.openConfirm('Supprimer TOUS les activite(s) ?', 'ATTENTION: Cette action supprimera TOUS les activite(s) de la base.', 'bulk_delete_all');
  }

  /** Peut créer une catégorie depuis le formulaire (droit sur les activités ou sur les paramètres). */
  get canCreateCategory(): boolean {
    return ['activities.create', 'activities.update', 'settings.update'].some((p) => this.rbac.hasPermission(p));
  }

constructor(private adminData: AdminDataService, public rbac: RbacService, private cloudinaryUpload: CloudinaryUploadService, private http: HttpClient) {}

  ngOnInit() {
    this.loadCategories();
    this.loadActivites();
    // Mettre à jour la liste quand un enregistrement en arrière-plan réussit
    this.bgSave.completed$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((job) => {
      if (job.spec.module === 'activites') this.applySavedActivite(job);
    });
    // « Corriger » depuis le panneau des enregistrements
    this.bgSave.editRequested$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((module) => {
      if (module === 'activites') this.restoreFromJob(this.bgSave.takeEditRequest('activites'));
    });
    this.restoreFromJob(this.bgSave.takeEditRequest('activites'));
  }

  /** Après un enregistrement réussi : même mise à jour locale de la liste qu'avant. */
  private applySavedActivite(job: BackgroundJob) {
    const saved = job.result?.data;
    if (!saved?.id) {
      this.loadActivites();
      return;
    }
    if (job.spec.snapshot?.isCreating) {
      this.activites.update((list) => [saved, ...list.filter((item) => item.id !== saved.id)]);
    } else {
      this.activites.update((list) => list.map((item) => (item.id === saved.id ? saved : item)));
    }
    this.cdr.markForCheck();
  }

  /** Rouvre le formulaire à l'identique après un enregistrement en échec (« Corriger »). */
  private restoreFromJob(job: BackgroundJob | null) {
    const snap = job?.spec.snapshot;
    if (!snap) return;
    this.isCreating.set(snap.isCreating);
    this.currentActiviteId.set(snap.currentActiviteId);
    this.formData = { ...snap.formData };
    this.mediaFiles.set([...(snap.mediaFiles || [])]);
    this.existingMediaUrls.set([...(snap.existingMediaUrls || [])]);
    this.originalMediaUrls = [...(snap.originalMediaUrls || [])];
    this.mediaError.set('');
    this.showModal.set(true);
    this.cdr.markForCheck();
  }

  /** Remet le formulaire à zéro (après envoi en arrière-plan). */
  private resetForm() {
    this.isCreating.set(true);
    this.currentActiviteId.set(null);
    this.formData = {
      titre: '',
      description: '',
      categorie: this.categories()[0]?.value || '',
      date: new Date().toISOString().split('T')[0],
      typeMedia: 'PHOTOS',
    };
    this.mediaFiles.set([]);
    this.existingMediaUrls.set([]);
    this.originalMediaUrls = [];
    this.mediaError.set('');
  }

  private loadCategories() {
    this.adminData
      .getOptions('categorie_activite')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: any) => {
          if (res.success) {
            this.categories.set(res.data);
          }
        },
      });
  }

  trackById(index: number, item: any): string {
    return item.id;
  }

  trackByOption(index: number, item: Option): string {
    return item.id;
  }

  loadActivites() {
    this.isLoading.set(true);
    this.adminData
      .getActivites()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: any) => {
          this.activites.set(res.data || []);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
          this.mediaError.set('Erreur de chargement');
        },
      });
  }

  /** Actualiser (téléphone) : vide le cache avant de recharger. */
  refreshActivites() {
    this.adminData.invalidate('activites');
    this.loadActivites();
  }

  // === Téléphone : recherche, filtres, fiche d'actions ===
  mSearch = '';
  mFilterStatut = '';
  mFilterType = '';
  mFilterCategorie = '';
  sheet: any = null;
  readonly mStatutOptions = [
    { value: 'PUBLIE', label: 'Publiée' },
    { value: 'BROUILLON', label: 'Brouillon' },
  ];
  readonly mTypeOptions = [
    { value: 'PHOTOS', label: 'Photos' },
    { value: 'VIDEOS', label: 'Vidéos' },
  ];

  get mCategorieOptions() {
    const cats = Array.from(new Set(this.activites().map((a: any) => a.categorie).filter(Boolean))).sort();
    return cats.map((c) => ({ value: c, label: c }));
  }

  get mFilteredActivites(): any[] {
    const q = this.mSearch.trim().toLowerCase();
    return this.activites().filter((a: any) =>
      (!this.mFilterStatut || (this.mFilterStatut === 'PUBLIE' ? a.statut === 'PUBLIE' : a.statut !== 'PUBLIE')) &&
      (!this.mFilterType || a.typeMedia === this.mFilterType) &&
      (!this.mFilterCategorie || a.categorie === this.mFilterCategorie) &&
      (!q || [a.titre, a.description, a.categorie].some((v) => String(v || '').toLowerCase().includes(q))));
  }

  /** Image de couverture (photo, ou vignette de la vidéo). */
  mCover(a: any): string | null {
    // 1re PHOTO (même pour une activité marquée « Vidéo »), sinon miniature YouTube
    return mediaCover(a?.mediaUrl);
  }

  /** Sans photo : la vidéo dont le navigateur affiche une image (comme YouTube). */
  mVideo(a: any): string | null {
    return mediaPreviewVideo(a?.mediaUrl);
  }

  mStatutClass(statut: string): string {
    return statut === 'PUBLIE' ? 'bg-[#e6f3eb] text-[#008d36]' : 'bg-orange-100 text-orange-600';
  }

  mResetFilters() { this.mSearch = ''; this.mFilterStatut = ''; this.mFilterType = ''; this.mFilterCategorie = ''; this.cdr.markForCheck(); }
  openSheet(a: any) { this.sheet = a; this.cdr.markForCheck(); }
  closeSheet() { this.sheet = null; this.cdr.markForCheck(); }
  sheetAction(type: 'edit' | 'toggle' | 'select' | 'delete') {
    const a = this.sheet;
    this.closeSheet();
    if (!a) return;
    if (type === 'edit') this.openEditModal(a);
    else if (type === 'toggle') this.toggleStatus(a);
    else if (type === 'select') this.toggleSelection(a.id);
    else this.deleteActivite(a.id);
  }

  getFirstMedia(a: any): string | null {
    if (!a.mediaUrl) return null;
    return a.mediaUrl.split(',')[0].trim();
  }

  getVideoThumbnail(url: string | null): string | null {
    // Photo telle quelle ; vidéo Cloudinary / YouTube → image tirée de la vidéo
    return mediaThumbnail(url);
  }

  playVideo(a: any) {
    a._videoPlaying = true;
  }

  toggleStatus(activite: any) {
    const newStatus = activite.statut === 'PUBLIE' ? 'BROUILLON' : 'PUBLIE';
    this.activites.update(list => list.map(a => a.id === activite.id ? { ...a, statut: newStatus } : a));
    
    const dataToSend = { ...activite, statut: newStatus };
    this.adminData.updateEntity('activites', activite.id, dataToSend).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        // Succès silencieux
      },
      error: () => {
        this.activites.update(list => list.map(a => a.id === activite.id ? { ...a, statut: activite.statut } : a));
        alert('Erreur lors du changement de statut');
      }
    });
  }

  openCreateModal() {
    if (!this.rbac.hasPermission('activities.create')) return;
    this.isCreating.set(true);
    this.formData = {
      titre: '',
      description: '',
      categorie: this.categories()[0]?.value || '',
      date: new Date().toISOString().split('T')[0],
      typeMedia: 'PHOTOS',
    };
    this.mediaFiles.set([]);
    this.existingMediaUrls.set([]);
    this.originalMediaUrls = [];
    this.mediaError.set('');
    this.showModal.set(true);
  }

  openEditModal(a: any) {
    if (!this.rbac.hasPermission('activities.update')) return;
    this.isCreating.set(false);
    this.currentActiviteId.set(a.id);
    this.formData = {
      titre: a.titre || '',
      description: a.description || '',
      categorie: a.categorie || this.categories()[0]?.value || '',
      date: a.date
        ? new Date(a.date).toISOString().split('T')[0]
        : new Date().toISOString().split('T')[0],
      typeMedia: a.typeMedia || 'PHOTOS',
    };

    this.existingMediaUrls.set(
      a.mediaUrl ? a.mediaUrl.split(',').filter((u: string) => u.trim()) : []
    );
    this.originalMediaUrls = [...this.existingMediaUrls()];
    this.mediaFiles.set([]);
    this.mediaError.set('');
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
    this.mediaError.set('');
  }

  async compressImage(file: File): Promise<File> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event: any) => {
        const img = new Image();
        img.src = event.target.result;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d')!;
          const MAX_WIDTH = 1200;
          const MAX_HEIGHT = 1200;
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }
          canvas.width = width;
          canvas.height = height;
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob(
            (blob) => {
              if (blob) {
                const compressedFile = new File(
                  [blob],
                  file.name.replace(/\.[^/.]+$/, '') + '.jpg',
                  { type: 'image/jpeg' },
                );
                resolve(compressedFile);
              } else reject(new Error('Compression failed'));
            },
            'image/jpeg',
            0.7,
          );
        };
        img.onerror = (error) => reject(error);
      };
      reader.onerror = (error) => reject(error);
    });
  }

  async onMediaSelected(event: any) {
    this.mediaError.set('');
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const processPromises = Array.from(files).map(async (file: any) => {
      if (file.size > 50 * 1024 * 1024) {
        this.mediaError.set(`Le fichier ${file.name} est trop lourd (max 50MB).`);
        return;
      }

      const mediaType = file.type.startsWith('video') ? 'VIDEOS' : 'PHOTOS';
      let blob: File | Blob = file;

      try {
        if (mediaType === 'PHOTOS') {
          blob = await this.compressImage(file);
        }

        const reader = new FileReader();
        reader.onload = (e: any) => {
          this.mediaFiles.update((list) => [
            ...list,
            { blob, previewUrl: e.target.result, type: mediaType, name: file.name },
          ]);
        };
        reader.readAsDataURL(blob);
      } catch (err) {
        this.mediaError.set(`Erreur lors du traitement de ${file.name}.`);
      }
    });

    await Promise.all(processPromises);
  }

  removeMedia(index: number) {
    this.mediaFiles.update((list) => list.filter((_, i) => i !== index));
  }

  removeExistingMedia(index: number) {
    this.existingMediaUrls.update((list) => list.filter((_, i) => i !== index));
  }

  /**
   * Enregistrement en ARRIÈRE-PLAN : le formulaire se ferme tout de suite, l'admin peut saisir
   * l'activité suivante. Les médias (gardés en local jusqu'ici) sont envoyés sur Cloudinary puis
   * l'activité est enregistrée ; en cas d'échec, les médias envoyés sont supprimés et « Corriger »
   * rouvre ce formulaire avec tout ce qui a été saisi.
   */
  submitForm() {
    if (!this.formData.titre) {
      this.mediaError.set('Veuillez saisir un titre.');
      return;
    }
    // Vérifié ici pour ne pas lancer un enregistrement en arrière-plan voué à l'échec
    if (!this.formData.categorie) {
      this.mediaError.set('Veuillez choisir une catégorie (à créer dans « Quartiers & Catégories » si la liste est vide).');
      return;
    }
    this.mediaError.set('');

    const isCreating = this.isCreating();
    const activiteId = this.currentActiviteId();
    const formData = { ...this.formData };
    const currentExisting = [...this.existingMediaUrls()];
    const currentNew = [...this.mediaFiles()];

    const payload: Record<string, any> = {
      titre: formData.titre,
      description: formData.description,
      categorie: formData.categorie,
      date: formData.date
        ? new Date(formData.date).toISOString()
        : new Date().toISOString(),
    };

    // Chaque nouveau média est envoyé (dans l'ordre) dans un champ temporaire, puis
    // mediaUrl est reconstruit dans save() au même format qu'avant (URLs séparées par des virgules).
    const files: BackgroundFile[] = currentNew.map((media, i) => ({
      field: `__media_${i}`,
      file: media.blob instanceof File ? media.blob : new File([media.blob], media.name, { type: media.blob.type }),
      uploader: (file: File) => this.cloudinaryUpload.uploadDirect(file, media.name).then((res) => res.url),
    }));
    const tempFields = files.map((f) => f.field);

    // Médias existants retirés pendant la modification : supprimés de Cloudinary une fois l'enregistrement réussi
    const removed = isCreating ? [] : this.originalMediaUrls.filter((url) => !currentExisting.includes(url));

    this.bgSave.enqueue({
      module: 'activites',
      route: '/admin/activites',
      label: isCreating
        ? `Ajout de l'activité « ${formData.titre} »`
        : `Modification de l'activité « ${formData.titre} »`,
      payload,
      files,
      deleteOnSuccess: removed,
      save: (p) => {
        const allMediaUrls: string[] = [
          ...currentExisting,
          ...tempFields.map((field) => p[field]).filter((u): u is string => !!u),
        ];
        const totalMedia = allMediaUrls.length;
        const data: any = {
          titre: p['titre'],
          description: p['description'],
          categorie: p['categorie'],
          date: p['date'],
          mediaCount: totalMedia,
          statut: 'PUBLIE',
        };

        if (totalMedia > 0) {
          data.mediaUrl = allMediaUrls.join(',');
          const hasVideo = allMediaUrls.some((url) =>
            url.match('\\.(mp4|webm|mov|avi)($|\\?)') || url.includes('/video/upload')
          );
          data.typeMedia = hasVideo ? 'VIDEOS' : 'PHOTOS';
        }

        const request = isCreating
          ? this.adminData.createEntity('activites', data)
          : this.adminData.updateEntity('activites', activiteId!, data);
        // Push notification si publiée (uniquement après un enregistrement réussi)
        return request.pipe(
          tap((res: any) => {
            if (data.statut === 'PUBLIE') {
              this.sendPushNotification(res?.data || data, isCreating);
            }
          }),
        );
      },
      snapshot: {
        isCreating,
        currentActiviteId: activiteId,
        formData,
        mediaFiles: currentNew,
        existingMediaUrls: currentExisting,
        originalMediaUrls: [...this.originalMediaUrls],
      },
    });

    // Le formulaire est libéré immédiatement pour la saisie suivante
    this.showModal.set(false);
    this.resetForm();
    this.cdr.markForCheck();
  }

  private sendPushNotification(activite: any, isNew: boolean) {
    const titre = activite?.titre || this.formData.titre || 'Nouvelle activité';
    const categorie = activite?.categorie || this.formData.categorie || '';
    const dateStr = activite?.date
      ? new Date(activite.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
      : '';

    const pushPayload = {
      title: `📸 ${isNew ? 'Nouvelle activité' : 'Activité mise à jour'} : ${titre}`,
      body: `${categorie ? `[${categorie}] ` : ''}${isNew ? 'Publiée' : 'Mise à jour'} le ${dateStr}. Découvrez-la sur notre site !`,
      icon: '${environment.publicUrl}/assets/icons/icon-192x192.png',
      url: '/activites'
    };

    this.http.post(`${environment.bacOfficeUrl}/api/v1/push/send`, pushPayload).subscribe({
      next: (res: any) => console.log(`[Push Activité] Notifié: ${res?.sent ?? 0} abonné(s)`),
      error: (err) => console.warn('[Push Activité] Erreur:', err?.message)
    });
  }

  deleteActivite(id: string) {
    this.itemToDelete.set(id);
    this.confirmTitle.set('Supprimer cette activité ?');
    this.showConfirmDialog.set(true);
  }

  deleteItem = (id: string) => {
    if (!this.rbac.hasPermission('activities.delete')) return;
    const previous = this.activites();

    this.activites.update((list) => list.filter((a) => a.id !== id));

    this.adminData
      .deleteEntity('activites', id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {},
        error: () => {
          this.activites.set(previous);
          this.mediaError.set('Erreur lors de la suppression.');
        },
      });
  };

  confirmDelete() {
    const actionType = this.confirmActionType();
    if (this.itemToDelete()) {
      const id = this.itemToDelete();
      if (id) this.deleteItem(id);
      this.itemToDelete.set(null);
      this.showConfirmDialog.set(false);
    } else if (actionType === 'bulk_delete_selected') {
      this.showConfirmDialog.set(false);
      this.loadingBulk = true;
      const ids = Array.from(this.selectedIds);
      Promise.all(ids.map(id => this.adminData.deleteEntity('activites', id).toPromise()))
        .then(() => {
          this.activites.update((list) => list.filter((a) => !this.selectedIds.has(a.id)));
          this.selectedIds.clear();
          this.loadingBulk = false;
          this.cdr.markForCheck();
        })
        .catch(() => { this.loadingBulk = false; this.cdr.markForCheck(); });
    } else if (actionType === 'bulk_delete_all') {
      this.showConfirmDialog.set(false);
      this.loadingBulk = true;
      Promise.all(this.activites().map((a: any) => this.adminData.deleteEntity('activites', a.id).toPromise()))
        .then(() => {
          this.activites.set([]);
          this.selectedIds.clear();
          this.loadingBulk = false;
          this.cdr.markForCheck();
        })
        .catch(() => { this.loadingBulk = false; this.cdr.markForCheck(); });
    }
  }

  openConfirm(title: string, _message: string, actionType: string, actionId: any = null) {
    this.confirmTitle.set(title);
    this.confirmActionType.set(actionType);
    this.confirmActionId.set(actionId);
    this.showConfirmDialog.set(true);
  }


}
