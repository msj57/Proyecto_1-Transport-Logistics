import { Component } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';

@Component({
    selector: 'app-main-layout',
    standalone: true,
    imports: [RouterOutlet, RouterLink, RouterLinkActive],
    template: `
    <header style="background-color: var(--bg-nav); height: 60px; display: flex; align-items: center; justify-content: space-between; padding: 0 24px; border-bottom: 1px solid var(--border-color); z-index: 1000;">
        <a class="logo" routerLink="/landing" style="text-decoration: none; display: flex; align-items: center; gap: 10px; cursor: pointer;">
            <img src="logopraefectus.png" style="height: 32px;" alt="Praefectus Logo" />
            <span style="font-weight: 700; font-size: 1.1rem; color: var(--text-primary); letter-spacing: 0.5px;">Praefectus</span>
        </a>
        <div class="user-profile" style="display: flex; align-items: center; gap: 12px;">
            <div style="text-align: right; line-height: 1.2;">
                <div style="font-size: 0.9rem; font-weight: 600; color: var(--text-primary);">Admin</div>
                <div style="font-size: 0.75rem; color: var(--text-secondary);">Logística Central</div>
            </div>
            <div class="avatar" style="width: 32px; height: 32px; background: linear-gradient(135deg, var(--accent-blue), #4cc9f0); border-radius: 50%; display: grid; place-items: center; font-weight: bold; font-size: 0.8rem; color: white;">AD</div>
        </div>
    </header>

    <div class="view-container active" style="display:block; height: calc(100vh - 60px);">
        <div class="app-layout">
            <nav class="app-sidebar">
                <div class="nav-item" routerLink="map" routerLinkActive="active" title="Mapa de Rutas">
                    <i class="ph ph-map-trifold"></i>
                </div>
                <div class="nav-item" routerLink="analytics" routerLinkActive="active" title="Analítica y Costes">
                    <i class="ph ph-chart-pie-slice"></i>
                </div>
                <div class="nav-item" routerLink="fleet" routerLinkActive="active" title="Gestión de Flota">
                    <i class="ph ph-truck"></i>
                </div>
                
                <div class="sidebar-footer" style="margin-top: auto; padding-bottom: 20px; display: flex; justify-content: center;">
                    <i class="ph ph-hexagon" style="color: var(--accent-blue); font-size: 1.5rem; opacity: 0.7;"></i>
                </div>
            </nav>

            <main class="app-content">
                <router-outlet></router-outlet>
            </main>
        </div>
    </div>
  `
})
export class MainLayoutComponent { }
