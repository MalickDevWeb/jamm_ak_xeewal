import { mediaCover, mediaPreviewVideo } from '../../../../../shared/utils/media-thumbnail';
import { ChangeDetectorRef, Component, HostListener, OnInit } from '@angular/core';
import { CommonModule, registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminDataService } from '../../../../../core/services/admin-data.service';
import { RbacService } from '../../../../../core/services/rbac.service';
import { ADMIN_NAV_ITEMS, NavItem } from '../../../../../layouts/admin-dashboard-layout/admin-nav';

interface StatCard {
  key: 'adherents' | 'idees' | 'activites' | 'messages' | 'sondages';
  label: string;
  icon: string;
  link: string;
  total: number;
  thisMonth: number;
}

/** Droit nécessaire pour voir (et charger) chaque source du tableau de bord. */
const SOURCE_PERMISSIONS: Record<StatCard['key'], string> = {
  adherents: 'members.read',
  idees: 'idees.read',
  activites: 'activities.read',
  messages: 'messages.read',
  sondages: 'sondages.read',
};

interface ChartPoint { x: number; y: number; value: number; label: string; }

// Dates et nombres en français (« mardi 2 décembre 2026 », « 1 248 »)
registerLocaleData(localeFr, 'fr');

const MONTHS_FR = ['Janv', 'Févr', 'Mars', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc'];
const QUARTIER_COLORS = ['#008d36', '#10b981', '#6ee7b7', '#d1fae5'];

/** Toutes les valeurs affichées sont calculées à partir des vraies données (aucune valeur inventée). */
@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.css'
})
export class AdminDashboardComponent implements OnInit {
  readonly today = new Date();
  readonly objectiveYear = new Date().getFullYear();
  readonly objectiveTarget = 2000;

  stats: StatCard[] = [
    { key: 'adherents', label: 'Adhérents', icon: 'fa-solid fa-users', link: '/admin/adherents', total: 0, thisMonth: 0 },
    { key: 'idees', label: 'Idées', icon: 'fa-regular fa-lightbulb', link: '/admin/idees', total: 0, thisMonth: 0 },
    { key: 'activites', label: 'Activités', icon: 'fa-regular fa-calendar', link: '/admin/activites', total: 0, thisMonth: 0 },
    { key: 'messages', label: 'Messages', icon: 'fa-regular fa-comment', link: '/admin/messages', total: 0, thisMonth: 0 },
    { key: 'sondages', label: 'Sondages', icon: 'fa-solid fa-chart-pie', link: '/admin/sondages', total: 0, thisMonth: 0 },
  ];
  loaded: Record<string, boolean> = {};

  adherents: any[] = [];
  recentActivities: any[] = [];
  recentAdherents: any[] = [];

  chartMonths = 6;
  chartPoints: ChartPoint[] = [];
  chartYTicks: { y: number; label: string }[] = [];
  chartLine = '';
  chartArea = '';
  /** Dimensions du graphique : sur téléphone on réduit la largeur logique pour garder un texte lisible. */
  chart = { width: 600, height: 220, left: 44, right: 16, top: 14, bottom: 30, font: 12 };
  private brokenImages = new Set<any>();

  quartierStats: { name: string; count: number; percent: number; color: string }[] = [];
  quartierGradient = 'conic-gradient(#e5e7eb 0% 100%)';

  // Les composants parents (application, mise en page admin) sont en OnPush : sans markForCheck(),
  // une réponse arrivée « tard » (ex. après « Réessayer ») ne serait jamais affichée.
  constructor(private adminData: AdminDataService, private rbac: RbacService, private cdr: ChangeDetectorRef) {}

  /** Ce que l'utilisateur a le droit de voir : rien d'autre n'est chargé ni affiché. */
  can: Record<StatCard['key'], boolean> = { adherents: false, idees: false, activites: false, messages: false, sondages: false };
  get visibleStats(): StatCard[] { return this.stats.filter((s) => this.can[s.key]); }
  /** Classes écrites en entier pour Tailwind : une colonne par carte visible sur grand écran. */
  get statsGridClass(): string {
    return ['', 'lg:grid-cols-1', 'lg:grid-cols-2', 'lg:grid-cols-3', 'lg:grid-cols-4', 'lg:grid-cols-5'][this.visibleStats.length] || 'lg:grid-cols-5';
  }
  get hasOverview(): boolean { return this.visibleStats.length > 0; }
  /** Raccourcis vers les pages autorisées (affichés quand aucune statistique n'est accessible). */
  shortcuts: NavItem[] = [];

  private computeAccess() {
    (Object.keys(SOURCE_PERMISSIONS) as StatCard['key'][]).forEach((k) => (this.can[k] = this.rbac.hasPermission(SOURCE_PERMISSIONS[k])));
    this.shortcuts = ADMIN_NAV_ITEMS.filter((i) => i.path !== '/admin/dashboard' && (!i.permission || this.rbac.hasPermission(i.permission)));
  }

