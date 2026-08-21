package in.kaamdost.api.catalog;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ServiceCategoryRepository extends JpaRepository<ServiceCategory, Long> {

    Optional<ServiceCategory> findBySlug(String slug);

    List<ServiceCategory> findAllByOrderByDisplayOrderAsc();

    List<ServiceCategory> findAllByActiveTrueOrderByDisplayOrderAsc();
}
