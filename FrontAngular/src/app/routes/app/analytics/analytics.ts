import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataService } from '../../../services/data.service';

@Component({
    selector: 'app-analytics',
    standalone: true,
    imports: [CommonModule],
    template: `
    <div class="analytics-container">
        <header class="page-header">
            <div>
                <h2>Resumen Financiero y Operativo</h2>
                <p class="subtitle">Dashboard de rendimiento logístico y análisis de costes.</p>
            </div>
            <div class="header-actions">
                <button class="btn-export" (click)="downloadCSV()"><i class="ph ph-download-simple"></i> Exportar Informe</button>
            </div>
        </header>

        @if (data(); as d) {
            <!-- TOP KPI CARDS -->
            <div class="kpi-grid">
                <div class="kpi-card highlight-success">
                    <div class="icon-box success"><i class="ph ph-trend-up"></i></div>
                    <div class="kpi-content">
                        <span class="label">Beneficio Neto Total</span>
                        <span class="value success">{{ d.resumen_ejecutivo.beneficio_neto_total | currency:'EUR':'symbol':'1.0-0' }}</span>
                        <span class="subtext">Margen: <strong>{{ profitMargin() }}%</strong></span>
                    </div>
                </div>
                
                <div class="kpi-card highlight-warning">
                    <div class="icon-box warning"><i class="ph ph-coins"></i></div>
                    <div class="kpi-content">
                        <span class="label">Coste Operativo Total</span>
                        <span class="value">{{ d.resumen_ejecutivo.coste_total_operacion | currency:'EUR':'symbol':'1.0-0' }}</span>
                        <span class="subtext">{{ (d.resumen_ejecutivo.coste_total_operacion / d.resumen_ejecutivo.total_km_recorridos) | number:'1.2-2' }} €/km</span>
                    </div>
                </div>

                <div class="kpi-card highlight-info">
                    <div class="icon-box info"><i class="ph ph-truck"></i></div>
                    <div class="kpi-content">
                        <span class="label">Rutas realizadas</span>
                        <span class="value">{{ d.resumen_ejecutivo.total_rutas_realizadas }} <small style="font-size:1rem; font-weight:400">rutas</small></span>
                        <span class="subtext">{{ d.resumen_ejecutivo.total_km_recorridos | number:'1.0-0' }} km recorridos</span>
                    </div>
                </div>

                <div class="kpi-card highlight-purple">
                    <div class="icon-box purple"><i class="ph ph-package"></i></div>
                    <div class="kpi-content">
                        <span class="label">Volumen Entregado</span>
                        <span class="value">{{ totalPackages() }} <small style="font-size:1rem; font-weight:400">paquetes</small></span>
                        <!-- Removed Efficiency as requested -->
                    </div>
                </div>
            </div>

            <div class="dashboard-grid">
                <!-- COST STRUCTURE -->
                <div class="dashboard-card cost-breakdown">
                    <h3><i class="ph ph-chart-pie-slice"></i> Estructura de Costes</h3>
                    <div class="breakdown-list">
                        <div class="breakdown-item">
                            <div class="bd-info">
                                <span class="bd-label">Combustible</span>
                                <span class="bd-amount">{{ totalFuel() | currency:'EUR':'symbol':'1.0-0' }}</span>
                            </div>
                            <div class="progress-bar"><div class="fill warning" [style.width]="(totalFuel() / d.resumen_ejecutivo.coste_total_operacion * 100) + '%'"></div></div>
                        </div>
                        <div class="breakdown-item">
                            <div class="bd-info">
                                <span class="bd-label">Conductores</span>
                                <span class="bd-amount">{{ totalDrivers() | currency:'EUR':'symbol':'1.0-0' }}</span>
                            </div>
                            <div class="progress-bar"><div class="fill info" [style.width]="(totalDrivers() / d.resumen_ejecutivo.coste_total_operacion * 100) + '%'"></div></div>
                        </div>
                        <div class="breakdown-item">
                            <div class="bd-info">
                                <span class="bd-label">Amortización Vehículos</span>
                                <span class="bd-amount">{{ totalAmortization() | currency:'EUR':'symbol':'1.0-0' }}</span>
                            </div>
                            <div class="progress-bar"><div class="fill purple" [style.width]="(totalAmortization() / d.resumen_ejecutivo.coste_total_operacion * 100) + '%'"></div></div>
                        </div>
                    </div>
                </div>

                <!-- TOP ROUTES -->
                <div class="dashboard-card top-routes">
                    <h3><i class="ph ph-crown"></i> Top 5 Rutas Más Rentables</h3>
                    <div class="routes-table-wrapper">
                        <table class="simple-table">
                            <thead>
                                <tr>
                                    <th>Ruta</th>
                                    <th>Destinos</th>
                                    <th style="text-align: right;">Beneficio</th>
                                </tr>
                            </thead>
                            <tbody>
                                @for (route of topRoutes(); track route.id_ruta) {
                                    <tr>
                                        <td><span class="route-badge">#{{route.id_ruta}}</span></td>
                                        <td style="font-size: 0.85rem; color: #aaa;">{{ getRouteDestinations(route) }}</td>
                                        <td class="success font-weight-bold" style="text-align: right;">{{ route.beneficio_ruta | currency:'EUR':'symbol':'1.0-0' }}</td>
                                    </tr>
                                }
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        }
    </div>
  `,
    styles: [`
    .analytics-container { padding: 30px; max-width: 1400px; margin: 0 auto; color: var(--text-primary); height: 100%; overflow-y: auto; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 30px; border-bottom: 1px solid var(--border-color); padding-bottom: 20px; }
    .subtitle { color: var(--text-secondary); margin-top: 5px; font-size: 0.95rem; }
    .btn-export { background: #fff; color: var(--text-primary); border: 1px solid var(--border-color); padding: 8px 16px; border-radius: 4px; cursor: pointer; display: flex; gap: 8px; align-items: center; transition: 0.2s; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
    .btn-export:hover { background: #f0f0f0; }

    /* KPI Grid */
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px; margin-bottom: 30px; }
    .kpi-card { background: var(--bg-card); padding: 20px; border-radius: 8px; border: 1px solid var(--border-color); display: flex; align-items: center; gap: 15px; transition: transform 0.2s; position: relative; overflow: hidden; box-shadow: var(--shadow-card); }
    .kpi-card:hover { transform: translateY(-2px); border-color: var(--accent-blue); }
    
    /* Left Border Accents */
    .highlight-success { border-left: 4px solid var(--success) !important; }
    .highlight-warning { border-left: 4px solid var(--warning) !important; }
    .highlight-info { border-left: 4px solid var(--accent-blue) !important; }
    .highlight-purple { border-left: 4px solid #7209b7 !important; }
    
    .icon-box { width: 50px; height: 50px; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 1.5rem; flex-shrink: 0; }
    .icon-box.success { background: rgba(16, 124, 16, 0.1); color: var(--success); }
    .icon-box.warning { background: rgba(216, 59, 1, 0.1); color: var(--warning); }
    .icon-box.info { background: rgba(0, 120, 212, 0.1); color: var(--accent-blue); }
    .icon-box.purple { background: rgba(114, 9, 183, 0.1); color: #7209b7; }

    .kpi-content { display: flex; flex-direction: column; justify-content: center; width: 100%; text-align: center; } 
    .kpi-content .label { font-size: 0.75rem; text-transform: uppercase; color: var(--text-secondary); font-weight: 600; letter-spacing: 0.5px; }
    .kpi-content .value { font-size: 1.6rem; font-weight: 700; color: var(--text-primary); line-height: 1.2; margin: 4px 0; }
    .kpi-content .value.success { color: var(--success); }
    .kpi-content .subtext { font-size: 0.8rem; color: var(--text-muted); min-height: 19px; }

    /* Dashboard Grid */
    .dashboard-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    @media (max-width: 900px) { .dashboard-grid { grid-template-columns: 1fr; } }
    .dashboard-card { background: var(--bg-card); border-radius: 8px; border: 1px solid var(--border-color); padding: 25px; box-shadow: var(--shadow-card); }
    .dashboard-card h3 { margin-top: 0; margin-bottom: 20px; font-size: 1.1rem; display: flex; align-items: center; gap: 10px; color: var(--text-primary); }

    /* Breakdown */
    .breakdown-list { display: flex; flex-direction: column; gap: 20px; }
    .bd-info { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 0.9rem; }
    .bd-label { color: var(--text-secondary); }
    .bd-amount { font-weight: 600; color: var(--text-primary); }
    .progress-bar { height: 8px; background: #E1DFDD; border-radius: 4px; overflow: hidden; }
    .fill { height: 100%; border-radius: 4px; }
    .fill.warning { background: var(--warning); }
    .fill.info { background: var(--accent-blue); }
    .fill.purple { background: #7209b7; }

    /* Table */
    .simple-table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    .simple-table th { text-align: left; padding: 10px; color: var(--text-secondary); font-size: 0.75rem; text-transform: uppercase; border-bottom: 1px solid var(--border-color); }
    .simple-table td { padding: 12px 10px; border-bottom: 1px solid var(--border-color); color: var(--text-primary); }
    .simple-table tr:last-child td { border-bottom: none; }
    .route-badge { background: #f0f0f0; color: var(--text-primary); padding: 3px 8px; border-radius: 4px; font-size: 0.8rem; font-weight: 600; border: 1px solid #e0e0e0; }
    .success { color: var(--success) !important; }
    `]
})
export class AnalyticsComponent {
    dataService = inject(DataService);
    data = this.dataService.data;

