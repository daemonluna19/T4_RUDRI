package backend.demo.services;

import backend.demo.model.pedidoModel;
import backend.demo.model.detallePedidoModel;
import backend.demo.repository.pedidoRepository;
import backend.demo.model.estadoPedidoModel;
import backend.demo.repository.estadoPedidoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class pedidoService {

    private final pedidoRepository repository;

    private final estadoPedidoRepository estadoRepository;

    public pedidoService(
        pedidoRepository repository,
        estadoPedidoRepository estadoRepository
    ) {
        this.repository = repository;
        this.estadoRepository = estadoRepository;
    }

    // REGISTRAR PEDIDO
    @Transactional
    public pedidoModel registrarPedido(pedidoModel pedido) {

        // Validar mesa
        if (pedido.getIdMesa() == null) {
            throw new IllegalArgumentException(
                "Debe seleccionar una mesa."
            );
        }

        // Validar usuario
        if (pedido.getIdUsuario() == null) {
            throw new IllegalArgumentException(
                "Debe identificar al mozo."
            );
        }

        // Validar productos
        if (pedido.getDetalles() == null ||
            pedido.getDetalles().isEmpty()) {

            throw new IllegalArgumentException(
                "El pedido debe contener productos."
            );
        }

        // Validar observación
        if (pedido.getObservacionGeneral() != null &&
            pedido.getObservacionGeneral().length() > 200) {

            throw new IllegalArgumentException(
                "La observación supera los 200 caracteres."
            );
        }

        int totalArticulos = 0;
        BigDecimal totalMonto = BigDecimal.ZERO;

        // Recorrer los productos del pedido
     // Recorrer los productos del pedido
for (detallePedidoModel detalle : pedido.getDetalles()) {

    if (detalle.getCantidad() == null ||
        detalle.getCantidad() <= 0) {

        throw new IllegalArgumentException(
            "La cantidad debe ser mayor a cero."
        );
    }

    if (detalle.getPrecioUnitario() == null ||
        detalle.getPrecioUnitario().signum() < 0) {

        throw new IllegalArgumentException(
            "Precio inválido."
        );
    }

    // Establecer relación entre pedido y detalle
    detalle.setPedido(pedido);

    // Calcular subtotal
    BigDecimal subtotal = detalle.getPrecioUnitario()
        .multiply(
            BigDecimal.valueOf(detalle.getCantidad())
        );

    detalle.setSubtotal(subtotal);

    totalArticulos += detalle.getCantidad();

    totalMonto = totalMonto.add(subtotal);
}

        // Configurar cabecera del pedido
        pedido.setIdPedido(null);
        pedido.setFechaHoraRegistro(LocalDateTime.now());
            estadoPedidoModel estadoInicial = estadoRepository
            .findByNombre("ENVIADO")
            .orElseThrow(() -> new IllegalStateException(
                "No existe el estado ENVIADO en la base de datos."
            ));

        pedido.setEstadoPedido(estadoInicial);// Assuming 1 represents "ENVIADO"
        pedido.setTotalArticulos(totalArticulos);
        pedido.setTotalMonto(totalMonto);

        // Generar código provisional
        pedido.setCodigo(
            UUID.randomUUID()
                .toString()
                .replace("-", "")
                .substring(0, 16)
        );

        // Guardar pedido y sus detalles
        return repository.save(pedido);
    }

    // LISTAR TODOS LOS PEDIDOS
    public List<pedidoModel> listarPedidos() {
        return repository.findAll();
    }

    // BUSCAR PEDIDO POR ID
    public pedidoModel buscarPedido(Integer id) {

        return repository.findById(id)
            .orElseThrow(() -> new RuntimeException(
                "Pedido no encontrado."
            ));
    }

    // LISTAR PEDIDOS POR ESTADO
   // LISTAR PEDIDOS POR ESTADO
public List<pedidoModel> listarPorEstado(String estado) {
    return repository.findByEstadoPedido_Nombre(estado);
}

    // LISTAR PEDIDOS POR MESA
    public List<pedidoModel> listarPorMesa(Integer idMesa) {
        return repository.findByIdMesa(idMesa);
    }

    // LISTAR PEDIDOS POR MOZO
    public List<pedidoModel> listarPorMozo(Integer idUsuario) {
        return repository.findByIdUsuario(idUsuario);
    }

    // ACTUALIZAR ESTADO DEL PEDIDO
   @Transactional
public pedidoModel actualizarEstado(
    Integer id,
    String estado
) {

    pedidoModel pedido = buscarPedido(id);

    estadoPedidoModel nuevoEstado = estadoRepository
        .findByNombre(estado)
        .orElseThrow(() -> new IllegalArgumentException(
            "Estado no válido: " + estado
        ));

    pedido.setEstadoPedido(nuevoEstado);

    return repository.save(pedido);
}
}