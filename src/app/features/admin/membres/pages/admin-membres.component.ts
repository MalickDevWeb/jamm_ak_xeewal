import { Component, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, forkJoin, takeUntil } from 'rxjs';
import {
  ProfileAdminService,
  ProfileItem,
  AdminUserItem,
  PermissionModuleItem,
} from '../../../../core/services/profile-admin.service';
import { AlertPopupComponent, AlertType } from '../../../../shared/components/alert-popup/alert-popup.component';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { MOBILE_KIT } from '../../../../shared/components/mobile-kit/mobile-kit';

@Component({
  selector: 'app-admin-membres',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, AlertPopupComponent, ConfirmDialogComponent, ...MOBILE_KIT],
  template: `
    <div class="animate-fade-in-up max-w-[1600px] mx-auto pb-12">
      <!-- Alert Popup -->
      <app-alert-popup
        [message]="alertMessage"
        [type]="alertType"
        [visible]="showAlertPopup"
        [actionLink]="alertActionLink"
        [actionLabel]="alertActionLabel"
        [actionIcon]="alertActionIcon"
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

      <!-- ===== Téléphone : présentation de la page Adhérents ===== -->
      <div class="md:hidden">
        <app-m-hero icon="fa-user-shield" title="Équipe & Profils" subtitle="Membres de l'équipe et droits d'accès" [loading]="isLoading" (refresh)="loadAllData()"></app-m-hero>
        <div class="m-stats">
          <app-m-stat icon="fa-solid fa-users" [value]="users.length" label="Membres"></app-m-stat>
          <app-m-stat icon="fa-solid fa-user-check" tone="blue" [value]="activeUsersCount" label="Actifs"></app-m-stat>
          <app-m-stat icon="fa-solid fa-user-slash" tone="red" [value]="users.length - activeUsersCount" label="Inactifs"></app-m-stat>
          <app-m-stat icon="fa-solid fa-id-badge" tone="amber" [value]="profiles.length" label="Profils d'accès"></app-m-stat>
          <app-m-stat icon="fa-solid fa-user-shield" tone="violet" [value]="customProfilesCount" label="Profils personnalisés" [extra]="(profiles.length - customProfilesCount) + ' système'" [wide]="true"></app-m-stat>
        </div>

        <button *ngIf="activeTab === 'users'" (click)="openCreateUserModal()" class="m-cta"><i class="fa-solid fa-user-plus"></i> Nouveau membre</button>
        <button *ngIf="activeTab === 'profiles'" (click)="openCreateProfileModal()" class="m-cta"><i class="fa-solid fa-plus"></i> Nouveau profil</button>

        <div class="grid grid-cols-2 gap-1 p-1 mb-4 bg-white border border-gray-100 rounded-full shadow-[0_2px_10px_rgba(0,0,0,0.03)]" role="tablist">
          <button type="button" role="tab" [attr.aria-selected]="activeTab === 'users'" (click)="activeTab = 'users'"
                  class="py-2.5 rounded-full text-[13px] font-bold flex items-center justify-center gap-2 transition"
                  [ngClass]="activeTab === 'users' ? 'bg-[#022c16] text-white shadow-sm' : 'text-gray-600'">
            <i class="fa-solid fa-users text-xs"></i> Membres
            <span class="text-[11px] px-1.5 rounded-full" [ngClass]="activeTab === 'users' ? 'bg-white/20' : 'bg-gray-100'">{{ users.length }}</span>
          </button>
          <button type="button" role="tab" [attr.aria-selected]="activeTab === 'profiles'" (click)="activeTab = 'profiles'"
                  class="py-2.5 rounded-full text-[13px] font-bold flex items-center justify-center gap-2 transition"
                  [ngClass]="activeTab === 'profiles' ? 'bg-[#022c16] text-white shadow-sm' : 'text-gray-600'">
            <i class="fa-solid fa-id-badge text-xs"></i> Profils
            <span class="text-[11px] px-1.5 rounded-full" [ngClass]="activeTab === 'profiles' ? 'bg-white/20' : 'bg-gray-100'">{{ profiles.length }}</span>
          </button>
        </div>
      </div>

      <!-- Header Section (tablette et ordinateur) -->
      <div class="hidden md:flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
        <div class="flex items-center gap-4">
          <div class="w-14 h-14 rounded-2xl bg-[#e6f3eb] flex items-center justify-center shrink-0">
            <i class="fa-solid fa-user-shield text-[#008d36] text-2xl"></i>
          </div>
          <div>
            <h2 class="text-2xl font-black text-gray-900 tracking-tight">Équipe & Profils d'Accès</h2>
            <p class="text-[13px] text-gray-500 font-medium mt-0.5">
              Gérez les membres de l'organisation et configurez dynamiquement leurs droits d'accès par modules.
            </p>
          </div>
        </div>
        <div class="flex items-center gap-3">
          <button
            *ngIf="activeTab === 'users'"
            (click)="openCreateUserModal()"
            class="px-5 py-2.5 bg-[#022c16] text-white rounded-xl text-sm font-bold shadow-sm hover:bg-[#008d36] transition-all flex items-center gap-2">
            <i class="fa-solid fa-user-plus"></i> Nouveau Membre
          </button>
          <button
            *ngIf="activeTab === 'profiles'"
            (click)="openCreateProfileModal()"
            class="px-5 py-2.5 bg-[#022c16] text-white rounded-xl text-sm font-bold shadow-sm hover:bg-[#008d36] transition-all flex items-center gap-2">
            <i class="fa-solid fa-plus"></i> Nouveau Profil
          </button>
        </div>
      </div>

      <!-- Tab Navigation -->
      <div class="hidden md:flex items-center gap-2 mb-6 border-b border-gray-200">
        <button
          (click)="activeTab = 'users'"
          [class.border-[#022c16]]="activeTab === 'users'"
          [class.text-[#022c16]]="activeTab === 'users'"
          [class.font-bold]="activeTab === 'users'"
          class="px-6 py-3.5 text-sm font-medium border-b-2 border-transparent text-gray-500 hover:text-gray-900 transition-all flex items-center gap-2.5">
          <i class="fa-solid fa-users"></i>
          Membres de l'Équipe
          <span class="px-2 py-0.5 text-xs rounded-full bg-gray-100 text-gray-700 font-semibold">{{ users.length }}</span>
        </button>
        <button
          (click)="activeTab = 'profiles'"
          [class.border-[#022c16]]="activeTab === 'profiles'"
          [class.text-[#022c16]]="activeTab === 'profiles'"
          [class.font-bold]="activeTab === 'profiles'"
          class="px-6 py-3.5 text-sm font-medium border-b-2 border-transparent text-gray-500 hover:text-gray-900 transition-all flex items-center gap-2.5">
          <i class="fa-solid fa-id-badge"></i>
          Profils & Droits modulaires
          <span class="px-2 py-0.5 text-xs rounded-full bg-[#e6f3eb] text-[#008d36] font-semibold">{{ profiles.length }}</span>
        </button>
      </div>

      <!-- ================================================================= -->
      <!-- TAB 1: MEMBRES DE L'ÉQUIPE                                        -->
      <!-- ================================================================= -->
      <div *ngIf="activeTab === 'users'" class="space-y-6">
        <!-- Téléphone : recherche, filtres en pastilles, liste en cartes -->
        <div class="md:hidden -mt-2">
          <app-m-search [value]="searchQuery" (valueChange)="searchQuery = $event; onFilterChange()" placeholder="Rechercher un membre..."></app-m-search>
          <div class="m-chips chip-scroller">
            <app-m-chip [primary]="true" icon="fa-solid fa-circle-half-stroke" label="Tous" allLabel="Tous les statuts" emptyValue="ALL" [options]="userStatusOptions"
              [value]="selectedStatusFilter" (valueChange)="selectedStatusFilter = $event; onFilterChange()"></app-m-chip>
            <app-m-chip icon="fa-solid fa-id-badge" label="Profil" allLabel="Tous les profils" emptyValue="ALL" [options]="profileFilterOptions"
              [value]="selectedProfileFilter" (valueChange)="selectedProfileFilter = $event; onFilterChange()"></app-m-chip>
            <button *ngIf="hasActiveFilters" type="button" (click)="resetFilters()" class="shrink-0 rounded-full flex items-center gap-2 px-3 py-2 text-[13px] font-bold bg-[#e6f3eb] text-[#0b7a35] border border-[#d1e8d9]">
              <i class="fa-solid fa-filter-circle-xmark text-xs"></i> Effacer
            </button>
          </div>

          <div *ngIf="isLoading" class="m-empty"><i class="fa-solid fa-circle-notch fa-spin text-[#008d36] mr-2"></i>Chargement des membres…</div>
          <div *ngIf="!isLoading" class="m-list">
            <app-m-card *ngFor="let u of filteredUsers" [title]="u.name" [letter]="u.name.charAt(0) || 'U'"
              [badge]="u.actif ? 'Actif' : 'Inactif'" [badgeClass]="u.actif ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'" (tap)="openUserSheet(u)">
              <p><i class="fa-regular fa-envelope"></i><span class="truncate">{{ u.email }}</span></p>
              <p *ngIf="u.telephone"><i class="fa-solid fa-phone"></i><span>{{ u.telephone }}</span></p>
              <p><i [ngClass]="u.profile?.isSystem ? 'fa-solid fa-crown text-amber-500' : 'fa-solid fa-shield-halved text-[#008d36]'"></i>
                <span class="truncate font-semibold" [ngClass]="u.profile ? (u.profile.isSystem ? 'text-amber-700' : 'text-[#0b7a35]') : 'text-gray-400 italic font-normal'">{{ u.profile?.name || 'Aucun profil' }}</span></p>
            </app-m-card>
            <div *ngIf="filteredUsers.length === 0" class="m-empty">{{ hasActiveFilters ? 'Aucun membre ne correspond à ces filtres' : 'Aucun membre' }}</div>
          </div>
        </div>

        <!-- Téléphone : fiche d'actions d'un membre -->
        <app-m-sheet [open]="!!mobileSheet" [label]="'Actions pour ' + (mobileSheet?.name || '')" (closed)="closeUserSheet()">
          <ng-container *ngIf="mobileSheet">
            <div class="m-sheet-head">
              <div class="m-sheet-avatar">{{ (mobileSheet.name.charAt(0) || 'U').toUpperCase() }}</div>
              <div class="min-w-0 flex-1">
                <p class="m-sheet-title">{{ mobileSheet.name }}</p>
                <p class="text-[12px] font-semibold" [ngClass]="mobileSheet.profile?.isSystem ? 'text-amber-700' : 'text-[#0b7a35]'">{{ mobileSheet.profile?.name || 'Aucun profil assigné' }}</p>
              </div>
              <span class="text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0" [ngClass]="mobileSheet.actif ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'">{{ mobileSheet.actif ? 'Actif' : 'Inactif' }}</span>
            </div>
            <div class="m-sheet-info">
              <a [href]="'mailto:' + mobileSheet.email" class="font-semibold text-[#0b7a35] min-w-0"><i class="fa-regular fa-envelope"></i><span class="break-all">{{ mobileSheet.email }}</span></a>
              <a *ngIf="mobileSheet.telephone" [href]="'tel:' + mobileSheet.telephone" class="font-semibold text-[#0b7a35]"><i class="fa-solid fa-phone"></i>{{ mobileSheet.telephone }}</a>
              <p><i class="fa-regular fa-calendar"></i>Ajouté le {{ mobileSheet.createdAt | date:'dd/MM/yyyy à HH:mm' }}</p>
            </div>
            <div class="m-actions">
              <button type="button" (click)="sheetAction('toggle')" [ngClass]="mobileSheet.actif ? 'm-btn-amber' : 'm-btn-primary'">
                <i class="fa-solid" [ngClass]="mobileSheet.actif ? 'fa-ban' : 'fa-check'"></i> {{ mobileSheet.actif ? 'Désactiver le compte' : 'Activer le compte' }}
              </button>
              <div class="m-actions-2">
                <button type="button" (click)="sheetAction('edit')" class="m-btn-gray"><i class="fa-solid fa-pen text-sm"></i> Modifier</button>
                <button type="button" (click)="sheetAction('delete')" class="m-btn-danger"><i class="fa-solid fa-trash text-sm"></i> Supprimer</button>
              </div>
            </div>
          </ng-container>
        </app-m-sheet>

        <!-- Search & Filter Bar (tablette et ordinateur) -->
        <div class="hidden bg-white p-5 rounded-2xl border border-gray-100 shadow-sm md:flex flex-col md:flex-row items-center justify-between gap-4">
          <div class="relative w-full md:w-96">
            <i class="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
            <input
              type="text"
              [(ngModel)]="searchQuery"
              (ngModelChange)="onFilterChange()"
              placeholder="Rechercher par nom, email ou téléphone..."
              class="w-full pl-10 pr-4 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008d36]/20 focus:border-[#008d36] transition-all" />
          </div>

          <div class="flex items-center gap-3 w-full md:w-auto">
            <!-- Filter by Profile -->
            <select
              [(ngModel)]="selectedProfileFilter"
              (ngModelChange)="onFilterChange()"
              class="px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008d36]/20 focus:border-[#008d36]">
              <option value="ALL">Tous les profils</option>
              <option *ngFor="let p of profiles" [value]="p.id">{{ p.name }}</option>
            </select>

            <!-- Filter by Status -->
            <select
              [(ngModel)]="selectedStatusFilter"
              (ngModelChange)="onFilterChange()"
              class="px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008d36]/20 focus:border-[#008d36]">
              <option value="ALL">Tous les statuts</option>
              <option value="ACTIVE">Actifs uniquement</option>
              <option value="INACTIVE">Inactifs uniquement</option>
            </select>
          </div>
        </div>

        <!-- Users Table Card (tablette et ordinateur) -->
        <div class="hidden md:block bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-gray-50/80 border-b border-gray-100 text-[12px] uppercase font-bold text-gray-500 tracking-wider">
                  <th class="py-4 px-6">Membre</th>
                  <th class="py-4 px-6">Contact</th>
                  <th class="py-4 px-6">Profil assigné</th>
                  <th class="py-4 px-6">Statut</th>
                  <th class="py-4 px-6">Date & Heure d'ajout</th>
                  <th class="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100 text-sm">
                <tr *ngIf="isLoading" class="text-center py-12">
                  <td colspan="6" class="py-12 text-gray-400">
                    <i class="fa-solid fa-spinner animate-spin text-2xl text-[#008d36] mb-2 block"></i>
                    Chargement des membres...
                  </td>
                </tr>

                <tr *ngIf="!isLoading && filteredUsers.length === 0" class="text-center py-12">
                  <td colspan="6" class="py-12 text-gray-400">
                    <i class="fa-solid fa-users-slash text-3xl mb-2 block text-gray-300"></i>
                    Aucun membre trouvé correspondant à vos critères
                  </td>
                </tr>

                <tr *ngFor="let u of filteredUsers" class="hover:bg-gray-50/70 transition-colors">
                  <!-- Name & Avatar -->
                  <td class="py-4 px-6">
                    <div class="flex items-center gap-3">
                      <div class="w-10 h-10 rounded-full bg-[#022c16] text-white flex items-center justify-center font-bold text-sm shadow-sm">
                        {{ (u.name.charAt(0) || 'U').toUpperCase() }}
                      </div>
                      <div>
                        <p class="font-bold text-gray-900 leading-tight">{{ u.name }}</p>
                        <p class="text-xs text-gray-400 mt-0.5">{{ u.email }}</p>
                      </div>
                    </div>
                  </td>

                  <!-- Contact -->
                  <td class="py-4 px-6 text-gray-600 font-medium">
                    {{ u.telephone || '—' }}
                  </td>

                  <!-- Assigned Profile -->
                  <td class="py-4 px-6">
                    <span
                      *ngIf="u.profile"
                      class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
                      [ngClass]="u.profile.isSystem ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-[#e6f3eb] text-[#008d36] border border-[#008d36]/20'">
                      <i [class]="u.profile.isSystem ? 'fa-solid fa-crown text-amber-600 text-[10px]' : 'fa-solid fa-shield text-[#008d36] text-[10px]'"></i>
                      {{ u.profile.name }}
                    </span>
                    <span *ngIf="!u.profile" class="text-xs text-gray-400 italic">
                      Aucun profil assigné
                    </span>
                  </td>

                  <!-- Status -->
                  <td class="py-4 px-6">
                    <button
                      (click)="toggleUserStatus(u)"
                      class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer transition-all"
                      [ngClass]="u.actif ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-red-50 text-red-700 hover:bg-red-100'">
                      <span class="w-2 h-2 rounded-full" [ngClass]="u.actif ? 'bg-emerald-500' : 'bg-red-500'"></span>
                      {{ u.actif ? 'Actif' : 'Inactif' }}
                    </button>
                  </td>

                  <!-- Date & Heure de création -->
                  <td class="py-4 px-6 whitespace-nowrap">
                    <div class="text-xs font-bold text-gray-900">
                      {{ u.createdAt | date:'dd/MM/yyyy' }}
                    </div>
                    <div class="text-[11px] font-mono text-gray-400 mt-0.5 flex items-center gap-1">
                      <i class="fa-regular fa-clock text-[10px] text-[#008d36]"></i>
                      <span>{{ u.createdAt | date:'HH:mm:ss' }}</span>
                    </div>
                  </td>

                  <!-- Actions -->
                  <td class="py-4 px-6 text-right">
                    <div class="flex items-center justify-end gap-2">
                      <button
                        (click)="openEditUserModal(u)"
                        title="Modifier le membre"
                        class="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors">
                        <i class="fa-solid fa-pen-to-square"></i>
                      </button>
                      <button
                        (click)="confirmDeleteUser(u)"
                        title="Supprimer"
                        class="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                        <i class="fa-solid fa-trash"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- ================================================================= -->
      <!-- TAB 2: PROFILS & DROITS MODULAIRES                                -->
      <!-- ================================================================= -->
      <div *ngIf="activeTab === 'profiles'" class="space-y-6">
        <!-- Téléphone : recherche, filtre, liste en cartes -->
        <div class="md:hidden -mt-2">
          <app-m-search [(value)]="profileSearch" placeholder="Rechercher un profil..."></app-m-search>
          <div class="m-chips chip-scroller">
            <app-m-chip [primary]="true" icon="fa-solid fa-table-cells-large" label="Tous" allLabel="Tous les profils" [options]="profileKindOptions" [(value)]="profileKindFilter"></app-m-chip>
            <button *ngIf="profileSearch || profileKindFilter" type="button" (click)="resetProfileFilters()" class="shrink-0 rounded-full flex items-center gap-2 px-3 py-2 text-[13px] font-bold bg-[#e6f3eb] text-[#0b7a35] border border-[#d1e8d9]">
              <i class="fa-solid fa-filter-circle-xmark text-xs"></i> Effacer
            </button>
          </div>
          <div *ngIf="isLoading" class="m-empty"><i class="fa-solid fa-circle-notch fa-spin text-[#008d36] mr-2"></i>Chargement des profils…</div>
          <div *ngIf="!isLoading" class="m-list">
            <app-m-card *ngFor="let p of filteredProfiles" [title]="p.name" [icon]="p.isSystem ? 'fa-solid fa-crown' : 'fa-solid fa-user-shield'"
              [avatarClass]="p.isSystem ? 'bg-gradient-to-br from-amber-400 to-amber-600' : ''"
              [badge]="p.isSystem ? 'Système' : ''" badgeClass="bg-amber-50 text-amber-700" (tap)="openProfileSheet(p)">
              <p><i class="fa-solid fa-users"></i><span>{{ (p._count?.users || 0) }} membre{{ (p._count?.users || 0) > 1 ? 's' : '' }} rattaché{{ (p._count?.users || 0) > 1 ? 's' : '' }}</span></p>
              <p><i class="fa-solid fa-puzzle-piece"></i><span>{{ isWildcard(p) ? 'Tous les modules' : (p.permissions.length + ' module(s) autorisé(s)') }}</span></p>
              <p *ngIf="p.description"><i class="fa-solid fa-align-left"></i><span class="line-clamp-1">{{ p.description }}</span></p>
            </app-m-card>
            <div *ngIf="filteredProfiles.length === 0" class="m-empty">{{ profiles.length ? 'Aucun profil ne correspond à ces filtres' : 'Aucun profil' }}</div>
          </div>
        </div>

        <!-- Téléphone : fiche d'un profil -->
        <app-m-sheet [open]="!!profileSheet" [label]="'Actions pour ' + (profileSheet?.name || '')" (closed)="closeProfileSheet()">
          <ng-container *ngIf="profileSheet">
            <div class="m-sheet-head">
              <div class="m-sheet-avatar" [ngClass]="profileSheet.isSystem ? '!from-amber-400 !to-amber-600' : ''"><i [class]="profileSheet.isSystem ? 'fa-solid fa-crown' : 'fa-solid fa-user-shield'"></i></div>
              <p class="m-sheet-title flex-1 min-w-0">{{ profileSheet.name }}</p>
              <span *ngIf="profileSheet.isSystem" class="text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0 bg-amber-50 text-amber-700">Système</span>
            </div>
            <div class="m-sheet-info">
              <p class="text-gray-700">{{ profileSheet.description || 'Aucune description spécifique renseignée pour ce profil.' }}</p>
              <p><i class="fa-solid fa-users"></i>{{ (profileSheet._count?.users || 0) }} membre{{ (profileSheet._count?.users || 0) > 1 ? 's' : '' }} rattaché{{ (profileSheet._count?.users || 0) > 1 ? 's' : '' }}</p>
              <p><i class="fa-regular fa-clock"></i>Créé le {{ profileSheet.createdAt | date:'dd/MM/yyyy à HH:mm:ss' }}</p>
            </div>
            <div class="mb-4">
              <p class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                Modules autorisés ({{ isWildcard(profileSheet) ? 'Tous les modules' : profileSheet.permissions.length }}) :
              </p>
              <div *ngIf="isWildcard(profileSheet)" class="flex items-center gap-1.5 text-xs text-amber-700 font-semibold bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-100">
                <i class="fa-solid fa-asterisk text-xs"></i> Accès intégral à toute la plateforme
              </div>
              <div *ngIf="!isWildcard(profileSheet)" class="flex flex-wrap gap-1.5">
                <span *ngFor="let permId of profileSheet.permissions" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-gray-100 text-gray-700 border border-gray-200">
                  <i [class]="getPermissionIcon(permId) + ' text-[10px] text-gray-500'"></i>
                  {{ getPermissionLabel(permId) }}
                </span>
                <span *ngIf="profileSheet.permissions.length === 0" class="text-xs text-gray-400 italic">Aucun module autorisé</span>
              </div>
            </div>
            <div *ngIf="!profileSheet.isSystem" class="m-actions">
              <button type="button" (click)="profileSheetAction('edit')" class="m-btn-primary"><i class="fa-solid fa-sliders"></i> Configurer les droits</button>
              <button type="button" (click)="profileSheetAction('delete')" class="m-btn-danger"><i class="fa-solid fa-trash text-sm"></i> Supprimer le profil</button>
            </div>
          </ng-container>
        </app-m-sheet>

        <!-- Cartes des profils (tablette et ordinateur) -->
        <div class="hidden md:grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
          <div
            *ngFor="let p of profiles"
            class="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between relative group min-w-0">
            
            <div>
              <!-- Top Row -->
              <div class="flex items-start justify-between gap-3 mb-3">
                <div class="flex items-center gap-3">
                  <div
                    class="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                    [ngClass]="p.isSystem ? 'bg-amber-100 text-amber-700' : 'bg-[#e6f3eb] text-[#008d36]'">
                    <i [class]="p.isSystem ? 'fa-solid fa-crown text-xl' : 'fa-solid fa-user-shield text-xl'"></i>
                  </div>
                  <div>
                    <h3 class="font-bold text-gray-900 text-base leading-tight">{{ p.name }}</h3>
                    <p class="text-xs text-gray-400 mt-0.5">
                      {{ (p._count?.users || 0) }} membre{{ (p._count?.users || 0) > 1 ? 's' : '' }} rattaché{{ (p._count?.users || 0) > 1 ? 's' : '' }}
                    </p>
                  </div>
                </div>

                <span
                  *ngIf="p.isSystem"
                  class="px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200 rounded-md">
                  Système
                </span>
              </div>

              <!-- Description -->
              <p class="text-xs text-gray-500 mb-2 min-h-[32px] line-clamp-2">
                {{ p.description || 'Aucune description spécifique renseignée pour ce profil.' }}
              </p>

              <!-- Date & Heure de création du profil -->
              <div class="text-[11px] text-gray-400 font-mono mb-4 flex items-center gap-1.5">
                <i class="fa-regular fa-clock text-[10px] text-[#008d36]"></i>
                <span>Créé le {{ p.createdAt | date:'dd/MM/yyyy à HH:mm:ss' }}</span>
              </div>

              <!-- Modules summary badges -->
              <div class="mb-6">
                <p class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                  Modules autorisés ({{ isWildcard(p) ? 'Tous les modules' : p.permissions.length }}) :
                </p>

                <div *ngIf="isWildcard(p)" class="flex items-center gap-1.5 text-xs text-amber-700 font-semibold bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-100">
                  <i class="fa-solid fa-asterisk text-xs"></i>
                  Accès intégral à toute la plateforme
                </div>

                <div *ngIf="!isWildcard(p)" class="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1 custom-scrollbar">
                  <span
                    *ngFor="let permId of p.permissions"
                    class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-gray-100 text-gray-700 border border-gray-200">
                    <i [class]="getPermissionIcon(permId) + ' text-[10px] text-gray-500'"></i>
                    {{ getPermissionLabel(permId) }}
                  </span>
                  <span *ngIf="p.permissions.length === 0" class="text-xs text-gray-400 italic">
                    Aucun module autorisé
                  </span>
                </div>
              </div>
            </div>

            <!-- Footer Actions -->
            <div class="pt-4 border-t border-gray-100 flex items-center justify-between">
              <button
                *ngIf="!p.isSystem"
                (click)="openEditProfileModal(p)"
                class="px-4 py-2 text-xs font-bold text-[#022c16] bg-[#e6f3eb] hover:bg-[#008d36] hover:text-white rounded-xl transition-all flex items-center gap-1.5">
                <i class="fa-solid fa-sliders"></i>
                Configurer les droits
              </button>

              <button
                *ngIf="!p.isSystem"
                (click)="confirmDeleteProfile(p)"
                title="Supprimer le profil"
                class="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                <i class="fa-solid fa-trash text-sm"></i>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- ================================================================= -->
      <!-- MODAL: CRÉER / MODIFIER UN PROFIL                                 -->
      <!-- ================================================================= -->
      <div *ngIf="showProfileModal" class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-gray-900/50 backdrop-blur-sm animate-fade-in">
        <div class="bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden max-h-[92vh] sm:max-h-[90vh] flex flex-col">
          <!-- Modal Header -->
          <div class="px-6 py-5 bg-[#022c16] text-white flex items-center justify-between">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                <i class="fa-solid fa-sliders text-white text-lg"></i>
              </div>
              <div>
                <h3 class="font-bold text-lg">
                  {{ profileModalTitle }}
                </h3>
                <p class="text-xs text-white/70">
                  Définissez le nom du profil et cochez les modules auxquels il aura accès
                </p>
              </div>
            </div>
            <button (click)="showProfileModal = false" class="text-white/70 hover:text-white text-xl">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>

          <!-- Modal Body -->
          <div class="p-6 overflow-y-auto space-y-6 flex-1 custom-scrollbar">
            <!-- Profile Info -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Nom du Profil <span class="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  [(ngModel)]="profileForm.name"
                  [disabled]="isEditingProfile && !!selectedProfile?.isSystem"
                  placeholder="Ex: Trésorier, Homme de terrain..."
                  class="w-full px-4 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008d36]/20 focus:border-[#008d36]" />
              </div>

              <div>
                <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Description
                </label>
                <input
                  type="text"
                  [(ngModel)]="profileForm.description"
                  placeholder="Ex: Responsable des entrées/sorties financières"
                  class="w-full px-4 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008d36]/20 focus:border-[#008d36]" />
              </div>
            </div>

            <!-- Permissions Selection Header -->
            <div class="flex items-center justify-between pt-4 border-t border-gray-100">
              <div>
                <h4 class="font-bold text-gray-900 text-sm">Modules & Droits Autorisés</h4>
                <p class="text-xs text-gray-500">Cochez les sections visibles dans le menu pour ce profil</p>
              </div>

              <div class="flex items-center gap-2">
                <button
                  type="button"
                  (click)="selectAllPermissions()"
                  class="px-3 py-1.5 text-xs font-semibold text-[#008d36] bg-[#e6f3eb] rounded-lg hover:bg-[#008d36] hover:text-white transition-all">
                  Tout cocher
                </button>
                <button
                  type="button"
                  (click)="unselectAllPermissions()"
                  class="px-3 py-1.5 text-xs font-semibold text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-all">
                  Tout décocher
                </button>
              </div>
            </div>

            <!-- Permissions by Category -->
            <div class="space-y-6">
              <div *ngFor="let cat of permissionCategories" class="space-y-3">
                <h5 class="text-xs font-extrabold text-gray-400 uppercase tracking-wider flex items-center gap-2">
                  <span class="w-2 h-2 rounded-full bg-[#008d36]"></span>
                  {{ cat }}
                </h5>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    *ngFor="let m of getModulesByCategory(cat)"
                    (click)="togglePermission(m.id)"
                    class="p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3 select-none"
                    [ngClass]="isPermissionSelected(m.id) ? 'bg-[#e6f3eb]/40 border-[#008d36] shadow-sm' : 'bg-gray-50/50 border-gray-200 hover:bg-gray-50'">
                    
                    <input
                      type="checkbox"
                      [checked]="isPermissionSelected(m.id)"
                      (click)="$event.stopPropagation(); togglePermission(m.id)"
                      class="mt-1 w-4 h-4 text-[#008d36] rounded border-gray-300 focus:ring-[#008d36]" />

                    <div class="flex-1 min-w-0">
                      <div class="flex items-center gap-2">
                        <i [class]="m.icon + ' text-sm text-[#008d36]'"></i>
                        <span class="font-bold text-sm text-gray-800 truncate">{{ m.label }}</span>
                      </div>
                      <p class="text-xs text-gray-500 mt-0.5 leading-snug">{{ m.description }}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Modal Footer -->
          <div class="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-3">
            <button
              (click)="showProfileModal = false"
              class="px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-all">
              Annuler
            </button>
            <button
              (click)="saveProfile()"
              [disabled]="isSaving"
              class="px-6 py-2.5 text-sm font-bold text-white bg-[#022c16] hover:bg-[#008d36] rounded-xl transition-all shadow-sm flex items-center gap-2">
              <i *ngIf="isSaving" class="fa-solid fa-spinner animate-spin"></i>
              {{ isEditingProfile ? 'Enregistrer les modifications' : 'Créer le Profil' }}
            </button>
          </div>
        </div>
      </div>

      <!-- ================================================================= -->
      <!-- MODAL: CRÉER / MODIFIER UN MEMBRE                                 -->
      <!-- ================================================================= -->
      <div *ngIf="showUserModal" class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-gray-900/50 backdrop-blur-sm animate-fade-in">
        <div class="bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto">
          <!-- Modal Header -->
          <div class="px-6 py-5 bg-[#022c16] text-white flex items-center justify-between">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                <i class="fa-solid fa-user-gear text-white text-lg"></i>
              </div>
              <div>
                <h3 class="font-bold text-lg">
                  {{ isEditingUser ? 'Modifier le Membre' : 'Ajouter un Nouveau Membre' }}
                </h3>
                <p class="text-xs text-white/70">
                  Renseignez ses informations et assignez-lui son profil d'accès
                </p>
              </div>
            </div>
            <button (click)="showUserModal = false" class="text-white/70 hover:text-white text-xl">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>

          <!-- Modal Body -->
          <div class="p-6 space-y-4">
            <!-- Nom complet -->
            <div>
              <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                Nom complet <span class="text-red-500">*</span>
              </label>
              <input
                type="text"
                [(ngModel)]="userForm.name"
                placeholder="Ex: Amadou Diallo"
                class="w-full px-4 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008d36]/20 focus:border-[#008d36]" />
            </div>

            <!-- Email -->
            <div>
              <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                Adresse Email (identifiant de connexion) <span class="text-red-500">*</span>
              </label>
              <input
                type="email"
                [(ngModel)]="userForm.email"
                placeholder="amadou@gmail.com"
                class="w-full px-4 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008d36]/20 focus:border-[#008d36]" />
            </div>

            <!-- Téléphone -->
            <div>
              <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                Numéro de Téléphone
              </label>
              <input
                type="tel"
                [(ngModel)]="userForm.telephone"
                placeholder="+221 77 000 00 00"
                class="w-full px-4 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008d36]/20 focus:border-[#008d36]" />
            </div>

            <!-- Mot de passe -->
            <div>
              <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                Mot de passe {{ isEditingUser ? '(laisser vide pour ne pas modifier)' : '' }}
                <span *ngIf="!isEditingUser" class="text-red-500">*</span>
              </label>
              <input
                type="password"
                [(ngModel)]="userForm.password"
                placeholder="Minimum 6 caractères"
                class="w-full px-4 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008d36]/20 focus:border-[#008d36]" />
            </div>

            <!-- Profil d'accès -->
            <div>
              <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                Profil & Rôle assigné <span class="text-red-500">*</span>
              </label>
              <select
                [(ngModel)]="userForm.profileId"
                class="w-full px-4 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008d36]/20 focus:border-[#008d36]">
                <option value="" disabled>Sélectionner un profil d'accès</option>
                <option *ngFor="let p of profiles" [value]="p.id">
                  {{ p.name }} {{ p.isSystem ? '(Accès Total)' : '' }}
                </option>
              </select>
              <p class="text-[11px] text-gray-400 mt-1">
                L'utilisateur ne pourra accéder et visualiser que les modules cochés dans ce profil.
              </p>
            </div>
          </div>

          <!-- Modal Footer -->
          <div class="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-3">
            <button
              (click)="showUserModal = false"
              class="px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-all">
              Annuler
            </button>
            <button
              (click)="saveUser()"
              [disabled]="isSaving"
              class="px-6 py-2.5 text-sm font-bold text-white bg-[#022c16] hover:bg-[#008d36] rounded-xl transition-all shadow-sm flex items-center gap-2">
              <i *ngIf="isSaving" class="fa-solid fa-spinner animate-spin"></i>
              {{ isEditingUser ? 'Enregistrer' : 'Créer le Membre' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .custom-scrollbar::-webkit-scrollbar {
      width: 6px;
    }
    .custom-scrollbar::-webkit-scrollbar-track {
      background: #f1f5f9;
      border-radius: 4px;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb {
      background: #cbd5e1;
      border-radius: 4px;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb:hover {
      background: #94a3b8;
    }
  `],
})
export class AdminMembresComponent implements OnInit, OnDestroy {
  activeTab: 'users' | 'profiles' = 'users';
  isLoading = false;
  isSaving = false;
  private destroy$ = new Subject<void>();

