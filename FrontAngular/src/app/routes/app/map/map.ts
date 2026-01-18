import { Component, inject, signal, computed, AfterViewInit, effect, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataService } from '../../../services/data.service';
import { Route, Delivery } from '../../../models/data.models';
import * as L from 'leaflet';
import { getCityCoords } from '../../../utils/city-coords';
import { FormsModule } from '@angular/forms';

interface RouteLayerGroup {
    polylines: L.Polyline[];
    markers: L.Marker[];
}

@Component({
    selector: 'app-map',
    standalone: true,
    imports: [CommonModule, FormsModule],
    encapsulation: ViewEncapsulation.None,
    template: `
    <div class="map-layout">
        <!-- Sidebar -->
        <div class="routes-panel">
            <div class="panel-header">
                <h3>Rutas Optimizadas</h3>
                <div style="margin-top: 15px;">
                    <label style="display:flex; justify-content:space-between; color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 5px;">
                        <span>Fecha: <strong style="color: var(--text-primary)">{{ selectedDateStr() }}</strong></span>
                        <span style="font-size: 0.8rem; cursor: pointer; color: var(--accent-blue);" (click)="resetSelection()">Ver Todas (Día)</span>
                    </label>
                    <input type="range" 
                        [min]="0" 
                        [max]="timeline().length - 1" 
                        [value]="selectedDateIndex()" 
                        (input)="onDateChange($event)"
                        style="width: 100%; accent-color: var(--accent-blue);">
                    <div style="display:flex; justify-content:space-between; font-size: 0.75rem; color: var(--text-muted);">
                        <span>Inicio</span>
                        <span>Fin</span>
                    </div>
                </div>

                <div class="kpi-mini-grid">
                    <div class="kpi-mini">
                        <span>Rutas Activas</span>
                        <strong>{{ filteredRoutes().length }}</strong>
                    </div>
                    <div class="kpi-mini">
                        <span>Vehículos</span>
                        <strong>{{ uniqueVehicles() }}</strong>
                    </div>
                </div>
            </div>

            <div class="orders-list">
                @for (route of filteredRoutes(); track route.id_ruta; let i = $index) {
                    <div class="order-card" 
                         [class.active]="focusedRouteId() === route.id_ruta"
                         [style.border-left-color]="getRouteColor(route.id_ruta)"
                         (click)="focusRoute(route)">
                        
                        <div class="order-header">
                            <div style="display: flex; gap: 8px; align-items: center;">
                                <div class="status-dot" [style.background]="getRouteColor(route.id_ruta)"></div>
                                <span class="company-name">Ruta {{ route.id_ruta }}</span>
                            </div>
                            <span class="price-tag">{{ route.vehiculo_asignado.nombre_modelo }}</span>
                        </div>
                        
                        <div style="font-size:0.8rem; color: var(--text-secondary); margin-bottom:5px; display: flex; align-items: center; gap: 5px;">
                             <i class="ph ph-map-pin"></i>
                             <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                                {{ getRouteSummary(route) }}
                             </span>
                        </div>

                        <!-- Expanded Details -->
                        @if (focusedRouteId() === route.id_ruta) {
                            <div class="expanded-details">
                                <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--border-color);">
                                    <h5 style="margin-bottom: 5px; color: var(--text-primary); font-size: 0.8rem;">Entregas ({{route.entregas.length}})</h5>
                                    @for (del of route.entregas; track del.id_pedido) {
                                        <div style="font-size: 0.75rem; margin-bottom: 6px; padding: 6px; background: var(--bg-card-hover); border-radius: 4px;">
                                            <div style="display:flex; justify-content:space-between; margin-bottom:2px;">
                                                <span style="font-weight:600; color: var(--text-primary);">#{{del.id_pedido}} - {{del.ciudad_destino}}</span>
                                                <span [class.urgent]="del.urgencia==='URGENTE'" style="color: var(--text-secondary);">{{del.urgencia}}</span>
                                            </div>
                                            <div style="color: var(--text-muted);">ID Prod: {{del.producto_id}} • {{del.cantidad}} un.</div>
                                            <div style="color: var(--text-muted);">Estado: {{del.estado_entrega || 'Pendiente'}}</div>
                                        </div>
                                    }
                                </div>
                            </div>
                        }
                    </div>
                } @empty {
                    <div style="padding: 20px; text-align: center; color: var(--text-secondary);">
                        No hay rutas activas para esta fecha.
                    </div>
                }
            </div>
        </div>

        <!-- Map Container -->
        <div class="map-wrapper">
            <div id="map"></div>
             <!-- Legend -->
             <div class="map-legend">
                <div style="margin-bottom: 5px;"><strong>Leyenda</strong></div>
                <div style="display:flex; align-items:center; gap: 5px;"><span style="width:10px; height:10px; background: #fff; border: 2px solid var(--accent-blue); border-radius: 50%;"></span> Central</div>
             </div>
        </div>
    </div>
  `,
    styles: [`
    /* FORCE FULL HEIGHT */
    .map-layout { 
        display: flex; 
        width: 100%;
        height: calc(100vh - 60px); 
        overflow: hidden; 
        position: absolute;
        inset: 0;
        top: 60px; /* Offset for header */
        background: var(--bg-body);
    }
    
    .routes-panel { 
        width: 360px;
        background: var(--bg-card); 
        border-right: 1px solid var(--border-color); 
        display: flex; 
        flex-direction: column; 
        height: 100%;
        flex-shrink: 0;
        z-index: 20;
        box-shadow: 2px 0 10px rgba(0,0,0,0.05); /* Soft shadow for depth */
    }
    .panel-header { 
        padding: 20px; 
        background: var(--bg-card); 
        border-bottom: 1px solid var(--border-color); 
    }
    .panel-header h3 { color: var(--text-primary); }
    .kpi-mini-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 15px; }
    .kpi-mini { background: var(--bg-card-hover); padding: 10px; border-radius: 6px; border: 1px solid var(--border-color); }
    .kpi-mini span { display: block; font-size: 0.75rem; color: var(--text-secondary); }
    .kpi-mini strong { font-size: 1.1rem; color: var(--text-primary); }
    
    .orders-list { 
        flex: 1; 
        overflow-y: auto; 
        padding: 10px; 
    }
    .order-card { 
        background: var(--bg-card); 
        border-radius: 4px; 
        padding: 15px; 
        margin-bottom: 10px; 
        border: 1px solid var(--border-color);
        border-left-width: 4px; 
        cursor: pointer; 
        transition: 0.2s; 
        box-shadow: var(--shadow-card);
    }
    .order-card:hover { background: var(--bg-card-hover); }
    .order-card.active { background: #EBF3FC; border-color: var(--accent-blue); }
    .order-header { display: flex; justify-content: space-between; margin-bottom: 5px; }
    .company-name { font-weight: 600; color: var(--text-primary); }
    .price-tag { color: var(--success); font-weight: 600; font-size: 0.8rem; }
    
    .map-wrapper { 
        flex: 1; 
        position: relative; 
        height: 100%; 
        width: 100%;
        min-width: 0; /* Important for flex child */
    }
    #map { 
        width: 100%; 
        height: 100%; 
        background: var(--bg-body);
    }
    .map-legend {
        position: absolute; bottom: 20px; right: 20px; 
        background: rgba(255,255,255,0.9); padding: 10px; border-radius: 4px; 
        z-index: 1000; font-size: 0.8rem; color: var(--text-primary);
        box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }
    .urgent { color: var(--danger); font-weight: bold; }
    .status-dot { width: 8px; height: 8px; border-radius: 50%; }
    .orders-list::-webkit-scrollbar { width: 6px; }
    .orders-list::-webkit-scrollbar-thumb { background: #bfbfbf; border-radius: 3px; }
    
    /* MAP THEME HACK: Make OSM look like Light Theme */
    .desaturated-map {
        filter: grayscale(100%) brightness(1.05) contrast(0.95);
    }
    `]
})
export class MapComponent implements AfterViewInit {
    dataService = inject(DataService);
    data = this.dataService.data;
    timeline = this.dataService.timeline;

