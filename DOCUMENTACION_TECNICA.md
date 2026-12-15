# Documentación técnica

Este documento describe la arquitectura actual del proyecto, sus componentes, los datos que utiliza y los principales flujos de operación.

## 1. Arquitectura

El proyecto está dividido en dos aplicaciones:

```text
frontend/  Angular 18 + TypeScript
backend/   FastAPI + Pandas + OpenPyXL
database.xlsx  almacenamiento principal
```

La comunicación ocurre por HTTP. El frontend usa `http://localhost:8000/api` y el backend permite solicitudes desde `http://localhost:4200`.

```text
Navegador
   |
   | HTTP/JSON o multipart/form-data
   v
Angular
   |
   | REST
   v
FastAPI
   |
   | Pandas / OpenPyXL
   v
Archivo Excel local
```

## 2. Backend

### Tecnologías

- Python 3.11 o posterior.
- FastAPI y Uvicorn.
- Pandas para leer, transformar y escribir datos.
- OpenPyXL como motor de Excel.
- Pydantic Settings y python-dotenv para configuración.

Las dependencias se encuentran en `backend\requirements.txt`.

### Entrada principal

`backend\main.py` contiene:

- La configuración de FastAPI y CORS.
- La selección del archivo Excel.
- La lectura y escritura del archivo.
- La validación de datos.
- Los endpoints REST.

El archivo se ejecuta con:

```powershell
cd backend
venv\Scripts\python.exe main.py
```

### Configuración

`backend\.env.example` define:

```text
LOCAL_EXCEL_PATH=../database.xlsx
EXCEL_SHEET_NAME=
DEBUG=True
HOST=0.0.0.0
PORT=8000
```

El archivo `.env` se crea durante `setup.bat`. `LOCAL_EXCEL_PATH` puede ser absoluto o relativo a `backend`.

`EXCEL_SHEET_NAME` permite seleccionar una hoja específica. Si está vacío, se usa la primera hoja.

La variable `USE_MOCK_DATA` se controla mediante `start.bat --mock-data` o `run-backend.bat --mock-data`. En modo mock, el backend usa `mock_data.xlsx`.

### Endpoints

| Método | Ruta | Función |
| --- | --- | --- |
| `GET` | `/` | Información básica de la API |
| `GET` | `/health` | Verifica que el Excel pueda abrirse |
| `GET` | `/api/datos` | Obtiene columnas y registros |
| `GET` | `/api/datos/excel` | Descarga el Excel completo |
| `POST` | `/api/datos/excel` | Genera un Excel con los registros enviados |
| `POST` | `/api/datos/upload-excel` | Procesa una carga diferencial |
| `POST` | `/api/asistencia` | Guarda asistencia, fecha y notas |

La documentación interactiva está disponible en <http://localhost:8000/docs>.

### Lectura y escritura

`_leer_excel_local()`:

1. Obtiene la ruta configurada.
2. Abre el archivo con Pandas.
3. Usa la hoja configurada o la primera hoja.
4. Normaliza los nombres de columna.

`_guardar_dataframe_local()` crea un nuevo archivo Excel con la hoja seleccionada. No mantiene formatos, estilos o hojas adicionales del archivo original.

### Carga diferencial

`POST /api/datos/upload-excel` realiza estas acciones:

1. Valida que el archivo sea `.xlsx` o `.xls`.
2. Lee el Excel base y el archivo recibido.
3. Normaliza espacios en los encabezados.
4. Comprueba que las columnas recibidas coincidan con las columnas base.
5. Convierte la respuesta del curso al formato interno.
6. Crea `Fecha del curso` y `Hora del curso`.
7. Detecta duplicados.
8. Inserta únicamente registros nuevos.
9. Guarda el resultado en el Excel base.

El criterio de duplicado compara:

- Fecha de `Completion time`.
- Curso.
- Fecha y hora de la sesión.
- Nombre o matrícula.

El formato obligatorio de la respuesta del curso está definido por `_parsear_curso_programado()`:

```text
Nombre del curso - día fecha - hora
```

Ejemplo:

```text
SW0002 - WEBINAR Solidworks diseño básico CSWA - miércoles 15 de abril 2026 - 3:00 pm
```

El parser valida el día de la semana, el mes, la fecha real y la hora de 12 horas. El resultado interno es una fecha `AAAA-MM-DD` y una hora `HH:MM`.

### Pase de lista

`POST /api/asistencia` valida:

- Curso existente.
- Fecha de asistencia en formato `AAAA-MM-DD`.
- Fecha y hora de sesión válidas.
- Índices de filas existentes.
- Valores `Asistió` o `No asistió`.
- Correspondencia entre fila, curso, fecha y hora.

Si las columnas no existen, las crea:

- `Asistencia`.
- `fecha_asistencia`.
- `notas_asistencia`.

Después escribe los valores por índice de fila y guarda el Excel completo.

## 3. Frontend

### Tecnologías

