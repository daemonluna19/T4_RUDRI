import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { API_CONFIG } from './api.config';
import { DetallePedido, EstadoPedido, Pedido } from '../models/pedido.model';
import { Mesa } from '../models/mesa.model';
import { Producto } from '../models/producto.model';
import { AuthService } from './auth.service';


const STORAGE_MESA_ACTIVA = 'rudri_mesa_seleccionada';
const STORAGE_CARRITO = 'rudri_carrito_actual';

const TRANSICIONES_PERMITIDAS: Record<EstadoPedido, EstadoPedido | null> = {
  REGISTRADO: 'ENVIADO',
  ENVIADO: 'EN_PREPARACION',
  EN_PREPARACION: 'DESPACHADO',
  DESPACHADO: null
};
interface DetallePedidoBackend {
  idProducto: number;
  nombreProducto: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  observacion?: string;
}

interface PedidoBackend {
  idPedido: number;
  codigo: string;
  idMesa: number;
  numeroMesa: number;
  idUsuario: number;
  nombreMozo: string;
  fechaHoraRegistro: string;
  estado?: EstadoPedido;

  estadoPedido?: {
    idEstado: number;
    nombre: EstadoPedido;
    descripcion: string;
  };

  observacionGeneral: string;
  totalArticulos: number;
  totalMonto: number;
  detalles: DetallePedidoBackend[];
}
@Injectable({
  providedIn: 'root'
})
export class PedidoService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);


  readonly mesaSeleccionada = signal<Mesa | null>(this.cargarMesaActiva());
  readonly itemsEnCarrito = signal<DetallePedido[]>(this.cargarCarritoLocal());
  readonly observacionGeneral = signal<string>('');
private mapearPedido(pedido: PedidoBackend): Pedido {

  const estado = pedido.estadoPedido?.nombre
    ?? pedido.estado;

  if (!estado) {
    throw new Error(
      `El pedido ${pedido.idPedido} no tiene un estado válido.`
    );
  }

  return {
    idPedido: pedido.idPedido,
    codigo: pedido.codigo,
    idMesa: pedido.idMesa,
    numeroMesa: pedido.numeroMesa,
    idUsuario: pedido.idUsuario,
    nombreMozo: pedido.nombreMozo,
    fechaHoraRegistro: pedido.fechaHoraRegistro,

    estado: estado,

    observacionGeneral: pedido.observacionGeneral ?? '',
    totalArticulos: pedido.totalArticulos,
    totalMonto: Number(pedido.totalMonto),

    detalles: (pedido.detalles ?? []).map((detalle) => ({
      producto: {
        idProducto: detalle.idProducto,
        idCategoria: 0,
        nombre: detalle.nombreProducto,
        precio: Number(detalle.precioUnitario),
        disponible: true,
        imagenUrl: '/images/productos/placeholder.jpg'
      },

      cantidad: detalle.cantidad,
      precioUnitario: Number(detalle.precioUnitario),
      subtotal: Number(detalle.subtotal)
    })),

    historial: []
  };
}
readonly pedidos = signal<Pedido[]>([]);
  readonly totalArticulosCarrito = computed(() =>
    this.itemsEnCarrito().reduce((acc, item) => acc + item.cantidad, 0)
  );

  readonly totalMontoCarrito = computed(() =>
    this.redondearMoneda(this.itemsEnCarrito().reduce((acc, item) => acc + item.subtotal, 0))
  );

  readonly pedidosPendientesCocina = computed(() =>
    this.pedidos()
      .filter((p) => p.estado === 'ENVIADO' || p.estado === 'EN_PREPARACION')
      .sort((a, b) => new Date(a.fechaHoraRegistro).getTime() - new Date(b.fechaHoraRegistro).getTime())
  );

  constructor() {
    
  }

  private redondearMoneda(valor: number): number {
    return Number(valor.toFixed(2));
  }

  esTransicionValida(estadoActual: EstadoPedido, nuevoEstado: EstadoPedido): boolean {
    return TRANSICIONES_PERMITIDAS[estadoActual] === nuevoEstado;
  }



  seleccionarMesa(mesa: Mesa): void {
    this.mesaSeleccionada.set(mesa);
    try {
      sessionStorage.setItem(STORAGE_MESA_ACTIVA, JSON.stringify(mesa));
    } catch {
      // Ignorar
    }
  }