    private map: L.Map | undefined;

    // Store layers by Route ID for "Focus Mode" updates
    private routeLayers = new Map<number, RouteLayerGroup>();

    selectedDateIndex = signal<number>(0);
    focusedRouteId = signal<number | null>(null);

    // Concurrency Control - Dynamic "Slow Start"
    private queue: Array<() => Promise<void>> = [];
    private activeRequests = 0;
    private currentConcurrency = 2; // Start slow
    private readonly MIN_CONCURRENCY = 2;
    private readonly MAX_CONCURRENCY_CAP = 6;
    private last429Time = 0;

    private routeColors = new Map<number, string>();
    private colorPalette = [
        '#4cc9f0', '#f72585', '#7209b7', '#3a0ca3', '#4361ee',
        '#f3722c', '#f9c74f', '#90be6d', '#4d908e', '#577590'
    ];

    constructor() {
        // Redraw map when filtered routes change
        effect(() => {
            const routes = this.filteredRoutes();
            if (this.map) {
                this.redrawMap(routes);
            }
        });

        // Update Opacity/Style when Focus Changes
        effect(() => {
            const focusedId = this.focusedRouteId();
            this.updateLayerStyles(focusedId);
        });

        // Log global urgency stats once data is loaded
        effect(() => {
            const d = this.data();
            if (d) {
                let urgent = 0, normal = 0, flexible = 0;
                d.rutas.forEach(r => {
                    r.entregas.forEach(del => {
                        if (del.urgencia === 'URGENTE') urgent++;
                        else if (del.urgencia === 'NORMAL') normal++;
                        else flexible++;
                    });
                });
                console.log(`[Global Data Stats] Urgent: ${urgent}, Normal: ${normal}, Flexible: ${flexible}`);
            }
        });
    }

