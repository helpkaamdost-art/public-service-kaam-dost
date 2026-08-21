package in.kaamdost.api.user;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, Long> {

    /**
     * Case-insensitive lookup that matches the {@code lower(email)} unique
     * index in V1. Using {@code findByEmail} with a raw string would miss
     * "Ram@x.com" for a row stored as "ram@x.com" and let a duplicate through.
     */
    @Query("SELECT u FROM User u WHERE lower(u.email) = lower(:email)")
    Optional<User> findByEmailIgnoreCase(@Param("email") String email);

    @Query("SELECT count(u) > 0 FROM User u WHERE lower(u.email) = lower(:email)")
    boolean existsByEmailIgnoreCase(@Param("email") String email);

    Optional<User> findByPhone(String phone);

    boolean existsByPhone(String phone);
}
