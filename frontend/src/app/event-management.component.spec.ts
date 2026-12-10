import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { EventManagementComponent } from './event-management.component';
import { DataService } from './services/data.service';

describe('EventManagementComponent course date filter', () => {
  let fixture: ComponentFixture<EventManagementComponent>;
  let component: EventManagementComponent;

  beforeEach(async () => {
    const year = new Date().getFullYear();
    const columns = ['Fecha del curso', 'Nombre completo'];
    const data = [
      { 'Fecha del curso': `${year - 1}-12-31`, 'Nombre completo': 'Anterior' },
      { 'Fecha del curso': `${year}-01-01`, 'Nombre completo': 'Inicio' },
      { 'Fecha del curso': `${year}-12-31`, 'Nombre completo': 'Fin' },
      { 'Fecha del curso': `${year + 1}-01-01`, 'Nombre completo': 'Siguiente' }
    ];

    await TestBed.configureTestingModule({
      imports: [EventManagementComponent],
      providers: [
        { provide: DataService, useValue: { getDatos: () => of({ columns, data }) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(EventManagementComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('defaults to the current year and includes both date boundaries', () => {
    const year = new Date().getFullYear();

    expect(component.courseDateFrom).toBe(`${year}-01-01`);
    expect(component.courseDateTo).toBe(`${year}-12-31`);
    expect(component.getFilteredRows().map(row => row['Nombre completo'])).toEqual(['Inicio', 'Fin']);
  });

  it('filters by the selected course date range', () => {
    const year = new Date().getFullYear();
    component.courseDateFrom = `${year}-12-31`;
    component.courseDateTo = `${year}-12-31`;

    expect(component.getFilteredRows().map(row => row['Nombre completo'])).toEqual(['Fin']);
  });
});