    ngAfterViewInit(): void {
        this.initMap();
    }

    selectedDateStr = computed(() => {
        const dates = this.timeline();
        if (dates.length === 0) return "Cargando...";
        const dateStr = dates[this.selectedDateIndex()];
        if (!dateStr) return "Desconocida";

        try {
            const date = new Date(dateStr);
            // Example: "miércoles, 17 de diciembre de 2025"
            return date.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        } catch {
            return dateStr;
        }
    });

    uniqueVehicles = computed(() => {
        const routes = this.filteredRoutes();
        const vehicles = new Set(routes.map(r => r.vehiculo_asignado?.matricula_simulada));
        return vehicles.size;
    });

    filteredRoutes = computed(() => {
        const d = this.data();
        const dates = this.timeline();
        if (!d || dates.length === 0) return [];

        const targetDateStr = dates[this.selectedDateIndex()];
        const targetDate = new Date(targetDateStr).getTime();
        const nextDay = targetDate + 24 * 60 * 60 * 1000;

        return d.rutas.filter(r => {
            const routeStart = new Date(r.fecha_salida_base.replace(' ', 'T')).getTime();
            const routeEnd = routeStart + (r.dias_totales_ruta * 24 * 60 * 60 * 1000);
            const isInDay = routeStart < nextDay && routeEnd > targetDate;
            return isInDay;
        });
    });

    onDateChange(event: any) {
        this.selectedDateIndex.set(Number(event.target.value));
        this.focusedRouteId.set(null);
    }

    resetSelection() {
        this.focusedRouteId.set(null);
        if (this.map) {
            this.map.setView([40.4168, -3.7038], 6);
        }
    }

