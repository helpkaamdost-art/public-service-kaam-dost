package in.kaamdost.api.catalog;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LocalityRepository extends JpaRepository<Locality, Long> {

    List<Locality> findByCityIdOrderByNameAsc(Long cityId);

    @Query("SELECT l FROM Locality l WHERE l.city.slug = :citySlug AND l.slug = :localitySlug")
    Optional<Locality> findByCityAndSlug(@Param("citySlug") String citySlug,
                                        @Param("localitySlug") String localitySlug);
}
