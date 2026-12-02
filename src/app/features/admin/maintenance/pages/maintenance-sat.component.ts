import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminDataService } from '../../../../core/services/admin-data.service';
import { AdminProvidersConfigComponent } from '../../settings/pages/admin-providers-config.component';

type ConsolePage = 'overview' | 'system' | 'media' | 'notifications' | 'secrets' | 'security';

/**
 * Console Super Admin (/maintenance_sat) — accès technique réservé.
 * Après connexion : vue d'ensemble, maintenance, Cloudinary, fournisseurs d'envoi,
 * variables (valeurs masquées) et journal d'audit réel.
 */
@Component({
  selector: 'app-maintenance-sat',
  standalone: true,
  imports: [CommonModule, FormsModule, AdminProvidersConfigComponent],
  template: `
  <ng-container *ngIf="!loggedIn">
    <div class="min-h-screen flex items-center justify-center p-4 bg-gray-50 relative overflow-hidden font-sans">
      <!-- Background elements -->
      <div class="absolute top-0 left-0 w-full h-[40vh] bg-[#022c16] rounded-b-[3rem] shadow-xl"></div>
      <div class="absolute top-10 left-10 w-32 h-32 bg-[#f59e0b]/20 rounded-full blur-2xl"></div>
      <div class="absolute top-20 right-20 w-48 h-48 bg-[#008d36]/20 rounded-full blur-3xl"></div>

      <div class="w-full max-w-md relative z-10 animate-fade-in-up">
        <!-- Logo & Title -->
        <div class="text-center mb-8 mt-4">
          <div class="w-20 h-20 mx-auto bg-white rounded-2xl flex items-center justify-center mb-5 shadow-lg border border-gray-100 relative overflow-hidden">
            <i class="fa-solid fa-server text-4xl text-[#f59e0b]"></i>
          </div>
          <h2 class="text-3xl font-black text-white tracking-tight drop-shadow-md">Super Admin</h2>
          <p class="text-white/90 text-sm mt-2 font-medium">Accès restreint à la maintenance système</p>
        </div>

        <!-- Login Card -->
        <div class="bg-white rounded-3xl p-8 shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-gray-100">
          <form (ngSubmit)="onLogin()" class="space-y-6">
            
            <!-- Email -->
            <div>
              <label class="block text-gray-700 text-xs font-bold mb-2 uppercase tracking-wider">Email Système</label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <i class="fa-solid fa-envelope text-gray-400"></i>
                </div>
                <input id="email" [(ngModel)]="email" name="email" type="email" required
                       placeholder="admin@jammakxeewal.com"
                       class="w-full pl-11 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#f59e0b]/50 focus:border-[#f59e0b] transition-all font-medium" />
              </div>
            </div>

            <!-- Password -->
            <div>
              <label class="block text-gray-700 text-xs font-bold mb-2 uppercase tracking-wider">Clé de sécurité</label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <i class="fa-solid fa-lock text-gray-400"></i>
                </div>
                <input id="password" [type]="showPassword ? 'text' : 'password'" [(ngModel)]="password" name="password" required
                       placeholder="••••••••"
                       class="w-full pl-11 pr-12 py-3.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#f59e0b]/50 focus:border-[#f59e0b] transition-all font-medium" />
                <button type="button" (click)="showPassword = !showPassword"
                        class="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600 transition-colors">
                  <i [class]="showPassword ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye'"></i>
                </button>
              </div>
            </div>

            <!-- Error -->
            <div *ngIf="loginError" class="flex items-center gap-3 p-4 bg-red-50 border border-red-100 rounded-xl animate-[fadeIn_0.3s_ease]">
              <i class="fa-solid fa-circle-exclamation text-red-500 text-lg"></i>
              <span class="text-sm text-red-700 font-medium">{{ loginError }}</span>
            </div>

            <!-- Submit -->
            <button type="submit" [disabled]="isLoggingIn"
                    class="w-full py-4 mt-2 bg-gradient-to-r from-[#f59e0b] to-[#d97706] text-[#022c16] font-black rounded-xl hover:from-[#fbbf24] hover:to-[#f59e0b] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm uppercase tracking-wider shadow-xl shadow-[#f59e0b]/20">
              <i [class]="isLoggingIn ? 'fa-solid fa-circle-notch fa-spin' : 'fa-solid fa-arrow-right-to-bracket'"></i>
              <span>{{ isLoggingIn ? 'Vérification...' : 'Déverrouiller le système' }}</span>
            </button>
          </form>
        </div>

        <!-- Footer -->
        <p class="text-center text-gray-500 text-xs mt-8 font-medium">
          Zone réservée. Toute tentative non autorisée est enregistrée.
        </p>
      </div>
    </div>
  </ng-container>

  <!-- CONSOLE SUPER ADMIN (après connexion) -->
  <ng-container *ngIf="loggedIn">
  <div class="sa-app">
    <div class="backdrop" [class.show]="menuOpen" (click)="menuOpen = false"></div>
    <aside class="sidebar" [class.open]="menuOpen">
      <div class="brand">
        <div class="brand-mark">JX</div>
        <div><strong>JÀMM AK XÉEWAL</strong><small>Console Super Admin</small></div>
      </div>
      <ng-container *ngFor="let group of navGroups">
        <div class="nav-label">{{ group.label }}</div>
        <nav class="nav" [attr.aria-label]="group.label">
          <button *ngFor="let item of group.items" type="button" [class.active]="page === item.id" (click)="go(item.id)">
            <i class="nav-icon" [class]="'nav-icon ' + item.icon"></i>{{ item.label }}
          </button>
        </nav>
      </ng-container>
      <div class="sidebar-bottom">
        <div class="environment">
          <small>Accès actuel</small>
          <strong><i class="dot"></i> Console privilégiée</strong>
        </div>
        <div class="sidebar-user">
          <div class="avatar">SA</div>
          <div class="min-w-0"><strong>Super administrateur</strong><small class="truncate block">{{ accountEmail || 'Accès système' }}</small></div>
        </div>
      </div>
    </aside>

    <main class="main">
      <header class="topbar">
        <div class="flex items-center gap-3">
          <button type="button" class="icon-button menu-toggle" (click)="menuOpen = true" aria-label="Ouvrir le menu"><i class="fa-solid fa-bars"></i></button>
          <div class="crumb">Administration <span class="crumb-sep">/</span><b>{{ pageTitles[page] }}</b></div>
        </div>
        <div class="top-actions">
          <button type="button" class="icon-button" (click)="loadAll()" [disabled]="isLoading" aria-label="Actualiser" title="Actualiser">
            <i class="fa-solid fa-rotate-right" [class.fa-spin]="isLoading"></i>
          </button>
          <button type="button" class="icon-button" (click)="showHelp()" aria-label="Aide" title="Aide"><i class="fa-solid fa-question"></i></button>
          <button type="button" class="btn small" (click)="logout()"><i class="fa-solid fa-arrow-right-from-bracket"></i> Déconnexion</button>
          <div class="admin-chip"><div class="avatar">SA</div><span>Super Admin</span></div>
        </div>
      </header>

      <div class="content">
        <div *ngIf="isLoading && !loadedOnce" class="empty-state"><i class="fa-solid fa-circle-notch fa-spin"></i> Chargement de la configuration…</div>

        <ng-container *ngIf="loadedOnce">

        <!-- ===================== VUE D'ENSEMBLE ===================== -->
        <section class="page" *ngIf="page === 'overview'">
          <div class="page-head">
            <div><div class="eyebrow">Centre de contrôle</div><h1>Vue d'ensemble</h1><p>Surveillez les paramètres critiques et l'état des services de la plateforme.</p></div>
            <div class="head-actions">
              <button type="button" class="btn" (click)="go('security')"><i class="fa-solid fa-shield-halved"></i> Journal & sécurité</button>
              <button type="button" class="btn primary" (click)="go('system')"><i class="fa-solid fa-gear"></i> Paramètres système</button>
            </div>
          </div>

          <div class="grid stats">
            <div class="card stat"><div class="stat-icon" [class.stat-danger]="maintenanceOn"><i class="fa-solid fa-power-off"></i></div><div><small>Mode maintenance</small><strong [class.text-danger]="maintenanceOn">{{ maintenanceOn ? 'Actif' : 'Inactif' }}</strong><em>{{ maintenanceOn ? 'Site public fermé' : 'Accès public autorisé' }}</em></div></div>
            <div class="card stat"><div class="stat-icon"><i class="fa-solid fa-cloud"></i></div><div><small>Stockage médias</small><strong>{{ status?.cloudinaryServer ? 'Opérationnel' : 'À vérifier' }}</strong><em>{{ status?.cloudinaryServer ? 'Cloudinary (serveur)' : 'Cloudinary incomplet' }}</em></div></div>
            <div class="card stat"><div class="stat-icon"><i class="fa-solid fa-paper-plane"></i></div><div><small>Fournisseurs actifs</small><strong>{{ activeProviders }} / 3</strong><em>SMTP · SMS · WhatsApp</em></div></div>
            <div class="card stat"><div class="stat-icon"><i class="fa-solid fa-key"></i></div><div><small>Variables listées</small><strong>{{ customKeys.length }}</strong><em>Valeurs masquées</em></div></div>
          </div>

          <div class="grid two-col">
            <div class="card section-card">
              <div class="section-title">
                <div><h2>État des services</h2><p>Configuration réelle lue sur le serveur</p></div>
                <span class="status" [ngClass]="allServicesOk ? 'ok' : 'warn'">{{ allServicesOk ? 'Opérationnel' : 'À configurer' }}</span>
              </div>
              <div class="service-list">
                <div class="service-row" *ngFor="let s of services">
                  <div class="service-icon"><i [class]="s.icon"></i></div>
                  <div class="service-info"><strong>{{ s.name }}</strong><small>{{ s.desc }}</small></div>
                  <span class="status" [ngClass]="s.cls">{{ s.label }}</span>
                </div>
              </div>
            </div>

            <div class="card section-card">
              <div class="section-title"><div><h2>Actions rapides</h2><p>Accédez directement aux réglages sensibles</p></div></div>
              <div class="quick-links">
                <button type="button" class="quick-link" (click)="go('system')"><span><i class="fa-solid fa-power-off"></i></span><b>Mode maintenance</b><small>Activer ou désactiver le site public</small></button>
                <button type="button" class="quick-link" (click)="go('media')"><span><i class="fa-solid fa-cloud"></i></span><b>Cloudinary</b><small>Identifiants des médias</small></button>
                <button type="button" class="quick-link" (click)="go('notifications')"><span><i class="fa-solid fa-paper-plane"></i></span><b>Notifications</b><small>Configurer les canaux d'envoi</small></button>
                <button type="button" class="quick-link" (click)="go('secrets')"><span><i class="fa-solid fa-key"></i></span><b>Variables secrètes</b><small>Gérer les clés de configuration</small></button>
              </div>
              <div *ngIf="warnings.length" class="notice red mt">
                <strong>Points de vigilance</strong>
                <ul class="warn-list"><li *ngFor="let w of warnings">{{ w }}</li></ul>
              </div>
              <div *ngIf="!warnings.length" class="notice ok mt"><strong>Aucun point de vigilance</strong>La configuration ne présente pas d'anomalie détectée.</div>
            </div>
          </div>
        </section>

        <!-- ===================== SYSTÈME & MAINTENANCE ===================== -->
        <section class="page" *ngIf="page === 'system'">
          <div class="page-head">
            <div><div class="eyebrow">Configuration générale</div><h1>Système & maintenance</h1><p>Contrôlez l'accès au site public et les paramètres globaux.</p></div>
            <span class="status ok">Console accessible</span>
          </div>
          <div class="card panel critical">
            <div class="panel-head"><div class="panel-symbol"><i class="fa-solid fa-triangle-exclamation"></i></div><div><h2>Zone critique système</h2><p>Les actions de cette section peuvent affecter l'accès à la plateforme.</p></div></div>
            <div class="toggle-line">
              <div class="toggle-text"><strong>Mode maintenance</strong><small>Si activé, les visiteurs du site public voient la page de maintenance. L'administration et cette console restent accessibles.</small></div>
              <div class="flex items-center gap-3">
                <button type="button" class="switch" role="switch" [attr.aria-checked]="maintenanceDraft" aria-label="Mode maintenance" (click)="maintenanceDraft = !maintenanceDraft"></button>
                <strong class="switch-label" [class.text-danger]="maintenanceDraft">{{ maintenanceDraft ? 'ACTIF' : 'INACTIF' }}</strong>
              </div>
            </div>
            <div class="notice red mt"><strong>Attention avant activation</strong>Tous les visiteurs perdent l'accès au site public (adhésion, signalements, sondages) jusqu'à la désactivation. L'opération est inscrite au journal d'audit.</div>
            <div class="form-footer">
              <small>{{ maintenanceDraft === maintenanceOn ? 'État actuel enregistré : ' + (maintenanceOn ? 'ACTIF' : 'INACTIF') + '.' : 'Modification non enregistrée.' }}</small>
              <button type="button" class="btn danger" (click)="applyMaintenance()" [disabled]="isSaving || maintenanceDraft === maintenanceOn">
                <i class="fa-solid" [ngClass]="isSaving ? 'fa-circle-notch fa-spin' : 'fa-check'"></i> Confirmer l'état
              </button>
            </div>
          </div>
          <div class="card panel">
            <div class="panel-head"><div class="panel-symbol"><i class="fa-solid fa-gear"></i></div><div><h2>Paramètres globaux</h2><p>Informations générales de configuration de la plateforme.</p></div></div>
            <div class="security-list">
              <div class="security-item"><span><i class="fa-solid fa-lock"></i></span><div><strong>Chiffrement des clés fournisseurs</strong><small>{{ status?.cryptoKeyDefault ? 'CRYPTO_SECRET_KEY absente : la clé par défaut (publique) est utilisée. À définir sur le serveur.' : 'CRYPTO_SECRET_KEY définie sur le serveur.' }}</small></div><span class="status ml-auto" [ngClass]="status?.cryptoKeyDefault ? 'bad' : 'ok'">{{ status?.cryptoKeyDefault ? 'À corriger' : 'OK' }}</span></div>
              <div class="security-item"><span><i class="fa-solid fa-cloud"></i></span><div><strong>Stockage des médias</strong><small>{{ status?.cloudinaryServer ? 'Cloudinary configuré sur le serveur (cloud « ' + status?.cloudNameServer + ' »).' : 'Variables CLOUDINARY_* incomplètes sur le serveur.' }}</small></div><span class="status ml-auto" [ngClass]="status?.cloudinaryServer ? 'ok' : 'bad'">{{ status?.cloudinaryServer ? 'OK' : 'À corriger' }}</span></div>
            </div>
          </div>
        </section>

        <!-- ===================== MÉDIAS & CLOUDINARY ===================== -->
        <section class="page" *ngIf="page === 'media'">
          <div class="page-head">
            <div><div class="eyebrow">Stockage & fichiers</div><h1>Médias & Cloudinary</h1><p>Configurez l'hébergement des images et des fichiers audio.</p></div>
            <span class="status" [ngClass]="status?.cloudinaryServer ? 'ok' : 'warn'">{{ status?.cloudinaryServer ? 'Serveur configuré' : 'Configuration incomplète' }}</span>
          </div>
          <div class="card panel">
            <div class="panel-head"><div class="panel-symbol"><i class="fa-solid fa-cloud"></i></div><div><h2>Configuration Cloudinary</h2><p>Identifiants du compte qui héberge les images et les audios.</p></div></div>
            <div class="notice mb">
              <strong>Identifiants utilisés aujourd'hui</strong>
              Les envois de fichiers utilisent les variables définies sur le serveur{{ status?.cloudNameServer ? ' (cloud « ' + status?.cloudNameServer + ' »)' : '' }}. Les valeurs ci-dessous sont conservées dans la base, mais ne remplacent pas encore celles du serveur.
            </div>
            <div *ngIf="cloudKeyWarning" class="notice red mb"><strong>Vérification nécessaire</strong>{{ cloudKeyWarning }}</div>
            <form class="form-grid" (ngSubmit)="saveCloudinary()" autocomplete="off">
              <div class="field"><label for="cloudName">Cloud Name</label><input id="cloudName" name="cloudName" [(ngModel)]="cloud.name" placeholder="ex. mon-cloud" autocomplete="off" /></div>
              <div class="field"><label for="cloudKey">API Key</label><input id="cloudKey" name="cloudKey" [(ngModel)]="cloud.key" [placeholder]="isSet('SECRET_CLOUDINARY_API_KEY') ? '•••••• enregistrée — saisir pour remplacer' : 'Identifiant API Cloudinary'" autocomplete="off" /></div>
              <div class="field full">
                <label for="cloudSecret">API Secret</label>
                <div class="input-wrap">
                  <input id="cloudSecret" name="cloudSecret" [type]="reveal['cloudSecret'] ? 'text' : 'password'" [(ngModel)]="cloud.secret" [placeholder]="isSet('SECRET_CLOUDINARY_API_SECRET') ? '•••••• enregistré — saisir pour renouveler' : 'Saisir le secret'" autocomplete="new-password" />
                  <button class="reveal" type="button" (click)="reveal['cloudSecret'] = !reveal['cloudSecret']" aria-label="Afficher ou masquer"><i class="fa-regular" [ngClass]="reveal['cloudSecret'] ? 'fa-eye-slash' : 'fa-eye'"></i></button>
                </div>
                <small>Un champ secret laissé vide conserve la valeur enregistrée. Les secrets ne sont jamais renvoyés au navigateur.</small>
              </div>
              <div class="field full"><div class="form-footer"><small>Chaque enregistrement est inscrit au journal d'audit (sans les valeurs).</small><button class="btn primary" type="submit" [disabled]="isSaving"><i class="fa-solid" [ngClass]="isSaving ? 'fa-circle-notch fa-spin' : 'fa-floppy-disk'"></i> Enregistrer Cloudinary</button></div></div>
            </form>
          </div>
        </section>

        <!-- ===================== NOTIFICATIONS & API ===================== -->
        <section class="page" *ngIf="page === 'notifications'">
          <div class="page-head">
            <div><div class="eyebrow">Communication sortante</div><h1>Notifications & API</h1><p>Centralisez la configuration des canaux Email, SMS et WhatsApp.</p></div>
            <span class="status" [ngClass]="activeProviders ? 'ok' : 'off'">{{ activeProviders }} fournisseur{{ activeProviders > 1 ? 's' : '' }} actif{{ activeProviders > 1 ? 's' : '' }}</span>
          </div>
          <div class="card panel">
            <div class="panel-head"><div class="panel-symbol"><i class="fa-solid fa-paper-plane"></i></div><div><h2>Fournisseurs d'envoi</h2><p>Identifiants chiffrés et pris en compte immédiatement, sans redéploiement.</p></div></div>
            <app-admin-providers-config [authToken]="token" [tabbed]="true" (saved)="loadConfig()"></app-admin-providers-config>
          </div>
        </section>

        <!-- ===================== SECRETS & VARIABLES ===================== -->
        <section class="page" *ngIf="page === 'secrets'">
          <div class="page-head">
            <div><div class="eyebrow">Coffre de configuration</div><h1>Secrets & variables</h1><p>Gérez les valeurs sensibles et les variables dynamiques de la plateforme.</p></div>
            <button type="button" class="btn primary" (click)="openEditor()"><i class="fa-solid fa-plus"></i> Ajouter une clé</button>
          </div>
          <div class="notice mb"><strong>Règle de sécurité</strong>Les valeurs sont masquées. Une valeur sensible n'est jamais renvoyée au navigateur : « Modifier » la remplace sans afficher l'ancienne.</div>

          <div class="card panel" *ngIf="editor.open" id="secretEditor">
            <div class="panel-head"><div class="panel-symbol"><i class="fa-solid fa-key"></i></div><div><h2>{{ editor.isNew ? 'Ajouter une nouvelle clé' : 'Modifier la clé : ' + editor.name }}</h2><p>{{ editor.isNew ? 'Définissez un nom unique et sa valeur.' : 'La nouvelle valeur remplace l’ancienne.' }}</p></div></div>
            <form class="form-grid" (ngSubmit)="saveEditor()" autocomplete="off">
              <div class="field"><label for="newSecretName">Nom de la clé</label><input id="newSecretName" name="newSecretName" [(ngModel)]="editor.name" [disabled]="!editor.isNew" placeholder="NOM_DE_LA_CLE (ex. SMTP_PASSWORD)" autocomplete="off" /></div>
              <div class="field">
                <label for="newSecretValue">Valeur</label>
                <div class="input-wrap">
                  <input id="newSecretValue" name="newSecretValue" [type]="reveal['editor'] ? 'text' : 'password'" [(ngModel)]="editor.value" placeholder="Saisir la nouvelle valeur" autocomplete="new-password" />
                  <button class="reveal" type="button" (click)="reveal['editor'] = !reveal['editor']" aria-label="Afficher ou masquer"><i class="fa-regular" [ngClass]="reveal['editor'] ? 'fa-eye-slash' : 'fa-eye'"></i></button>
                </div>
              </div>
              <div class="field full"><div class="form-footer"><button class="btn" type="button" (click)="editor.open = false">Annuler</button><button class="btn primary" type="submit" [disabled]="isSaving"><i class="fa-solid" [ngClass]="isSaving ? 'fa-circle-notch fa-spin' : 'fa-floppy-disk'"></i> Enregistrer</button></div></div>
            </form>
          </div>

          <div class="card panel">
            <div class="section-title">
              <div><h2>Variables enregistrées</h2><p>Paramètres stockés en base (hors maintenance et Cloudinary).</p></div>
              <span class="status warn">{{ customKeys.length }} clé{{ customKeys.length > 1 ? 's' : '' }}</span>
            </div>
            <div *ngIf="!customKeys.length" class="empty-state">Aucune variable enregistrée.</div>
            <div class="table-wrap" *ngIf="customKeys.length">
              <table>
                <thead><tr><th>Nom de la clé</th><th>Valeur</th><th>État</th><th>Actions</th></tr></thead>
                <tbody>
                  <tr *ngFor="let key of customKeys">
                    <td class="key-name">{{ key }}</td>
                    <td class="masked">••••••••••••</td>
                    <td><span class="status" [ngClass]="keyState(key).cls">{{ keyState(key).label }}</span></td>
                    <td><div class="row-actions">
                      <button type="button" class="btn small" (click)="openEditor(key)">Modifier</button>
                      <button type="button" class="btn small btn-del" (click)="deleteKey(key)" [attr.aria-label]="'Supprimer ' + key"><i class="fa-solid fa-trash-can"></i></button>
                    </div></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <!-- ===================== SÉCURITÉ & AUDIT ===================== -->
        <section class="page" *ngIf="page === 'security'">
          <div class="page-head">
            <div><div class="eyebrow">Protection & traçabilité</div><h1>Sécurité & audit</h1><p>Encadrez les opérations sensibles de la console Super Admin.</p></div>
            <span class="status ok">Journal actif</span>
          </div>
          <div class="grid two-col">
            <div class="card panel">
              <div class="panel-head"><div class="panel-symbol"><i class="fa-solid fa-shield-halved"></i></div><div><h2>Contrôles en place</h2><p>Garde-fous de l'administration de production.</p></div></div>
              <div class="security-list">
                <div class="security-item" *ngFor="let c of controls">
                  <span><i [class]="c.icon"></i></span>
                  <div><strong>{{ c.title }}</strong><small>{{ c.desc }}</small></div>
                  <span class="status ml-auto" [ngClass]="c.done ? 'ok' : 'warn'">{{ c.done ? 'Actif' : 'À prévoir' }}</span>
                </div>
              </div>
            </div>
            <div class="card panel">
              <div class="panel-head">
                <div class="panel-symbol"><i class="fa-solid fa-list-check"></i></div>
                <div class="flex-1"><h2>Journal des opérations</h2><p>Dernières actions enregistrées par le serveur (non modifiable).</p></div>
              </div>
              <div class="audit-filters">
                <button type="button" *ngFor="let c of auditCategories" class="tab" [class.active]="auditCategory === c.id" (click)="setAuditCategory(c.id)">{{ c.label }}</button>
              </div>
              <div *ngIf="auditLoading" class="empty-state"><i class="fa-solid fa-circle-notch fa-spin"></i> Chargement du journal…</div>
              <div *ngIf="!auditLoading && auditError" class="notice red">{{ auditError }}</div>
              <div *ngIf="!auditLoading && !auditError && !auditLogs.length" class="empty-state">Aucune opération enregistrée pour ce filtre.</div>
              <div *ngIf="!auditLoading && auditLogs.length" class="audit-list">
                <div class="audit-row" *ngFor="let l of auditLogs">
                  <span class="sev" [ngClass]="'sev-' + (l.severity || 'INFO').toLowerCase()"></span>
                  <div class="min-w-0 flex-1">
                    <strong>{{ actionLabel(l.action) }}</strong>
                    <small>{{ l.actorName || l.actorEmail || 'Système' }} · {{ l.entityType }}<ng-container *ngIf="l.entityId && l.entityId !== 'multiple'"> · {{ l.entityId | slice:0:24 }}</ng-container></small>
                  </div>
                  <time>{{ l.createdAt | date:'dd/MM HH:mm' }}</time>
                </div>
              </div>
            </div>
          </div>
        </section>
        </ng-container>

        <div class="page-foot">JÀMM AK XÉEWAL · Console Super Admin</div>
      </div>
    </main>
  </div>
  <div class="toast" [class.show]="toastVisible" [class.toast-error]="toastError" role="status" aria-live="polite">{{ toastMessage }}</div>
  </ng-container>
  `,
  styles: [`
:host{--forest:#073b29;--forest-2:#0b5037;--green:#159563;--green-2:#e8f5ee;--ink:#172b22;--muted:#74847b;--line:#e3ebe6;--danger:#dc4545;--danger-bg:#fff1f0;--amber-bg:#fff6e8;--shadow:0 10px 28px rgba(12,48,31,.07);--radius:18px;display:block}
.sa-app{min-height:100vh;background:#f4f7f5;color:var(--ink);font-size:14px;line-height:1.5}
.sa-app button{cursor:pointer}
.sidebar{position:fixed;inset:0 auto 0 0;width:264px;background:var(--forest);color:#eaf4ee;padding:24px 16px;display:flex;flex-direction:column;z-index:30;transition:transform .25s ease;overflow-y:auto}
.brand{display:flex;align-items:center;gap:12px;padding:2px 10px 26px;border-bottom:1px solid rgba(255,255,255,.12)}
.brand-mark{width:42px;height:42px;border-radius:13px;background:#fff;color:var(--forest);display:grid;place-items:center;font-weight:900;font-size:17px;letter-spacing:-1px;flex:none}
.brand strong{display:block;font-size:14px;letter-spacing:.3px}.brand small{display:block;color:#a9c8b8;margin-top:2px;font-size:11px}
.nav-label{margin:24px 10px 9px;color:#91b4a1;font-size:10px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase}
.nav{display:grid;gap:5px}
.nav button{border:0;background:transparent;color:#c1d8cb;display:flex;align-items:center;gap:12px;text-align:left;padding:11px 12px;border-radius:11px;font-weight:650;font-size:13px;transition:.18s}
.nav button:hover{background:rgba(255,255,255,.08);color:#fff}
.nav button.active{background:#e9f6ef;color:#075033;box-shadow:inset 3px 0 0 #21a66f}
.nav-icon{width:20px;text-align:center;font-size:15px}
.sidebar-bottom{margin-top:auto;padding-top:20px}
.environment{border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);border-radius:13px;padding:12px;margin-bottom:12px}
.environment small{display:block;color:#a7c7b5;font-size:10px;text-transform:uppercase;letter-spacing:.8px}
.environment strong{display:flex;align-items:center;gap:7px;margin-top:5px;font-size:12px}
.dot{width:7px;height:7px;border-radius:50%;background:#42d392;display:inline-block}
.sidebar-user{display:flex;align-items:center;gap:10px;padding:10px}
.avatar{width:34px;height:34px;border-radius:50%;background:#d7eee1;color:#075033;display:grid;place-items:center;font-weight:800;flex:none;font-size:12px}
.sidebar-user strong{display:block;font-size:12px}.sidebar-user small{color:#a9c8b8;font-size:10px}
.main{margin-left:264px;min-height:100vh}
.topbar{height:72px;background:#fff;border-bottom:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;padding:0 34px;position:sticky;top:0;z-index:20}
.crumb{font-size:12px;color:var(--muted)}.crumb b{color:var(--ink)}.crumb-sep{padding:0 7px;color:#b2beb7}
.top-actions{display:flex;align-items:center;gap:12px}
.icon-button{width:38px;height:38px;border:1px solid var(--line);border-radius:11px;background:#fff;color:#52635a;display:grid;place-items:center;flex:none}
.icon-button:disabled{opacity:.5}
.admin-chip{display:flex;align-items:center;gap:9px;padding-left:12px;border-left:1px solid var(--line)}
.admin-chip .avatar{width:31px;height:31px}.admin-chip span{font-size:12px;font-weight:700}
.menu-toggle{display:none}
.content{max-width:1480px;margin:0 auto;padding:30px 34px 56px}
.page-head{display:flex;align-items:flex-start;justify-content:space-between;gap:20px;margin-bottom:24px}
.eyebrow{font-size:10px;color:var(--green);font-weight:850;letter-spacing:1.3px;text-transform:uppercase;margin-bottom:7px}
.page-head h1{margin:0;font-size:25px;line-height:1.2;letter-spacing:-.7px;font-weight:800}
.page-head p{margin:7px 0 0;color:var(--muted);font-size:13px}
.head-actions{display:flex;gap:9px;align-items:center}
.btn{border:1px solid var(--line);background:#fff;color:var(--ink);border-radius:10px;padding:10px 14px;font-size:12px;font-weight:750;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:40px;white-space:nowrap}
.btn:hover{border-color:#b8d5c4;background:#fbfefc}
.btn.primary{background:var(--forest-2);border-color:var(--forest-2);color:#fff}.btn.primary:hover{background:#0a6241}
.btn.danger{background:var(--danger);border-color:var(--danger);color:#fff}
.btn.small{min-height:33px;padding:7px 10px;font-size:11px}
.btn.btn-del{color:#bf3434}.btn.btn-del:hover{background:var(--danger-bg);border-color:#f5d2cf}
.btn:disabled{opacity:.5;cursor:not-allowed}
.grid{display:grid;gap:16px}
.stats{grid-template-columns:repeat(4,minmax(0,1fr));margin-bottom:19px}
.card{background:#fff;border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow)}
.stat{padding:18px;display:flex;align-items:center;gap:14px}
.stat-icon{width:43px;height:43px;display:grid;place-items:center;border-radius:13px;background:var(--green-2);color:var(--forest-2);font-size:18px;flex:none}
.stat-icon.stat-danger{background:var(--danger-bg);color:var(--danger)}
.stat small{display:block;color:var(--muted);font-size:11px;font-weight:650}
.stat strong{display:block;font-size:21px;line-height:1.15;margin-top:3px;letter-spacing:-.5px;font-weight:800}
.stat em{font-style:normal;color:var(--muted);font-size:10px}
.text-danger{color:#bf3434 !important}
.two-col{grid-template-columns:minmax(0,1.35fr) minmax(280px,.85fr)}
.section-card{padding:21px}
.section-title{display:flex;align-items:flex-start;justify-content:space-between;gap:15px;margin-bottom:18px}
.section-title h2{font-size:15px;margin:0;letter-spacing:-.2px;font-weight:800}
.section-title p{margin:4px 0 0;color:var(--muted);font-size:11px;letter-spacing:0;word-spacing:normal}
.status{display:inline-flex;align-items:center;gap:6px;padding:5px 9px;border-radius:100px;font-size:9px;letter-spacing:.4px;font-weight:850;text-transform:uppercase;white-space:nowrap;background:#eff2f0;color:#718078;flex:none}
.status.ok{background:#e7f6ed;color:#157447}.status.warn{background:var(--amber-bg);color:#98600b}
.status.off{background:#f1f3f2;color:#68766f}.status.bad{background:#fff0ef;color:#bf3434}
.ml-auto{margin-left:auto}
.service-row{display:flex;align-items:center;gap:12px;padding:13px 0;border-top:1px solid #edf1ee}
.service-row:first-child{border-top:0}
.service-icon{width:36px;height:36px;border-radius:11px;background:#f2f7f4;color:var(--forest-2);display:grid;place-items:center;font-size:15px;flex:none}
.service-info{flex:1;min-width:0}.service-info strong{display:block;font-size:12px}
.service-info small{display:block;color:var(--muted);font-size:10px;margin-top:2px}
.service-row .status{margin-left:auto}
.notice{padding:14px;border-radius:13px;background:#fff7eb;border:1px solid #f4e1bf;color:#81510d;font-size:11px}
.notice strong{display:block;margin-bottom:4px}
.notice.red{background:var(--danger-bg);border-color:#f5d2cf;color:#9c3330}
.notice.ok{background:#eef8f2;border-color:#d3ebdc;color:#1d6a43}
.warn-list{margin:0;padding-left:16px;display:grid;gap:4px}
.mt{margin-top:15px}.mb{margin-bottom:18px}
.quick-links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.quick-link{border:1px solid var(--line);border-radius:12px;padding:13px;text-align:left;background:#fff;color:var(--ink)}
.quick-link:hover{border-color:#a9d3ba;background:#fbfefc}
.quick-link b{display:block;font-size:11px;margin-bottom:4px}.quick-link small{color:var(--muted);font-size:10px}
.quick-link span{font-size:16px;display:block;margin-bottom:8px;color:var(--forest-2)}
.page{display:block;animation:fade .2s ease}
@keyframes fade{from{opacity:.45;transform:translateY(4px)}to{opacity:1;transform:none}}
.panel{padding:23px;margin-bottom:17px}
.panel-head{display:flex;align-items:flex-start;gap:13px;margin-bottom:21px}
.panel-symbol{width:42px;height:42px;border-radius:13px;background:var(--green-2);color:var(--forest-2);display:grid;place-items:center;font-size:17px;flex:none}
.panel-head h2{margin:0;font-size:16px;font-weight:800}.panel-head p{margin:4px 0 0;color:var(--muted);font-size:11px}
.form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.field{display:grid;gap:7px;min-width:0}.field.full{grid-column:1/-1}
.field label{font-size:11px;font-weight:800;color:#42534a}
.field small{font-size:10px;color:var(--muted);line-height:1.5}
.input-wrap{position:relative}
.field input,.field select{width:100%;border:1px solid #dce6df;border-radius:10px;min-height:43px;padding:10px 12px;color:var(--ink);background:#fff;outline:none;transition:.18s;font-size:13px}
.field input:disabled{background:#f4f7f5;color:#56665d}
.field input:focus{border-color:#66b88c;box-shadow:0 0 0 3px rgba(21,149,99,.1)}
.field input::placeholder{color:#a4b0a9}
.input-wrap input{padding-right:42px}
.reveal{position:absolute;right:7px;top:50%;transform:translateY(-50%);border:0;background:transparent;color:#718078;width:30px;height:30px}
.form-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:20px;padding-top:17px;border-top:1px solid var(--line)}
.form-footer small{color:var(--muted);font-size:10px}
.toggle-line{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:17px;border:1px solid var(--line);border-radius:14px;background:#fbfdfb}
.toggle-text strong{display:block;font-size:13px}.toggle-text small{display:block;color:var(--muted);font-size:10px;margin-top:3px}
.switch{width:48px;height:27px;border:0;border-radius:30px;background:#cad5ce;padding:3px;display:flex;align-items:center;flex:none;transition:.2s}
.switch:after{content:"";width:21px;height:21px;background:#fff;border-radius:50%;box-shadow:0 1px 3px #0002;transition:.2s}
.switch[aria-checked="true"]{background:var(--danger)}
.switch[aria-checked="true"]:after{transform:translateX(21px)}
.switch-label{font-size:11px;color:var(--muted);min-width:52px}
.critical{border-left:4px solid var(--danger)}
.critical .panel-symbol{background:#fff0ef;color:var(--danger)}
.tab{border:0;background:transparent;color:var(--muted);font-size:11px;font-weight:800;padding:8px 12px;border-radius:9px;white-space:nowrap}
.tab.active{background:var(--green-2);color:#075b3b}
.audit-filters{display:flex;gap:6px;overflow-x:auto;margin:-6px 0 14px;padding-bottom:4px;scrollbar-width:none}
.audit-filters::-webkit-scrollbar{display:none}
.table-wrap{overflow:auto;border:1px solid var(--line);border-radius:13px}
table{width:100%;border-collapse:collapse;min-width:520px}
th,td{text-align:left;padding:13px 15px;border-bottom:1px solid #edf1ee;font-size:11px}
th{color:var(--muted);background:#f8faf8;font-size:9px;text-transform:uppercase;letter-spacing:.7px}
tbody tr:last-child td{border-bottom:0}
.key-name{font-weight:800;font-family:ui-monospace,SFMono-Regular,monospace}
.masked{letter-spacing:2px;color:#829088}
.row-actions{display:flex;gap:7px}
.security-list{display:grid;gap:10px}
.security-item{display:flex;align-items:flex-start;gap:11px;padding:13px;border:1px solid var(--line);border-radius:12px}
.security-item>span:first-child{font-size:15px;color:var(--forest-2);width:20px;text-align:center;flex:none}
.security-item strong{display:block;font-size:11px}
.security-item small{display:block;font-size:10px;color:var(--muted);margin-top:3px}
.audit-list{display:grid}
.audit-row{display:flex;align-items:center;gap:11px;padding:11px 2px;border-top:1px solid #edf1ee}
.audit-row:first-child{border-top:0}
.audit-row strong{display:block;font-size:11px}
.audit-row small{display:block;font-size:10px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.audit-row time{font-size:10px;color:var(--muted);white-space:nowrap;flex:none}
.sev{width:8px;height:8px;border-radius:50%;background:#9aa9a1;flex:none}
.sev-critical{background:var(--danger)}.sev-high{background:#e0a020}.sev-info{background:#42b883}
.empty-state{padding:25px;text-align:center;color:var(--muted);font-size:11px;background:#fafcfb;border:1px dashed #dce6df;border-radius:12px}
.toast{position:fixed;right:24px;bottom:24px;max-width:min(390px,calc(100vw - 32px));background:#123d2d;color:#fff;border-radius:12px;padding:13px 16px;box-shadow:0 12px 35px #001b0f40;z-index:100;opacity:0;transform:translateY(12px);pointer-events:none;transition:.25s;font-size:12px}
.toast.show{opacity:1;transform:none}
.toast.toast-error{background:#8f2424}
.backdrop{display:none}
.page-foot{color:#8a9990;font-size:10px;text-align:center;padding:24px 0 0}
@media(max-width:1100px){.sidebar{width:235px}.main{margin-left:235px}.content{padding:26px 24px 45px}.topbar{padding:0 24px}.stats{grid-template-columns:repeat(2,minmax(0,1fr))}.two-col{grid-template-columns:1fr}}
@media(max-width:760px){.sidebar{width:min(290px,86vw);transform:translateX(-105%);box-shadow:18px 0 45px #00190c2b}.sidebar.open{transform:translateX(0)}.backdrop.show{display:block;position:fixed;inset:0;background:#061d14a6;z-index:25}.main{margin-left:0}.topbar{height:62px;padding:0 15px}.menu-toggle{display:grid}.crumb{display:none}.top-actions{gap:8px}.admin-chip{padding-left:8px}.admin-chip span{display:none}.content{padding:22px 15px 38px}.page-head{display:block;margin-bottom:19px}.page-head h1{font-size:22px}.page-head p{font-size:12px}.page-head>.status,.page-head>.btn{margin-top:12px}.head-actions{margin-top:14px}.head-actions .btn{flex:1}.stats{gap:10px}.stat{padding:13px;gap:10px}.stat-icon{width:36px;height:36px;font-size:15px}.stat strong{font-size:18px}.stat small{font-size:10px}.section-card{padding:16px}.panel{padding:17px}.form-grid{grid-template-columns:1fr}.field.full{grid-column:auto}.form-footer{align-items:stretch;flex-direction:column}.form-footer .btn{width:100%}.toggle-line{padding:13px}.service-row{align-items:flex-start}.service-row .status{font-size:8px}.page-foot{text-align:left}.toast{right:16px;bottom:16px}.top-actions .btn.small{padding:7px 9px}}
@media(max-width:390px){.stats{grid-template-columns:1fr 1fr}.stat{align-items:flex-start;flex-direction:column}.quick-links{grid-template-columns:1fr}.page-head h1{font-size:20px}.top-actions .btn.small span{display:none}}
  `],
})

