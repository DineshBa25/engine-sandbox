# Performance record

## Baseline · 2026-12-25

Production build from `eff25cc` with the missing Rollup lock entry restored. Node 24.22.3, npm 11.19.1, Linux x64. Vite 5.4.21 transformed 716 modules in 17.85 seconds during a concurrent test run. Output occupied 43 MiB on disk, including optional models. The two largest JS chunks were 1,354.23 kB and 1,092.76 kB minified (580.77 and 327.48 kB gzip). Total build size includes assets that a new page need not download.

Use browser frame intervals after warm-up, and record page, camera, viewport, pixel ratio, GPU and any concurrent load. Software rendering in the cloud is suitable for functional checking. Hardware targets require measurements on the relevant GPUs.

Chromium 156 with SwiftShader, DPR 1, 320 × 568 vehicle studio. The median of 15 recent requestAnimationFrame intervals at the first screenshot was 2,433 ms with tests running concurrently. The cloud instance has no physical GPU. Use separate scripted input checks to avoid tying interaction assertions to this software rendering speed.

## Touch driving · 2026-12-25

The initial 320 × 568 city run in Chromium reported 975 MB of used JS heap after loading, with WebGL draw calls suppressed for interaction testing. This is a single diagnostic sample, not a leak test. It warrants profiling city construction before adding more content. Full WebGL screenshots were captured separately by advancing individual frames on SwiftShader.