    focusRoute(route: Route) {
        // Toggle focus: if already focused, un-focus
        if (this.focusedRouteId() === route.id_ruta) {
            this.focusedRouteId.set(null);
        } else {
            this.focusedRouteId.set(route.id_ruta);
            if (!this.map) return;

            const points: L.LatLngTuple[] = [];
            route.ciudades_paso.forEach(c => {
                const co = getCityCoords(c);
                if (co) points.push([co.lat, co.lng]);
            });
            if (points.length > 0) {
                this.map.fitBounds(L.latLngBounds(points), { padding: [50, 50] });
            }
        }
    }

    getRouteColor(id: number): string {
        if (!this.routeColors.has(id)) {
            const color = this.colorPalette[id % this.colorPalette.length];
            this.routeColors.set(id, color);
        }
        return this.routeColors.get(id)!;
    }

    getRouteSummary(route: Route): string {
        // Format: "20 dic 08:00 > 23 dic 14:00"
        const formatDate = (s: string) => {
            const d = new Date(s.replace(' ', 'T'));
            // Use Spanish locale for month
            return `${d.getDate()} ${d.toLocaleString('es-ES', { month: 'short' })} ${d.getHours()}:${d.getMinutes().toString().padStart(2, '0')}`;
        };
        return `${formatDate(route.fecha_salida_base)} ➔ ${formatDate(route.fecha_retorno_base)}`;
    }

