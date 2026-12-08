package com.listingsearch.service;

import com.listingsearch.exception.ValidationException;
import com.listingsearch.model.Listing;
import com.listingsearch.model.ListingResult;
import com.listingsearch.model.SearchRequest;
import com.listingsearch.model.SearchResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class ListingServiceTest {

    // ---- helpers --------------------------------------------------------

    /** Unique lat/lon derived from id so listings don't get de-duplicated unintentionally. */
    private static Listing listing(String id, String city, double price, int beds,
                                   String description, String listedDate) {
        int hash = Math.abs(id.hashCode()) % 9000;
        return listingAt(id, city, price, beds, 1.0, 1000,
                38.0 + hash * 0.001, -77.0 - hash * 0.001,
                description, listedDate);
    }

    /** Full-control helper for deduplication tests (auto-generates address from id). */
    private static Listing listingAt(String id, String city, double price, int beds,
                                     double baths, int sqft,
                                     double lat, double lon,
                                     String description, String listedDate) {
        Listing l = new Listing();
        l.setId(id);
        l.setSource("TEST");
        l.setAddress(id + " Test St");
        l.setCity(city);
        l.setState("VA");
        l.setZip("00000");
        l.setPrice(price);
        l.setBedrooms(beds);
        l.setBathrooms(baths);
        l.setSqft(sqft);
        l.setLatitude(lat);
        l.setLongitude(lon);
        l.setListedDate(listedDate);
        l.setStatus("active");
        l.setDescription(description);
        return l;
    }

    /** Same as listingAt but with an explicit street address (for address-dedup tests). */
    private static Listing listingAtAddr(String id, String address, String city,
                                         double price, int beds, double baths, int sqft,
                                         double lat, double lon,
                                         String description, String listedDate) {
        Listing l = listingAt(id, city, price, beds, baths, sqft, lat, lon, description, listedDate);
        l.setAddress(address);
        return l;
    }

    private static String daysAgo(int days) {
        return LocalDate.now().minusDays(days).toString();
    }

    private static SearchRequest req(Double minPrice, Double maxPrice, Integer minBedrooms,
                                     String city, String keyword, Double targetBudget,
                                     int page, int pageSize) {
        return new SearchRequest(minPrice, maxPrice, minBedrooms, city, keyword,
                targetBudget, "relevance", page, pageSize);
    }

    private static SearchRequest reqWithSort(Double minPrice, Double maxPrice, Integer minBedrooms,
                                             String city, String keyword, Double targetBudget,
                                             String sortBy, int page, int pageSize) {
        return new SearchRequest(minPrice, maxPrice, minBedrooms, city, keyword,
                targetBudget, sortBy, page, pageSize);
    }

    // ---- data -----------------------------------------------------------

    private ListingService service;
    private List<Listing> testData;

    @BeforeEach
    void setUp() {
        testData = List.of(
                listing("L1", "Springfield", 400_000, 2, "cozy pet-friendly home", daysAgo(10)),
                listing("L2", "Springfield", 500_000, 3, "modern kitchen, fenced yard", daysAgo(5)),
                listing("L3", "Fairfax",     350_000, 2, "near transit, no pets",        daysAgo(20)),
                listing("L4", "Reston",      600_000, 4, "spacious family home, pets OK", daysAgo(1)),
                listing("L5", "Vienna",      450_000, 3, "quiet street, walkable",        daysAgo(15))
        );
        service = new ListingService(testData);
    }

    // ---- filtering tests ------------------------------------------------

    @Test
    void noFilters_returnsAllListings() {
        SearchResponse resp = service.search(req(null, null, null, null, null, null, 1, 10));
        assertEquals(5, resp.getTotalCount());
        assertEquals(5, resp.getResults().size());
    }

    @Test
    void minPriceFilter_excludesCheaperListings() {
        SearchResponse resp = service.search(req(450_000.0, null, null, null, null, null, 1, 10));
        assertTrue(resp.getResults().stream().allMatch(r -> r.getPrice() >= 450_000));
        assertEquals(3, resp.getTotalCount()); // L2(500k), L4(600k), L5(450k)
    }

    @Test
    void maxPriceFilter_excludesPricierListings() {
        SearchResponse resp = service.search(req(null, 400_000.0, null, null, null, null, 1, 10));
        assertTrue(resp.getResults().stream().allMatch(r -> r.getPrice() <= 400_000));
        assertEquals(2, resp.getTotalCount()); // L1(400k), L3(350k)
    }

    @Test
    void priceRangeFilter_returnsListingsWithinRange() {
        SearchResponse resp = service.search(req(400_000.0, 500_000.0, null, null, null, null, 1, 10));
        assertEquals(3, resp.getTotalCount()); // L1, L2, L5
        assertTrue(resp.getResults().stream().allMatch(r -> r.getPrice() >= 400_000 && r.getPrice() <= 500_000));
    }

    @Test
    void minBedroomsFilter_excludesUnderBedrooms() {
        SearchResponse resp = service.search(req(null, null, 3, null, null, null, 1, 10));
        assertTrue(resp.getResults().stream().allMatch(r -> r.getBedrooms() >= 3));
        assertEquals(3, resp.getTotalCount()); // L2, L4, L5
    }

    @Test
    void cityFilter_caseInsensitive() {
        SearchResponse resp = service.search(req(null, null, null, "springfield", null, null, 1, 10));
        assertEquals(2, resp.getTotalCount());
        assertTrue(resp.getResults().stream().allMatch(r -> r.getCity().equalsIgnoreCase("springfield")));
    }

    @Test
    void keywordFilter_matchesDescriptionCaseInsensitive() {
        SearchResponse resp = service.search(req(null, null, null, null, "PET", null, 1, 10));
        // L1 "pet-friendly", L4 "pets OK" — L3 says "no pets" which still contains the substring
        // keyword is a substring match; "no pets" contains "pet" too
        assertEquals(3, resp.getTotalCount());
    }

    @Test
    void keywordFilter_noMatch_returnsEmpty() {
        SearchResponse resp = service.search(req(null, null, null, null, "submarine", null, 1, 10));
        assertEquals(0, resp.getTotalCount());
        assertTrue(resp.getResults().isEmpty());
    }

    @Test
    void cityFilter_noMatch_returnsEmpty() {
        SearchResponse resp = service.search(req(null, null, null, "Atlantis", null, null, 1, 10));
        assertEquals(0, resp.getTotalCount());
        assertTrue(resp.getResults().isEmpty());
    }

    // ---- pagination tests -----------------------------------------------

    @Test
    void pagination_firstPage_returnsCorrectSlice() {
        SearchResponse resp = service.search(req(null, null, null, null, null, null, 1, 2));
        assertEquals(5, resp.getTotalCount());
        assertEquals(3, resp.getTotalPages());
        assertEquals(2, resp.getResults().size());
        assertEquals(1, resp.getPage());
    }

    @Test
    void pagination_lastPage_returnsRemainder() {
        SearchResponse resp = service.search(req(null, null, null, null, null, null, 3, 2));
        assertEquals(1, resp.getResults().size()); // 5 total, page 3 of size 2 = 1 item
        assertEquals(3, resp.getTotalPages());
    }

    @Test
    void pagination_beyondLastPage_returnsEmpty() {
        SearchResponse resp = service.search(req(null, null, null, null, null, null, 10, 2));
        assertTrue(resp.getResults().isEmpty());
        assertEquals(5, resp.getTotalCount()); // total unchanged
    }

    @Test
    void pagination_singleItemPerPage_allPagesReachable() {
        for (int p = 1; p <= 5; p++) {
            SearchResponse resp = service.search(req(null, null, null, null, null, null, p, 1));
            assertEquals(1, resp.getResults().size());
        }
    }

    // ---- validation / error tests ---------------------------------------

    @Test
    void invalidPriceRange_throwsValidationException() {
        ValidationException ex = assertThrows(ValidationException.class,
                () -> service.search(req(600_000.0, 400_000.0, null, null, null, null, 1, 10)));
        assertTrue(ex.getMessage().contains("minPrice"));
    }

    @Test
    void zeroPagesSize_throwsValidationException() {
        ValidationException ex = assertThrows(ValidationException.class,
                () -> service.search(req(null, null, null, null, null, null, 1, 0)));
        assertTrue(ex.getMessage().contains("pageSize"));
    }

    @Test
    void negativePagesSize_throwsValidationException() {
        assertThrows(ValidationException.class,
                () -> service.search(req(null, null, null, null, null, null, 1, -5)));
    }

    @Test
    void pageZero_throwsValidationException() {
        ValidationException ex = assertThrows(ValidationException.class,
                () -> service.search(req(null, null, null, null, null, null, 0, 10)));
        assertTrue(ex.getMessage().contains("page"));
    }

    // ---- scoring tests --------------------------------------------------

    @Test
    void scoringWithBudget_closerPriceRanksHigher() {
        // Same listed date isolates the budget component: recency is equal for both,
        // so the listing closer to targetBudget must score higher.
        String sameDate = daysAgo(5);
        List<Listing> twoListings = List.of(
                listing("CHEAP", "City", 400_000, 2, "desc", sameDate),  // exact match
                listing("PRICEY", "City", 600_000, 2, "desc", sameDate)  // 50% over budget
        );
        List<ListingResult> scored = service.score(twoListings, 400_000.0);
        assertEquals("CHEAP", scored.get(0).getId(), "Closer-priced listing should rank first");
        assertTrue(scored.get(0).getRelevanceScore() > scored.get(1).getRelevanceScore());
    }

    @Test
    void scoringWithBudget_exactMatchScoresHighest() {
        List<ListingResult> scored = service.score(testData, 400_000.0);
        double maxScore = scored.stream().mapToDouble(ListingResult::getRelevanceScore).max().orElse(0);
        // L1 is priced at exactly 400k (the target) so its budget component is 1.0
        ListingResult l1 = scored.stream().filter(r -> r.getId().equals("L1")).findFirst().orElseThrow();
        assertEquals(maxScore, l1.getRelevanceScore(), 0.001,
                "Exact-match listing should have highest relevance");
    }

    @Test
    void scoringWithoutBudget_moreRecentRanksHigher() {
        // No targetBudget => rank by recency alone
        // L4 listed 1 day ago should beat L3 listed 20 days ago
        List<ListingResult> scored = service.score(
                List.of(testData.get(2), testData.get(3)), // L3(20d), L4(1d)
                null
        );
        assertEquals("L4", scored.get(0).getId(), "More recent listing should rank first");
    }

    @Test
    void scoringTiedScores_allSamePriceAndDate() {
        // All listings have identical price and listed date => all scores equal
        String sameDate = daysAgo(5);
        List<Listing> tied = List.of(
                listing("T1", "City", 500_000, 3, "desc", sameDate),
                listing("T2", "City", 500_000, 3, "desc", sameDate),
                listing("T3", "City", 500_000, 3, "desc", sameDate)
        );
        List<ListingResult> scored = service.score(tied, 500_000.0);
        double first = scored.get(0).getRelevanceScore();
        assertTrue(scored.stream().allMatch(r -> r.getRelevanceScore() == first),
                "All tied listings should have equal relevance scores");
    }

    @Test
    void scoringEmptyInput_returnsEmpty() {
        List<ListingResult> scored = service.score(List.of(), 400_000.0);
        assertTrue(scored.isEmpty());
    }

    @Test
    void allScoresInValidRange() {
        List<ListingResult> scored = service.score(testData, 450_000.0);
        for (ListingResult r : scored) {
            assertTrue(r.getRelevanceScore() >= 0.0 && r.getRelevanceScore() <= 1.0,
                    "Score out of [0,1]: " + r.getRelevanceScore());
        }
    }

    // ---- sorting tests --------------------------------------------------

    @Test
    void sortByPriceAsc_ordersFromCheapestToMostExpensive() {
        SearchResponse resp = service.search(reqWithSort(null, null, null, null, null, null, "price_asc", 1, 10));
        List<ListingResult> results = resp.getResults();
        for (int i = 0; i < results.size() - 1; i++) {
            assertTrue(results.get(i).getPrice() <= results.get(i + 1).getPrice(),
                    "price_asc: listing " + i + " should be <= listing " + (i + 1));
        }
    }

    @Test
    void sortByPriceDesc_ordersFromMostExpensiveToCheapest() {
        SearchResponse resp = service.search(reqWithSort(null, null, null, null, null, null, "price_desc", 1, 10));
        List<ListingResult> results = resp.getResults();
        for (int i = 0; i < results.size() - 1; i++) {
            assertTrue(results.get(i).getPrice() >= results.get(i + 1).getPrice(),
                    "price_desc: listing " + i + " should be >= listing " + (i + 1));
        }
    }

    @Test
    void sortByNewest_mostRecentListedFirst() {
        SearchResponse resp = service.search(reqWithSort(null, null, null, null, null, null, "newest", 1, 10));
        List<ListingResult> results = resp.getResults();
        for (int i = 0; i < results.size() - 1; i++) {
            assertTrue(results.get(i).getListedDate().compareTo(results.get(i + 1).getListedDate()) >= 0,
                    "newest: listing " + i + " should be listed on or after listing " + (i + 1));
        }
    }

    @Test
    void sortByBedroomsDesc_mostBedroomsFirst() {
        SearchResponse resp = service.search(reqWithSort(null, null, null, null, null, null, "bedrooms_desc", 1, 10));
        List<ListingResult> results = resp.getResults();
        for (int i = 0; i < results.size() - 1; i++) {
            assertTrue(results.get(i).getBedrooms() >= results.get(i + 1).getBedrooms(),
                    "bedrooms_desc: listing " + i + " should have >= bedrooms as listing " + (i + 1));
        }
    }

    @Test
    void invalidSortBy_throwsValidationException() {
        ValidationException ex = assertThrows(ValidationException.class,
                () -> service.search(reqWithSort(null, null, null, null, null, null, "magic_sort", 1, 10)));
        assertTrue(ex.getMessage().contains("sortBy"));
    }

    // ---- deduplication tests --------------------------------------------

    @Test
    void deduplicate_sameGps_groupedAsPrimary() {
        // Two listings at the exact same GPS coordinates are collapsed into one primary
        double lat = 38.900, lon = -77.100;
        List<Listing> two = List.of(
                listingAt("D1", "City", 400_000, 3, 2.0, 1500, lat, lon, "desc1", daysAgo(10)),
                listingAt("D2", "City", 405_000, 3, 2.0, 1500, lat, lon, "desc2", daysAgo(5))
        );
        ListingService svc = new ListingService(two);
        SearchResponse resp = svc.search(req(null, null, null, null, null, null, 1, 10));
        assertEquals(1, resp.getTotalCount(), "Same GPS should be collapsed to 1 primary");
        assertEquals(1, resp.getResults().get(0).getDuplicates().size(),
                "Primary should carry 1 duplicate");
    }

    @Test
    void deduplicate_differentLocations_notGrouped() {
        // Different lat/lon — must stay as two separate results
        List<Listing> two = List.of(
                listingAt("E1", "City", 400_000, 3, 2.0, 1500, 38.9, -77.1, "desc1", daysAgo(10)),
                listingAt("E2", "City", 400_000, 3, 2.0, 1500, 38.8, -77.2, "desc2", daysAgo(5))
        );
        ListingService svc = new ListingService(two);
        SearchResponse resp = svc.search(req(null, null, null, null, null, null, 1, 10));
        assertEquals(2, resp.getTotalCount(), "Different GPS coordinates should not be grouped");
    }

    @Test
    void deduplicate_newerListedDateIsPrimary() {
        // The listing with the more recent listedDate is always the primary
        double lat = 38.900, lon = -77.100;
        List<Listing> two = List.of(
                listingAt("D1", "City", 400_000, 3, 2.0, 1500, lat, lon, "desc1", daysAgo(10)),
                listingAt("D2", "City", 400_000, 3, 2.0, 1500, lat, lon, "desc2", daysAgo(1))
        );
        ListingService svc = new ListingService(two);
        SearchResponse resp = svc.search(req(null, null, null, null, null, null, 1, 10));
        assertEquals(1, resp.getTotalCount());
        assertEquals("D2", resp.getResults().get(0).getId(),
                "More recently listed entry should be the primary");
        assertEquals("D1", resp.getResults().get(0).getDuplicates().get(0).getId(),
                "Older listing should be the duplicate");
    }

    @Test
    void deduplicate_newerPrimaryPreservedEvenWhenOlderAppearsFirstInSortOrder() {
        // With price_asc sort, D1 (cheaper) is first in results.
        // D2 is newer → D2 must still win as primary despite appearing second.
        double lat = 38.900, lon = -77.100;
        List<Listing> two = List.of(
                listingAt("D1", "City", 300_000, 3, 2.0, 1500, lat, lon, "desc1", daysAgo(20)),
                listingAt("D2", "City", 500_000, 3, 2.0, 1500, lat, lon, "desc2", daysAgo(1))
        );
        ListingService svc = new ListingService(two);
        SearchResponse resp = svc.search(reqWithSort(null, null, null, null, null, null, "price_asc", 1, 10));
        assertEquals(1, resp.getTotalCount());
        assertEquals("D2", resp.getResults().get(0).getId(),
                "Newer listing must be primary regardless of sort order");
    }

    @Test
    void deduplicate_noDuplicates_allListingsPreserved() {
        // Standard test data: all listings have unique coordinates → no dedup
        SearchResponse resp = service.search(req(null, null, null, null, null, null, 1, 10));
        assertEquals(5, resp.getTotalCount());
        assertTrue(resp.getResults().stream().allMatch(r -> r.getDuplicates().isEmpty()),
                "No listing should have duplicates when all coordinates differ");
    }
}
