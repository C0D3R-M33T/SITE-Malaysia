# Flood and environmental evidence

The four WRI Aqueduct Floods 2.0 local rasters record historical model depths in metres. They use float32 values at 30 arcseconds in EPSG:4326. The archived rasters advertise `-9999` as NoData. Their global footprints do not establish coverage by valid model depths. The 1960–1999 EUWATCH and 1979–2014 GTSR dates describe forcing windows. The source models omit flood protection and compound interactions, and the coastal filenames identify the no-subsidence family. Local file SHA-256 confirms which files entered processing. Provider checksums and original acquisition receipts are unavailable. [WRI distribution](https://aqueduct.wridata.org/AqueductFloods20/index.html), [WRI methodology](https://files.wri.org/d8/s3fs-public/aqueduct-floods-methodology.pdf).

| Product | Historical forcing | Fully supported cells | Partially supported | Unsupported | Cells with positive modelled overlap |
| --- | --- | ---: | ---: | ---: | ---: |
| Riverine RP50 | 1960–1999 | 973 | 139 | 32 | 319 |
| Riverine RP100 | 1960–1999 | 973 | 139 | 32 | 319 |
| Coastal RP50 | 1979–2014 | 1,098 | 46 | 0 | 88 |
| Coastal RP100 | 1979–2014 | 1,098 | 46 | 0 | 88 |

These are counts from the frozen 1,144-cell payload. Exposure rows are independent per product. The map can display both a positive overlap and missing support for a cell. Displayed values use native-resolution model evidence over regional polygons. They describe the model and spatial support, with parcel safety and design verification still open.

## Processing and independent checks

Phase 2A intersects native-pixel footprints with projected cell geometry along an eight-segment edge approximation. It partitions area into valid modelled zero, valid positive, masked NoData, invalid unmasked and outside-source support. Phase 2B reuses the exact geometry identity and native overlap weights. With cell area `A`, valid area `V`, positive area `P`, explicit unknown area `U`, and valid area-depth sum `Q`, mean depth for valid observations is `Q/V`; valid positive fraction is `P/V`; whole-cell positive fraction bounds are `[P/A, (P+U)/A]`. If `V` is zero, valid-conditional means and fractions are absent. When support is complete, the mean bounds coincide at `Q/A`. Under the nonnegative depth assumption, the lower bound is `Q/A` and the upper bound is unbounded when explicit unknown area is positive. These bounds vary a missing-support assumption, without estimating how likely either extreme is.

Valid max and weighted p90 include zeros. Positive-only mean and p90 are separately conditional on positive support. Quantiles use the first native depth reaching the area-weighted CDF fraction. A maximum can be carried by a small intersection, which the record reports. The strict `depth > 0 m` table is a descriptive category. No regulatory depth rule, statutory exclusion or environmental score has been derived from it. [Scientific verification and tolerances](16_INDEPENDENT_SCIENTIFIC_VERIFICATION.md).

## Product changes and unavailable evidence

Explore shows model-specific support and occurrence above each shortlisted area's actions. A user may select an exploratory filter and one WRI product. Candidates with missing evidence that prevents evaluating the selected filter are counted separately. In Compare, a single overview presents all four products for both selected areas before the detailed statistics and verification checklist. The four processed data tables and their original score exclusion are preserved. A specialist or JPS enquiry remains necessary for current hazard design, conditions and acceptable mitigation, followed by site-level evidence. [JPS Flood Hazard Maps](https://wplb.water.gov.my/en/faq).

Copernicus DSM, HydroRIVERS, WorldCover index and water-stress products support future contextual investigation. Existing JPS and JKR PDFs in the research archive are catalogues. Protected Planet local attributes have no usable geometry and use restrictions require intended-use review. Environmental exclusion assessment needs authoritative boundaries, applicable jurisdiction and an identified decision rule. [Dataset register](06_COMPLETE_DATASET_REGISTER.md), [quality and licensing](07_DATA_QUALITY_AND_LICENSING.md).
