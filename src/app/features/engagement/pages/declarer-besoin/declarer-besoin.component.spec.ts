import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DeclarerBesoinComponent } from './declarer-besoin.component';

describe('DeclarerBesoinComponent', () => {
  let component: DeclarerBesoinComponent;
  let fixture: ComponentFixture<DeclarerBesoinComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DeclarerBesoinComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(DeclarerBesoinComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
