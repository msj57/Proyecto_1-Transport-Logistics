import { Component, inject, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataService } from '../../../services/data.service';
import { FormsModule } from '@angular/forms';

@Component({
    selector: 'app-fleet',
    standalone: true,
    imports: [CommonModule, FormsModule],
    template: `
    <div class="fleet-container">
        
        <!-- Headers & Navigation -->
        <div class="fleet-header">
            <h2>Gestión de Flota</h2>
            <div class="tabs">
                <button class="tab-btn" [class.active]="currentTab() === 'active'" (click)="currentTab.set('active')">
                    <i class="ph ph-truck-trailer"></i> Flota Operativa
                </button>
                <button class="tab-btn" [class.active]="currentTab() === 'acquired'" (click)="currentTab.set('acquired')">
                    <i class="ph ph-garage"></i> Mi Garaje ({{ allVehiclesCount() }})
                </button>
                <button class="tab-btn" [class.active]="currentTab() === 'shop'" (click)="currentTab.set('shop')">
                    <i class="ph ph-shopping-cart"></i> Concesionario
                </button>
            </div>
            
            @if (currentTab() !== 'shop') {
                <div class="date-selector">
                     <span style="font-size: 0.9rem; color: var(--text-secondary);">Fecha Operación:</span>
                     <select [(ngModel)]="selectedDate" style="padding: 6px; background: #fff; color: var(--text-primary); border: 1px solid var(--border-color); border-radius: 4px; min-width: 120px;">
                        @for (date of timeline(); track date) {
                            <option [value]="date">{{ date }}</option>
                        }
                     </select>
                </div>
            }
        </div>

        <!-- TAB: ACTIVE FLEET -->
        @if (currentTab() === 'active') {
            <div class="active-fleet-view">
                @if (activeFleet().length === 0) {
                    <div class="empty-state">
                        <i class="ph ph-calendar-slash"></i>
                        <p>No hay vehículos operando en la fecha seleccionada ({{ selectedDate() }}).</p>
                    </div>
                } @else {
                     <div class="fleet-cards-grid">
                        @for (item of activeFleet(); track item.vehicle.id) {
                            <div class="vehicle-card" [style.border-top-color]="item.statusColor">
                                <div class="card-header">
                                    <div class="v-id">{{ item.vehicle.id }}</div>
                                    <div class="v-model">{{ item.vehicle.modelo }}</div>
                                </div>
                                <div class="card-stats">
                                    <div class="stat">
                                        <label>Salida</label>
                                        <span>{{ formatDateTime(item.salida) }}</span>
                                    </div>
                                    <div class="stat">
                                        <label>Llegada</label>
                                        <span>{{ formatDateTime(item.llegada) }}</span>
                                    </div>
                                    <div class="stat">
                                        <label>Coste</label>
                                        <span class="text-warning">{{ item.coste | currency:'EUR':'symbol':'1.0-0' }}</span>
                                    </div>
                                    <div class="stat">
                                        <label>Beneficio</label>
                                        <span class="text-success">{{ item.beneficio | currency:'EUR':'symbol':'1.0-0' }}</span>
                                    </div>
                                </div>
                                
                                <div class="cargo-section">
                                    <h5><i class="ph ph-package"></i> Carga / Pedidos</h5>
                                    <div class="cargo-list">
                                        @for (del of item.route?.entregas; track del.id_pedido) {
                                            <div class="cargo-item">
                                                <div class="cargo-row">
                                                    <span class="cargo-id">#{{ del.id_pedido }}</span>
                                                    <span class="status-tag" [class.done]="del.estado_entrega === 'A Tiempo'" [class.pending]="!del.estado_entrega">
                                                        {{ del.estado_entrega || 'Pendiente' }}
                                                    </span>
                                                </div>
                                                <div class="cargo-company"><i class="ph ph-building"></i> Cliente Genérico</div>
                                                <div class="cargo-desc">{{ del.cantidad }} un. -> <strong>{{ del.ciudad_destino }}</strong></div>
                                                <div class="cargo-meta">
                                                    <span>Urgencia: <strong [class.urgent]="del.urgencia==='URGENTE'">{{ del.urgencia }}</strong></span>
                                                </div>
                                            </div>
                                        }
                                    </div>
                                </div>
                            </div>
                        }
                     </div>
                }
            </div>
        }

        <!-- TAB: GARAGE (All Vehicles) -->
        @if (currentTab() === 'acquired') {
            <div class="garage-view">
                <!-- Simple filter or sort if needed -->
                <div style="margin-bottom: 10px; color: #aaa; font-size: 0.8rem;">
                    Mostrando {{ garageVehicles().length }} vehículos adquiridos.
                </div>
                
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>ID Vehículo</th>
                            <th>Modelo</th>
                            <th>Capacidad</th>
                            <th>Estado ({{selectedDate()}})</th>
                        </tr>
                    </thead>
                    <tbody>
                        @for (v of garageVehicles(); track v.id) {
                        <tr>
                            <td><strong>{{ v.id }}</strong></td>
                            <td>{{ v.modelo }}</td>
                            <td>{{ v.capacidad_maxima }} kg</td>
                            <td>
                                @if (v.activeRoute) {
                                    <span class="status-badge active">En Ruta</span>
                                    <div style="font-size:0.75rem; color: #888; margin-top: 2px;">
                                        Destino: {{ v.activeRoute.ciudades_paso[v.activeRoute.ciudades_paso.length-1] }} <br>
                                        Retorno: {{ formatDateTime(v.returnDate) }}
                                    </div>
                                } @else {
                                    <span class="status-badge idle">Central (Disponible)</span>
                                }
                            </td>
                        </tr>
                        }
                    </tbody>
                </table>
            </div>
        }

        <!-- TAB: SHOP (Real Data) -->
        @if (currentTab() === 'shop') {
             <div class="shop-grid">
                @for (model of dealershipModels(); track model.id) {
                    <div class="shop-card">
                        <div class="icon-params">
                            <i class="ph ph-truck" style="font-size: 3rem; color: var(--accent-blue);"></i>
                        </div>
                        <div class="brand">{{ model.marca }}</div>
                        <h3>{{ model.nombre_modelo }}</h3>
                        <div class="specs">
                            <span><i class="ph ph-car-profile"></i> {{ model.tipo }}</span>
                            <span><i class="ph ph-weight"></i> {{ model.capacidad_carga_max_kg }} kg</span>
                        </div>
                         <div class="specs-mini">
                            <span><i class="ph ph-gas-pump"></i> {{ model.consumo_medio_carretera_l_100km }} L/100</span>
                            <span><i class="ph ph-speedometer"></i> {{ model.velocidad_max_kmh }} km/h</span>
                        </div>
                        <div class="price">
                            {{ model.precio_vehiculo_eur | currency:'EUR':'symbol':'1.0-0' }}
                        </div>
                        <button class="btn" style="width: 100%; margin-top: 15px;">Solicitar Compra</button>
                    </div>
                }
             </div>
        }

    </div>
  `,
    styles: [`
    .fleet-container { 
        padding: 30px; 
        max-width: 1400px; 
        margin: 0 auto; 
        color: var(--text-primary);
        height: calc(100vh - 60px); 
        overflow-y: auto; 
    }
    .fleet-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; flex-wrap: wrap; gap: 20px; }
    .tabs { display: flex; gap: 10px; background: #E1DFDD; padding: 5px; border-radius: 4px; }
    .tab-btn { background: transparent; border: none; color: var(--text-secondary); padding: 10px 20px; cursor: pointer; border-radius: 4px; display: flex; align-items: center; gap: 8px; font-weight: 500; transition: 0.2s; }
    .tab-btn:hover { color: var(--text-primary); background: rgba(255,255,255,0.5); }
    .tab-btn.active { background: #fff; color: var(--accent-blue); box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .date-selector { display: flex; align-items: center; gap: 10px; }

    /* Cards */
    .fleet-cards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(380px, 1fr)); gap: 20px; padding-bottom: 40px; }
    .vehicle-card { background: var(--bg-card); border-radius: 6px; border: 1px solid var(--border-color); overflow: hidden; border-top: 4px solid var(--accent-blue); box-shadow: var(--shadow-card); }
    .card-header { padding: 15px; background: var(--bg-card-hover); border-bottom: 1px solid var(--border-color); display: flex; justify-content: space-between; align-items: center; }
    .v-id { font-weight: 700; color: var(--text-primary); }
    .v-model { font-size: 0.85rem; color: var(--text-secondary); }
    
    .card-stats { display: flex; padding: 15px; gap: 5px; border-bottom: 1px solid var(--border-color); background: #faf9f8; }
    .stat { flex: 1; text-align: center; border-right: 1px solid var(--border-color); }
    .stat:last-child { border: none; }
    .stat label { display: block; font-size: 0.65rem; text-transform: uppercase; color: var(--text-secondary); margin-bottom: 4px; }
    .stat span { font-weight: 600; font-size: 0.8rem; display: block; line-height: 1.2; color: var(--text-primary); }
    .text-success { color: var(--success) !important; }
    .text-warning { color: var(--warning) !important; }

    .cargo-section { padding: 15px; max-height: 300px; overflow-y: auto; }
    .cargo-item { background: #faf9f8; border-radius: 4px; padding: 10px; margin-bottom: 8px; border-left: 2px solid var(--border-color); }
    .cargo-row { display: flex; justify-content: space-between; margin-bottom: 4px; align-items:center; }
    .cargo-company { font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 4px; display:flex; align-items:center; gap: 5px; }
    .cargo-desc { font-size: 0.8rem; color: var(--text-primary); } 
    .cargo-desc strong { color: var(--text-primary); }
    .cargo-meta { display: flex; justify-content: space-between; font-size: 0.75rem; color: var(--text-muted); margin-top: 5px; }
    .status-tag { font-size: 0.65rem; padding: 2px 6px; border-radius: 4px; font-weight: bold; }
    .status-tag.done { background: rgba(16, 124, 16, 0.1); color: var(--success); }
    .status-tag.pending { background: rgba(216, 59, 1, 0.1); color: var(--warning); }

    .urgent { color: var(--danger); }

    /* Shop */
    .shop-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 20px; padding-bottom: 40px; }
    .shop-card { background: var(--bg-card); padding: 25px; border-radius: 8px; text-align: center; border: 1px solid var(--border-color); position: relative; box-shadow: var(--shadow-card); }
    .brand { text-transform: uppercase; letter-spacing: 1px; color: var(--text-secondary); font-size: 0.7rem; margin-bottom: 5px; }
    .shop-card h3 { margin: 5px 0 15px 0; font-size: 1.2rem; color: var(--text-primary); }
    .specs { display: flex; justify-content: center; gap: 15px; color: var(--text-secondary); margin-bottom: 10px; font-size: 0.9rem; }
    .specs-mini { display: flex; justify-content: center; gap: 15px; color: var(--text-muted); font-size: 0.8rem; margin-bottom: 15px; }
    .shop-card .price { font-size: 1.4rem; color: var(--success); font-weight: 700; }
    
    .btn { background-color: var(--accent-blue); color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer; }
    .btn:hover { background-color: #005a9e; }

    .status-badge { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 0.75rem; font-weight: 600; }
    .status-badge.active { background: rgba(0, 120, 212, 0.1); color: var(--accent-blue); }
    .status-badge.idle { background: rgba(160, 160, 160, 0.1); color: var(--text-secondary); }
    `]
})
export class FleetComponent {
    dataService = inject(DataService);
    data = this.dataService.data;
    timeline = this.dataService.timeline;
    dealershipModels = computed(() => this.dataService.dealershipData()?.actual_models || []);

