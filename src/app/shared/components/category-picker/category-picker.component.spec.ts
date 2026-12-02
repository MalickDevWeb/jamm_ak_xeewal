import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { CategoryPickerComponent } from './category-picker.component';
import { AdminDataService } from '../../../core/services/admin-data.service';

describe('CategoryPickerComponent', () => {
  let fixture: ComponentFixture<CategoryPickerComponent>;
  let component: CategoryPickerComponent;
  let adminData: jasmine.SpyObj<AdminDataService>;
  let stored: any[];

  beforeEach(async () => {
    stored = [
      { id: '1', value: 'Sport', label: 'Sport' },
      { id: '2', value: 'Culture', label: 'Culture' },
    ];
    adminData = jasmine.createSpyObj('AdminDataService', ['getOptions', 'createOption']);
    adminData.getOptions.and.callFake(() => of({ success: true, data: [...stored] }));
    adminData.createOption.and.callFake((d: any) => {
      stored.push({ id: String(stored.length + 1), value: d.value, label: d.label });
      return of({ success: true });
    });

    await TestBed.configureTestingModule({
      imports: [CategoryPickerComponent],
      providers: [{ provide: AdminDataService, useValue: adminData }],
    }).compileComponents();

    fixture = TestBed.createComponent(CategoryPickerComponent);
    component = fixture.componentInstance;
    component.type = 'categorie_evenement';
    component.emptyLabel = 'Général';
  });

  it('charge la liste du type demandé', () => {
    fixture.detectChanges();
    expect(adminData.getOptions).toHaveBeenCalledWith('categorie_evenement');
    expect(component.options.map((o) => o.label)).toEqual(['Sport', 'Culture']);
  });

  it('garde affichée une ancienne catégorie qui n’est plus dans la liste', () => {
    component.value = 'Causerie';
    fixture.detectChanges();
    expect(component.options.map((o) => o.value)).toContain('Causerie');
  });

  it('crée une nouvelle catégorie et la sélectionne', () => {
    const emitted: string[] = [];
    component.valueChange.subscribe((v) => emitted.push(v));
    fixture.detectChanges();

    component.startAdding();
    component.newLabel = '  Santé   publique ';
    component.create();

    expect(adminData.createOption).toHaveBeenCalledWith({ type: 'categorie_evenement', value: 'Santé publique', label: 'Santé publique', ordre: 2 });
    expect(component.options.map((o) => o.label)).toContain('Santé publique');
    expect(component.value).toBe('Santé publique');
    expect(emitted).toContain('Santé publique');
    expect(component.adding).toBeFalse();
  });

  it('ne recrée pas une catégorie existante (majuscules ignorées) : il la sélectionne', () => {
    fixture.detectChanges();
    component.startAdding();
    component.newLabel = 'sport';
    component.create();
    expect(adminData.createOption).not.toHaveBeenCalled();
    expect(component.value).toBe('Sport');
  });

  it('refuse un nom trop court', () => {
    fixture.detectChanges();
    component.startAdding();
    component.newLabel = 'a';
    component.create();
    expect(adminData.createOption).not.toHaveBeenCalled();
    expect(component.error).toContain('2 caractères');
  });

  it('affiche un message clair si l’admin n’a pas le droit', () => {
    adminData.createOption.and.returnValue(throwError(() => ({ status: 403 })));
    fixture.detectChanges();
    component.startAdding();
    component.newLabel = 'Nouvelle';
    component.create();
    expect(component.error).toContain("pas le droit");
    expect(component.adding).toBeTrue();
  });

  it('cache le bouton « Nouvelle » sans le droit de créer', () => {
    component.canCreate = false;
    fixture.detectChanges();
    const btn = fixture.nativeElement.querySelector('button[aria-label="Créer une nouvelle catégorie"]');
    expect(btn).toBeNull();
  });
});
