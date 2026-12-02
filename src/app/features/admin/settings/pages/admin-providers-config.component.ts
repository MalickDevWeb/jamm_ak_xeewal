import { Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../../../../environments/environment';
import { AlertPopupComponent, AlertType } from '../../../../shared/components/alert-popup/alert-popup.component';

type ProviderRow = { provider: string; isActive: boolean; publicConfig: any; secretsSet: Record<string, boolean>; updatedAt?: string };

/**
 * Fournisseurs d'envoi des notifications (email SMTP, SMS, WhatsApp).
 * Les secrets ne sont jamais renvoyés par l'API : un champ secret laissé vide conserve la valeur enregistrée.
 * Réservé au super administrateur technique : affiché dans la console /maintenance_sat,
 * avec son jeton (authToken). Le serveur refuse tout autre compte.
 * Les champs ont autocomplete="off"/"new-password" pour empêcher le navigateur d'y injecter
 * les identifiants de connexion de l'administrateur.
 */
@Component({
  selector: 'app-admin-providers-config',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, AlertPopupComponent],
  template: `
<div class="animate-fade-in-up max-w-[1200px] mx-auto pb-12">
  <app-alert-popup [visible]="showAlert" [type]="alertType" [title]="alertTitle" [message]="alertMessage" (close)="showAlert = false"></app-alert-popup>

  <!-- Mode onglets (console super admin) : un fournisseur à la fois -->
  <div *ngIf="tabbed" class="flex gap-1.5 border-b border-gray-100 pb-2.5 mb-5 overflow-x-auto" role="tablist">
    <button *ngFor="let t of tabs" type="button" role="tab" (click)="activeTab = t.id" [attr.aria-selected]="activeTab === t.id"
            class="px-3.5 py-2 rounded-lg text-[12px] font-extrabold whitespace-nowrap transition-colors flex items-center gap-2"
            [ngClass]="activeTab === t.id ? 'bg-[#e8f5ee] text-[#075b3b]' : 'text-gray-500 hover:text-gray-800'">
      <i [class]="t.icon"></i> {{ t.label }}
    </button>
  </div>

  <div *ngIf="!tabbed" class="flex items-center gap-3 sm:gap-4 mb-6 sm:mb-8">
    <div class="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#e6f3eb] flex items-center justify-center shrink-0">
      <i class="fa-solid fa-server text-[#008d36] text-xl sm:text-2xl"></i>
    </div>
    <div class="min-w-0">
      <h2 class="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">Configuration des Fournisseurs (API)</h2>
      <p class="text-[12px] sm:text-[13px] text-gray-500 font-medium mt-0.5">
        Identifiants d'envoi Email, SMS et WhatsApp, chiffrés (AES-256). Pris en compte immédiatement, sans redéploiement.
      </p>
    </div>
  </div>

  <div *ngIf="isLoading" class="text-center text-sm text-gray-400 py-10"><i class="fa-solid fa-circle-notch fa-spin mr-2"></i>Chargement…</div>

  <div *ngIf="!isLoading" class="grid grid-cols-1 gap-5 sm:gap-6" [class.lg:grid-cols-3]="!tabbed">

    <!-- ===== SMTP ===== -->
    <form class="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 sm:p-6 relative overflow-hidden" autocomplete="off" (ngSubmit)="saveSmtp()" [hidden]="tabbed && activeTab !== 'SMTP'">
      <div class="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none"></div>
      <div class="flex items-start justify-between gap-3 mb-5 relative z-10">
        <h3 class="text-lg font-black text-gray-800 flex items-center gap-2"><i class="fa-solid fa-envelope text-blue-500"></i> Serveur SMTP (Email)</h3>
        <span class="px-3 py-1 text-[10px] font-black tracking-wider uppercase rounded-full shrink-0" [ngClass]="badgeClass('SMTP')">{{ badgeLabel('SMTP') }}</span>
      </div>
      <div class="space-y-4 relative z-10">
        <div class="grid grid-cols-3 gap-3">
          <div class="col-span-2">
            <label class="block text-xs font-bold text-gray-600 mb-1" for="smtp-host">Hôte (Host)</label>
            <input id="smtp-host" name="smtp-host" type="text" autocomplete="off" [(ngModel)]="smtp.host" placeholder="smtp.gmail.com" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500">
          </div>
          <div>
            <label class="block text-xs font-bold text-gray-600 mb-1" for="smtp-port">Port</label>
            <input id="smtp-port" name="smtp-port" type="number" autocomplete="off" [(ngModel)]="smtp.port" class="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500">
          </div>
        </div>
        <div>
          <label class="block text-xs font-bold text-gray-600 mb-1" for="smtp-user">Utilisateur SMTP</label>
          <input id="smtp-user" name="smtp-account" type="text" autocomplete="off" [(ngModel)]="smtp.user" placeholder="compte@votre-domaine.com" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500">
        </div>
        <div>
          <label class="block text-xs font-bold text-gray-600 mb-1" for="smtp-pass">Mot de passe SMTP</label>
          <input id="smtp-pass" name="smtp-secret" type="password" autocomplete="new-password" [(ngModel)]="smtp.pass" [placeholder]="secretPlaceholder('SMTP', 'pass')" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500">
        </div>
        <div>
          <label class="block text-xs font-bold text-gray-600 mb-1" for="smtp-from">Email expéditeur (From)</label>
          <input id="smtp-from" name="smtp-from" type="text" autocomplete="off" [(ngModel)]="smtp.from" placeholder='"JÀMM AK XÉEWAL" <noreply@votre-domaine.com>' class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500">
        </div>
        <label class="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" name="smtp-secure" [(ngModel)]="smtp.secure" class="w-4 h-4 rounded" />
          <span class="text-sm font-bold text-gray-800">SSL direct (port 465)</span>
        </label>
        <p class="text-[11px] text-gray-400 -mt-2">Port 587 : laissez décoché (le chiffrement STARTTLS est automatique).</p>
        <button type="submit" [disabled]="isSaving" class="w-full py-3 bg-blue-500 text-white text-sm font-black rounded-xl hover:bg-blue-600 transition-colors disabled:opacity-50">Sauvegarder SMTP</button>
        <div class="pt-3 border-t border-gray-100">
          <label class="block text-xs font-bold text-gray-600 mb-1" for="smtp-test">Tester l'envoi</label>
          <div class="flex gap-2">
            <input id="smtp-test" name="smtp-test" type="email" autocomplete="off" [(ngModel)]="testTo.EMAIL" placeholder="votre@email.com" class="flex-1 min-w-0 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
            <button type="button" (click)="sendTest('EMAIL')" [disabled]="testing === 'EMAIL' || !isActive('SMTP')" class="px-3 py-2 bg-blue-50 text-blue-700 text-xs font-bold rounded-xl disabled:opacity-50 shrink-0">
              <i class="fa-solid" [ngClass]="testing === 'EMAIL' ? 'fa-circle-notch fa-spin' : 'fa-paper-plane'"></i> Test
            </button>
          </div>
        </div>
      </div>
    </form>

    <!-- ===== SMS ===== -->
    <form class="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 sm:p-6 relative overflow-hidden" autocomplete="off" (ngSubmit)="saveSms()" [hidden]="tabbed && activeTab !== 'SMS'">
      <div class="absolute top-0 right-0 w-32 h-32 bg-orange-50 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none"></div>
      <div class="flex items-start justify-between gap-3 mb-5 relative z-10">
        <h3 class="text-lg font-black text-gray-800 flex items-center gap-2"><i class="fa-solid fa-comment-sms text-orange-500"></i> Fournisseur SMS</h3>
        <span class="px-3 py-1 text-[10px] font-black tracking-wider uppercase rounded-full shrink-0" [ngClass]="activeSms ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'">{{ activeSms ? smsLabel(activeSms) + ' actif' : 'Non configuré' }}</span>
      </div>
      <div class="space-y-4 relative z-10">
        <div>
          <span class="block text-xs font-bold text-gray-600 mb-2">Choisir le fournisseur</span>
          <div class="flex flex-wrap gap-x-4 gap-y-2">
            <label *ngFor="let t of smsTypes" class="flex items-center gap-2 cursor-pointer">
              <input type="radio" name="smsProv" [value]="t.id" [(ngModel)]="smsType" (ngModelChange)="loadSmsForm()">
              <span class="text-sm font-bold text-gray-800">{{ t.label }}</span>
            </label>
          </div>
        </div>

        <p *ngIf="smsType === 'MOCK_SMS'" class="text-[12px] text-gray-500 bg-gray-50 rounded-xl p-3">Simulation : aucun SMS réel n'est envoyé (les messages apparaissent seulement dans les journaux du serveur). Utile pour les tests.</p>

        <ng-container *ngIf="smsType === 'ORANGE_SMS'">
          <div>
            <label class="block text-xs font-bold text-gray-600 mb-1" for="orange-key">En-tête d'autorisation Orange</label>
            <input id="orange-key" name="orange-secret" type="password" autocomplete="new-password" [(ngModel)]="sms.apiKey" [placeholder]="secretPlaceholder('ORANGE_SMS', 'apiKey', 'Basic XXXXXXXX…')" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-orange-500">
            <p class="text-[11px] text-gray-400 mt-1">Portail Orange Developer → votre application → « Authorization header ».</p>
          </div>
          <div>
            <label class="block text-xs font-bold text-gray-600 mb-1" for="orange-sender">Numéro expéditeur</label>
            <input id="orange-sender" name="orange-sender" type="text" autocomplete="off" [(ngModel)]="sms.senderId" placeholder="tel:+2210000" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-orange-500">
          </div>
          <div>
            <label class="block text-xs font-bold text-gray-600 mb-1" for="orange-name">Nom affiché (optionnel, validé par Orange)</label>
            <input id="orange-name" name="orange-name" type="text" autocomplete="off" [(ngModel)]="sms.senderName" placeholder="JAMM" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-orange-500">
          </div>
        </ng-container>

        <ng-container *ngIf="smsType === 'CUSTOM_SMS'">
          <div>
            <label class="block text-xs font-bold text-gray-600 mb-1" for="custom-url">URL de l'API (Endpoint)</label>
            <input id="custom-url" name="custom-url" type="url" autocomplete="off" [(ngModel)]="sms.endpoint" placeholder="https://api.fournisseur.com/send" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-orange-500">
          </div>
          <div>
            <label class="block text-xs font-bold text-gray-600 mb-1" for="custom-key">Clé d'API (Bearer)</label>
            <input id="custom-key" name="custom-secret" type="password" autocomplete="new-password" [(ngModel)]="sms.apiKey" [placeholder]="secretPlaceholder('CUSTOM_SMS', 'apiKey', 'Token d\\'authentification')" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-orange-500">
          </div>
          <div>
            <label class="block text-xs font-bold text-gray-600 mb-1" for="custom-sender">Nom de l'expéditeur</label>
            <input id="custom-sender" name="custom-sender" type="text" autocomplete="off" [(ngModel)]="sms.senderId" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-orange-500">
          </div>
          <p class="text-[11px] text-gray-500 bg-orange-50/60 rounded-xl p-3 font-mono break-all">POST JSON : {{ '{' }} "to": "+221…", "message": "…", "sender": "…" {{ '}' }}</p>
        </ng-container>

        <button type="submit" [disabled]="isSaving" class="w-full py-3 bg-orange-500 text-white text-sm font-black rounded-xl hover:bg-orange-600 transition-colors disabled:opacity-50">Sauvegarder et activer ce fournisseur SMS</button>
        <div class="pt-3 border-t border-gray-100">
          <label class="block text-xs font-bold text-gray-600 mb-1" for="sms-test">Tester l'envoi (fournisseur actif)</label>
          <div class="flex gap-2">
            <input id="sms-test" name="sms-test" type="tel" autocomplete="off" [(ngModel)]="testTo.SMS" placeholder="77 123 45 67" class="flex-1 min-w-0 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-orange-500">
            <button type="button" (click)="sendTest('SMS')" [disabled]="testing === 'SMS' || !activeSms" class="px-3 py-2 bg-orange-50 text-orange-700 text-xs font-bold rounded-xl disabled:opacity-50 shrink-0">
              <i class="fa-solid" [ngClass]="testing === 'SMS' ? 'fa-circle-notch fa-spin' : 'fa-paper-plane'"></i> Test
            </button>
          </div>
        </div>
      </div>
    </form>

    <!-- ===== WhatsApp ===== -->
    <form class="bg-white rounded-3xl border border-gray-100 shadow-sm p-5 sm:p-6 relative overflow-hidden" autocomplete="off" (ngSubmit)="saveWhatsapp()" [hidden]="tabbed && activeTab !== 'WHATSAPP'">
      <div class="absolute top-0 right-0 w-32 h-32 bg-green-50 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none"></div>
      <div class="flex items-start justify-between gap-3 mb-5 relative z-10">
        <h3 class="text-lg font-black text-gray-800 flex items-center gap-2"><i class="fa-brands fa-whatsapp text-green-500"></i> API WhatsApp</h3>
        <span class="px-3 py-1 text-[10px] font-black tracking-wider uppercase rounded-full shrink-0" [ngClass]="badgeClass('WHATSAPP')">{{ badgeLabel('WHATSAPP') }}</span>
      </div>
      <div class="space-y-4 relative z-10">
        <div>
          <label class="block text-xs font-bold text-gray-600 mb-1" for="wa-token">Jeton d'accès (Access Token)</label>
          <input id="wa-token" name="wa-secret" type="password" autocomplete="new-password" [(ngModel)]="wa.accessToken" [placeholder]="secretPlaceholder('WHATSAPP', 'accessToken')" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-green-500">
          <p class="text-[11px] text-gray-400 mt-1">Préférez un jeton d'« utilisateur système » permanent (Meta Business).</p>
        </div>
        <div>
          <label class="block text-xs font-bold text-gray-600 mb-1" for="wa-phone">ID du numéro de téléphone (Phone Number ID)</label>
          <input id="wa-phone" name="wa-phone" type="text" autocomplete="off" [(ngModel)]="wa.phoneNumberId" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-green-500">
        </div>
        <div>
          <label class="block text-xs font-bold text-gray-600 mb-1" for="wa-business">ID du compte WhatsApp Business</label>
          <input id="wa-business" name="wa-business" type="text" autocomplete="off" [(ngModel)]="wa.businessAccountId" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-green-500">
        </div>
        <div class="grid grid-cols-3 gap-3">
          <div class="col-span-2">
            <label class="block text-xs font-bold text-gray-600 mb-1" for="wa-template">Modèle approuvé (recommandé)</label>
            <input id="wa-template" name="wa-template" type="text" autocomplete="off" [(ngModel)]="wa.templateName" placeholder="notification_jamm" class="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-green-500">
          </div>
          <div>
            <label class="block text-xs font-bold text-gray-600 mb-1" for="wa-lang">Langue</label>
            <input id="wa-lang" name="wa-lang" type="text" autocomplete="off" [(ngModel)]="wa.templateLanguage" placeholder="fr" class="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-green-500">
          </div>
        </div>
        <p class="text-[11px] text-gray-500 bg-green-50/60 rounded-xl p-3">Sans modèle, WhatsApp n'accepte un message que si la personne vous a écrit dans les 24 dernières heures. Le modèle doit contenir un paramètre <b ngNonBindable>{{1}}</b>, qui reçoit le texte de la notification.</p>
        <button type="submit" [disabled]="isSaving" class="w-full py-3 bg-green-500 text-white text-sm font-black rounded-xl hover:bg-green-600 transition-colors disabled:opacity-50">Sauvegarder WhatsApp</button>
        <div class="pt-3 border-t border-gray-100">
          <label class="block text-xs font-bold text-gray-600 mb-1" for="wa-test">Tester l'envoi</label>
          <div class="flex gap-2">
            <input id="wa-test" name="wa-test" type="tel" autocomplete="off" [(ngModel)]="testTo.WHATSAPP" placeholder="77 123 45 67" class="flex-1 min-w-0 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-green-500">
            <button type="button" (click)="sendTest('WHATSAPP')" [disabled]="testing === 'WHATSAPP' || !isActive('WHATSAPP')" class="px-3 py-2 bg-green-50 text-green-700 text-xs font-bold rounded-xl disabled:opacity-50 shrink-0">
              <i class="fa-solid" [ngClass]="testing === 'WHATSAPP' ? 'fa-circle-notch fa-spin' : 'fa-paper-plane'"></i> Test
            </button>
          </div>
        </div>
      </div>
    </form>
  </div>
</div>
  `
})
export class AdminProvidersConfigComponent implements OnInit {
  /** Jeton de la console de maintenance (super admin technique). */
  @Input() authToken: string | null = null;
  /** Affichage en onglets (un fournisseur à la fois), sans l'en-tête de page. */
  @Input() tabbed = false;
  /** Émis après un enregistrement réussi (pour rafraîchir les compteurs de la console). */
  @Output() saved = new EventEmitter<void>();