  // Data
  users: AdminUserItem[] = [];
  filteredUsers: AdminUserItem[] = [];
  profiles: ProfileItem[] = [];
  permissionsCatalog: PermissionModuleItem[] = [];
  permissionCategories: string[] = [];

  // Filters
  searchQuery = '';
  /** Membre dont la fiche d'actions est ouverte (téléphone). */
  mobileSheet: AdminUserItem | null = null;
  selectedProfileFilter = 'ALL';
  selectedStatusFilter = 'ALL';

  // Profile Modal State
  showProfileModal = false;
  isEditingProfile = false;
  selectedProfile: ProfileItem | null = null;

  get profileModalTitle(): string {
    return this.isEditingProfile ? "Modifier le Profil d'Accès" : "Nouveau Profil d'Accès";
  }

  profileForm = {
    name: '',
    description: '',
    permissions: [] as string[],
  };

  // User Modal State
  showUserModal = false;
  isEditingUser = false;
  selectedUser: AdminUserItem | null = null;
  userForm = {
    name: '',
    email: '',
    telephone: '',
    password: '',
    profileId: '',
  };

  // Dialog & Alert Popups
  showAlertPopup = false;
  alertMessage = '';
  alertType: AlertType = 'success';
  alertActionLink?: string;
  alertActionLabel?: string;
  alertActionIcon?: string;

