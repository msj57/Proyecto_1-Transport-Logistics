export interface ExecutiveSummary {
    beneficio_neto_total: number;
    coste_total_operacion: number;
    total_vehiculos_adquiridos: number;
    total_km_recorridos: number;
    total_rutas_realizadas: number;
    total_lineas_entregadas: number;
    entregas_por_urgencia: {
        URGENTE: number;
        NORMAL: number;
        FLEXIBLE: number;
    };
}

export interface FleetVehicle {
    id: string; // "veh_1_277"
    modelo: string;
    capacidad_maxima: number;
    coste_compra: number;
}

export interface Delivery {
    id_pedido: number;
    producto_id: number;
    cantidad: number;
    ciudad_destino: string;
    urgencia: "URGENTE" | "NORMAL" | "FLEXIBLE";
    fecha_fin_fabricacion: string;
    fecha_caducidad: string;
    fecha_entrega_estimada: string;
    estado_entrega: string;
}

export interface AssignedVehicle {
    nombre_modelo: string;
    matricula_simulada: string;
    es_reutilizado: boolean;
    carga_uso: string; // "220/650 kg"
}

export interface Route {
    id_ruta: number;
    vehiculo_asignado: AssignedVehicle;
    fecha_salida_base: string;
    fecha_retorno_base: string;
    duracion_total_horas_trabajo: number;
    dias_totales_ruta: number;
    coste_conductor: number;
    km_recorridos: number;
    ciudades_paso: string[];
    entregas: Delivery[];
    coste_ruta_combustible: number;
    beneficio_ruta: number;
    coste_vehiculo_amortizado_ruta: number;
}

export interface OptimizedData {
    resumen_ejecutivo: ExecutiveSummary;
    flota_adquirida: FleetVehicle[];
    rutas: Route[];
}
