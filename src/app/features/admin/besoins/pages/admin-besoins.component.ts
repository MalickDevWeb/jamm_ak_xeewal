
import { AlertPopupComponent, AlertType } from '../../../../shared/components/alert-popup/alert-popup.component';
import { BulkDeleteService } from '../../../../core/services/bulk-delete.service';
import { BulkActionsBarComponent } from '../../../../shared/components/bulk-actions-bar/bulk-actions-bar.component';
import { Component, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { Subject, debounceTime, takeUntil } from 'rxjs';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminDataService } from '../../../../core/services/admin-data.service';
import { RbacService } from '../../../../core/services/rbac.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environments/environment';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { MOBILE_KIT } from '../../../../shared/components/mobile-kit/mobile-kit';

type BesoinType = 'ALL' | 'VOCAL' | 'TEXT';

@Component({
  selector: 'app-admin-besoins',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, ConfirmDialogComponent, AlertPopupComponent, BulkActionsBarComponent, ...MOBILE_KIT],
  template: `
  <div class="animate-fade-in-up max-w-[1600px] mx-auto">

    <!-- Alert Popup -->
    <app-alert-popup 
      [message]="alertMessage" 
      [type]="alertType" 
      [visible]="showAlertPopup" 
      (close)="showAlertPopup = false">
    </app-alert-popup>

    <!-- ===== Téléphone : présentation de la page Adhérents ===== -->
    <app-m-hero icon="fa-clipboard-list" title="Besoins déclarés" subtitle="Les demandes et besoins des quartiers" [loading]="isLoading" (refresh)="loadBesoins()"></app-m-hero>
    <div class="m-stats">
      <app-m-stat icon="fa-solid fa-clipboard-list" [value]="besoins.length" label="Total besoins"></app-m-stat>
      <app-m-stat icon="fa-solid fa-microphone" tone="violet" [value]="vocalCount" label="Messages vocaux"></app-m-stat>
      <app-m-stat icon="fa-solid fa-file-lines" tone="blue" [value]="textCount" label="Textes"></app-m-stat>
      <app-m-stat icon="fa-solid fa-circle-exclamation" tone="red" [value]="mStats.haute" label="Urgence haute"></app-m-stat>
      <app-m-stat icon="fa-regular fa-clock" tone="amber" [value]="mStats.enAttente" label="En attente de traitement" [extra]="mStats.resolus + ' résolu(s)'" [wide]="true"></app-m-stat>
    </div>
    <button *ngIf="rbac.hasPermission('besoins.create')" (click)="openModal()" class="m-cta"><i class="fa-solid fa-plus"></i> Nouveau besoin</button>
    <app-m-search [value]="searchQuery" (valueChange)="searchQuery = $event; onSearchChange()" placeholder="Rechercher dans les descriptions..."></app-m-search>
    <div class="m-chips chip-scroller">
      <app-m-chip [primary]="true" icon="fa-solid fa-filter" label="Tous" allLabel="Tous les statuts" [options]="statutChipOptions" [value]="filters.statut" (valueChange)="filters.statut = $event; applyFilters()"></app-m-chip>
      <app-m-chip icon="fa-solid fa-list" label="Type" allLabel="Tous les types" emptyValue="ALL" [options]="typeChipOptions" [value]="activeType" (valueChange)="setTypeFilter($event)"></app-m-chip>
      <app-m-chip icon="fa-solid fa-triangle-exclamation" label="Urgence" allLabel="Toutes urgences" [options]="urgenceChipOptions" [value]="filters.urgence" (valueChange)="filters.urgence = $event; applyFilters()"></app-m-chip>
      <app-m-chip icon="fa-solid fa-location-dot" label="Quartier" allLabel="Tous les quartiers" [options]="quartierChipOptions" [value]="filters.quartier" (valueChange)="filters.quartier = $event; applyFilters()"></app-m-chip>
      <button *ngIf="hasActiveFilters" (click)="resetFilters()" class="shrink-0 rounded-full flex items-center gap-2 px-3 py-2 text-[13px] font-bold bg-[#e6f3eb] text-[#0b7a35] border border-[#d1e8d9]">
        <i class="fa-solid fa-filter-circle-xmark text-xs"></i> Effacer
      </button>
    </div>

    <!-- Header (tablette et ordinateur) -->
    <div class="hidden md:flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
      <div class="flex items-center gap-4">
        <div class="w-14 h-14 rounded-2xl bg-[#e6f3eb] flex items-center justify-center">
          <i class="fa-solid fa-clipboard-list text-[#008d36] text-2xl"></i>
        </div>
        <div>
          <h2 class="text-2xl font-black text-gray-900 tracking-tight">Besoins Déclarés</h2>
          <p class="text-[13px] text-gray-500 font-medium mt-0.5">Gérez et suivez toutes les demandes et besoins des quartiers, des urgences et des statuts.</p>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <button (click)="loadBesoins()" class="flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-200 text-[#022c16] text-sm font-bold rounded-xl hover:bg-gray-50 transition-colors shadow-sm">
          <i [class]="isLoading ? 'fa-solid fa-circle-notch fa-spin text-[#008d36]' : 'fa-solid fa-rotate text-[#008d36]'"></i> Actualiser
        </button>
        <button *ngIf="rbac.hasPermission('besoins.create')" (click)="openModal()" class="px-5 py-2.5 bg-[#022c16] text-white rounded-xl text-sm font-bold shadow-sm hover:bg-[#008d36] transition-colors flex items-center gap-2">
          <i class="fa-solid fa-plus"></i> Nouveau besoin
        </button>
      </div>
    </div>

    <!-- Filtres (tablette et ordinateur) -->
    <div class="hidden md:block bg-white border border-gray-100 rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.02)] p-6 mb-6">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <!-- Type -->
        <div>
          <label class="block text-[11px] font-black text-gray-500 uppercase tracking-wide mb-2">TYPE</label>
          <div class="relative">
             <select class="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-[13px] font-semibold text-gray-700 focus:outline-none focus:border-[#022c16] appearance-none" (change)="setTypeFilter($any($event.target).value)">
               <option value="ALL" [selected]="activeType === 'ALL'">Tous</option>
               <option value="VOCAL" [selected]="activeType === 'VOCAL'">Vocal</option>
               <option value="TEXT" [selected]="activeType === 'TEXT'">Texte</option>
             </select>
             <i class="fa-solid fa-list absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"></i>
             <i class="fa-solid fa-chevron-down absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-[10px] pointer-events-none"></i>
          </div>
        </div>
        
        <!-- Statut -->
        <div>
          <label class="block text-[11px] font-black text-gray-500 uppercase tracking-wide mb-2">STATUT</label>
          <div class="relative">
            <select [(ngModel)]="filters.statut" (change)="applyFilters()" class="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-[13px] font-semibold text-gray-700 focus:outline-none focus:border-[#022c16] appearance-none">
              <option value="">Tous les statuts</option>
              <option *ngFor="let s of statuts" [value]="s.value">{{ s.label }}</option>
            </select>
            <i class="fa-solid fa-filter absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"></i>
            <i class="fa-solid fa-chevron-down absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-[10px] pointer-events-none"></i>
          </div>
        </div>
        
        <!-- Urgence -->
        <div>
          <label class="block text-[11px] font-black text-gray-500 uppercase tracking-wide mb-2">URGENCE</label>
          <div class="relative">
            <select [(ngModel)]="filters.urgence" (change)="applyFilters()" class="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-[13px] font-semibold text-gray-700 focus:outline-none focus:border-[#022c16] appearance-none">
              <option value="">Toutes urgences</option>
              <option *ngFor="let u of urgences" [value]="u.value">{{ u.label }}</option>
            </select>
            <i class="fa-solid fa-triangle-exclamation absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"></i>
            <i class="fa-solid fa-chevron-down absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-[10px] pointer-events-none"></i>
          </div>
        </div>
        
        <!-- Quartier -->
        <div>
          <label class="block text-[11px] font-black text-gray-500 uppercase tracking-wide mb-2">QUARTIER</label>
          <div class="relative">
            <select [(ngModel)]="filters.quartier" (change)="applyFilters()" class="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-[13px] font-semibold text-gray-700 focus:outline-none focus:border-[#022c16] appearance-none">
              <option value="">Tous les quartiers</option>
              <option *ngFor="let q of quartierChipOptions" [value]="q.value">{{ q.label }}</option>
            </select>
            <i class="fa-solid fa-location-dot absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"></i>
            <i class="fa-solid fa-chevron-down absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-[10px] pointer-events-none"></i>
          </div>
        </div>
      </div>

      <div class="flex items-center gap-3 mt-4">
        <div class="relative flex-1">
          <i class="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-[#008d36] text-sm"></i>
          <input [(ngModel)]="searchQuery" (ngModelChange)="onSearchChange()" type="text" placeholder="Rechercher dans les descriptions..." class="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-[13px] font-medium text-gray-900 focus:outline-none focus:border-[#008d36] focus:ring-1 focus:ring-[#008d36]">
        </div>
        <button (click)="resetFilters()" class="px-4 py-3 text-[13px] font-bold text-[#008d36] hover:bg-[#e6f3eb] rounded-xl transition-colors flex items-center gap-2">
          <i class="fa-solid fa-xmark"></i> Réinitialiser
        </button>
      </div>
    </div>

    <!-- Summary bar (tablette et ordinateur ; le nombre reste visible sur téléphone dans « Sélectionner tout ») -->
    <div class="hidden md:flex bg-[#e6f3eb] rounded-2xl p-4 mb-6 items-center justify-between border border-[#cce7d6]">
      <div class="flex items-center gap-3">
        <i class="fa-solid fa-bullhorn text-[#008d36] text-lg"></i>
        <span class="font-black text-gray-900">{{ filteredBesoins.length }} besoin(s) déclaré(s)</span>
      </div>
      <div class="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-[#cce7d6]">
        <i class="fa-regular fa-calendar text-[#008d36] text-sm"></i>
        <span class="text-xs font-bold text-[#022c16]">Aujourd'hui</span>
        <i class="fa-solid fa-chevron-down text-gray-400 text-[10px] ml-1"></i>
      </div>
    </div>

    <!-- Chargement -->
    <div *ngIf="isLoading" class="flex items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
      <div class="text-center">
        <i class="fa-solid fa-circle-notch fa-spin text-4xl text-[#008d36] mb-4"></i>
        <p class="text-gray-500 text-sm font-medium">Chargement des signalements...</p>
      </div>
    </div>

    <!-- Vide (tablette et ordinateur) -->
    <div *ngIf="!isLoading && filteredBesoins.length === 0" class="hidden md:flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
      <div class="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4">
        <i class="fa-solid fa-bullhorn text-3xl text-gray-300"></i>
      </div>
      <h3 class="text-lg font-bold text-gray-900 mb-1">Aucun signalement trouvé</h3>
      <p class="text-sm text-gray-500 mb-6">Modifiez vos filtres ou attendez de nouveaux signalements.</p>
    </div>

    <!-- Select All Bar -->
    <div *ngIf="!isLoading && filteredBesoins.length > 0" class="mb-4 flex items-center gap-3 bg-white p-4 rounded-2xl border border-gray-100">
      <input type="checkbox" [checked]="selectedIds.size === filteredBesoins.length && filteredBesoins.length > 0" (change)="toggleAllSelection()" class="w-4 h-4 cursor-pointer accent-[#008d36]">
      <span class="text-sm font-semibold text-gray-600">Sélectionner tout ({{ filteredBesoins.length }})</span>
    </div>

    <!-- Liste en cartes : téléphone -->
    <div *ngIf="!isLoading" class="m-list mb-8">
      <app-m-card *ngFor="let b of filteredBesoins; trackBy: trackById" [title]="besoinTitle(b)"
        [icon]="b.vocalUrl ? 'fa-solid fa-microphone' : 'fa-solid fa-file-lines'" [avatarClass]="b.urgence === 'HAUTE' ? 'bg-red-500' : ''"
        [badge]="statutLabel(b.statut)" [badgeClass]="statutClass(b.statut)" [selected]="isSelected(b.id)" (tap)="openSheet(b)">
        <p><i class="fa-solid fa-location-dot"></i><span>{{ b.quartier || 'Quartier non précisé' }}</span></p>
        <p><i class="fa-solid fa-circle-exclamation"></i><span>Urgence {{ urgenceLabel(b.urgence) }}<ng-container *ngIf="b.vocalUrl"> · Message vocal</ng-container></span></p>
        <p *ngIf="b.contact"><i class="fa-solid fa-phone"></i><span>{{ b.contact }}</span></p>
        <p><i class="fa-regular fa-calendar"></i><span>{{ b.createdAt | date:'dd/MM/yyyy à HH:mm' }}</span></p>
      </app-m-card>
      <div *ngIf="filteredBesoins.length === 0" class="m-empty">
        <p class="font-bold text-gray-600 mb-1">Aucun signalement trouvé</p>
        Modifiez vos filtres ou attendez de nouveaux signalements.
      </div>
    </div>

    <!-- Fiche d'actions : téléphone -->
    <app-m-sheet [open]="!!sheet" [label]="'Actions pour ' + (sheet ? besoinTitle(sheet) : '')" (closed)="closeSheet()">
      <ng-container *ngIf="sheet">
        <div class="m-sheet-head">
          <div class="m-sheet-avatar" [ngClass]="{'bg-none bg-red-500': sheet.urgence === 'HAUTE'}"><i class="fa-solid" [ngClass]="sheet.vocalUrl ? 'fa-microphone' : 'fa-file-lines'"></i></div>
          <div class="min-w-0 flex-1">
            <p class="m-sheet-title line-clamp-3">{{ besoinTitle(sheet) }}</p>
            <p class="text-[12px] text-gray-500">{{ sheet.vocalUrl ? 'Message vocal' : 'Texte' }}</p>
          </div>
          <span class="text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0" [ngClass]="statutClass(sheet.statut)">{{ statutLabel(sheet.statut) }}</span>
        </div>
        <div class="m-sheet-info">
          <p class="text-gray-700 whitespace-pre-line">{{ sheet.description === '(Message vocal joint)' ? 'Le citoyen signale un problème et demande une intervention rapide des services techniques par message vocal.' : sheet.description }}</p>
          <div *ngIf="sheet.vocalUrl" class="py-1">
            <p class="text-[11px] text-red-500 font-bold flex items-center gap-1.5 mb-1.5"><span class="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span> Écoute sécurisée</p>
            <audio [src]="sheet.vocalUrl" controls class="w-full h-10" style="accent-color: #008d36;"></audio>
          </div>
          <p><i class="fa-solid fa-circle-exclamation"></i><span>Urgence : <span class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase" [ngClass]="getUrgenceBadgeClass(sheet.urgence)">{{ urgenceLabel(sheet.urgence) }}</span></span></p>
          <p><i class="fa-solid fa-location-dot"></i>{{ sheet.quartier || 'Quartier non précisé' }}</p>
          <p *ngIf="sheet.categorie"><i class="fa-solid fa-tag"></i>{{ sheet.categorie }}</p>
          <a *ngIf="sheet.contact" [href]="'tel:' + sheet.contact" class="font-semibold text-[#0b7a35]"><i class="fa-solid fa-phone"></i>{{ sheet.contact }}</a>
          <p><i class="fa-regular fa-calendar"></i>Déclaré le {{ sheet.createdAt | date:'dd/MM/yyyy à HH:mm' }}</p>
        </div>
        <div class="m-actions">
          <button *ngIf="sheet.statut === 'EN_ATTENTE' || sheet.statut === 'EN_COURS'" (click)="sheetAction('Traiter')" [disabled]="!rbac.hasPermission('besoins.update')" class="m-btn-primary"><i class="fa-solid fa-gears"></i> Traiter</button>
          <button *ngIf="sheet.statut === 'RESOLU' && rbac.hasPermission('besoins.update')" (click)="sheetAction('Réouvrir')" class="m-btn-gray"><i class="fa-solid fa-rotate-left"></i> Réouvrir</button>
          <div class="m-actions-2">
            <button (click)="sheetAction('Sélectionner')" class="m-btn-gray" [class.col-span-2]="!rbac.hasPermission('besoins.delete')"><i class="fa-regular fa-square-check text-sm"></i> {{ isSelected(sheet.id) ? 'Désélectionner' : 'Sélectionner' }}</button>
            <button *ngIf="rbac.hasPermission('besoins.delete')" (click)="sheetAction('Supprimer')" class="m-btn-danger"><i class="fa-solid fa-trash text-sm"></i> Supprimer</button>
          </div>
        </div>
      </ng-container>
    </app-m-sheet>

    <!-- Grille de besoins : tablette et ordinateur -->
    <div *ngIf="!isLoading && filteredBesoins.length > 0" class="hidden md:grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
      <div *ngFor="let b of filteredBesoins; trackBy: trackById" 
           class="relative bg-white rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.04)] overflow-hidden flex flex-col p-5 group hover:shadow-lg transition-shadow border-y border-r border-y-gray-100 border-r-gray-100 border-l-[6px]"
           [class.bg-red-50]="isSelected(b.id)"
           [ngClass]="isSelected(b.id) ? 'border-l-red-500' : getCardColors(b).border">
        <input type="checkbox" [checked]="isSelected(b.id)" (change)="toggleSelection(b.id)" class="absolute top-3 right-3 w-4 h-4 cursor-pointer accent-[#008d36] z-10">
        
        <!-- Header Badges -->
        <div class="flex items-center justify-between gap-2 mb-4">
          <div class="flex items-center gap-2">
            <!-- Type Badge -->
            <span class="px-2 py-1 rounded-full text-[9px] font-black flex items-center gap-1 uppercase tracking-wide"
                  [ngClass]="[getCardColors(b).bg, getCardColors(b).text]">
              <i class="fa-solid" [ngClass]="b.vocalUrl ? 'fa-microphone' : 'fa-file-lines'"></i>
              {{ b.vocalUrl ? 'Message Vocal' : 'Texte' }}
            </span>
            <!-- Urgence Badge -->
            <span class="px-2 py-1 rounded-full text-[9px] font-black flex items-center gap-1 uppercase tracking-wide"
                  [ngClass]="getUrgenceBadgeClass(b.urgence)">
              <i class="fa-solid fa-circle-exclamation"></i> {{ b.urgence }}
            </span>
          </div>
          <!-- Quartier -->
          <span class="text-[11px] text-gray-500 font-bold flex items-center gap-1 truncate max-w-[100px]" [title]="b.quartier">
            <i class="fa-solid fa-location-dot text-[#008d36]"></i> {{ b.quartier }}
          </span>
        </div>

        <!-- Body -->
        <div class="flex items-start gap-4 mb-4">
          <div class="w-12 h-12 rounded-full flex items-center justify-center shrink-0 shadow-sm"
               [ngClass]="[getCardColors(b).bg, getCardColors(b).text]">
            <i class="fa-solid text-xl" [ngClass]="b.vocalUrl ? 'fa-microphone' : 'fa-file-lines'"></i>
          </div>
          <div class="flex-1 min-w-0">
            <h3 class="font-black text-[15px] text-gray-900 leading-tight mb-1 truncate">
              {{ b.titre ? b.titre : (b.vocalUrl ? 'Message Vocal du Citoyen' : 'Signalement citoyen') }}
            </h3>
            <p *ngIf="b.vocalUrl" class="text-[11px] text-red-500 font-bold flex items-center gap-1.5">
              <span class="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span> Écoute sécurisée
            </p>
          </div>
        </div>

        <div class="bg-gray-50/80 rounded-xl p-3.5 mb-4 flex-1 border border-gray-100/50">
          <p class="text-[13px] text-gray-600 font-medium leading-relaxed" [class.line-clamp-3]="!b.vocalUrl" [class.line-clamp-2]="b.vocalUrl">
            {{ b.description === '(Message vocal joint)' ? 'Le citoyen signale un problème et demande une intervention rapide des services techniques par message vocal.' : b.description }}
          </p>
        </div>

        <!-- Audio Player for Voice -->
        <div *ngIf="b.vocalUrl" class="mb-4">
          <audio [src]="b.vocalUrl" controls class="w-full h-8" style="accent-color: #008d36;"></audio>
          <div *ngIf="b.contact" class="flex items-center gap-2 mt-3 text-[11px] text-gray-500 font-bold">
            <i class="fa-solid fa-phone text-[#008d36]"></i> {{ b.contact }}
          </div>
        </div>

        <!-- Footer Actions -->
        <div class="flex items-center justify-between mt-auto pt-3 border-t border-gray-50">
          <span class="text-[11px] text-gray-400 font-medium flex items-center gap-1.5">
            <i class="fa-regular fa-calendar"></i> {{ b.createdAt | date:'dd/MM/yyyy à HH:mm' }}
          </span>
          <div class="flex items-center gap-2">
            <button *ngIf="b.statut === 'EN_ATTENTE' || b.statut === 'EN_COURS'" (click)="rbac.hasPermission('besoins.update') && updateStatut(b, 'RESOLU')" [class.opacity-50]="!rbac.hasPermission('besoins.update')" class="px-3.5 py-1.5 bg-[#e6f3eb] text-[#008d36] hover:bg-[#d1e8d9] rounded-lg text-[11px] font-black uppercase transition-colors flex items-center gap-1.5">
              <i class="fa-solid fa-gears"></i> Traiter
            </button>
            <button *ngIf="b.statut === 'RESOLU' && rbac.hasPermission('besoins.update')" (click)="updateStatut(b, 'EN_ATTENTE')" class="px-3.5 py-1.5 bg-gray-100 text-gray-500 hover:bg-gray-200 rounded-lg text-[11px] font-black uppercase transition-colors flex items-center gap-1.5">
              <i class="fa-solid fa-rotate-left"></i> Réouvrir
            </button>
            <button *ngIf="rbac.hasPermission('besoins.delete')" (click)="deleteBesoin(b)" class="w-8 h-8 flex items-center justify-center bg-red-50 text-red-500 hover:bg-red-100 rounded-lg transition-colors">
              <i class="fa-solid fa-trash text-xs"></i>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Création -->
    <div *ngIf="showModal" class="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 overflow-y-auto">
      <div class="bg-white rounded-3xl w-full max-w-lg shadow-2xl animate-fade-in-up my-4 overflow-hidden">
        <div class="px-6 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
          <h3 class="font-black text-xl text-gray-900 flex items-center gap-3">
             <div class="w-10 h-10 rounded-xl bg-[#e6f3eb] flex items-center justify-center">
               <i class="fa-solid fa-plus text-[#008d36]"></i>
             </div>
             Nouveau Besoin
          </h3>
          <button (click)="showModal = false" class="text-gray-400 hover:text-gray-600 w-8 h-8 flex items-center justify-center rounded-xl hover:bg-gray-100 transition-colors">
            <i class="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>
        <div class="p-6 space-y-5">
          <div>
            <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Quartier <span class="text-red-500">*</span></label>
            <input type="text" [(ngModel)]="formData.quartier" class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:border-[#022c16] focus:ring-1 focus:ring-[#022c16] transition-all outline-none" placeholder="Ex: Médina...">
          </div>
          <div class="flex flex-col sm:flex-row gap-5">
            <div class="flex-1">
              <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Catégorie</label>
              <select [(ngModel)]="formData.categorie" class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:border-[#022c16] focus:ring-1 focus:ring-[#022c16] transition-all outline-none appearance-none">
                <option value="Infrastructure">Infrastructure</option>
                <option value="Environnement">Environnement</option>
                <option value="Santé">Santé</option>
                <option value="Sécurité">Sécurité</option>
              </select>
            </div>
            <div class="flex-1">
              <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Urgence</label>
              <select [(ngModel)]="formData.urgence" class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:border-[#022c16] focus:ring-1 focus:ring-[#022c16] transition-all outline-none appearance-none">
                <option value="BASSE">Basse</option>
                <option value="MOYENNE">Moyenne</option>
                <option value="HAUTE">Haute</option>
              </select>
            </div>
          </div>
          <div>
            <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Contact (Optionnel)</label>
            <input type="text" [(ngModel)]="formData.contact" class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:border-[#022c16] focus:ring-1 focus:ring-[#022c16] transition-all outline-none" placeholder="Ex: 77 123 45 67">
          </div>
          <div>
            <label class="block text-[13px] font-bold text-gray-700 mb-1.5">Description <span class="text-red-500">*</span></label>
            <textarea [(ngModel)]="formData.description" rows="3" class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:border-[#022c16] focus:ring-1 focus:ring-[#022c16] transition-all outline-none resize-none" placeholder="Description du besoin..."></textarea>
          </div>
          <div class="pt-2 flex justify-end gap-3">
            <button (click)="showModal = false" class="px-5 py-2.5 text-sm font-bold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl transition-colors shadow-sm">Annuler</button>
            <button (click)="submitForm()" class="px-6 py-2.5 text-sm font-bold text-white bg-[#022c16] hover:bg-[#008d36] rounded-xl transition-colors shadow-sm flex items-center gap-2">
              <i class="fa-solid fa-plus"></i> Déclarer
            </button>
          </div>
        </div>
      </div>
    </div>
    
    <!-- Confirmation Dialog -->
    <app-confirm-dialog
      [visible]="showConfirmDialog"
      [title]="confirmTitle"
      message="Cette action est irréversible."
      (confirm)="onBulkConfirmAction()"
      (cancel)="showConfirmDialog = false">
    </app-confirm-dialog>
  

    <!-- Bulk Actions Bar -->
    <app-bulk-actions-bar *ngIf="rbac.hasPermission('besoins.delete')"
      [selectedCount]="selectedIds.size"
      [loading]="loadingBulk"
      (deleteSelected)="bulkDeleteSelected()"
      (deleteAll)="bulkDeleteAll()"
      (clear)="clearSelection()">
    </app-bulk-actions-bar>

</div>

  `
})
export class AdminbesoinsComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private searchSubject = new Subject<string>();

  // Data
  besoins: any[] = [];
  filteredBesoins: any[] = [];
  total = 0;

  showModal = false;
  showConfirmDialog = false;
  confirmTitle = '';
  confirmMessage = '';
  confirmActionType = '';
  confirmActionId: any = null;
  itemToDelete: any = null;

  formData = {
    quartier: '',
    description: '',
    categorie: 'Infrastructure',
    urgence: 'MOYENNE',
    contact: ''
  };
  vocalCount = 0;
  textCount = 0;
  isLoading = true;

  // Filtres
  activeType: BesoinType = 'ALL';
  searchQuery = '';
  filters = { statut: '', urgence: '', quartier: '' };

  quartiers: any[] = [];
  statuts: any[] = [];
  urgences: any[] = [];

  readonly typeFilters = [
    { value: 'ALL' as BesoinType,   label: 'Tous',  icon: 'fa-solid fa-list',       activeClass: 'bg-gray-800 text-white shadow-md' },
    { value: 'VOCAL' as BesoinType, label: 'Vocal', icon: 'fa-solid fa-microphone',  activeClass: 'bg-[#022c16] text-white shadow-md shadow-[#022c16]/20' },
    { value: 'TEXT' as BesoinType,  label: 'Texte', icon: 'fa-solid fa-align-left',  activeClass: 'bg-brand-green text-white shadow-md shadow-brand-green/20' },
  ];

  get hasActiveFilters(): boolean {
    return !!(this.filters.statut || this.filters.urgence || this.filters.quartier ||
              this.searchQuery || this.activeType !== 'ALL');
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
    if (this.selectedIds.size === this.besoins.length) this.selectedIds.clear();
    else this.besoins.forEach((i: any) => this.selectedIds.add(i.id));
    this.cdr.markForCheck();
  }

  isSelected(id: string): boolean { return this.selectedIds.has(id); }

  clearSelection() {
    this.selectedIds.clear();
    this.cdr.markForCheck();
  }

  bulkDeleteSelected() {
    if (this.selectedIds.size === 0) return;
    this.openConfirm('Supprimer la selection ?', 'Vous allez supprimer ' + this.selectedIds.size + ' besoin(s). Cette action est irreversible.', 'bulk_delete_selected');
  }

  bulkDeleteAll() {
    this.openConfirm('Supprimer TOUS les besoin(s) ?', 'ATTENTION: Cette action supprimera TOUS les besoin(s) de la base.', 'bulk_delete_all');
  }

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



  constructor(
    private adminData: AdminDataService,
    public rbac: RbacService,
    private http: HttpClient,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    // Debounce recherche texte : 400ms
    this.searchSubject.pipe(debounceTime(400), takeUntil(this.destroy$))
      .subscribe(() => this.applyClientFilters());
    this.loadOptions();
    this.loadBesoins();
  }

  /** Refresh data only (no options reload) - used after actions */
  refreshData() {
    this.loadBesoins();
  }

  private loadOptions() {
    this.adminData.getOptions('statut_besoin').pipe(takeUntil(this.destroy$)).subscribe({
      next: (res: any) => { if (res.success) { this.statuts = res.data; this.cdr.markForCheck(); } }
    });
    this.adminData.getOptions('urgence').pipe(takeUntil(this.destroy$)).subscribe({
      next: (res: any) => { if (res.success) { this.urgences = res.data; this.cdr.markForCheck(); } }
    });
    this.adminData.getOptions('quartier').pipe(takeUntil(this.destroy$)).subscribe({
      next: (res: any) => { if (res.success) { this.quartiers = res.data; this.cdr.markForCheck(); } }
    });
  }

  /**
   * STRATÉGIE PERFORMANCE :
   * - Filtres structurels (statut, urgence, quartier) → envoyés au serveur (Prisma WHERE)
   * - Filtre type vocal/texte + recherche texte → côté client (rapide, sans requête)
   * - trackBy sur l'id → Angular ne re-rend que les éléments modifiés
   */
  loadBesoins() {
    this.isLoading = true;
    this.cdr.markForCheck();

    // Construction des query params serveur
    const params: Record<string, string> = {};
    if (this.filters.statut)  params['statut']  = this.filters.statut;
    if (this.filters.urgence) params['urgence'] = this.filters.urgence;
    if (this.filters.quartier) params['quartier'] = this.filters.quartier;

    const query = new URLSearchParams(params).toString();
    const url = `${environment.apiUrl}/besoins${query ? '?' + query : ''}`;

    this.http.get<any>(url).pipe(takeUntil(this.destroy$)).subscribe({
      next: (res) => {
        this.besoins = res.data ?? [];
        this.total = res.total ?? 0;
        this.vocalCount = this.besoins.filter(b => !!b.vocalUrl).length;
        this.textCount  = this.besoins.filter(b => !b.vocalUrl).length;
        this.isLoading = false;
        this.applyClientFilters();
        this.cdr.markForCheck();
      },
      error: () => {
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  applyFilters() {
    // Les filtres structurels déclenchent une nouvelle requête serveur
    this.loadBesoins();
  }

  applyClientFilters() {
    let result = [...this.besoins];

    // Filtre type vocal/texte (client)
    if (this.activeType === 'VOCAL') result = result.filter(b => !!b.vocalUrl);
    if (this.activeType === 'TEXT')  result = result.filter(b => !b.vocalUrl);

    // Recherche texte dans description + contact (client)
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase().trim();
      result = result.filter(b =>
        b.description?.toLowerCase().includes(q) ||
        b.contact?.toLowerCase().includes(q) ||
        b.quartier?.toLowerCase().includes(q)
      );
    }

    this.filteredBesoins = result;
    this.cdr.markForCheck();
  }

  setTypeFilter(type: BesoinType) {
    this.activeType = type;
    this.applyClientFilters();
  }

  onSearchChange() {
    this.searchSubject.next(this.searchQuery);
  }

  resetFilters() {
    this.filters = { statut: '', urgence: '', quartier: '' };
    this.activeType = 'ALL';
    this.searchQuery = '';
    this.loadBesoins();
  }

  updateStatut(besoin: any, statut: string) {
    const prev = besoin.statut;
    besoin.statut = statut; // Optimistic update
    this.cdr.markForCheck();

    this.adminData.updateEntity('besoins', besoin.id, { statut }).subscribe({
      error: () => {
        besoin.statut = prev; // Rollback
        this.cdr.markForCheck();
      }
    });
  }

  deleteBesoin(besoin: any) {
    this.itemToDelete = besoin;
    this.confirmActionType = 'delete';
    this.confirmTitle = `Supprimer définitivement ce signalement de ${besoin.quartier || 'ce quartier'} ?`;
    this.showConfirmDialog = true;
  }

  confirmDelete() {
    if (!this.itemToDelete) return;
    const id = this.itemToDelete.id;
    this.showConfirmDialog = false;
    this.itemToDelete = null;

    this.besoins = this.besoins.filter(b => b.id !== id);
    this.applyClientFilters();
    this.adminData.deleteEntity('besoins', id).subscribe({
      error: () => this.loadBesoins()
    });
  }

  openConfirm(title: string, message: string, actionType: string, actionId: any = null) {
    this.confirmTitle = title;
    this.confirmMessage = message;
    this.confirmActionType = actionType;
    this.confirmActionId = actionId;

    if (actionType === 'bulk_delete_selected') {
      this.showConfirmDialog = true;
    } else if (actionType === 'bulk_delete_all') {
      this.showConfirmDialog = true;
    } else {
      this.showConfirmDialog = true;
    }
  }

  onBulkConfirmAction() {
    if (this.confirmActionType === 'bulk_delete_selected' || this.confirmActionType === 'bulk_delete_all') this.showConfirmDialog = false;
    if (this.confirmActionType === 'bulk_delete_selected') {
      this.loadingBulk = true;
      const ids = Array.from(this.selectedIds);
      Promise.all(ids.map(id => this.adminData.deleteEntity('besoins', id).toPromise()))
        .then(() => {
          this.besoins = this.besoins.filter((b: any) => !this.selectedIds.has(b.id));
          this.selectedIds.clear();
          this.loadingBulk = false;
          this.applyClientFilters();
          this.cdr.markForCheck();
        })
        .catch(() => { this.loadingBulk = false; this.cdr.markForCheck(); });
    } else if (this.confirmActionType === 'bulk_delete_all') {
      this.loadingBulk = true;
      Promise.all(this.besoins.map((b: any) => this.adminData.deleteEntity('besoins', b.id).toPromise()))
        .then(() => {
          this.besoins = [];
          this.filteredBesoins = [];
          this.selectedIds.clear();
          this.loadingBulk = false;
          this.cdr.markForCheck();
        })
        .catch(() => { this.loadingBulk = false; this.cdr.markForCheck(); });
    } else {
      this.confirmDelete();
    }
  }

  trackById(_: number, b: any) { return b.id; }

  // === Téléphone : filtres en pastilles, statistiques, fiche d'actions ===
  sheet: any = null;
  readonly typeChipOptions = [
    { value: 'VOCAL', label: 'Vocal' },
    { value: 'TEXT', label: 'Texte' },
  ];
  private static readonly STATUT_LABELS: Record<string, string> = { EN_ATTENTE: 'En attente', EN_COURS: 'En cours', RESOLU: 'Résolu' };
  private static readonly URGENCE_LABELS: Record<string, string> = { HAUTE: 'Haute', MOYENNE: 'Moyenne', BASSE: 'Basse' };

  /** Les options viennent du serveur (objets { value, label }) ; on accepte aussi de simples textes. */
  private toChip(o: any) { return typeof o === 'string' ? { value: o, label: o } : { value: o?.value, label: o?.label || o?.value }; }
  get statutChipOptions() { return (this.statuts || []).map((o) => this.toChip(o)); }
  get urgenceChipOptions() { return (this.urgences || []).map((o) => this.toChip(o)); }
  get quartierChipOptions() { return (this.quartiers || []).map((o) => this.toChip(o)); }

  statutLabel(st: string): string {
    const opt = (this.statuts || []).find((o: any) => o?.value === st);
    return opt?.label || AdminbesoinsComponent.STATUT_LABELS[st] || (st || '').replace(/_/g, ' ');
  }
  urgenceLabel(u: string): string {
    const opt = (this.urgences || []).find((o: any) => o?.value === u);
    return opt?.label || AdminbesoinsComponent.URGENCE_LABELS[u] || u || '-';
  }
  statutClass(st: string): string {
    if (st === 'RESOLU') return 'bg-[#e6f3eb] text-[#008d36]';
    if (st === 'EN_COURS') return 'bg-blue-50 text-blue-600';
    if (st === 'EN_ATTENTE') return 'bg-amber-50 text-amber-700';
    return 'bg-gray-100 text-gray-500';
  }
  besoinTitle(b: any): string {
    if (b.titre) return b.titre;
    if (b.vocalUrl) return 'Message vocal du citoyen';
    return b.description || 'Signalement citoyen';
  }

  get mStats() {
    const list = this.besoins || [];
    return {
      haute: list.filter((b: any) => b.urgence === 'HAUTE').length,
      enAttente: list.filter((b: any) => b.statut === 'EN_ATTENTE').length,
      resolus: list.filter((b: any) => b.statut === 'RESOLU').length,
    };
  }

  openSheet(b: any) { this.sheet = b; this.cdr.markForCheck(); }
  closeSheet() { this.sheet = null; this.cdr.markForCheck(); }
  sheetAction(type: string) {
    const b = this.sheet;
    this.closeSheet();
    if (!b) return;
    if (type === 'Traiter') { if (this.rbac.hasPermission('besoins.update')) this.updateStatut(b, 'RESOLU'); }
    else if (type === 'Réouvrir') this.updateStatut(b, 'EN_ATTENTE');
    else if (type === 'Sélectionner') this.toggleSelection(b.id);
    else if (type === 'Supprimer') this.deleteBesoin(b);
  }

  getCardColors(b: any) {
    if (b.vocalUrl) return { border: 'border-l-[#008d36]', bg: 'bg-[#e6f3eb]', text: 'text-[#008d36]' };
    if (b.urgence === 'HAUTE') return { border: 'border-l-red-500', bg: 'bg-red-50', text: 'text-red-500' };
    if (b.categorie === 'Environnement' || b.categorie === 'Santé') return { border: 'border-l-blue-500', bg: 'bg-blue-50', text: 'text-blue-500' };
    return { border: 'border-l-yellow-400', bg: 'bg-yellow-50', text: 'text-yellow-600' };
  }

  getUrgenceBadgeClass(u: string): string {
    const map: any = { 
      'HAUTE': 'bg-red-500 text-white', 
      'MOYENNE': 'bg-orange-100 text-orange-600', 
      'BASSE': 'bg-[#008d36] text-white' 
    };
    return map[u] || 'bg-gray-100 text-gray-500';
  }

  openModal() {
    this.formData = { quartier: '', description: '', categorie: 'Infrastructure', urgence: 'MOYENNE', contact: '' };
    this.showModal = true;
  }

  submitForm() {
    if (!this.formData.quartier || !this.formData.description) {
      this.showAlert('Veuillez remplir le quartier et la description', 'info');
      return;
    }
      this.isLoading = true;
    this.showModal = false;
    this.adminData.createEntity('besoins', {
      quartier: this.formData.quartier,
      description: this.formData.description,
      categorie: this.formData.categorie,
      urgence: this.formData.urgence,
      contact: this.formData.contact,
      statut: 'EN_ATTENTE',
      createdAt: new Date().toISOString()
    }).subscribe(() => {
      this.loadBesoins();
    });
  }
  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

}
