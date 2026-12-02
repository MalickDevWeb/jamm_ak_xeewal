import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, shareReplay, throwError } from 'rxjs';
import { tap, catchError, map } from 'rxjs/operators';

import { environment } from '../../../environments/environment';

export interface Option {
  id: string;
  type: string;
  value: string;
  label: string;
  ordre: number;
  actif: boolean;
}

interface CacheEntry {
  data: any;
  timestamp: number;
}

const CACHE_TTL_MS = 30 * 1000; // 30 secondes

@Injectable({ providedIn: 'root' })
export class AdminDataService {
  private apiUrl = environment.apiUrl;
  private cache = new Map<string, CacheEntry>();
  private inFlight = new Map<string, Observable<any>>();

  constructor(private http: HttpClient) {}

  private getCached(key: string, request$: Observable<any>): Observable<any> {
    const entry = this.cache.get(key);
    if (entry && (Date.now() - entry.timestamp) < CACHE_TTL_MS) {
      return of(entry.data); // Données en cache → instantané
    }

    const running = this.inFlight.get(key);
    if (running) {
      return running; // Mutualise les requêtes en vol
    }

    const req$ = request$.pipe(
      tap(data => {
        this.cache.set(key, { data, timestamp: Date.now() });
        this.inFlight.delete(key);
      }),
      catchError(err => {
        this.inFlight.delete(key);
        return throwError(() => err);
      }),
      shareReplay(1)
    );

    this.inFlight.set(key, req$);
    return req$;
  }

  invalidate(key: string) {
    this.cache.delete(key);
    this.inFlight.delete(key);
  }

  invalidateAll() {
    this.cache.clear();
    this.inFlight.clear();
  }

  // GET avec cache
  getAdherents(forceRefresh: boolean = false): Observable<any> {
    if (forceRefresh) {
      this.invalidate('adherents');
    }
    return this.getCached('adherents', this.http.get(`${this.apiUrl}/adherents`));
  }
  getBesoins(): Observable<any> { return this.getCached('besoins', this.http.get(`${this.apiUrl}/besoins`)); }
  getIdees(): Observable<any> { return this.getCached('idees', this.http.get(`${this.apiUrl}/idees`)); }
  getMessages(): Observable<any> { return this.getCached('messages', this.http.get(`${this.apiUrl}/messages`)); }
  getCommissions(): Observable<any> { return this.getCached('commissions', this.http.get(`${this.apiUrl}/commissions`)); }
  getSondages(): Observable<any> { return this.getCached('sondages', this.http.get(`${this.apiUrl}/sondages`)); }
  getActivites(): Observable<any> { return this.getCached('activites', this.http.get(`${this.apiUrl}/activites`)); }
  getEvenements(): Observable<any> { return this.getCached('evenements', this.http.get(`${this.apiUrl}/evenements`)); }
  getVisites(): Observable<any> { return this.getCached('visites', this.http.get(`${this.apiUrl}/visites`)); }
  getComptesRendus(): Observable<any> { return this.getCached('comptes-rendus', this.http.get(`${this.apiUrl}/comptes-rendus`)); }
  getPoles(): Observable<any> { return this.getCached('poles', this.http.get(`${this.apiUrl}/poles`)); }
  getAgentsTerrain(): Observable<any> { return this.getCached('agents-terrain', this.http.get(`${this.apiUrl}/agents-terrain`)); }
  getSuperAdminTerrain(): Observable<any> { return this.getCached('super-admin-terrain', this.http.get(`${this.apiUrl}/super-admin-terrain`)); }
  getCentresVote(): Observable<any> { return this.getCached('centres-vote', this.http.get(`${this.apiUrl}/centres-vote`)); }

