# Performance observations

Single runs used the same Mac, loopback browser harness and fresh Chrome profiles. The two Python builds used the same system interpreter. The browser series had background engineering tests and are indicative. Heap readings are transient.

| Measurement | Baseline | Revised |
|---|---:|---:|
| Direct Python build time | 2.03 s | 2.00 s |
| Chrome boot to product ready | 857 ms | 1368 ms |
| HTML response size | 32,445,843 bytes | 32,987,437 bytes |
| Chrome used JS heap at sample | 191,845,756 bytes | 159,016,467 bytes |

The complete build has 98 listed assets totalling 50.79 MiB. The HTML entry holds the scientific map payload. Its size dominates initial load, and the additional mapped line context adds roughly 0.52 MiB before compression. Retaining embedded evidence preserves the portable, no-service build. The line geometry is rendered only if its layer is enabled.

In a separate local run, the fictional current-brief export took 178 ms and complete workspace export took 285 ms from click to observed download. These measurements include Chrome test-driver overhead. There is no isolated renderer, GIS parser or nationwide/concurrent-user benchmark. [Machine results](performance/comparison.json).
