import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SondageComponent } from './sondage.component';

describe('SondageComponent', () => {
  let component: SondageComponent;
  let fixture: ComponentFixture<SondageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SondageComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(SondageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