  get totalAdherents(): number { return this.stats[0].total; }
  get objectivePercent(): number {
    return Math.min(100, Math.round((this.totalAdherents / this.objectiveTarget) * 100));
  }

  @HostListener('window:resize')
  onResize() {
    const narrow = typeof window !== 'undefined' && window.innerWidth < 768;
    const next = narrow
      ? { width: 340, height: 200, left: 34, right: 12, top: 12, bottom: 28, font: 12 }
      : { width: 600, height: 220, left: 44, right: 16, top: 14, bottom: 30, font: 12 };
    if (next.width !== this.chart.width) { this.chart = next; this.buildChart(); }
  }

  onImageError(activity: any) { this.brokenImages.add(activity); }

  /** Erreur de chargement par source (affichée au lieu d'un « 0 » trompeur). */
  errors: Record<string, string> = {};

  ngOnInit() {
    this.onResize();
    this.computeAccess();
    this.loadAll();
  }

  /** (Re)charge toutes les données réelles ; chaque source gère sa propre erreur. */
  loadAll(force = false) {
    const allowed = (k: StatCard['key']) => this.can[k];
    if (force) (Object.keys(SOURCE_PERMISSIONS) as StatCard['key'][]).filter(allowed).forEach((k) => this.adminData.invalidate(k));
    this.errors = {};
    this.loaded = {};
    if (allowed('adherents')) this.load('adherents', this.adminData.getAdherents(force), (list) => {
      this.adherents = list;
      this.setStat('adherents', list, 'createdAt');
      this.recentAdherents = [...list].sort((a, b) => this.time(b.createdAt) - this.time(a.createdAt)).slice(0, 3);
      this.buildChart();
      this.buildQuartiers();
    });
    if (allowed('idees')) this.load('idees', this.adminData.getIdees(), (list) => this.setStat('idees', list, 'createdAt'));
    if (allowed('activites')) this.load('activites', this.adminData.getActivites(), (list) => {
      this.setStat('activites', list, 'createdAt');
      this.recentActivities = [...list]
        .sort((a, b) => this.time(b.date || b.createdAt) - this.time(a.date || a.createdAt))
        .slice(0, 3);
    });
    if (allowed('messages')) this.load('messages', this.adminData.getMessages(), (list) => this.setStat('messages', list, 'createdAt'));
    if (allowed('sondages')) this.load('sondages', this.adminData.getSondages(), (list) => this.setStat('sondages', list, 'createdAt'));
  }

  private load(key: string, source: any, onData: (list: any[]) => void) {
    source.subscribe({
      next: (res: any) => {
        if (res && res.success === false) {
          this.fail(key, res.message || 'Réponse refusée par le serveur');
          return;
        }
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        onData(list);
        this.loaded[key] = true;
        this.cdr.markForCheck();
      },
      error: (err: any) => this.fail(key, this.describeError(err)),
    });
  }

  private fail(key: string, message: string) {
    this.errors[key] = message;
    this.loaded[key] = true;
    this.cdr.markForCheck();
  }

  private describeError(err: any): string {
    const msg = err?.error?.message;
    if (err?.status === 0) return 'Serveur injoignable (connexion internet ?)';
    if (err?.status === 401) return 'Session expirée : reconnectez-vous';
    if (err?.status === 403) return msg || "Accès refusé par le serveur (droits du compte ou version du serveur)";
    if (err?.status === 404) return 'Service introuvable sur le serveur (version du serveur à mettre à jour ?)';
    return msg || `Erreur du serveur (${err?.status || '?'})`;
  }

  hasError(key: string): boolean { return !!this.errors[key]; }
  sourceLabel(key: string): string {
    return ({ adherents: 'Adhérents', idees: 'Idées', activites: 'Activités', messages: 'Messages', sondages: 'Sondages' } as Record<string, string>)[key] || key;
  }

  onChartPeriodChange() { this.buildChart(); }

  /**
   * Vignette d'une activité : 1re PHOTO (même pour une activité marquée « Vidéo »),
   * sinon miniature YouTube (règle commune : shared/utils/media-thumbnail).
   */
  activityImage(a: any): string | null {
    if (!a?.mediaUrl || this.brokenImages.has(a)) return null;
    let cover = mediaCover(a.mediaUrl);
    if (!cover) return null;
    // Chemin relatif (ex. « assets/… ») : le rendre absolu pour qu'il ne dépende pas de l'URL de la page
    if (!/^(https?:|data:|\/)/i.test(cover)) cover = '/' + cover;
    return cover;
  }

  /** Sans photo : la vidéo dont le navigateur affiche une image (comme YouTube). */
  activityVideo(a: any): string | null {
    return mediaPreviewVideo(a?.mediaUrl);
  }