    currentTab = signal<'active' | 'acquired' | 'shop'>('active');
    selectedDate = signal<string>('');

    constructor() {
        effect(() => {
            const dates = this.timeline();
            if (dates.length > 0 && !this.selectedDate()) {
                this.selectedDate.set(dates[0]);
            }
        });
        effect(() => {
            console.log("FleetComponent: Dealership Data", this.dataService.dealershipData());
            console.log("FleetComponent: Computed Models", this.dealershipModels());
        });
    }

    allVehiclesCount = computed(() => this.data()?.flota_adquirida?.length || 0);

    formatDateTime(dateTimeStr: string): string {
        // "2025-12-14 08:00" -> "14/12 08:00"
        if (!dateTimeStr) return '-';
        const date = new Date(dateTimeStr.replace(' ', 'T'));
        const day = date.getDate().toString().padStart(2, '0');
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const time = dateTimeStr.split(' ')[1] || '00:00';
        return `${day}/${month} ${time}`;
    }

    activeFleet = computed(() => {
        const d = this.data();
        const dateStr = this.selectedDate();
        if (!d || !dateStr) return [];

        const targetDate = new Date(dateStr).getTime();
        const nextDay = targetDate + 24 * 60 * 60 * 1000;
        const active: any[] = [];

        d.rutas.forEach(r => {
            const start = new Date(r.fecha_salida_base.replace(' ', 'T')).getTime();
            const end = start + (r.dias_totales_ruta * 24 * 60 * 60 * 1000);

            if (start < nextDay && end > targetDate) {
                const vehicle = d.flota_adquirida.find(v => v.id === r.vehiculo_asignado.matricula_simulada) || {
                    id: r.vehiculo_asignado.matricula_simulada,
                    modelo: r.vehiculo_asignado.nombre_modelo,
                    capacidad_maxima: 0,
                    coste_compra: 0
                };

                active.push({
                    vehicle: vehicle,
                    route: r,
                    status: 'En Ruta',
                    statusColor: '#4cc9f0',
                    salida: r.fecha_salida_base,
                    llegada: r.fecha_retorno_base,
                    coste: r.coste_ruta_combustible + r.coste_conductor + r.coste_vehiculo_amortizado_ruta,
                    beneficio: r.beneficio_ruta
                });
            }
        });
        return active;
    });

    garageVehicles = computed(() => {
        const d = this.data();
        const active = this.activeFleet();
        if (!d) return [];

        return d.flota_adquirida.map(v => {
            // Check if this vehicle is active (in the active list we computed)
            const activeEntry = active.find(a => a.vehicle.id === v.id);
            if (activeEntry) {
                return {
                    ...v,
                    activeRoute: activeEntry.route,
                    returnDate: activeEntry.route.fecha_retorno_base
                };
            }
            return { ...v, activeRoute: null };
        });
    });
}
