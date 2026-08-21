package in.kaamdost.api.catalog;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import org.locationtech.jts.geom.Point;

/**
 * A neighbourhood within a city.
 *
 * <p>Exists mainly for programmatic SEO: {@code /{city}/{locality}/{category}}
 * pages are what actually rank for "electrician in Saheed Nagar". Twelve
 * localities times five categories is sixty long-tail pages from one city.
 */
@Entity
@Table(name = "localities")
public class Locality {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "city_id", nullable = false)
    private City city;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String slug;

    @Column(name = "centre", nullable = false, columnDefinition = "geography(Point,4326)")
    private Point centre;

    protected Locality() {
    }

    public Long getId() {
        return id;
    }

    public City getCity() {
        return city;
    }

    public String getName() {
        return name;
    }

    public String getSlug() {
        return slug;
    }

    public Point getCentre() {
        return centre;
    }
}
