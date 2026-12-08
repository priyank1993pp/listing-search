package com.listingsearch.model;

import java.util.List;

public class SearchResponse {
    private final List<ListingResult> results;
    private final int totalCount;
    private final int page;
    private final int pageSize;
    private final int totalPages;

    public SearchResponse(List<ListingResult> results, int totalCount,
                          int page, int pageSize, int totalPages) {
        this.results = results;
        this.totalCount = totalCount;
        this.page = page;
        this.pageSize = pageSize;
        this.totalPages = totalPages;
    }

    public List<ListingResult> getResults() { return results; }
    public int getTotalCount() { return totalCount; }
    public int getPage() { return page; }
    public int getPageSize() { return pageSize; }
    public int getTotalPages() { return totalPages; }
}
