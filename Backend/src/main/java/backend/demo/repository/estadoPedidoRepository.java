package backend.demo.repository;



import backend.demo.model.estadoPedidoModel;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface estadoPedidoRepository
        extends JpaRepository<estadoPedidoModel, Integer> {

    Optional<estadoPedidoModel> findByNombre(String nombre);
}