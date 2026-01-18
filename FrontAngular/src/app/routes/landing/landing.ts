import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="landing-page">
      <img src="mapamundi.jpg" class="bg-map" alt="Background Map" />
      <div class="content">
        <img src="logopraefectuspng.png" class="main-logo" alt="Praefectus Logo" />
        
        <h1 class="title">
            <span>Control total.</span>
            <span>Eficiencia milenaria.</span>
            <span>Tecnología actual.</span>
        </h1>
        <p class="subtitle">Te presentamos al nuevo guardián de tu logística: PRAEFECTUS.</p>
        
        <a routerLink="/app" class="cta-button">
          Construye tu Imperio
          <i class="ph ph-arrow-right"></i>
        </a>
      </div>
    </div>
  `,
  styles: [`
    .landing-page {
      height: 100vh;
      width: 100%;
      background: #F3F2F1;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      font-family: 'Segoe UI', 'Inter', sans-serif;
    }

    .bg-map {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        opacity: 0.05; /* Muy sutil */
        z-index: 0;
        pointer-events: none;
        filter: grayscale(100%); /* Optional: make it neutral */
    }

    .content {
        position: relative;
        z-index: 2;
        text-align: center;
        max-width: 800px;
        padding: 20px;
        animation: fadeIn 1.5s ease-out;
        display: flex;
        flex-direction: column;
        align-items: center;
    }

    .main-logo {
        width: 180px; /* Tamaño mediano */
        height: auto;
        margin-bottom: 30px;
        filter: drop-shadow(0 4px 6px rgba(0,0,0,0.1));
    }

    .title {
        font-size: 3.5rem;
        font-weight: 800;
        line-height: 1.1;
        margin-bottom: 30px;
        color: #242424;
        letter-spacing: -1px;
        text-transform: uppercase;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
    }

    .subtitle {
        font-size: 1.2rem;
        color: #616161;
        margin-bottom: 50px;
        font-weight: 400;
        letter-spacing: 0.5px;
    }

    .cta-button {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        background: #242424;
        color: #fff;
        padding: 16px 40px;
        border-radius: 4px;
        font-weight: 600;
        font-size: 1.1rem;
        text-decoration: none;
        transition: all 0.2s ease;
        text-transform: uppercase;
        letter-spacing: 1px;
        box-shadow: 0 4px 10px rgba(0,0,0,0.1);
    }

    .cta-button:hover {
        transform: translateY(-2px);
        background: #000;
        box-shadow: 0 6px 15px rgba(0,0,0,0.15);
    }

    @keyframes fadeIn {
        from { opacity: 0; transform: translateY(30px); }
        to { opacity: 1; transform: translateY(0); }
    }
    
    @media (max-width: 768px) {
        .title { font-size: 2.5rem; }
    }
  `]
})
export class LandingComponent { }