export class MaintenanceSatComponent implements OnInit, OnDestroy {
  // --- Connexion ---
  loggedIn = false;
  email = '';
  password = '';
  isLoggingIn = false;
  loginError = '';
  showPassword = false;
  token = '';
  accountEmail = '';

  // --- Console ---
  page: ConsolePage = 'overview';
  menuOpen = false;
  isLoading = false;
  loadedOnce = false;
  isSaving = false;

  config: Record<string, string> = {};
  secretKeys = new Set<string>();
  warnings: string[] = [];
  status: any = null;

  maintenanceDraft = false;
  cloud = { name: '', key: '', secret: '' };
  reveal: Record<string, boolean> = {};
  editor = { open: false, isNew: true, name: '', value: '' };

  auditLogs: any[] = [];
  auditLoading = false;
  auditError = '';
  auditCategory = 'ALL';
  readonly auditCategories = [
    { id: 'ALL', label: 'Tout' },
    { id: 'SECURITY', label: 'Sécurité' },
    { id: 'SYSTEM', label: 'Système' },
    { id: 'MEMBERS', label: 'Adhérents' },
    { id: 'FINANCE', label: 'Finance' },
  ];

  toastMessage = '';
  toastVisible = false;
  toastError = false;
  private toastTimer: any;

  readonly pageTitles: Record<ConsolePage, string> = {
    overview: "Vue d'ensemble",
    system: 'Système & maintenance',
    media: 'Médias & Cloudinary',
    notifications: 'Notifications & API',
    secrets: 'Secrets & variables',
    security: 'Sécurité & audit',
  };