  categoryClass(cat: string): string {
    const palette = ['bg-[#e6f3eb] text-[#008d36]', 'bg-orange-100 text-orange-600', 'bg-red-100 text-red-600', 'bg-blue-100 text-blue-700', 'bg-violet-100 text-violet-700'];
    const key = String(cat || '').toUpperCase();
    let h = 0;
    for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return palette[h % palette.length];
  }

  statutClass(statut: string): string {
    const map: Record<string, string> = {
      ACTIF: 'bg-[#e6f3eb] text-[#008d36]', NOUVEAU: 'bg-orange-100 text-orange-600',
      'EN ATTENTE': 'bg-blue-50 text-blue-700', SUSPENDU: 'bg-amber-100 text-amber-700',
    };
    return map[statut] || 'bg-gray-100 text-gray-600';
  }

  private setStat(key: StatCard['key'], list: any[], dateField: string) {
    const card = this.stats.find((s) => s.key === key)!;
    const start = new Date(this.today.getFullYear(), this.today.getMonth(), 1).getTime();
    card.total = list.length;
    card.thisMonth = list.filter((i) => this.time(i?.[dateField] || i?.date) >= start).length;
    this.loaded[key] = true;
  }

  private time(d: any): number {
    const t = d ? new Date(d).getTime() : NaN;
    return isNaN(t) ? 0 : t;
  }

  /** Nombre cumulé d'adhérents à la fin de chacun des N derniers mois. */
  private buildChart() {
    const { width, height, left, right, top, bottom } = this.chart;
    const months: { label: string; end: number }[] = [];
    for (let i = this.chartMonths - 1; i >= 0; i--) {
      const m = new Date(this.today.getFullYear(), this.today.getMonth() - i, 1);
      const end = new Date(m.getFullYear(), m.getMonth() + 1, 1).getTime();
      months.push({ label: MONTHS_FR[m.getMonth()], end });
    }
    const times = this.adherents.map((a) => this.time(a.createdAt));
    const values = months.map((m) => times.filter((t) => t && t < m.end).length);

    const maxValue = Math.max(...values, 1);
    const step = this.niceStep(maxValue / 4);
    const yMax = Math.max(step * 4, step);
    const plotW = width - left - right;
    const plotH = height - top - bottom;
    const stepX = months.length > 1 ? plotW / (months.length - 1) : 0;

    this.chartPoints = values.map((v, i) => ({
      x: left + i * stepX,
      y: top + plotH - (v / yMax) * plotH,
      value: v,
      label: months[i].label,
    }));
    this.chartYTicks = Array.from({ length: 5 }, (_, i) => {
      const v = (yMax / 4) * i;
      return { y: top + plotH - (v / yMax) * plotH, label: this.formatNumber(v) };
    });
    this.chartLine = this.chartPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const base = (top + plotH).toFixed(1);
    this.chartArea = this.chartPoints.length
      ? `${this.chartLine} ${this.chartPoints[this.chartPoints.length - 1].x.toFixed(1)},${base} ${this.chartPoints[0].x.toFixed(1)},${base}`
      : '';
  }

  private niceStep(raw: number): number {
    if (raw <= 1) return 1;
    const pow = Math.pow(10, Math.floor(Math.log10(raw)));
    const n = raw / pow;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pow;
  }

  private formatNumber(v: number): string {
    if (v >= 1000) return `${+(v / 1000).toFixed(1)}k`;
    return String(Math.round(v));
  }

  /** Répartition réelle : 3 premiers quartiers + « Autres ». */
  private buildQuartiers() {
    const counts = new Map<string, number>();
    for (const a of this.adherents) {
      const q = (a?.quartier || '').trim() || 'Non renseigné';
      counts.set(q, (counts.get(q) || 0) + 1);
    }
    const total = this.adherents.length;
    const sorted = Array.from(counts.entries()).sort((x, y) => y[1] - x[1]);
    const top = sorted.slice(0, 3);
    const others = sorted.slice(3).reduce((sum, [, c]) => sum + c, 0);
    const rows = top.map(([name, count]) => ({ name, count }));
    if (others > 0) rows.push({ name: 'Autres', count: others });

    this.quartierStats = rows.map((r, i) => ({
      ...r,
      percent: total ? Math.round((r.count / total) * 100) : 0,
      color: QUARTIER_COLORS[i] || '#e5e7eb',
    }));

    let acc = 0;
    const stops = this.quartierStats.map((q) => {
      const from = acc;
      acc += total ? (q.count / total) * 100 : 0;
      return `${q.color} ${from.toFixed(2)}% ${acc.toFixed(2)}%`;
    });
    this.quartierGradient = stops.length ? `conic-gradient(${stops.join(', ')})` : 'conic-gradient(#e5e7eb 0% 100%)';
  }
}
