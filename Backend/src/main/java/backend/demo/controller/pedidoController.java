package backend.demo.controller;

import backend.demo.model.pedidoModel;
import backend.demo.repository.pedidoRepository;
import backend.demo.services.pedidoService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/pedidos")
@CrossOrigin(origins = "*")

public class pedidoController {

    private final pedidoService service;

    public pedidoController(pedidoService service) {
        this.service = service;
    }

    // REGISTRAR PEDIDO
    @PostMapping
    public ResponseEntity<pedidoModel> registrar(
        @RequestBody pedidoModel pedido
    ) {

        return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(service.registrarPedido(pedido));
    }

    // LISTAR PEDIDOS
    @GetMapping
    public List<pedidoModel> listar() {
        return service.listarPedidos();
    }

    // BUSCAR POR ID
    @GetMapping("/{id}")
    public pedidoModel buscar(@PathVariable Integer id) {
        return service.buscarPedido(id);
    }

    // BUSCAR POR ESTADO
    @GetMapping("/estado/{estado}")
    public List<pedidoModel> listarPorEstado(
        @PathVariable String estado
    ) {
        return service.listarPorEstado(estado);
    }

    // BUSCAR POR MESA
    @GetMapping("/mesa/{idMesa}")
    public List<pedidoModel> listarPorMesa(
        @PathVariable Integer idMesa
    ) {
        return service.listarPorMesa(idMesa);
    }

    // ACTUALIZAR ESTADO
    @PatchMapping("/{id}/estado")
    public pedidoModel actualizarEstado(
        @PathVariable Integer id,
        @RequestBody Map<String, String> datos
    ) {

        return service.actualizarEstado(
            id,
            datos.get("estado")
        );
    }

    // MANEJO DE ERRORES DE VALIDACIÓN
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> manejarError(
        IllegalArgumentException ex
    ) {

        return ResponseEntity.badRequest()
            .body(Map.of("mensaje", ex.getMessage()));
    }
}