  // POST → invalide le cache de l'endpoint concerné
  createEntity(endpoint: string, data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/${endpoint}`, data).pipe(
      tap(() => this.invalidate(endpoint))
    );
  }

  // PUT → invalide le cache
  updateEntity(endpoint: string, id: string, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/${endpoint}/${id}`, data).pipe(
      tap(() => this.invalidate(endpoint))
    );
  }

  // DELETE → invalide le cache
  deleteEntity(endpoint: string, id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${endpoint}/${id}`).pipe(
      tap(() => this.invalidate(endpoint))
    );
  }

  // --- Upload ---
  uploadMedia(file: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    // Le serveur renvoie { success, url } : on expose aussi data.url, attendu par les écrans d'administration
    return this.http.post<any>(`${this.apiUrl}/upload`, formData).pipe(
      map((res: any) => ({ ...res, data: { ...(res?.data || {}), url: res?.data?.url ?? res?.url } }))
    );
  }

  // --- Settings ---
  getSettings(): Observable<any> { return this.getCached('settings', this.http.get(`${this.apiUrl}/settings`)); }
  saveSettings(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/settings`, data).pipe(
      tap(() => this.invalidate('settings'))
    );
  }

  // --- Auth / Password ---
  changePassword(currentPassword: string, newPassword: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/change-password`, { currentPassword, newPassword });
  }

  // --- Maintenance Super Admin ---
  maintenanceLogin(credentials: { email: string, password: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/maintenance_sat/login`, credentials);
  }

  maintenanceGetConfig(token: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/maintenance_sat/config`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  }

  maintenanceSetConfig(token: string, config: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/maintenance_sat/config`, config, {
      headers: { Authorization: `Bearer ${token}` }
    });
  }

  /** Dernières entrées du journal d'audit, lues avec le jeton de la console super admin. */
  maintenanceGetAudit(token: string, params: { limit?: number; category?: string } = {}): Observable<any> {
    const q = new URLSearchParams({ limit: String(params.limit || 20), page: '1' });
    if (params.category && params.category !== 'ALL') q.set('category', params.category);
    return this.http.get(`${this.apiUrl}/audit?${q.toString()}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  }

  maintenanceDeleteConfigKey(token: string, key: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/maintenance_sat/config?key=${encodeURIComponent(key)}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  }

  // --- Editorial ---
  getEditorial(page: string): Observable<any> { return this.getCached(`editorial_${page}`, this.http.get(`${this.apiUrl}/editorial?page=${page}`)); }
  saveEditorial(page: string, content: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/editorial`, { page, content }).pipe(
      tap(() => this.invalidate(`editorial_${page}`))
    );
  }

  // --- Options dynamiques ---
  getOptions(type?: string): Observable<any> {
    const key = `options_${type || 'all'}`;
    const url = type ? `${this.apiUrl}/options?type=${type}` : `${this.apiUrl}/options`;
    return this.getCached(key, this.http.get(url));
  }
  createOption(data: { type: string; value: string; label: string; ordre?: number }): Observable<any> {
    return this.http.post(`${this.apiUrl}/options`, data).pipe(
      tap(() => { this.invalidate(`options_${data.type}`); this.invalidate('options_all'); })
    );
  }
  updateOption(id: string, data: { label?: string; ordre?: number; actif?: boolean }): Observable<any> {
    return this.http.put(`${this.apiUrl}/options`, { id, ...data }).pipe(
      tap(() => this.invalidateAll())
    );
  }
  deleteOption(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/options?id=${id}`).pipe(
      tap(() => this.invalidateAll())
    );
  }

  // --- Centres de Vote ---
  createCentreVote(data: { nom: string; bureaux: number; zone?: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/centres-vote`, data).pipe(
      tap(() => this.invalidate('centres-vote'))
    );
  }
  updateCentreVote(id: string, data: { nom?: string; bureaux?: number; zone?: string }): Observable<any> {
    return this.http.put(`${this.apiUrl}/centres-vote/${id}`, data).pipe(
      tap(() => this.invalidate('centres-vote'))
    );
  }
  deleteCentreVote(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/centres-vote/${id}`).pipe(
      tap(() => this.invalidate('centres-vote'))
    );
  }
}

