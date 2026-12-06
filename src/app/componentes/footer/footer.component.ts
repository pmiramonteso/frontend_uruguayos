import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CookiesService } from '../../service/cookies.service';
import { IconoComponent } from '../icono/icono.component';
import { FondoConstructivoComponent } from '../fondo-constructivo/fondo-constructivo.component';

@Component({
    selector: 'app-footer',
    imports: [RouterModule, IconoComponent, FondoConstructivoComponent],
    templateUrl: './footer.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './footer.component.scss'
})
export class FooterComponent {
  constructor(public cookies: CookiesService) {}
}
