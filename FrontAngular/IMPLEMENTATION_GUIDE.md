# Guía de Instalación y Ejecución - LogiFlow 365 Angular

He migrado exitosamente tu frontend a una arquitectura **Angular** moderna y escalable.

## Pasos para ejecutar el proyecto

Dado que he generado estructura de archivos pero no he instalado las miles de dependencias de Node (para evitar esperas largas), debes ejecutar los siguientes comandos en tu terminal:

1.  **Navegar a la carpeta del proyecto**
    ```bash
    cd "IA---Transport-Logistics/src/FrontAngular"
    ```

2.  **Instalar dependencias**
    Esto descargará Angular, Leaflet y todas las librerías necesarias definidas en `package.json`.
    ```bash
    npm install
    ```

3.  **Iniciar el servidor de desarrollo**
    ```bash
    npm start
    ```
    O alternativamente:
    ```bash
    npx ng serve
    ```

4.  **Abrir en el navegador**
    Visita [http://localhost:4200](http://localhost:4200)

## Estructura del Proyecto

Tu código ahora está organizado profesionalmente en `src/app`:

-   **`routes/`**: Contiene las "Páginas" (Landing, Upload, App Layout).
    -   **`app/map`**: Componente del Mapa (lógica Leaflet aislada).
    -   **`app/analytics`**: Dashboard de costes.
    -   **`app/fleet`**: Gestión de vehículos.
-   **`services/`**:
    -   `DataService`: Se encarga de leer `rutas_optimizadas_5.txt` y distribuir los datos a los componentes mediante **Signals**.
-   **`models/`**: Interfaces TypeScript centralizadas (`data.models.ts`).
-   **`utils/`**: Coordenadas de ciudades (`city-coords.ts`).

## Ventajas de esta Arquitectura
-   **Tipado Fuerte**: Interfaces TypeScript para evitar errores como el de `vehicle.modelo`.
-   **Componentes Independientes**: El mapa, la tabla y los gráficos están separados.
-   **Gestión de Estado**: `DataService` mantiene los datos en memoria, evitando recargas innecesarias.
-   **Escalabilidad**: Listo para añadir Backend real sustituyendo `HttpClient.get(.txt)` por una llamada API real.
