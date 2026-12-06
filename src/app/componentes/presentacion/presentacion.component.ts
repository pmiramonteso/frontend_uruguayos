import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterModule } from '@angular/router';
import { FooterComponent } from '../footer/footer.component';

@Component({
    selector: 'app-presentacion',
    imports: [FooterComponent, RouterModule],
    templateUrl: './presentacion.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    styleUrl: './presentacion.component.scss'
})
export class PresentacionComponent {}