  activeTab: 'SMTP' | 'SMS' | 'WHATSAPP' = 'SMTP';
  readonly tabs = [
    { id: 'SMTP' as const, label: 'Email / SMTP', icon: 'fa-solid fa-envelope' },
    { id: 'SMS' as const, label: 'SMS', icon: 'fa-solid fa-comment-sms' },
    { id: 'WHATSAPP' as const, label: 'WhatsApp', icon: 'fa-brands fa-whatsapp' },
  ];

  private get options() {
    return this.authToken ? { headers: new HttpHeaders({ Authorization: `Bearer ${this.authToken}` }) } : {};
  }

  isSaving = false;
  isLoading = false;
  testing: '' | 'EMAIL' | 'SMS' | 'WHATSAPP' = '';

  showAlert = false;
  alertType: AlertType = 'success';
  alertTitle = 'Information';
  alertMessage = '';

  rows: ProviderRow[] = [];
  readonly smsTypes = [
    { id: 'MOCK_SMS', label: 'Simulation' },
    { id: 'ORANGE_SMS', label: 'Orange SMS' },
    { id: 'CUSTOM_SMS', label: 'API personnalisée' },
  ];

  smtp: any = { host: '', port: 587, secure: false, user: '', pass: '', from: '' };
  smsType = 'MOCK_SMS';
  sms: any = { apiKey: '', senderId: '', senderName: '', endpoint: '' };
  wa: any = { accessToken: '', phoneNumberId: '', businessAccountId: '', templateName: '', templateLanguage: 'fr' };
  testTo: { EMAIL: string; SMS: string; WHATSAPP: string } = { EMAIL: '', SMS: '', WHATSAPP: '' };