  readonly navGroups: { label: string; items: { id: ConsolePage; label: string; icon: string }[] }[] = [
    { label: 'Pilotage', items: [{ id: 'overview', label: "Vue d'ensemble", icon: 'fa-solid fa-table-cells-large' }] },
    {
      label: 'Configuration',
      items: [
        { id: 'system', label: 'Système & maintenance', icon: 'fa-solid fa-gear' },
        { id: 'media', label: 'Médias & Cloudinary', icon: 'fa-solid fa-cloud' },
        { id: 'notifications', label: 'Notifications & API', icon: 'fa-solid fa-paper-plane' },
        { id: 'secrets', label: 'Secrets & variables', icon: 'fa-solid fa-key' },
      ],
    },
    { label: 'Contrôle', items: [{ id: 'security', label: 'Sécurité & audit', icon: 'fa-solid fa-shield-halved' }] },
  ];

  /** Clés affichées dans leurs propres pages (pas dans « Secrets & variables »). */
  private readonly baseKeys = ['MAINTENANCE_MODE', 'SECRET_CLOUDINARY_CLOUD_NAME', 'SECRET_CLOUDINARY_API_KEY', 'SECRET_CLOUDINARY_API_SECRET'];

  constructor(private adminData: AdminDataService, private cdr: ChangeDetectorRef) {}