    profitMargin = computed(() => {
        const d = this.data();
        if (!d) return 0;
        const revenue = d.resumen_ejecutivo.beneficio_neto_total + d.resumen_ejecutivo.coste_total_operacion;
        return ((d.resumen_ejecutivo.beneficio_neto_total / revenue) * 100).toFixed(1);
    });

    totalPackages = computed(() => {
        const d = this.data();
        if (!d) return 0;
        let packages = 0;
        d.rutas.forEach(r => {
            r.entregas.forEach(e => packages += 1);
        });
        return packages;
    });

    efficiency = computed(() => {
        const d = this.data();
        if (!d) return 0;
        return (d.resumen_ejecutivo.total_km_recorridos / this.totalPackages()).toFixed(1);
    });

    totalFuel = computed(() => {
        const d = this.data();
        return d ? d.rutas.reduce((acc, r) => acc + r.coste_ruta_combustible, 0) : 0;
    });

    totalDrivers = computed(() => {
        const d = this.data();
        return d ? d.rutas.reduce((acc, r) => acc + r.coste_conductor, 0) : 0;
    });

    totalAmortization = computed(() => {
        const d = this.data();
        return d ? d.rutas.reduce((acc, r) => acc + r.coste_vehiculo_amortizado_ruta, 0) : 0;
    });

