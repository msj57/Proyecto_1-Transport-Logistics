import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { OptimizedData } from '../models/data.models';
import { firstValueFrom } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class DataService {
    public data = signal<OptimizedData | null>(null);
    public loading = signal<boolean>(false);
    public error = signal<string | null>(null);
    public timeline = signal<string[]>([]);

    public dealershipData = signal<any | null>(null);

    constructor(private http: HttpClient) {
        this.loadData();
        this.loadDealershipData();
    }

    async loadData() {
        this.loading.set(true);
        this.error.set(null);
        try {
            const text = await firstValueFrom(this.http.get('datos/rutas_optimizadas_2.txt', { responseType: 'text' }));
            const parsedData = this.parseOptimizedData(text);
            this.data.set(parsedData);
            this.extractTimeline(parsedData);
            console.log("Data Loaded successfully", parsedData);
        } catch (e: any) {
            console.error("Error fetching data:", e);
            this.error.set(e.message || "Error cargando los datos");
        } finally {
            this.loading.set(false);
        }
    }

    async loadDealershipData() {
        try {
            const modelsText = await firstValueFrom(this.http.get('datos/tablas_front/Modelos.csv', { responseType: 'text' }));
            const brandsText = await firstValueFrom(this.http.get('datos/tablas_front/Marcas.csv', { responseType: 'text' }));
            const typesText = await firstValueFrom(this.http.get('datos/tablas_front/Tipos_Vehiculo.csv', { responseType: 'text' }));

            const models = this.parseCSV(modelsText);
            const brands = this.parseCSV(brandsText);
            const types = this.parseCSV(typesText);

            const enrichedModels = models.map((m: any) => {
                const brand = brands.find((b: any) => b.id === m.id_marca);
                const type = types.find((t: any) => t.id === m.id_tipo_vehiculo);
                return {
                    ...m,
                    marca: brand ? brand.nombre : 'Desconocido',
                    tipo: type ? type.tamano : 'Desconocido'
                };
            });

            this.dealershipData.set({
                actual_models: enrichedModels,
                brands,
                types
            });
        } catch (e) {
            console.error("Error loading CSVs", e);
        }
    }

    private parseCSV(text: string): any[] {
        const lines = text.split('\n').filter(l => l.trim() !== '');
        if (lines.length < 2) return [];
        const headers = lines[0].split(',').map(h => h.trim());

        return lines.slice(1).map(line => {
            const values = line.split(',');
            const obj: any = {};
            headers.forEach((h, i) => {
                let val: any = values[i]?.trim();
                if (val && !isNaN(Number(val))) val = Number(val);
                obj[h] = val;
            });
            return obj;
        });
    }

    private extractTimeline(data: OptimizedData) {
        const dates = new Set<string>();
        data.rutas.forEach(r => {
            // Extract strict date part YYYY-MM-DD
            const start = r.fecha_salida_base.split(' ')[0];
            dates.add(start);

            // If duration > 1, add subsequent dates
            const startDate = new Date(r.fecha_salida_base.replace(' ', 'T'));
            for (let i = 1; i < r.dias_totales_ruta; i++) {
                const nextDate = new Date(startDate);
                nextDate.setDate(startDate.getDate() + i);
                dates.add(nextDate.toISOString().split('T')[0]);
            }
        });
        const sortedDates = Array.from(dates).sort();
        this.timeline.set(sortedDates);
    }

    private parseOptimizedData(text: string): OptimizedData {
        // Skip the header lines. The JSON starts with '{'
        const jsonStartIndex = text.indexOf('{');
        if (jsonStartIndex === -1) throw new Error("No JSON found in file");

        const jsonString = text.substring(jsonStartIndex);
        try {
            return JSON.parse(jsonString);
        } catch (e) {
            console.error("JSON Parse Error. String snippet:", jsonString.substring(0, 100));
            throw e;
        }
    }
}
