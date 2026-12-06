# Lighthouse — mobile, Phase 5

Median of 3 runs per page (by performance). Measured with noindex OFF in a temporary copy, served with the headers of `vercel.json` and gzip. Targets: performance ≥ 90, accessibility ≥ 95, SEO 100.

| Page | Build | Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS | Perf runs |
|---|---|---|---|---|---|---|---|---|---|
| / | dist | 100 | 100 | 100 | 100 | 1.4 s | 0 ms | 0 | 100, 100, 100 |
| /edappal.html | dist | 100 | 100 | 100 | 100 | 1.1 s | 0 ms | 0 | 100, 100, 100 |
| /doctors/rakesh-kr.html | dist-preview | 100 | 100 | 100 | 100 | 0.9 s | 0 ms | 0 | 100, 100, 100 |
| /our-story.html | dist | 100 | 100 | 100 | 100 | 1.1 s | 10 ms | 0 | 100, 100, 100 |
| /blog/diabetes-bp-kidneys.html | dist | 100 | 100 | 100 | 100 | 0.9 s | 20 ms | 0 | 100, 100, 100 |

- /: audits below 100 — first-contentful-paint (0.98), cache-insight (0.5), network-dependency-tree-insight (0), render-blocking-insight (0)
- /edappal.html: audits below 100 — cache-insight (0), network-dependency-tree-insight (0), render-blocking-insight (0)
- /doctors/rakesh-kr.html: audits below 100 — cache-insight (0.5), network-dependency-tree-insight (0), render-blocking-insight (0)
- /our-story.html: audits below 100 — first-contentful-paint (0.99), cache-insight (0), image-delivery-insight (0.5), network-dependency-tree-insight (0), render-blocking-insight (0)
- /blog/diabetes-bp-kidneys.html: audits below 100 — cache-insight (0.5), network-dependency-tree-insight (0), render-blocking-insight (0)