- Angular 18 con componentes standalone.
- TypeScript 5.4.
- Angular Forms para `ngModel`.
- Angular Router.
- HttpClient y RxJS.

El punto de entrada es `frontend\src\main.ts`. Las rutas están definidas en `frontend\src\app\app.routes.ts`:

| Ruta | Componente |
| --- | --- |
| `/gestion-eventos` | `EventManagementComponent` |
| `/toma-asistencia` | `AttendanceComponent` |
| `/estadisticas` | `StatisticsComponent` |

### Servicio HTTP

`frontend\src\app\services\data.service.ts` centraliza las solicitudes al backend:

- `getDatos()`: obtiene los registros.
- `uploadExcel()`: carga un archivo con `FormData`.
- `downloadExcel()`: descarga los registros filtrados.
- `saveAttendance()`: guarda el pase de lista.

La URL base está configurada directamente como `http://localhost:8000/api`.

### Gestión de eventos

`EventManagementComponent`:

- Carga los datos al iniciar.
- Permite cargar y descargar Excel.
- Filtra por nombre o matrícula.
- Filtra por curso, taller o webinar.
- Muestra el resumen de la carga.
- Permite expandir encabezados largos.

La descarga utiliza los resultados filtrados que existen actualmente en memoria.

### Toma de asistencia

`AttendanceComponent`:

- Obtiene cursos únicos.
- Obtiene sesiones únicas por fecha y hora.
- Filtra los registros por curso y sesión.
- Mantiene asistencia y notas por índice de fila.
- Pagina la lista en bloques de 50 registros.
- Impide guardar hasta que todos tengan un estado.
- Envía los cambios al backend.

Las fechas de sesión se normalizan a `AAAA-MM-DD` y las horas a `HH:MM`.

### Estadísticas

`StatisticsComponent`:

- Usa `fecha_asistencia` para filtrar periodos.
- Cuenta asistencias e inasistencias.
- Agrupa resultados por mes y curso.
- Clasifica carreras por área.
- Construye estadísticas individuales por persona.

Los valores reconocidos como asistencia incluyen `Asistió`, `Sí`, `Yes`, `True`, `1`, `Presente` y variantes equivalentes. Los valores reconocidos como inasistencia incluyen `No`, `False`, `0`, `No asistió` y `Ausente`.

El porcentaje se calcula como:

```text
asistencias / registros elegibles * 100
```

Los resultados se redondean a una décima.

## 4. Modelo de datos

El proyecto no usa una base de datos. El archivo Excel es la fuente de verdad.

Las columnas principales utilizadas por la aplicación son:

| Columna | Uso |
| --- | --- |
| `Completion time` | Identificación temporal para duplicados |
| `Nombre completo...` o `Name` | Nombre de la persona |
| `Número de matrícula o nómina` | Identificador |
| `En qué curso...` o columna equivalente | Curso |
| `Fecha del curso` | Fecha separada de la respuesta del curso |
| `Hora del curso` | Hora separada de la respuesta del curso |
| `Asistencia` | Estado de asistencia |
| `fecha_asistencia` | Fecha del pase de lista |
| `notas_asistencia` | Comentarios |

Los nombres se detectan mediante búsqueda parcial y normalización de acentos y mayúsculas. Para evitar ambigüedades, se recomienda conservar los nombres de columnas usados por el formulario original.

## 5. Integración con Google Forms

El estado actual del código no incluye una conexión directa a Google Forms ni a Google Sheets. El flujo esperado es:

1. Google Forms registra respuestas en Google Sheets.
2. El archivo se exporta como Excel.
3. El usuario carga el Excel en la aplicación.
4. El backend incorpora los registros nuevos al Excel local.

El formato de fecha que el sistema necesita para la respuesta del curso no es el formato de una pregunta de fecha de Google Forms. Es el texto de la pregunta de curso, construido como:

```text
Nombre del curso - miércoles 15 de abril 2026 - 3:00 pm
```

La fecha de `Completion time` puede conservar el formato generado por Google Forms; el backend la normaliza para comparar duplicados.

## 6. Ejecución y pruebas

Configuración completa:

```powershell
.\setup.bat
```

Ejecución:

```powershell
.\start.bat
```

Pruebas del parser de cursos:

```powershell
cd backend
venv\Scripts\python.exe -m unittest test_course_schedule.py
```

Pruebas del frontend:

```powershell
cd frontend
npm test
```

Compilación:

```powershell
cd frontend
npm run build
```

## 7. Consideraciones actuales

- El almacenamiento es local; no existe una base de datos persistente.
- La escritura reemplaza el archivo Excel completo, por lo que no conserva estilos ni hojas adicionales.
- La API usa CORS únicamente para los orígenes locales configurados.
- El frontend tiene la URL de la API escrita directamente en `DataService`.
- Las cargas requieren que el esquema de columnas coincida con el Excel base.
- El modo mock permite probar sin modificar `database.xlsx`.
- El archivo `.env` contiene configuración local y no debe incluir secretos reales.
