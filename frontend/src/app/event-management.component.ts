import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DataService } from './services/data.service';

interface DatosResponse {
  success: boolean;
  total: number;
  columns: string[];
  data: Record<string, any>[];
  message?: string;
  summary?: CargaResumen;
}

interface CargaResumen {
  total_mongodb: number;
  total_subido: number;
  insertados: number;
  actualizados: number;
  sin_cambios: number;
  diferentes?: number;
}

@Component({
  selector: 'app-event-management',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './event-management.component.html',
  styleUrls: ['./event-management.component.css']
})
export class EventManagementComponent implements OnInit {
  @ViewChild('topScroll') topScroll?: ElementRef<HTMLDivElement>;
  @ViewChild('tableScroll') tableScroll?: ElementRef<HTMLDivElement>;

  isLoading = false;
  isExporting = false;
  isUploading = false;
  searchTerm = '';
  searchCourseTerm = '';
  courseDateFrom = '';
  courseDateTo = '';
  tableData: Record<string, any>[] = [];
  columns: string[] = [];
  error: string | null = null;
  loadSummary: CargaResumen | null = null;
  expandedColumns = new Set<string>();

  constructor(private dataService: DataService) {}

  ngOnInit(): void {
    this.setInitialCourseDateRange();
    this.loadData();
  }

  get courseDateColumn(): string | null {
    return this.columns.find(column => this.normalizeSearchValue(column.trim()) === 'fecha del curso') || null;
  }

  get courseDateRangeInvalid(): boolean {
    return !!this.courseDateFrom && !!this.courseDateTo && this.courseDateFrom > this.courseDateTo;
  }

  loadData(): void {
    this.isLoading = true;
    this.error = null;

    this.dataService.getDatos().subscribe({
      next: (response: DatosResponse) => {
        this.tableData = response.data;
        this.columns = response.columns;
        this.isLoading = false;
      },
      error: (err: any) => {
        console.error('Error cargando datos:', err);
        this.error = 'Error al cargar los datos. Verifica que el backend este corriendo.';
        this.isLoading = false;
      }
    });
  }

  downloadExcel(): void {
    this.isExporting = true;
    this.error = null;
    const filteredRows = this.getFilteredRows();

    this.dataService.downloadExcel(this.columns, filteredRows).subscribe({
      next: (file: Blob) => {
        const blobUrl = window.URL.createObjectURL(file);
        const anchor = document.createElement('a');
        anchor.href = blobUrl;
        anchor.download = 'registros_eventos.xlsx';
        anchor.click();
        window.URL.revokeObjectURL(blobUrl);
        this.isExporting = false;
      },
      error: (err: any) => {
        console.error('Error descargando Excel:', err);
        this.error = 'Error al descargar el archivo Excel.';
        this.isExporting = false;
      }
    });
  }

  syncTableScroll(event: Event): void {
    const source = event.target as HTMLDivElement;
    if (this.tableScroll && this.tableScroll.nativeElement !== source) {
      this.tableScroll.nativeElement.scrollLeft = source.scrollLeft;
    }
    if (this.topScroll && this.topScroll.nativeElement !== source) {
      this.topScroll.nativeElement.scrollLeft = source.scrollLeft;
    }
  }

  openFilePicker(fileInput: HTMLInputElement): void {
    fileInput.click();
  }

  onFileSelected(event: Event): void {
    const target = event.target as HTMLInputElement;
    const selectedFile = target.files?.[0];

    if (!selectedFile) {
      return;
    }

    const fileName = selectedFile.name.toLowerCase();
    if (!fileName.endsWith('.xlsx') && !fileName.endsWith('.xls')) {
      this.error = 'Selecciona un archivo Excel valido (.xlsx o .xls).';
      target.value = '';
      return;
    }

    this.isUploading = true;
    this.error = null;
    this.loadSummary = null;

    this.dataService.uploadExcel(selectedFile).subscribe({
      next: (response: DatosResponse) => {
        this.tableData = response.data;
        this.columns = response.columns;
        this.loadSummary = response.summary || null;
        this.isUploading = false;
        target.value = '';
      },
      error: (err: any) => {
        console.error('Error subiendo Excel:', err);
        this.error = err?.error?.detail || 'No se pudo cargar el archivo Excel.';
        this.isUploading = false;
        target.value = '';
      }
    });
  }