  constructor(private http: HttpClient, private cdr: ChangeDetectorRef) {}

  ngOnInit() {
    this.loadProviders();
  }

  private row(provider: string): ProviderRow | undefined {
    return this.rows.find((r) => r.provider === provider);
  }

  isActive(provider: string): boolean {
    return !!this.row(provider)?.isActive;
  }

  get activeSms(): string | null {
    return this.rows.find((r) => ['MOCK_SMS', 'ORANGE_SMS', 'CUSTOM_SMS'].includes(r.provider) && r.isActive)?.provider || null;
  }

  smsLabel(id: string): string {
    return this.smsTypes.find((t) => t.id === id)?.label || id;
  }

  badgeLabel(provider: string): string {
    const r = this.row(provider);
    return !r ? 'Non configuré' : r.isActive ? 'Actif' : 'Désactivé';
  }

  badgeClass(provider: string): string {
    const r = this.row(provider);
    return !r ? 'bg-gray-100 text-gray-500' : r.isActive ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700';
  }

  /** Un secret déjà enregistré n'est jamais renvoyé : on l'indique dans le champ (vide = conserver). */
  secretPlaceholder(provider: string, key: string, fallback = ''): string {
    return this.row(provider)?.secretsSet?.[key] ? '•••••••• enregistré (laisser vide pour conserver)' : fallback;
  }

