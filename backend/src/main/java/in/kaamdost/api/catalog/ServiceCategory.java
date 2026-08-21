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

/**
 * A service type. The {@code slug} is a public contract — it appears in URLs
 * and in the frontend's tool→service handoff map, so renaming one is a
 * migration plus a redirect, not a text edit.
 */
@Entity
@Table(name = "service_categories")
public class ServiceCategory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Self-reference for future subcategories. Unused at launch. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_id")
    private ServiceCategory parent;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String slug;

    @Column
    private String icon;

    @Column
    private String description;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    /**
     * False for categories that exist so a tool page has somewhere to link, but
     * have no providers yet — currently loan-agent and property-dealer.
     */
    @Column(nullable = false)
    private boolean active = true;

    protected ServiceCategory() {
    }

    public Long getId() {
        return id;
    }

    public ServiceCategory getParent() {
        return parent;
    }

    public String getName() {
        return name;
    }

    public String getSlug() {
        return slug;
    }

    public String getIcon() {
        return icon;
    }

    public String getDescription() {
        return description;
    }

    public int getDisplayOrder() {
        return displayOrder;
    }

    public boolean isActive() {
        return active;
    }
}