// LISTAR TODOS LOS PEDIDOS DESDE MYSQL
listarPedidos(): Observable<Pedido[]> {

  return this.http
    .get<PedidoBackend[]>(API_CONFIG.endpoints.pedidos)
    .pipe(

      map((respuesta) =>
        respuesta.map((pedido) => this.mapearPedido(pedido))
      ),

      tap((pedidos) => {
        this.pedidos.set(pedidos);
      })

    );
}
  obtenerCantidadProductoEnCarrito(idProducto: number): number {
    const item = this.itemsEnCarrito().find((d) => d.producto.idProducto === idProducto);
    return item ? item.cantidad : 0;
  }

  actualizarCantidadProducto(producto: Producto, nuevaCantidad: number): { exito: boolean; mensaje: string } {
    if (!producto.disponible && nuevaCantidad > 0) {
      return { exito: false, mensaje: `El plato "${producto.nombre}" no está disponible actualmente.` };
    }

    if (!Number.isInteger(nuevaCantidad) || nuevaCantidad < 0 || nuevaCantidad > 20) {
      return { exito: false, mensaje: 'La cantidad por producto debe estar entre 1 y 20 unidades.' };
    }

    const actual = [...this.itemsEnCarrito()];
    const idx = actual.findIndex((d) => d.producto.idProducto === producto.idProducto);

    if (nuevaCantidad === 0) {
      if (idx >= 0) {
        actual.splice(idx, 1);
      }
    } else if (idx >= 0) {
      actual[idx] = {
        ...actual[idx],
        cantidad: nuevaCantidad,
        subtotal: this.redondearMoneda(nuevaCantidad * producto.precio)
      };
    } else {
      actual.push({
        producto,
        cantidad: nuevaCantidad,
        precioUnitario: producto.precio,
        subtotal: this.redondearMoneda(nuevaCantidad * producto.precio)
      });
    }

    this.itemsEnCarrito.set(actual);
    try {
      sessionStorage.setItem(STORAGE_CARRITO, JSON.stringify(actual));
    } catch {
      // Ignorar
    }
    return { exito: true, mensaje: 'Carrito actualizado.' };
  }


  limpiarCarrito(): void {
    this.itemsEnCarrito.set([]);
    this.observacionGeneral.set('');
    try {
      sessionStorage.removeItem(STORAGE_CARRITO);
    } catch {
      // Ignorar
    }
  }

 // REGISTRAR PEDIDO EN MYSQL
enviarPedidoACocina(): Observable<Pedido> {

  const mesa = this.mesaSeleccionada();
  const detalles = this.itemsEnCarrito();
  const usuario = this.authService.usuarioActual();
  const obs = this.observacionGeneral().trim();

  // VALIDAR MESA
  if (!mesa) {
    return throwError(() =>
      new Error('Debes seleccionar una mesa.')
    );
  }

  // VALIDAR USUARIO
  if (!usuario) {
    return throwError(() =>
      new Error('Debes iniciar sesión.')
    );
  }

  // VALIDAR PRODUCTOS
  if (detalles.length === 0) {
    return throwError(() =>
      new Error('Agrega al menos un plato o bebida.')
    );
  }

  // VALIDAR DISPONIBILIDAD
  const itemNoDisponible = detalles.find(
    (d) => !d.producto.disponible
  );

  if (itemNoDisponible) {
    return throwError(() =>
      new Error(
        `El plato "${itemNoDisponible.producto.nombre}" ` +
        `no se encuentra disponible.`
      )
    );
  }

  // VALIDAR OBSERVACIÓN
  if (obs.length > 200) {
    return throwError(() =>
      new Error(
        'La observación no puede exceder los 200 caracteres.'
      )
    );
  }

  // CONSTRUIR SOLICITUD PARA SPRING BOOT
  const solicitud = {
    idMesa: mesa.idMesa,
    numeroMesa: mesa.numero,
    idUsuario: usuario.idUsuario,
    nombreMozo: usuario.nombreCompleto,
    observacionGeneral: obs,

    detalles: detalles.map((detalle) => ({
      idProducto: detalle.producto.idProducto,
      nombreProducto: detalle.producto.nombre,
      cantidad: detalle.cantidad,
      precioUnitario: detalle.precioUnitario,
      subtotal: detalle.subtotal
    }))
  };

  // ENVIAR AL BACKEND
  return this.http
    .post<PedidoBackend>(
      API_CONFIG.endpoints.pedidos,
      solicitud
    )
    .pipe(

      map((respuesta) => this.mapearPedido(respuesta)),

      tap((pedidoCreado) => {

        this.pedidos.update((lista) => [
          pedidoCreado,
          ...lista.filter(
            (p) => p.idPedido !== pedidoCreado.idPedido
          )
        ]);

        // LIMPIAR SOLO DESPUÉS DE UN REGISTRO EXITOSO
        this.limpiarCarrito();

      })

    );
}

 // ACTUALIZAR ESTADO EN MYSQL
cambiarEstadoPedido(
  idPedido: number,
  nuevoEstado: EstadoPedido
): Observable<Pedido> {

  const actual = this.pedidos().find(
    (p) => p.idPedido === idPedido
  );

  if (!actual) {
    return throwError(() =>
      new Error('Pedido no encontrado.')
    );
  }

  if (!this.esTransicionValida(
    actual.estado,
    nuevoEstado
  )) {
    return throwError(() =>
      new Error(
        `No se puede pasar de ${actual.estado} ` +
        `a ${nuevoEstado}.`
      )
    );
  }

  return this.http
    .patch<PedidoBackend>(
      `${API_CONFIG.endpoints.pedidos}/${idPedido}/estado`,
      {
        estado: nuevoEstado
      }
    )
    .pipe(

      map((respuesta) => this.mapearPedido(respuesta)),

      tap((actualizado) => {

        this.pedidos.update((lista) =>
          lista.map((pedido) =>
            pedido.idPedido === idPedido
              ? actualizado
              : pedido
          )
        );

      })

    );
}

  

 


  private cargarMesaActiva(): Mesa | null {
    try {
      const raw = sessionStorage.getItem(STORAGE_MESA_ACTIVA);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  private cargarCarritoLocal(): DetallePedido[] {
    try {
      const raw = sessionStorage.getItem(STORAGE_CARRITO);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }
}
