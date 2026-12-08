package com.listingsearch.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.listingsearch.exception.ValidationException;
import com.listingsearch.model.Listing;
import com.listingsearch.model.ListingResult;
import com.listingsearch.model.SearchRequest;
import com.listingsearch.model.SearchResponse;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.OptionalLong;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class ListingService {

    private static final Set<String> VALID_SORT_VALUES = Set.of(
            "relevance", "price_asc", "price_desc", "newest", "oldest", "bedrooms_desc", "sqft_desc"
    );

    private List<Listing> listings;

    // Production constructor — Spring uses this; data loaded from classpath
    public ListingService() {}

    // Test constructor — inject listings directly without file I/O
    ListingService(List<Listing> listings) {
        this.listings = listings;
    }

    @PostConstruct
    void loadData() throws Exception {
        ObjectMapper mapper = new ObjectMapper();
        InputStream is = getClass().getClassLoader()
                .getResourceAsStream("data/sample_listings.json");
        if (is == null) {
            throw new IllegalStateException("sample_listings.json not found in classpath");
        }
        listings = mapper.readValue(is, new TypeReference<List<Listing>>() {});
    }

    public SearchResponse search(SearchRequest req) {
        validate(req);

        List<Listing> filtered = listings.stream()
                .filter(l -> req.getMinPrice() == null || l.getPrice() >= req.getMinPrice())
                .filter(l -> req.getMaxPrice() == null || l.getPrice() <= req.getMaxPrice())
                .filter(l -> req.getMinBedrooms() == null || l.getBedrooms() >= req.getMinBedrooms())
                .filter(l -> req.getCity() == null || l.getCity().equalsIgnoreCase(req.getCity()))
                .filter(l -> req.getKeyword() == null
                        || l.getDescription().toLowerCase().contains(req.getKeyword().toLowerCase()))
                .collect(Collectors.toList());

        List<ListingResult> scored  = score(filtered, req.getTargetBudget());
        List<ListingResult> sorted  = sortResults(scored, req.getSortBy());
        List<ListingResult> deduped = deduplicate(sorted);

        int totalCount = deduped.size();
        int totalPages = (totalCount == 0) ? 0 : (int) Math.ceil((double) totalCount / req.getPageSize());

        int from = (req.getPage() - 1) * req.getPageSize();
        int to   = Math.min(from + req.getPageSize(), totalCount);
        List<ListingResult> page = (from >= totalCount)
                ? Collections.emptyList()
                : deduped.subList(from, to);

        return new SearchResponse(page, totalCount, req.getPage(), req.getPageSize(), totalPages);
    }

    // Package-private so tests can call it directly
    List<ListingResult> score(List<Listing> listings, Double targetBudget) {
        if (listings.isEmpty()) return Collections.emptyList();

        LocalDate today = LocalDate.now();

        // Compute days-since-listed for each listing to derive recency scores
        long[] daysArray = listings.stream()
                .mapToLong(l -> ChronoUnit.DAYS.between(LocalDate.parse(l.getListedDate()), today))
                .toArray();

        OptionalLong maxOpt = java.util.Arrays.stream(daysArray).max();
        OptionalLong minOpt = java.util.Arrays.stream(daysArray).min();
        long maxDays = maxOpt.orElse(0L);
        long minDays = minOpt.orElse(0L);
        long dayRange = maxDays - minDays;

        boolean hasBudget = targetBudget != null && targetBudget > 0;

        List<ListingResult> results = new ArrayList<>();
        for (int i = 0; i < listings.size(); i++) {
            Listing l = listings.get(i);
            long days = daysArray[i];

            // Recency: 1.0 = most recent, 0.0 = oldest in the filtered set
            double recencyScore = (dayRange > 0)
                    ? (double) (maxDays - days) / dayRange
                    : 1.0;

            // Budget: 1.0 when price == targetBudget; decreases linearly to 0
            double budgetScore = 1.0;
            if (hasBudget) {
                budgetScore = Math.max(0.0, 1.0 - Math.abs(l.getPrice() - targetBudget) / targetBudget);
            }

            double finalScore = hasBudget
                    ? (0.6 * budgetScore + 0.4 * recencyScore)
                    : recencyScore;

            // Round to 3 decimal places for clean output
            double rounded = Math.round(finalScore * 1000.0) / 1000.0;
            results.add(ListingResult.from(l, rounded));
        }

        results.sort(Comparator.comparingDouble(ListingResult::getRelevanceScore).reversed());
        return results;
    }

    // Package-private so tests can call it directly
    List<ListingResult> sortResults(List<ListingResult> results, String sortBy) {
        if (sortBy == null || sortBy.equals("relevance")) return results; // already sorted by score

        List<ListingResult> copy = new ArrayList<>(results);
        switch (sortBy) {
            case "price_asc"     -> copy.sort(Comparator.comparingDouble(ListingResult::getPrice));
            case "price_desc"    -> copy.sort(Comparator.comparingDouble(ListingResult::getPrice).reversed());
            case "newest"        -> copy.sort(Comparator.comparing(ListingResult::getListedDate).reversed());
            case "oldest"        -> copy.sort(Comparator.comparing(ListingResult::getListedDate));
            case "bedrooms_desc" -> copy.sort(Comparator.comparingInt(ListingResult::getBedrooms).reversed());
            case "sqft_desc"     -> copy.sort(Comparator.comparingInt(ListingResult::getSqft).reversed());
        }
        return copy;
    }

    // Package-private so tests can call it directly
    List<ListingResult> deduplicate(List<ListingResult> results) {
        // Same GPS coordinates (lat/lon rounded to 4 dp) = same property.
        // The most recently listed entry becomes the primary; older ones are duplicates.
        // LinkedHashMap preserves the sort order established before dedup.
        LinkedHashMap<String, ListingResult> map = new LinkedHashMap<>();

        for (ListingResult r : results) {
            String key = geoKey(r);
            ListingResult existing = map.get(key);

            if (existing == null) {
                map.put(key, r);
            } else if (r.getListedDate().compareTo(existing.getListedDate()) > 0) {
                // r is newer → promote r to primary, demote existing
                r.addDuplicate(existing);
                existing.getDuplicates().forEach(r::addDuplicate); // carry over any prior dupes
                map.put(key, r); // LinkedHashMap keeps the slot at its original position
            } else {
                existing.addDuplicate(r);
            }
        }

        return new ArrayList<>(map.values());
    }

    /** Same GPS coordinates (4 decimal places) = same physical property. */
    private String geoKey(ListingResult r) {
        return String.format("%.4f|%.4f", r.getLatitude(), r.getLongitude());
    }

    private void validate(SearchRequest req) {
        if (req.getMinPrice() != null && req.getMaxPrice() != null
                && req.getMinPrice() > req.getMaxPrice()) {
            throw new ValidationException("minPrice cannot be greater than maxPrice");
        }
        if (req.getPageSize() <= 0) {
            throw new ValidationException("pageSize must be greater than 0");
        }
        if (req.getPage() < 1) {
            throw new ValidationException("page must be at least 1");
        }
        if (req.getSortBy() != null && !VALID_SORT_VALUES.contains(req.getSortBy())) {
            throw new ValidationException("sortBy must be one of: " + String.join(", ", VALID_SORT_VALUES));
        }
    }
}