  showConfirmDialog = false;
  confirmTitle = '';
  confirmMessage = '';
  pendingAction: (() => void) | null = null;

  constructor(
    private profileService: ProfileAdminService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.loadAllData();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadAllData() {
    this.isLoading = true;
    this.cdr.markForCheck();

    forkJoin({
      permissions: this.profileService.getPermissions(),
      profiles: this.profileService.getProfiles(),
      users: this.profileService.getUsers(),
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: ({ permissions, profiles, users }) => {
          this.permissionsCatalog = permissions.data || [];
          this.permissionCategories = Array.from(
            new Set(this.permissionsCatalog.map(p => p.category))
          );
          this.profiles = profiles.data || [];
          this.users = users.data || [];
          this.applyFilters();
          this.isLoading = false;
          this.cdr.markForCheck();
        },
        error: err => {
          this.isLoading = false;
          this.triggerAlert('Erreur lors du chargement des données', 'error');
          this.cdr.markForCheck();
        },
      });
  }

  // --- Filters ---
  get activeUsersCount(): number {
    return this.users.filter((u) => u.actif).length;
  }

  get hasActiveFilters(): boolean {
    return !!this.searchQuery.trim() || this.selectedProfileFilter !== 'ALL' || this.selectedStatusFilter !== 'ALL';
  }

  get statusFilterLabel(): string {
    return this.selectedStatusFilter === 'ACTIVE' ? 'Actifs' : this.selectedStatusFilter === 'INACTIVE' ? 'Inactifs' : 'Tous';
  }

  get profileFilterLabel(): string {
    if (this.selectedProfileFilter === 'ALL') return 'Profil';
    return this.profiles.find((p) => p.id === this.selectedProfileFilter)?.name || 'Profil';
  }

  resetFilters() {
    this.searchQuery = '';
    this.selectedProfileFilter = 'ALL';
    this.selectedStatusFilter = 'ALL';
    this.onFilterChange();
  }

  // --- Téléphone : pastilles, fiches ---
  readonly userStatusOptions = [
    { value: 'ACTIVE', label: 'Actifs' },
    { value: 'INACTIVE', label: 'Inactifs' },
  ];
  readonly profileKindOptions = [
    { value: 'SYSTEM', label: 'Système' },
    { value: 'CUSTOM', label: 'Personnalisés' },
  ];
  profileSearch = '';
  profileKindFilter = '';
  /** Profil dont la fiche est ouverte (téléphone). */
  profileSheet: ProfileItem | null = null;

  get profileFilterOptions() {
    return this.profiles.map((p) => ({ value: p.id, label: p.name }));
  }

  get customProfilesCount(): number {
    return this.profiles.filter((p) => !p.isSystem).length;
  }

  get filteredProfiles(): ProfileItem[] {
    const q = this.profileSearch.trim().toLowerCase();
    return this.profiles.filter((p) =>
      (!this.profileKindFilter || (this.profileKindFilter === 'SYSTEM') === !!p.isSystem) &&
      (!q || [p.name, p.description].some((v) => String(v || '').toLowerCase().includes(q))));
  }

  resetProfileFilters() {
    this.profileSearch = '';
    this.profileKindFilter = '';
    this.cdr.markForCheck();
  }

  openUserSheet(u: AdminUserItem) { this.mobileSheet = u; this.cdr.markForCheck(); }
  closeUserSheet() { this.mobileSheet = null; this.cdr.markForCheck(); }
  openProfileSheet(p: ProfileItem) { this.profileSheet = p; this.cdr.markForCheck(); }
  closeProfileSheet() { this.profileSheet = null; this.cdr.markForCheck(); }

  /** Action choisie dans la fiche d'un profil (téléphone). */
  profileSheetAction(action: 'edit' | 'delete') {
    const p = this.profileSheet;
    if (!p) return;
    this.closeProfileSheet();
    if (p.isSystem) return;
    if (action === 'edit') this.openEditProfileModal(p);
    else this.confirmDeleteProfile(p);
  }

  /** Action choisie dans la fiche mobile : la fiche se ferme puis l'action habituelle s'exécute. */
  sheetAction(action: 'toggle' | 'edit' | 'delete') {
    const u = this.mobileSheet;
    if (!u) return;
    this.mobileSheet = null;
    if (action === 'toggle') this.toggleUserStatus(u);
    else if (action === 'edit') this.openEditUserModal(u);
    else this.confirmDeleteUser(u);
  }

  onFilterChange() {
    this.applyFilters();
  }

  applyFilters() {
    let result = [...this.users];

    // Search query
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.trim().toLowerCase();
      result = result.filter(
        u =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.telephone && u.telephone.includes(q))
      );
    }

