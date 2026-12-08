package com.listingsearch.model;

public class SearchRequest {
    private final Double minPrice;
    private final Double maxPrice;
    private final Integer minBedrooms;
    private final String city;
    private final String keyword;
    private final Double targetBudget;
    private final String sortBy;
    private final int page;
    private final int pageSize;

    public SearchRequest(Double minPrice, Double maxPrice, Integer minBedrooms,
                         String city, String keyword, Double targetBudget,
                         String sortBy,
                         int page, int pageSize) {
        this.minPrice = minPrice;
        this.maxPrice = maxPrice;
        this.minBedrooms = minBedrooms;
        this.city    = (city    != null && city.isBlank())    ? null : city;
        this.keyword = (keyword != null && keyword.isBlank()) ? null : keyword;
        this.targetBudget = targetBudget;
        this.sortBy  = (sortBy  != null && sortBy.isBlank())  ? null : sortBy;
        this.page = page;
        this.pageSize = pageSize;
    }

    public Double  getMinPrice()    { return minPrice; }
    public Double  getMaxPrice()    { return maxPrice; }
    public Integer getMinBedrooms() { return minBedrooms; }
    public String  getCity()        { return city; }
    public String  getKeyword()     { return keyword; }
    public Double  getTargetBudget(){ return targetBudget; }
    public String  getSortBy()      { return sortBy; }
    public int     getPage()        { return page; }
    public int     getPageSize()    { return pageSize; }
}
