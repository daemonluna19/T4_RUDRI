import {
  Component,
  OnInit,
  inject,
  signal
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { RudriHeaderComponent } from '../../components/rudri-header/rudri-header.component';
import { CantidadStepperComponent } from '../../components/cantidad-stepper/cantidad-stepper.component';

import { PedidoService } from '../../services/pedido.service';
import { Producto } from '../../models/producto.model';

@Component({
  selector: 'app-confirmacion',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    RudriHeaderComponent,
    CantidadStepperComponent
  ],
  templateUrl: './confirmacion.component.html',
  styleUrl: './confirmacion.component.css'
})
export class ConfirmacionComponent implements OnInit {

  readonly pedidoService = inject(PedidoService);

  readonly mensajeExito = signal<string>('');
  readonly mensajeError = signal<string>('');
  readonly errorHistorial = signal<string>('');
  readonly cargandoPedidos = signal<boolean>(false);
  readonly enviandoPedido = signal<boolean>(false);

  ngOnInit(): void {
    this.cargarPedidos();
  }

  // RECUPERAR PEDIDOS DE MYSQL
  cargarPedidos(): void {

    this.cargandoPedidos.set(true);
    this.errorHistorial.set('');

    this.pedidoService.listarPedidos().subscribe({

      next: () => {
        this.cargandoPedidos.set(false);
      },

      error: (err) => {
        this.cargandoPedidos.set(false);
        this.errorHistorial.set(
          'No se pudieron cargar los pedidos.'
        );

        console.error(err);
      }
    });
  }

  cambiarCantidad(
    producto: Producto,
    nuevaCantidad: number
  ): void {

    const res =
      this.pedidoService.actualizarCantidadProducto(
        producto,
        nuevaCantidad
      );

    if (!res.exito) {
      this.mensajeError.set(res.mensaje);
    } else {
      this.mensajeError.set('');
    }
  }

  actualizarObservacion(texto: string): void {
    this.pedidoService.observacionGeneral.set(texto);
  }

  enviarPedido(): void {

    if (this.enviandoPedido()) {
      return;
    }

    this.mensajeError.set('');
    this.mensajeExito.set('');
    this.enviandoPedido.set(true);

    this.pedidoService.enviarPedidoACocina().subscribe({

      next: (pedidoCreado) => {

        const mesaFmt = String(
          pedidoCreado.numeroMesa
        ).padStart(2, '0');

        this.mensajeExito.set(
          `¡Pedido #${pedidoCreado.codigo} ` +
          `(Mesa ${mesaFmt}) enviado a cocina exitosamente!`
        );

        this.enviandoPedido.set(false);

        this.cargarPedidos();
      },

      error: (err) => {

        this.enviandoPedido.set(false);

        this.mensajeError.set(
          err.error?.message ||
          err.message ||
          'No se pudo enviar el pedido.'
        );
      }
    });
  }
}