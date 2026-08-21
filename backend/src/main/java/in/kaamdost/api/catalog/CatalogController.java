package in.kaamdost.api.catalog;

import in.kaamdost.api.common.exception.NotFoundException;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Read-only reference data. Public, cacheable, and the first thing the frontend
 * calls on boot to render city and category pickers.
 */
@RestController
@Tag(name = "Catalogue")
public class CatalogController {

    private final CityRepository cityRepository;
    private final LocalityRepository localityRepository;
    private final ServiceCategoryRepository categoryRepository;

    public CatalogController(CityRepository cityRepository,
                             LocalityRepository localityRepository,
                             ServiceCategoryRepository categoryRepository) {
        this.cityRepository = cityRepository;
        this.localityRepository = localityRepository;
        this.categoryRepository = categoryRepository;
    }

    @GetMapping("/api/v1/cities")
    @Operation(summary = "List active cities")
    public List<CatalogDtos.CityResponse> cities() {
        return cityRepository.findAllByActiveTrueOrderByNameAsc().stream()
                .map(CatalogDtos::toCityResponse)
                .toList();
    }

    @GetMapping("/api/v1/cities/{slug}/localities")
    @Operation(summary = "List localities in a city")
    public List<CatalogDtos.LocalityResponse> localities(@PathVariable String slug) {
        City city = cityRepository.findBySlug(slug)
                .orElseThrow(() -> NotFoundException.of("City", slug));

        return localityRepository.findByCityIdOrderByNameAsc(city.getId()).stream()
                .map(CatalogDtos::toLocalityResponse)
                .toList();
    }

    @GetMapping("/api/v1/categories")
    @Operation(summary = "List service categories",
            description = "By default only live categories. Pass includeInactive=true to see "
                    + "categories that exist for tool handoffs but have no providers yet.")
    public List<CatalogDtos.CategoryResponse> categories(
            @RequestParam(defaultValue = "false") boolean includeInactive) {

        List<ServiceCategory> categories = includeInactive
                ? categoryRepository.findAllByOrderByDisplayOrderAsc()
                : categoryRepository.findAllByActiveTrueOrderByDisplayOrderAsc();

        return categories.stream().map(CatalogDtos::toCategoryResponse).toList();
    }

    @GetMapping("/api/v1/categories/{slug}")
    @Operation(summary = "Fetch one category by slug")
    public CatalogDtos.CategoryResponse category(@PathVariable String slug) {
        return categoryRepository.findBySlug(slug)
                .map(CatalogDtos::toCategoryResponse)
                .orElseThrow(() -> NotFoundException.of("Category", slug));
    }
}