  ngOnInit() {
    const storedToken = localStorage.getItem('maintenance_sat_token');
    if (storedToken) {
      this.token = storedToken;
      this.accountEmail = localStorage.getItem('maintenance_sat_email') || '';
      this.loggedIn = true;
      // Section ouverte conservée dans l'adresse (#secrets…) : un rechargement y revient
      const fromHash = (typeof window !== 'undefined' ? window.location.hash.slice(1) : '') as ConsolePage;
      if (fromHash in this.pageTitles) this.page = fromHash;
      this.loadAll();
    }
  }

  ngOnDestroy() {
    clearTimeout(this.toastTimer);
  }

  // ---------------- Connexion ----------------
  onLogin() {
    this.isLoggingIn = true;
    this.loginError = '';
    this.adminData.maintenanceLogin({ email: this.email, password: this.password }).subscribe({
      next: (res) => {
        this.isLoggingIn = false;
        if (res.success && res.token) {
          this.token = res.token;
          this.accountEmail = this.email.trim().toLowerCase();
          localStorage.setItem('maintenance_sat_token', this.token);
          localStorage.setItem('maintenance_sat_email', this.accountEmail);
          this.password = '';
          this.loggedIn = true;
          this.page = 'overview';
          this.loadAll();
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoggingIn = false;
        this.loginError = err?.status === 429
          ? 'Trop de tentatives. Réessayez dans 15 minutes.'
          : 'Accès refusé. Identifiants invalides.';
        this.cdr.detectChanges();
      },
    });
  }

  logout(message = '') {
    this.loggedIn = false;
    this.loadedOnce = false;
    this.token = '';
    this.config = {};
    this.secretKeys.clear();
    this.auditLogs = [];
    this.menuOpen = false;
    localStorage.removeItem('maintenance_sat_token');
    localStorage.removeItem('maintenance_sat_email');
    this.email = '';
    this.password = '';
    this.loginError = message;
    this.cdr.detectChanges();
  }

  private handleAuthError(err: any): boolean {
    if (err?.status === 401 || err?.status === 403) {
      this.logout(err?.error?.message || 'Session expirée, reconnectez-vous.');
      return true;
    }
    return false;
  }

  // ---------------- Navigation ----------------
  go(page: ConsolePage) {
    this.page = page;
    this.menuOpen = false;
    if (typeof window !== 'undefined') history.replaceState(null, '', page === 'overview' ? window.location.pathname : '#' + page);
    if (page === 'security' && !this.auditLogs.length && !this.auditLoading) this.loadAudit();
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  showHelp() {
    this.toast("Les modifications sont appliquées en direct et inscrites au journal d'audit. Les secrets ne sont jamais réaffichés.");
  }

  // ---------------- Chargement ----------------
  loadAll() {
    this.loadConfig();
    if (this.page === 'security') this.loadAudit();
  }

  loadConfig() {
    this.isLoading = true;
    this.adminData.maintenanceGetConfig(this.token).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res?.success) {
          this.config = res.data || {};
          this.secretKeys = new Set(res.secretKeys || []);
          this.warnings = res.warnings || [];
          this.status = res.status || null;
          this.maintenanceDraft = this.maintenanceOn;
          this.cloud = { name: this.config['SECRET_CLOUDINARY_CLOUD_NAME'] || '', key: '', secret: '' };
          this.loadedOnce = true;
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.isLoading = false;
        if (!this.handleAuthError(err)) this.toast('Impossible de charger la configuration.', true);
        this.cdr.detectChanges();
      },
    });
  }

  loadAudit() {
    this.auditLoading = true;
    this.auditError = '';
    this.adminData.maintenanceGetAudit(this.token, { limit: 20, category: this.auditCategory }).subscribe({
      next: (res) => {
        this.auditLoading = false;
        this.auditLogs = res?.data || [];
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.auditLoading = false;
        if (!this.handleAuthError(err)) this.auditError = err?.error?.message || 'Impossible de charger le journal.';
        this.cdr.detectChanges();
      },
    });
  }

  setAuditCategory(id: string) {
    this.auditCategory = id;
    this.loadAudit();
  }

  // ---------------- Données calculées ----------------
  get maintenanceOn(): boolean {
    return this.config['MAINTENANCE_MODE'] === 'true';
  }

  get customKeys(): string[] {
    return Object.keys(this.config).filter((k) => !this.baseKeys.includes(k)).sort((a, b) => a.localeCompare(b));
  }

  get activeProviders(): number {
    const p = this.status?.providers || {};
    return (p.smtp ? 1 : 0) + (p.sms && p.sms !== 'MOCK_SMS' ? 1 : 0) + (p.whatsapp ? 1 : 0);
  }

  get services() {
    const p = this.status?.providers || {};
    const smsLabel = p.sms === 'ORANGE_SMS' ? 'Orange SMS' : p.sms === 'CUSTOM_SMS' ? 'API perso.' : p.sms === 'MOCK_SMS' ? 'Simulation' : 'Non configuré';
    return [
      { icon: 'fa-solid fa-envelope', name: 'Serveur SMTP', desc: 'Envoi des courriels transactionnels', label: p.smtp ? 'Actif' : 'Non configuré', cls: p.smtp ? 'ok' : 'off' },
      { icon: 'fa-solid fa-comment-sms', name: 'Fournisseur SMS', desc: 'Simulation, Orange SMS ou API personnalisée', label: smsLabel, cls: p.sms && p.sms !== 'MOCK_SMS' ? 'ok' : p.sms ? 'warn' : 'off' },
      { icon: 'fa-brands fa-whatsapp', name: 'WhatsApp Business', desc: 'Jeton, numéro et compte Business', label: p.whatsapp ? 'Actif' : 'Non configuré', cls: p.whatsapp ? 'ok' : 'off' },
      { icon: 'fa-solid fa-cloud', name: 'Cloudinary', desc: 'Hébergement des images et des audios', label: this.status?.cloudinaryServer ? 'Opérationnel' : 'Incomplet', cls: this.status?.cloudinaryServer ? 'ok' : 'bad' },
    ];
  }

  get allServicesOk(): boolean {
    return this.services.every((s) => s.cls === 'ok');
  }

  get cloudKeyWarning(): string {
    return this.warnings.find((w) => w.includes('Cloudinary')) || '';
  }

  get controls() {
    return [
      { icon: 'fa-solid fa-user-lock', title: 'Blocage des connexions', desc: 'Après 5 échecs, le compte est bloqué 15 minutes (console comprise).', done: true },
      { icon: 'fa-solid fa-receipt', title: "Journal d'audit", desc: "Administrateur, action, date et adresse IP tracés côté serveur, sans les valeurs secrètes.", done: true },
      { icon: 'fa-solid fa-user-shield', title: 'Permissions par rôle', desc: 'Chaque admin n’accède qu’à ses droits ; les fournisseurs sont réservés à cette console.', done: true },
      { icon: 'fa-solid fa-lock', title: 'Chiffrement des clés', desc: status_crypto(this.status), done: !this.status?.cryptoKeyDefault },
      { icon: 'fa-solid fa-mobile-screen', title: 'Double authentification (MFA)', desc: 'Demander un second facteur avant les opérations critiques.', done: false },
      { icon: 'fa-solid fa-arrows-rotate', title: 'Rotation des identifiants', desc: 'Renouveler régulièrement les clés API et jetons, et révoquer ceux compromis.', done: false },
    ];
  }

  isSet(key: string): boolean {
    return this.secretKeys.has(key);
  }

  keyState(key: string): { label: string; cls: string } {
    if (/password|passwd/i.test(key)) return { label: 'À revoir', cls: 'warn' };
    if (this.secretKeys.has(key)) return { label: 'Secret', cls: 'ok' };
    return { label: 'Présente', cls: 'ok' };
  }

  actionLabel(action: string): string {
    const labels: Record<string, string> = {
      MAINTENANCE_MODE_ENABLED: 'Mode maintenance activé',
      MAINTENANCE_MODE_DISABLED: 'Mode maintenance désactivé',
      SYSTEM_CONFIG_UPDATED: 'Configuration système modifiée',
      SYSTEM_CONFIG_KEY_DELETED: 'Clé de configuration supprimée',
      NOTIFICATION_PROVIDER_CONFIGURED: "Fournisseur d'envoi configuré",
    };
    if (labels[action]) return labels[action];
    const text = (action || '').replace(/_/g, ' ').toLowerCase();
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  // ---------------- Enregistrements ----------------
  private save(payload: Record<string, string>, success: string, after?: () => void) {
    this.isSaving = true;
    this.adminData.maintenanceSetConfig(this.token, payload).subscribe({
      next: (res) => {
        this.isSaving = false;
        this.toast(res?.changed?.length === 0 ? 'Aucune modification à enregistrer.' : success);
        after?.();
        this.loadConfig();
        if (this.auditLogs.length || this.page === 'security') this.loadAudit();
      },
      error: (err) => {
        this.isSaving = false;
        if (!this.handleAuthError(err)) this.toast(err?.error?.message || "Erreur lors de l'enregistrement.", true);
        this.cdr.detectChanges();
      },
    });
  }

  applyMaintenance() {
    const on = this.maintenanceDraft;
    if (on && !confirm('Activer le mode maintenance ?\n\nLe site public sera fermé pour tous les visiteurs jusqu’à sa désactivation.')) return;
    this.save({ MAINTENANCE_MODE: on ? 'true' : 'false' }, on ? 'Mode maintenance ACTIVÉ : le site public est fermé.' : 'Mode maintenance désactivé : le site public est rouvert.');
  }

  saveCloudinary() {
    const payload: Record<string, string> = { SECRET_CLOUDINARY_CLOUD_NAME: this.cloud.name.trim() };
    if (this.cloud.key.trim()) payload['SECRET_CLOUDINARY_API_KEY'] = this.cloud.key.trim();
    if (this.cloud.secret.trim()) payload['SECRET_CLOUDINARY_API_SECRET'] = this.cloud.secret.trim();
    this.save(payload, 'Identifiants Cloudinary enregistrés.');
  }

  openEditor(key?: string) {
    this.editor = { open: true, isNew: !key, name: key || '', value: '' };
    this.reveal['editor'] = false;
    setTimeout(() => document.getElementById('secretEditor')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }

  saveEditor() {
    const name = this.editor.name.trim();
    const value = this.editor.value;
    if (this.editor.isNew) {
      if (!/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(name)) {
        this.toast('Nom invalide : lettres, chiffres et « _ » uniquement, en commençant par une lettre.', true);
        return;
      }
      if (name in this.config) {
        this.toast(`La clé « ${name} » existe déjà : utilisez « Modifier ».`, true);
        return;
      }
    }
    if (!value.trim()) {
      this.toast('Saisissez une valeur.', true);
      return;
    }
    this.save({ [name]: value }, `Clé « ${name} » enregistrée.`, () => (this.editor = { open: false, isNew: true, name: '', value: '' }));
  }

  deleteKey(key: string) {
    if (!confirm(`Supprimer définitivement la clé « ${key} » ?`)) return;
    this.adminData.maintenanceDeleteConfigKey(this.token, key).subscribe({
      next: () => {
        this.toast(`Clé « ${key} » supprimée.`);
        this.loadConfig();
      },
      error: (err) => {
        if (!this.handleAuthError(err)) this.toast(err?.error?.message || 'Erreur lors de la suppression.', true);
      },
    });
  }

  // ---------------- Notification ----------------
  private toast(message: string, error = false) {
    this.toastMessage = message;
    this.toastError = error;
    this.toastVisible = true;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastVisible = false;
      this.cdr.detectChanges();
    }, 3800);
    this.cdr.detectChanges();
  }
}

function status_crypto(status: any): string {
  if (!status) return 'État inconnu.';
  return status.cryptoKeyDefault
    ? 'CRYPTO_SECRET_KEY absente sur le serveur : la clé par défaut est utilisée.'
    : 'Clés des fournisseurs chiffrées en AES-256 avec la clé du serveur.';
}