  loadProviders() {
    this.isLoading = true;
    this.cdr.markForCheck();
    this.http.get<any>(`${environment.apiUrl}/settings/providers`, this.options).subscribe({
      next: (res) => {
        this.rows = res?.data || [];
        const smtp = this.row('SMTP')?.publicConfig || {};
        this.smtp = { host: smtp.host || '', port: smtp.port || 587, secure: !!smtp.secure, user: smtp.user || '', pass: '', from: smtp.from || '' };
        const wa = this.row('WHATSAPP')?.publicConfig || {};
        this.wa = {
          accessToken: '', phoneNumberId: wa.phoneNumberId || '', businessAccountId: wa.businessAccountId || '',
          templateName: wa.templateName || '', templateLanguage: wa.templateLanguage || 'fr',
        };
        this.smsType = this.activeSms || 'MOCK_SMS';
        this.loadSmsForm();
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isLoading = false;
        this.popup('error', 'Erreur', err?.error?.message || 'Impossible de charger la configuration.');
        this.cdr.markForCheck();
      },
    });
  }

  /** Recharge le formulaire SMS avec la configuration enregistrée du type sélectionné. */
  loadSmsForm() {
    const p = this.row(this.smsType)?.publicConfig || {};
    this.sms = { apiKey: '', senderId: p.senderId || '', senderName: p.senderName || '', endpoint: p.endpoint || '' };
    this.cdr.markForCheck();
  }

