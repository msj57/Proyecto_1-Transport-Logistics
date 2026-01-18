import { Routes } from '@angular/router';
import { MainLayoutComponent } from './routes/app/layout';
import { MapComponent } from './routes/app/map/map';
import { AnalyticsComponent } from './routes/app/analytics/analytics';
import { FleetComponent } from './routes/app/fleet/fleet';
import { LandingComponent } from './routes/landing/landing';

export const routes: Routes = [
    { path: '', component: LandingComponent },
    {
        path: 'app',
        component: MainLayoutComponent,
        children: [
            { path: '', redirectTo: 'map', pathMatch: 'full' },
            { path: 'map', component: MapComponent },
            { path: 'analytics', component: AnalyticsComponent },
            { path: 'fleet', component: FleetComponent }
        ]
    }
];