    initMap(): void {
        const mapContainer = document.getElementById('map');
        if (!mapContainer) return;

        this.map = L.map('map', {
            zoomControl: false,
            attributionControl: false
        }).setView([40.4168, -3.7038], 6);

        // Spanish Controls
        L.control.zoom({
            zoomInTitle: 'Acercar',
            zoomOutTitle: 'Alejar'
        }).addTo(this.map);

        L.control.attribution({
            prefix: '<a href="https://leafletjs.com" title="Una librería JS para mapas interactivos">Leaflet</a>'
        }).addTo(this.map);

        // Use OpenStreetMap for Spanish labels, but desaturate it via CSS to match Light Theme
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            maxZoom: 19,
            className: 'desaturated-map'
        }).addTo(this.map);

        setTimeout(() => { this.map?.invalidateSize(); }, 200);
    }

    private mapGenerationId = 0;

    redrawMap(routes: Route[]) {
        if (!this.map) return;

        // Reset dynamic concurrency on new redraw to be safe
        this.currentConcurrency = this.MIN_CONCURRENCY;

        // Cancel pending tasks
        this.queue = [];
        this.clearMap();

        this.mapGenerationId++;
        const currentGen = this.mapGenerationId;
        console.log(`[Map] Redrawing ${routes.length} routes. Gen: ${currentGen}`);

        routes.forEach((r, index) => {
            const color = this.getRouteColor(r.id_ruta);
            // Queue request to ensure strictly road-based routing
            this.enqueueRouteDraw(r, color, currentGen);
        });
    }

    clearMap() {
        this.routeLayers.forEach(layer => {
            layer.markers.forEach(m => m.remove());
            layer.polylines.forEach(p => p.remove());
        });
        this.routeLayers.clear();
    }

    enqueueRouteDraw(route: Route, color: string, gen: number) {
        this.queue.push(async () => {
            if (this.mapGenerationId === gen) {
                await this.drawRoute(route, color, gen);
            }
        });
        this.processQueue();
    }

    processQueue() {
        // Respect dynamic concurrency limit
        if (this.activeRequests >= this.currentConcurrency || this.queue.length === 0) return;

        // Check if we are in "cool down" from a recent 429
        if (Date.now() - this.last429Time < 2000) {
            setTimeout(() => this.processQueue(), 500);
            return;
        }

        const task = this.queue.shift();
        if (task) {
            this.activeRequests++;
            task().finally(() => {
                this.activeRequests--;
                // Immediately pick up next task
                this.processQueue();
            });
            // Try to spawn another concurrent task up to the current limit
            this.processQueue();
        }
    }

    // --- called on SUCCESS of a fetch ---
    increaseConcurrency() {
        if (this.currentConcurrency < this.MAX_CONCURRENCY_CAP) {
            this.currentConcurrency++;
            // Try to process more if we just opened a slot
            this.processQueue();
        }
    }

    // --- called on 429/LIMIT of a fetch ---
    decreaseConcurrency() {
        this.currentConcurrency = Math.max(this.MIN_CONCURRENCY, Math.floor(this.currentConcurrency / 2));
        this.last429Time = Date.now();
        console.warn(`[Map] Congestion detected. Lowering concurrency to ${this.currentConcurrency}`);
    }

    async drawRoute(route: Route, color: string, generationId: number) {
        if (!this.map) return;
        if (this.mapGenerationId !== generationId) return;
        if (!route.ciudades_paso || route.ciudades_paso.length === 0) return;

        const validPoints: L.LatLngTuple[] = [];

        // Prepare storage for this route's layers
        const layerGroup: RouteLayerGroup = { markers: [], polylines: [] };

        // Draw Markers
        route.ciudades_paso.forEach((city) => {
            const coords = getCityCoords(city);
            if (coords) {
                const latLng: L.LatLngTuple = [coords.lat, coords.lng];
                validPoints.push(latLng);

                if (this.mapGenerationId !== generationId) return;

                const isHub = city.toLowerCase().includes("mataró");
                let radius = isHub ? 6 : 4;
                let borderColor = isHub ? '#fff' : color;

                const markerHtml = `
                    <div style="
                        background-color: ${isHub ? 'var(--accent-blue)' : color};
                        width: ${radius * 2}px; height: ${radius * 2}px;
                        border-radius: 50%;
                        border: 2px solid ${borderColor};
                    "></div>`;

                const icon = L.divIcon({
                    className: 'custom-pin',
                    html: markerHtml,
                    iconSize: [radius * 2, radius * 2]
                });

                const m = L.marker(latLng, { icon: icon }).addTo(this.map!);

                let details = "";
                const cityDeliveries = route.entregas.filter(e => e.ciudad_destino.includes(city) || city.includes(e.ciudad_destino));
                if (cityDeliveries.length > 0) {
                    details = `<br><span style='font-size:0.8rem; opacity:0.8'>Ruta ${route.id_ruta} • ${cityDeliveries.length} entregas</span>`;
                }

                m.bindPopup(`<strong>${city}</strong>${details}`);
                layerGroup.markers.push(m);
            }
        });

        // Store markers immediately
        this.routeLayers.set(route.id_ruta, layerGroup);

        if (validPoints.length >= 2) {
            try {
                if (this.mapGenerationId !== generationId) return;
                // STRICT MODE: No fallback to straight lines.
                // We will retry internally until success or hard failure.
                await this.fetchValhallaRoute(route.id_ruta, color, validPoints, generationId, layerGroup);

                // If successful, maybe ramp up speed
                this.increaseConcurrency();

            } catch (err: any) {
                if (err.message && err.message.includes("Retriable")) {
                    // If it failed despite retries with "Retriable", we let it go,
                    // but the backoff logic inside fetchValhallaLegWithRetry should have handled it.
                    // Here we just ensure we throttle politely.
                    this.decreaseConcurrency();
                }
                console.error(`[Map] Final failure for route ${route.id_ruta}.`, err);
            }
        }

        // Initial style application (opacity check)
        this.updateLayerStyles(this.focusedRouteId());
    }

    async fetchValhallaRoute(routeId: number, color: string, validPoints: L.LatLngTuple[], generationId: number, layerGroup: RouteLayerGroup) {
        try {
            // Leg-by-leg fetching
            const legPromises = [];
            for (let i = 0; i < validPoints.length - 1; i++) {
                const start = validPoints[i];
                const end = validPoints[i + 1];
                legPromises.push(this.fetchValhallaLegWithRetry(start, end, 3));
            }

            const results = await Promise.all(legPromises);

            if (this.mapGenerationId !== generationId) return;

            const allPoints: L.LatLngTuple[] = [];
            let totalDistance = 0;

            for (const res of results) {
                if (!res) throw new Error("A route leg failed to load.");
                const points = this.decodePolyline(res.shape);
                allPoints.push(...points);
                totalDistance += res.distance;
            }

            if (allPoints.length > 0 && this.map) {
                const polyline = L.polyline(allPoints, {
                    color: color,
                    weight: 4,
                    opacity: 0.8
                }).addTo(this.map);

                polyline.bindPopup(`Ruta ${routeId}<br>Distancia: ${totalDistance.toFixed(1)} km`);

                // Add to layer group for styles
                layerGroup.polylines.push(polyline);

                // Ensure correct z-index
                polyline.bringToFront();
            }

        } catch (err) {
            throw err; // Propagate up to queue handler
        }
    }

    async fetchValhallaLegWithRetry(start: L.LatLngTuple, end: L.LatLngTuple, retries = 3): Promise<{ shape: string, distance: number } | null> {
        try {
            const locations = [
                { lat: start[0], lon: start[1] },
                { lat: end[0], lon: end[1] }
            ];

            const requestBody = {
                locations: locations,
                costing: "auto",
                directions_options: { units: "km" }
            };

            const url = `/api/valhalla`;
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestBody)
            });

            if (!response.ok) {
                // If rate limited (429) or server error (5xx), explicit retry
                if (response.status === 429 || response.status >= 500) {
                    // Signal to decrease concurrency
                    this.decreaseConcurrency();
                    throw new Error(`Retriable status ${response.status}`);
                }
                return null;
            }

            const json = await response.json();

            if (json.trip && json.trip.legs && json.trip.legs.length > 0) {
                return {
                    shape: json.trip.legs[0].shape,
                    distance: json.trip.legs[0].summary.length
                };
            }
            return null;

        } catch (e) {
            if (retries > 0) {
                // Increased exponential backoff: 1s, 2s, 4s
                const delay = Math.pow(2, 3 - retries) * 1000;
                await new Promise(res => setTimeout(res, delay));
                return this.fetchValhallaLegWithRetry(start, end, retries - 1);
            }
            throw e;
        }
    }

    private decodePolyline(str: string): L.LatLngTuple[] {
        let index = 0, lat = 0, lng = 0, coordinates: L.LatLngTuple[] = [], shift = 0, result = 0, byte = null, latitude_change, longitude_change, factor = Math.pow(10, 6);

        while (index < str.length) {
            byte = null; shift = 0; result = 0;
            do {
                byte = str.charCodeAt(index++) - 63;
                result |= (byte & 0x1f) << shift;
                shift += 5;
            } while (byte >= 0x20);
            latitude_change = ((result & 1) ? ~(result >> 1) : (result >> 1));
            shift = result = 0;
            do {
                byte = str.charCodeAt(index++) - 63;
                result |= (byte & 0x1f) << shift;
                shift += 5;
            } while (byte >= 0x20);
            longitude_change = ((result & 1) ? ~(result >> 1) : (result >> 1));
            lat += latitude_change;
            lng += longitude_change;
            coordinates.push([lat / factor, lng / factor]);
        }
        return coordinates;
    }

    updateLayerStyles(focusedId: number | null) {
        this.routeLayers.forEach((layer, routeId) => {
            const isDimmed = focusedId !== null && routeId !== focusedId;
            const myColor = this.getRouteColor(routeId);

            // Polylines
            layer.polylines.forEach(p => {
                if (isDimmed) {
                    p.setStyle({ opacity: 0.1, weight: 2, color: '#888' });
                    p.bringToBack();
                } else {
                    p.setStyle({ opacity: 0.8, weight: 4, color: myColor });
                    if (focusedId === routeId) p.bringToFront();
                }
            });

            // Markers
            layer.markers.forEach(m => {
                const opacity = isDimmed ? 0.3 : 1;
                m.setOpacity(opacity);
            });
        });
    }
}
