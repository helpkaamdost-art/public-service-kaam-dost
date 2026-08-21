package in.kaamdost.api.catalog;

import io.swagger.v3.oas.annotations.media.Schema;

/**
 * Response shapes for reference data, plus the entity→DTO mappers.
 *
 * <p>Entities are never returned directly from a controller. Doing so leaks the
 * schema into the public contract, drags lazy associations into serialisation
 * (the classic {@code LazyInitializationException} during JSON writing), and
 * makes every column rename a breaking API change.
 */
public final class CatalogDtos {

    private CatalogDtos() {
    }

    @Schema(description = "A city the platform operates in")
    public record CityResponse(
            Long id,
            String name,
            String slug,
            String state,
            double latitude,
            double longitude
    ) {
    }

    @Schema(description = "A neighbourhood within a city")
    public record LocalityResponse(
            Long id,
            String name,
            String slug,
            double latitude,
            double longitude
    ) {
    }

    @Schema(description = "A service type")
    public record CategoryResponse(
            Long id,
            String name,
            String slug,
            String icon,
            String description,
            boolean active
    ) {
    }

    static CityResponse toCityResponse(City city) {
        return new CityResponse(
                city.getId(), city.getName(), city.getSlug(), city.getState(),
                // JTS stores a Point as (x, y) = (longitude, latitude).
                // getY() is the latitude. Swapping these is the bug the
                // integration tests exist to catch.
                city.getCentre().getY(), city.getCentre().getX());
    }

    static LocalityResponse toLocalityResponse(Locality locality) {
        return new LocalityResponse(
                locality.getId(), locality.getName(), locality.getSlug(),
                locality.getCentre().getY(), locality.getCentre().getX());
    }

    static CategoryResponse toCategoryResponse(ServiceCategory category) {
        return new CategoryResponse(
                category.getId(), category.getName(), category.getSlug(),
                category.getIcon(), category.getDescription(), category.isActive());
    }
}