  getColumnLabel(column: string): string {
    if (this.expandedColumns.has(column)) {
      return column;
    }
    return this.shortenColumnName(column);
  }

  isColumnExpanded(column: string): boolean {
    return this.expandedColumns.has(column);
  }

  toggleColumnExpansion(column: string): void {
    if (this.expandedColumns.has(column)) {
      this.expandedColumns.delete(column);
    } else {
      this.expandedColumns.add(column);
    }
  }

  getFilteredRows(): Record<string, any>[] {
    let filteredData = this.tableData;
    const term = this.normalizeSearchValue(this.searchTerm.trim());
    if (term) {
      const nombreCols = this.columns.filter(c => c.toLowerCase().includes('nombre'));
      const matriculaCols = this.columns.filter(c => {
        const normalizedColumn = this.normalizeSearchValue(c);
        return normalizedColumn.includes('matricula') || normalizedColumn.includes('nomina');
      });
      const targetCols = [...new Set([...nombreCols, ...matriculaCols])];
      const colsToSearch = targetCols.length > 0 ? targetCols : this.columns;
      filteredData = filteredData.filter(row => colsToSearch.some(col =>
        this.normalizeSearchValue(String(row[col] ?? '')).includes(term)
      ));
    }

    const courseTerm = this.normalizeSearchValue(this.searchCourseTerm.trim());
    if (courseTerm) {
      const cursoCols = this.columns.filter(c => c.toLowerCase().includes('curso') || c.toLowerCase().includes('taller') || c.toLowerCase().includes('webinar'));
      const colsToSearch = cursoCols.length > 0 ? cursoCols : this.columns;
      filteredData = filteredData.filter(row => colsToSearch.some(col =>
        this.normalizeSearchValue(String(row[col] ?? '')).includes(courseTerm)
      ));
    }

    const dateColumn = this.courseDateColumn;
    if (!dateColumn || this.courseDateRangeInvalid) {
      return this.courseDateRangeInvalid ? [] : filteredData;
    }

    return filteredData.filter(row => {
      const date = this.normalizeCourseDate(row[dateColumn]);
      return !!date &&
        (!this.courseDateFrom || date >= this.courseDateFrom) &&
        (!this.courseDateTo || date <= this.courseDateTo);
    });
  }

  shouldShowColumnToggle(column: string): boolean {
    return column.trim().length > 20;
  }

  private shortenColumnName(column: string): string {
    const words = column.trim().split(/\s+/).filter(Boolean);
    if (words.length <= 3 && column.length <= 20) {
      return column;
    }
    const threeWords = words.slice(0, 3).join(' ');
    return threeWords.length <= 20 ? threeWords : threeWords.slice(0, 20).trim();
  }

  private normalizeSearchValue(value: string): string {
    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  private setInitialCourseDateRange(): void {
    const year = new Date().getFullYear();
    this.courseDateFrom = `${year}-01-01`;
    this.courseDateTo = `${year}-12-31`;
  }

  private normalizeCourseDate(value: unknown): string | null {
    if (value instanceof Date) {
      return Number.isNaN(value.getTime())
        ? null
        : this.toDateKey(value.getFullYear(), value.getMonth() + 1, value.getDate());
    }
    if (value === null || value === undefined) {
      return null;
    }

    const text = String(value).trim();
    const isoDate = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (isoDate) {
      return this.toDateKey(Number(isoDate[1]), Number(isoDate[2]), Number(isoDate[3]));
    }

    const localDate = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})/);
    if (localDate) {
      const year = Number(localDate[3].length === 2 ? `20${localDate[3]}` : localDate[3]);
      return this.toDateKey(year, Number(localDate[2]), Number(localDate[1]));
    }

    const parsedDate = new Date(text);
    return Number.isNaN(parsedDate.getTime())
      ? null
      : this.toDateKey(parsedDate.getFullYear(), parsedDate.getMonth() + 1, parsedDate.getDate());
  }

  private toDateKey(year: number, month: number, day: number): string | null {
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
      return null;
    }
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }
}