    // Profile filter
    if (this.selectedProfileFilter !== 'ALL') {
      result = result.filter(u => u.profileId === this.selectedProfileFilter);
    }

    // Status filter
    if (this.selectedStatusFilter === 'ACTIVE') {
      result = result.filter(u => u.actif);
    } else if (this.selectedStatusFilter === 'INACTIVE') {
      result = result.filter(u => !u.actif);
    }

    this.filteredUsers = result;
    this.cdr.markForCheck();
  }

  // --- Profile Helpers ---
  isWildcard(profile: ProfileItem): boolean {
    return profile.permissions.includes('*');
  }

  getModulesByCategory(category: string): PermissionModuleItem[] {
    return this.permissionsCatalog.filter(m => m.category === category);
  }

  getPermissionLabel(permId: string): string {
    const item = this.permissionsCatalog.find(p => p.id === permId);
    if (item?.label) return item.label;
    
    // Fallback: format raw permission string (e.g. "finance.read" -> "Finance Read")
    return permId
      .split('.')
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  getPermissionIcon(permId: string): string {
    const item = this.permissionsCatalog.find(p => p.id === permId);
    return item?.icon || 'fa-solid fa-check';
  }

  isPermissionSelected(permId: string): boolean {
    return (
      this.profileForm.permissions.includes('*') ||
      this.profileForm.permissions.includes(permId)
    );
  }

  togglePermission(permId: string) {
    if (this.profileForm.permissions.includes('*')) {
      // De-wildcard to all except this one
      this.profileForm.permissions = this.permissionsCatalog
        .map(p => p.id)
        .filter(id => id !== permId);
      return;
    }

    const idx = this.profileForm.permissions.indexOf(permId);
    if (idx >= 0) {
      this.profileForm.permissions.splice(idx, 1);
    } else {
      this.profileForm.permissions.push(permId);
    }
  }

  selectAllPermissions() {
    this.profileForm.permissions = this.permissionsCatalog.map(p => p.id);
  }

  unselectAllPermissions() {
    this.profileForm.permissions = [];
  }

  // --- Profile Modal & Actions ---
  openCreateProfileModal() {
    this.isEditingProfile = false;
    this.selectedProfile = null;
    this.profileForm = {
      name: '',
      description: '',
      permissions: ['dashboard'],
    };
    this.showProfileModal = true;
    this.cdr.markForCheck();
  }

  openEditProfileModal(profile: ProfileItem) {
    this.isEditingProfile = true;
    this.selectedProfile = profile;
    this.profileForm = {
      name: profile.name,
      description: profile.description || '',
      permissions: [...profile.permissions],
    };
    this.showProfileModal = true;
    this.cdr.markForCheck();
  }

  saveProfile() {
    if (!this.profileForm.name.trim()) {
      this.triggerAlert('Le nom du profil est requis', 'error');
      return;
    }

    this.isSaving = true;
    this.cdr.markForCheck();

    if (this.isEditingProfile && this.selectedProfile) {
      this.profileService
        .updateProfile(this.selectedProfile.id, this.profileForm)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.isSaving = false;
            this.showProfileModal = false;
            this.triggerAlert('Profil mis à jour avec succès', 'success');
            this.loadAllData();
          },
          error: err => {
            this.isSaving = false;
            this.triggerAlert(err?.error?.message || 'Erreur lors de la mise à jour', 'error');
            this.cdr.markForCheck();
          },
        });
    } else {
      this.profileService
        .createProfile(this.profileForm)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.isSaving = false;
            this.showProfileModal = false;
            this.triggerAlert('Profil créé avec succès', 'success');
            this.loadAllData();
          },
          error: err => {
            this.isSaving = false;
            this.triggerAlert(err?.error?.message || 'Erreur lors de la création', 'error');
            this.cdr.markForCheck();
          },
        });
    }
  }

  confirmDeleteProfile(profile: ProfileItem) {
    this.confirmTitle = 'Supprimer le profil ?';
    this.confirmMessage = `Êtes-vous sûr de vouloir supprimer le profil "${profile.name}" ? Cette action est irréversible.`;
    this.pendingAction = () => {
      this.profileService
        .deleteProfile(profile.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.triggerAlert('Profil supprimé avec succès', 'success');
            this.loadAllData();
          },
          error: err => {
            this.triggerAlert(err?.error?.message || 'Erreur lors de la suppression', 'error');
          },
        });
    };
    this.showConfirmDialog = true;
    this.cdr.markForCheck();
  }

  // --- User Modal & Actions ---
  openCreateUserModal() {
    this.isEditingUser = false;
    this.selectedUser = null;
    this.userForm = {
      name: '',
      email: '',
      telephone: '',
      password: '',
      profileId: this.profiles[0]?.id || '',
    };
    this.showUserModal = true;
    this.cdr.markForCheck();
  }

  openEditUserModal(user: AdminUserItem) {
    this.isEditingUser = true;
    this.selectedUser = user;
    this.userForm = {
      name: user.name,
      email: user.email,
      telephone: user.telephone || '',
      password: '',
      profileId: user.profileId || '',
    };
    this.showUserModal = true;
    this.cdr.markForCheck();
  }

  saveUser() {
    if (!this.userForm.name.trim() || !this.userForm.email.trim()) {
      this.triggerAlert('Le nom et l\'adresse email sont requis', 'error');
      return;
    }

    if (!this.isEditingUser && !this.userForm.password.trim()) {
      this.triggerAlert('Le mot de passe initial est requis', 'error');
      return;
    }

    this.isSaving = true;
    this.cdr.markForCheck();

    if (this.isEditingUser && this.selectedUser) {
      const payload: any = {
        name: this.userForm.name,
        email: this.userForm.email,
        telephone: this.userForm.telephone,
        profileId: this.userForm.profileId || undefined,
      };
      if (this.userForm.password.trim()) {
        payload.password = this.userForm.password.trim();
      }

      this.profileService
        .updateUser(this.selectedUser.id, payload)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.isSaving = false;
            this.showUserModal = false;
            this.triggerAlert('Membre mis à jour avec succès', 'success');
            this.loadAllData();
          },
          error: err => {
            this.isSaving = false;
            this.triggerAlert(err?.error?.message || 'Erreur lors de la mise à jour', 'error');
            this.cdr.markForCheck();
          },
        });
    } else {
      this.profileService
        .createUser({
          name: this.userForm.name,
          email: this.userForm.email,
          telephone: this.userForm.telephone,
          password: this.userForm.password,
          profileId: this.userForm.profileId || undefined,
        })
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.isSaving = false;
            this.showUserModal = false;
            
            let actionLink = undefined;
            if (this.userForm.telephone) {
              const loginUrl = window.location.origin + '/admin/login';
              const msg = `Bonjour ${this.userForm.name.trim()},\n\nVoici vos identifiants pour accéder à la plateforme Jamm Ak Xeewal :\n\n📍 URL : ${loginUrl}\n✉️ Email : ${this.userForm.email.trim()}\n🔑 Mot de passe : ${this.userForm.password.trim()}\n\nMerci de vous connecter.`;
              
              let phone = this.userForm.telephone.replace(/\s+/g, '');
              if (phone.length === 9) {
                phone = '221' + phone;
              } else if (phone.startsWith('+')) {
                phone = phone.substring(1);
              } else if (phone.startsWith('00')) {
                phone = phone.substring(2);
              }
              
              actionLink = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
            }
            
            this.triggerAlert('Membre créé avec succès', 'success', actionLink, 'Envoyer via WhatsApp', 'fa-brands fa-whatsapp');
            this.loadAllData();
          },
          error: err => {
            this.isSaving = false;
            this.triggerAlert(err?.error?.message || 'Erreur lors de la création', 'error');
            this.cdr.markForCheck();
          },
        });
    }
  }

  toggleUserStatus(user: AdminUserItem) {
    const newStatus = !user.actif;
    this.profileService
      .updateUser(user.id, { actif: newStatus })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          user.actif = newStatus;
          this.triggerAlert(`Compte ${newStatus ? 'activé' : 'désactivé'}`, 'success');
          this.cdr.markForCheck();
        },
        error: err => {
          this.triggerAlert(err?.error?.message || 'Erreur de mise à jour', 'error');
        },
      });
  }

  confirmDeleteUser(user: AdminUserItem) {
    this.confirmTitle = 'Supprimer le membre ?';
    this.confirmMessage = `Êtes-vous sûr de vouloir supprimer le compte de ${user.name} (${user.email}) ?`;
    this.pendingAction = () => {
      this.profileService
        .deleteUser(user.id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.triggerAlert('Membre supprimé avec succès', 'success');
            this.loadAllData();
          },
          error: err => {
            this.triggerAlert(err?.error?.message || 'Erreur lors de la suppression', 'error');
          },
        });
    };
    this.showConfirmDialog = true;
    this.cdr.markForCheck();
  }

  onConfirmAction() {
    this.showConfirmDialog = false;
    if (this.pendingAction) {
      this.pendingAction();
      this.pendingAction = null;
    }
  }

  triggerAlert(message: string, type: AlertType = 'success', actionLink?: string, actionLabel?: string, actionIcon?: string) {
    this.alertMessage = message;
    this.alertType = type;
    this.alertActionLink = actionLink;
    this.alertActionLabel = actionLabel;
    this.alertActionIcon = actionIcon;
    this.showAlertPopup = true;
    this.cdr.markForCheck();
  }

  formatDate(dateStr?: string): string {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  }
}
