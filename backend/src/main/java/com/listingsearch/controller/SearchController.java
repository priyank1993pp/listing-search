package com.listingsearch.controller;

import com.listingsearch.model.SearchRequest;
import com.listingsearch.model.SearchResponse;
import com.listingsearch.service.ListingService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = {"http://localhost:5173", "https://priyank1993pp.github.io"})
public class SearchController {

    private final ListingService listingService;

    public SearchController(ListingService listingService) {
        this.listingService = listingService;
    }

    @GetMapping("/search")
    public SearchResponse search(
            @RequestParam(required = false) Double minPrice,
            @RequestParam(required = false) Double maxPrice,
            @RequestParam(required = false) Integer minBedrooms,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Double targetBudget,
            @RequestParam(defaultValue = "relevance") String sortBy,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int pageSize
    ) {
        SearchRequest req = new SearchRequest(
                minPrice, maxPrice, minBedrooms,
                city, keyword, targetBudget,
                sortBy, page, pageSize
        );
        return listingService.search(req);
    }
}
