# Guía de usuario

Esta guía explica cómo instalar, ejecutar y utilizar la aplicación para consultar inscripciones, cargar información, filtrar registros, tomar asistencia y revisar estadísticas.

## 1. Requisitos

Antes de comenzar, instala:

- Windows 10 u 11.
- Python 3.11 o posterior.
- Node.js 18.19.1 o posterior, Node.js 20.11.1 o posterior, o Node.js 22.
- Git, si vas a descargar el proyecto con `git clone`.

Comprueba las instalaciones desde PowerShell:

```powershell
python --version
node --version
npm --version
```

Si `python` no está disponible, prueba:

```powershell
py --version
```

## 2. Instalar el proyecto

1. Descarga o clona el repositorio.
2. Abre PowerShell en la carpeta raíz del proyecto, donde están `setup.bat` y `start.bat`.
3. Ejecuta:

   ```powershell
   .\setup.bat
   ```

El script crea el entorno virtual de Python, instala las dependencias del backend y del frontend, y crea `backend\.env` si no existe.

La aplicación espera el archivo `database.xlsx` en la raíz del proyecto. Si usas otro nombre o ubicación, modifica `LOCAL_EXCEL_PATH` en `backend\.env`.

## 3. Ejecutar el proyecto

Para iniciar el backend y el frontend al mismo tiempo:

```powershell
.\start.bat
```

Abre:

- Aplicación: <http://localhost:4200>
- API: <http://localhost:8000>
- Documentación de la API: <http://localhost:8000/docs>

Para detener la aplicación, cierra las ventanas del backend y del frontend.

También puedes iniciar los servicios por separado:

```powershell
.\run-backend.bat
```

```powershell
.\run-frontend.bat
```

## 4. Preparar y cargar información

El sistema trabaja con un archivo Excel local. Puede utilizarse una hoja de cálculo exportada desde Google Forms, pero la aplicación no se conecta directamente a Google Forms.

El archivo debe:

- Tener extensión `.xlsx` o `.xls`.
- Incluir una fila de encabezados.
- Mantener los mismos nombres y el mismo orden de columnas que el Excel base.
- Contener una columna de curso, una columna de nombre y, para detectar duplicados, `Completion time`.

Para cargar nuevos registros:

1. Entra a **Gestión de Eventos**.
2. Selecciona **Cargar archivo**.
3. Elige el archivo Excel.
4. Revisa el resumen de carga:
   - **Total base antes**: registros existentes antes de la carga.
   - **Total subido**: registros del archivo nuevo.
   - **Insertados**: registros agregados.
   - **Sin cambios**: registros considerados duplicados.

La carga agrega registros nuevos y no reemplaza todo el Excel. Un registro se considera duplicado cuando coincide la persona por nombre o matrícula, el curso, la fecha y hora de la sesión y `Completion time`.

Después de cargar, puedes seleccionar **Descargar Excel** para obtener el contenido visible, incluidos los filtros aplicados.

## 5. Filtrar registros

En **Gestión de Eventos** hay dos búsquedas:

- **Buscar por nombre o matrícula**: filtra las columnas de nombre, matrícula o nómina.
- **Buscar por curso**: filtra las columnas relacionadas con curso, taller o webinar.

Los filtros funcionan al mismo tiempo. El contador muestra cuántos registros cumplen los criterios. Las columnas largas pueden expandirse con el botón `+`.

## 6. Tomar lista

1. Entra a **Toma de asistencia**.
2. Busca y selecciona un curso.
3. Busca y selecciona la fecha y hora de la sesión.
4. Revisa la lista de personas inscritas en esa sesión.
5. Confirma la **fecha de asistencia**. Por defecto se propone la fecha de la sesión.
6. Marca cada persona como **Asistió** o **No asistió**.
7. Opcionalmente agrega notas.
8. Selecciona **Guardar asistencia**.

La aplicación no permite guardar mientras exista alguien sin marcar. Los botones **Todos asistieron** y **Nadie asistió** permiten marcar toda la lista de forma rápida. Los cambios se guardan en el Excel local en las columnas `Asistencia`, `fecha_asistencia` y `notas_asistencia`.

## 7. Consultar estadísticas

En **Estadísticas** encontrarás tres vistas:

### Inscripciones entre fechas

Selecciona el rango **Desde** y **Hasta**. La información usa `fecha_asistencia` y muestra:

- Asistencias.
- Inasistencias.
- Inscripciones totales.
- Desglose mensual y por curso al expandir **Total del periodo**.

### Asistencia por carrera

Muestra inscritos, asistentes y porcentaje por área o carrera en el rango seleccionado. Puedes expandir un área para consultar sus programas.

### Estadísticas por persona

Busca una persona por nombre o matrícula y consulta:

- Matrícula o nómina.
- Carrera o área.
- Clases inscritas.
- Asistencias, inasistencias y pendientes.
- Porcentaje de asistencia.
- Historial de cursos, fechas, horas, estado y notas.

Si falta la columna de asistencia, los resultados relacionados con asistencia aparecen como `N/D`.

## 8. Formato de fecha y curso

### Google Forms

El proyecto actual no tiene una integración directa con Google Forms. La información debe exportarse desde Google Forms/Google Sheets a un archivo Excel y cargarse en la aplicación.

El archivo puede conservar las columnas automáticas de Google Forms, entre ellas `Completion time`. La aplicación usa esa fecha para distinguir registros duplicados. Se recomienda conservar el valor generado por Google Forms sin modificarlo.

### Respuesta del curso

Para que la carga pueda separar el curso, la fecha y la hora, la respuesta de la pregunta de curso debe tener este formato:

```text
Nombre del curso - día fecha - hora
```

Ejemplo:

```text
SW0002 - WEBINAR Solidworks diseño básico CSWA - miércoles 15 de abril 2026 - 3:00 pm
```

Reglas:

- Usa `-` para separar el nombre, la fecha y la hora.
- Escribe el día de la semana en español.
- Escribe el mes en español.
- Usa una hora de 12 horas con `am` o `pm`.
- El nombre del curso debe estar antes del primer separador.

Durante la carga, la aplicación crea las columnas `Fecha del curso` y `Hora del curso`. Estas columnas permiten seleccionar sesiones específicas en la toma de asistencia.

### Fechas internas

La fecha de asistencia se maneja internamente como `AAAA-MM-DD`, por ejemplo `2026-04-15`. El selector de fecha de la aplicación aplica este formato automáticamente.

## 9. Modo de prueba con datos mock

Para probar sin modificar `database.xlsx`:

```powershell
.\start.bat --mock-data
```

El sistema usa `mock_data.xlsx`. Puedes cargar `mock_upload_course_schedule.xlsx` para probar el flujo de carga con datos de ejemplo.

## 10. Problemas frecuentes

- **No se encuentra el Excel:** verifica que `database.xlsx` exista en la raíz o revisa `LOCAL_EXCEL_PATH` en `backend\.env`.
- **El archivo no se carga:** confirma que tenga extensión `.xlsx` o `.xls` y las mismas columnas que el Excel base.
- **No aparecen sesiones:** revisa que la respuesta del curso tenga el formato indicado.
- **No se puede guardar asistencia:** marca todos los registros y verifica que exista la fecha.
- **La aplicación no abre:** confirma que el backend esté en el puerto 8000 y el frontend en el puerto 4200.
- **El frontend no carga datos:** abre <http://localhost:8000/health> para verificar el estado del backend.
