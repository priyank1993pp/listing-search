package com.listingsearch.model;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class ListingResult {
    private String id;
    private String source;
    private String address;
    private String city;
    private String state;
    private String zip;
    private double price;
    private int bedrooms;
    private double bathrooms;
    private int sqft;
    private double latitude;
    private double longitude;
    private String listedDate;
    private String status;
    private String description;
    private double relevanceScore;
    private List<ListingResult> duplicates = new ArrayList<>();

    public static ListingResult from(Listing l, double score) {
        ListingResult r = new ListingResult();
        r.id = l.getId();
        r.source = l.getSource();
        r.address = l.getAddress();
        r.city = l.getCity();
        r.state = l.getState();
        r.zip = l.getZip();
        r.price = l.getPrice();
        r.bedrooms = l.getBedrooms();
        r.bathrooms = l.getBathrooms();
        r.sqft = l.getSqft();
        r.latitude = l.getLatitude();
        r.longitude = l.getLongitude();
        r.listedDate = l.getListedDate();
        r.status = l.getStatus();
        r.description = l.getDescription();
        r.relevanceScore = score;
        return r;
    }

    /** Called by ListingService.deduplicate() to attach a secondary source match. */
    public void addDuplicate(ListingResult r) {
        if (r != null) duplicates.add(r);
    }

    public String getId() { return id; }
    public String getSource() { return source; }
    public String getAddress() { return address; }
    public String getCity() { return city; }
    public String getState() { return state; }
    public String getZip() { return zip; }
    public double getPrice() { return price; }
    public int getBedrooms() { return bedrooms; }
    public double getBathrooms() { return bathrooms; }
    public int getSqft() { return sqft; }
    public double getLatitude() { return latitude; }
    public double getLongitude() { return longitude; }
    public String getListedDate() { return listedDate; }
    public String getStatus() { return status; }
    public String getDescription() { return description; }
    public double getRelevanceScore() { return relevanceScore; }
    public List<ListingResult> getDuplicates() { return Collections.unmodifiableList(duplicates); }
}
