package backend.demo.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "pedido")
public class pedidoModel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_pedido")
    private Integer idPedido;

    @Column(name = "codigo", length = 20, nullable = false)
    private String codigo;

    @Column(name = "id_mesa", nullable = false)
    private Integer idMesa;

    @Column(name = "numero_mesa", nullable = false)
    private Integer numeroMesa;

    @Column(name = "id_usuario", nullable = false)
    private Integer idUsuario;

    @Column(name = "nombre_mozo", length = 100)
    private String nombreMozo;

    @Column(name = "fecha_hora_registro", nullable = false)
    private LocalDateTime fechaHoraRegistro;

@ManyToOne(fetch = FetchType.EAGER, optional = false)
@JoinColumn(name = "id_estado", nullable = false)
private estadoPedidoModel estadoPedido;

    @Column(name = "observacion_general", length = 200)
    private String observacionGeneral;

    @Column(name = "total_articulos", nullable = false)
    private Integer totalArticulos = 0;

    @Column(name = "total_monto", precision = 10, scale = 2, nullable = false)
    private BigDecimal totalMonto = BigDecimal.ZERO;

    public estadoPedidoModel getEstadoPedido() {
    return estadoPedido;
}

public void setEstadoPedido(estadoPedidoModel estadoPedido) {
    this.estadoPedido = estadoPedido;
}

   @OneToMany(
    mappedBy = "pedido",
    cascade = CascadeType.ALL,
    orphanRemoval = true,
    fetch = FetchType.EAGER
)
private List<detallePedidoModel> detalles = new ArrayList<>();
    public pedidoModel() {
    }

  @PrePersist
protected void alCrear() {

    if (fechaHoraRegistro == null) {
        fechaHoraRegistro = LocalDateTime.now();
    }

    if (codigo == null || codigo.isBlank()) {
        codigo = "001";
    }
}

    public Integer getIdPedido() {
        return idPedido;
    }

    public void setIdPedido(Integer idPedido) {
        this.idPedido = idPedido;
    }

    public String getCodigo() {
        return codigo;
    }

    public void setCodigo(String codigo) {
        this.codigo = codigo;
    }

    public Integer getIdMesa() {
        return idMesa;
    }

    public void setIdMesa(Integer idMesa) {
        this.idMesa = idMesa;
    }

    public Integer getNumeroMesa() {
        return numeroMesa;
    }

    public void setNumeroMesa(Integer numeroMesa) {
        this.numeroMesa = numeroMesa;
    }

    public Integer getIdUsuario() {
        return idUsuario;
    }

    public void setIdUsuario(Integer idUsuario) {
        this.idUsuario = idUsuario;
    }

    public String getNombreMozo() {
        return nombreMozo;
    }

    public void setNombreMozo(String nombreMozo) {
        this.nombreMozo = nombreMozo;
    }

    public LocalDateTime getFechaHoraRegistro() {
        return fechaHoraRegistro;
    }

    public void setFechaHoraRegistro(LocalDateTime fechaHoraRegistro) {
        this.fechaHoraRegistro = fechaHoraRegistro;
    }

   

    public String getObservacionGeneral() {
        return observacionGeneral;
    }

    public void setObservacionGeneral(String observacionGeneral) {
        this.observacionGeneral = observacionGeneral;
    }

    public Integer getTotalArticulos() {
        return totalArticulos;
    }

    public void setTotalArticulos(Integer totalArticulos) {
        this.totalArticulos = totalArticulos;
    }

    public BigDecimal getTotalMonto() {
        return totalMonto;
    }

    public void setTotalMonto(BigDecimal totalMonto) {
        this.totalMonto = totalMonto;
    }

    public List<detallePedidoModel> getDetalles() {
        return detalles;
    }

    public void setDetalles(List<detallePedidoModel> detalles) {
        this.detalles = detalles != null ? detalles : new ArrayList<>();
    }

  
}