    topRoutes = computed(() => {
        const d = this.data();
        if (!d) return [];
        return [...d.rutas].sort((a, b) => b.beneficio_ruta - a.beneficio_ruta).slice(0, 5);
    });

    getRouteDestinations(route: any): string {
        const cities = route.ciudades_paso.filter((c: string) => !c.toLowerCase().includes('mataró'));
        return cities.slice(0, 2).join(', ') + (cities.length > 2 ? '...' : '');
    }

    downloadCSV() {
        const d = this.data();
        if (!d) return;

        const headers = ['ID Ruta', 'Vehículo', 'Destinos', 'Coste Total (€)', 'Beneficio (€)', 'Margen (%)'];
        const rows = d.rutas.map(r => {
            const cost = r.coste_ruta_combustible + r.coste_conductor + r.coste_vehiculo_amortizado_ruta;
            const margin = ((r.beneficio_ruta / (r.beneficio_ruta + cost)) * 100).toFixed(1);
            const destinations = r.ciudades_paso.filter(c => !c.includes('Mataró')).join('; ');

            return [
                r.id_ruta,
                r.vehiculo_asignado.matricula_simulada,
                `"${destinations}"`,
                cost.toFixed(2),
                r.beneficio_ruta.toFixed(2),
                margin
            ].join(',');
        });

        const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `informe_logistica_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
    }
}
