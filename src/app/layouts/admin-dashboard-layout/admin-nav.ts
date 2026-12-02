/** Menu de l'administration et droit nécessaire pour chaque page (sert aussi à protéger les routes). */
export interface NavItem {
  path: string;
  label: string;
  icon: string;
  badge?: number;
  permission?: string;
  category?: string;
}

export const ADMIN_NAV_ITEMS: NavItem[] = [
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
    { path: '/admin/commissions', label: 'Commissions', icon: 'fa-solid fa-sitemap', permission: 'commissions.read', category: 'Terrain & Actions' },
    { path: '/admin/comptes-rendus', label: 'Comptes-rendus', icon: 'fa-solid fa-file-lines', permission: 'comptes_rendus.read', category: 'Terrain & Actions' },
    { path: '/admin/agents-terrain', label: 'Agents Terrain', icon: 'fa-solid fa-street-view', permission: 'agents_terrain.read', category: 'Terrain & Actions' },

    // Communication
    { path: '/admin/editorial', label: 'Contenu', icon: 'fa-solid fa-pen-nib', permission: 'content.read', category: 'Communication' },
    { path: '/admin/notifications', label: 'Notifications Push', icon: 'fa-solid fa-bell', permission: 'notifications.read', category: 'Communication' },

    // Finances
    { path: '/admin/finance/dashboard', label: 'Tableau Financier', icon: 'fa-solid fa-chart-line', permission: 'finance.dashboard.read', category: 'Finances' },
    { path: '/admin/finance/contributions', label: 'Cotisations', icon: 'fa-solid fa-hand-holding-dollar', permission: 'finance.contributions.read', category: 'Finances' },
    { path: '/admin/finance/expenses', label: 'Dépenses', icon: 'fa-solid fa-file-invoice-dollar', permission: 'finance.expenses.read', category: 'Finances' },
    { path: '/admin/finance/manual-payments', label: 'Paiements manuels', icon: 'fa-solid fa-money-bill-transfer', permission: 'finance.contributions.read', category: 'Finances' },
    { path: '/admin/finance/movements', label: 'Journal des mouvements', icon: 'fa-solid fa-clock-rotate-left', permission: 'finance.movements.read', category: 'Finances' },
    { path: '/admin/finance/providers', label: 'Comptes & API', icon: 'fa-solid fa-sack-dollar', permission: 'finance.providers.read', category: 'Finances' },

    // Administration
    { path: '/admin/membres', label: 'Équipe & Profils', icon: 'fa-solid fa-user-shield', permission: 'settings.read', category: 'Administration' },
    { path: '/admin/groups', label: 'Groupes', icon: 'fa-solid fa-users-rectangle', permission: 'groups.read', category: 'Administration' },
    { path: '/admin/options', label: 'Quartiers & Catégories', icon: 'fa-solid fa-list-ul', permission: 'settings.read', category: 'Administration' },

    // Système
    { path: '/admin/settings/roles', label: 'Profils & Modules', icon: 'fa-solid fa-user-lock', permission: 'settings.read', category: 'Système' },
    { path: '/admin/audit', label: 'Audit & Logs', icon: 'fa-solid fa-clipboard-list', permission: 'settings.read', category: 'Système' },
    { path: '/admin/settings', label: 'Paramètres', icon: 'fa-solid fa-gear', permission: 'settings.read', category: 'Système' },
];

/** Droit exigé pour une page de l'admin (chemin relatif à /admin), ou undefined si la page n'est pas dans le menu. */
export function permissionForAdminPath(path: string): string | undefined {
  return ADMIN_NAV_ITEMS.find((item) => item.path === '/admin/' + path)?.permission;
}
