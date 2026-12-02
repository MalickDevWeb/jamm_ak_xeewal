import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, ChangeDetectionStrategy, ChangeDetectorRef, HostListener } from '@angular/core';
import { Router, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { RbacService } from '../../core/services/rbac.service';
import { AdminDataService } from '../../core/services/admin-data.service';
import { Subject, forkJoin, takeUntil, finalize } from 'rxjs';
import { BackgroundSavesPanelComponent } from '../../shared/components/background-saves-panel/background-saves-panel.component';

interface AdminNotification {
  id: string;
  title: string;
  detail: string;
  icon: string;
  color: string;
  route: string;
  createdAt: string;
}

interface NavItem {
  path: string;
  label: string;
  icon: string;
  badge?: number;
  permission?: string;
  category?: string;
}

@Component({
  selector: 'app-admin-dashboard-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, BackgroundSavesPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-[#f8fafc] flex font-sans">
      <!-- Sidebar - Desktop -->
      <aside class="hidden lg:flex lg:flex-col lg:w-[260px] lg:fixed lg:inset-y-0 bg-white border-r border-gray-100 z-30 shadow-[4px_0_24px_rgba(0,0,0,0.02)]">
        <!-- Logo Header -->
        <div class="h-20 flex items-center px-6 bg-[#022c16]">
          <div class="flex items-center gap-3">
            <img src="assets/icons/icon-72x72.png" alt="Logo" class="w-10 h-10 object-contain" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex'" />
            <div class="w-10 h-10 rounded-xl bg-white/20 hidden items-center justify-center shrink-0">
              <i class="fa-solid fa-shield text-white text-lg"></i>
            </div>
            <div>
              <h1 class="font-black text-white text-sm tracking-wide">JÀMM AK XÉEWAL</h1>
              <p class="text-[10px] text-white/60 uppercase tracking-widest font-medium mt-0.5">Administration</p>
            </div>
          </div>
        </div>
        
        <!-- Navigation -->
        <nav class="flex-1 px-4 py-6 overflow-y-auto custom-scrollbar">
          <ng-container *ngFor="let group of groupedNavItems">
            <div *ngIf="group.title" class="px-2 mt-6 mb-2">
              <span class="text-[10px] font-black text-gray-400 uppercase tracking-widest">{{ group.title }}</span>
            </div>
            <div class="space-y-1.5">
              <a *ngFor="let item of group.items; trackBy: trackByPath"
                 [routerLink]="item.path"
                 routerLinkActive="bg-[#e6f3eb] text-[#022c16] font-bold"
                 [routerLinkActiveOptions]="{exact: item.path === '/admin/dashboard'}"
                 class="flex items-center gap-3.5 px-4 py-3 rounded-xl text-[14px] font-medium text-gray-500 hover:bg-gray-50 hover:text-gray-900 transition-all group">
                <i [class]="item.icon + ' w-5 text-center text-lg'" 
                   [routerLinkActive]="'text-[#022c16]'" 
                   class="text-gray-400 group-hover:text-gray-600 transition-colors"></i>
                <span class="flex-1">{{ item.label }}</span>
                <span *ngIf="item.badge" class="px-2 py-0.5 text-[11px] font-bold bg-[#e6f3eb] text-[#022c16] rounded-full">{{ item.badge }}</span>
              </a>
            </div>
          </ng-container>
        </nav>
        
        <!-- Logout -->
        <div class="p-4 border-t border-gray-100">
          <button (click)="logout()" class="flex items-center gap-3.5 w-full px-4 py-3 rounded-xl text-[14px] font-medium text-gray-500 hover:bg-red-50 hover:text-red-600 transition-all">
            <i class="fa-solid fa-right-from-bracket w-5 text-center text-lg text-gray-400"></i>
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      <!-- Mobile Header -->
      <div class="lg:hidden fixed top-0 left-0 right-0 h-16 bg-white border-b border-gray-100 z-40 flex items-center justify-between px-3 shadow-sm">
        <div class="flex items-center gap-2 min-w-0">
          <button (click)="mobileMenuOpen = !mobileMenuOpen" aria-label="Ouvrir le menu" class="p-2 rounded-lg hover:bg-gray-50 transition-colors text-gray-700">
            <i class="fa-solid fa-bars text-lg"></i>
          </button>
          <div class="w-10 h-10 rounded-xl bg-[#022c16] p-1 flex items-center justify-center shrink-0">
            <img src="assets/icons/icon-72x72.png" alt="Logo Jàmm ak Xéewal" class="w-full h-full object-contain" onerror="this.style.display='none'; this.nextElementSibling.style.display='block'" />
            <i class="fa-solid fa-shield text-white text-sm hidden"></i>
          </div>
          <div class="min-w-0 leading-tight">
            <p class="font-black text-[#022c16] text-[13px] tracking-wide truncate">JÀMM AK XÉEWAL</p>
            <p class="text-[9px] text-[#008d36] uppercase tracking-[0.2em] font-semibold">Administration</p>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button (click)="toggleNotifications($event)" aria-label="Notifications" class="relative p-2 rounded-lg hover:bg-gray-50 transition-colors text-gray-600">
            <i class="fa-regular fa-bell text-lg"></i>
            <span *ngIf="unreadCount > 0" class="absolute top-1 right-0.5 min-w-4 h-4 px-0.5 text-[9px] font-bold bg-red-500 text-white rounded-full flex items-center justify-center">{{ unreadCount > 9 ? '9+' : unreadCount }}</span>
          </button>
          <div class="w-9 h-9 rounded-full bg-[#022c16] text-white flex items-center justify-center font-bold text-sm" [title]="userName">{{ userInitial }}</div>
        </div>
      </div>

      <!-- Notifications (téléphone) -->
      <div *ngIf="notificationsOpen" class="lg:hidden fixed top-16 left-2 right-2 z-50 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden" (click)="$event.stopPropagation()">
        <div class="px-4 py-3 border-b border-gray-50 flex items-center justify-between bg-gray-50/50">
          <span class="font-bold text-sm text-gray-800">Notifications</span>
          <div class="flex items-center gap-3">
            <button *ngIf="notifications.length > 0" (click)="markAllNotificationsRead()" class="text-xs text-[#022c16] font-semibold">Tout marquer lu</button>
            <button (click)="toggleNotifications($event)" aria-label="Fermer" class="w-7 h-7 rounded-full hover:bg-gray-100 text-gray-500"><i class="fa-solid fa-xmark"></i></button>
          </div>
        </div>
        <div class="max-h-[60vh] overflow-y-auto">
          <div *ngIf="notifications.length === 0" class="px-4 py-8 text-center text-sm text-gray-500">
            <i class="fa-regular fa-bell-slash text-xl text-gray-400 mb-2 block"></i>Aucune notification
          </div>
          <button *ngFor="let n of notifications.slice(0, 10); trackBy: trackByNotificationId" (click)="openNotification(n)"
                  class="w-full px-4 py-3 flex items-start gap-3 hover:bg-gray-50 text-left border-b border-gray-50 last:border-0">
            <div class="w-9 h-9 rounded-full flex items-center justify-center shrink-0" [class]="'bg-' + n.color + '-100 text-' + n.color + '-600'">
              <i [class]="n.icon + ' text-sm'"></i>
            </div>
            <div class="flex-1 min-w-0">
              <p class="text-sm font-semibold text-gray-800 truncate">{{ n.title }}</p>
              <p class="text-[13px] text-gray-500 truncate mt-0.5">{{ n.detail }}</p>
              <p class="text-[11px] text-gray-400 mt-1">{{ notificationTime(n.createdAt) }}</p>
            </div>
          </button>
        </div>
      </div>

      <!-- Mobile Menu Overlay -->
      <div *ngIf="mobileMenuOpen" class="lg:hidden fixed inset-0 z-[100]" (click)="mobileMenuOpen = false">
        <div class="absolute inset-0 bg-gray-900/40 backdrop-blur-sm"></div>
        <aside class="absolute left-0 top-0 bottom-0 w-[260px] bg-white shadow-2xl flex flex-col" (click)="$event.stopPropagation()">
          <div class="h-20 flex items-center px-6 bg-[#022c16]">
            <div class="flex items-center gap-3">
              <img src="assets/icons/icon-72x72.png" alt="Logo" class="w-10 h-10 object-contain" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex'" />
              <div class="w-10 h-10 rounded-xl bg-white/20 hidden items-center justify-center shrink-0">
                <i class="fa-solid fa-shield text-white text-lg"></i>
              </div>
              <div>
                <h1 class="font-black text-white text-sm tracking-wide">JÀMM AK XÉEWAL</h1>
                <p class="text-[10px] text-white/60 uppercase tracking-widest font-medium mt-0.5">Administration</p>
              </div>
            </div>
          </div>
          <nav class="flex-1 px-4 py-6 overflow-y-auto">
            <ng-container *ngFor="let group of groupedNavItems">
              <div *ngIf="group.title" class="px-2 mt-6 mb-2">
                <span class="text-[10px] font-black text-gray-400 uppercase tracking-widest">{{ group.title }}</span>
              </div>
              <div class="space-y-1.5">
                <a *ngFor="let item of group.items; trackBy: trackByPath"
                   [routerLink]="item.path"
                   (click)="mobileMenuOpen = false"
                   routerLinkActive="bg-[#e6f3eb] text-[#022c16] font-bold"
                   [routerLinkActiveOptions]="{exact: item.path === '/admin/dashboard'}"
                   class="flex items-center gap-3.5 px-4 py-3 rounded-xl text-[14px] font-medium text-gray-500 hover:bg-gray-50 transition-all">
                  <i [class]="item.icon + ' w-5 text-center text-lg'" [routerLinkActive]="'text-[#022c16]'"></i>
                  <span class="flex-1">{{ item.label }}</span>
                  <span *ngIf="item.badge" class="px-2 py-0.5 text-[11px] font-bold bg-[#e6f3eb] text-[#022c16] rounded-full">{{ item.badge }}</span>
                </a>
              </div>
            </ng-container>
          </nav>
          <div class="p-4 border-t border-gray-100">
            <button (click)="logout()" class="flex items-center gap-3.5 w-full px-4 py-3 rounded-xl text-[14px] font-medium text-gray-500 hover:bg-red-50 hover:text-red-600 transition-all">
              <i class="fa-solid fa-right-from-bracket w-5 text-center text-lg"></i>
              <span>Déconnexion</span>
            </button>
          </div>
        </aside>
      </div>

      <!-- Main Content -->
      <main class="flex-1 min-w-0 lg:ml-[260px] pt-16 lg:pt-0 min-h-screen flex flex-col relative">
        <!-- Top Header Bar -->
        <header class="hidden lg:flex h-24 items-center justify-between px-8 bg-[#f8fafc] sticky top-0 z-20">
          <div>
            <h2 class="text-[28px] font-bold text-gray-900 flex items-center gap-2">
              Bienvenue, {{ userName }} <span class="text-2xl">👋</span>
            </h2>
            <p class="text-sm text-gray-500 mt-1">Voici un aperçu général de la plateforme.</p>
          </div>
          
          <div class="flex items-center gap-6">
            <!-- Search -->
            <div class="relative w-72">
              <i class="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"></i>
              <input type="text" placeholder="Rechercher..." class="w-full bg-white border border-gray-200 text-sm rounded-full pl-11 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#022c16]/20 focus:border-[#022c16] transition-all shadow-sm">
            </div>
            
            <!-- Notifications -->
            <div class="relative">
              <button (click)="toggleNotifications($event)" class="w-10 h-10 rounded-full bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors shadow-sm relative text-gray-600">
                <i class="fa-regular fa-bell text-lg"></i>
                <span *ngIf="unreadCount > 0" class="absolute -top-1 -right-1 w-5 h-5 text-[10px] font-bold bg-red-500 text-white rounded-full flex items-center justify-center border-2 border-[#f8fafc]">{{ unreadCount > 9 ? '9+' : unreadCount }}</span>
              </button>
              
              <!-- Notifications Dropdown -->
              <div *ngIf="notificationsOpen" (click)="$event.stopPropagation()" class="absolute right-0 top-full mt-3 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50">
                <div class="px-5 py-4 border-b border-gray-50 flex items-center justify-between bg-gray-50/50">
                  <span class="font-bold text-sm text-gray-800">Notifications</span>
                  <button *ngIf="notifications.length > 0" (click)="markAllNotificationsRead()" class="text-xs text-[#022c16] hover:underline font-semibold">Tout marquer lu</button>
                </div>
                <div class="max-h-80 overflow-y-auto">
                  <div *ngIf="notifications.length === 0" class="px-4 py-10 text-center">
                    <div class="w-12 h-12 rounded-full bg-gray-50 flex items-center justify-center mx-auto mb-3">
                      <i class="fa-regular fa-bell-slash text-xl text-gray-400"></i>
                    </div>
                    <p class="text-sm font-medium text-gray-500">Aucune notification</p>
                  </div>
                  <button *ngFor="let n of notifications.slice(0, 10); trackBy: trackByNotificationId"
                          (click)="openNotification(n)"
                          class="w-full px-5 py-3 flex items-start gap-3 hover:bg-gray-50 transition-colors text-left border-b border-gray-50 last:border-0 group">
                    <div class="w-9 h-9 rounded-full flex items-center justify-center shrink-0" [class]="'bg-' + n.color + '-100 text-' + n.color + '-600'">
                      <i [class]="n.icon + ' text-sm'"></i>
                    </div>
                    <div class="flex-1 min-w-0 pt-0.5">
                      <p class="text-sm font-semibold text-gray-800 truncate group-hover:text-[#022c16] transition-colors">{{ n.title }}</p>
                      <p class="text-[13px] text-gray-500 truncate mt-0.5">{{ n.detail }}</p>
                      <p class="text-[11px] text-gray-400 mt-1">{{ notificationTime(n.createdAt) }}</p>
                    </div>
                  </button>
                </div>
              </div>
            </div>
            
            <!-- User Profile -->
            <div class="flex items-center gap-3 pl-6 border-l border-gray-200">
              <div class="w-10 h-10 rounded-full bg-[#022c16] text-white flex items-center justify-center font-bold shadow-sm">
                {{ userInitial }}
              </div>
              <div class="hidden sm:block text-left">
                <p class="text-sm font-bold text-gray-900 leading-tight">{{ userName }}</p>
                <p class="text-[11px] text-gray-500 font-medium">{{ userProfileName }}</p>
              </div>
              <i class="fa-solid fa-chevron-down text-gray-400 text-xs ml-1"></i>
            </div>
          </div>
        </header>

        <!-- Page Content -->
        <div class="flex-1 min-w-0 p-4 lg:p-8">
          <!-- Message d'accueil (téléphone ; sur ordinateur il est dans la barre du haut) -->
          <div class="lg:hidden mb-4">
            <h2 class="text-[22px] font-black text-gray-900 leading-tight">Bienvenue, {{ userName }} <span class="text-xl">👋</span></h2>
            <p class="text-[13px] text-gray-500 mt-0.5">Voici un aperçu général de la plateforme.</p>
          </div>
          <router-outlet></router-outlet>
          <!-- Enregistrements en arrière-plan (tous les formulaires admin) -->
          <app-background-saves-panel></app-background-saves-panel>
        </div>
      </main>
    </div>
  `
})
export class AdminDashboardLayoutComponent implements OnInit, OnDestroy {
  mobileMenuOpen = false;
  notifications: AdminNotification[] = [];
  notificationsOpen = false;
  notificationsLoaded = false;
  isLoading = false;
  userName = 'Admin';
  userInitial = 'A';
  userProfileName = 'Gestionnaire';
  private destroy$ = new Subject<void>();
  private readonly readStorageKey = 'jamm-admin-read-notifications';

  navItems: NavItem[] = [
    { path: '/admin/dashboard', label: 'Tableau de bord', icon: 'fa-solid fa-chart-pie', permission: 'dashboard.read' },
    
    // Citoyens & Interactions
    { path: '/admin/adherents', label: 'Adhérents', icon: 'fa-solid fa-users', permission: 'members.read', category: 'Citoyens & Interactions' },
    { path: '/admin/besoins', label: 'Besoins', icon: 'fa-solid fa-hand-holding-heart', permission: 'besoins.read', category: 'Citoyens & Interactions' },
    { path: '/admin/idees', label: 'Idées', icon: 'fa-solid fa-lightbulb', permission: 'idees.read', category: 'Citoyens & Interactions' },
    { path: '/admin/messages', label: 'Messages', icon: 'fa-solid fa-envelope', permission: 'messages.read', category: 'Citoyens & Interactions' },
    { path: '/admin/sondages', label: 'Sondages', icon: 'fa-solid fa-square-poll-vertical', permission: 'sondages.read', category: 'Citoyens & Interactions' },

    // Terrain & Actions
    { path: '/admin/poles', label: 'Pôles d\'action', icon: 'fa-solid fa-layer-group', permission: 'poles.read', category: 'Terrain & Actions' },
    { path: '/admin/activites', label: 'Activités', icon: 'fa-solid fa-calendar-days', permission: 'activities.read', category: 'Terrain & Actions' },
    { path: '/admin/evenements', label: 'Agenda (Événements)', icon: 'fa-solid fa-calendar-check', permission: 'events.read', category: 'Terrain & Actions' },
    { path: '/admin/commissions', label: 'Commissions', icon: 'fa-solid fa-sitemap', permission: 'groups.read', category: 'Terrain & Actions' },
    { path: '/admin/comptes-rendus', label: 'Comptes-rendus', icon: 'fa-solid fa-file-lines', permission: 'comptes_rendus.read', category: 'Terrain & Actions' },
    { path: '/admin/agents-terrain', label: 'Agents Terrain', icon: 'fa-solid fa-street-view', permission: 'agents_terrain.read', category: 'Terrain & Actions' },

    // Communication
    { path: '/admin/editorial', label: 'Contenu', icon: 'fa-solid fa-pen-nib', permission: 'content.read', category: 'Communication' },
    { path: '/admin/notifications', label: 'Notifications Push', icon: 'fa-solid fa-bell', permission: 'notifications.read', category: 'Communication' },

    // Finances
    { path: '/admin/finance/dashboard', label: 'Tableau Financier', icon: 'fa-solid fa-chart-line', permission: 'finance.dashboard.read', category: 'Finances' },
    { path: '/admin/finance/contributions', label: 'Cotisations', icon: 'fa-solid fa-hand-holding-dollar', permission: 'finance.contributions.read', category: 'Finances' },
    { path: '/admin/finance/expenses', label: 'Dépenses', icon: 'fa-solid fa-file-invoice-dollar', permission: 'finance.expenses.read', category: 'Finances' },
    { path: '/admin/finance/manual-payments', label: 'Paiements manuels', icon: 'fa-solid fa-money-bill-transfer', permission: 'finance.dashboard.read', category: 'Finances' },
    { path: '/admin/finance/movements', label: 'Journal des mouvements', icon: 'fa-solid fa-clock-rotate-left', permission: 'finance.dashboard.read', category: 'Finances' },
    { path: '/admin/finances', label: 'Comptes & API', icon: 'fa-solid fa-sack-dollar', permission: 'finance.dashboard.read', category: 'Finances' },

    // Administration
    { path: '/admin/membres', label: 'Équipe & Profils', icon: 'fa-solid fa-user-shield', permission: 'settings.read', category: 'Administration' },
    { path: '/admin/groups', label: 'Groupes', icon: 'fa-solid fa-users-rectangle', permission: 'settings.read', category: 'Administration' },
    { path: '/admin/options', label: 'Quartiers & Catégories', icon: 'fa-solid fa-list-ul', permission: 'settings.read', category: 'Administration' },

    // Système
    { path: '/admin/settings/roles', label: 'Profils & Modules', icon: 'fa-solid fa-user-lock', permission: 'settings.read', category: 'Système' },
    { path: '/admin/audit', label: 'Audit & Logs', icon: 'fa-solid fa-clipboard-list', permission: 'settings.read', category: 'Système' },
    { path: '/admin/settings', label: 'Paramètres', icon: 'fa-solid fa-gear', permission: 'settings.read', category: 'Système' },
  ];

  constructor(
    private authService: AuthService,
    private rbacService: RbacService,
    private router: Router,
    private adminData: AdminDataService,
    private cdr: ChangeDetectorRef
  ) {}

  private _groupedNavItems: { title: string | null, items: NavItem[] }[] | null = null;

  get groupedNavItems(): { title: string | null, items: NavItem[] }[] {
    if (this._groupedNavItems) return this._groupedNavItems;

    const items = this.navItems.filter(item => !item.permission || this.rbacService.hasPermission(item.permission));
    const groups: { title: string | null, items: NavItem[] }[] = [];
    const categoryOrder = [null, 'Citoyens & Interactions', 'Terrain & Actions', 'Communication', 'Finances', 'Administration', 'Système'];
    
    for (const category of categoryOrder) {
      const categoryItems = items.filter(i => (i.category || null) === category);
      if (categoryItems.length > 0) {
        groups.push({ title: category, items: categoryItems });
      }
    }
    this._groupedNavItems = groups;
    return groups;
  }

  ngOnInit() {
    this.initUser();
    this.refreshNotifications();
  }

  private initUser() {
    const user = this.authService.currentUserValue;
    if (user) {
      this.userName = user.name || 'Admin';
      this.userInitial = (this.userName.charAt(0) || 'A').toUpperCase();
      this.userProfileName = user.profile?.name || (user.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Gestionnaire');
    }
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  trackByPath(index: number, item: NavItem): string {
    return item.path;
  }

  trackByNotificationId(index: number, item: AdminNotification): string {
    return item.id;
  }

  getPageTitle(): string {
    const currentPath = this.router.url;
    const item = this.navItems.find(nav => nav.path === currentPath);
    return item?.label || 'Dashboard';
  }

  async refreshNotifications() {
    if (this.isLoading) return;
    this.isLoading = true;
    this.cdr.markForCheck();

    try {
      const { firstValueFrom } = await import('rxjs');
      
      // Fetch sequentially to prevent backend connection pool exhaustion (ECONNRESET)
      const adherents = await firstValueFrom(this.adminData.getAdherents().pipe(takeUntil(this.destroy$)));
      const besoins = await firstValueFrom(this.adminData.getBesoins().pipe(takeUntil(this.destroy$)));
      const idees = await firstValueFrom(this.adminData.getIdees().pipe(takeUntil(this.destroy$)));
      const messages = await firstValueFrom(this.adminData.getMessages().pipe(takeUntil(this.destroy$)));
      const commissions = await firstValueFrom(this.adminData.getCommissions().pipe(takeUntil(this.destroy$)));
      const sondages = await firstValueFrom(this.adminData.getSondages().pipe(takeUntil(this.destroy$)));
      const activites = await firstValueFrom(this.adminData.getActivites().pipe(takeUntil(this.destroy$)));
      const evenements = await firstValueFrom(this.adminData.getEvenements().pipe(takeUntil(this.destroy$)));
      const comptesRendus = await firstValueFrom(this.adminData.getComptesRendus().pipe(takeUntil(this.destroy$)));

      const items: AdminNotification[] = [];
      this.addNotifications(items, adherents?.data, 'Nouvel adhérent', (item: any) => `${item.prenom} ${item.nom}`, 'fa-solid fa-user-plus', 'green', '/admin/adherents');
      this.addNotifications(items, besoins?.data, 'Nouveau besoin', (item: any) => item.description || `Quartier ${item.quartier}`, 'fa-solid fa-hand-holding-heart', 'red', '/admin/besoins');
      this.addNotifications(items, idees?.data, 'Nouvelle idée', (item: any) => item.titre, 'fa-solid fa-lightbulb', 'yellow', '/admin/idees');
      this.addNotifications(items, messages?.data, 'Nouveau message', (item: any) => item.sujet || item.nom, 'fa-solid fa-envelope', 'blue', '/admin/messages');
      this.addNotifications(items, commissions?.data, 'Nouvelle commission', (item: any) => item.nom, 'fa-solid fa-sitemap', 'purple', '/admin/commissions');
      this.addNotifications(items, sondages?.data, 'Nouveau sondage', (item: any) => item.question, 'fa-solid fa-square-poll-vertical', 'teal', '/admin/sondages');
      this.addNotifications(items, activites?.data, 'Nouvelle activité', (item: any) => item.titre, 'fa-solid fa-calendar-days', 'purple', '/admin/activites');
      this.addNotifications(items, evenements?.data, 'Nouvel événement', (item: any) => item.titre, 'fa-solid fa-calendar-days', 'indigo', '/admin/evenements');
      this.addNotifications(items, comptesRendus?.data, 'Nouveau compte-rendu', (item: any) => item.titre, 'fa-solid fa-file-lines', 'teal', '/admin/comptes-rendus');
      
      this.notifications = items.sort((first, second) => new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime()).slice(0, 40);
      this.notificationsLoaded = true;

      // Update Messages badge dynamically based on 'lu' field
      if (messages?.data) {
        const unreadMessagesCount = messages.data.filter((m: any) => !m.lu).length;
        const msgNav = this.navItems.find(nav => nav.path === '/admin/messages');
        if (msgNav) {
          msgNav.badge = unreadMessagesCount > 0 ? unreadMessagesCount : undefined;
        }
      }
    } catch (err) {
      console.error('Erreur lors de la récupération des notifications', err);
    } finally {
      this.isLoading = false;
      this.cdr.markForCheck();
    }
  }

  private addNotifications(target: AdminNotification[], records: any[], title: string, detail: (item: any) => string, icon: string, color: string, route: string) {
    (records || []).forEach(item => {
      if (item.id && (item.createdAt || item.date)) target.push({ id: `${title}-${item.id}`, title, detail: detail(item), icon, color, route, createdAt: item.createdAt || item.date });
    });
  }

  get unreadCount(): number {
    const read = this.readNotificationIds;
    return this.notifications.filter(notification => !read.has(notification.id)).length;
  }

  get readNotificationIds(): Set<string> {
    try { return new Set(JSON.parse(localStorage.getItem(this.readStorageKey) || '[]')); } catch { return new Set(); }
  }

  @HostListener('document:click')
  onDocumentClick() {
    if (this.notificationsOpen) {
      this.notificationsOpen = false;
    }
  }

  toggleNotifications(event?: Event) { 
    if (event) {
      event.stopPropagation();
    }
    this.notificationsOpen = !this.notificationsOpen; 
    if (this.notificationsOpen && (!this.notificationsLoaded || this.notifications.length === 0)) {
      this.refreshNotifications();
    }
  }

  openNotification(notification: AdminNotification) {
    const read = this.readNotificationIds;
    read.add(notification.id);
    localStorage.setItem(this.readStorageKey, JSON.stringify(Array.from(read).slice(-200)));
    this.notificationsOpen = false;
    this.router.navigate([notification.route]);
  }

  markAllNotificationsRead() {
    localStorage.setItem(this.readStorageKey, JSON.stringify(this.notifications.map(notification => notification.id)));
  }

  notificationTime(value: string): string {
    const date = new Date(value);
    const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
    if (minutes < 1) return 'À l\'instant';
    if (minutes < 60) return `Il y a ${minutes} min`;
    if (minutes < 1440) return `Il y a ${Math.floor(minutes / 60)} h`;
    return date.toLocaleDateString('fr-FR');
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/admin/login']);
  }
}
