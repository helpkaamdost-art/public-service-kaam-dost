package in.kaamdost.api.catalog;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.locationtech.jts.geom.Point;

/**
 * A market the platform operates in. Rows come from migration V2, not from the
 * API — launching a city is a deliberate act, not a user action.
 */
@Entity
@Table(name = "cities")
public class City {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String slug;

    @Column(nullable = false)
    private String state;

    /**
     * Declared as {@code geography} explicitly. Hibernate Spatial maps a JTS
     * Point to {@code geometry} by default, and the two are not
     * interchangeable: geometry distance is in degrees, geography distance is
     * in metres.
     */
    @Column(name = "centre", nullable = false, columnDefinition = "geography(Point,4326)")
    private Point centre;

    @Column(nullable = false)
    private boolean active = true;

    protected City() {
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getSlug() {
        return slug;
    }

    public String getState() {
        return state;
    }

    public Point getCentre() {
        return centre;
    }

    public boolean isActive() {
        return active;
    }
}