  saveSmtp() { this.save('SMTP', this.smtp); }
  saveSms() { this.save(this.smsType, this.sms); }
  saveWhatsapp() { this.save('WHATSAPP', this.wa); }

  private save(provider: string, config: any) {
    this.isSaving = true;
    this.cdr.markForCheck();
    this.http.post<any>(`${environment.apiUrl}/settings/providers`, { provider, isActive: true, config }, this.options).subscribe({
      next: () => {
        this.isSaving = false;
        this.popup('success', 'Enregistré', 'Configuration enregistrée et chiffrée. Elle est utilisée immédiatement.');
        this.loadProviders();
        this.saved.emit();
      },
      error: (err) => {
        this.isSaving = false;
        this.popup('error', 'Erreur', err?.error?.message || "Erreur lors de l'enregistrement.");
        this.cdr.markForCheck();
      },
    });
  }

  sendTest(provider: 'EMAIL' | 'SMS' | 'WHATSAPP') {
    const to = (this.testTo[provider] || '').trim();
    if (!to) {
      this.popup('warning', 'Destinataire manquant', provider === 'EMAIL' ? 'Saisissez une adresse email.' : 'Saisissez un numéro de téléphone.');
      return;
    }
    this.testing = provider;
    this.cdr.markForCheck();
    this.http.post<any>(`${environment.apiUrl}/settings/providers/test`, { provider, to }, this.options).subscribe({
      next: (res) => {
        this.testing = '';
        this.popup('success', 'Test réussi', res?.message || 'Message de test envoyé.');
      },
      error: (err) => {
        this.testing = '';
        this.popup('error', 'Échec du test', err?.error?.message || "L'envoi de test a échoué.");
      },
    });
  }

  private popup(type: AlertType, title: string, message: string) {
    this.alertType = type;
    this.alertTitle = title;
    this.alertMessage = message;
    this.showAlert = true;
    this.cdr.markForCheck();
  }
}
