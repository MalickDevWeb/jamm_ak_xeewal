import { Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminDataService } from '../../../../core/services/admin-data.service';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { AlertPopupComponent, AlertType } from '../../../../shared/components/alert-popup/alert-popup.component';
import { MOBILE_KIT } from '../../../../shared/components/mobile-kit/mobile-kit';
import { validateSenegalPhone, normalizeSenegalPhone, validatePassword, requireText } from '../../../../core/utils/validation.utils';

interface SuperAdminTerrain {
  id: string;
  prenom: string;
  nom: string;
  telephone: string;
  actif: boolean;
  createdAt: string;
}

@Component({
  selector: 'app-admin-agents-terrain',
  standalone: true,
  imports: [CommonModule, FormsModule, ConfirmDialogComponent, AlertPopupComponent, ...MOBILE_KIT],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <!-- Alert Popup -->
      <app-alert-popup
        [message]="alertMessage"
        [type]="alertType"
        [visible]="showAlert"
        (close)="showAlert = false">
      </app-alert-popup>

      <!-- Confirm Dialog -->
      <app-confirm-dialog
        [title]="confirmTitle"
        [message]="confirmMessage"
        [visible]="showConfirmDialog"
        (confirm)="onConfirmDelete()"
        (cancel)="showConfirmDialog = false">
      </app-confirm-dialog>

      <!-- ===== Téléphone : présentation de la page Adhérents ===== -->
      <div class="md:hidden">
        <app-m-hero icon="fa-user-tie" title="Admins Terrain" subtitle="Les Super Administrateurs qui gèrent les agents de terrain" [loading]="isLoading" (refresh)="refreshAdmins()"></app-m-hero>
        <div class="m-stats">
          <app-m-stat icon="fa-solid fa-user-tie" [value]="admins.length" label="Total admins"></app-m-stat>
          <app-m-stat icon="fa-solid fa-toggle-on" tone="blue" [value]="activeCount" label="Actifs"></app-m-stat>
          <app-m-stat icon="fa-solid fa-toggle-off" tone="red" [value]="admins.length - activeCount" label="Désactivés"></app-m-stat>
          <app-m-stat icon="fa-regular fa-calendar" tone="violet" [value]="createdThisMonth" label="Créés ce mois"></app-m-stat>
        </div>
        <button (click)="showCreateModal = true" class="m-cta"><i class="fa-solid fa-user-plus"></i> Créer un Admin</button>
        <app-m-search [(value)]="searchTerm" placeholder="Rechercher un admin..."></app-m-search>
        <div class="m-chips chip-scroller">
          <app-m-chip [primary]="true" icon="fa-solid fa-table-cells-large" label="Tous" allLabel="Tous les statuts" [options]="statutOptions" [(value)]="filterStatut"></app-m-chip>
          <button *ngIf="searchTerm || filterStatut" (click)="resetFilters()" class="shrink-0 rounded-full flex items-center gap-2 px-3 py-2 text-[13px] font-bold bg-[#e6f3eb] text-[#0b7a35] border border-[#d1e8d9]">
            <i class="fa-solid fa-filter-circle-xmark text-xs"></i> Effacer
          </button>
        </div>

        <div *ngIf="isLoading" class="m-empty"><i class="fa-solid fa-circle-notch fa-spin mr-2"></i>Chargement...</div>
        <div *ngIf="!isLoading" class="m-list">
          <app-m-card *ngFor="let admin of filteredAdmins; trackBy: trackByAdmin" [title]="admin.prenom + ' ' + admin.nom" [letter]="(admin.prenom || '?')[0]"
            [avatarClass]="admin.actif ? '' : 'bg-gray-300'"
            [badge]="admin.actif ? 'Actif' : 'Désactivé'" [badgeClass]="admin.actif ? 'bg-[#e6f3eb] text-[#0b7a35]' : 'bg-red-50 text-red-600'" (tap)="openSheet(admin)">
            <p><i class="fa-solid fa-phone"></i><span>{{ admin.telephone }}</span></p>
            <p><i class="fa-regular fa-calendar"></i><span>Créé le {{ admin.createdAt | date:'dd/MM/yyyy' }}</span></p>
          </app-m-card>
          <div *ngIf="admins.length === 0" class="m-empty">Aucun admin terrain créé.<br>Créez votre premier admin pour commencer.</div>
          <div *ngIf="admins.length > 0 && filteredAdmins.length === 0" class="m-empty">Aucun admin ne correspond à ces filtres</div>
        </div>

        <!-- Fiche d'actions : téléphone -->
        <app-m-sheet [open]="!!sheet" [label]="'Actions pour ' + (sheet ? sheet.prenom + ' ' + sheet.nom : '')" (closed)="closeSheet()">
          <ng-container *ngIf="sheet">
            <div class="m-sheet-head">
              <div class="m-sheet-avatar" [ngClass]="sheet.actif ? '' : '!bg-none bg-gray-300'">{{ sheet.prenom[0] }}{{ sheet.nom[0] }}</div>
              <p class="m-sheet-title flex-1 min-w-0">{{ sheet.prenom }} {{ sheet.nom }}</p>
              <span class="text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0" [ngClass]="sheet.actif ? 'bg-[#e6f3eb] text-[#0b7a35]' : 'bg-red-50 text-red-600'">{{ sheet.actif ? 'Actif' : 'Désactivé' }}</span>
            </div>
            <div class="m-sheet-info">
              <p><i class="fa-solid fa-phone"></i>{{ sheet.telephone }}</p>
              <p><i class="fa-regular fa-calendar"></i>Créé le {{ sheet.createdAt | date:'dd/MM/yyyy' }}</p>
            </div>
            <div class="m-actions">
              <button (click)="sheetAction('toggle')" [ngClass]="sheet.actif ? 'm-btn-amber' : 'm-btn-primary'">
                <i [class]="sheet.actif ? 'fa-solid fa-toggle-off' : 'fa-solid fa-toggle-on'"></i> {{ sheet.actif ? 'Désactiver' : 'Activer' }}
              </button>
              <button (click)="sheetAction('delete')" class="m-btn-danger"><i class="fa-solid fa-trash text-sm"></i> Supprimer</button>
            </div>
          </ng-container>
        </app-m-sheet>
      </div>

      <!-- Header (tablette et ordinateur) -->
      <div class="hidden md:flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
        <div class="flex items-center gap-4 min-w-0">
          <div class="w-14 h-14 rounded-2xl bg-[#e6f3eb] flex items-center justify-center shrink-0">
            <i class="fa-solid fa-user-tie text-[#008d36] text-2xl"></i>
          </div>
          <div class="min-w-0">
            <h1 class="text-2xl font-black text-gray-900 tracking-tight">Admins Terrain</h1>
            <p class="text-[13px] text-gray-500 font-medium mt-0.5">Gérez les Super Administrateurs qui gèrent les agents de terrain.</p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <button (click)="refreshAdmins()" class="flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-200 text-[#022c16] text-sm font-bold rounded-xl hover:bg-gray-50 transition-colors shadow-sm">
            <i [class]="isLoading ? 'fa-solid fa-circle-notch fa-spin text-[#008d36]' : 'fa-solid fa-rotate text-[#008d36]'"></i> Actualiser
          </button>
          <button (click)="showCreateModal = true"
                  class="px-5 py-2.5 bg-[#022c16] text-white rounded-xl text-sm font-bold shadow-sm hover:bg-[#008d36] transition-colors flex items-center gap-2">
            <i class="fa-solid fa-user-plus"></i>
            Créer un Admin
          </button>
        </div>
      </div>

      <!-- Stats -->
      <!-- Stats -->
      <div class="hidden md:grid grid-cols-2 gap-4">
        <div class="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
          <p class="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Total admins</p>
          <p class="text-2xl font-black text-gray-900">{{ admins.length }}</p>
        </div>
        <div class="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
          <p class="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Actifs</p>
          <p class="text-2xl font-black text-green-600">{{ activeCount }}</p>
        </div>
      </div>

      <!-- Agents List (tablette et ordinateur) -->
      <div class="hidden md:block bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div class="px-5 py-4 border-b border-gray-50 bg-gray-50/50">
          <p class="text-sm font-bold text-gray-700">Liste des admins ({{ admins.length }})</p>
        </div>

        <!-- Empty State -->
        <div *ngIf="admins.length === 0 && !isLoading" class="px-5 py-16 text-center">
          <div class="w-16 h-16 mx-auto mb-4 bg-gray-50 rounded-2xl flex items-center justify-center">
            <i class="fa-solid fa-user-tie text-3xl text-gray-300"></i>
          </div>
          <p class="text-gray-500 font-medium text-sm">Aucun admin terrain créé.</p>
          <p class="text-gray-400 text-xs mt-1">Créez votre premier admin pour commencer.</p>
        </div>

        <!-- Loading -->
        <div *ngIf="isLoading" class="px-5 py-16 text-center">
          <i class="fa-solid fa-circle-notch fa-spin text-2xl text-gray-300 mb-3"></i>
          <p class="text-gray-400 text-sm">Chargement...</p>
        </div>

        <!-- Admin Cards -->
        <div *ngIf="!isLoading && admins.length > 0" class="divide-y divide-gray-50">
          <div *ngFor="let admin of admins; trackBy: trackByAdmin" 
               class="px-5 py-4 flex items-center gap-4 hover:bg-gray-50/50 transition-colors">
            <!-- Avatar -->
            <div class="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-sm"
                 [ngClass]="admin.actif ? 'bg-gradient-to-br from-[#022c16] to-[#034a28]' : 'bg-gray-300'">
              {{ admin.prenom[0] }}{{ admin.nom[0] }}
            </div>

            <!-- Info -->
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 mb-0.5">
                <p class="font-bold text-gray-900 text-sm truncate">{{ admin.prenom }} {{ admin.nom }}</p>
                <span *ngIf="!admin.actif" class="text-[10px] font-bold bg-red-100 text-red-600 px-2 py-0.5 rounded-full uppercase">Désactivé</span>
              </div>
              <p class="text-xs text-gray-400 truncate">{{ admin.telephone }}</p>
              <p class="text-xs text-gray-400 mt-0.5">Créé le {{ admin.createdAt | date:'dd/MM/yyyy' }}</p>
            </div>

            <!-- Actions -->
            <div class="flex items-center gap-2 shrink-0">
              <button (click)="toggleAdmin(admin)" 
                      [title]="admin.actif ? 'Désactiver' : 'Activer'"
                      class="w-9 h-9 rounded-lg flex items-center justify-center transition-all"
                      [ngClass]="admin.actif ? 'bg-green-50 text-green-600 hover:bg-green-100' : 'bg-gray-100 text-gray-400 hover:bg-gray-200'">
                <i [class]="admin.actif ? 'fa-solid fa-toggle-on text-lg' : 'fa-solid fa-toggle-off text-lg'"></i>
              </button>
              <button (click)="deleteAdmin(admin)" title="Supprimer"
                      class="w-9 h-9 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 flex items-center justify-center transition-all">
                <i class="fa-solid fa-trash text-xs"></i>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ===== CREATE MODAL ===== -->
    <div *ngIf="showCreateModal" class="fixed inset-0 z-50 flex items-center justify-center p-4" (click)="showCreateModal = false">
      <div class="absolute inset-0 bg-gray-900/50 backdrop-blur-sm"></div>
      <div class="relative bg-white rounded-3xl shadow-2xl w-full max-w-md p-8" (click)="$event.stopPropagation()">
        <button (click)="showCreateModal = false" class="absolute top-4 right-4 w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors">
          <i class="fa-solid fa-xmark"></i>
        </button>

        <div class="flex items-center gap-3 mb-6">
          <div class="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center">
            <i class="fa-solid fa-user-plus text-amber-500 text-xl"></i>
          </div>
          <div>
            <h3 class="text-lg font-bold text-gray-900">Nouvel admin terrain</h3>
            <p class="text-xs text-gray-500">Créez un accès pour un Super Admin de terrain.</p>
          </div>
        </div>

        <form (submit)="onCreateAgent($event)" class="space-y-4">
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-sm font-bold text-gray-700 mb-1">Prénom *</label>
              <input type="text" [(ngModel)]="newAdmin.prenom" name="prenom" required
                     class="w-full border border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#022c16]/20 focus:border-[#022c16] transition-all"
                     placeholder="Prénom" />
            </div>
            <div>
              <label class="block text-sm font-bold text-gray-700 mb-1">Nom *</label>
              <input type="text" [(ngModel)]="newAdmin.nom" name="nom" required
                     class="w-full border border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#022c16]/20 focus:border-[#022c16] transition-all"
                     placeholder="Nom" />
            </div>
          </div>
          <div>
            <label class="block text-sm font-bold text-gray-700 mb-1">Téléphone *</label>
            <input type="tel" [(ngModel)]="newAdmin.telephone" name="telephone" required
                   class="w-full border border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#022c16]/20 focus:border-[#022c16] transition-all font-bold"
                   placeholder="77 123 45 67" />
          </div>
          <div>
            <label class="block text-sm font-bold text-gray-700 mb-1">Mot de passe *</label>
            <div class="relative">
              <input [type]="showNewPassword ? 'text' : 'password'" [(ngModel)]="newAdmin.password" name="password" required minlength="6"
                     class="w-full border border-gray-200 rounded-xl p-3 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-[#022c16]/20 focus:border-[#022c16] transition-all"
                     placeholder="Minimum 6 caractères" />
              <button type="button" (click)="showNewPassword = !showNewPassword"
                      class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <i [class]="showNewPassword ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'"></i>
              </button>
            </div>
          </div>

          <!-- Create Error -->
          <div *ngIf="createError" class="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl">
            <i class="fa-solid fa-circle-exclamation text-red-500 text-sm"></i>
            <span class="text-sm text-red-600">{{ createError }}</span>
          </div>

          <button type="submit" [disabled]="isCreating"
                  class="w-full py-3 bg-[#022c16] text-white font-bold rounded-xl hover:bg-[#034a28] transition-all disabled:opacity-50 flex items-center justify-center gap-2 text-sm shadow-md">
            <i *ngIf="isCreating" class="fa-solid fa-circle-notch fa-spin"></i>
            <span>{{ isCreating ? 'Création...' : 'Créer l\\'admin' }}</span>
          </button>
        </form>
      </div>
    </div>
  `
})
export class AdminAgentsTerrainComponent implements OnInit {
  admins: SuperAdminTerrain[] = [];
  isLoading = true;

  showCreateModal = false;
  newAdmin = { prenom: '', nom: '', telephone: '', password: '' };
  isCreating = false;
  createError = '';
  showNewPassword = false;

  // Alert
  alertMessage = '';
  alertType: AlertType = 'success';
  showAlert = false;

  // Confirm Dialog
  showConfirmDialog = false;
  confirmTitle = '';
  confirmMessage = '';
  adminToDelete: SuperAdminTerrain | null = null;

  constructor(
    private adminData: AdminDataService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.loadAdmins();
  }

  get activeCount(): number {
    return this.admins.filter(a => a.actif).length;
  }

  // === Téléphone : recherche, filtre, statistiques, fiche d'actions ===
  searchTerm = '';
  filterStatut = '';
  sheet: SuperAdminTerrain | null = null;
  readonly statutOptions = [
    { value: 'actif', label: 'Actifs' },
    { value: 'inactif', label: 'Désactivés' },
  ];

  get createdThisMonth(): number {
    const now = new Date();
    return this.admins.filter(a => {
      const d = a.createdAt ? new Date(a.createdAt) : null;
      return !!d && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    }).length;
  }

  get filteredAdmins(): SuperAdminTerrain[] {
    const q = this.searchTerm.trim().toLowerCase();
    return this.admins.filter(a =>
      (!this.filterStatut || (this.filterStatut === 'actif') === !!a.actif) &&
      (!q || [a.prenom, a.nom, `${a.prenom} ${a.nom}`, a.telephone].some(v => String(v || '').toLowerCase().includes(q))));
  }

  resetFilters() { this.searchTerm = ''; this.filterStatut = ''; this.cdr.markForCheck(); }
  openSheet(admin: SuperAdminTerrain) { this.sheet = admin; this.cdr.markForCheck(); }
  closeSheet() { this.sheet = null; this.cdr.markForCheck(); }
  sheetAction(type: 'toggle' | 'delete') {
    const admin = this.sheet;
    this.closeSheet();
    if (!admin) return;
    if (type === 'toggle') this.toggleAdmin(admin);
    else this.deleteAdmin(admin);
  }

  refreshAdmins() {
    this.adminData.invalidate('super-admin-terrain');
    this.loadAdmins();
  }

  trackByAdmin(index: number, admin: SuperAdminTerrain): string {
    return admin.id;
  }

  loadAdmins() {
    this.isLoading = true;
    this.adminData.getSuperAdminTerrain().subscribe({
      next: (res: any) => {
        this.admins = res.data || [];
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  onCreateAgent(event: Event) {
    event.preventDefault();
    this.createError = '';

    // 1. Validation des champs texte obligatoires
    const prenomErr = requireText(this.newAdmin.prenom, 'Le prénom');
    if (prenomErr) { this.createError = prenomErr; this.cdr.markForCheck(); return; }
    const nomErr = requireText(this.newAdmin.nom, 'Le nom');
    if (nomErr) { this.createError = nomErr; this.cdr.markForCheck(); return; }

    // 2. Validation du téléphone (format sénégalais)
    const phoneCheck = validateSenegalPhone(this.newAdmin.telephone);
    if (!phoneCheck.valid) {
      this.createError = phoneCheck.message || 'Numéro de téléphone invalide.';
      this.cdr.markForCheck();
      return;
    }

    // 3. Validation du mot de passe
    const pwdCheck = validatePassword(this.newAdmin.password);
    if (pwdCheck) {
      this.createError = pwdCheck;
      this.cdr.markForCheck();
      return;
    }

    this.isCreating = true;

    // Normaliser le téléphone avant envoi
    const payload = {
      ...this.newAdmin,
      telephone: normalizeSenegalPhone(this.newAdmin.telephone) || this.newAdmin.telephone
    };

    this.adminData.createEntity('super-admin-terrain', payload).subscribe({
      next: (res: any) => {
        this.isCreating = false;
        if (res.success) {
          this.admins.unshift(res.data);
          // Ouvrir WhatsApp directement avec les identifiants
          const whatsappUrl = this.getWhatsappShareLink();
          window.open(whatsappUrl, '_blank');
          // Fermer le modal et réinitialiser
          this.closeModal();
          this.triggerAlert('Admin créé — identifiants envoyés via WhatsApp ✓', 'success');
        } else {
          this.createError = res.message || 'Erreur lors de la création.';
        }
        this.cdr.markForCheck();
      },
      error: (err: any) => {
        this.isCreating = false;
        this.createError = err.error?.message || 'Erreur lors de la création.';
        this.cdr.markForCheck();
      }
    });
  }

  closeModal() {
    this.showCreateModal = false;
    this.newAdmin = { prenom: '', nom: '', telephone: '', password: '' };
    this.createError = '';
    this.cdr.markForCheck();
  }

  getWhatsappShareLink(): string {
    const loginUrl = window.location.origin + '/super_admin_terrain/login';
    const normalizedPhone = normalizeSenegalPhone(this.newAdmin.telephone) || this.newAdmin.telephone;
    const message = `Bonjour ${this.newAdmin.prenom},\n\nVoici vos accès pour l'application JÀMM AK XÉEWAL (Super Admin Terrain):\n\nLien: ${loginUrl}\nTéléphone: ${normalizedPhone}\nMot de passe: ${this.newAdmin.password}\n\nBon courage !`;
    return `https://wa.me/${normalizedPhone.replace('+', '')}?text=${encodeURIComponent(message)}`;
  }

  toggleAdmin(admin: SuperAdminTerrain) {
    this.adminData.updateEntity('super-admin-terrain', admin.id, { actif: !admin.actif }).subscribe({
      next: (res: any) => {
        if (res.success) {
          admin.actif = res.data.actif;
          this.cdr.markForCheck();
        }
      }
    });
  }

  deleteAdmin(admin: SuperAdminTerrain) {
    this.adminToDelete = admin;
    this.confirmTitle = 'Supprimer l\'admin';
    this.confirmMessage = `Êtes-vous sûr de vouloir supprimer ${admin.prenom} ${admin.nom} ? Cette action est irréversible.`;
    this.showConfirmDialog = true;
    this.cdr.markForCheck();
  }

  onConfirmDelete() {
    this.showConfirmDialog = false;
    if (!this.adminToDelete) return;
    this.adminData.deleteEntity('super-admin-terrain', this.adminToDelete.id).subscribe({
      next: () => {
        this.admins = this.admins.filter(a => a.id !== this.adminToDelete!.id);
        this.adminToDelete = null;
        this.triggerAlert('Admin supprimé avec succès', 'success');
      },
      error: () => {
        this.adminToDelete = null;
        this.triggerAlert('Erreur lors de la suppression', 'error');
      }
    });
  }

  triggerAlert(message: string, type: AlertType) {
    this.alertMessage = message;
    this.alertType = type;
    this.showAlert = true;
    this.cdr.markForCheck();
    setTimeout(() => { this.showAlert = false; this.cdr.markForCheck(); }, 3000);
  }
}
