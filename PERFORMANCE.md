# Performance record

## Baseline · 2026-12-25

Production build from `eff25cc` with the missing Rollup lock entry restored. Node 24.22.3, npm 11.19.1, Linux x64. Vite 5.4.21 transformed 716 modules in 17.85 seconds during a concurrent test run. Output occupied 43 MiB on disk, including optional models. The two largest JS chunks were 1,354.23 kB and 1,092.76 kB minified (580.77 and 327.48 kB gzip). Total build size includes assets that a new page need not download.

Use browser frame intervals after warm-up, and record page, camera, viewport, pixel ratio, GPU and any concurrent load. Software rendering in the cloud is suitable for functional checking. Hardware targets require measurements on the relevant GPUs.

Chromium 156 with SwiftShader, DPR 1, 320 × 568 vehicle studio. The median of 15 recent requestAnimationFrame intervals at the first screenshot was 2,433 ms with tests running concurrently. The cloud instance has no physical GPU. Use separate scripted input checks to avoid tying interaction assertions to this software rendering speed.

## Touch driving · 2026-12-25

The initial 320 × 568 city run in Chromium reported 975 MB of used JS heap after loading, with WebGL draw calls suppressed for interaction testing. This is a single diagnostic sample, not a leak test. It warrants profiling city construction before adding more content. Full WebGL screenshots were captured separately by advancing individual frames on SwiftShader.

## Port Alder scenery · 2026-12-25

Run `npm run bench:scenery` on Node 24.22.3, Linux x64. The fixture builds the street network, districts, viaduct, taxi stands and bus shelters. A stub canvas excludes texture painting. The timed section ends at `city.finish()` before hashing. Each sample uses a fresh process. Three alternating pairs ran after a warmup pair that overlapped a build.

| Metric | Original | Packed blocks |
| --- | ---: | ---: |
| Construction times in ms | 6,212 / 6,157 / 5,326 | 4,103 / 4,432 / 4,170 |
| Median time | 6,157 ms | 4,170 ms |
| Peak RSS in decimal MB | 733 / 739 / 745 | 525 / 531 / 528 |
| Median peak RSS | 739 MB | 528 MB |
| Median JS heap before finalization | 394 MB | 100 MB |
| Median array buffers before finalization | 108 MB | 177 MB |

The median elapsed time dropped 32% and median peak RSS dropped 29%. The 572 meshes with 853,567 instances yielded the same SHA-256 digest of their matrix and color buffers in every run. These measurements cover a reproducible subset of city startup. Browser texture and GPU costs, frame rates and retained memory after long sessions need separate measurements.

## Motion input · 2026-12-25

Measured all emitted JS and CSS files before and after adding motion input using Python gzip level 6 per file. The earlier files were compared byte for byte with the graphics recovery site archive. This is an aggregate footprint across all entry points. A single visit can load fewer assets.

| Output | Before | With tilt | Change |
| --- | ---: | ---: | ---: |
| JS, minified | 2,831,753 B | 2,839,249 B | +7,496 B |
| CSS, minified | 126,602 B | 128,383 B | +1,781 B |
| JS and CSS, gzip | 1,074,932 B | 1,078,573 B | +3,641 B |

No motion sensor listener runs before opt-in. The input publisher skips duplicate percentage readings. The yokes feed the existing physics state and the normal instrument refresh displays the result. Sensor events add no animation loop. Verify real event rates, latency and battery use on hardware.

## Standard gamepad input · 2026-12-25

The controller changes added 7,061 B of minified JS and 2,290 B of minified CSS across the four entries. At gzip level 6 per file, JS and CSS together increased by 2,966 B, from 1,078,573 B to 1,081,539 B. The shared controller code uses the existing frame loops. The browser regression instruments `getGamepads` to check zero reads before opt-in and no further reads after disconnection. The test harness uses simulated hardware and cannot measure Bluetooth or USB latency.

## Optional aircraft and street audio · 2026-12-25

The recovery changes added 987 B of minified JS and 65 B of minified CSS across the entries. Aggregate gzip size at level 6 rose by 376 B to 1,081,915 B. A test with the street soundscape denied counted one attempted allocation over two pointer presses and a key press. The driving check saw no additional attempts while changing cameras. Both aircraft retried only when asked.

## Compact gamepad layouts · 2026-12-25

Chromium touch emulation, DPR 1, with full software WebGL. The table records the height of the road action group, the entire piston aircraft console and the jet yoke and pedal overlay. All values are CSS pixels, rounded to the nearest pixel. A smaller overlay exposes more of the existing 3D view. The piston console changes the height of the viewport itself.

| Viewport | Road | Skyhawk | Jet |
| --- | --- | --- | --- |
| 320 × 568 | 145 → 95 | 275 → 256 | 90 → 44 |
| 568 × 320 | 96 → 46 | 129 → 129 | 70 → 44 |
| 844 × 390 | 96 → 46 | 129 → 129 | 70 → 44 |
| 390 × 844 | 165 → 95 | 275 → 259 | 90 → 44 |
| 768 × 1024 | 165 → 46 | 261 → 228 | 96 → 44 |
| 1366 × 768 | 161 → 46 | 210 → 210 | 96 → 44 |

The initial compact Skyhawk panel grew to 282 px at 768 × 1024. Limiting tachometer growth and placing the engine and parking switches side by side reduced it to 228 px. The layout check also samples widths from 711 to 1180 px across the tablet breakpoints. These stepped frames measure geometry only. With controller recovery included, minified JS and CSS grew by 1,487 B and 2,100 B respectively. Combined per-file gzip at level 6 rose by 955 B to 1,082,870 B.

## First-touch centering · 2026-12-25

The build grew by 1,421 B of minified JS and 188 B of CSS. Gzip at level 6 over each file totals 1,083,418 B, up 548 B. The centered mapping reads the surface bounds once per drag. At 320 × 568 in Chromium a quarter-width press on the wheel went from −56% to 0% steering. Both yokes also returned 0% on both axes for an off-center press. Moving the captured finger reached at least 98% in both directions on all three controls with a pedal held down. GPU draw calls were suppressed during these input measurements.

## Road brake hold · 2026-12-25

The production build added 554 B of minified JS and 110 B of CSS. Combined gzip grew by 205 B to 1,083,623 B. With the Sierra in reverse on the starting street, the open map previously allowed 0.48 m/s of idle creep and 100% throttle on a new keypress. Settings allowed 0.63 m/s at idle and 100% throttle on a held key. After the fix, Chromium measured 0 m/s, 0% throttle and 100% braking once stopped in both panels. These are telemetry samples at 390 × 844 with GPU draws suppressed. They do not establish braking distances under other road conditions.

## Port Alder chart · 2026-12-25

The previous road map inherited an 18 × 18 px icon size. The table gives the measured SVG box in CSS pixels in Chromium with software WebGL. Full frames and target checks used DPR 1. The release files grew by 29 B of JS and 631 B of CSS. Combined gzip rose by 172 B to 1,083,795 B.

| Viewport | Map chart |
| --- | --- |
| 320 × 568 | 266 × 256 |
| 568 × 320 | 271 × 144 |
| 844 × 390 | 360 × 210 |
| 390 × 844 | 336 × 380 |
| 768 × 1024 | 342 × 380 |
| 1366 × 768 | 342 × 380 |

## Per-vehicle tuning · 2026-12-25

Chromium with 390 × 844 touch emulation opened the city in the Sierra with GPU draws suppressed. After the road controls and drivetrain were ready, a harness counted reads of the `value` property of each tuning input for 60 consecutive `engine:drivetrain` events. It forwarded all reads and writes to the native input property. The original build read each of nine driving sliders 60 times and each of three throttle sliders 412 times, for 1,776 reads. The updated build made zero reads of the 13 tuning inputs. Physics substeps per update depend on the frame interval. This comparison measures DOM access only.

Minified JS fell by 1,044 B and CSS grew by 543 B. Combined gzip increased by 817 B to 1,084,612 B. An engine test at 60 Hz reached 12% and 56% throttle after 250 ms at the two rise settings, within one percentage point.

## Short landscape driving · 2026-12-25

The layout adjustment added 310 B of minified CSS and 43 B compressed, bringing combined gzip to 1,084,655 B. The JavaScript size was unchanged. At 568 × 320 the right edge of the large right-hand wheel with the Integra in manual moved from 636 to 558 CSS pixels. The narrowest throttle in the 336-case Chromium sweep measured 44 CSS pixels. The sweep checked bounds, intersections and hit targets with GPU draws suppressed.

## Touch vibration · 2026-12-25

Adding the option increased minified JavaScript by 1,628 B and compressed JavaScript by 641 B. Combined gzip reached 1,085,296 B with unchanged CSS. Enabled gestures track two flags each and a single timestamp across fingers. The device check runs on touch start, with no motor polling in the render loop. In a simulated timing test, a second finger reaching full travel after 99 ms made no extra motor request.

## Short flight decks · 2026-12-25

At 480 × 320 the Skyhawk previously placed the yoke at y = 403 and the ignition at y = 351. A single row of instruments and controls leaves 147 CSS pixels for the runway, with the panel visible at the same time. At 400 × 320 the jet's manual flight viewport grew from 142 to 162 pixels. The previous 90-pixel yoke could block the header and the 70-pixel version now sits below the route buttons. These are layout measurements from Chromium touch emulation.

In the jet cockpit at 400 × 320 and 480 × 320, the clear vertical gap between the flight actions and the glance buttons measured 45 pixels after lowering the buttons by 22 pixels. Minified CSS grew by 1,704 B across the production entries. JavaScript byte count was unchanged. Aggregate gzip grew by 260 B to 1,085,556 B.

## Short portrait flight · 2026-12-25

At 320 × 480 Chromium measured 79 CSS pixels of vertical overflow in the Skyhawk workspace. The adjusted layout has zero overflow, a 199-pixel flight viewport, a 140-pixel yoke and two 40-pixel pedals. At 820 × 1180 the jet route buttons overlapped the action buttons by three pixels. The new offset leaves room between the rows.

The change added 558 B of minified CSS and 90 B compressed. Across the production entries JavaScript size stayed unchanged and total gzip reached 1,085,646 B. These figures measure asset size and layout in emulation.

## Larger flight controls · 2026-12-25

Chromium measured these touch areas in CSS pixels at 390 × 844. The size preference adds no per-frame layout reads. The production build added 117 B of minified JavaScript and 1,955 B of CSS. Combined gzip increased by 468 B to 1,086,114 B.

| Target | Standard | Larger |
| --- | --- | --- |
| Skyhawk yoke | 114 × 145 | 114 × 184 |
| Skyhawk pedal | 114 × 40 | 114 × 54 |
| Skyhawk throttle | 114 × 26 | 114 × 40 |
| Jet yoke | 106 × 90 | 140 × 135 |
| Jet pedal | 110 × 40 | 140 × 51 |
| Jet thrust | 130 × 25 | 130 × 35 |

## Hidden city transforms · 2026-12-25

`npm run bench:city` builds the full city for flight with a stub drawing context and excludes the two optional streamed traffic models. The graph contained 6,653 objects, including 6,498 in the outdoor layer. Each run alternates the original Three.js traversal and the visibility check on the same graph, with ten warmup pairs and 51 measured pairs per view. The table gives the median of three run medians in milliseconds on Node 24.22.3. The runs were sequential with builds, tests and browser jobs stopped.

| World matrix update | Original | With hidden layers skipped |
| --- | ---: | ---: |
| Studio or hangar | 4.9018 | 0.0059 |
| Enclosed garage | 5.2388 | 0.0226 |
| Visible city | 5.1149 | 5.1664 |

The original studio measurements ranged from 1.18 to 9.49 ms. All three runs favored skipping hidden layers. The visible-city result varied in both directions, with no clear improvement. This benchmark excludes rendering, physics, texture painting and network time. The production build added 91 B of JavaScript and 20 B compressed, bringing total gzip to 1,086,134 B.

Run `python scripts/check-city-cycle.py --port 4173` against a locally served build to repeat the three-visit sample. The 390 × 844 Chromium session uses stepped animation frames, counts submitted draws without rasterization and requests garbage collection before each memory reading. Values below are decimal MB reported by the DevTools Runtime API after returning from the city. Backing storage includes ArrayBuffers and excludes GPU memory.

| Page | Initial backing | After visit 1 | After visit 3 | JS heap after visit 3 |
| --- | ---: | ---: | ---: | ---: |
| Vehicle | 16.75 | 549.83 | 549.83 | 111.87 |
| Skyhawk | 10.94 | 542.64 | 542.64 | 104.49 |
| Jet | 9.23 | 542.40 | 542.40 | 102.47 |

Each page retained one scene canvas and fetched two traffic models once each. The number of listeners at each return was unchanged. The first-to-third return heap increase was under 0.6 MB per page. This short run cannot establish long-session stability or device FPS. Add `--capture .cache/return-views` to exercise actual software WebGL separately at six sizes.

## Painted geometry · 2026-12-25

Three paired offline runs of `npm run bench:geometry` on Node 24.22.3 compared Port Alder at `bab3d83` with shared vertices. The order was original then indexed, indexed then original, original then indexed. Each run used a fresh process. Measurements of build time and peak resident memory end before expanding the geometry for comparison.

| Flight fixture | Original | Indexed |
| --- | ---: | ---: |
| Unique mesh geometries | 1,328 | 1,328 |
| Stored vertices | 10,900,035 | 7,577,050 |
| Triangles across unique geometries | 3,825,015 | 3,825,015 |
| Attribute and index storage | 407,078,582 B | 303,409,196 B |
| Median process peak | 975 MB | 860 MB |
| Median construction | 14.47 s | 15.49 s |

Storage fell by 25.5%. Every run produced the same SHA-256 digest of expanded positions, normals and colors, `38e33c5852b2ca70c60100e06405abd90647a0ac103d88ba8d7faeae6a6b7533`. The counts exclude instance transforms, textures and streamed traffic. Construction time ranged from 13.76 to 21.89 s before and 14.59 to 16.63 s after. The indexed median was higher. Repeat on target hardware before drawing conclusions about loading speed.

Chromium at 390 × 844 used the same three-visit test as above. The table compares backing storage in decimal MB on the third return. The final column gives the median draw submissions per sampled studio or hangar frame on both builds.

| Page | Original | Indexed | Saved | Draws |
| --- | ---: | ---: | ---: | ---: |
| Vehicle | 549.83 | 444.24 | 105.59 | 1,021 |
| Skyhawk | 542.64 | 438.97 | 103.67 | 864 |
| Jet | 542.40 | 434.94 | 107.46 | 141 |

Each indexed page had the same backing size on its first and third returns. JS heap on the third return rose by at most 0.16 MB compared with the earlier build. The build added 623 B of minified JS, no CSS and 242 B total at gzip level 6, bringing JS and CSS across entry points to 1,086,376 B compressed.

## One-thumb driving · 2026-12-25

The optional stick shares the wheel's update subscription and existing pointer handlers. It measures the control once per gesture, with no new frame loop. On the production build, minified JavaScript grew by 2,079 B and CSS by 984 B. Aggregate JS and CSS at gzip level 6 went from 1,086,376 B to 1,087,332 B, a 956 B increase.

The manual Integra capture measured eight emulated viewports with standard controls, then the same eight with larger controls and the pedals on the left. The narrowest stick was 94 CSS pixels and the narrowest pedal was 44 CSS pixels at 400 × 320. The 390 × 844 stick measured 148 pixels across in both layouts. At 844 × 390 the larger layout increased width from 155 to 196 pixels. These are hit target sizes. Actual grip comfort and touch latency need device testing.

## Reusing mesh templates · 2026-12-25

Compared the indexed builder at `e072e23` with a version that copies caller-supplied templates but consumes its own boxes, spans and triangles directly. Three fresh-process pairs used the same offline geometry fixture, alternating the build order. Each run retained 303,409,196 bytes of mesh attributes and indices and the same expanded geometry digest as above.

| Node construction in seconds | Earlier | Revised |
| --- | ---: | ---: |
| Pair 1 | 20.535 | 13.134 |
| Pair 2, reversed order | 14.065 | 14.955 |
| Pair 3 | 15.066 | 12.360 |
| Median | 15.066 | 13.134 |

The revised median was 12.8% lower, with one slower pair. Median peak process memory changed from 840 to 842 MB. A focused construction check with 2,048 boxes and 256 spans per batch used four warmup pairs, then 15 alternating pairs in each of three runs. The median of the run medians fell from 82.11 to 61.00 ms. All index, position, normal and paint bytes matched for those batches.

After three Port Alder visits, Chromium backing storage on return was unchanged at 444.24 MB in the vehicle studio, 438.97 MB in the Skyhawk hangar and 434.94 MB in the jet hangar. The production build added 31 B of minified JavaScript and 6 B at gzip level 6. Total compressed JS and CSS reached 1,087,338 B.

## First-frame feedback · 2026-12-25

Each simulator yielded one frame for the loading message on its first visit. None of the six subsequent entries needed that extra frame. The city still builds synchronously. In the concurrent software test run, with draw submission counted and rasterization suppressed, first entries took 47.7–55.4 seconds and later entries took 179–692 ms. These figures include contention from other builds and browser checks on the four-core runner. They do not establish a speedup or a mobile load time.

| After three trips at 390 × 844 | Backing storage | Listeners on first and third returns | Unique GLB requests per page |
| --- | ---: | ---: | ---: |
| Vehicle studio | 444.24 MB | 342 | 2 |
| Skyhawk hangar | 438.97 MB | 368 | 2 |
| Jet hangar | 434.94 MB | 335 | 2 |

All three retained a single live scene canvas. The listener for city failure adds one per page. No trip downloaded the same model twice. Minified JavaScript grew by 1,302 B and CSS by 1,218 B. Total JS and CSS compressed separately at gzip level 6 rose by 854 B to 1,088,192 B.

The single-density graphics restoration check reproduced a difference of at most two color levels in nine pixels around the 43-pixel SVG attitude gauge. Its position and markup were unchanged. Both the initial image and the restored image matched their counterpart from `e26286f`. At double density the unpowered Skyhawk and parked car matched before and after restoration, including their controls.

## Skyhawk map visibility · 2026-12-25

Measured the visible chart height in CSS pixels between the sticky map header and the panel's lower edge at the initial scroll position. The first pass used the previous layout with the new pause label. The final layout showed the whole chart at all 16 emulated sizes. The ten software WebGL layouts also checked the first and last parts of the destination list.

| Viewport | Earlier visible height | Revised visible height |
| --- | ---: | ---: |
| 320 × 480 | 123 | 260 |
| 400 × 320 | 71 | 168 |
| 568 × 320 | 71 | 168 |
| 768 × 360 | 0 | 208 |
| 844 × 390 | 8 | 238 |
| 390 × 844 | 200 | 260 |
| 768 × 1024 | 260 | 260 |

Minified JS grew by 604 B and CSS by 146 B. Aggregate JS and CSS at gzip level 6 increased by 310 B to 1,088,502 B. Two builds differed only in the order of the companions and studioGrid stylesheet links on the aircraft page. The flight deck, expanded map and settings screenshots matched byte for byte with either order at all ten sizes. This separate CSS comparison suppressed rasterization of the 3D scene.

## Manual jet engine starts · 2026-12-25

The runway prompt reads the same engine state as the flight instruments. It uses the existing cockpit refresh and adds no new timers or scene resources. Minified JS grew by 1,135 B and CSS was unchanged. Aggregate JS and CSS compressed separately at gzip level 6 reached 1,088,957 B, an increase of 455 B.

In 57 emulated layouts the smallest start button measured 77 × 30 CSS pixels. For the input run, Chromium advanced the jet in 100 ms animation frames with the usual physics substeps. Both fans read 0% after one simulated second, 3% at three seconds and 21% by 17 seconds. The separate parked screenshots included full software WebGL rendering. The timed input run suppressed rasterization and cannot measure display frame rate.

## Skyhawk landing practice · 2026-12-25

The approach changes the initial flight state. It needs no second flight loop, extra assets or runway geometry. Minified JS grew by 1,106 B and CSS by 702 B. After compressing each JS and CSS file at gzip level 6, the total rose by 545 B to 1,089,502 B.

The flight regression starts at 65 kt with 20° flaps. It closes the throttle and pulls 65% stick at 10 ft, then releases the stick and applies full wheel braking on contact. These rates describe integration steps in the model. They do not measure display frame rate.

| Steps/s | Threshold height (ft) | Touchdown after threshold (m) | Lateral offset (m) | Sink (ft/min) | Rollout (m) |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 90 | 53.05 | 341.77 | 0.96 | 174 | 128.31 |
| 120 | 53.08 | 341.58 | 0.94 | 174 | 128.42 |
| 144 | 53.08 | 341.37 | 0.93 | 175 | 128.55 |

With trim at +1.25°, the label used to wrap at 400 × 320. A shorter visible label increased the flight view from 133 to 147 CSS pixels. The map showed the full 168 px chart there and 260 px at 320 × 480. In the 14-size approach check the smallest visible chart was 152 px at 352 px screen height.

## Two-finger driving · 2026-12-25

Before the fix at 390 × 844, a steady 60% gas pedal became 0% when the steering thumb landed. Moving the stick forward then changed the request to 67% with the pedal finger stationary. After the fix the same pedal held 60% in both touch orders. All 16 standard and swapped layouts preserved the measured 60–61% pedal input during a forward turn. On the smallest landscape view the two new labels fit inside the 94 px stick.

The change tracks the active pointer only on input. Sharing the stick lock in the existing snapshot needs no new frame listener. Minified JS grew by 510 B, CSS by 58 B and aggregate JS and CSS at gzip level 6 by 173 B to 1,089,675 B. The touch tests measure input values and layout. They cannot establish physical touch latency.

## Adaptive city resolution · 2026-12-25

At 390 × 844 CSS pixels and emulated device scale 2, Performance reduced each city drawing buffer by 75% in area. The three HTML control decks kept the same dimensions. Four controlled steps produced four width changes per canvas. Each scene reduced density from 2× to 1.5× and then 1× on repeated 45 ms frame intervals and returned through 1.5× to 2× on repeated 16 ms intervals. These inputs verify the policy independently of the host GPU.

| City view | High | Intermediate | Performance |
| --- | ---: | ---: | ---: |
| Drive | 780 × 1458 | 585 × 1093 | 390 × 729 |
| Skyhawk | 780 × 1026 | 585 × 769 | 390 × 513 |
| Jet | 780 × 1308 | 585 × 981 | 390 × 654 |

On this host, Chromium software WebGL took a median 8,329 ms at High and 5,071 ms at Performance for a Drive frame including synchronous one-pixel readback, a 39% reduction. Samples ranged from 6,829 to 9,234 ms and 3,482 to 7,132 ms respectively. Four batches ran in High, Performance, Performance, High order with one warmup then three timed frames per batch. These slow and variable software timings include GPU synchronization. Actual mobile frame rates remain unmeasured.

The minified build contains 2,860,738 B of JS (+1,768) and 142,413 B of CSS (+468). The aggregate with each file gzip compressed at level 6 is 1,090,402 B (+727).

## Progressive clutch · 2026-12-25

The 60 Hz drivetrain check held 60% throttle with the clutch down for three seconds, then measured first gear after 36 frames at each of five pressures. All five cars delivered zero torque with the clutch fully pressed. The Integra transferred 14.4 of 156 N·m at 75% pressure and 78 of 156 N·m at 50%. Half-pressure speed ranged from 1.23 m/s in the Miata to 1.95 m/s in the Carrera.

An immediate full release in the Integra had dropped the engine from 2,572 to 312 rpm on frame 14. Preventing full lock below rolling speed changed that pair to 2,573 and 2,406 rpm. In Chromium at 390 × 844, a 44 px upward slide during a turn produced 0.50 coupling, 77.6 N·m at the clutch output and 0.93 m/s after 450 ms of simulated travel.

The production scripts total 2,861,806 B (+1,068), CSS stayed at 142,413 B and aggregate individually compressed JS and CSS reached 1,090,804 B (+402 at gzip level 6). The new input uses the existing drivetrain updates and HUD cadence.

## Screen cutouts · 2026-12-25

Before the fix, 200 control or dialog bounds crossed simulated insets across 72 layout states. This counts repeat appearances of the same control. The three simulators accounted for 60, 42 and 98 instances respectively. At 844 × 390 the jet's yoke, brake and rudder extended 38 px into side insets and the restore button extended 33 px into the right inset. At 390 × 844 the driving dialog started 13 px above the usable area.

The first correction removed the inset violations but crowded the navigation. At 812 × 375 the Jet tab overlapped Mute or Guide by 21 px. Selecting the header layout by container width cleared the overlap. The header sweep covers 80 combinations of route and viewport. CSS handles the change without a new per-frame layout read. The build contains 2,861,848 B of JS (+42), 142,770 B of CSS (+357) and 1,090,940 B of individually compressed JS and CSS (+136 at gzip level 6).

## Returning to a painted car · 2026-12-25

The previous return link saved an empty finish on the Miata immediately after a flight page visit. Chromium now retained the Cobalt finish 1f467f in both Drive and the studio. The WebGL test detected the selected linear color in the returned city and studio and the factory color c32132 on a fresh stock link. Ten captures cover the two appearances. The finish is resolved at selection rather than on each render or delayed city checkout.

JS totaled 2,861,974 B (+126). CSS stayed at 142,770 B. Individually compressed JS and CSS reached 1,090,990 B (+50 at gzip level 6).

## Vehicle instruments · 2026-12-25

Before paging, 24 of the 54 Miata studio layouts showed a fragment of a reading. Only 6 of 36 px of Torque were visible at 320 × 480 in automatic mode. The same sweep now has zero partial fields. Both cars and the Integra in Drive passed 162 checks across 27 viewport sizes and two transmissions. A first version crowded the Integra controls by 20 px at 400 × 320 and 420 × 320. The final camera row clears the shifter at those sizes.

The button reads list dimensions only on activation. CSS handles resizing and scroll snapping. This build contains 2,862,603 B of JS (+629), 144,986 B of CSS (+2,216) and 1,091,519 B of individually compressed JS and CSS (+529 at gzip level 6).

## Preserving active simulator sessions · 2026-12-25

The earlier header replaced all three documents when their current tab was tapped. A simulated full screen denial produced an unhandled rejection on each page. In the new build, all 18 simulator and viewport combinations retained the same controls and URL through tab taps, both denied transitions and successful retries. The original warning covered the toolbar at 320 × 568. The inline label stays within the existing button and no longer needs a timer.

JS totaled 2,863,226 B (+623), CSS 145,167 B (+181) and individually compressed JS and CSS 1,091,784 B (+265 at gzip level 6).

## Braking when the driver switches windows · 2026-12-25

After a simulated blur, the old Integra released the brake at idle and reached 1.14 m/s in 100 steps of 50 ms. After the fix, switching Chromium tabs kept the same idling car at 0 m/s and 100% brake through the 100 steps and eight viewport changes. Braking from 6.67 m/s forward and 5.23 m/s in reverse brought it to rest within 50 steps in both cases. The reverse run started with a 50% touch throttle latch. The driver had to touch the pedal again for power.

The listeners run on focus and page events. The existing brake hold handles the input loop. JS totaled 2,863,593 B (+367) and CSS stayed at 145,167 B. Individually compressed JS and CSS reached 1,091,931 B (+147 at gzip level 6).

## Keeping aircraft in position during interruptions · 2026-12-25

In 30 simulated 100 ms steps with a different tab focused, the old manual approaches lost 16 ft in the Skyhawk and 35 ft in the jet. The same test held 125 ft at 65 kt and 450 ft at 136 kt through the first return frame. The guided jet held 451 ft at 136 kt. Five interruptions including the map and an intentional jet pause produced no WebGL clears while away. Chromium emulation cannot establish battery savings or behavior during OS suspension.

The production build totaled 2,863,434 B JS (−159) and 145,167 B CSS (unchanged). Individual gzip level 6 totals reached 1,091,961 B (+30).

## Adjustable reach for steering and pedals · 2026-12-25

At the maximum requested distance, 336 touch layouts covered 28 sizes, left and right pedals, both control sizes, manual and automatic Integra and automatic Sierra. Minimum individual pedal width was 44 CSS pixels. The standard manual Integra gained 12 px on each side at 320 × 480 and 320 × 568, 47 px at 390 × 844 and 568 × 320, and 64 px at 844 × 390, tablet and desktop. At 400 × 320 it used no extra space. Steering and throttle held together at 60–61% pedal pressure in ten emulated views.

The layout uses CSS without a resize listener or frame polling. The build measured 2,864,029 B JS (+595), 146,048 B CSS (+881) and 1,092,324 B individually gzipped at level 6 (+363).

## Keeping flight controls in view · 2026-12-25

With menus hidden and flight controls visible, both aircraft gained 44 CSS pixels of scene height on compact phones, 56 px at 390 × 844 and 768 × 1024, and 66 px at 1366 × 768. At 568 × 320 the Skyhawk went from 147 to 191 px and the jet went from 180 to 224 px. Yoke elements retained their identity across all sixteen round trips. Simultaneous yoke and rudder input passed on both aircraft at 320 × 480 and 844 × 390, the latter with simulated safe areas.

The build totaled 2,864,792 B JS (+763) and 146,341 B CSS (+293). Individually gzipped JS and CSS measured 1,092,702 B (+378 at level 6).

## Fewer redraws behind flight dialogs · 2026-12-25

At 390 × 844 with a 2× emulated display, 60 animation callbacks spaced 1/60 s apart produced four scene draws under settings on both aircraft, down from 60. Skyhawk WebGL draw calls fell from 81,399 to 5,426 (93.3%). Jet calls fell from 18,345 to 1,231 (93.3%). The Skyhawk map and jet guide each drew four frames per 60 callbacks. Active views drew all three frames after each close, and the manually paused jet drew all four camera frames. Quality changes and all twelve resizes drew on the next callback.

Chromium counted attempted WebGL submissions without rasterizing the timed sequences. The screenshots use separate software WebGL draws. These counts do not estimate hardware frame rates or battery life. JS increased 346 B to 2,865,138 B and CSS stayed at 146,341 B. Individually gzipped JS and CSS measured 1,092,815 B (+113 at level 6).

## Independent tilt calibration in both aircraft · 2026-12-25

At 40° full roll and 20° full pitch, the simulated flight device showed 50% on each meter for relative angles of 20° and 10°. Centering one axis preserved the other at 50%. Both aircraft passed at six viewport sizes each, including 320 × 568 and 568 × 320. Each of the three centering buttons measured at least 44 × 44 CSS pixels. The same browser restored the two angles on the jet and retained the independent driving default.

The existing motion event listener handles both settings. JS measured 2,865,978 B (+840), CSS 146,612 B (+271) and individual gzip level 6 totals 1,093,067 B (+252). Real device latency, sensor jitter and grip comfort need hardware testing.

## Fewer redraws while parked · 2026-12-25

At 390 × 844, the parked car under a map or settings still reported 60 drivetrain updates over 60 callbacks. Each view drew four times, down from 60. WebGL submissions fell from 38,969 to 2,596 for the map and from 38,138 to 2,542 for settings. From the driver’s seat including mirrors, the map went from 46,029 to 3,565 and settings from 44,465 to 3,973. Traffic and mirror contents can vary between runs. All 80 acceleration frames, all three initial braking frames and all six first frames after resizing drew as expected. The browser probe counts submissions without rasterization. Screenshots use separate software WebGL draws.

JS measured 2,866,187 B (+209), CSS stayed at 146,612 B and the individual gzip level 6 total was 1,093,115 B (+48).

## Building painted blocks from a shared box · 2026-12-25

Three fresh Node processes per build constructed Port Alder in alternating pairs on a shared host. The previous CPU times were 29.295, 29.844 and 29.307 s. With the shared box they were 25.230, 24.678 and 36.623 s. The median fell 13.9% from 29.307 to 25.230 s with one slower run. Median peak RSS was 871 and 875 MB respectively. Concurrent browser and test jobs made wall times highly variable. All runs produced 1,328 geometries, 7,577,050 vertices, 3,825,015 triangles and 303,409,196 B of unique buffers. The expanded position, normal and color checksums matched.

In three batches of 15 alternating pairs after four warmups per batch, a separate model with 2,048 boxes and 256 spans took a median of the batch medians of 59.876 ms CPU before and 26.815 ms after. Indices and vertex attributes matched in every pair. Chromium retained 438.98 MB of backing storage after each of two Skyhawk visits, with one canvas and two model requests in total. These are emulated checks. The build measured 2,866,481 B JS (+294), 146,612 B CSS (unchanged) and 1,093,215 B individually gzipped (+100 at level 6).

## Progressive pedals in the engineering panel · 2026-12-25

The previous studio panel reported 100% brake at both 25% and 75% of usable travel. A separate mouse release cut the active touch to 0%. The replacement reported 25%, 75% and 75% for that sequence in six Chromium layouts and in Drive. ArrowUp applied 5% for the duration of the press. Applying the brake while touching the throttle cancelled power. The controls released on closure, cancellation and focus loss. These checks use the actual drivetrain with stepped animation frames and emulated touch events.

Removing the hidden input ranges and their separate mouse, touch and pointer listeners reduced built JS by 3,755 B to 2,862,726 B. CSS grew 86 B to 146,698 B. Individually gzipped JS and CSS measured 1,092,897 B (−318 at level 6).

## Hiding vehicle tools during a drive · 2026-12-25

Hiding the toolbar previously removed the driving controls and reset steering and throttle at every one of eight reference sizes. Show tools also overlapped the map by 8 vertical CSS pixels at 400 × 320, 568 × 320 and 844 × 390. The revised button cleared the map across 29 touch layouts. Chromium retained the same wheel element while holding 60% gas and reversing the steering direction. Separate passes held 75% brake across both toolbar changes. A mouse-only desktop check also kept the gear selector and signals available.

JS measured 2,862,707 B (−19), CSS 146,803 B (+105) and individual gzip level 6 totals 1,092,917 B (+20).

## Studio inspection with the drawer open · 2026-12-25

With the drawer open, 10 of 14 Chromium layouts obscured the center of the vehicle. All 14 now had zero drawer overlap and a clear center, including six simulated safe areas. At 320 × 480 the visible canvas measured 320 × 192. At 400 × 320 it measured 400 × 98. At 568 × 320 it measured 260 × 276, or 172 × 255 with 44 px side insets and a 21 px bottom inset. Brake and throttle faces previously extended 8.7–8.9 px beyond the housing at full travel. Across six sizes they now finished 5.1–7.3 px inside with 15.1–17.3 px to the readout.

Built JS stayed at 2,862,707 B. CSS measured 148,067 B (+1,264). Individual gzip level 6 totals were 1,093,199 B (+282).

## Keeping the car above the touch controls · 2026-12-25

Using the same projected low point on the Integra bumper in Chromium, the previous gaps to the touch controls were −28, −29, −1 and −30 CSS pixels at 320 × 480, 400 × 320, 320 × 568 and 568 × 320. The new gaps were 26, 12, 31 and 16 px. The large left-pedal layout in manual gave 23, 12, 29 and 14 px. At 844 × 390, 390 × 844, 768 × 1024 and 1366 × 768 the projection was unchanged. Thirty steady frames made zero wheel bounds queries. Unit checks projected both sides of all 12 vehicle profiles in six layouts.

Built JS measured 2,863,942 B (+1,235). CSS stayed at 148,067 B. Individual gzip level 6 totals reached 1,093,646 B (+447).

## Brake protection for the mobile engineering panel · 2026-12-25

Chromium accelerated the Integra to 6.67 m/s with the W key. Across the next 50 stepped 50 ms frames the open drawer previously let it accelerate to 18.34 m/s, with 100% throttle requested and 204,876 CSS square pixels of overlap at 390 × 844. With the panel brake it reached zero speed, zero requested throttle and 100% brake. The model and drawer cleared one another in all eight rendered touch sizes. The brake stopped a latched reverse from 3.83 m/s and applied again after releasing a panel pedal. The previous 14 studio cases still had zero overlap. These tests use software WebGL and emulated touch.

Built JS measured 2,864,669 B (+727), CSS 148,586 B (+519) and individual gzip level 6 totals 1,094,064 B (+418).

## Independent rudder and yoke on the taxiway · 2026-12-25

With a starting speed of 4 m/s, 80% right bank input and a centered rudder held for two seconds at 90 Hz, the Skyhawk previously steered 12.93° and changed heading 53.94°. The jet steered 22.18° and changed heading 8.74°. Both now measure 0° for steering and heading while retaining more than 79% aileron. Both still respond to a slide or a release.

The touch checks held the roll marker at 71–79% across the yoke and swept the rudder from −100% to +100% in eight sizes per aircraft. These are Chromium emulations. Built JS measured 2,865,471 B (+802). CSS stayed at 148,586 B. Individual gzip level 6 totals reached 1,094,290 B (+226).

## Smaller lighting and paint buffers for Port Alder · 2026-12-25

Three alternating fresh-process pairs of `npm run bench:geometry` on the shared host retained 1,328 geometries, 7,577,050 vertices and 3,825,015 triangles. Unique attribute and index storage fell from 303,409,196 to 216,447,590 B (−86,961,606 B, 28.7%). The median CPU cost rose from 25.540 to 26.077 s. Median peak RSS was 873 and 887 MB. The conversion alone took 697 ms of CPU in a separate run. These are construction measurements, with other jobs active on the host.

A direct before and after comparison on the same seeded world preserved all position and index objects. Across 22,706,256 normal components and 20,774,547 color components converted, the largest absolute errors were 0.00001526 and 0.00000761. Across 3,138,960 pixels in eight paired street views, 241 differed in any channel and 27 differed by more than two levels. The largest difference was 178 levels. The outliers occurred in two small patches at 320 × 568 and 768 × 1024. Six views differed by at most one level per channel. Mean absolute error over RGB channels was 0.000532 on a 0–255 scale. These software WebGL captures include moving objects and do not isolate shader effects.

The third return from Port Alder to each studio or hangar in Chromium at 390 × 844 measured the following backing storage compared with the prior indexed reference. One canvas and two model requests remained per page. The measurement covers browser backing storage and excludes driver and GPU memory. Draw submissions were counted without rasterization during the cycling test.

| Simulator | Indexed reference | Compact shading |
| --- | ---: | ---: |
| Vehicle | 444.24 MB | 357.29 MB |
| Skyhawk | 438.97 MB | 352.03 MB |
| Jet | 434.94 MB | 348.00 MB |

Built JS measured 2,866,026 B (+555). CSS stayed at 148,586 B. Individual gzip level 6 totals reached 1,094,506 B (+216).

## Fine power and trim on short flight sliders · 2026-12-25

In Chromium at 400 × 320, touching the middle of the 78 px Skyhawk throttle at idle set it to 50%. Moving 24 px right gave 87% and moving back 12 px gave 68%. With fine adjustment, contact preserved idle, the same motion gave 10% and then 5%, and a drag to 48 px gave 20%. That sequence passed with the yoke held in both aircraft at eight sizes each. A second grip kept 20% until movement. Two simultaneous drags varied mixture from 100 to 90 to 80% and trim from 0 to 1.25 to 1.5°. These are emulated inputs.

Built JS measured 2,867,510 B (+1,484), CSS 149,024 B (+438) and individual gzip level 6 totals 1,095,229 B (+723).

## Seven steady jet readings on short screens · 2026-12-25

Before the change, 28 of 69 emulated layouts hid readings or exceeded the visible width. The 320 px strip hid bank and fuel. At 400 × 320 the shortest strip overflowed by 7 px at rest and 122 px with long readings. A column moved up to 115 px. The new grid had no such failures and zero measured horizontal movement. Heights stayed at 43 px on 320 × 480 and 25 px on 400 × 320.

Built JS remained 2,867,510 B. CSS was 149,058 B (+34) and individual gzip level 6 totals were 1,095,251 B (+22).

## Pinch to zoom from the driver and pilot seats · 2026-12-25

On the previous build, spreading two fingers from 50 to 90 CSS pixels left the driver’s vertical field at 84° and changed the view direction by about 4.5°. The shared gesture changed it to 46.67° in portrait and from 72° to 40° in landscape. Both aircraft changed from 72° to 40°. The direction vector changed by less than 0.001 in all 12 browser checks. The driver now refreshes the projection when field or clipping changes.

Built JS was 2,868,178 B (+668), CSS 149,058 B (unchanged) and individual gzip level 6 totals 1,095,504 B (+253).

## A clear view of the parked Skyhawk · 2026-12-25

Before the adjustment, 61 of 114 emulated Orbit and Side frames had less than four pixels of clearance. At 320 × 480 the upper edge of the default orbit overlapped the toolbar by 20 px. At 400 × 320 the wheels extended 9 px under the camera row. The new projection passed all 114 checks with 6 px above and 5 px below in both cases. It kept the normal scale at 390 × 844 and 1366 × 768. With the observer settled, 30 animation steps produced no further toolbar measurements.

Built JS was 2,869,593 B (+1,415), CSS 149,058 B (unchanged) and individual gzip level 6 totals 1,096,053 B (+549).

## Engine readings on small flight decks · 2026-12-25

In Chromium emulation, 57 of 70 Skyhawk layouts and 24 of 70 jet hangars had missing or clipped readings. The new decks passed all 140 checks, including 2700 RPM, 53.0 GAL, 15.8 GPH, 101.5% core speed and 3220 kg/h fuel flow. The Skyhawk deck stayed 237 px high at 320 × 480 and 129 px at 400 × 320. The jet hangar deck grew from 50 to 84 px at 568 × 320 to show both fan dials and all eight other readings.

Built JS stayed at 2,869,593 B. CSS was 149,768 B (+710) and individual gzip level 6 totals 1,096,153 B (+100).

## Pause and resume a Skyhawk flight · 2026-12-25

Chromium recorded 3,596 WebGL draw calls in three active approach frames, then zero draws over 60 stationary paused steps. Switching to the cockpit drew one new frame and looking down at the instruments drew one more. The test counts submissions with controlled frame intervals. A separate pass renders the paused approach on the software GPU at eight sizes.

Built JS was 2,870,336 B (+743), CSS 149,953 B (+185) and individual gzip level 6 totals 1,096,498 B (+345).

## Release accelerator input when switching the engine off · 2026-12-25

On the preceding production build a latched 50% pedal still indicated 50% after Stop engine. The engine target was zero. Tapping at the same pressure left the engine off. Moving a finger already in contact from 75% to 25% restarted the engine. In the new build the indicator and target both reset to zero, moving the original finger had no effect and a fresh 50% touch restarted the engine at all eight test sizes.

Built JS was 2,871,014 B (+678), CSS 149,953 B (unchanged) and individual gzip level 6 totals 1,096,746 B (+248).

## Keep flight commands out of focused sliders · 2026-12-25

On the old jet build, Arrow Up left the focused thrust at 31%. With the volume slider focused during a guided departure, it left volume at 68% and disconnected auto flight. The new build stepped thrust to 32% and volume to 69% with guidance still engaged. The Skyhawk retained 1% power and mixture steps and 0.25° trim steps. The browser also verified normal manual takeover after leaving the volume slider.

Built JS was 2,870,903 B (−111), CSS 149,953 B (unchanged) and individual gzip level 6 totals 1,096,745 B (−1).

## Keep the jet’s flight settings steady while paused · 2026-12-25

On the previous runway build, tapping Park and the thrust slider while paused released the brake and raised power to 74%. F moved the flaps from 5° to 10°. On a paused final, B disconnected guidance. Repeating these steps left the brake engaged, power at zero, flaps at 5° and automatic guidance engaged. An additional keyboard test confirmed Space pauses flight immediately after Take controls.

Built JS was 2,871,194 B (+291), CSS 150,136 B (+183) and individual gzip level 6 totals 1,096,907 B (+162).

## Adjust the jet yoke and rudder’s distance from the edges · 2026-12-25

With a requested 64 px inset, the full panel allowed 38 px per side at 568 × 320 in the large cockpit layout. At 400 × 320 it retained the original edge positions to protect the camera buttons. The 390 geometry checks reported a minimum 6 px clearance next to a camera selector. These bounds check control access only. The 400 × 320 screenshot also exposed the limited visible runway in this layout.

Built JS was 2,872,436 B (+1,242), CSS 150,136 B (unchanged) and individual gzip level 6 totals 1,097,333 B (+426).

## Frame the parked jet between hangar controls · 2026-12-25

The jet missed the 4 px minimum clearance in 15 of 65 tested layouts. The 400 × 320 view placed the fin 9 px into the actions and nose tire 5 px under the camera bar. The new framing leaves 5 px on both sides of that 55 px opening. All 65 jet and 114 Skyhawk layouts passed. Neither aircraft needed a toolbar measurement during 30 unchanged frames. These figures describe the parked aircraft only.

Built JS was 2,872,769 B (+333), CSS 150,136 B (unchanged) and individual gzip level 6 totals 1,097,502 B (+169).

## Let the paused jet rest between camera changes · 2026-12-25

On the runway the paused jet submitted 28,385 WebGL draw calls over 60 idle frames. With redraws tied to scene changes it submitted zero. Zoom, cockpit, panel, side glance, cabin, seat 24A, Look in and Chase each produced one frame and then went quiet. All eight resizes rendered once. Both the time of day and weather changes woke the scene and settled. Resume drew three frames out of three. The probe counts calls using a synthetic clock and skips rasterization outside captured frames. It measures neither device frame rate nor battery savings.

Built JS was 2,873,132 B (+363), CSS 150,136 B (unchanged) and individual gzip level 6 totals 1,097,703 B (+201).

## Keep the runway clear and group both aircraft together · 2026-12-25

In touch Chromium at 400 × 320, the jet canvas grew from 400 × 162 to 400 × 320 and the Skyhawk canvas from 400 × 147 to 400 × 320. With enlarged, swapped controls, the unobstructed portion of the screen rose from 14.4% to 72.1% on the jet and 21.7% to 69.4% on the Skyhawk. At 320 × 480 it rose from 23.2% to 77.8% and from 20.5% to 76.9% respectively. The check samples the usable display every four CSS pixels, counting instrument and control rectangles as fully opaque. These percentages include cockpit geometry. Across 260 checks no overlay covered the central half of the screen between 28% and 60% of screen height.

Built JS was 2,882,090 B (+8,958), CSS 159,213 B (+9,077) and individual gzip level 6 totals 1,102,506 B (+4,803). A larger canvas can increase GPU load. Device frame rate and touch comfort still need hardware testing.

## Make the road visible with the driving controls active · 2026-12-25

At 400 × 320, the driving scene grew from 400 × 225 to 400 × 320. The unobstructed portion increased from 29.8% to 67.7% with the automatic transmission and from 28.1% to 65.8% with the manual. At 320 × 480 the equivalent figures were 42.9% to 68% and 43.9% to 68.7%. Touch Chromium sampled the available display every four CSS pixels. Across 37 size and inset combinations per transmission, the minimum clear area was 65%. With manual shifting and directions to Glasshouse, 58.6% of the 400 × 320 display remained clear and no control reached the central road.

Built JS was 2,883,449 B (+1,359), CSS 162,764 B (+3,551) and individual gzip level 6 totals 1,103,588 B (+1,082). The larger scene still needs testing on mobile GPUs.

## Offer an unobstructed forward camera · 2026-12-25

Both aircraft retain a single camera and render pass when switching to Nose. The 260 touch layout checks retained a clear central view. At 400 × 320 with larger controls and swapped hands the jet retained 72.1% and the Skyhawk 69.4% of the available screen. This time the forward view also clears the cockpit, window frames and propeller. The 16 captured frames used Chromium software graphics.

Built JS was 2,883,815 B (+366), CSS 162,764 B (unchanged) and individual gzip level 6 totals 1,103,727 B (+139).

## Change flaps and pitch trim without covering the approach · 2026-12-25

The 400 × 320 checks with enlarged, swapped controls left 71.7% of the jet screen and 69.1% of the Skyhawk screen clear with the strip closed. Opening the controls left 61.6% and 60% respectively, with no controls on the measured central horizon. The check covered two aircraft, two control configurations and 65 sizes and safe-area combinations in each state.

Built JS was 2,884,890 B (+1,075), CSS 163,798 B (+1,034) and individual gzip level 6 totals 1,104,365 B (+638).

## Hold the simulation while choosing an aircraft · 2026-12-25

The active flight uses its existing covered-scene render limit while the selector is open. Browser probes saw no change to flight readings through nine controlled frames during the climb and approach. With reverse selected, the selector produced zero speed, zero throttle and 100% brake demand. Closing it with Escape released the brake without restoring the previous throttle.

Built JS was 2,885,266 B (+376), CSS 163,798 B (unchanged) and individual gzip level 6 totals 1,104,524 B (+159).

## Land and park the Skyhawk from the compact view · 2026-12-25

Landing cues reuse the existing instrument updates and controls. Built JS was 2,885,880 B (+614), CSS 163,798 B (unchanged) and individual gzip level 6 totals 1,104,755 B (+231). The 400 × 320 touch run started at 65 kt and 127 ft. The flare image shows 64 kt at 10 ft. The model measured 151 ft/min on contact.

## Show the two aircraft together in one chooser · 2026-12-25

The chooser loads 13,926 B for the Skyhawk and 14,440 B for the 738, both 480 × 240 WebP. Browser tests observed zero preview requests before the first open, two on first open and none on reopening in each simulator. The chooser uses no additional live WebGL scene.

Built JS was 2,886,155 B (+275), CSS 164,532 B (+734) and individual gzip level 6 totals 1,105,028 B (+273). The separate 28,366 B of WebP files are excluded from those totals.

## Show all four approach lights on short screens · 2026-12-25

At 763 m from the lamps, Chromium with software WebGL recognized 0 of 36 complete signal groups in daylight and 17 of 36 at night on the earlier shader. The updated shader passed 36 of 36 in each condition. Each condition covers two runway ends, three approach angles and six size and pixel ratio combinations. The isolated runway lights and housings still use two draw calls. The real 400 × 320 daytime approach differed only within a 17 × 4 px rectangle at the PAPI.

Built JS was 2,886,671 B (+516), CSS 164,532 B (unchanged) and individual gzip level 6 totals 1,105,236 B (+208).

## Start both aircraft over Port Alder from the city · 2026-12-25

The direct city entry reuses the same jet session and city construction path, skipping the hangar selection. The measured city flight in Chromium showed 188 kt and 1,575 ft after the initial frames. On 400 × 320 with enlarged, swapped controls the UI left 70.6% of the jet view and 68.2% of the Skyhawk view clear. That screen-area measure excludes the controls and does not check occlusion of model parts.

Built JS was 2,886,693 B (+22), CSS 164,532 B (unchanged) and individual gzip level 6 totals 1,105,242 B (+6).

## Brake the jet from the compact controls · 2026-12-25

At 400 × 320 the compact manual landing controls left 73.2% of the measured view clear. The touch run transferred control at 132 kt and 4 ft. Reverse was canceled at 55 kt. Both controls were reachable and clear of the horizon across eight sizes, including after the aircraft stopped.

Built JS was 2,887,327 B (+634), CSS 164,964 B (+432) and individual gzip level 6 totals 1,105,538 B (+296).

## Choose either aircraft from the driving map · 2026-12-25

The map shares the chooser module and existing preview files. The eight viewport tests verified two 44 px minimum map actions inside the scrollable panel. The second-tab test opened the jet with no opener reference and checked that the map in the original tab stayed open. Sustained rendering in two simultaneous sessions still needs testing on phones.

Built JS was 2,888,070 B (+743), CSS 165,167 B (+203) and individual gzip level 6 totals 1,105,903 B (+365).

## Keep the aircraft above the Chase controls · 2026-12-25

Chase shares the hangar projection adjustment and its resize observer. Layout measurement runs when the size or view changes. The 260 Chromium layout cases left the central horizon free of controls. With the larger, swapped pads the minimum clear share was 70.6% in the jet and 68.2% in the Skyhawk. This measures control coverage. The camera change moves the aircraft clear of those controls without reducing their size.

Built JS was 2,888,941 B (+871), CSS 165,167 B (unchanged) and individual gzip level 6 totals 1,106,144 B (+241).

## Hold the last flight frame under a dialog · 2026-12-25

At 390 × 844 and DPR 2, a controlled second of 60 callbacks used to submit four frames behind each stationary dialog. The Skyhawk submitted 5,410 WebGL draw calls behind settings or the map and 5,411 behind the aircraft chooser. The jet submitted 1,230 behind settings or the chooser and 1,235 behind the guide. All six cases fell to zero submissions. Both aircraft drew once on each quality change or resize, then resumed on all three active frames. A night transition under the map also settled to zero. These Chromium checks count WebGL calls with rasterization enabled for the captures. Phone frame rates and battery use remain unmeasured.

Built JS was 2,888,971 B (+30), CSS 165,167 B (unchanged) and individual gzip level 6 totals 1,106,150 B (+6).

## Keep the compact controls when hiding flight tools · 2026-12-25

At 400 × 320 with enlarged controls and the yoke on the opposite side, hiding tools previously reduced the jet canvas to 400 × 206 and the Skyhawk to 400 × 191. Both now retain 400 × 320. The area clear of UI rectangles changed from 47.6% to 72.6% for the jet and 56.1% to 71.0% for the Skyhawk. The control strip can stay mounted. Opening flaps and trim still leaves the center of the horizon free of controls.

Built JS was 2,889,187 B (+216), CSS 165,179 B (+12) and individual gzip level 6 totals 1,106,201 B (+51).

## Smaller regression builds and deterministic traffic timing · 2026-12-25

Across the same 67 TypeScript suites, generated tests and source maps fell from 234,976,179 B to 9,993,222 B (95.7% less). The shared chunks bring the file count from 134 to 382 during a run. The temporary directory was absent after both a passing and a failing run. This is a test build measurement. Shipped JavaScript, CSS, models and other assets matched the flight controls build byte for byte.

## Build Port Alder in stages on the first visit · 2026-12-25

In a fresh touch Chromium page per simulator at 390 × 844, the longest callback batch dropped by 89–90%. The probe steps the production animation queue with WebGL submissions counted and rasterization suppressed. The totals exclude waits between steps and do not measure elapsed time to first playable frame. Each row is one sample per version on the same host.

| Mode | Former longest ms | Staged longest ms | Staged batches | Former total ms | Staged total ms | Staged warm return ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Drive | 17,781 | 2,019 | 291 | 17,782 | 17,955 | 60 |
| Skyhawk | 20,422 | 2,246 | 291 | 20,422 | 16,028 | 29 |
| 738 | 17,181 | 1,638 | 263 | 17,181 | 15,756 | 42 |

The first draw was still the largest step in Drive and Skyhawk. In the jet it was the first airfield step. The first playable frame counted the same 1,068, 1,048 and 309 submissions respectively. The offline geometry fixture retained its triangle digest, 1,328 geometries, 3,825,015 triangles and 216,447,590 B of unique attribute and index storage. Peak RSS in two single runs was 879 MB before and 900 MB after. This does not establish a memory saving.

Built JS was 2,890,356 B (+1,169), CSS 165,179 B (unchanged), with a summed gzip level 6 size of 1,106,557 B (+356).

## Show Port Alder and a direct exit during construction · 2026-12-25

The sunset preview occupies 97,408 B and decodes at 1280 × 800. Chromium requested it when the first city visit started, with no image request in the studio or hangars before entry. The build measured 2,891,046 B of JS (+690), 165,567 B of CSS (+388) and 1,106,946 B for the sum of individually gzipped JS and CSS at level 6 (+389).

At 400 × 320 the first playable view used the whole screen. A sampled 71.7% was clear of the controls in the jet cockpit with the large swapped yoke, 69.1% in the Skyhawk with the same options, and 67.7% in the automatic road view. The preview itself fills the screen and has one 44 px high action. Both phases passed containment and hit testing at 16 sizes in three simulators, with the default layout and the expanded layout with simulated insets.

## Build consecutive painted boxes in a shared set of buffers · 2026-12-25

A count of the previous offline fixture found 65,023 painted boxes in 6,875 consecutive groups. The new path groups positive axis-aligned boxes. Three warmed batches of 15 alternating pairs of a 2,048-box, 256-span, 256-triangle model had median CPU times of 35.868, 33.240 and 33.543 ms before and 16.445, 14.644 and 12.398 ms after. Indices, positions, normals and colors matched for every pair.

Three alternating pairs of fresh Node processes per condition used the complete geometry benchmark. Each version retained 1,328 geometries, 7,577,050 vertices, 3,825,015 triangles, 216,447,590 B of unique buffers and the identical digest of expanded positions, normals and colors.

| Condition | Median CPU before → after | Median elapsed before → after | Median peak RSS before → after |
| --- | ---: | ---: | ---: |
| With concurrent browser work | 19,032 → 18,846 ms | 15,342 → 16,575 ms | 853 → 899 MB |
| Without browser work | 16,655 → 15,188 ms | 11,211 → 9,576 ms | 886 → 880 MB |

Isolated median elapsed construction time fell 14.6%. One isolated CPU sample rose slightly and the concurrent measurements varied. There is no demonstrated improvement to peak memory or to device frame rates. JS was 2,892,023 B (+977), CSS 165,567 B (unchanged) and the individual gzip level 6 total 1,107,319 B (+373).

Three jet entries in touch Chromium with rasterization suppressed retained one canvas, two traffic model requests, 399 listeners in the city and 348.02 MB of backing storage across visits. Collected JS heap was 101.73, 103.02 and 103.21 MB. This short test cannot establish long-session stability.

## Remember the runway camera across aircraft · 2026-12-25

With enlarged touch controls in the 400 × 320 Chromium viewport, manual Nose starts left 71.7% of the screen clear in the 738 and 69.1% in the Skyhawk. Both canvases filled the viewport and the center of the horizon was clear at all eight sizes per aircraft. The setting changes the existing camera at start and adds no render loop. Production JS was 2,892,662 B (+639), CSS 165,727 B (+160) and the sum of individual gzip level 6 sizes was 1,107,643 B (+324).

## Expand the 738 hangar on short phones · 2026-12-25

At 400 × 320 in touch Chromium the gap between the hangar actions and cameras grew from 55 to 141 CSS px. The projected height of the aircraft in Orbit grew from 44 to 109 px. Both measurements use points on the aircraft projected through the WebGL camera. The panel retains the thrust lever, switches and two N1 gauges at this width. At 320 × 480 the gap is 301 px. Reopening the gauges gives the same readings as before. Production JS was 2,892,918 B (+256), CSS 166,493 B (+766) and the sum of individual gzip level 6 sizes was 1,107,847 B (+204).

## Open up the Skyhawk hangar · 2026-12-25

At 400 × 320, the usable Skyhawk hangar height increased from 64 to 141 CSS pixels. The projected aircraft height in Orbit grew from 52 to 101 px. At 320 × 480 the gap increased from 79 to 265 px. With eight characters reserved for RPM, increasing the number from zero to 2700 moved the throttle 2.67 px in Chromium. Reserving nine character widths removed the shift on all compact sizes tested. Production JS was 2,893,352 B (+434), CSS 168,192 B (+1,699) and total individual gzip level 6 sizes were 1,108,221 B (+374).

## Keep thrust and cutaway controls in reach · 2026-12-25

At 400 × 320 the previous cutaway thrust input began at y = 375, below the screen. Reaching all controls required 85 px of panel scrolling. At 320 × 480 it required 51 px. All 67 sizes in the new Chromium sweep fit with no panel scroll. JS was 2,894,112 B (+760), CSS 169,457 B (+1,265) and individual gzip level 6 sizes summed to 1,108,664 B (+443).

## Restart the Skyhawk after mixture cutoff · 2026-12-25

The mixture command reuses the existing ignition button. It adds no new control row, model or render pass. Eight Chromium touch layouts kept the action visible, hittable and at least 32 CSS px high. JS was 2,894,390 B (+278), CSS 169,457 B (unchanged) and individual gzip level 6 sizes summed to 1,108,833 B (+169).

## Keep the Skyhawk and parking brake in view after resizing · 2026-12-25

At 581 CSS px tall the clear height between the two Skyhawk hangar toolbars increased from 45 to 269 px at width 320, 58 to 332 px at 710 and 49 to 343 px at 761. The respective projected aircraft heights in Orbit grew from 34 to 93, 46 to 194 and 38 to 206 px. At 960 × 581 the expanded panel previously needed 15 px of scrolling with standard controls and 29 px with large controls. Both now fit without scrolling. JS was unchanged at 2,894,390 B. CSS measured 170,213 B (+756) and the sum of individual gzip level 6 sizes was 1,108,948 B (+115).

## Keep city loading interruptible inside downtown blocks and the estate · 2026-12-25

Two sets of three alternating pairs ran in fresh Chromium processes using real 2D canvases. These measurements exclude display intervals, asset transfers, GPU rendering and the final upload. The generator's longest uninterrupted step was smaller in five of six pairs. The median total work increased by 6.8% and four pairs took longer overall. The extra opportunities to handle cancellation are useful, but a reduction in elapsed load time remains unproven.

| Median over six runs per build | Before | After |
| --- | ---: | ---: |
| Longest step downtown | 540.3 ms | 494.9 ms |
| Longest step on the estate | 857.1 ms | 524.0 ms |
| Longest step anywhere | 870.5 ms | 642.0 ms |
| Time in all steps | 10,759.9 ms | 11,496.3 ms |
| Steps above 200 ms | 6 | 6.5 |
| Total generator steps | 2,489 | 2,791 |

In separate touch Chromium checks with concurrent jobs and draw submissions counted, the longest callback was 3,747 ms for Drive, 3,226 ms for the Skyhawk and 2,718 ms for the 738. A return to each scene needed one callback at 198, 52 and 46 ms respectively. This includes work outside the construction generator. The first render remains a source of stalls.

The geometry fixture retained 1,328 geometries, 7,577,050 vertices, 3,825,015 triangles, 216,447,590 B of unique buffers and the previous digest of expanded positions, normals and colors. Production JS was 2,894,583 B (+193), CSS 170,213 B (unchanged) and total individual gzip level 6 sizes were 1,109,022 B (+74).

## Write painted city parts directly into the finished mesh · 2026-12-25

Four alternating pairs of fresh Chromium runs used `scripts/bench-city-steps.py`. Total work fell in every pair and the median dropped 22.3%. The longest individual step improved in two pairs. Downtown still has large stalls. No display intervals, asset transfers, GPU uploads or first draw are included.

| Median of four runs per build | Before | After |
| --- | ---: | ---: |
| Total generator work | 12,173.4 ms | 9,455.4 ms |
| Longest step | 522.2 ms | 494.3 ms |
| Longest downtown step | 349.9 ms | 481.8 ms |
| Longest estate step | 414.4 ms | 323.5 ms |
| Steps over 200 ms | 7 | 5 |
| Steps | 2,791 | 2,791 |

A separate Node fixture combined 2,048 boxes, 256 spans, 256 triangles and 768 shared meshes. Median CPU times for three batches of 15 warmed pairs went from 32.30 to 26.27 ms, 20.35 to 12.40 ms and 17.42 to 12.50 ms. All positions, normals, colors and indices matched. The city fixture retained 1,328 geometries, 7,577,050 vertices, 3,825,015 triangles, 216,447,590 B of buffers and the digest of expanded attributes. Production JS was 2,894,897 B (+314), CSS 170,213 B (unchanged) and total individual gzip level 6 sizes were 1,109,218 B (+196).

## Keep Back active through the first city draw · 2026-12-25

In real-time Chromium on the test host, the earlier 738 dialog closed before the first city render. A touch at (32, 32) during that render hit the flight menu. The first revision held the dialog for one frame, but input could arrive later. A separate held-touch test reached Back on press and release, then clicked through. The final check requires all three events to reach Back.

The corrected real-time test at 400 × 320 captured the following input events in Chromium. It counts draw submissions and omits rasterization. Other test processes ran at the same time. Delays show that the page can still be busy for seconds. The test checks event delivery, and these timings cannot predict phone responsiveness.

| Visit | Time from first clear to end of draw task | Wait for pointer down | Click target |
| --- | ---: | ---: | --- |
| Drive | 6,399 ms | 7,360 ms | Back to studio |
| Skyhawk | 5,604 ms | 6,852 ms | Back to hangar |
| 738 | 3,958 ms | 7,379 ms | Back to hangar |
| 738 held for four frames | 3,899 ms | 7,544 ms | Back to hangar |

In a separate SwiftShader run with rasterization enabled on the 738, the old build dispatched the press and click outside Back. On the new build the initial draw task took 10,419 ms and the tap waited 26,518 ms to reach Back. All three events stayed inside the button. In the stepped cancellation checks, the single warm return callback took 114 ms in Drive, 73 ms in the Skyhawk and 39 ms in the 738.

The extra handoff skips one animation callback on first entry. Warm return took one callback for all three simulators. Production JS was 2,895,658 B (+761), CSS 170,213 B (unchanged) and total individual gzip level 6 sizes were 1,109,480 B (+262).

## Prepare Port Alder materials before the first draw · 2026-12-25

The 738 entered Port Alder at 400 × 320 from a fresh Chromium process per sample. Three pairs alternated the order of the previous build and the staged uploads on an otherwise idle host. The comparison measured the upload change before the final 16 ms input guard. Browser emulation counted draw submissions without rasterization. `python scripts/bench-first-view.py --port PORT --compare PREVIOUS --runs 3` uses native frame intervals. The first view includes the last build callback and ends when controls are available.

| Median | Previous | Staged |
| --- | ---: | ---: |
| Whole entry | 14,126 ms | 13,298 ms |
| First view elapsed | 3,647 ms | 3,906 ms |
| First view callback work | 1,984 ms | 2,220 ms |
| Longest first view callback | 1,946 ms | 608 ms |
| Time after first clear in the draw task | 2,137 ms | 360 ms |
| Time from tap to pointer down delivery | 3,801 ms | 2,055 ms |

The last two rows come from a second set of three alternating pairs with real-time input. The longest first view callback fell 68.8% and the median wait for a tap fell 45.9%. The first view used 236 ms more callback time. Whole entry varied across runs. These figures do not predict a hardware frame rate.

One held press exposed a timing gap under load. Chromium ran callbacks 1 ms apart and delivered the press 134 ms later. Back had already closed. After adding a minimum display interval and testing the same sequence with a controlled clock, three consecutive held 738 presses returned to the hangar. The final fully rasterized 738 check took 26,307 ms to dispatch pointer down under concurrent load on SwiftShader. Back received the press, release and click. Across three city visits per simulator, each page retained one canvas and made two distinct model requests. The first and third city samples had 357.26 and 357.31 MB of backing storage in Drive, 352.01 and 352.05 MB in the Skyhawk and 348.03 and 348.03 MB in the 738. Heap use rose by 1.08–1.51 MB across these visits. Listener counts remained constant per simulator. These short runs cannot establish long-session stability. All eight street captures matched the preceding development build pixel for pixel. An earlier comparison with the build before the input handoff showed traffic and pedestrians one simulation update apart.

The production build measured 2,897,737 B of JS (+2,079), 170,213 B of CSS (unchanged) and 1,110,185 B across individually gzipped JS and CSS files at level 6 (+705).

## Keep the Skyhawk yoke on the same side in both flight layouts · 2026-12-25

A maximum request of 64 px with larger controls and the yoke on the right produced these extra margins on each side in emulated Chromium.

| Viewport | Flight view | Full panel |
| --- | ---: | ---: |
| 320 × 568 | 0 px | 0 px |
| 390 × 844 | 26 px | 7 px |
| 400 × 320 | 36 px | 0 px |
| 568 × 320 | 64 px | 28 px |
| 844 × 390 | 64 px | 64 px |
| 768 × 1024 | 64 px | 29 px |
| 1366 × 768 | 64 px | 64 px |

The check covered 76 combinations of viewport and safe areas with both control sizes and yoke sides in each layout, 608 in total. In 16 simultaneous three-finger runs the throttle started at 50%, rose to 78–81% and fell to 19–22%. Rudder and roll stayed active. At 812 × 375 with a 21 px home indicator, the first version left 137 px for the flight view. The corrected layout passes the 140 px minimum. These are software browser checks. Hardware touch latency and thumb reach remain unmeasured.

The production build measured 2,897,956 B of JS (+219), 170,575 B of CSS (+362) and 1,110,367 B across individually gzipped JS and CSS files at level 6 (+182).

## Let gravity start a car rolling in Neutral · 2026-12-25

In touch Chromium the unpowered Integra on the measured 12% grade stayed still for 2.4 simulated seconds before the fix, even after releasing the brake. With the change, it covered 2.17 m along the road and descended 0.27 m, reaching 2.18 m/s and 64.63 wheel rpm in either orientation. Holding the brake stopped it. Two regressions failed on the old code and passed on the new code. The tests include both directions on a 16% slope for all five manual cars and a running Integra changing direction at zero speed. These checks use the simulator clock and do not measure real vehicle performance.

The production build measured 2,898,072 B of JS (+116), 170,575 B of CSS (unchanged) and 1,110,411 B across individually gzipped JS and CSS files at level 6 (+44).

## Clear the runway in Full panel on short screens · 2026-12-25

The table reports the share of the entire viewport occupied by the 3D cockpit after masking overlaid controls. The physical instrument panel remains part of the scene. Measurements use the same four-pixel sampling grid in emulated Chromium before and after this change.

| Viewport | 738 before | 738 after | Skyhawk before | Skyhawk after |
| --- | ---: | ---: | ---: | ---: |
| 400 × 320 | 15.5% | 29.3% | 21.7% | 39.3% |
| 320 × 480 | 31.1% | 40.9% | 23.2% | 36.1% |
| 320 × 568 | 41.7% | 50.0% | 28.6% | 38.9% |
| 568 × 320 | 27.9% | 40.8% | 24.6% | 40.3% |
| 844 × 390 | 46.7% | 56.3% | 40.9% | 52.2% |
| 390 × 844 | 57.2% | 57.2% | 48.2% | 48.2% |
| 768 × 1024 | 70.7% | 70.7% | 59.8% | 59.8% |
| 1366 × 768 | 62.0% | 62.0% | 53.8% | 53.8% |

The first layout moved a large, swapped 738 yoke by 55 px when the seat choices opened with 64 px edge spacing at 400 × 320. Keeping the seat choices on one line removed this jump. The expanded check includes 390 jet layouts, comparing open and closed positions on short cockpit and cabin screens. These are browser measurements. Thumb accuracy and device latency still need hardware testing.

The production build measured 2,898,920 B of JS (+848), 171,580 B of CSS (+1,005) and 1,110,910 B across individually gzipped JS and CSS files at level 6 (+499).

## Enlarge the runway in wide cockpit views · 2026-12-25

Touch Chromium measured 32 parked cockpit views on runway 36. Each scale compares the rendered focal length in pixels with the previous 72° vertical lens at the same canvas size. A scale of 1.50× makes an object near the center approximately 50% larger in each dimension.

| Screen | Flight view, both aircraft | Skyhawk Full panel | 738 Full panel |
| --- | ---: | ---: | ---: |
| 320 × 568 | 1.00× | 1.00× | 1.00× |
| 400 × 320 | 1.00× | 1.66× | 1.51× |
| 568 × 320 | 1.08× | 1.80× | 1.80× |
| 844 × 390 | 1.32× | 1.80× | 1.80× |
| 1366 × 768 | 1.08× | 1.69× | 1.47× |

At 400 × 320 the expanded 738 field narrowed from 121.7° to 100° horizontally. The Skyhawk went from 126.3° to 100°. At 844 × 390, the vertical limit left 107.1° in the 738 and 115.1° in the Skyhawk. All 32 horizon positions matched the previous build to one thousandth of the canvas height. The level horizon remained at 39.7% of canvas height in the jet and 34.2% in the landscape Skyhawk. All three sampled points across the center of the horizon landed on the canvas in each view. These measurements are from emulated viewports, with no physical device or hardware frame rate data.

The production build measured 2,899,185 B of JS (+265), 171,580 B of CSS (unchanged) and 1,111,012 B across individually gzipped JS and CSS files at level 6 (+102).

## Manual hill starts in first and reverse · 2026-12-25

On the simulated 12% Ridge Highway grade, the previous build held the car still with the brake released, clutch fully pressed and either uphill gear selected. Chromium touch input on the new build produced the following speeds. The reverse start included an extra selection through Neutral, so these timings differ.

| Gear and viewport | Rolling downhill with clutch down | Half clutch after applying throttle | Uphill after release |
| --- | ---: | ---: | ---: |
| First, 400 × 320 | 1.91 m/s | 3.15 m/s | 9.56 m/s |
| Reverse, 320 × 568 | 2.08 m/s | 3.28 m/s | 8.81 m/s |

Both runs accelerated downhill while the clutch remained open. Half clutch slowed the car from the speed just before engagement. The measured road height then rose from 12.05 to 13.42 m in first and 11.95 to 13.98 m in reverse. Both cars stopped under braking. In eight level-road touch layouts, 50% clutch passed half the input torque while steering and holding the throttle. These are simulated measurements on emulated screens.

The production build measured 2,899,412 B of JS (+227), 171,580 B of CSS (unchanged) and 1,111,131 B across individually gzipped JS and CSS files at level 6 (+119).

## Show the direction of travel during rollback · 2026-12-25

The previous production build missed the change to the manual selector after two 50 ms simulation steps. In a separate reverse start the old display still showed N with the gearbox in R. The same scripted taps now showed M1 and R within those two steps. This is a check against simulated frame timestamps. It does not measure physical touch latency.

With Backward showing during a roll in Neutral, the compact driving layout kept 69.3% of the canvas free of controls at 400 × 320 and 69.6% at 320 × 480. The center stayed clear at all eight sizes. All eight expanded displays showed Forward and Gear together without clipping. The automatic and manual layouts also passed the 37-size and safe-area sweeps, with minimum open areas of 66.8% and 65.0% respectively before route guidance.

The production build measured 2,900,031 B of JS (+619), 171,814 B of CSS (+234) and 1,111,469 B across individually gzipped JS and CSS files at level 6 (+338).

## Shift gears with a pedal held · 2026-12-25

In the previous build, tapping Reverse with 100% brake and Upshift with 100% clutch produced zero clicks. The car stayed in Drive and first respectively. The same two sequences each produced one activation on the updated build. Both pedals were still at 100% after the other finger lifted. Across eight screen sizes, 16 upshifts and downshifts produced one command each, alternating which finger landed first on the upshift.

The road controls passed the 37 layout and safe-area combinations for each transmission. Measurements used Chromium touch emulation. The tests cover input order and command counts, with no real-device latency data.

The production build measured 2,900,863 B of JS (+832), 171,814 B of CSS (unchanged) and 1,111,740 B across individually gzipped JS and CSS files at level 6 (+271).

## Change flaps and trim while steering · 2026-12-25

On both aircraft in Chromium at 400 × 320, the previous build ignored a third touch on the instrument strip with the yoke and rudder already held. Across 16 updated emulated views, all 96 instrument and adjustment taps succeeded. Each sequence opened the controls, extended flaps, trimmed up, retracted flaps, trimmed down and closed the controls. Releasing and regripping the rudder preserved the open panel. The yoke and rudder readings stayed stable through the button actions. The center of the horizon stayed clear in each sample with adjustments open.

The minimum visible scene area with the adjustment sheet closed and the enlarged pads displayed was 70.7% for the Skyhawk and 71.7% for the 738. During the jet landing test the wheel brake read 100% while deploying spoilers and reverse, cancelling reverse at 55 kt and parking at zero. This is a check of concurrent contacts and simulated speed, with no physical device measurements.

The production build measured 2,900,860 B of JS (−3), 171,814 B of CSS (unchanged) and 1,111,791 B across individually gzipped JS and CSS files at level 6 (+51).

## Change views while steering · 2026-12-25

On the prior build the camera picker stayed closed on both aircraft after the third contact tapped the camera button at 400 × 320. During the new eight-size sweep in Flight view, all 16 camera changes retained both inputs and left the central horizon clear. The two Full panel sizes per aircraft also retained steering through the view changes. At 400 × 320 the rudder stayed at 85% on both compact decks. After release the rudder returned to zero, and the displayed yoke position returned within half a percentage point of center.

The left glance and return to Forward were checked against the actual WebGL orientation on six views. Restored direction vectors were within 0.01 of their original values. Both Full panel layouts passed 71 combinations of viewport and safe area. These checks used emulated Chromium touch screens.

The production build measured 2,900,818 B of JS (−42), 171,814 B of CSS (unchanged) and 1,111,760 B across individually gzipped JS and CSS files at level 6 (−31).

## Keep failed jet approaches ready to retry · 2026-12-25

After a gear-up landing at 133 kt, 60 stationary animation callbacks submitted 23,021 WebGL draw calls in the previous build. The same interval now has zero rendered frames and zero draw calls. Switching to Chase rendered the new view and one follow-up draw for the cockpit controls’ layout. The camera then stayed still. Resizing and selecting Chase at each of eight viewport sizes also settled at zero redraws.

Retry restored the approach at 455 ft and 136 kt. The height fell to 443 ft over the next simulated second. These Chromium measurements count WebGL calls with rasterization suppressed. They do not measure real phone battery life.

The production build measured 2,900,949 B of JS (+131), 171,814 B of CSS (unchanged) and 1,111,816 B across individually gzipped JS and CSS files at level 6 (+56).

## Lower the 738 cockpit window sills · 2026-12-25

At the preset side heading of 78.5°, an integer-degree sweep from the captain’s seat put the lowest clear ray through the old shell at 2° above the horizon on the left and 1° above on the right. The revised limits are 23° below on the left and 12° below on the right. These values measure the shell opening. Other interior parts can still obscure a sight line. At 10° below level, both samples on each production mask went from alpha 255 to 0. The pillar and lower wall stayed at 255.

At eight screen sizes in emulated Chromium, the left and right WebGL direction vectors stayed 1.949 units apart. Returning to Forward restored the original vector within 0.01. At 400 × 320 the compact controls still left 73.5% of the canvas free. Captures at 844 × 390 show the runway and both sides at 1,575 ft.

The production build measured 2,901,002 B of JS (+53), 171,814 B of CSS (unchanged) and 1,111,863 B across individually gzipped JS and CSS files at level 6 (+47).

## Use the ignition with a pedal down · 2026-12-25

On the previous build the second contact on Start left the engine off with the brake held. A second contact on Stop left the engine running at 75% requested throttle. With the revised controls, the ignition toggled while retaining full brake pressure in all eight Road view sizes and on the expanded panel. The accelerator read zero after stopping and stayed at zero when the old contact moved. A fresh touch requested power normally.

Emulated Chromium checked manual and automatic layouts over 37 cases each, including cutouts and home indicators. Minimum visible scene area was 65% with the manual and 66.8% with the automatic. Keyboard, mouse, pedals, clutch, shifter, indicators and camera checks also passed.

The production build measured 2,900,962 B of JS (+13), 171,814 B of CSS (unchanged) and 1,111,862 B across individually gzipped JS and CSS files at level 6 (−1).

## Start an automatic uphill against rollback · 2026-12-25

Before the change the automatic Integra stayed still in Drive and Reverse for 2.8 seconds after releasing the brakes on Ridge Highway with a sampled grade of ±0.12. On the revised build the car moved 1.378 m downhill in either orientation, reaching 1.134 m/s in 2.8 seconds. After applying power it reached 9.67 m/s uphill in Drive and 8.74 m/s uphill in Reverse. The direction cue cleared as the car moved with the selected gear, and the service brakes stopped it again.

The 60 Hz drivetrain test covered 12 vehicles in both directions. It checked negative turbine speed, positive creep torque, zero lockup, acceleration through rest and a final stop. The Chromium checks used emulated touch and a controlled clock.

The production build measured 2,900,958 B of JS (−4), 171,814 B of CSS (unchanged) and 1,111,852 B across individually gzipped JS and CSS files at level 6 (−10).

## Start aircraft while pressing the wheel brakes · 2026-12-25

On both aircraft the original starter failed to respond at 400 × 320 with the wheel brake pressed to 100%. After the change, both aircraft started in all 16 compact cases and the four expanded cases. Every wheel brake retained its original value until release. The Skyhawk also supported shutdown with the pedal held in each emulated view.

The production build measured 2,900,930 B of JS (−28), 171,814 B of CSS (unchanged) and 1,111,856 B across individually gzipped JS and CSS files at level 6 (+4).

## Open tools from an active driving gesture · 2026-12-25

In emulated Chromium at 400 × 320, the original controls ignored a second finger on the map at 4.46 m/s and Driving controls at 6.15 m/s. Both taps left the car under power. After the change, each panel accepted taps in eight layouts. The first approach began in motion, with the remaining pressure checks in Neutral. Throttle went to zero and brake pressure reached 100%. After closing, the original accelerator contact could not restore power. Vehicle tools and Road view retained the same steering value through both changes.

The production build measured 2,900,852 B of JS (−78), 171,814 B of CSS (unchanged) and 1,111,890 B across individually gzipped JS and CSS files at level 6 (+34).

## Keep driving controls when hiding tools · 2026-12-25

In Chromium at 400 × 320, the share of usable screen area free of road controls increased from 67.7% to 77.5%. At 320 × 480 it went from 68.0% to 78.2%. The manual layout with larger controls, pedals on the left and simulated safe areas improved from 73.1% to 78.6% at 844 × 390 and from 77.5% to 82.1% at 390 × 844. The sample grid used a 4 CSS pixel step inside the safe area. All eight layouts kept the center clear, steering engaged and braking at 100% until release.

The production build measured 2,901,581 B of JS (+729), 172,135 B of CSS (+321) and 1,112,172 B across individually gzipped JS and CSS files at level 6 (+282).

## Read both jet engines during startup · 2026-12-25

With both 738 engine switches off at entry, emulated Chromium at 400 × 320 showed N2 5/5% after four simulated 100 ms advances and N1 3/3% after a further 28 advances. The wheel brake remained at 100%. All eight compact layouts kept the indication inside the existing card and left the central horizon clear. Release park returned by the end of the 16 second idle check at 1366 × 768. The two Full panel sizes retained the existing starting prompt.

The production build measured 2,901,967 B of JS (+386), 172,343 B of CSS (+208) and 1,112,398 B across individually gzipped JS and CSS files at level 6 (+226).

## Use the whole height of the larger flight power control · 2026-12-25

At 400 × 320, the 27 px input ignored an upper drag on both aircraft. Increasing the outer height alone to 44 px still left power at 0%. After extending the inner track, a drag from 25% to 80% of the width changed the two power settings from 22% to 84% while each 51 px card retained its original height. The endpoints of the thumb travel are inset from the outer edges of the input. The other contacts stayed engaged. All eight sizes per aircraft kept the center of the horizon clear in Nose view.

The production build measured 2,901,967 B of JS (unchanged), 172,663 B of CSS (+320) and 1,112,467 B across individually gzipped JS and CSS files at level 6 (+69).

## Walk away from a braked car without losing the street · 2026-12-25

At 400 × 320 the original Walk action did not respond when a separate touch was holding the brake at 100%. The first change allowed the switch, but displaying the header reduced the stage height from 320 to 276 CSS pixels. Resizing after a draw erased the rendered street. After deferring buffer changes to the next draw, the previous frame survived layout. With normal Chromium animation scheduling the observer found one cleared frame in each direction over 14 callbacks per transition. The revised build had zero over 15 callbacks going out and 14 going back. This measures WebGL draw and resize order. Separate rendered captures verified the street at eight viewport sizes.

The production build measured 2,901,960 B of JS (−7), 172,663 B of CSS (unchanged) and 1,112,482 B across individually gzipped JS and CSS files at level 6 (+15).

## Reuse matching triangle lists in Port Alder · 2026-12-25

With seed 421, the geometry fixture stored 211,245,398 B instead of 216,447,590 B, a reduction of 5,202,192 B. The reference and revised scenes each contained 1,328 geometries, 7,577,050 vertices and 3,825,015 triangles. The digest of expanded positions, normals and colors matched. All 3,138,960 pixels in eight seeded Chromium street captures matched the earlier build.

In a separate fixture the number of index buffers for 1,139 indexed meshes fell from 1,139 to 368. Each test restored separate buffers before timing the packing pass on the same city with lighting and paint already packed. After four warmup pairs, the median CPU time over 15 alternating pairs went from 4.005 to 14.891 ms. This is a one-time cost across the 1,328 generator steps. The single full construction comparison amid other browser jobs measured 14,968 and 16,958 ms CPU and peak RSS of 831 and 845 MB. It does not establish a startup speed or peak memory improvement.

On returning to the studio after three Port Alder visits in Chromium, backing storage fell from 357.31 to 352.11 MB. The revised run held 352.11 MB at each return. Third-return JS heap measured 112.44 and 112.33 MB respectively, each with one canvas, 1,449 nodes, 371 listeners and two GLB requests. The third city view still needed a median 1,082 draws. The runs overlapped other browser jobs and cannot establish real device frame rates.

The production build measured 2,902,377 B of JS (+417), 172,663 B of CSS (unchanged) and 1,112,610 B across individually gzipped JS and CSS files at level 6 (+128).

## Walk and use nearby actions without covering the conversation · 2026-12-25

At 320 × 480 and 400 × 320 the simulator panel button covered 1,189 square CSS pixels of the conversation. After moving the button the overlap was zero at all eight sizes. Sampled open area at 320 × 480 increased from 61.7% to 68.4% and at 400 × 320 from 52.9% to 59.8%. Covered samples inside the middle region fell from 123 to zero and from 102 to 28, respectively. These are control bounds sampled on a 4 px grid in Chromium, with simulated safe areas on the 390 × 844 and 844 × 390 views.

The production build measured 2,902,389 B of JS (+12), 174,177 B of CSS (+1,514) and 1,112,868 B across individually gzipped JS and CSS files at level 6 (+258).

## Park on a hill without holding the pedal · 2026-12-25

On a sampled grade of ±0.12 on Ridge Highway the Integra at idle rolled 1.378 m in 2.8 simulated seconds without the new brake. With the parking brake set, each direction measured 0 m in 4.8 simulated seconds at idle with the pedal released. After switching transmissions, walking, returning and releasing the parking brake with a gas finger still down, the car rolled downhill 1.820 m in 2.8 seconds in each direction. Throttle stayed zero. A new press drove uphill. One downhill entry on the slow software renderer already had a wheel speed corresponding to 3.05 m/s before driver input. The test braked to rest before requesting Reverse. First-frame motion needs a separate fix.

With the new button at 400 × 320, open area measured 66.8% in the standard automatic view and 76.6% with Keep driving controls visible and tools hidden. The manual display left 64.9% open. On the 37-size road check the minimum was 66.0% in automatic and 64.1% in manual. No measured controls covered the middle of the driving view. The parking button disappears once moving unless the brake is engaged.

The production build measured 2,903,639 B of JS (+1,250), 174,390 B of CSS (+213) and 1,113,357 B across individually gzipped JS and CSS files at level 6 (+489).

## Hold the first city view and let an unpowered automatic roll · 2026-12-25

The engine-off reference on Ridge Highway stayed still for 2.8 simulated seconds in either opposing gear at a sampled grade of ±0.12. A first pass allowing rollback revealed a separate timing issue. The first playable frame in Drive already showed 0.901 m/s and 26.71 wheel rpm on a slow software render. The next pass held the car through material and texture setup, but the first active tick applied the last loading interval. That run showed 0.058 m/s and 1.73 wheel rpm. Resetting the clock at release gave 0 m/s and 0 wheel rpm on entry in both directions. With the parking brake off, gravity then moved the car 3.11 m in 2.8 simulated seconds to 2.603 m/s downhill. After braking and starting, the car climbed at 16.07 m/s in Drive and 8.75 m/s in Reverse at the end of the test.

The production build measured 2,904,039 B of JS (+400), 174,390 B of CSS (unchanged) and 1,113,457 B across individually gzipped JS and CSS files at level 6 (+100).

## Restore flight tools and pause with both hands on the controls · 2026-12-25

At 400 × 320 with the yoke and rudder held, neither aircraft responded to Show tools in Flight view or Full panel. Both responded to Pause in Flight view. Neither responded to Pause in Full panel. All 32 combinations of aircraft, layout and emulated screen size now preserve both yoke coordinates and rudder input on restore. Each returned to neutral on pause and stayed neutral on resume with both contacts still on the screen. The check used Chromium touch events. Reach and operating system gestures still need a physical phone.

The production build measured 2,903,984 B of JS (−55), 174,390 B of CSS (unchanged) and 1,113,460 B across individually gzipped JS and CSS files at level 6 (+3).

## Keep the road in view on climbs and descents · 2026-12-25

On a climb in the previous build the local road direction projected 35 CSS px inside the speed display at 400 × 320 and 29 px inside at 320 × 480. The camera looked down 21.5° relative to the road. On the revised camera the angle measured 14.5° on both grades at all eight sizes. The road projected 8 px below the display at 400 × 320 and 36 px below at 320 × 480. The smallest clearance was 5 px at 568 × 320. Switching to Driver and back reproduced the measurements. The steady camera had zero additional layout reads over 50 frames in either direction.

The production build measured 2,904,240 B of JS (+256), 174,390 B of CSS (unchanged) and 1,113,580 B across individually gzipped JS and CSS files at level 6 (+120).

## Stop walking when the city map opens · 2026-12-25

At 400 × 320, holding Forward while a second finger opened the map moved the marker 2.82 m in 1.2 simulated seconds. After the change the marker moved 0 m in all eight emulated sizes. It stayed at the same coordinates through a held key, a repeat after closing and a return shortcut while the map was open. A fresh touch then moved it at 400 × 320.

The production build measured 2,904,201 B of JS (−39), 174,390 B of CSS (unchanged) and 1,113,627 B across individually gzipped JS and CSS files at level 6 (+47).

## Spend less CPU time on Port Alder tile bounds · 2026-12-25

The reference for each of 572 scenery boxes matched the new result exactly across 853,567 instances. The instance transform and color digest also matched across the two production sources. In a single Node process with four warmup pairs and 15 measured pairs alternating order, median process CPU for all tile boxes fell from 220.934 to 32.110 ms, a saving of 188.824 ms (85.5%). This isolates box construction. The measurements do not establish a cold start time or phone frame rate. All 3,138,960 RGB pixels matched across eight pairs of fixed Port Alder street views rendered with Chromium and SwiftShader.

The production build measured 2,904,770 B of JS (+569), 174,390 B of CSS (unchanged) and 1,113,826 B across individually gzipped JS and CSS files at level 6 (+199).

## Give gear changes more room between the steering wheel and pedals · 2026-12-25

At 400 × 320 in the Integra, individual Reverse, Neutral and Drive touch targets grew from 28 to 44 CSS px. The brake and accelerator remained 44 px wide and the steering wheel remained 94 px wide. The two manual shift buttons measured 32 px each at 400 × 320 and 44 px each at 568 × 320. Across 224 combinations of dimensions, hand preference, control size and transmission with a 64 px upper inset, the narrowest pedal was 44 px. Three-finger input and interruption also passed.

The production build measured 2,904,770 B of JS (unchanged), 174,784 B of CSS (+394) and 1,113,889 B across individually gzipped JS and CSS files at level 6 (+63).

## Fit the city chart above the fold on short phones · 2026-12-25

With a 400 × 320 viewport the bottom 37 CSS px of the chart fell below the visible panel in Road view. With Vehicle tools open the deficit reached 132 px. At 540 × 320 and 568 × 320 with side insets of 38 and 18 px the two-column layout also overflowed horizontally by 38 and 12 px. At 400 × 320 in Road view, the whole 342 × 212 px chart fit before scrolling. The simulated cutouts left a 290 × 135 px chart with the header and full tools, all visible. With the cutouts the layout changed from one column at 595 px to two at 596 px, corresponding to 539 and 540 px of usable width. No horizontal overflow was detected in the sweep.

The production build measured 2,904,770 B of JS (unchanged), 175,787 B of CSS (+1,003) and 1,114,108 B across individually gzipped JS and CSS files at level 6 (+219).

## Zoom the Port Alder chart to the current position · 2026-12-25

The city chart scaled by 3× on the road, on foot and in the Skyhawk. The highlands chart scaled by 6× on Ridge Highway. In 20 emulated views the distance between the player and chart center rounded to 0.000 CSS px. The zoom button retained at least 44 × 44 px, the chart kept its original bounds, and the active marker remained on top. The first highlands image showed a clipped Glasshouse label. The repeated tests confirmed that the closer view retains the numbered stops and hides all overview names, including the highlands.

The production build measured 2,905,792 B of JS (+1,022), 176,479 B of CSS (+692) and 1,114,672 B across individually gzipped JS and CSS files at level 6 (+564).

## Reuse planted and shoreline geometry during city construction · 2026-12-25

A Node CPU profile of the seeded city fixture showed repeated polyhedron construction in the lake banks and lobby flowers. An isolated comparison used the same Three library in one process, three warmup pairs and nine alternating measured pairs. Median process CPU for the lake banks fell from 441.171 to 329.179 ms (25.4%). For 20 bouquets at different sizes the medians were 64.863 and 18.105 ms (72.1%). Individual measurements varied substantially on the shared host. The changes affect construction, and these isolated results do not predict the time to a playable frame.

The initial and revised builders produced identical buffers for the sampled lake shore and bouquets. With seed 421, both full city fixtures had 1,328 geometries, 7,577,050 vertices, 3,825,015 triangles and 211,245,398 B of unique buffers. The digest of expanded positions, normals and colors matched. All 3,138,960 RGB pixels matched across eight emulated view sizes after fast travel to the Glasshouse.

The production build measured 2,905,898 B of JS (+106), 176,479 B of CSS (unchanged) and 1,114,740 B across individually gzipped JS and CSS files at level 6 (+68).

## Switch aircraft while holding the controls · 2026-12-25

At 400 × 320 the original chooser missed all seven multi-touch openings. These covered the two aircraft in both layouts, the vehicle header and both map entry points. After the change, all 32 flight attempts and 24 road attempts succeeded at eight emulated sizes. One initial driving check sampled the 260 percentage points per second brake release before completion. At 400 × 320 all three road entry points showed 6.4% brake pressure at 0.36 s and zero by 0.72 s. Requested throttle stayed at zero. A drag away and back left the chooser open. A deliberate tap opened one Skyhawk tab with the car still braked, then a separate tap with a pedal held switched the original tab to the 738.

The production build measured 2,905,959 B of JS (+61), 176,479 B of CSS (unchanged) and 1,114,796 B across individually gzipped JS and CSS files at level 6 (+56).

## Preserve wheel speed when selecting a gear on a slope · 2026-12-25

A 60 Hz run on a roughly 12% grade compared both directions across 12 automatic and five manual drivetrains with the engine off and the manual clutch disengaged. In all 34 cases, speed before selecting the uphill gear was 0.424 m/s to three decimals. In the first frame after selection it fell to 0.020 m/s in the original simulation. With the fix it rose to 0.441 m/s in every case as the downhill roll continued. In Chromium on Ridge Highway the Integra rolled through both selections, increasing from 0.432 to 0.485 to 0.538 m/s across the sampled intervals. With the engine off it moved 3.11 m in 2.8 s in each case. After starting, the uphill runs reached 16.07 m/s in Drive and 8.75 m/s in Reverse.

The production build measured 2,905,927 B of JS (−32), 176,479 B of CSS (unchanged) and 1,114,792 B across individually gzipped JS and CSS files at level 6 (−4).

## Account for rear tire load when parking on a slope · 2026-12-25

With the Integra on fully wet dirt and the sine of the incline at 0.20, the previous parking calculation gave the same 0.0255 m/s² initial downhill acceleration for either orientation. With rear load transfer the initial values are zero facing uphill and 0.2282 m/s² downhill. In touch Chromium, the Integra stayed still facing uphill on Cedar Pass. Facing downhill on the same wet trail it reached 0.340 m/s and lost 6 cm of elevation over 40 steps of 50 ms after initial settling. The warning appeared at every downhill size and cleared when the foot brake stopped the car.

All 108 level-road runs gave identical measurements before and after the slope change. The 12 automatic vehicles accelerated to the first sample at or above 20 m/s, then received a full brake command. Distance integrates successive speeds with the trapezoidal rule. At 60 simulated frames per second the stops ranged from 22.47 to 27.55 m on dry pavement, 27.53 to 35.00 m on wet pavement and 35.80 to 46.71 m on wet dirt. The largest change across 20, 60 and 120 Hz was 0.56 m, including variation in the starting speed between samples. These are simulation comparisons. Real brake temperatures, driver reaction time and tire wear are outside this test.

The production build measured 2,906,068 B of JS (+141), 176,479 B of CSS (unchanged) and 1,114,858 B across individually gzipped JS and CSS files at level 6 (+66).

## Release captured controls when the phone rotates · 2026-12-25

In a focused Chromium exercise of the shared axis sliders, rotating from 400 × 320 to 320 × 480 while holding a pedal at 34% let a 3 px move push it to 100%. With hold enabled it stayed there after release. Repeating the sequence with the new listeners returned both active axes to zero at rotation and kept them there through the move and release. The full driving simulation also reproduced the jump to 100% before the change. Afterward all 24 combinations of simulator and target size canceled active gestures. In each aircraft, three fingers worked the yoke, rudder and brake at the same time. On the road, two fingers steered and applied either the brake or accelerator with both hold options enabled. All readings returned to neutral and stayed neutral after a stale move and release. A 4 px height change without rotating kept the contacts active.

The production build measured 2,906,282 B of JS (+214), 176,479 B of CSS (unchanged) and 1,114,926 B across individually gzipped JS and CSS files at level 6 (+68).

## Stop walking and looking when choosing an aircraft or rotating · 2026-12-25

At 400 × 320 the avatar previously moved 2.82 m in 1.2 simulated seconds in each of three cases. These were holding Forward through aircraft selection, holding the W key through aircraft selection and rotating with Forward held. The new run measured zero displacement for all 24 combinations of interruption and emulated screen size. The car remained braked and stationary. A fresh keypress moved the player again.

The production build measured 2,906,683 B of JS (+401), 176,479 B of CSS (unchanged) and 1,115,079 B across individually gzipped JS and CSS files at level 6 (+153).

## Share identical mesh positions and lighting normals within Port Alder · 2026-12-25

With seed 421 the Port Alder fixture used 202,288,166 B of geometry buffers compared with 211,245,398 B before. An initial inventory found 4,980,288 B of duplicated positions and 3,976,944 B of duplicated packed normals. The full 8,957,232 B saving leaves paint buffers independent. Both scenes contained 1,328 geometries, 7,577,050 vertices and 3,825,015 triangles. Expanded positions, normals and colors produced the same digest. All 3,138,960 pixels in the eight seeded Glasshouse street views matched the reference captured when the city began reusing flower and shoreline geometry.

The packing pass ran on the same complete set of uncompressed city meshes with attributes and indices restored outside each timed interval. Two warm-up pairs preceded seven alternating pairs. Median process CPU time went from 713.0 ms to 734.7 ms. This one-time step gained about 22 ms in the median. The runs overlapped browser tests and varied substantially. These values do not predict player wait time on a phone.

After garbage collection on each of three returns to the studio, touch Chromium at 390 × 844 reported 343.17 MB of backing storage. Before sharing it reported 352.11 MB on each return. On the third return the JS heap measured 112.21 MB compared with 112.31 MB before. Both checks retained one canvas and 379 listeners, with two GLB requests per session. This test counts draw calls without rasterization and excludes graphics driver and GPU memory.

The production build measured 2,906,922 B of JS (+239), 176,479 B of CSS (unchanged) and 1,115,176 B across individually gzipped JS and CSS files at level 6 (+97).

## Keep direct throttle, thrust, mixture and trim steady through rotation · 2026-12-25

In the Skyhawk hangar at 400 × 320, rotating to 320 × 480 and moving the existing contact 3 px changed direct throttle from 45% to 96%. The same gesture in the 738 hangar changed thrust from 48% to 67%. With the fix the two settings remained at 45% and 48% through the move and release. The expanded Skyhawk controls held 60% throttle, 60% mixture and 2° of trim in separate runs. The controls accepted a fresh press followed by a keyboard step and kept focus when rotated with no active touch. In both aircraft, direct runway power held its setting during all eight turns apiece. The initial values ranged from 44% to 58%. In a separate check the fine levers still reached 0%, 10%, 5%, 20% and 0% while the pilot controlled the yoke. Lifting and touching again at 20% preserved the existing setting.

The production build measured 2,907,241 B of JS (+319), 176,479 B of CSS (unchanged) and 1,115,277 B across individually gzipped JS and CSS files at level 6 (+101).

## Widen turn signals and gear buttons on automatic vehicles · 2026-12-25

Before the change, Chromium measured each of the Sierra’s three signal buttons and three gear buttons at 28, 33 and 38 CSS pixels wide on 400 × 320, 470 × 320 and 568 × 320 screens respectively. All six reached 44 px at those sizes after the layout change. At 400 × 320 the steering wheel remained 94 px wide and each pedal remained 44 px wide. The 224 layout checks covered 28 sizes, two control sizes, both pedal sides and requested edge distances of 0 and 64 px. The narrowest measured accelerator was 44 px. In a separate eight-size run, all 56 selections of gear, turn signal, hazard lights or horn registered once with 100% brake held.

The production build measured 2,907,241 B of JS (unchanged), 176,983 B of CSS (+504) and 1,115,332 B across individually gzipped JS and CSS files at level 6 (+55).

## Use spare portrait width for gear and signal buttons · 2026-12-25

Touch Chromium measured 14 portrait widths between 320 and 480 px in the Sierra and both transmission modes of the Integra. At 320 px the Sierra’s gear buttons went from 31 to 44 px and its signal buttons from 38 to 44 px. The gap between groups decreased from 69 to 12 px. Automatic Integra gear buttons grew from 31 to 40 px and signals from 38 to 40 px. The manual layout grew from 31 px for shift and 28 px for signal buttons to 33.19 px for both. Its 30 px gear readout was unchanged and both the transmission switch and clutch rose from 43 to 44 px wide. At 375 px all three layouts reached 44 px for gears and signals. The bounds and center hit checks passed in all 984 combinations of 41 sizes, three transmission and vehicle configurations, two hand layouts, two control sizes and requested edge distances of 0 and 64 px. The minimum accelerator width was 44 px in every group. A three-finger check steered while holding the accelerator and clutch, then canceled all three inputs. In a separate 320 × 480 run a third finger shifted up and down while steering remained above 70% and the clutch stayed disengaged.

The production build measured 2,907,241 B of JS (unchanged), 177,760 B of CSS (+777) and 1,115,451 B across individually gzipped JS and CSS files at level 6 (+119).

## See more of the road and flight deck through the controls · 2026-12-25

In emulated Chromium at 400 × 320 the driving controls changed from a dark gradient over a 77% tint to a 50% fill. The flight brake, rudder and power slider changed from 86% to 50%. The flight stick kept its crosshairs. The bounding rectangles of all eleven checked targets across the three simulators were unchanged. Whole-element opacity remained 1. Enabling the setting, holding multiple contacts in eight sizes and then resetting restored the original styles in all three modes. The one-thumb driving stick also kept its guide rings and returned the accelerator to zero on release.

The production build measured 2,908,061 B of JS (+820), 178,199 B of CSS (+439) and 1,115,778 B across individually gzipped JS and CSS files at level 6 (+327).

## Widen landscape signals without moving the wheel or pedals · 2026-12-25

In Chromium, 24 widths from 400 to 844 px in both Integra transmission modes with default and 64 px edge settings produced 96 comparisons. The wheel and pedal widths and the outer margin stayed unchanged in all 96. The turn signals grew in 38 cases and the manual shift buttons in 15. No measured button width decreased. At 450 × 320, the signal buttons grew from 28 to 35.66 px and the manual upshift and downshift buttons from 37.17 to 44 px. At 510 × 320 they rose from 33 and 38.23 px respectively to 44 px each. At 400 × 320 there was no free width. The wheel remained 94 px wide and the pedals 44 px each.

The production build measured 2,908,061 B of JS (unchanged), 178,376 B of CSS (+177) and 1,115,822 B across individually gzipped JS and CSS files at level 6 (+44).

## Cancel a pending button press when the phone turns · 2026-12-25

In touch Chromium, a press on Release park at 410 × 400, followed by a change to 400 × 410 before lifting, produced one click and released the 738 parking brake. The corrected build produced zero clicks and kept the brake set. The same sequence left Reverse and the Skyhawk starter untouched. Across eight other sizes each, rotating away and back while holding the button produced zero activations in 24 attempts. A new single press still activated the intended control once after a same-orientation change of two pixels in height. An isolated check of the React button also covered the legacy orientation event, loss of focus and touch cancellation. The number of idle window blur listeners per mounted button fell from one to zero.

The production build measured 2,908,280 B of JS (+219), 178,376 B of CSS (unchanged) and 1,115,857 B across individually gzipped JS and CSS files at level 6 (+35).

## Download Port Alder on the first drive or flight · 2026-12-25

Chromium requested the following JavaScript before the first drive or flight. The byte totals are decoded response bodies on fresh pages. Request counts cover JavaScript only. For comparison, gzip was applied separately to each initial JS file at level 6.

| First view | JS bytes before | JS bytes after | Reduction | Requests before → after | gzip bytes before → after |
| --- | ---: | ---: | ---: | ---: | ---: |
| Vehicle studio | 2,800,242 | 1,638,476 | 41.5% | 4 → 7 | 1,028,894 → 542,701 |
| Skyhawk hangar | 2,560,115 | 1,039,725 | 59.4% | 5 → 9 | 947,495 → 311,656 |
| 738 hangar | 2,559,313 | 1,005,158 | 60.7% | 4 → 7 | 948,536 → 297,348 |

The full build contains 19 JS files instead of eight. It measured 2,919,378 B of JS (+11,098), 178,376 B of CSS (unchanged) and 1,126,257 B across individually gzipped JS and CSS files at level 6 (+10,400). The first city visit now fetches the deferred code. Players who go straight to a drive or flight can still download the whole scene and encounter the new request latency. The effect on phone startup time is unmeasured.

In each simulator, holding the world module request allowed testing the exit action at eight sizes. Returning to the simulator and entering again after the response used the same download. A separate deliberate network failure opened the recovery dialog in each mode.

## Keep a landing touch on the original command · 2026-12-25

Chromium reproduced both transitions on a 400 × 320 touch viewport. Holding the right side of Gear DN at a displayed 4 ft then lifting after touchdown engaged reverse. Pressing Rev during the last few knots of braking and lifting after the stop applied Park with the wheel brake held. The corrected build ignored both old presses. Deliberate presses still applied the spoilers, reverse thrust and parking brake. The toe brake stayed at 100% through the transition to Park. Across eight rollout sizes, the controls left at least 73% of the screen clear. The approach and rollout used the simulator’s Nose camera.

The production build measured 2,919,591 B of JS (+213), 178,376 B of CSS (unchanged) and 1,126,331 B across individually gzipped JS and CSS files at level 6 (+74).

## Keep the brake held while keyboard focus moves · 2026-12-25

In Chromium at 400 × 320, holding End on the focused gas pedal, tapping Stop engine and repeating the held key restarted the Integra at 100% throttle. A finger holding 100% brake lost all pressure on Tab or an arrow key. With the change, the engine stayed off at zero throttle. A new Arrow Up press requested 5% and a repeat requested 10%. Each of the three simulators kept the brake at 100% through both focus movement and an arrow key on eight emulated screens. Each pedal returned to zero on lift.

The production build measured 2,919,794 B of JS (+203), 178,376 B of CSS (unchanged) and 1,126,394 B across individually gzipped JS and CSS files at level 6 (+63).

## Extend Larger flight controls to ignition, parking and rollout · 2026-12-25

With Larger flight controls and a 320 × 480 emulated display, the jet’s Rev target grew from 36.89 × 34 to 44 × 44 CSS pixels. Stow grew from 39.39 × 34 to 44 × 44. The yoke changed from 99.66 to 99 pixels across. A separate layout fixture sampled five actions at 50 widths from 320 through 1,366 pixels with 36 px of extra edge distance requested. All 250 targets met 44 × 44 with no text overflow after the change.

With the largest requested edge distance and larger controls, the jet rollout left 70.8% of the scene clear at 400 × 320 and 76.5% at 320 × 480. The horizon remained clear. A second finger operated the extended edges while braking. With standard controls and the default edge distance the same scenes left 73.2% and 79.3% clear.

The production build measured 2,919,794 B of JS (unchanged), 178,580 B of CSS (+204) and 1,126,444 B across individually gzipped JS and CSS files at level 6 (+50).

## See behind the car from the driver’s seat on a phone · 2026-12-25

In the Integra’s default seat position, the dashboard camera occupied approximately 72 × 36 CSS pixels at 400 × 320. At 320 × 480 about 15 px of its width remained visible and at 390 × 844 it was outside the frame. The optional reversing view used the entire canvas at all eight tested sizes from 320 × 480 through 1,366 × 768. The Sierra and Miata also covered the canvas in both small orientations. Chromium checked the camera direction, reflection, label bounds and restoration of the original zoom and direction. These checks used emulated touch and software rendering.

The production build measured 2,920,768 B of JS (+974), 178,887 B of CSS (+307) and 1,126,785 B across individually gzipped JS and CSS files at level 6 (+341).

## Jump to a control in driving, tuning and flight settings · 2026-12-25

On a 400 × 320 emulated phone, the settings dialog had 292 CSS pixels of height, including a 58 px footer. The content extended to 1,665 px for driving, 1,669 px for the Skyhawk and 1,722 px for the 738. Choosing City graphics moved the list by 1,373, 1,377 and 1,430 px respectively. The footer kept the same height with three 44 px tall controls, including at 320 px wide. The picker occupied at least 82 px of width at 320 × 480.

A 1,366 px desktop without touch previously showed 12 entries in the first prototype, seven for hidden controls. After filtering and exposing the camera preference, all six entries were usable. Resizing to 740 px and back showed 12 and then six. These are Chromium layout measurements with simulated device inputs.

The production build measured 2,922,931 B of JS (+2,163), 179,435 B of CSS (+548) and 1,127,636 B across individually gzipped JS and CSS files at level 6 (+851).

## Larger manual shifts in Road view · 2026-12-25

The short manual layout at 400 × 320 had 32 × 38 CSS pixel shift buttons. In the updated Road view they measured 44 × 44 px with a 94 × 96 px steering pad and two 44 × 96 px pedals. At 320 × 480 manual shifts grew from 33.2 × 38 to 44 × 44 px. The steering pad and pedals kept their dimensions. These comparisons use a CSS fixture and checks in the running simulator.

Chromium checked 1,152 combinations of 48 sizes, two hand layouts, two control sizes, three vehicle and transmission configurations and two edge distances. The narrowest pedal was 44 px. In 57 road layouts per transmission the center stayed clear, including simulated insets. At 400 × 320, 63.8% of the screen was free of controls in manual and 64% in automatic. At 320 × 480 the corresponding figures were 67.3% and 67.5%.

The production build measured 2,922,931 B of JS (unchanged), 181,280 B of CSS (+1,845) and 1,127,863 B across individually gzipped JS and CSS files at level 6 (+227).

## Interruptible shoreline construction at Lake Alder · 2026-12-25

The Lake Alder bank routine went from one call to 137 steps in the isolated Node benchmark. Eight pairs of fresh processes alternated the order of old and new builds. We measured CPU on the calling thread and checked matching position, normal, color, index, and collision data each time. On the shared test host the median largest step fell from 697.2 to 155.7 ms, down 77.7%. Median total CPU fell from 697.2 to 576.3 ms, down 17.3%. The median number of steps over 12 ms was three after the change, up from one long step. A second eight-pair run at lower scheduling priority measured a 509.2 to 60.8 ms change in the median largest step (−88.1%) and a 509.2 to 453.6 ms change in median total CPU (−10.9%). The median count above budget in that run changed from one to 3.5. An earlier split that retained the extra geometry copies took more total CPU in a five-pair trial. Timing varies under load. These numbers describe one construction routine. We did not measure frame rate or total city entry time here.

The two shoreline meshes retain 337,073 vertices, 125,290 triangles and 458 collision shapes. The complete city comparison matched all 1,328 geometries, 7,577,050 vertices, 3,825,015 triangles and 202,288,166 bytes checked. The production build measured 2,923,229 B of JS (+298), 181,280 B of CSS (unchanged) and 1,127,980 B across individually gzipped JS and CSS files at level 6 (+117).

## Mixture, RPM and fuel flow in Skyhawk Flight view · 2026-12-25

The Skyhawk initially required Full panel for fine mixture changes. The first compact version took 76 px of height at 400 × 320. The piston deck’s range rule also left the compact throttle with a handle and no track. After scoping that rule, the temporary row measures 36 px and both tracks are visible. With the mixture open at 400 × 320, 63.2% of the screen was clear of controls. At 320 × 480 it was 72.4%. The center test area stayed clear at all eight emulated sizes. With the mixture closed the ordinary 400 × 320 Skyhawk layout measured 72.5% clear.

In the 400 × 320 test, opening mixture kept the throttle at 34%. Moving mixture from 61% to 89% raised indicated RPM from 961 to 1,276 and fuel flow from 1.8 to 3.0 GPH. These are simulated instrument readings.

The production build measured 2,924,070 B of JS (+841), 182,169 B of CSS (+889) and 1,128,346 B across individually gzipped JS and CSS files at level 6 (+366).

## Flight menu taps with the yoke and rudder held · 2026-12-25

With the yoke and rudder held at 400 × 320, Chromium delivered clicks for 3 of 11 Skyhawk menu controls and 2 of 14 jet controls before the fix. The same check now registers 11 of 11 and 14 of 14. The complete eight-size run counted 200 taps with one event each. This checks dispatch, separate from the tests that actually open settings, enter and exit full screen or leave for the hangar. Touch hardware and system gesture handling remain unmeasured.

The production build measured 2,923,870 B of JS (−200), 182,169 B of CSS (unchanged) and 1,128,356 B across individually gzipped JS and CSS files at level 6 (+10).

## Frame parked cars around the studio shifter · 2026-12-25

At 320 × 480 and 400 × 320 two of 18 Integra body samples projected behind the studio shifter in the original WebGL view. With the updated framing no sample overlapped it. At 320 × 480 the sampled span remained 240 × 103 CSS pixels. At 400 × 320 it went from 206 × 91 to 204 × 90 px. The browser measured the projection and view matrices sent to the active shader.

A separate geometry test projects every fifth vertex of the Integra, Miata, Mustang, Mini and Carrera through four studio presets at four screen sizes. All 80 combinations cleared the controls. The fit reads the tool and camera bounds when the layout changes. The idle check recorded no new reads for those elements.

The production build measured 2,925,806 B of JS (+1,936), 182,169 B of CSS (unchanged) and 1,129,058 B across individually gzipped JS and CSS files at level 6 (+702).

## Larger gear and clutch buttons in the studio · 2026-12-25

Originally the smallest studio transmission buttons were 31 × 38 CSS pixels at 320 × 480 and 28 × 34 at 400 × 320. At 480 × 320, hits near the edges of Reverse and Neutral missed the intended key. The manual shifter also overlapped the camera selector at 1,260 and 1,280 px. All 56 Integra layouts had a small or obscured key.

With the revised layout, 112 cases passed across 28 viewport sizes, two gearboxes and two cars. Each button measured at least 44 × 44 CSS pixels and accepted hit tests at its center and near all four edges. The 32 shifts during held clutch tests each dispatched one command. These results cover Chromium touch emulation.

The production build measured 2,925,806 B of JS (unchanged), 182,259 B of CSS (+90) and 1,129,069 B across individually gzipped JS and CSS files at level 6 (+11).

## Inspect the vehicle with both hands on the controls · 2026-12-25

At 400 × 320 with throttle at 50% and the clutch fully down, none of the five tested actions received a click in the original Chromium run. Cutaway, Remove body, Labels, Next readings and Drive all used the browser’s native click. With the shared handler, each inspection tap fired once at the eight tested sizes, the lever and clutch readings held steady and a 35 px slide back to the starting point left Cutaway off. Entering Drive with the lever held reset the throttle target to zero.

The production build measured 2,925,626 B of JS (−180), 182,259 B of CSS (unchanged) and 1,129,060 B across individually gzipped JS and CSS files at level 6 (−9).

## Hangar actions with one finger on power · 2026-12-25

With the power lever held in Chromium at 400 × 320, none of seven hangar taps registered in the original test. The missed actions were Open cowling, Smoke, Runway, both jet engine switches, Gauges and Fly manually. The revised checks exercised the switches and inspection controls with the lever held at 50% at eight sizes on each aircraft. Each tested action produced one click. Both manual departures completed, the jet entered the runway at idle with its right engine off and the Skyhawk retained 50% throttle.

The production build measured 2,925,423 B of JS (−203), 182,259 B of CSS (unchanged) and 1,129,022 B across individually gzipped JS and CSS files at level 6 (−38).

## A clear Skyhawk engine view on short screens · 2026-12-25

At 400 × 320, only one CSS pixel separated the Skyhawk engine tools and color key from the stroke readings. All six part labels and four numbered cylinders overlapped controls or readouts. After folding the instruments, fitting the label layer to the canvas and rearranging the key, the gap measured 122 px with zero label conflicts. At 320 × 480 the gap grew from 29 to 207 px. The 568 × 320 case with simulated 44 px side insets and a 21 px home indicator had 101 px of clearance.

Across 36 Chromium layouts, all ten labels were present and clear of the reserved controls at the default angle. Cylinder badge centers differed from their projected WebGL coordinates by at most 0.30 CSS pixels. The check uses the camera matrices uploaded to the active shader, including the final canvas position after resizing.

The production build measured 2,925,621 B of JS (+198), 183,998 B of CSS (+1,739) and 1,129,359 B across individually gzipped JS and CSS files at level 6 (+337).

## Preserve power when leaving a flight tab · 2026-12-25

In 400 × 320 Chromium, a drag that crossed a tab change could still raise the Skyhawk throttle from 45% to 73% and 738 thrust from 48% to 84%. This happened with both emulated touch and mouse input. After the fix, moving and releasing the old contact left the levers at 45% and 48%. Mixture stayed at 60% and pitch trim at 2. Fresh drags and keyboard steps still worked.

The production build measured 2,925,967 B of JS (+346), 183,998 B of CSS (unchanged) and 1,129,445 B across individually gzipped JS and CSS files at level 6 (+86).

## Reuse the parked studio image · 2026-12-25

In a 390 × 844 emulated touch viewport with the engine off, Chromium recorded 60 clear passes over 60 animation callbacks for each of three stationary vehicles. It recorded 31,500 draw calls for the Integra, 61,260 for the Sierra and 5,040 for the Miata. All three now submit zero clears and zero draws over the same idle interval. Counts come from WebGL calls before the deterministic test driver suppresses work on unpresented frames.

After 60 idle callbacks, all 3,138,960 RGB pixels of eight presented Integra screenshots matched the previous studio. Preset changes, zoom, recentering, cutaway and starting the engine drew new frames on each model. The Integra also redrew for panel motion, clutch and shift input. This measures submitted work and image retention in emulation. Frame pacing, energy and thermal behavior still need device measurements.

The production build measured 2,926,800 B of JS (+833), 183,998 B of CSS (unchanged) and 1,129,722 B across individually gzipped JS and CSS files at level 6 (+277).

## Vertical speed on a small flight display · 2026-12-25

The previous instrument strip hid vertical speed in five of eight reference viewports on each aircraft. With the new layout both aircraft passed 70 geometry cases apiece, including simulated cutouts and values of 358 kt, heading 359°, 39,000 ft and −12,000 ft/min. At 400 × 320 the instrument height stayed at 36 CSS pixels. The runway check left 72.5% of the Skyhawk view and 73.5% of the jet view clear with standard controls.

Across 260 Flight view checks with standard and larger controls, the smallest clear area was 70.1%. No checked layout placed a control across the middle of the horizon. At 400 × 320 on final, the instruments showed a Skyhawk descent of 343 ft/min and a jet descent of 723 ft/min.

The production build measured 2,926,800 B of JS (unchanged), 184,374 B of CSS (+376) and 1,129,794 B across individually gzipped JS and CSS files at level 6 (+72).

## Jet landing gear position and low approach alerts · 2026-12-25

At 400 × 320 before the change the jet had no approach alert when the pilot selected Gear UP at 452 ft. With the change Chromium displayed Lower gear, then Gear lowering when the handle returned to DN at 443 ft. The warning was still present at 438 ft and had cleared at 415 ft after deployment. At 400 × 320, the warning left 70.6% of the scene clear. The measured central horizon was unobstructed across eight sizes.

The production build measured 2,927,231 B of JS (+431), 184,544 B of CSS (+170) and 1,130,089 B across individually gzipped JS and CSS files at level 6 (+295).

## Port Alder navigation for the 738 · 2026-12-25

Port Alder was unavailable from both jet panels before this change. In Chromium, the map held a guided approach at 452 ft, ignored flight shortcuts while open and preserved a separate manual pause. The chart and aircraft marker fit all ten measured viewports. At 400 × 320, the chart measured 342 × 164 CSS pixels and the approach button was reachable above it. Full panel kept the route buttons reachable across 57 layouts. The cockpit and cabin passed the same sizes with the yoke on either side, plus 29 hangar and 29 gamepad sizes.

The production build measured 2,929,097 B of JS (+1,866), 185,645 B of CSS (+1,101) and 1,131,194 B across individually gzipped JS and CSS files at level 6 (+1,105). The jet requests the chart module and stylesheet when the map opens. A second browser pass checks the gap between the destination and approach labels. The final CSS adjustment also changed the link order of two existing jet stylesheets during bundling. Compiled JavaScript matched after normalizing asset filenames.

## Readable glide path lights from the start of jet final · 2026-12-25

At 2,660 m the original four-lamp signal passed zero of 72 color checks. Delaying the fade gave 42 correct groups. Allowing a minimum glow radius gave 62. On compact displays adjacent lights could still fall in the same pixel. With a minimum apparent spacing as well, Chromium read all 72 groups correctly at 2,660 m and all 72 at 763 m. The isolated scene retained two draw calls. The test covers 2°, 3° and 4° approaches, Runways 18 and 36, day and night and six viewport and pixel ratio combinations.

The actual city approach was compared separately with the earlier instrument change. At 400 × 320, 27 pixels in the central portion of the scene changed by more than 25 levels in at least one RGB channel. They occupied an 11 × 3 pixel region beside the runway. No additional screen controls are needed.

The production build measured 2,929,379 B of JS (+282), 185,645 B of CSS (unchanged) and 1,131,302 B across individually gzipped JS and CSS files at level 6 (+108).

## Independent touch rudder response · 2026-12-25

Before tuning, a touch halfway from neutral to the stop gave 40% rudder on both aircraft. The defaults reproduce the previous curve at all 201 sample positions. With no dead zone the same half throw gave 19% at 0.5× and 66% at 2×. At a 25% dead zone, 20% travel gave zero in either direction, and both stops reached 100%. The settings stayed accessible in eight viewports per aircraft. The browser restored the Skyhawk settings in the 738 and verified Reset defaults.

The production build measured 2,929,882 B of JS (+503), 185,645 B of CSS (unchanged) and 1,131,470 B across individually gzipped JS and CSS files at level 6 (+168).

## Shorter pauses while building the Glasshouse balcony · 2026-12-25

Across eight pairs of fresh Node processes in alternating order, the median longest balcony step fell from 997.83 ms to 193.74 ms of thread CPU time. The original single step became 68. The peak fell in every pair. Median total CPU time fell from 997.83 ms to 503.80 ms, with two of the eight pairs slower overall. Other tests shared the host during measurement. These times describe isolated construction, excluding rendering and texture uploads.

Every run matched the original 18 meshes, 232,694 vertices, 94,988 triangles and 12 collision shapes. The comparison covered positions, normals, colors, indices and solid coordinates. The production build measured 2,930,097 B of JS (+215), 185,645 B of CSS (unchanged) and 1,131,552 B across individually gzipped JS and CSS files at level 6 (+82).

In the 390 × 844 Chromium cancellation and retry check, the drive retry took 535 batches of animation callbacks. On this heavily shared host, batches totaled 59,800 ms with a longest batch of 4,860 ms. The first batch on returning to the loaded scene took 247 ms. These figures cover the whole scene, exclude time between callbacks and GPU rasterization, and are not phone load times.

## Responsive airfield painting during first entry · 2026-12-25

The previous airfield builder performed 64,595 rectangle and text operations in one step. Chromium measured 80 generator steps including completion and a peak of 1,801 operations. The total stayed at 64,595. The loader can run more than one step in its 12 ms budget. The paint counter excludes texture uploads and rendering.

The before and after comparison read all 5,373,952 RGBA pixels across four canvases and compared 81 geometry buffers, including the colors for the 13,456 mountain vertices. Every value matched. The production build measured 2,930,457 B of JS (+360), 185,645 B of CSS (unchanged) and 1,131,693 B across individually gzipped JS and CSS files at level 6 (+141).

In the 390 × 844 Chromium cancellation and retry check, the Skyhawk retry took 557 batches of animation callbacks. On this heavily shared host, batches totaled 69,737 ms with a longest batch of 7,410 ms. The first batch on returning to the loaded scene took 426 ms. These figures cover the whole scene, exclude time between callbacks and GPU rasterization, and are not phone load times.

## Flare and touchdown guidance during manual landing · 2026-12-25

At 400 × 320 the guided 738 reached 4 ft at 132 kt before manual handoff. The pilot saw Idle · Flare and a measured touchdown of 191 ft/min. Live vertical speed returned to zero. The landing roll kept 70% of the canvas free of control rectangles and the center clear. The Gear contact released without activating reverse. The test pressed Spoilers and Rev with the wheel brake held, paused, resumed, reduced speed, parked and stowed both devices.

On Skyhawk short final the expanded view held Flare at 10 ft at an indicated 11 ft. The compact and expanded runs both showed the new cue during the flare and displayed 130 and 154 ft/min respectively on touchdown. Each run stopped, parked, shut the engine down and restarted the exercise.

The production build measured 2,931,175 B of JS (+718), 185,715 B of CSS (+70) and 1,131,979 B across individually gzipped JS and CSS files at level 6 (+286).

## Shorter construction steps in downtown hotel lobbies · 2026-12-25

A trace of the 694 downtown steps identified hotel interiors at steps 166, 307 and 476. The four hotel templates now take 40 steps in place of four. The comparison matched all 48 mesh names and transforms, 542,192 vertices, 351,864 triangles and the position, normal, color, UV and index buffers. Canvas text and painting were excluded from this measurement.

With eight alternating pairs of fresh Node processes, the longest step improved in seven pairs, with a median of 321.96 ms before and 254.51 ms after. Median total thread CPU time rose from 848.55 to 997.49 ms on the shared host. A second comparison in one process used two warmups and 12 alternating pairs with garbage collection before each sample. Geometry allocations fell from 11,362 to 10,793. The median longest step fell from 159.77 to 119.57 ms and median total CPU time from 491.83 to 421.57 ms. Eleven of twelve peaks and nine of twelve totals improved. Cold entry time on hardware is still unknown.

The production build measured 2,931,339 B of JS (+164), 185,715 B of CSS (unchanged) and 1,132,105 B across individually gzipped JS and CSS files at level 6 (+126).

## Engine RPM in Road view on narrow phones · 2026-12-25

In the initial layout sweep, RPM was hidden in 26 of 56 viewport and inset cases. With the revised layout it was visible in all 56. For each case Chromium checked six combinations covering manual drive, parked reverse, the rear camera, backward motion, a slide and long readings up to 198 mph and 8,900 RPM. The strip stayed 36 CSS pixels tall at 320 × 480 and 400 × 320. An initial draft ran 2 px wide at 320 × 480. Smaller gaps corrected it without changing button sizes.

The production build measured 2,931,339 B of JS (unchanged), 186,263 B of CSS (+548) and 1,132,193 B across individually gzipped JS and CSS files at level 6 (+88).

## Optional pitch assistance for the 738 flare · 2026-12-25

Fifty deterministic 738 simulations covered five handoff times, five delays before idling and both assistance settings. In the earliest handoff with a centered yoke and immediate idle at the flare cue, sink at wheel contact fell from 763 to 197 ft/min. Delaying the thrust reduction by 0.5 or 1.5 seconds gave 322 and 590 ft/min with assistance. These results apply to the simulated Final exercise.

In two Chromium runs, touch takeover began at 453 ft. The centered yoke without assistance gave 766 ft/min on contact. After enabling assistance, overriding with a finger and releasing the yoke before touchdown, the result was 190 ft/min. The two runs differ in yoke input, so the paired simulations above provide the controlled comparison. The runway center remained clear in all eight assisted views. At 400 × 320, controls left 70.6% of the scene open.

The production build measured 2,932,876 B of JS (+1,537), 186,263 B of CSS (unchanged) and 1,132,744 B across individually gzipped JS and CSS files at level 6 (+551).

## Share identical artwork across the city’s hotels and offices · 2026-12-25

A Chromium comparison of 254 lobbies and four suites checked 738 lettering plates, 258 landscapes and eight valet signs. Canvas pixels, positions, UVs, world transforms, color spaces and anisotropy matched across all 1,004 placements. The number of painted canvases fell from 136 to 60. With all suites visited, their raw RGBA size fell from 81,051,648 B to 26,136,576 B, a saving of 54,915,072 B. Before visiting a suite the saving was 48,623,616 B. These byte counts exclude mipmaps, browser storage overhead and GPU allocations.

At the Cassia Grand driveway, all eight street captures matched the earlier hotel checkpoint below the top 55 pixels. Four screens matched across the entire frame. On the other four the only differences were confined to the updated RPM strip.

The production build measured 2,933,065 B of JS (+189), 186,263 B of CSS (unchanged) and 1,132,827 B across individually gzipped JS and CSS files at level 6 (+83).

## Prepare outdoor parking signs as the player approaches · 2026-12-25

Across the 19 outdoor levels, the sign canvases required 181,370,880 raw RGBA bytes at construction before the change and 25,657,408 after it. This defers 155,713,472 B. After visiting every level the total returns to the original size. Entrances and underground garages are outside this measurement.

Chromium compared the original and updated atlas pixels, UVs, occupied and vacant WebGL frames and the second draw. All 19 levels matched. The normal approach finished in 136 steps. Median time per preparation step was 0.2 ms and the longest was 89.5 ms on a shared host. The longest first-draw callback then took 0.1 ms. A jump after one step per lower level had a 40.4 ms maximum first-draw callback. Direct jumps with no preparation reached 452.4 ms. These measurements cover JavaScript callbacks, excluding GPU upload, frame completion and other city work. They do not establish a phone frame rate.

The production build measured 2,933,662 B of JS (+597), 186,263 B of CSS (unchanged) and 1,133,197 B across individually gzipped JS and CSS files at level 6 (+370).

## Keep the runway in sight while choosing a camera · 2026-12-25

With the 738 camera picker open at 400 × 320, the area from 25% to 75% of the width and 28% to 60% of the height had 61.5% of its sample points behind the picker. At 320 × 480 that figure was 38.5% and camera choices wrapped to two rows. The Skyhawk results were 61.5% and 12.8% respectively.

The updated picker covered zero sample points in that area over 390 layout cases. The sweep included both cockpits and the 738 cabin, 65 viewport and safe-area combinations per view and two control layouts. The second used large controls, swapped hands and the largest edge inset. It checked the centers of the visible buttons, label fit, overlap and a clear path to the scene center. The layout sweep ran before the first animation callback. Twenty-four separate WebGL captures checked the rendered views.

The production build measured 2,933,773 B of JS (+111), 187,674 B of CSS (+1,411) and 1,133,487 B across individually gzipped JS and CSS files at level 6 (+290).

## Skyhawk approach and landing surface · 2026-12-26

In a fixed-step Skyhawk approach with one second of 25% rudder, the aircraft reached 10 ft at 24.1 m from the centerline. The runway extends 16 m to each side. The previous guidance still requested a flare. A Chromium touch run with 46% rudder showed Go around at 48 ft and 65 kt. Nine rendered sizes kept the prompt visible. Continuing down gave Off runway at 310 ft/min. A separate centered run in the compact layout touched down at 130 ft/min, braked to a stop and shut down.

The production build measured 2,934,331 B of JS (+558), 187,674 B of CSS (unchanged) and 1,133,673 B across individually gzipped JS and CSS files at level 6 (+186).

## Independent touch pedal response · 2026-12-26

Tests checked both endpoints and 200 travel intervals for each of 11 midpoint values. At one quarter travel the two extremes give 6.25% and 43.75% pressure before rounding. In Chromium at 400 × 320, half travel gave 50% on both stock pedals. After changing the midpoints to 25% and 75%, the Integra reported 25% gas and 75% brake at the same finger positions. In Neutral, the engine read 2,184 rpm at 25% gas. Eight views checked the city center and control access with the pedal held.

The production build measured 2,935,139 B of JS (+808), 187,674 B of CSS (unchanged) and 1,133,916 B across individually gzipped JS and CSS files at level 6 (+243).

## A clear centerline before Skyhawk engine start · 2026-12-26

From the Skyhawk pilot seat, ray tests sampled 13 horizontal directions across ±6° and 17 vertical directions across ±8°. At zero crank angle the propeller blocked 63 of 221 directions, nine directly ahead. At 90° all 221 were open. The test still measures the previous angle as a control. A separate test tracked crank phase at 90 Hz through ignition, shutdown and a stationary tick.

Eight Chromium cockpit images sampled the vertical centerline between 32% and 36% of screen height. The blade’s dark color appeared at all 195 sampled pixels before the change and none afterward. The comparison used the same open camera menu, daylight and fresh start on runway 36.

The production build measured 2,935,159 B of JS (+20), 187,674 B of CSS (unchanged) and 1,133,928 B across individually gzipped JS and CSS files at level 6 (+12).

## Vertical dead zone for one-thumb driving · 2026-12-26

With a centered touch on a 96 px stick, the available downward travel is 36 px. Moving down by 8 px while turning applied 4% brake and cleared a 60% gas pedal in the default model. With a 32% dead zone the same movement kept full pedal authority. Tests sampled 201 positions at each of four dead zones, including both stops. On a 400 × 320 Chromium viewport, steering 25 CSS pixels sideways and 10 down applied 9% brake and canceled a held pedal at the default dead zone. At 40% the same motion preserved 50% gas and 0% brake at all eight sizes. Moving to the bottom of the stick cut power and gave 100% brake in every layout.

The production build measured 2,935,760 B of JS (+601), 187,674 B of CSS (unchanged) and 1,134,057 B across individually gzipped JS and CSS files at level 6 (+129).

## Keep pedal labels readable throughout their travel · 2026-12-26

A Chromium layout sweep measured the bounding boxes of all three text lines at every integer pressure from 0 to 100. Across two pedals and eight sizes that gave 1,616 positions. The previous full-width mark intersected the percentage 324 times, the name 276 times and the hold text 264 times. The new edge marks had zero intersections. This sweep sampled CSS geometry before the city started. Separate WebGL captures checked the gas pedal held at 25% during live simulation.

The production build measured 2,935,760 B of JS (unchanged), 187,836 B of CSS (+162) and 1,134,088 B across individually gzipped JS and CSS files at level 6 (+31).

## Paint Glasshouse interiors in smaller loading steps · 2026-12-26

A Chromium comparison with the previous build counted the same 233,315 fillRect calls over 76 steps including assembly, up from five steps. The peak fell from 63,553 calls to 4,835 per step. Canvas pixels, UVs, transforms and the first two rendered frames matched. A touch jump to the house triggered no further 2D painting for the eight canvases. Waiting until the player approached caused all eight canvases to paint on arrival in a trial, so the final build finishes this work during loading.

Three city visits per mode left one canvas and two model requests per page. On each return to the studio, Chromium reported 343.21 MB of backing storage for driving, 337.95 MB for the Skyhawk and 333.92 MB for the 738, matching the previous build. These are emulated browser measurements. The smaller steps do not guarantee a frame time or a reduction in memory on a phone.

The production build measured 2,936,122 B of JS (+362), 187,836 B of CSS (unchanged) and 1,134,252 B across individually gzipped JS and CSS files at level 6 (+164).

## Ask for directions while walking · 2026-12-26

In Chromium touch emulation, holding Forward blocked Listen in before the change. With the same gesture the second finger now opens the chat, asks both questions, saves the Alder Motors route and dismisses the answer. With the updated reply and layout the unobstructed share at 400 × 320 rose from 44.1% to 59.9%. At 320 × 480 it rose from 54.3% to 62.6%. The 4 px sampling grid found no controls in the center of the view for that reply in all eight sizes. At 320 × 480 the old Forward and Backward buttons were more than 150 px apart. They now occupy two adjacent 44 px rows with a 4 px gap.

The production build measured 2,936,159 B of JS (+37), 189,189 B of CSS (+1,353) and 1,134,522 B across individually gzipped JS and CSS files at level 6 (+270).

## Release walking inputs independently · 2026-12-26

In a Chromium touch run at 400 × 320 the previous walker stopped as soon as either the matching key or the finger was released. Lifting just one of two contacts on Forward also stopped movement. Tests on the Glasshouse driveway cover all three cases across eight sizes. After one input ended, six 50 ms frames at 2.35 m/s moved the player 0.705 m. Eight additional frames with no inputs left the distance unchanged. The return check requires a final position within 2 cm of the start. The original downtown test sometimes encountered an obstruction on the return path. The driveway isolates movement from downtown traffic.

A separate 24-case test measured zero displacement over 1.2 seconds after opening the aircraft chooser by touch, opening it with a held walking key or changing orientation. Opening the map also stopped the walker in all eight sizes.

The production build measured 2,936,835 B of JS (+676), 189,189 B of CSS (unchanged) and 1,134,837 B across individually gzipped JS and CSS files at level 6 (+315).

## Keep fine driving control when changing Shift keys · 2026-12-26

Recorded with an Integra in Neutral and touch emulation enabled in Chromium. Releasing one of two Shift keys while holding W previously gave 100% throttle, 6,483 rpm and 100% on the next brake request. In the same sequence with both release orders the engine reported 30% throttle, 2,475 rpm and 32% brake. Releasing the last Shift increased the held brake to 100%. A separate input test measured steering at −0.5 with either key held and −1 with both released. The touch pedal labels in this build show the separate touch requests.

The production build measured 2,936,911 B of JS (+76), 189,189 B of CSS (unchanged) and 1,134,871 B across individually gzipped JS and CSS files at level 6 (+34).

## Show keyboard commands on the road controls · 2026-12-26

Chromium previously showed 0% on the throttle with a 30% keyboard command in Neutral. The updated wheel and accessible sliders reported −50% steering and 30% gas, followed by 32% braking and zero gas. The drivetrain reported the same pressures across eight sizes. Releasing the last Shift changed the display to full lock and 100% brake. A focused gas pedal returned to 5% after releasing W and to zero on arrow release. Repeated reads without new input kept the same command object in a unit test.

The production build measured 2,937,260 B of JS (+349), 189,189 B of CSS (unchanged) and 1,135,020 B across individually gzipped JS and CSS files at level 6 (+149).

## Call a missed 738 approach before the flare · 2026-12-26

At 9 m altitude, the previous 738 showed Idle · Flare while facing away from runway 36 or with only 3 m of runway left. Both test cases ended in a runway excursion. In a separate manual approach, a one-second 15% rudder input produced a lateral miss. A warning at 50 ft left too little time to recover after a 2.5 s delay. With the earlier cue at 98.9 ft, full power and a 70% pull for 1.5 seconds gave a minimum of 43 ft and a climb of 650 ft/min six seconds after the response began.

Chromium touch emulation recorded 14% rudder and Go around at 100 ft. Eight sizes left the center clear and at least 70.6% of the screen unobstructed. After the same delay, touch input recovered the jet to 72 ft at 794 ft/min. Retrying restored the final at 454 ft. Centered approaches touched down at 190 ft/min with flare assist and 766 ft/min with it off.

The production build measured 2,937,464 B of JS (+204), 189,189 B of CSS (unchanged) and 1,135,088 B across individually gzipped JS and CSS files at level 6 (+68).

## Pick up a held gas pedal without changing pressure · 2026-12-26

In Chromium emulation at 400 × 320, a new touch near the top of a held gas pedal took the default command from 50% to 100% and engine speed in Neutral from 3,620 to 6,495 rpm. With relative dragging enabled the same touch held 50% and 3,620 rpm. Eight sizes checked both endpoints and a second finger on Brake. The old gas contact could not restore power after brake release.

The production build measured 2,938,478 B of JS (+1,014), 189,189 B of CSS (unchanged) and 1,135,394 B across individually gzipped JS and CSS files at level 6 (+306).

## Keep full 738 braking during keyboard shortcuts · 2026-12-26

At 60 kt with idle engines on a dry runway, a full brake request in the model stopped the 738 in 126.9 m. Holding Shift used to extend that to 360.9 m. The updated regression gives exactly the same distance in both cases. In a separate Chromium touch run, the pilot cut thrust at 59 kt after 11 seconds of acceleration. After six seconds of full wheel braking with Shift held, the old build read 54 kt and the new build read 24 kt. The clear area at 400 × 320 was 73.3% with the brake held. These measurements describe the simulation.

The production build measured 2,938,582 B of JS (+104), 189,189 B of CSS (unchanged) and 1,135,445 B across individually gzipped JS and CSS files at level 6 (+51).

## Show keyboard brake and rudder commands in both aircraft · 2026-12-26

In touch Chromium, both aircraft initially reported 0% braking and 0% rudder with Shift, X and E held. The new readings were 34% and 34% right in the 738 and 30% and 24% right in the Skyhawk. Both reached 100% on release of Shift. A single arrow step remained 5% when X was released, followed by zero pressure on arrow release. The compact views retained an unobstructed central runway in sixteen captures.

The production build measured 2,938,956 B of JS (+374), 189,189 B of CSS (unchanged) and 1,135,589 B across individually gzipped JS and CSS files at level 6 (+144).

## Shorten the longest Ridge Highway loading steps · 2026-12-26

Two profiles of the simulated city identified repeated long calls on the detailed ridge road. Eight fresh-process pairs in alternating order measured CPU time on the Node thread building those tiles, excluding real canvas drawing and GPU work. The median longest step fell from 370.71 to 93.42 ms (74.8%). Median total time fell from 1,467.05 to 896.40 ms (38.9%). Both improved in all eight pairs. The builder went from 39 to 258 steps including completion. The 38 meshes, 600,888 vertices and 336,348 triangles matched across all vertex attributes and indices.

In Chromium, the peak number of rectangle fills between yields fell from 76,072 to 1,536. The total stayed at 76,072. The entire 1024 × 1024 canvas and six WebGL frames at three locations matched the previous output. These are development host measurements. A physical phone may spend different amounts of time on uploads, drawing and input.

On a 390 × 844 emulated phone, leaving during the Highlands stage issued no new vehicle downloads and restored the original storage listener count. Retrying Drive took 526 callback batches. On the shared test host the batches totaled 39,501 ms with a longest batch of 6,587 ms. The first callback after returning to the loaded city took 1,896 ms. These timings include host contention and exclude time between callbacks and GPU rasterization.

The production build measured 2,939,104 B of JS (+148), 189,189 B of CSS (unchanged) and 1,135,664 B across individually gzipped JS and CSS files at level 6 (+75).

## Change gear while keeping fine braking · 2026-12-26

With Shift held in Chromium, the browser reported !, @ and # for the first three number keys. The previous automatic stayed in Drive. The updated version selected Reverse, Neutral and Drive in order. With a finger holding the clutch at 100% and fine braking at 32%, period, comma, 3 and 1 changed the manual gears from 1 to 2, 1, 3 and 1. Earlier all four presses left the transmission in first. Eight emulated sizes kept both controls engaged throughout.

The production build measured 2,939,254 B of JS (+150), 189,189 B of CSS (unchanged) and 1,135,736 B across individually gzipped JS and CSS files at level 6 (+72).

## Match seat zoom to finger movement · 2026-12-26

At 320 × 480 a pinch from 50 to 90 CSS pixels previously magnified both aircraft views by 1.9962× and Driver view by 2.0874×. All three now measure 1.8× on the WebGL projection matrix. The aircraft field angle changed from 72° to 43.96° and the car from 84° to 53.15°. Across eight emulated sizes the bearing stayed fixed to six decimals while the steering wheel or right rudder stayed engaged. Releasing the fingers, panning, double-tapping, wheel zoom and seat reentry passed.

The production build measured 2,939,376 B of JS (+122), 189,189 B of CSS (unchanged) and 1,135,763 B across individually gzipped JS and CSS files at level 6 (+27).

## Give Back time to receive a press during city entry · 2026-12-26

Chromium once spent 3,978 ms inside the 8,192 × 512 runway upload on a 390 × 844 Drive entry. In a separate test the isolated runway upload took 47–342 ms. A trial with willReadFrequently preserved every runway pixel and the 400 × 320 WebGL frame. In two full entry pairs it offered no consistent improvement, so the canvas settings are unchanged. A WebGL fence after compilation then measured 1,623 ms of earlier queued work across 38 nonblocking polls. The upload took 492 ms in that trial.

Three pairs alternated fresh Chromium processes at 400 × 320 with simulated touch and software WebGL. The benchmark drives the production callbacks on native frames and counts draw submissions without rasterizing them. These are medians in ms from the final build.

| Drive entry | Previous | Updated |
| --- | ---: | ---: |
| Longest upload callback before drawing | 4,154 | 787 |
| Longest first view callback | 4,154 | 4,328 |
| Time inside first view callbacks | 10,174 | 7,859 |
| Elapsed first view | 15,643 | 12,886 |
| Elapsed whole entry | 66,703 | 66,843 |

Every pair had a shorter peak upload callback. The first draw still blocked input, and the median longest first view callback grew by 174 ms. Overall entry time varied on this shared host. The figures do not establish a whole-entry speedup. Leaving Drive with a fence held pending released it exactly once. Reusing the resident city took 27 callback batches. Leaving the Skyhawk during uploads and reopening took 20. In eight separate rendered 738 Nose views the clear area ranged from 71.1% to 91.3% with no obstruction sampled at the horizon.

Before the extra handoff frame, a real-time 738 test delivered pointer down 3,815 ms late to the scene under Back. A trace showed two animation callbacks before dispatch. The controlled test with a 27 ms gap between callbacks reproduced the failure. After the fix, Back received pointer down, release and click on three consecutive held presses. The delivery delays were 9,992, 6,590 and 7,078 ms. These measurements confirm the target under load, and also show the need to reduce the final drawing stall.

The production build measured 2,939,742 B of JS (+366), 189,189 B of CSS (unchanged) and 1,135,924 B across individually gzipped JS and CSS files at level 6 (+161).

## Set wheel brake pressure at half travel · 2026-12-26

Simulated taxi tests started both aircraft on dry pavement at 8 m/s (15.55 kt), idle power, Park released. After one second at half brake travel with the 25%, 50% and 75% settings, the Skyhawk was moving at 12.89, 10.57 and 8.24 kt. The 738 was moving at 14.09, 12.55 and 11.01 kt. At full travel all settings produced 5.90 kt in the Skyhawk and 9.47 kt in the 738. Each trial used 90 simulation steps.

The previous build reported 50% at half travel in both aircraft. The updated Flight view and Full panel responded to the midpoint setting with right rudder held. The browser exercised full and zero travel, keyboard override, cancellation, release, changing aircraft and restoring defaults. These checks used touch emulation in Chromium.

The production build measured 2,940,289 B of JS (+547), 189,189 B of CSS (unchanged) and 1,136,135 B across individually gzipped JS and CSS files at level 6 (+211).

## Park the Skyhawk with the engine off · 2026-12-26

After a mixture cutoff at rest the previous Flight view omitted Park. The Full panel confirmed that the parking brake was off. At eight emulated sizes, both normal and large controls now supported setting Park before restart and restarting before setting Park. Half the runs used each sequence. The wheel brake stayed held through every tap and released on lift. Checks included the throttle bounds, button hit testing and the clear area in front of the pilot.

The production build measured 2,940,494 B of JS (+205), 189,437 B of CSS (+248) and 1,136,255 B across individually gzipped JS and CSS files at level 6 (+120).

## Give turn signals room on short phones · 2026-12-26

With default controls in Road view at 400 × 320, the Integra’s signal buttons grew from 28 to 44 CSS pixels wide. Steering stayed 94 × 96, the brake 44 × 96, the horn 44 × 44 and the automatic shifter 184 × 46. Clear screen area fell from 62.9% to 61.3% with no controls in the center. At 430 px wide the signals grew from 32 to 44 px, at 470 px from 39 to 44 px. At 497 px the layout stayed the same. Measurements used Chromium touch emulation.

The first trial left the automatic buttons at 42 px when the driver requested a 64 px inset at 470, 480 and 496 px of stage width. Applying the 44 px minimum to both rows protects Reverse, Neutral and Drive as well as the signals. The shifter passed 48 sizes with both steering positions, both control sizes and both transmissions. The map and sightline checks covered 57 combinations per transmission, including simulated safe areas. The minimum clear area was 61.3% for both. The touch sweep now includes a 480 × 320 layout.

The production build measured 2,940,494 B of JS (unchanged), 189,834 B of CSS (+397) and 1,136,292 B across individually gzipped JS and CSS files at level 6 (+37).

## Spread shader checks across city loading frames · 2026-12-26

A 390 × 844 Drive trace recorded 1,068 submissions in the first draw. The callback took 3,836 ms. WebGL spent 1,618 ms reading 71 program logs, 978 ms reading 142 shader logs and 311 ms querying program parameters. Uploading 24,054,640 bytes across 866 buffers took 122 ms inside bufferData. Of the 71 programs, 67 had already been linked before drawing. This trace counted submissions without rasterizing them.

Three alternating pairs ran at 400 × 320 using fresh Chromium processes, simulated touch and software WebGL. Each used native frames and counted submissions without rasterization. Times below are medians in milliseconds.

| Drive entry | Previous | Updated |
| --- | ---: | ---: |
| First draw callback | 3,487 | 426 |
| Longest first view callback | 3,492 | 1,075 |
| Longest material callback | 1,591 | 1,075 |
| Longest upload callback | 1,535 | 784 |
| Time inside first view callbacks | 10,012 | 7,070 |
| Elapsed first view | 17,200 | 15,246 |
| Elapsed whole entry | 74,231 | 65,304 |

All three pairs shortened the first draw and the longest first view callback. Median material preparation callbacks rose from 61 to 200. One whole entry took longer and elapsed times varied widely under concurrent load. The results show shorter uninterrupted work on this machine. They do not predict startup time or FPS on a phone.

The first comparison with rasterization enabled ran alongside other tests. The first draw fell from 4,446 to 1,339 ms, but total entry took 147,057 ms versus 85,322 ms previously. A second series used three alternating pairs under lighter load. The first previous-build sample overlapped the end of a flight test. No other browser tests ran during the remaining five samples.

| Drive with rasterization, median ms | Previous | Updated |
| --- | ---: | ---: |
| First draw callback | 2,497 | 467 |
| Longest first view callback | 2,497 | 648 |
| Longest upload callback | 172 | 550 |
| Time inside first view callbacks | 4,614 | 4,306 |
| Elapsed first view | 26,897 | 21,383 |
| Elapsed whole entry | 48,184 | 39,024 |

All three pairs shortened the first draw and longest first view callback. The longest upload grew in all three. Whole entry time improved twice and regressed once, with the update taking 36,751–53,775 ms. This supports a responsiveness improvement on software WebGL. A single call can still block for hundreds of milliseconds. Check on mobile GPUs before drawing conclusions about overall startup.

Leaving after one log check and returning to the resident city finished 67 checks before the first driving frame. With a held touch on Back in the 738, the dialog received all three events even when pointer down arrived 2,609 ms late. The eight rendered road layouts had a clear center.

The production build measured 2,940,658 B of JS (+164), 189,834 B of CSS (unchanged) and 1,136,315 B across individually gzipped JS and CSS files at level 6 (+23).

## Let the Skyhawk instruments rest in the hangar · 2026-12-26

A production React commit hook counted UI commits on the Skyhawk page in touch Chromium. Each sample advanced the simulator by 60 ms and waited two native animation frames for React. Each of four stationary intervals went from 30 commits in 30 callbacks to zero. The checks covered a cold start with ignition off, release of the wheel brake, completion of flap travel and the final stop after running. The running engine produced 10 commits in 10 callbacks on both builds. Both showed 24% throttle and 1,065 RPM after the same keyboard and starter inputs. Commit counts measure UI work only.

An early screenshot probe suppressed the second WebGL draw after a toolbar change and showed an empty hangar. The capture now preserves all submitted frames after resizing and checks for real draw calls. All eight emulated sizes showed the aircraft after settling.

The production build measured 2,940,982 B of JS (+324), 189,834 B of CSS (unchanged) and 1,136,478 B across individually gzipped JS and CSS files at level 6 (+163).

## End a thrust drag when a dialog takes focus · 2026-12-26

In an emulated 400 × 320 jet hangar, opening Flight control settings while holding the thrust lever and then moving the old pointer after closing changed thrust from 50% to 99%. This happened with both a touch and a mouse. With the change, the setting stayed at 50% on both input paths. Across eight sizes a second touch opened settings and a fresh drag and arrow key still moved thrust. Fine lever tests kept 42% through settings and 19% through engine details. On the runway the full panel held 50% through both settings and the city map.

The production build measured 2,941,143 B of JS (+161), 189,834 B of CSS (unchanged) and 1,136,526 B across individually gzipped JS and CSS files at level 6 (+48).

## Discard a hidden thrust control until the next press · 2026-12-26

Before the change, in a 400 × 320 emulated jet hangar, a second finger hid and restored the interface. Moving the original contact to the right changed thrust from 50% to 99%. A mouse kept the original 50% setting. The updated touch test held 50% at all eight sizes. New touch and keyboard commands changed power on return. A mouse retained 50% and Fine lever control retained 42%. In the full 738 panel on the runway, the previous drag left 50% in place. With Keep flight controls visible, the same yoke stayed mounted across hide and restore. At 400 × 320 hiding the toolbar added 44 px of stage height in both aircraft, including in the full 738 panel where the stage grew from 162 to 206 px.

The production build measured 2,941,147 B of JS (+4), 189,834 B of CSS (unchanged) and 1,136,529 B across individually gzipped JS and CSS files at level 6 (+3).

## Cancel a tap after its button disappears or a dialog opens · 2026-12-26

In a 400 × 320 touch session, six controls activated on releasing an old contact after Hide UI and Show controls. These were Left signal, Hazard lights, Horn, Parking brake, Stop engine and Driving controls. With the fix, all seven checks through Hide UI and six through the settings dialog ignored the old contact. All thirteen fresh taps fired once. In both sequences a 55% gas pedal, 55% brake or 83% steering input returned to zero. Further movement with the original finger kept all three neutral. With Keep driving controls visible, the sampled area clear of controls at 400 × 320 increased from 61.3% to 73% while retaining 77% steering and 100% braking.

The production build measured 2,941,058 B of JS (−89), 189,834 B of CSS (unchanged) and 1,136,549 B across individually gzipped JS and CSS files at level 6 (+20).

## Give flaps and trim larger touch targets · 2026-12-26

The previous larger flight layout gave each of the four flap and trim buttons 36 × 36 CSS pixels on all six phone sizes. They now measure at least 44 × 44. At 400 × 320 in the compact larger layout with adjustments open, the area clear of controls changed from 61.0% to 60.7% for both aircraft. The sampled center stayed clear. With the adjustment row closed, the larger layout left 70.1% clear in the Skyhawk and 71.1% in the 738. Each aircraft passed 65 viewport and safe-area checks at each size setting.

The production build measured 2,941,087 B of JS (+29), 190,172 B of CSS (+338) and 1,136,609 B across individually gzipped JS and CSS files at level 6 (+60).

## Keep unchanged studio readings in place · 2026-12-26

With the studio parked at 390 × 844 in touch Chromium, the Integra, Sierra and Miata each produced 30 drivetrain events in 30 callbacks spaced 60 simulated milliseconds apart. Each previously caused 15 React commits and 270 text mutations across the telemetry panel and time scale. All three now produced zero commits and zero text mutations with all 30 events intact. The Integra showed R, D CVT and M2 with 6MT after input. Each model updated the RPM display when started. The counts use stepped callbacks and give no device frame rate or battery estimate.

The production build measured 2,941,173 B of JS (+86), 190,172 B of CSS (unchanged) and 1,136,679 B across individually gzipped JS and CSS files at level 6 (+70).

## Refresh the 738 hangar gauges when readings change · 2026-12-26

At 400 × 320 in touch Chromium, each 30-callback sample used 60 ms simulated intervals. The hangar, cockpit, restored power and cutaway samples each went from 15 React commits to zero at steady power. The cockpit repainted its five screens on a shared 1280 × 256 canvas 15 times before and zero times after. WebGL still received 60 clear calls in both cockpit samples. The test increased power to 50%, cut and restarted the right engine, then cut fuel on the left while viewing Engine details. The displays updated under changing power. Frame counts used stepped time, with separate rendered captures for all eight sizes.

The production build measured 2,941,895 B of JS (+722), 190,172 B of CSS (unchanged) and 1,136,986 B across individually gzipped JS and CSS files at level 6 (+307).

## Keep flight settings usable with the yoke and rudder held · 2026-12-26

With the yoke and rudder held at 400 × 320, touch Chromium delivered no clicks for Nose, Reset defaults, Done or Close on either aircraft. All eight targets passed the hit test. With the fix, each aircraft accepted Nose, Performance, Reset defaults and dismissal at all eight sizes. Portrait runs used Done and landscape runs used Close. Both choices returned to Auto. Moving the original contacts after dismissal left the rudder at zero. Separate runs checked the native picker, keyboard steps and footer reach in all three simulators.

The production build measured 2,941,799 B of JS (−96), 190,172 B of CSS (unchanged) and 1,137,015 B across individually gzipped JS and CSS files at level 6 (+29).

## Adjust vehicle tuning while holding a pedal · 2026-12-26

At 400 × 320, opening Driving controls at 55% brake applied the full hold. The second finger could move Brake force to 160% but six taps on Reset defaults, Vehicle tuning, Reset tuning, Back, Vehicle tuning and Done produced zero clicks. The diagnostic used Enter after missed taps. In the updated touch Chromium check, all eight sizes completed that sequence by touch. The engineering slider matched the new brake force, reset returned it to 100% and moving the original pedal contact after Done left brake pressure at zero.

The production build measured 2,941,699 B of JS (−100), 190,172 B of CSS (unchanged) and 1,137,019 B across individually gzipped JS and CSS files at level 6 (+4).

## Change layout and input devices with fingers still on the controls · 2026-12-26

At 400 × 320, holding both flight axes prevented clicks on Keep flight controls visible, Center rudder on touch, Larger flight controls, Enable tilt and Connect gamepad in each aircraft. The initial touch Chromium check recorded 10 missed taps. The updated check exercises the checkbox and its label at eight sizes in each of the three simulators. It also swipes off and back, activates with Space, resets the layout and checks storage. Simulated calibration, connection and disconnection run at 400 × 320. Separate device checks cover touch takeover, loss of input, a 40° roll range and a 20° pitch range.

The production build measured 2,941,651 B of JS (−48), 190,172 B of CSS (unchanged) and 1,137,007 B across individually gzipped JS and CSS files at level 6 (−12).

## Expand flight menu and camera tap areas into clear space · 2026-12-26

At 400 × 320, the three top icons measured 36 × 36 px and the flight instrument strip was 36 px tall. The large setting missed 60 of 72 sample points in each aircraft. The probe checks each control at its center, edges and corners, then repeats with readings of 298 kt, 359°, 35,000 ft and −2,300 ft/min. With the fix, all 72 points reached their buttons. The layout sweep also covered simulated cutouts and the option to keep flight controls visible while hiding tools.

Across both aircraft at eight sizes, the measured area clear of visible controls stayed the same to 0.1 percentage point with flaps and trim open or closed. At 400 × 320 with larger controls at the default inset and the adjustment panel open, 58.9% of the scene stayed clear. Masking the full buttons including transparent margins gives 57.4%. The horizon remained clear. These estimates use the same four-pixel grid in touch Chromium.

The production build measured 2,941,651 B of JS (unchanged), 190,923 B of CSS (+751) and 1,137,153 B across individually gzipped JS and CSS files at level 6 (+146).

## Keep shared vertices in Port Alder traffic · 2026-12-26

In two full-city Node profiles, all 16 steps of the Vehicles phase exceeded the 12 ms loading budget. After separating model creation from registration the phase has 31 steps including completion. The fleet fixture counts 15 generated models and the two decoded traffic GLBs, including nearby and distant batches. Timing excludes decoding, canvas work and WebGL. The flight and driving scenes share this fleet.

| Geometry measurement | Before | After |
| --- | ---: | ---: |
| Traffic vertices before lighting preparation | 790,591 | 303,958 |
| Traffic buffer bytes before lighting preparation | 26,463,464 | 11,815,094 |
| Triangle corners across the 174 traffic batches | 790,605 | 790,605 |
| Resident city vertices | 7,577,050 | 7,158,943 |
| Resident city buffer bytes | 202,289,782 | 194,097,818 |
| Resident city triangles | 3,825,015 | 3,825,015 |

The traffic buffers shrank by 55.4% and the complete resident city fixture by 4.05%. The latter counts shared buffers once after packing and excludes the two asynchronously loaded models. These measurements overlap. Both comparisons matched the corresponding previous expanded geometry. Rendered street frames matched pixel for pixel across all eight sizes.

Six alternating pairs in fresh Node processes with browser tests running gave median CPU times of 1,049.31 and 1,281.43 ms for model construction, 208.00 and 180.16 ms for the longest step and 45.11 and 22.53 ms to register the two GLBs. In six more pairs after the browser runs, the same measurements were 1,006.42 and 2,527.92 ms, 141.84 and 1,279.53 ms, and 51.75 and 23.25 ms. The slowest step ranged from 71 to 2,559 ms on the updated build.

To isolate these spikes, another 12 paired runs alternated the two builds within one Node process per pair, model by model, reversing the order for every other pair. The sum of both new steps had a lower median for each model. Median total construction CPU time went from 1,051.93 to 969.29 ms and the median longest uninterrupted CPU step went from 215.70 to 202.39 ms. The worst updated model took 888 ms, including 872 ms creating the unchanged source object and 16 ms registering its parts. Both the previous and updated builds had isolated long steps across different models. The memory saving is reproducible. These variable timings leave the effect on phone entry time open.

On a 390 × 844 emulated display, Back during vehicle loading restored the storage listener count with no new model requests. The retry took 779 callback batches on the shared host, with 63,493 ms spent in callbacks, a longest batch of 2,614 ms and a 604 ms first callback on return. This timing excludes rasterization and the gaps between callbacks.

The production build measured 2,942,325 B of JS (+674), 190,923 B of CSS (unchanged) and 1,137,357 B across individually gzipped JS and CSS files at level 6 (+204).

## Expand Road view tap areas around the speed display · 2026-12-26

At 400 × 320 and 320 × 480, each of the five visible actions measured 36 × 36 CSS px. A center test passed but 40 of the 45 probe points missed. With Larger controls on, the new area reached all nine positions per action, out to 21 px either side of center on each axis. Both settings passed a 62-layout sweep covering six combinations of speed, direction, gear, parking brake, rear camera and a four-digit RPM reading. The layout sweep included simulated safe areas.

The first layout trial moved directions four pixels lower. It covered 37 center samples at 400 × 320. Removing that offset kept all eight route views clear at the center and let every sampled tap reach the map. Driving with automatic and manual controls also passed 57 layouts each. At 400 × 320, controls left 61.3% of the view clear while parked and 54.1% with directions. These measurements use a four-pixel grid and the visible button bounds. The transparent extra tap margins can intercept touches.

The production build measured 2,942,325 B of JS (unchanged), 192,580 B of CSS (+1,657) and 1,137,520 B across individually gzipped JS and CSS files at level 6 (+163).

## Keep steady steering and yoke tilt with sparse orientation readings · 2026-12-26

Touch Chromium received one neutral orientation event, a single change to 12° in landscape, then only simulated gravity updates at a nominal 50 ms interval. All three simulators previously reported signal loss after 1.8 s. At 2.45 s the updated road meter showed 40% after 50 motion events. Both aircraft reported 40% roll, 0% pitch after 53 and 52 events respectively. Reversing the reported gravity angle without a fresh orientation reading triggered signal loss in each case.

Confirmation runs at most once per 50 ms, using the existing motion listener and timeout. In the controlled smoothing test, 80 updates over four seconds produced fewer than 12 subscriber notifications per hold across three orientations and both gravity signs. A one-degree sensor difference still settled at the 15° orientation target. The touch browsers used synthetic events. Physical sensor cadence, battery consumption and hand movement remain unmeasured.

The production build measured 2,942,677 B of JS (+352), 192,580 B of CSS (unchanged) and 1,137,694 B across individually gzipped JS and CSS files at level 6 (+174).

## Choose and cancel Port Alder directions with another finger down · 2026-12-26

Before this change, seven two-finger taps on the open map produced no click in touch Chromium. The three road cases were Directions, Estate and Rain. In each aircraft the two cases were Sunset and Rain. In the updated build, all three maps accepted the time and weather changes once per tap, while both flight charts accepted runway 36 practice. A 28 px excursion and return over Directions produced no activation.

The driving regression selected Glasshouse with an existing brake contact, then ended guidance with a fresh brake contact. It verified the automatic hold during selection, the pressure on the live pedal through cancellation and release to zero in eight screen sizes. The destination test scrolls its target into view programmatically. A separate 400 × 320 swipe test on the next build, which has the same map, moved the road map 110 px, the Skyhawk chart 76 px and the 738 chart 107 px with a single finger. With a pedal finger still down all three moved 0 px. The new checks use simulated touches. There are no physical-device timing measurements.

The production build measured 2,942,271 B of JS (−406), 192,580 B of CSS (unchanged) and 1,137,683 B across individually gzipped JS and CSS files at level 6 (−11).

## Limit 738 turns by the runway grip left after braking · 2026-12-26

Measured at the beginning of a 1/120 s step, after setting the steering linkage and turn rate to the steady command for each speed. These are simulator measurements. At 60 kt and full rudder, the earlier model used the same 5.191°/s rate at every brake setting in either direction.

| Wheel brake | Dry turn rate | Wet turn rate |
| ---: | ---: | ---: |
| 0% | 5.191°/s | 5.191°/s |
| 60% | 5.191°/s | 4.616°/s |
| 100% | 2.577°/s | 1.907°/s |

A 10 kt taxi turn retained its 8.899°/s rate, including on a wet strip with full brakes. With the controls held through a stop from 10 kt, the dry run previously turned another 0.093° in the first second at rest. The new heading change was zero on both surfaces. The measured straight stopping distances from 60 kt remained 126.925777 m dry and 169.144841 m wet.

In touch Chromium a wet takeoff run reached 59 kt. Closing thrust and holding the right rudder and wheel brake for two seconds produced a displayed heading of 007° before and 004° after at the same 57 kt. At 400 × 320, 73.3% of the view remained clear. The central runway view passed at all eight sizes.

The production build measured 2,942,467 B of JS (+196), 192,580 B of CSS (unchanged) and 1,137,752 B across individually gzipped JS and CSS files at level 6 (+69).

## Bring the 738 stopping controls into reach during a rejected takeoff · 2026-12-26

On the previous build, a 738 pilot returning to idle during a takeoff run at 61 kt saw Taxi and no direct stopping controls in Flight view. The updated test presses the wheel brake, taps Spoilers and Rev with the other hand and confirms the reverse selection locks out forward thrust. At 400 × 320 the buttons measured 50 × 44 and 44 × 44 CSS px. All eight layouts kept the center clear with Larger flight controls and 64 px of requested inset. At the stop the same row offered Park and Stow.

The first large-control run targeted an offset from the native slider’s padding edge. That placed the touch outside the larger track. The test now uses the center height of the full control in viewport coordinates, including its transparent top border.

The production build measured 2,942,902 B of JS (+435), 192,580 B of CSS (unchanged) and 1,137,886 B across individually gzipped JS and CSS files at level 6 (+134).

## Scroll the Port Alder map while holding a pedal · 2026-12-26

The previous build scrolled 0 px in all three maps when a pedal gesture was already in progress. In touch Chromium at 400 × 320 the same swipe now moves the list 128 CSS px on the road, 89 in the Skyhawk and 120 in the 738. One-finger distances were unchanged at 110, 76 and 107 px respectively. Simulating a rotation between first contact and movement prevented all three drags. No swipe registered a destination click. Road map captures include eight viewport sizes.

The production build measured 2,943,982 B of JS (+1,080), 192,580 B of CSS (unchanged) and 1,138,261 B across individually gzipped JS and CSS files at level 6 (+375).

## Scroll Driving controls, Vehicle tuning and Flight controls with other fingers down · 2026-12-26

In Chromium at 400 × 320 the original lists moved 0 px in all four cases. With one finger still on the brake the Driving controls and Vehicle tuning lists now move 91 CSS px. With two fingers on the flight controls the same swipe moves the settings list 91 px in both aircraft. Across 32 swipes on eight screen sizes, movement ranged from 91 to 294 px. No checkbox or range value changed and Done was still reachable. A separate 400 × 320 touch check moved Distance from edges from 0 to 48 px and back to 16 in all three simulators. Steering response moved from 8 to 11 to 5 in Vehicle tuning.

The production build measured 2,944,126 B of JS (+144), 192,580 B of CSS (unchanged) and 1,138,282 B across individually gzipped JS and CSS files at level 6 (+21).

## Open the native Go to picker while other fingers stay on the controls · 2026-12-26

On the previous build at 400 × 320 Chromium had user activation but neither opened nor focused the Go to list in any of the four panels. With the new handler all 32 combinations of panel and viewport opened and focused the native picker with the other fingers down. The test used End and Enter to choose the last entry in the browser popup. It verified focus, visibility above the footer and no preference writes. A 35 px drag out and back in each panel did not open the picker. The native popup is outside the captured page. The screenshots show the selected section after confirmation.

The production build measured 2,944,284 B of JS (+158), 192,580 B of CSS (unchanged) and 1,138,316 B across individually gzipped JS and CSS files at level 6 (+34).

## Share painted cap centers without softening edges · 2026-12-26

In the painted cylinder and cone fixture, stored vertex count fell from 111 to 82 while the expanded triangles retained the original positions, normals and colors. The second case shares the last two entries in a part but keeps opposite sides of a crease separate. Both tests failed before the change.

The first full run found an older regression that expected the previous number of stored vertices. A separate comparison of the two Lake Alder meshes confirmed exact matches for all expanded position, normal and color values and all 458 collision shapes. The revised count for granite and alder is 277,756 vertices with 99,088 triangles. Water lilies and cattails use 52,218 vertices with 26,202 triangles. Both triangle counts are unchanged.

In the full seeded city, the same 1,328 geometries and 3,825,015 triangles used 7,051,448 vertices instead of 7,158,943. Unique geometry storage across the resident city fell from 194,097,818 B to 191,696,540 B, saving 2,401,278 B. The digest of expanded position, normal and color attributes matched across two build pairs in opposite order. Pair one measured 27,191 and 27,440 ms of process CPU time. Pair two ran in reverse order and measured 25,113 ms for the old build and 29,071 ms for the new one. A separate instrumented build reported 981 ms of process CPU time across 124,269 calls to the comparison and remapping step, including measurement overhead, out of 26,766 ms total. The change reduces geometry storage and adds work while building the scene. Rendering eight seeded street views produced pixel-identical frames at all eight sizes. These runs used a shared host and software WebGL. They do not establish a phone frame rate.

The production build measured 2,944,829 B of JS (+545), 192,580 B of CSS (unchanged) and 1,138,538 B across individually gzipped JS and CSS files at level 6 (+222).

## Limit tight turns by grip and distance traveled on wet gravel · 2026-12-26

A steady turn sweep used all 12 vehicle models, 21 speeds from 3 to 8 m/s in quarter-meter steps, five surfaces or grades and two steering configurations. The test used 72 steps at 60 Hz and checked both lateral force per unit mass and the product of road speed and yaw rate. The two configurations used default steering and the 40° steering setting, 0.8 authority and 1.8 gain. The 2,520 samples used each model’s actual track, axle positions and steering stops. An exploratory run had used a generic steering stop. With vehicle geometry the peak excess lateral force at default settings on wet gravel was 12.2% in the 4Runner at 5.75 m/s. Limiting the parking turn alone left front-drive overshoot. After correcting for the rolling speed of the front wheels, no sample exceeded the limit. Both the Integra and 4Runner kept the same parking turn at 2 m/s. The steady-turn comparison uses separate 60 Hz callbacks since a single long step implied acceleration for the whole sample.

In touch Chromium the 4Runner rolled downhill at Cedar Pass in Neutral. It entered the turn at 4.96 m/s on wet gravel, then reached 6.06 m/s. The downhill run measured 34.5% brake pressure 150 ms after a full touch request. It came to rest at full brake pressure on a grade of −0.17 with zero collision resets. An initial check requested full pressure after 100 ms, before the simulator’s pressure ramp could complete. A longer turn reached the road edge and exposed a separate interruption of a held brake on both builds. The shorter turn leaves room to stop on the grass shoulder before reaching a tree.

The production build measured 2,945,052 B of JS (+223), 192,580 B of CSS (unchanged) and 1,138,641 B across individually gzipped JS and CSS files at level 6 (+103).

## Keep the service brake applied through a collision · 2026-12-26

The longer turn in check-wet-turn.py reached 6.43 m/s on wet gravel before the driver pressed the brake. Both builds reached 34.5% pressure at 150 ms. The previous build dropped to 0% despite the held contact and sent 72 resets by the final sample. Its speed at that point was 0.0755 m/s. The updated build sent one reset, kept the pedal and brake pressure at 100% and settled at 0 m/s and 0 wheel RPM on a grade of −0.155. The pedal returned to zero on release. The parking brake held for eight viewport captures. Open area ranged from 63.1% at 400 × 320 to 92.6% at 1366 × 768.

The production build measured 2,945,144 B of JS (+92), 192,580 B of CSS (unchanged) and 1,138,672 B across individually gzipped JS and CSS files at level 6 (+31).

## Clear the road and shoulder under Cedar Pass firs · 2026-12-26

Across 2,365 trees rooted within 54 m of the road edge, 181 previously had branch tips inside the road. Of those, 151 reached below 3.5 m above the road. The worst tip extended 3.27 m into the driving surface measured along X. In addition, 473 trees had tips below the terrain. The new survey found zero in each case. The smallest horizontal X gap from a sampled tip to the road was 1.116 m and the lowest tip was 0.141 m above the terrain. Near the stopped 4Runner the lowest sampled tip rose from 0.82 to 2.72 m.

Both versions had 5,250 trees, 48 instanced batches and 76 triangles per tree. All 2,809 collision entries matched exactly. An isolated forest build used 1,598 ms of process CPU time before and 1,403 ms after on a shared host. These single runs do not establish a speedup. The vehicle stopped in the same place with the same pitch, bank and heading in the touch browser comparison.

The production build measured 2,945,767 B of JS (+623), 192,580 B of CSS (unchanged) and 1,138,999 B across individually gzipped JS and CSS files at level 6 (+327).

## Let a vehicle rest against an obstacle and reverse away · 2026-12-26

On a grade of −0.155 at Cedar Pass the stopped 4Runner previously registered 47 further resets over 3.25 seconds after the driver released the brake. It reported 0.0755 m/s of forward speed and 1.80 wheel RPM in the last sample. The revised truck stayed at its original pose with zero resets, zero speed, zero wheel RPM and no brake pressure. After the driver selected Reverse and pressed the accelerator, the truck moved 0.52 m uphill in 3.75 seconds, reaching 0.363 m/s in Reverse without another reset. The engine checks used 20, 60 and 120 Hz for neutral coasting in each direction and 60 Hz for powered departure, repeated contact and reset.

The production build measured 2,946,272 B of JS (+505), 192,580 B of CSS (unchanged) and 1,139,172 B across individually gzipped JS and CSS files at level 6 (+173).

## Keep the center clear when adjusting an aircraft during a warning · 2026-12-26

The old message touched the middle band from 32% to 56% of screen height in 10 of 40 combinations of aircraft, tool and standard viewport. In the 400 × 320 case the gear warning occupied rows 91 through 119 with adjustments open and rows 93 through 121 with the camera list open. With adjustments it now occupies rows 197 through 216, or 187 through 206 with larger controls. The scene was visible through the center in both cases.

The browser checked the 738 gear warning 40 times and the Skyhawk missed approach warning 60 times. These checks used eight ordinary viewports, two simulated phone cutouts and both control sizes. The warning stayed inside the safe layout and clear of the center band and of the controls in each case. The flight control group moved by less than 0.5 CSS pixels. Sixteen screenshots cover the two aircraft with landing controls open.

The production build measured 2,946,272 B of JS (unchanged), 193,032 B of CSS (+452) and 1,139,230 B across individually gzipped JS and CSS files at level 6 (+58).

## Keep a flap press or camera choice active when touching power · 2026-12-26

A touch browser on a 400 × 320 runway reproduced two interruptions in each aircraft. With a held yoke and rudder, touching the power slider while pressing Extend flaps removed the button before release. Touching power after opening Camera views also dismissed the choices. After the change each of the eight sizes per aircraft accepted the pending step, showed Flaps 10 and returned to the original selection. A fresh power contact also kept the camera choices open long enough to select Cockpit. The yoke and rudder retained their positions and the power lever returned to idle on a deliberate drag. These tests use an emulated touchscreen and a standard direct power slider with larger controls.

The production build measured 2,946,295 B of JS (+23), 193,032 B of CSS (unchanged) and 1,139,242 B across individually gzipped JS and CSS files at level 6 (+12).

## Wait for a neutral gamepad after closing the aircraft selector · 2026-12-26

Before the change, returning to the runway with a simulated controller held gave both aircraft 84% right rudder. The Skyhawk applied 9% throttle and the 738 applied 7% thrust. Both selected Flaps 10. With the neutral check, rudder and power stayed at zero and the original flap selections of 0 and 5 held across eight viewport sizes per aircraft. Leaving only the flap button held still prevented input. After neutral, the tests measured 84% left rudder, 9% and 7% power respectively and a new flap step. These were synthetic Gamepad API readings in Chromium.

The production build measured 2,946,302 B of JS (+7), 193,032 B of CSS (unchanged) and 1,139,245 B across individually gzipped JS and CSS files at level 6 (+3).

## Resume tilt flight at the angle held when the aircraft picker closes · 2026-12-26

In Chromium, changing the simulated phone orientation during selection left the yoke at 69.8% across and 68.6% down in both aircraft. After recentering, the marker settled within 0.01 percentage points of the middle on each axis. At all eight viewport sizes per aircraft the marker stayed within one percentage point of center. The next deliberate tilt moved it to about 31.8% across and 33.8% down in both aircraft. Tapping the stick disabled tilt. These samples cover control behavior under simulated orientation events. Physical sensor latency and drift remain unmeasured.

The production build measured 2,946,326 B of JS (+24), 193,032 B of CSS (unchanged) and 1,139,260 B across individually gzipped JS and CSS files at level 6 (+15).

## Build adjacent painted triangles in one pass · 2026-12-26

In a sampled profile of the offline city benchmark, the painted model join accounted for 7.0% of samples directly. The full city called faces 51,617 times to write 588,441 vertices. The updated model groups those calls into 11,833 temporary geometries, eliminating 39,784 temporary geometry objects. The same number of triangles still requires normals. The final 1,328 geometries, 7,051,516 vertices, 3,825,015 triangles, 191,698,172 B of resident geometry buffers and the digest of expanded positions, normals and colors matched. All eight Glasshouse street views were pixel identical.

In an isolated model with 4,096 face groups and a box inserted every 37 groups, three sets of 21 alternating pairs measured median calling thread CPU times of 40.537, 45.275 and 44.690 ms before and 14.712, 12.689 and 12.004 ms after. Every pair matched for positions, normals, colors and indices. With Chromium checks running, two full city pairs disagreed. The first changed from 19,900 to 19,333 ms of process CPU and the second from 17,733 to 25,786 ms.

With the browser checks stopped, four alternating pairs in fresh Node processes had median process CPU times of 21,504.5 and 20,130 ms and median calling thread CPU times of 12,446.5 and 11,732.7 ms. Median elapsed construction time changed from 13,024.5 to 12,010.5 ms. Two of the four pairs took longer. Median peak process memory rose from 864.5 to 873.0 MB. The offline fixture omits canvas painting, texture uploads and streamed vehicles. These timings do not predict first play on mobile hardware.

The production build measured 2,946,816 B of JS (+490), 193,032 B of CSS (unchanged) and 1,139,469 B across individually gzipped JS and CSS files at level 6 (+209).

## Let the browser respond while building the Glasshouse roof garden · 2026-12-26

In the offline Glasshouse fixture the slowest call took 450.1 ms of calling thread CPU time. It built the entire roof garden. In six alternating pairs of isolated garden builds, the median longest call fell from 334.27 to 47.17 ms across 37 steps. Median total CPU time changed from 334.27 to 273.63 ms. Two longer runs used 991.5 and 920.8 ms for the complete garden. One step reached 440.8 ms. This measurement includes geometry assembly and omits canvas rasterization. It does not guarantee a frame budget.

The comparison covered 16 meshes, 262,082 vertices, 102,033 triangles, 31 solid shapes and five animation times with the sail shade and fish feeding active. The attribute, index, transform and collision digest matched. The full city again used 191,698,172 B of resident geometry buffers with the same expanded attributes. Chromium rendered eight pixel-identical views from the edge of the roof pond. Leaving during Roof garden returned to the original number of storage listeners with no extra model requests. The driving retry took 748 sampled callbacks, with a maximum of 1,391 ms and a sum of 40,677 ms during concurrent checks. The return visit took 2,793 ms. The controlled callback check omits rasterization and time between callbacks. It cannot establish phone response time.

The production build measured 2,946,994 B of JS (+178), 193,032 B of CSS (unchanged) and 1,139,584 B across individually gzipped JS and CSS files at level 6 (+115).

## Cancel held throttle on a brake tap between driving frames · 2026-12-26

A regression with a held road pedal reproduced 55% throttle after the brake key lifted. In Chromium at 400 × 320, an S tap left the throttle target and pedal at 50%. After moving the slider with Down Arrow and removing focus, a brief Down Arrow brake tap left both at 45%. With the change both commands returned to zero on each of eight screen sizes with the engine still running. Arrow adjustments on the focused slider continued to change it by five points. The input tests also covered both throttle drag settings, live joystick steering, lifting and reapplying power. These are command readings. A physical engine takes time to return to idle.

The production build measured 2,947,001 B of JS (+7), 193,032 B of CSS (unchanged) and 1,139,576 B across individually gzipped JS and CSS files at level 6 (−8).

## Keep the selected 738 controls through the map, guide and pause · 2026-12-26

In the previous 738 build, the map, flight guide and pause each disabled a simulated gamepad and disabled tilt. The new checks change rudder, thrust and flap inputs or tilt the phone during each interruption. The 738 resumes with the stick centered and zero rudder. The gamepad requires a neutral reading before accepting the opposite rudder. Tilt accepts a fresh movement at the new grip. Thrust and flaps stayed at their runway settings. The map test covered eight viewport sizes for each input source in Chromium. The sensors and controller were synthetic.

The production build measured 2,947,022 B of JS (+21), 193,032 B of CSS (unchanged) and 1,139,589 B across individually gzipped JS and CSS files at level 6 (+13).

## Keep Back responsive during Market Loop and shop construction · 2026-12-26

Two detailed Chromium samples showed that the bus fleet took 167.9 and 210.4 ms to assemble and the sidewalks took 140.4 and 177.5 ms. These figures include canvas painting without WebGL uploads. Across three alternating pairs using bench-city-steps.py, the longest transit step fell from 440.7, 817.1 and 116.7 ms to 231.9, 102 and 32.8 ms respectively. The median dropped 77%. There were 3,929 construction steps across the city, up from 3,555. The median total time in steps changed from 19,980 to 15,773.5 ms while the median longest step anywhere in the city rose from 817.1 to 909.9 ms. Other areas varied considerably during simultaneous browser checks. This result establishes a smaller transit step in those three pairs. Total loading time still needs isolated measurement on hardware.

On a controlled driving visit, Back during transit returned to the original storage listener count with no further model requests. The retry spent 504 ms across 24 callbacks labeled Loading transit with a maximum of 62 ms. This included the change of loading message. The whole retry took 670 callbacks totaling 25,391 ms. The longest callback took 1,349 ms at the first full draw. A return visit took 325 ms of callback time. The run shared CPU with other checks and excludes rasterization and time between callbacks. It does not measure physical phone performance.

The seeded city kept 1,328 geometries, 7,051,516 vertices, 3,825,015 triangles and 191,698,172 B of geometry buffers. Expanded positions, normals and paint matched the previous build. Eight fixed street views matched pixel for pixel in Chromium with software WebGL.

The production build measured 2,947,309 B of JS (+287), 193,032 B of CSS (unchanged) and 1,139,684 B across individually gzipped JS and CSS files at level 6 (+95).

## Keep steering connected while checking the driving map or panels · 2026-12-26

The previous driving build disconnected a simulated gamepad or tilt on each of three interruptions in Chromium. The comparison held a trigger, a shoulder button and a stick or changed phone angle during the map, aircraft selector and engineering drawer. The map case also opened and dismissed a nested aircraft picker. All six checks held 100% brake in neutral behind the overlay. On return, steering, brake and throttle were zero, the gear stayed in neutral and the selected device remained available. A held shift alone still blocked the controller. Fresh steering and power worked after releasing it. Turning the phone farther from the new grip steered left. The post-map checks covered eight emulated viewports per device. This test uses synthetic controller and orientation events.

The production build measured 2,947,364 B of JS (+55), 193,032 B of CSS (unchanged) and 1,139,695 B across individually gzipped JS and CSS files at level 6 (+11).

## Share the advertising boards and build Alder FC in stages · 2026-12-26

In six alternating pairs of isolated Chromium builds, stadium construction changed from one call to 12 steps. The median longest step fell from 161 to 33 ms. The slowest new step took 125 ms. Median total work went from 161 to 116.7 ms, though the new total was slower in four pairs. Whole-city startup remained variable. A driving run accepted Back during downtown construction without requesting models or leaking storage listeners. Retrying completed in 749 callbacks with a longest callback of 1,313 ms.

The stadium now paints eight canvases instead of 22. Across the complete city, unique canvas maps fell from 316 to 302 and their source pixels from 105,230,904 to 103,625,272. That difference represents 6.125 MiB at four bytes per pixel before mipmaps. GPU memory savings were not measured. The final 1366 × 768 field view still reported 44 textures and 259 draws. Unique geometries fell from 1,328 to 1,314 and buffer storage from 191,698,172 to 191,697,724 B. A comparison counting geometry once per mesh, including local transforms, matched across 28,334,351 vertices and 18,389,761 triangles. All eight pitch and eight roof garden views matched the previous RGB pixels.

Production JS measured 2,947,480 B (+116), CSS 193,032 B (unchanged) and individual JS and CSS files compressed with gzip level 6 totaled 1,139,755 B (+60).

## Raise the driving controls while keeping the road in view · 2026-12-26

With maximum lift and Larger controls, the center stayed clear in 57 automatic and 57 manual layouts, including simulated cutouts. The smallest open area was 61.4% with no directions. At 400 × 320 the route cue left 54.2% open and the central road clear. Changing panels retained 87% gas until release. Open area samples the safe viewport on a four-pixel grid and treats rectangular control bounds as opaque.

In Chromium touch emulation the standard controls started at zero extra height. At 390 × 844 a requested 36 px upward and 32 px inward both survived reload. At a 64 px request in each direction the wheel rose 21.4 px at 400 × 320, 36.6 px at 320 × 480, 50.8 px at 844 × 390 and the full 64 px at 390 × 844. Simultaneous steering and gas worked with the wheel and the mirrored joystick. Gas returned to zero on release. Reset defaults restored the original position.

Production JS measured 2,947,964 B (+484), CSS 193,449 B (+417) and individually gzipped JS and CSS at level 6 totaled 1,139,966 B (+211).

## Raise the yoke, pedals and power lever together in Flight view · 2026-12-26

Chromium touch emulation checked 65 layouts per aircraft and size with maximum requested height. All 260 layouts kept the central horizon clear. Without an open toolbar the smallest clear areas were 74.3% and 69.9% on the 738 and 73.2% and 68.9% on the Skyhawk with standard and larger buttons respectively. At 400 × 320 both aircraft left 59.5% open with the large flap and trim controls expanded. The test counts a four-pixel grid outside rectangular control bounds, including translucent backgrounds.

With the larger yoke, a request for 64 px moved both aircraft’s lower controls 64 px at 390 × 844, 27.7 px at 844 × 390 and 6.7 px with a simulated 21 px home indicator on the same landscape screen. At 400 × 320 the row moved 1 px. The jet gear and missed approach warnings stayed clear of the controls. The tests covered independent settings, reload and reset, focus through Go to setting, and simultaneous yoke, rudder and toolbar touches.

Production JS measured 2,947,936 B (−28), CSS 193,638 B (+189) and individually gzipped JS and CSS totaled 1,140,029 B at level 6 (+63).

## Interrupt the parked Skyhawk build during driving entry · 2026-12-26

A drive callback that previously built the entire parked companion before announcing the airfield took 1,292 ms in one shared-host trace. In six alternating pairs of Chromium builds, the median time for the four upholstery finishes fell from 795.4 to 239.6 ms. The median longest step fell from 795.4 to 54.2 ms across 17 steps. The three temporary 512 × 512 RGBA images occupy 3 MiB together. The four finished canvas textures remain separate and matched all four reference pixel hashes.

For the complete plane including its first update, the median longest call fell from 2,517.8 to 539.2 ms and total work from 2,522.8 to 1,641.7 ms. One of six pairs was slower overall and one new step reached 898.5 ms. These are isolated construction runs under varying CPU load. Eight fixed views from the cockpit looking aft matched every previous RGB pixel. Both scenes contained 715 meshes, 275,308 vertices and 212,844 triangles including hidden components.

In a separate driving run with other tests active, leaving during Loading parked aircraft caused no model requests and left no storage listeners. The same page retried successfully. The longest parked step in that run was 1,768 ms and the first city draw took 2,035 ms. Neither is a measure of physical phone performance.

Production JS measured 2,948,363 B (+427), CSS 193,638 B (unchanged) and individual JS and CSS files totaled 1,140,243 B with gzip level 6 (+214).

## Share repeated geometry within each Skyhawk · 2026-12-26

On a complete Skyhawk, unique geometries fell from 687 to 290. Their vertex and index arrays fell from 8,416,640 to 3,281,536 B (−61.0%). Both builds had 715 mesh placements, 275,308 vertices and 212,844 triangles counting hidden parts. The hash of the placed geometry, transforms and visibility matched through three poses. The engine inspection matched every previous RGB pixel in all eight Chromium renders. Six alternating pairs of Node builds with simulated canvas drawing gave a median of 1,320 versus 985.5 ms elapsed and 793.5 versus 615 ms CPU. Elapsed time improved in five pairs and CPU time in four.

The full seeded city check retained 28,334,351 placed vertices, 18,389,761 triangles, 302 canvases and the same geometry hash. Sharing at the airfield saved 576 B across three fewer geometries. These figures exclude renderer memory and do not measure phone frame rates.

Production JS measured 2,948,683 B (+320), CSS 193,638 B (unchanged) and JS and CSS compressed individually at gzip level 6 totaled 1,140,430 B (+187).

## Use B or circle to set and release the car parking brake · 2026-12-26

In Chromium with a synthetic standard controller, the previous build ignored B through 21 polls at rest on a 12% grade with full service brake. The updated build applied Park once and the car held its position through 4.8 simulated seconds at idle with no service brake. After release with the gas trigger at 65%, the car rolled back 1.823 m in 2.8 s with zero power request. Holding a rejected parking request through the stop left the brake off. A fresh squeeze after parking and releasing again reached 10.254 m/s uphill. The eight compact layouts left 76.3% to 95.8% of the sampled road view unobstructed and all button centers reachable.

Production JS measured 2,948,814 B (+131), CSS 193,638 B (unchanged) and JS and CSS compressed individually at gzip level 6 totaled 1,140,473 B (+43).

## Check only the controls mapped to driving when centering a gamepad · 2026-12-26

A synthetic controller with the left stick 16% down, right stick −19% and A held remained in centering in the prior Chromium build. The updated road controller resumed with these inputs unchanged. It stayed neutral through the hold while a trigger and shoulder button were still down. Eight viewports measured 46% power, 74% left steering and no brake on a fresh command in neutral. Both aircraft kept the centering prompt for pitch drift, thrust drift and wheel brake tested individually. After release a new command produced 84% left rudder with power and flaps in each aircraft.

Production JS measured 2,948,921 B (+107), CSS 193,638 B (unchanged) and individually compressed JS and CSS at gzip level 6 totaled 1,140,544 B (+71).

## Paint lobby signs and panoramas as the player approaches · 2026-12-26

In a Chromium district build the 88 shared canvases used for signs and artwork across 254 lobbies occupied 352 B of raw RGBA pixels before visiting any room. The previous build allocated 80,662,528 B immediately. Separate runs at the default car and plane positions still measured 352 B after 60 district updates. Visiting every room restored the full 80,662,528 B. The comparison counts the width and height of the distinct canvases at four bytes per pixel. Browser backing stores, GPU allocations, uploads and other scene assets are outside this count.

All 1,040 placements in the 254 lobbies and four penthouses retained identical image pixels, UVs, positions, dimensions and texture settings. In isolated WebGL renders of the first visit to Orchard House and the Meridian Palace panorama, all 16 images matched their previous RGB pixels. Eight city views from the stopped Integra facing Orchard House kept the central street visible. At 400 × 320 the top instrument strip partly covered the venue lettering at this angle. At 844 × 390 the name and entrance were clear.

Production JS measured 2,949,622 B (+701), CSS 193,638 B (unchanged) and individual JS and CSS files at gzip level 6 totaled 1,140,883 B (+339).

## Tune gamepad stick drift independently in driving and flight · 2026-12-26

With a simulated controller at rest 19% right and 18–19% off center on the vertical axes, Chromium stayed at Center pad in the car and both aircraft at the 12% default. A touch at 400 × 320 set the slider to 22%. A trigger at 17% still blocked activation until released. The car then showed zero steering and the aircraft showed centered yokes and unchanged power. Moving 4% of the remaining stick travel left produced −2% steering and moved each yoke indicator from 50% to 48.48% of its track. With the former second dead zone all three would have remained centered. Full left produced −100% steering and the left limit on both yokes. Reset restored 12%. Across the three modes at eight sizes the start, midpoint and end of the slider were reachable in all 24 views. This covers browser input handling with simulated hardware. Physical controller drift and travel need device checks.

Production JS measured 2,950,324 B (+702), CSS 193,638 B (unchanged) and individually compressed JS and CSS at gzip level 6 totaled 1,141,133 B (+250).

## Prepare underground garage entrance signs as the street comes into view · 2026-12-26

The 11 entrance canvases started at 44 B of raw RGBA pixels in Chromium, down from 22,560,768 B. Visiting every entrance restored the full amount. This measures canvas pixel dimensions, excluding browser overhead and GPU storage. Direct arrival, full preparation and partial preparation produced matching textures, UVs, vacancy changes and WebGL renders at all 11 entrances. The 19 open deck comparisons also passed.

An initial concurrent run recorded a 1,062.1 ms preparation outlier. Repeating both approach cases four times in the shared software renderer gave 128 preparation steps with median 2.5 ms, p95 15.8 ms and peak 266.6 ms. The first step on a fresh page had that peak. The 88 first-draw callbacks after at least one preparation step had median 0 ms, p95 0.6 ms and peak 2.5 ms. With no advance preparation the first comparison measured 3.7 ms median and 48.5 ms peak in the callback. These are wall times for the callbacks alone. A second test without a WebGL renderer built eight fresh groups of garages on one page. The 168 preparation steps took 1.75 ms median, 21.6 ms p95 and 101.4 ms peak inside the callback. Chromium renderer thread time around those steps, including the measurement calls, was 3.69 ms median, 14.55 ms p95 and 66.91 ms peak. The same measurement around empty calls took 0.93 ms median. The earlier one-second outlier did not repeat. These shared-host results still include long frames and do not establish physical handset timings. At 400 × 320 and 568 × 320 the drive instruments obscured the garage name in the street view.

Production JS measured 2,950,542 B (+218), CSS 193,638 B (unchanged) and individually compressed JS and CSS at gzip level 6 totaled 1,141,197 B (+64).

## Keep street signs visible and use the garage map while braking · 2026-12-26

At the Orchard House entrance the original speed display covered the upper part of the name and the number of free bays on a 400 × 320 viewport. The split gauges left an 82 × 34 px area over the sign identical in a pixel comparison with the entire toolbar hidden. At 568 × 320 and 844 × 390 the checked area was 140 × 34 px. With the brake set at 400 × 320, estimated clear area increased from 61.3% to 62.3% and the central street remained clear. Two sets of 69 Chromium viewport and inset checks with regular and large targets kept RPM visible, including 8,900 RPM, three-digit speeds, rollback, rear camera and sliding indications. Large controls retain wider gaps between controls and can cover the left edge of signs.

The original ticket button produced zero clicks when touched with the brake held. An initial fix registered the taps but exposed a floor plan rendered at the 18 × 18 px icon size. The revised diagram occupied a 180 × 108 px box at 320 × 480 and 128 × 92 px at 400 × 320. In Chromium touch emulation one tap issued ticket 001 and 16 more taps opened and closed the plan once per viewport with a held brake. The car stayed stopped. All eight views kept the plan clear of the gauges and tested controls. Single taps and P opened and closed the map. The 400 × 320 run recorded one request to open the floor list with a second contact, then selected B2 and returned to B1 through the DOM. The native picker itself still needs device testing.

Production JS measured 2,950,614 B (+72), CSS 196,787 B (+3,149) and individually compressed JS and CSS at gzip level 6 totaled 1,141,666 B (+469).

## Readable Glasshouse floor plans and stable walking controls · 2026-12-26

In the earlier build a second contact on Estate guide with Forward held did nothing. The guide opened with one finger but its floor plan measured 18 × 18 px. With the fix, the position marker remained unchanged through 15 frames with the guide open and another 10 after closing it with Forward still held.

Across eight Chromium viewports the six plans showed all 39 destinations with a matching list entry per marker. The 400 × 320 plan measured 346 × 165 px. At 320 × 480 the gardens measured 262 × 199 px and the house 262 × 148 px. On a 400 × 320 screen, a finger swipe on the drawing moved the list up by 182 px in the first run. No marker pair was closer than 1.1 diameters. The checks selected three destinations from the drawing and three from the list, ended all six routes, used I and Escape, and returned to the car.

Production JS measured 2,950,706 B (+92), CSS 197,531 B (+744) and individually compressed JS and CSS at gzip level 6 totaled 1,141,886 B (+220).

## Keep the car in view when leaving a residential garage · 2026-12-26

With an Integra facing out of the driveway at 61 Airport Road, the old chase lens intersected the garage. Five of eight screenshots had just one color in the sampled central patch spanning 36–64% of the width and 32–50% of the height. In the other three screenshots the roof or wall covered most of the car. At 400 × 320 the patch changed from one color to 888. The revised screenshots showed the car and the road. Color counts flag very flat frames and are used alongside visual review.

Shortening the orbit alone placed a roof, tire or bumper point under the controls in 597 of 1,248 projected cases. With the lens adjustment all 12 vehicles passed at 13 distances from 2.81 to 14 m and eight viewport layouts. The minimum measured gap to the control strip was 6.6 px. The separate camera test checks both directions of the driveway and closed, opening and fully open shutters.

A second finger originally registered zero garage and radio clicks while the brake was held. In Chromium touch emulation 19 taps each fired once with the brake at 100% and the car at rest. Moving the second finger by 25 px canceled the action. Pressing G while a touch was held on Open garage changed the label, and lifting that finger did not reverse the keyboard command. J, single taps, and both radio states also passed. Radio checks cover the switch and displayed station. Audio output on a phone remains unverified.

Production JS measured 2,951,527 B (+821), CSS 197,531 B (unchanged) and individually compressed JS and CSS at gzip level 6 totaled 1,142,219 B (+333).

## Stop the chase camera before it enters a house or storefront · 2026-12-26

The house beside 61 Airport Road blocked all eight test views before the change. At 400 × 320 the sampled center had only nine colors. The revised camera showed the vehicle and street. Automated Chromium runs checked chase, Driver, the return to chase, the close porch and garage controls across eight viewport sizes.

On a full Port Alder geometry fixture, a ray toward each of 1,640 houses hit the front of the porch and one directed toward the street kept its full length. Both orientations covered 820 houses. Seven sets of 32,800 ray queries took 7.41–17.52 µs per query on average, with a median of 10.26 µs on the shared test CPU. These are Node wall times during concurrent browser work. They exclude rendering. The first version of the query stopped working inside the extra 2.75 m of clearance at the front wall. Tests now cover 2.3 to 2.9 m on both sides of the street, including an orbit away from the wall.

Production JS measured 2,952,646 B (+1,119), CSS 197,531 B (unchanged) and individually compressed JS and CSS at gzip level 6 totaled 1,142,733 B (+514).

## Take control of the 738 while panning the camera · 2026-12-26

In the old cabin view, holding a one-finger camera pan and tapping 1x speed or Take controls with a second finger produced zero clicks. With the update each action fired once. The browser repeated the 1x, 2x and 4x cycle and switched to manual on final in eight layouts. It also took over in Full panel, opened and closed the flight guide and closed a flight map while the script download was deliberately delayed. A separate run raised the gear on final, checked the stationary failed flight, panned the chase camera and retried the approach. Pause checks verified the controls stayed disabled.

Production JS measured 2,952,441 B (−205), CSS 197,531 B (unchanged) and individually compressed JS and CSS at gzip level 6 totaled 1,142,722 B (−11).

## See the whole car when parked under a porch · 2026-12-26

The previous close view put a strip of porch roof across the rear of the Integra at 61 Airport Road. The same parking position at 400 × 320 and 320 × 480 now shows the rear bumper above the controls. The close parking check covered eight touch layouts. A projection test placed all 12 vehicles under the same roof. A roof point at 2.9 m was outside the view, the four corners 20 cm above each vehicle’s specified height stayed inside the near plane and restoring the lens reproduced its original projection matrix.

Production JS measured 2,952,655 B (+214), CSS 197,531 B (unchanged) and individually compressed JS and CSS at gzip level 6 totaled 1,142,827 B (+105).

## Keep the approach when taking control from the 738 flight guide · 2026-12-26

Before the change, Fly manually on final changed 137 kt and 456 ft to zero. A repeated test with the city drawing held 136 kt, 453 ft and −722 ft/min across the manual handoff. After eight more frames the jet was at 446 ft and −715 ft/min. The guide scrolled 76 CSS pixels while another finger remained on the view. The four sections, action row and close button were checked at eight viewport sizes.

The saved runway camera test had been targeting hidden shortcuts in the hangars. It now checks the Skyhawk’s visible yoke, the jet’s engine gauges or the camera strip’s Engine button when the matching shortcut is hidden. Both aircraft passed manual starts, assisted starts, saved camera changes, guide launch, switching and reset.

Production JS measured 2,954,090 B (+1,435), CSS 199,617 B (+2,086) and individually compressed JS and CSS at gzip level 6 totaled 1,143,584 B (+757).

## Use the Port Alder directory while walking · 2026-12-26

Holding Forward and tapping Buildings did not open the city directory before this change. A single tap worked after release. On the 400 × 320 layout the previous close button was 36 × 32 CSS pixels and the search prompt was truncated. The new close button is 44 × 44, the search field is 44 pixels high and each stop is at least 49 pixels high.

Chromium scrolled the directory while Forward stayed down. The map marker did not move after closing across eight viewport sizes. The test loaded more addresses, searched 4,692 stops, handled an empty result, selected 2352 Market St, entered the first loft above Alder Coffee, checked all six levels in the list and returned to the car. Separate test callbacks for movement can skip WebGL draws. The capture run draws the world at each selected view.

Production JS measured 2,954,095 B (+5), CSS 200,068 B (+451) and individually compressed JS and CSS at gzip level 6 totaled 1,143,764 B (+180).

## Read the Skyhawk flight guide without leaving the aircraft · 2026-12-26

The Skyhawk’s flight guide held a manual approach at 65 kt, 126 ft and −343 ft/min through a simultaneous pan and 76 CSS pixels of scrolling, closing the guide and checking a manual pause. The test reopened the guide through Full panel, returned to settings, then closed settings. The next eight frames lowered the aircraft to 123 ft. The 738 retained 136 kt and 453 ft through handoff and descended to 446 ft. Each aircraft’s four sections were checked at eight touch viewport sizes. Captures now rasterize the first frame after a resize, because a suspended flight can skip the following draw.

Production JS measured 2,957,885 B (+3,790), CSS 200,975 B (+907) and individually compressed JS and CSS at gzip level 6 totaled 1,145,384 B (+1,620).

## Reach the last flight menu action with two fingers on the controls · 2026-12-26

With larger targets on a 400 × 320 viewport the 738 menu originally overflowed by 13 CSS px. A 104 px swipe while holding the yoke and rudder moved it by zero. Both menus now fit at all eight standard sizes. With 34 px side insets and 21 px at the bottom, overflow fell from 34 to 16 px in the Skyhawk and 76 to 56 px in the 738. In both, a third contact reached the bottom without selecting an action. The final press registered once and the next opening started at the top. The sweep also covered 320 × 320 and 360 × 300 for 22 cases total.

Production JS measured 2,958,022 B (+137), CSS 201,117 B (+142) and the per-file gzip level 6 total for both was 1,145,459 B (+75).

## Keep each Market Loop bus display attached through stop changes · 2026-12-26

In the isolated Chromium WebGL fleet check, raw canvas pixel storage including the fixed artwork fell from 9,027,584 B to 2,474,004 B at construction and 5,750,784 B after all five buses came into view. The test explicitly uploaded each stop message. WebGLRenderer counted ten display textures before and five after disposing attached maps on the previous build. It now counts five and zero respectively. These counts precede renderer disposal and exclude other city assets.

The ten display images matched their reference hashes. All 16 passenger captures matched pixel for pixel. Across three further runs, median CPU time for a message change was 0.55–1.15 ms, up from 0–0.10 ms. Maxima were 2.4, 3.7 and 8.7 ms. The first comparison had a 26.3 ms outlier under concurrent testing. Timing excludes explicit WebGL upload and captures. Measure the first encounter on hardware before drawing conclusions about frame rate.

Production JS measured 2,958,271 B (+249), CSS 201,117 B (unchanged) and the per-file gzip level 6 total for both was 1,145,570 B (+111).

## Practice runway 36 crosswinds in the Skyhawk and 738 · 2026-12-26

The two manual approaches were replayed at 31 steps of 70 ms after warming the flight clock. The city’s vehicle channel reported 6.698 m eastward displacement in the Skyhawk and 6.698 m westward in the 738. Both retained the same northward travel and altitude as the calm run. Four-second physics comparisons produced 12.35 m of drift for each wind direction at three headings without changes to indicated airspeed, bank, slip or climb.

A 4° heading offset combined with a 6 kt crosswind put the jet’s actual track 6.49° off the runway. This used to activate flare assistance. The corrected check suppresses assistance and calls for a go-around. Both aircraft touched down on the runway in tests with a crab angle into either wind. In Chromium with larger controls the 400 × 320 instrument and control bounds left 66.0% of the Skyhawk and 66.8% of the 738 world view unobscured. All 16 approach views kept the central sightline clear.

Production JS measured 2,960,112 B (+1,841), CSS 201,319 B (+202) and the per-file gzip level 6 total for both was 1,146,290 B (+720).

## Finish scrolling after lifting another finger · 2026-12-26

In a Chromium exercise, lifting a different finger before the first, fourth or eighth 12 px step of a 120 px swipe used to limit travel to 0, 36 or 84 px. Each swipe now travels 120 px with one or two initial outside contacts. All three live settings dialogs originally moved zero at 400 × 320 with an early lift. They now move 91 CSS px. The 24 touch layouts also include later lifts, after four moves on taller screens. Input values stayed unchanged. Additional checks covered map rotation, native single-finger swipes, vehicle tuning and both flight menus.

Production JS measured 2,960,067 B (−45), CSS 201,319 B (unchanged) and the per-file gzip level 6 total for both was 1,146,285 B (−5).

## Select Neutral and start or stop the engine on a gamepad · 2026-12-26

Chromium’s simulated gamepad started the Integra on a 12% grade with the wheel brake at 100%. A 21-poll ignition press switched the engine on once. A concurrent Neutral and downshift selected Neutral and left it there while the shoulder stayed down. The test then selected reverse, drive and manual neutral, returned to first and switched back to automatic. After releasing Park with gas held the car rolled 1.82 m downhill under gravity with no requested throttle. A fresh trigger press accelerated it uphill to 10.25 m/s. A 32-poll ignition press stopped the engine at rest with the brake still at 100%.

The button list and compact gamepad view passed eight viewport sizes each. At 400 × 320 the gamepad controls left 77.4% of the world view unobscured. Production JS measured 2,960,524 B (+457), CSS 201,319 B (unchanged) and the per-file gzip level 6 total for both was 1,146,458 B (+173).

## Keep the fields continuous beneath both approaches · 2026-12-26

On the 1,024 × 1,024 grass map the mean absolute green difference across the two pairs of edges fell from 14.59 and 16.59 to 2.44 and 1.90 on an 8-bit scale. Interior differences were 2.38 and 2.15 after the change. All 81 airfield geometry buffers and the other three maps matched. The complete airfield took 67 build steps instead of 80. Calls to fillRect and fillText fell from 64,595 to 40,868, with a peak of 1,801 in either version. These counts exclude paths and image draws.

Across eight interleaved Chromium runs per version, the median CPU time for painting just the grass fell from 67.19 to 38.39 ms. Median elapsed time went from 130.2 to 80.3 ms and the median longest interval between yields from 74.5 to 13.8 ms. These are isolated canvas timings under shared load. The temporary tile uses 262,144 bytes of RGBA pixels and adds no GPU map. Production JS measured 2,961,803 B (+1,279), CSS 201,319 B (unchanged) and the per-file gzip level 6 sum for both was 1,147,035 B (+577).

## Use only the two sampled Glasshouse lighting channels · 2026-12-26

In Chromium WebGL 2 the 1,024 × 2,304 map changed from RGBA8 to RG8. Storage for 12 requested mip levels went from 12,582,908 to 6,291,454 bytes. The base level went from 9,437,184 to 4,718,592 bytes. These figures exclude driver padding and the unchanged CPU canvas. The median of eight interleaved texture uploads followed by a one-pixel draw and readback was 93.1 ms for RGBA8 and 78.4 ms for RG8 under shared software rendering. This timing is specific to the test environment.

All 2,359,296 mask texels matched in both used channels. All three floors contained both contacts and lamps. The 16 lit foyer and lounge comparisons had zero changed pixel channels. Switching the lights changed both views at every size. Disposing the outer material released one texture and cleared the uniform. Production JS measured 2,961,839 B (+36), CSS 201,319 B (unchanged) and the per-file gzip level 6 sum for both was 1,147,074 B (+39).

## Adjust pitch trim with the gamepad D-pad · 2026-12-26

All 35 targeted controller tests passed. The simulated controller delivered one 0.25° Skyhawk trim adjustment and one 0.5° 738 adjustment on separate flights. A 16-frame hold produced one step. Opposite buttons cancelled and a direction held through Choose aircraft stayed inactive until release. Each flight passed eight settings views and eight runway views. The mapping appeared at 320 px and the adjustment strip kept the central horizon clear.

Production JS measured 2,962,307 B (+468), CSS 201,319 B (unchanged) and the per-file gzip level 6 total for both was 1,147,222 B (+148).

## Turn the 738 under unequal engine thrust on the runway · 2026-12-26

With one engine off the previous 738 stayed on the centerline through 12 seconds at full thrust. At 31.99 kt the new model had drifted 4.06 m toward the stopped engine, turning 4.91° on either side. In this fixture an opposite 6.5% rudder command left 5.6 cm of drift. With both engines lit the same rollout reached 66.00 kt on the centerline. These are simulator measurements.

The 29 targeted jet tests covered dry and wet correction, opposing reverse thrust, a stationary run and a stop under wheel braking. In Chromium the touch control reached 7% in either direction. It brought the indicated 355° and 005° headings back to 000° in paired 12-second runs. All 16 uncorrected views kept the central horizon clear. Production JS measured 2,962,362 B (+55), CSS 201,319 B (unchanged) and the per-file gzip level 6 sum for both was 1,147,245 B (+23).

## Replace unsafe 738 rotation hints with engine warnings · 2026-12-26

On the earlier build, a left-engine cut still prompted Rotate 131 kt at 32 kt and 355°. The new compact view identified the correct engine on each side without a rotation prompt at eight viewport sizes. The full panel showed the same warning. The touch test stopped the aircraft, parked, restarted the right engine, waited for idle and resumed the roll. The normal rotation target returned. The 30 targeted jet tests included startup, fuel exhaustion, a restart during motion and higher-priority gear and stall warnings.

Production JS measured 2,962,945 B (+583), CSS 201,319 B (unchanged) and the per-file gzip level 6 total for both was 1,147,422 B (+177).

## Cull street tiles after positioning the walking camera · 2026-12-26

Across 512 synthetic walking views with a 72° lens, eight destinations, eight directions and eight aspect ratios, the bounding box check skipped 11.0–17.6% of the static street triangles that passed Three’s sphere test. The benchmark can be repeated with `npm run bench:scenery -- --walk`. A scaled-world test covered a building crossing the edge of the frame, turning around, a distant prop, camera independence and restoring the nearby tiles for a mirror.

The eight Chromium captures at the Roastery matched the earlier build pixel for pixel. Across these frames instanced submissions fell from 1,732 to 1,652 draws (4.62%) and 15,331,280 to 14,237,640 triangles (7.13%). These counts include other instanced scenery in the frame. Hardware frame time remains unmeasured. Production JS measured 2,963,141 B (+196), CSS 201,319 B (unchanged) and the per-file gzip level 6 sum for both was 1,147,476 B (+54).

## Drive with a single joystick and hide both pedals · 2026-12-26

In Chromium touch emulation, the share of the screen clear of controls at 400 × 320 rose from 62.3% to 68.9% with the stick on the left and 70.2% on the right. At 320 × 480 it rose from 66.9% to 73.4% and 74.2%. All 16 combinations of screen size and hand kept the center clear and left at least 2 CSS px between the thumb marker and its labels at full input. The tilt handoff retained 84% brake pressure until release. The screen checks use `scripts/check-stick-only.py --capture` with a directory for the captures. Production JS measured 2,963,913 B (+772), CSS 201,538 B (+219) and the per-file gzip level 6 sum was 1,147,716 B (+240).

## Recenter tilt without covering the runway · 2026-12-26

Using `scripts/check-flight-picker-pad.py --compact-tilt --capture` with a capture directory, all 16 Chromium views had a clear horizon and two buttons at least 44 × 44 CSS px. At 400 × 320 the clear area rose from 72.5% to 75.5% in the Skyhawk and from 67.8% to 72.2% in the 738 with larger controls on the opposite side. At 320 × 480 it rose from 78.9% to 81.4% and from 75.6% to 79.3%. The sensor and rudder inputs were simulated. Production JS measured 2,965,023 B (+1,110), CSS 202,080 B (+542) and the per-file gzip level 6 sum was 1,148,109 B (+393).

## Skip offscreen shop displays and roof details on foot · 2026-12-26

Eight fully rasterized Chromium frames at the Roastery matched the previous walking build pixel for pixel. WebGL instanced submissions fell from 14,237,640 to 11,245,370 triangles (21.02%) and from 1,652 to 1,610 draws (2.54%). At 320 × 480 the counts fell from 1,726,552 to 1,318,336 triangles. Use `scripts/check-city-shading.py --walk --capture` with a directory for the views. Repeating the 512-view street tile benchmark confirmed the same box selections. No phone frame time was inferred from these counts. Production JS measured 2,965,171 B (+148), CSS 202,080 B (unchanged) and the per-file gzip level 6 sum was 1,148,162 B (+53).

## Draw traffic after placing the walking camera · 2026-12-26

At 320 × 480 the street frame fell from 193 to 125 instanced draws and from 1,318,336 to 1,003,632 instanced triangles. Across the eight fully rendered Chromium views at the Roastery, draws fell from 1,610 to 1,162 (27.83%) and triangles from 11,245,370 to 8,990,686 (20.05%). Every image matched the preceding build pixel for pixel. These totals cover all instanced draws in the measured frame, with no extrapolation to hardware FPS. Production JS measured 2,965,238 B (+67), CSS 202,080 B (unchanged) and the per-file gzip level 6 sum was 1,148,210 B (+48).

## Keep street interactions active while skipping unseen pedestrian poses · 2026-12-26

The eight WebGL views at the Roastery matched the previous traffic build pixel for pixel. Total instanced triangles fell from 8,990,686 to 7,920,454 (11.90%). Instanced draws held at 1,162 because each visible crowd still used the same body part batches. The comparison checks for a triangle reduction and no increase in draws. At 320 × 480 the triangle count fell from 1,003,632 to 858,006.

Compared with the original eight reference views before the walking camera changes, these four steps reduced instanced triangles by 48.34% and draws by 32.91%. These are submission counts in Chromium. Actual hardware frame time remains open. Production JS measured 2,965,657 B (+419), CSS 202,080 B (unchanged) and the per-file gzip level 6 sum was 1,148,402 B (+192).

## Recenter tilt steering from the road view · 2026-12-26

In Chromium touch emulation, compact tilt steering increased the control-free area from 62.3% to 66.3% at 400 × 320 with the wheel, and from 62.5% to 66.3% with the larger joystick on the right. At 320 × 480 these figures were 66.9% to 70.8% and 65.2% to 70.0%. Both buttons stayed at least 44 CSS px in each dimension across 16 views. A second finger could recenter and return to touch with 87% or 85% brake pressure still applied. Test using `scripts/check-stick-only.py --tilt --capture` with a directory. Production JS measured 2,966,230 B (+573), CSS 202,251 B (+171) and the per-file gzip level 6 sum was 1,148,649 B (+247).

## Prevent overlapping controller shifts and flap inputs · 2026-12-26

A regression reproduced an unexpected up command when the opposite shoulder was already down. It now checks both orders on both profiles, including a simultaneous pair, releasing a held pair and a fresh single press. The check uses the existing button snapshot and two held-state comparisons. No extra gamepad poll is required. Production JS measured 2,966,260 B (+30), CSS 202,251 B (unchanged) and the per-file gzip level 6 sum was 1,148,641 B (−8).

## Restore the 738 thrust lever when reverse loses ground contact · 2026-12-26

Three tests reproduced a stale reverse switch before the change and passed afterward. The simulation covered rotation with reverse selected, a stale request present just before contact and a normal guided landing. At 26 seconds of simulated acceleration the test jet reached 156.5 kt. It was 1.39 m above the runway after 0.3 seconds at idle and 3.2 seconds under the test pitch input. The switch cleared as the wheels left the strip. The animation continued stowing the doors. In a separate Chromium run, the touch lever was enabled at 5 ft and accepted full power. The jet climbed to 52 ft. This is an artificial simulator stress test. Production JS measured 2,966,286 B (+26), CSS 202,251 B (unchanged) and the per-file gzip level 6 sum was 1,148,647 B (+6).

## Operate airborne 738 spoilers without leaving Flight view · 2026-12-26

The test used eight Chromium sizes with larger controls, the yoke on the right and a 64 CSS px requested inset. The first 400 × 320 test found 2 CSS px of horizontal text overflow in the 47 px spoiler button. The revised layout sizes the label from the row width. Each button measured at least 44 × 44 CSS px and the horizon stayed clear. At 400 × 320 the outer bounds of the power controls were unchanged after deployment. The flight model test checked airborne travel below half stroke, full ground travel, increased sink and gradual stowing while the gear was moving. Production JS measured 2,966,663 B (+377), CSS 202,439 B (+188) and the per-file gzip level 6 sum was 1,148,810 B (+163).

## Prevent parking brake engagement in flight and during the ground roll · 2026-12-26

Boundary cases cover both aircraft at 0, 2.99, 3, 12 and 125 kt with the wheels on the runway and at 0.01 and 150 m above it. A brake that is already set remains releasable at every test point. The Chromium check rejected Park during the Skyhawk ground roll at 13 kt and in flight at 1,066 ft. In the 738 those readings were 15 kt and 1,575 ft. The separate wheel brake read 71% in both cases. The interlock reads existing flight state and adds no timers. Production JS measured 2,966,891 B (+228), CSS 202,439 B (unchanged) and the per-file gzip level 6 sum was 1,148,910 B (+100).

## Keep 738 guidance engaged after an unavailable switch command · 2026-12-26

On the previous build, pressing G during a 4× departure or V during a 4× approach removed both the speed selector and Take controls. The regression repeats the invalid reverse request in each of eight viewports, then verifies retraction, lowering and touch takeover. Tests include commands at both flap and trim limits. Production JS measured 2,967,073 B (+182), CSS 202,439 B (unchanged) and the per-file gzip level 6 sum was 1,148,993 B (+83).

## Filter Port Alder for the driver and live mirrors together · 2026-12-26

The Chromium test `scripts/check-city-shading.py --driver` uses a seeded city and the same Integra, times and eight viewports on both builds. Each driver capture includes a 512 × 224 mirror update. Full-screen reverse checks that the mirror pass is absent. Across the eight driver frames, instanced triangles fell from 33,540,930 to 25,664,058 (−23.48%) and calls from 3,819 to 3,195 (−16.34%). This includes 1,859 and 1,552 mirror calls respectively. Across eight reversing frames, instanced triangles fell from 15,829,885 to 9,028,265 (−42.97%) and calls from 1,871 to 1,311 (−29.93%). All 16 RGB screenshots matched exactly. These are WebGL instanced triangle and draw submissions. Hardware frame rates remain unmeasured. Production JS measured 2,967,335 B (+262), CSS 202,439 B (unchanged) and the per-file gzip level 6 sum was 1,149,128 B (+135).

## Calibrate gamepad trigger drift separately from the sticks · 2026-12-26

Injected triggers at 7.5% and 8.5% kept the controller waiting at the default 4%. A touch adjustment to 11% cleared both and still blocked a 17% reading. Both sides reached half and full command after scaling. The road profile controls brake and gas. The flight profile controls left and right rudder. Production JS measured 2,967,640 B (+305), CSS 202,439 B (unchanged) and the per-file gzip level 6 sum was 1,149,239 B (+111).

## See the road from the seat without the dashboard · 2026-12-26

The seeded street benchmark uses the same scene as the eight live mirror captures. With Clear driver view enabled, no 512 × 224 mirror pass was submitted. Across eight sizes, instanced draw calls fell from 3,195 to 1,472 (53.93%) and instanced triangles from 25,664,058 to 10,874,560 (57.63%). The test reads camera direction and projection in WebGL and checks that they recover after reversing. These counts measure graphics commands in emulation. Production JS measured 2,968,204 B (+564), CSS 202,439 B (unchanged) and the per-file gzip level 6 sum was 1,149,376 B (+137).

## Trace the bumper path in the full-screen rear camera · 2026-12-26

The optional reverse overlay uses 180 vertices and 156 triangles in one draw. The automated test checks that the mesh is absent before activation, has no position upload on an unchanged steering angle and reuses the same geometry after switching off and on. The browser check counts the actual depth-independent WebGL submission while reversing, then checks that it disappears on returning to Drive and after disabling the preference. Production JS measured 2,970,229 B (+2,025), CSS 202,439 B (unchanged) and the per-file gzip level 6 sum was 1,150,218 B (+842).

## Warn about traffic across the full reversing path · 2026-12-26

All three heading regressions reproduced the missed bus before the fix. The test now covers both sides and the far edge of the 2.6 m strip on 12 vehicles. The Road view instrument check passed 69 screen and safe-area combinations with standard controls and 69 with larger controls. It includes a four-digit RPM, a motion warning and both rear alerts. Production JS measured 2,970,791 B (+562), CSS 202,865 B (+426) and the per-file gzip level 6 sum was 1,150,534 B (+316).

## Detect parked vehicles behind the car on the current floor · 2026-12-26

The parking list reuses the existing fleet traversal and its squared distances. Adding a second camera does not require another spatial query. At a point 6 m from the taxi on Market Street the old version showed Rear and the new one showed Stop in eight emulated layouts. In the paired screenshots every changed pixel fell within the first 69 rows. At 320 × 480, changes were confined to a 42 × 15 px box around the indicator. Production JS measured 2,971,112 B (+321), CSS 202,865 B (unchanged) and the per-file gzip level 6 sum was 1,150,672 B (+138).

## Let pilots reach true idle after fractional thrust · 2026-12-26

A 40 ms fine keyboard correction adds 0.312% jet thrust. Both direct and fine controls previously showed 0% and could leave the parked starter locked at the lower stop. The browser checks return to idle at eight Flight view sizes and two Full panel sizes per lever mode. The hangar test checks its independent 0%, <1% and 1% refresh thresholds. Production JS measured 2,971,303 B (+191), CSS 202,865 B (unchanged) and the per-file gzip level 6 sum was 1,150,730 B (+58).

## Keep cockpit directions and cabin seats above the pedals · 2026-12-26

On a 400 × 320 screen, Larger flight controls previously left the secondary camera buttons at 35.3 CSS pixels high. They now measure 44 px. The browser suite tested 75 combinations of viewport and safe areas in the Skyhawk cockpit, 738 cockpit and cabin, at two control sizes. All 450 cases kept the camera buttons outside the sampled center of the scene and clear of other input surfaces. At 320 × 320, three rows of cabin choices use about 36 px per button. Production JS measured 2,971,314 B (+11), CSS 204,704 B (+1,839) and the per-file gzip level 6 sum was 1,150,997 B (+267).

## Build only the visible powerplant parts for the parked Skyhawk · 2026-12-26

All 425 visible meshes retained their geometry, transforms, shadow settings and material properties in the regression test. The parked model fell from 715 to 427 total meshes and from 812 to 464 scene nodes. Unique vertex and index buffers fell from 3,281,536 to 1,840,400 B. In 12 alternating pairs on Node with a simulated canvas, median model construction took 124.05 then 96.46 ms of thread CPU time. A batch of 100 matrix updates took 9.15 then 7.41 ms. These measurements exclude browser graphics, textures, network and the rest of city entry. All eight paired runway images were pixel identical. Production JS measured 2,971,422 B (+108), CSS 204,704 B (unchanged) and the per-file gzip level 6 sum was 1,151,098 B (+101).

## Skip distant companion transforms outside the active views · 2026-12-26

With the parked Skyhawk 112 m in front, all 6,000 model updates still ran. At 112 m behind the forward camera and at 1,800 m outside the range, model visits fell from 6,000 to zero. The benchmark used a real parked model in Node, a simulated drawing context and 12 paired runs. Median thread CPU time for the 112 m rear case fell from 338 ms for 6,000 traversals to below the timer resolution. This isolates the transform pass. All 16 paired forward and reverse Chromium images matched. Production JS measured 2,971,642 B (+220), CSS 204,704 B (unchanged) and the per-file gzip level 6 sum was 1,151,205 B (+107).

## Keep touch power settings while a gamepad stick is held · 2026-12-26

With a simulated controller held forward, a direct slider change to 39% previously rose to 51% on the Skyhawk and 48% on the 738 after five 60 ms updates. The same commands now stay at 39%, retaining the 71% rudder and 67% wheel brake in the 400 × 320 test. The check uses a boolean on the existing controller poll. Production JS measured 2,971,891 B (+249), CSS 204,704 B (unchanged) and the per-file gzip level 6 sum was 1,151,316 B (+111).

## Warn when the turning rear bumper reaches traffic · 2026-12-26

A seeded comparison placed 6,000 parked vehicles at varied angles behind the 12 player models. The straight strip warned in 3,028 cases. Independent line clipping every 2 mm along the turn found another 594 contacts. The new check caught all 594, plus 15 near misses within a 5 cm margin in the parked vehicle’s axes. A waiting taxi 6 m back and 2.4 m to the right changed from Rear to Stop at full right lock on Market Street. Production JS measured 2,972,513 B (+622), CSS 204,704 B (unchanged) and the per-file gzip level 6 sum was 1,151,646 B (+330).

## Retry road audio with Unmute while driving · 2026-12-26

In Chromium the first two AudioContext constructions were denied. Camera changes made no additional requests. On Unmute, two rejected resumes closed both contexts. A second Unmute started both outputs. Repeating Mute and Unmute at eight sizes kept totals at six construction attempts and two closes while the car ran and the brake stayed at 100%. Production JS measured 2,972,266 B (−247), CSS 204,704 B (unchanged) and the per-file gzip level 6 sum was 1,151,395 B (−251).

## Open and close the engineering panel while holding a pedal · 2026-12-26

In Chromium the panel previously stayed closed with a touch on the accelerator. The new test observes zero requested throttle and a 100% brake as the panel opens. Closing the panel during a 50% brake press and continuing that old drag left both pedals at zero. The check also measured unobstructed panel and scene bounds across eight viewports. Production JS measured 2,972,260 B (−6), CSS 204,704 B (unchanged) and the per-file gzip level 6 sum was 1,151,393 B (−2).

## Keep steering after a screen rotation interrupts orientation updates · 2026-12-26

Before the change the car and both planes lost steering in Chromium after rotation with acceleration still available. After calibration all three turned in both directions across eight viewports using synthetic sensor events. Production JS measured 2,972,347 B (+87), CSS 204,704 B (unchanged) and per-file gzip level 6 totaled 1,151,440 B (+47).

## Start the engine and shift while holding the studio brake · 2026-12-26

At 400 × 320 the previous shifter had clipped 27–28 × 33 px buttons. All three now fit at 60 × 44. Across eight emulated viewports each target measured at least 44 × 44 CSS pixels. Holding 75% brake allowed starting and shifting. Production JS measured 2,972,677 B (+330), CSS 205,046 B (+342) and per-file gzip level 6 totaled 1,151,597 B (+157).

## Align two-way traffic and paint across Port Alder · 2026-12-26

One indexed pavement mesh still uses a single material. Keeping paint out of 94 signalized junctions increased road triangles from 2,744 to 3,496. The buffer size including indices fell from 263,424 to 244,720 B. The 512 × 1,152 atlas costs 1.25 MiB more than the old 512 × 512 map at RGBA8 before mipmaps. Market Street instance draw counts matched at all eight viewports. Pine Hills total triangle draw submissions varied by at most one draw as the new spawn moved the camera. At 844 × 390 the Sierra view kept 882 draws and changed from 1,757,236 to 1,757,988 triangles. At 768 × 1024 one more visible batch raised the scene by 85,450 triangles. These are Chromium software WebGL submission counts. Production JS measured 2,974,407 B (+1,730), CSS 205,046 B (unchanged), gzip level 6 totaled 1,152,349 B (+752).

## Drive into Alder Fuel and refuel on Library Street · 2026-12-26

The sign faces share a 512 × 512 atlas and one indexed draw. At the same 844 × 390 camera pose before and after construction, scene draws changed from 937 to 938 and triangle submissions from 1,550,386 to 1,558,384. Moving the final fast travel point into the inbound lane yielded 937 draws and 1,531,768 triangles. Eight final viewport captures used Chromium software WebGL. Production JS measured 2,983,008 B (+8,601), CSS 205,046 B (unchanged) and gzip level 6 totaled 1,156,057 B (+3,708).

## Project separate low beams and rear lamps onto Port Alder · 2026-12-26

The 128 × 128 RGBA profile occupies 64 KiB before driver overhead and is shared by both low beams. Four projectors replace a single forward spotlight. No new shadow maps or scene passes are needed. Across eight paired captures at the market, draw and triangle counts matched the previous build exactly. The rainy Sierra brake view submitted 940 draws and 1,581,284 triangles. All eight rainy Ridge Highway viewpoints retained the prior draw count with 60 additional triangles after the fuel station and lighting changes. Shader cost still needs physical GPU profiling. Concurrent software WebGL readback time is unsuitable for device FPS estimates. Production JS measured 2,985,552 B (+2,544), CSS 205,046 B (unchanged) and gzip level 6 totaled 1,157,093 B (+1,036).

## Give each vehicle a distinct dual-tone horn · 2026-12-26

Each honk starts two oscillators with separate gain nodes, one filter and one panner. The output graph releases them after both envelopes finish. The first horn of a given type computes its periodic wave. The two cabin and two outside renders were 48 kHz stereo, 38,400 frames apiece. The largest absolute sample measured 0.12746 at unity street gain. The live check switched cameras, honked, muted and restored audio while retaining six lifetime requests and two closed contexts. Production JS measured 2,987,503 B (+1,951), CSS 205,046 B (unchanged) and gzip level 6 totaled 1,157,821 B (+728).

## Follow five stops on the Harbor drive · 2026-12-26

One active route supplies the map and instrument display. At the pumps the onward path is computed only on arrival or a direction change. The identical 844 × 390 Pine Hills starting position submitted 892 draws with both single-stop and Harbor drive guidance. The automatic trip showed 1,773,570 triangles and the direct route showed 1,773,084. Production JS measured 2,988,697 B (+1,194), CSS 205,046 B (unchanged) and gzip level 6 totaled 1,158,232 B (+411).

## Match the four-stroke cutaways and the two reference engine sounds · 2026-12-26

The two reference engines reuse the existing oscillator count. Two fixed filter nodes shape the intake and exhaust. A 3.73 s mono noise buffer replaces one second, adding about 512 KiB at 48 kHz. The spectra are computed at graph creation. Shared coil and cheek geometry reduce allocations and the rod update no longer allocates vectors. Production JS measured 2,992,585 B (+3,888), CSS 205,046 B (unchanged) and gzip level 6 totaled 1,159,918 B (+1,686). At 844 × 390 the previous Engine view submitted 448 draws and 366,548 triangles for the Integra and 962 draws and 225,000 triangles for the Sierra. The revised framing and geometry submitted 459 draws and 333,972 triangles and 732 draws and 184,510 triangles respectively. These figures include the change in camera position. They do not measure hardware frame rate.

## Stop for through traffic at Port Alder intersections · 2026-12-26

The signs and pavement legends use two instanced batches and two 256 × 256 maps. Corner street plates share the signal atlas. In matched 844 × 390 Chromium captures, all passes at Birch Lane rose from 1,025 draws and 1,528,754 triangles to 1,028 and 1,534,094. Harbor Pier in rain rose from 391 and 1,477,822 to 394 and 1,483,282. Driver views with mirrors changed from 1,187 to 1,192 draws at Birch and 862 to 868 at the pier. JavaScript grew by 3,092 bytes to 2,995,677. Combined JS and CSS grew by 1,235 bytes to 1,161,153 at gzip level 6. `scripts/check-stop-signs.py` captures 11 views from 320 × 480 through 1366 × 768. Software WebGL draw counts cannot establish phone frame rates.

## Give Alder Fuel a visible turn and level pedestrian crossings · 2026-12-26

Matched 844 × 390 daylight frames on Library Street rose from 892 to 893 draws and 1,536,186 to 1,537,421 triangles across all passes. The Sierra driver view with mirrors went from 1,119 to 1,120 draws. At the Union Square exit in rain the Integra chase view rose from 536 to 537 draws and the driver view from 1,348 to 1,350. The sign atlas gained one 512 × 64 strip. JavaScript grew 1,663 bytes to 2,997,340. Combined JS and CSS at gzip level 6 grew 735 bytes to 1,161,888. `scripts/check-fuel-driveways.py` covers eight viewport sizes and the Union Square exit. Chromium used software WebGL.

## Brake for a pedestrian crossing the fuel station exit · 2026-12-26

The assist reuses the pedestrian list, collision geometry, road grip and static ray test. It adds no scene meshes, textures or camera passes. JavaScript grew 1,789 bytes to 2,999,129, CSS grew 324 to 205,370 and combined gzip grew 852 bytes to 1,162,740. The assisted 844 × 390 stop frames used 545 draws and 2,098,283 triangles in the Integra and 975 and 1,566,333 in the Sierra. The earlier contact frames are at different vehicle positions, so comparing their draw counts would mix viewpoint changes with the new behavior. Chromium software WebGL timing is not a hardware performance measurement.

## Yield to opposing traffic before turning left · 2026-12-26

At the same 844 × 390 approach and turn positions on Airport Road the two builds submitted 460 and 459 draws respectively, with 1,749,320 and 1,743,812 triangles. The logic added 453 bytes of JavaScript and 175 bytes to the combined gzip transfer. No new graphics resources. In a local Node comparison, six alternating runs with 2,211 road users, 50 warm-up ticks and 180 measured 50 ms ticks per run used a median 3.15 ms of CPU per tick before and 2.13 ms after. Load and warm-up varied widely. These timings do not establish a speedup or a phone frame rate.

## Connect the airfield edges to Airport Road and Birch Lane · 2026-12-26

The 88 lights reuse the city street lighting system. The weave and road signs use two shared maps and one draw each. In isolation the complete frontage contains 30,592 triangles before culling. The production build adds 3,769 bytes of JS and 1,609 bytes to combined gzip size. In the matched 844 × 390 chase views the main scene went from 191 to 193 draws on Airport Road, from 149 to 151 at the gate and held at 134 on Birch Lane. From the driver's seat with mirrors the respective counts went from 378 to 383, 357 to 360 and held at 354. At the rainy gate total triangles across all passes rose from 3,556,460 to 3,630,760. The same Airport Road camera ran at eight viewport sizes, from 320 × 480 through 1366 × 768. These are software WebGL counts, not hardware frame times.

## Switch the high beams and bumper fog lights · 2026-12-26

Production JS grew by 4,653 bytes to 3,008,004, CSS grew by 1,255 to 206,625, combined gzip by 1,998 to 1,166,522. Two additional 128 × 128 RGBA patterns are allocated only on use, up to 128 KiB plus texture overhead. Dipped and high share the same two spotlights. Only fog mode submits the two bumper lights. The Integra stayed at 100 meshes. Across all passes at 844 × 390, automatic lighting went from 261 to 259 draws for the Integra in rain and from 254 to 256 for the Sierra in clear weather. High beams recorded 249 and 245 draws and fog lamps 258 and 254. Traffic moves between captures. These figures cover the driver view with mirrors hidden, with no claim of a change in phone frame rate.

The preceding airport entry gives instanced draw counts. Counting every pass in those same 844 × 390 frames, chase draws went from 1,548 to 1,552 on Airport Road, 494 to 498 at the gate and 895 to 897 on Birch Lane. Driver counts went from 1,691 to 1,700, 931 to 938 and 1,588 to 1,592 respectively.

## Keep headlight spill beside a parked taxi · 2026-12-26

Production JS grew 2,866 bytes to 3,010,870. Combined JS and CSS gzip grew 1,283 bytes to 1,167,805. One 1,024-byte depth texture is reused and uploaded when the beam encounters a vehicle. The test adds no shadow scene render. In paired 844 × 390 Airport Road captures, all-pass draw counts stayed at 915, 790 and 781 for the Sierra in clear weather, and 492, 361 and 360 for the Integra in rain. Triangle totals also matched in all six pairs. Fragment cost still needs measurement on mobile GPUs.

## Fit the Sierra with a 5.3 L V8 and rebuild the Integra engine sound · 2026-12-26

Production JS increased by 10,693 bytes to 3,021,563. Combined JS and CSS gzip increased by 5,563 bytes to 1,173,368. At 844 × 390 the Sierra inspection recorded 858 draws and 228,854 triangles across all passes with the V8. A previous four-cylinder capture recorded 732 and 184,510 at a different camera angle. The V8 batches rigid pieces by material and pivot. The engine renderer allocates delay lines once and runs on the browser audio clock. Automated 44.1 and 48 kHz renders test level, fuel cut, cabin filtering and shutdown. Device audio latency and the cost of the ScriptProcessor fallback remain unmeasured.

## Use Acura Step Shift under load and keep overrun audible · 2026-12-26

The controller and acoustic changes added 1,409 bytes of production JS, for 3,022,972 in total. Gzip across JS and CSS rose by 654 bytes to 1,174,022. The new audio filters keep their state across render blocks. The drive bench repeated the pulley changes with 20, 50 and 120 Hz input. On a 50 Hz stepped Chromium drive, the Integra cut ignition on 12 full-pedal samples before the change and zero afterward. In the same test the Sierra stayed at zero. These are simulation rates. Device frame time and audio latency remain unmeasured.

## Return headlight beams from lane paint and road markers · 2026-12-26

The production build adds 2,418 bytes of JS for 3,025,390 in total. Combined JS and CSS gzip rose by 1,029 bytes to 1,175,051. The markings reuse the road UVs, the existing light maps and the existing traffic depth test. The six matching 844 × 390 reference views kept identical draw and triangle counts, including 216 calls and 1,152,500 triangles in the rainy Integra low-beam view and 922 calls and 1,360,265 in the dry Sierra low-beam view. The additional fragment arithmetic still needs measurement on mobile GPUs.

## Give the player audible tire contact on pavement and gravel · 2026-12-26

Production JS increased by 3,704 bytes to 3,029,094. Combined JS and CSS gzip rose by 1,586 bytes to 1,176,637. A 24 kHz texture allocates 707,520 bytes of sample data once the player rolls with sound enabled. The first drive on gravel adds 1,408,000 bytes for stone impacts. Control changes run at most once every 16 ms. Actual audio thread cost on phones remains unmeasured.

## Time the intake and exhaust pulses for the Integra and Sierra · 2026-12-26

The production JS increased by 3,389 bytes to 3,032,483. Combined JS and CSS gzip rose by 1,292 bytes to 1,177,929. The renderer keeps filter history in preallocated numeric arrays and shares one state object between audio blocks. A minified Node 24 replay of 763 controls per car used 128-sample blocks at 48 kHz. Median process CPU times over three measured runs after a warm-up fell from 957 to 612 ms in the Sierra and 1,082 to 542 ms in the Integra relative to 798de63. The 15.26 s runs include no scene rendering or speaker output. The results describe the test host. Mobile CPU usage remains unmeasured.

## Follow the engine from the cabin onto the sidewalk · 2026-12-26

The production JS grew by 1,298 bytes to 3,033,781. Combined JS and CSS gzip grew by 500 bytes to 1,178,429. A 15.26 s trace at 48 kHz in 128-sample blocks took 612 ms of process CPU time for the Sierra and 461 ms for the Integra in the minified Node benchmark. Medians of three runs after warm-up on the same host for 7e33ab8 were 656 and 490 ms respectively. These numbers vary with host load and exclude Web Audio routing, scene rendering and device playback.

## Reach flaps directly in Flight view · 2026-12-26

Production JavaScript grew by 673 bytes to 3,034,454. Combined JavaScript and CSS gzip grew by 495 bytes to 1,178,924. The flap indicator uses the existing simulation angle and HUD updates.

Across 65 Chromium viewport and safe area configurations per aircraft and control size, the horizon remained clear. The lowest measured unmasked share of the central flight area was 61.5% on the runway with trim open and 60.4% over the city. On an 844 × 390 approach with trim closed, 83.5% remained clear in the Skyhawk and 84.0% in the 738. These are screen coverage measurements. Frame rate on mobile hardware remains unmeasured for this release.

## Turn lanes and driveway clearance · 2026-12-27

Production JavaScript grew by 6,265 bytes to 3,040,719. Combined JavaScript and CSS gzip increased by 2,581 bytes to 1,181,505. The shared asphalt texture grew from 512 × 1152 to 512 × 2048, an extra 1.75 MiB at four bytes per pixel before mipmaps. The new approach strips add 136 triangles to the existing pavement mesh. Both signal heads share the existing lens and wet reflection batches.

| Chromium 844 × 390 | Main draws before / after | Main triangles before / after |
| --- | --- | --- |
| Library Street, Integra, daylight chase | 210 / 210 | 1,098,034 / 1,107,946 |
| Market approach, Sierra, rain at night, clear driver | 217 / 217 | 1,256,332 / 1,266,248 |
| Grand Avenue bridge, Sierra, rain at night, chase | 176 / 176 | 1,092,320 / 1,102,418 |

Reusing queue slots, caching vehicle lengths and lane headings, and limiting body projections to nearby vehicles reduced median process CPU cost from 1.95 to 1.37 ms per 50 ms step in the unminified Node 24 replay. The optimized simulation produced identical traffic packets on all 3,000 steps of a separate moving-driver replay with 2,211 participants.

For the minified traffic benchmark, five alternating runs of 1,500 steps after a 2,200-step warm-up took a median 1.72 ms of main-thread CPU time on 24b6d31 and 1.81 ms here. The replay included buses, cyclists and a stationary player at Alder Fuel. The shared host was also running browser tests. These measurements exclude drawing and the rest of the game. The visual captures used software WebGL and preceded the final traffic optimization. Actual phone frame rates remain unmeasured.

## Ridge Highway surfaces and shoulder audio

Relative to 1a1d0cd the production build adds 4,817 bytes of JavaScript, reaching 3,045,536. JavaScript and CSS together grew by 1,994 bytes to 1,183,499 with gzip level 6. The road uses the same 1024 × 1024 terrain texture and geometry. The new shader evaluates the paint per pixel. The rumble strip allocates a 187.5 KiB mono sample buffer on first audible contact.

The 844 × 390 browser comparison covered the gateway, sunset climb, wet night at Alder Heights and first bend in chase and clear driver views. All eight matched main views retained their draw calls and triangles. These captures preceded the tire sound change. Software WebGL timings cannot establish physical device frame rates or shader cost.

| Chase camera | Draw calls | Triangles |
| --- | ---: | ---: |
| Sierra at the gateway | 67 | 474,502 |
| Integra climbing at sunset | 47 | 217,862 |
| Sierra in rain at night | 61 | 188,063 |
| Sierra at the shoulder grooves | 33 | 119,068 |

The 48 kHz stereo Web Audio test moved tire contact from right at 15.24 m/s to left at 24.384 m/s. The Integra's near and far channel RMS measured 0.02734 and 0.01591 at 50 impacts/s, then 0.03590 and 0.02672 at 80. For the Sierra those pairs measured 0.03219 and 0.01768, then 0.04119 and 0.02964. Peak magnitude stayed below 0.19 for both isolated tire renders.

## Dashboard navigation in the mountains

Compared with 8da165f the production JavaScript grew by 3,132 bytes to 3,048,668. JavaScript and CSS together increased by 1,475 bytes to 1,184,974 at gzip level 6. The map reuses the existing dashboard texture, geometry and update interval of at least 80 ms.

The software Chromium canvas benchmark drew 600 moving positions after 150 warm-up frames. It used the actual navigation renderer on a 640 × 310 canvas and sampled pixels every 32 updates. Three runs per location gave the following median times. The old display showed only an arrow and a header in the mountains.

| Location | 8da165f | First pass | Final |
| --- | ---: | ---: | ---: |
| Alder Heights | 0.089 ms | 1.321 ms | 0.337 ms |
| Ridge Highway bend | 0.110 ms | 0.798 ms | 0.208 ms |
| Alder Creek | 0.107 ms | 1.188 ms | 0.514 ms |

Skipping distant city streets, drawing the straight approach with fewer points and culling offscreen labels reduced the first pass cost. These are separate browser runs on a shared host. They exclude WebGL, mirrors, texture upload and other gameplay work. A sampled Crown Center dashboard image was pixel-identical to 8da165f.

Before and after at 1366 × 768, the four cabin views kept their draw and triangle counts. The Sierra used 228 calls and 1,524,691 triangles at the lake and 95 calls and 509,808 triangles at Alder Creek. The Integra used 108 calls and 870,752 triangles at the end of pavement and 212 calls and 1,504,326 triangles on the return through Alder Heights. All four views rendered mirrors.

## Compare the Sierra and Integra audio processors

A 15.26 s capture supplied the same 763 drivetrain updates to each version at 48 kHz in blocks of 128 samples. In four alternating pairs of Node 24 runs with the minified processor, each process discarded one warm-up replay and kept three CPU times per car. Across the twelve readings per version, median CPU time changed from 429.5 to 354 ms for the Sierra V8 and from 386 to 337 ms for the Integra relative to 8000db8. Sharing the band-pass routine kept both replays sample-identical to the slower first pass with separate closures. The host was shared and timings varied. This measures synthesis and output scaling alone. Phone audio deadlines still need measurement.

In Chromium, five-second isolated renders of all three engines matched sample for sample after the filter optimization. Ten stereo WAV comparisons that included tire audio differed by at most one 16-bit step, including in the tire-only controls.

The production build grew by 1,079 JavaScript bytes and 607 bytes across separately gzipped JavaScript and CSS assets at compression level six. No samples are downloaded.

In isolated stock exhaust renders at 2,400 rpm and 85% load, the V8's 160 Hz amplitude rose from 0.096 to 0.203, with overall RMS at 0.256 in both runs. The 60 Hz and 100 Hz components measured 0.099 and 0.092. The Integra's 80 Hz amplitude rose from 0.082 to 0.139. At 750 rpm its share of energy at and above 2 kHz fell from 22.1% to 7.8%. Each measurement uses the last second of a two-second hold before master gain. These are digital levels and give no calibration in acoustic decibels.

## Position the parked engine and exhaust

The stereo build adds 944 bytes of JavaScript, or 354 bytes after separately compressing JavaScript and CSS. The worklet produces two channels. Driving keeps the original sample computation and copies it to the second ear. On foot the same firing simulation supplies both ears. No second motor or stereo panner runs in parallel.

Four alternating sets of Node 24 runs replayed the same 15.26 seconds in 128-sample blocks. Each process discarded one warm-up run. For the Sierra, median CPU time across 12 samples was 506.5 ms before stereo, 469 ms centered and 484 ms with separate gains. For the Integra it was 468, 473.5 and 468.5 ms respectively. The shared host was also rendering frames. The timings overlap widely and cannot establish a speedup. The two centered traces were sample-identical to 73f568e in Node.

At 55% volume in Chromium, the Sierra's left-channel RMS changed from 0.018 at the grille to 0.040 at the tailpipes and 0.020 walking away. The Integra measured 0.011, 0.018 and 0.008 respectively. Beside the passenger door the normalized first difference, a measure of high-frequency content, was 0.048 on the exhaust side and 0.147 on the engine side for the Sierra. For the Integra it was 0.107 and 0.303. With the old centered source the two ears had equal ratios for each car. These figures describe signal levels on the scripted path. They do not measure perceived loudness or physical SPL.

## Check a closed garage on a rainy night

The release adds 991 bytes of JavaScript and 468 compressed bytes across JavaScript and CSS relative to 958bee7. The direct-path check reuses three grid traces per walking update. At radii of 5, 23 and 56 metres around 61 Airport Road, median time per update with the grid enabled was 6.32, 7.67 and 4.61 microseconds in Node 24. With the grid omitted it was 1.44, 0.78 and 0.45 microseconds. These figures come from 15 batches of 1,000 poses after five warm-up batches, including source projection and a stub event receiver. The benchmark excludes rendering and audio synthesis. Driving does no sound traces.

The Integra's two original patches on the driveway averaged 221 and 224 on a 0–255 scale. With the door closed the same patches averaged 42 and 42. Adjacent pavement averaged 44–45. Measurements use mean RGB in 60 × 11 pixel regions centered at x 197 and 329 from y 378 in the 844 × 390 walk view. They measure the rendered image, without photometric calibration. In both captures the engine was running at night in rain.

At a fixed idle, replaying the 20 Hz listener data in a 48 kHz worklet reduced stereo RMS by 12.2 dB in the Integra and 10.8 dB in the Sierra from the open to the closed interval. With the same inputs and obstruction disabled the change was under 0.6 dB. Each measurement used 0.92 s starting at 0.25 or 3.35 s. Both tracks recovered the unobstructed level by the final sample window at 6.93 s.

## Alder Market exterior, aisles and rain shelter

At 844 × 390 in touch Chromium, the east wall from the Integra rose from 264 draws and 1,251,679 triangles to 265 and 1,254,897 across passes. Walking inside on a rainy night rose from 227 and 1,405,622 to 228 and 1,408,840. The roof masks left those counts unchanged. The wall map adds 512 × 512 texels and the existing sign sheet grows by 512 × 320. The added textures take approximately 2.17 MiB at RGBA8 with full mipmaps. The build has 3,057,655 B of JavaScript (+5,973) and 1,188,828 B of JavaScript and CSS summed after per-file level 6 gzip (+2,425). Software WebGL under concurrent test load provides no reliable device frame rate.

In the same parking position, the two Integra headlamp patches averaged 221 and 229 on the red channel, with 188 between them (7 × 7 pixels around x = 411, 472 and 443 at y = 175). On the Sierra the 17 × 17 wet pavement samples at x = 386 and 473, y = 317 rose from 114 and 123 to 209 and 223 under braking. The change in material preserved both patterns.

Short 44.1 kHz Web Audio taps on the isolated rain gain before the master measured 0.01673 to 0.00566 RMS in the shop (−9.4 dB) and 0.01549 to 0.01021 in the driver's seat at a pump (−3.6 dB). Open pavement measured 0.01592 and 0.01404. The noise source and its slow level modulation run on the audio clock, so short takes vary. These are relative digital levels under emulation.

## Leaving the car at the pump

The exit search runs when switching to walking. It adds no geometry or per-frame queries. Facing the pumps in the Integra at night in rain, the 844 × 390 parked view stayed at 271 total draws and 1,307,507 triangles. The 320 × 480 walking view now looks at the full car and pump instead of the distant sidewalk. That view went from 233 total draws and 1,077,215 triangles to 481 and 1,934,612. With the door open it measured 479 and 1,896,182. The two walking cameras cover different parts of the world. The nearby car is a more expensive view and needs a physical phone benchmark. Production JavaScript totals 3,058,196 B (+541). The per-file gzip level 6 sum for JavaScript and CSS is 1,189,018 B (+190).

## Canopy and courtesy light

The production JavaScript total rose 5,032 bytes to 3,063,228. JavaScript and CSS together grew 1,932 bytes to 1,190,950 compressed with gzip level 6. The overhead array adds material arithmetic and no texture or shadow pass. In Chromium with software WebGL at 844 × 390 in rain the closed-door walk view stayed at 644 draws and 2,315,580 triangles for the Integra and 1,049 draws and 1,769,622 triangles for the Sierra across all passes. The open-door view gained two draws and 72 triangles per car at both 844 × 390 and 320 × 480. The three little lenses share an instanced mesh. These counts measure geometry cost only. Concurrent software captures include several frames and cannot establish device frame rates.

For repeatable comparisons at the third pump, open the driver door in the rainy night walk view. Mean display luma on the 0–255 scale increased from 1.4 to 28.9 on the Integra and from 1.5 to 19.6 on the Sierra. Weights are (54R + 183G + 19B) / 256 and inclusive screen rectangles at 844 × 390 are (357,188) to (435,247) and (315,140) to (429,204), respectively. This measures visibility in the screenshots, without inferring illuminance from their pixel values.

## Ground contact under street lighting

The depth-tested car shadow adds one draw and two triangles in the 844 × 390 chase and walking samples under the canopy. The geometry reuses suspension data without extra terrain queries, textures or framebuffer passes. The JavaScript total is 3,065,796 bytes. Gzip level 6 JavaScript and CSS grew by 995 bytes to 1,191,945.

In the rainy chase view at pump 3, the mean luma between (396,265) and (469,271) beneath the rear bumper fell from 84.9 to 23.1 for the Integra and from 80.8 to 19.4 for the Sierra. The wet pavement with the two red returns farther behind, between (386,307) and (479,328), stayed at 95.2 and 85.6 respectively. Both checks use the previous section’s display weights at 844 × 390 and compare against the illuminated build without the contact shadow. The red returns were measured on parked vehicles, without an additional brake application.

Across all six Sierra drive captures the total draw counts changed from 950, 951, 957, 973, 970 and 963 to 951, 952, 958, 974, 971 and 964. Each sample uses three simulation steps and a blocking WebGL pixel read. After the first position the wall time per sample ranged from 9.6 to 18.1 seconds on the baseline and 8.8 to 13.8 seconds with both changes in concurrent Chromium software runs. These numbers primarily reflect software rendering and contention. They give no evidence for improved throughput or a phone frame rate.

## Streetlamp response on the car

A one-metre grid sweep of 819 lamp locations found at most four overlapping footprints. Four shader entries hold the lens position, falloff and visibility at both axles and the roof. The search reuses the building collision index and two small uniform arrays. This adds no textures, shadow maps or render passes. The production JavaScript total rose from 3,065,796 to 3,068,455 bytes. At gzip level 6, JavaScript plus CSS rose 1,026 bytes to 1,192,971.

At the Market Street start outside Alder Coffee, the rainy Integra chase stayed at 760 draws and 2,729,364 triangles across all passes. The dry Sierra stayed at 1,185 and 2,151,064. In the 320 × 480 rainy view the Integra stayed at 671 and 2,327,640. This comparison isolates submitted geometry. The extra material arithmetic can still cost GPU time, especially close to the vehicle.

## Glazed entrance at Alder Market

In an isolated station build the geometry and instance buffers grew from 89,656 to 112,580 bytes. The station now has 13 meshes and 13,274 triangles including instances, up from 11 and 12,566. The two existing textures still serve the whole station. The moving glazing uses the procedural shop window shader. The 844 × 390 daylight approach to the closed entrance rose from 296 draws and 1,553,308 triangles across all passes to 298 and 1,554,016. After entering, traffic in the opposite direction can change counts with timing. The production JavaScript total is 3,071,171 bytes. Gzip level 6 JavaScript plus CSS grew by 1,106 bytes to 1,194,077.

## Market street sound and stereo checks

The two machinery voices share the existing street noise buffer. The graph starts on foot when the doors move in range or fans become audible. It stops the sources on mute, on leaving earshot or on returning to the car. The combined JavaScript size grew by 2,775 bytes to 3,073,946. Gzipped JavaScript and CSS grew by 1,037 bytes to 1,195,114. On the rainy approach at 320 × 480 the closed and opening views still submitted 278 and 277 draws respectively, with 1,447,780 and 1,447,658 triangles across all passes.

For a controlled stereo comparison the Chromium offline graph used a fixed noise seed, 48 kHz, 20 updates per second and 90% volume. At 1.6 m inside the doors with steady rain and one road vehicle, mean square levels in one-second windows rose from −43.7 dBFS with the doors shut to −36.6 dBFS with them open. The previous graph measured −44.5 dBFS in both windows. At 22 m outside the absolute sample difference stayed below 0.00000001. The 16-second round trip peaked at −15.6 dBFS before listening gain. These measurements describe the simulation signal. Physical sound levels depend on the playback device.

## Market stock and checkout

The isolated filling station uses 13 meshes, 13,306 triangles and 114,052 bytes of geometry and instance buffers before approaching the shop. Once nearby, three instanced batches add 336 cans and one mesh serves both checkout screens. That takes the station to 17 meshes, 46,914 triangles, four textures and 144,060 bytes. The can labels and screen textures load on first approach. The hand and cup holder each create their detailed model on first use. No model files or audio recordings are downloaded for this activity.

On the Integra daylight walk, the shelf view at 320 × 480 rose from 140 to 144 draws and from 908,974 to 942,614 triangles across all passes. The production JavaScript total rose by 8,839 bytes to 3,082,785. With CSS, gzip level 6 rose by 3,655 bytes to 1,198,769. A 48 kHz Chromium offline render registered one 2,380 Hz beep at 3.55 seconds. The five-second clip peaked at −23.1 dBFS before listening gain.

## Window light on Market Street

The production JavaScript bundles grew by 1,401 bytes to 3,084,186. With CSS, gzip level 6 grew by 504 bytes to 1,199,273. The effect adds arithmetic to the existing vehicle shader and updates one shared inverse body matrix while the cabin is lit. It adds no textures, geometry, shadow maps or separate light passes.

At 844 × 390, starting the engine and switching to the driver camera in the Integra kept 1,044 draws and 4,694,396 triangles across all passes. The Sierra stayed at 1,379 draws and 4,333,962 triangles. Chromium used software WebGL. Draw counts cannot establish frame rates on a phone.

In the 900 × 620 passenger view, a 300 × 170 sample starting at (540, 220) covers the seat and part of the door. The portion below 6 out of 255 in screen luma fell from 97.0% to 1.1% for the Integra and from 98.8% to 2.9% for the Sierra. Luma uses weights of 0.2126, 0.7152 and 0.0722 on screenshot RGB. This measures shadow detail in the screenshot. It does not measure illuminance.

## Recessed drink holders

Matched 768 × 1024 cabin captures at Alder Market stayed at 649 draws for the Integra and 927 for the Sierra across all passes. Geometry rose by 2,680 triangles in the Integra frame and 2,808 in the Sierra frame. The revised console uses existing trim materials and introduces no new textures. The two detailed GLB files grew by 50,628 and 64,940 bytes respectively. Their combined increase is 115,568 bytes. The production JavaScript total grew by 1,118 bytes to 3,085,304. JavaScript and CSS at gzip level 6 grew by 474 bytes to 1,199,747.

The live site at 6e50b06 was checked separately with Chromium touch emulation. With larger controls and the yoke and rudder held, the occupied control rectangles left 69.3% of the jet view and 68.5% of the Skyhawk view open at 320 × 480. At 844 × 390 these values were 80.6% and 80.3%. The rectangles missed the horizon band in all four checks.

## Alder Fuel in sun and rain

Chromium with SwiftShader compared 0544f43 with the new pad at six points per vehicle. The Integra drove in rain at night and the Sierra in clear daylight. Across all twelve 844 × 390 chase frames, total draws rose by one. The final camera pass had the same number of draws. All passes together ranged from 72 fewer triangles with sheltered tyre spray to 40 more with the twenty canopy reflections. Both driver views with mirrors cost two more draws, including the second headlamp setting. A 320 × 480 chase view and a walk at 390 × 844, 768 × 1024 and 1366 × 768 each added one. No new texture is required. Combined JavaScript grew from 3,085,304 to 3,090,096 bytes. Gzipped JavaScript and CSS grew by 2,167 bytes at level six.

On the rainy approach at x ≈ −1036.38 m, a 460 × 97 pixel crop from (100,178) had 2.44% of pixels above 248 in all colour channels in the first lighting pass. With vehicle masking and reduced lamp power this fell to 0%. The two red streaks behind the car remained visible. Multiple software browsers ran concurrently. Their frame times include substantial CPU contention and readback stalls and are unsuitable for phone frame rate estimates.

## Four wheel contacts at Alder Fuel

The Sierra contact sweep took a median 0.674 μs per update in the bay in five warm Node batches of 100,000 updates at a simulated 6 m/s. Outside the station the early exit took 0.019 μs. This isolates the intersection arithmetic from audio and rendering. The two 180 ms mono buffers use 34,560 bytes together at 24 kHz and are created only on demand. The change adds 2,330 bytes of JavaScript and 1,057 bytes to the gzipped JavaScript and CSS total.

Two Chromium runs per car recorded 36 actual Web Audio starts each, compared with zero at d104b5f. The same 383 Integra and 335 Sierra drive samples per matched wheel comparison yielded 36 strikes each in offline playback. Before the first drain, 16-bit samples agreed to within one quantisation step. Exterior tyre peaks rose from 0.0177 to 0.0358 in the Integra and from 0.0191 to 0.0614 in the Sierra. With the engine processor replaying the recorded settings at 55% volume, exterior peaks were 0.410 and 0.386 respectively. Cabin peaks were 0.313 and 0.358. Measurements use stereo PCM at 48 kHz before listening gain or encoding. The mix excludes city ambience and other vehicles.

## Water carried onto the pad

Two wet station drives in Chromium compared the wheel traces with 5afbb6d before changing the walking exit position. At 844 × 390 one draw was added. The Integra added 40, 352, 600 and 624 triangles on entry, alongside the pumps, nearer the middle and after stopping. The Sierra added 40, 276, 460 and 516. At 320 × 480 the parked view kept the same triangle differences. After 36 simulated seconds both desktop views were back to the baseline draw and triangle counts.

The two wheel paths were visible behind each vehicle at x ≈ −1049 m. Over image rows 272–328, the largest column mean drops in brightness in the left and right wheel regions were 21 and 9 points in the Integra’s night drive and 26 and 11 in the Sierra’s daytime rain on a 0–255 RGB mean scale. Noise, weather and moving lights can also change pixel values.

The dynamic geometry is allocated on the first wet print. Three four-float attributes at 512 instances use 24 KiB. The maximum is 1,024 triangles. The forecourt exit fix and water effect together added 3,761 JavaScript bytes or 1,423 bytes to gzipped JavaScript and CSS. These are software rendering checks. Physical device frame times remain unmeasured.

## Rain at the end of Alder Market

At 844 × 390 the cockpit view around the corner at x = −1035 m and z = −278.27 m used 267 draws and 1,289,491 triangles on both builds. The four matched views at the corner including high beams and two walking positions had identical draw and triangle counts. There are no additional textures, passes or instance attributes. Gzip level six JavaScript and CSS increased by 520 bytes to 1,204,914 bytes.

A 324 × 84 pixel pavement crop at (500,192) went from 29.45% of pixels above 248 in every channel to zero. In a separate diagnostic view facing the wall, 24.21% of a 296 × 111 crop at (546,174) exceeded the threshold with just the canopy reflections enabled. The same region in the revised full scene was below the threshold throughout. Two 26 × 26 samples behind the Integra at y = 299, centered on x = 392 and 473, rose from 177 and 173 mean red to 248 and 252 while braking. Colour samples are screen values. The concurrent Chromium software renders include GPU readback and do not measure physical phone frame rates.

## Separate brake lamps

Across 14 matched Chromium frames at 844 × 390 and 320 × 480, the Integra used four fewer draws and the Sierra used two more across all passes. The added geometry cost 1,360–1,439 triangles on the Integra and 1,776–1,855 on the Sierra. Sharing the wheel cap finish kept the Integra at 98 meshes, down from 100. Gzip level six JavaScript and CSS grew by 315 bytes to 1,205,229. These counts come from software WebGL with emulated touch.

At night the brightest center lamp row in the 844 × 390 Integra view rose from 18 to 219 mean red on braking and fell to 18 on release. The Sierra rose from 33 to 228 and fell to 33. These eight-bit screen samples show display contrast only.

## Headlight visibility around obstacles

The change reuses one 256 × 1 RGBA8 traffic texture and adds one four-component uniform to pavement materials. JavaScript and CSS grew by 660 bytes at gzip level six to 1,205,889 bytes. The Sierra signpost view on high beams held at 867 draws and 1,472,931 triangles. The Integra at the wet corner held at 267 draws and 1,289,491 triangles. In the Sierra sign view the 154 × 40 patch at (368,154) gained 9.75 mean RGB levels. The darkest change in the shadow was −26 and the brightest change alongside was +71.

A Node CPU sample alternated views along a 65 m pass of the fuel station. Each of four runs measured 25,000 updates after 4,000 warm-up steps, with a moving bumper and the map upload flag. With the nearby solids enabled, median and 95th percentile time were 6.62 and 20.86 microseconds on low and 12.79 and 52.10 with fog lamps. Traffic alone measured 1.12 and 1.75 on low, 1.75 and 3.60 with fog. This excludes rendering and GPU transfer.

The rainy drive through the pump lane used the wipers and live mirrors. At 844 × 390 the entry frame used 1,390 draws, the rolling view used 1,392 and the stop used 1,391. The stopped phone view at 320 × 480 used 1,319. Both builds produced these counts. Software-rendered Chromium with touch emulation cannot establish device frame rates.

## Pedestrian lighting at both exits

At 844 × 390 the daylight approach used 864 draws and 1,469,043 triangles, up 528 triangles with unchanged draws. The rainy stop at the yield markings used 872 draws and 1,502,413 triangles, up 611 triangles. The sign faces use unused pixels beside the existing number labels. Removing one 512 × 64 text row saves 128 KiB of uncompressed RGBA storage before mipmaps. JavaScript and CSS grew by 761 bytes at gzip level six to 1,206,650.

In the same rainy stop, the pedestrian’s shirt at (486,126) over 8 × 22 pixels rose from 146.4 to 174.6 in weighted eight-bit RGB. The dog at (555,185) over 12 × 8 pixels rose from 174.9 to 188.4. The sidewalk at (280,193) over 105 × 17 pixels rose from 171.9 to 191.5. None of these samples contained pixels above 248 on all three channels. The coefficients were 0.2126, 0.7152 and 0.0722 applied to the displayed values. These measurements describe the Chromium software render with emulated input.

The Sierra at the Union Square exit on the wet low beam frame changed from 269 draws and 1,288,117 triangles to 270 and 1,291,037. The same view on high beams also added one draw and 2,920 triangles. That is the largest increase among the two close approaches.

## Library Street at Willow

At z = −318.4 m the 844 × 390 Chromium captures before and after the change both used 305 draw calls and 1,257,650 triangles for the Integra. In rain the Sierra used 320 and 1,347,034 in both captures. The production JavaScript and CSS grew by 394 bytes at gzip level six. There is no new geometry or texture.

In Node 24, seven alternating runs of 240 traffic steps with transit after 60 warm-up steps gave median times of 1.069 ms before and 0.585 ms after per 50 ms step. Run averages varied from 0.49 to 6.39 ms on the shared host. This check bounds the cost in this replay. The variance is too large to infer a speedup or predict physical device frame rates.

## Speed limits and waterfront arrows

On Library Street just beyond Market, the parked Integra at 844 × 390 went from 307 draws and 1,202,054 triangles to 308 and 1,202,176. The final rainy Sierra stop changed from 107 draws and 449,794 triangles to 108 and 450,228. The sign texture uses 256 KiB of RGBA before mipmaps. Production JS and CSS totalled 1,208,250 bytes at gzip level six, up 1,206 bytes.

In the rainy Sierra view at z = −1423 m the W1-7 arrow at (419,133) over 14 × 7 pixels measured 76.8 on low beams and 141.4 on high beams using weighted eight-bit RGB. Both views showed the black arrow on the yellow panel. Measurements use Chromium with emulated touch and software WebGL.

## Library Street lamps and promenade

In the Sierra at the wet stop, the 844 × 390 capture went from 108 draws and 450,228 triangles to 109 and 460,850. A first pass with round fittings used 464,066 triangles. Square footings, end caps and lantern bases saved 3,216 triangles there. In the 320 × 480 parked Integra the change was from 79 draws and 409,476 triangles to 80 and 416,906. The guardrail infill uses one instanced draw and one 64 × 4 mask. Compressed JS and CSS grew 1,098 bytes to 1,209,348 at gzip level six.

At the same Sierra low beam position in rain, the pedestrian’s shirt at (684,150) over 16 × 18 pixels rose from 16.1 to 49.0 in weighted eight-bit RGB. After driving from z = −1352 m and braking, the cyclist’s jacket at (425,149) over 9 × 9 pixels rose from 18.1 to 72.1. On foot, the side of the parked Integra at (200,232) over 62 × 33 pixels rose from 4.4 to 34.3. No sample had a pixel above 248 on all three channels. These are Chromium software render measurements with emulated touch.

### Driver horns and the full wet route

The production build totaled 1,210,111 bytes of compressed JS and CSS (+763). Chromium rendered isolated tap and held samples at unity street gain. Integra and Sierra tap RMS fell to zero in the 400–500 ms window. Held RMS stayed at 0.03172 and 0.03286 respectively. Exterior peak amplitudes were 0.12116 and 0.10689. Two horn oscillators stayed active across a touch to keyboard transfer and both stopped on release.

The Sierra completed the five-stop Harbor drive in night rain under scripted gamepad input with traffic active. It traveled 7,924.6 m and stopped within 0.2 m of Ridge Highway with zero recorded collisions. The last view logged 99 main draws and 561,976 triangles. Stepped browser playback measures route progression, not real-time frame rate.

### Guided jet flap controls

The production build grew by 56 compressed JS and CSS bytes to 1,210,167. The 320 × 480 handoff on final kept 71.9% of the viewport outside the measured control rectangles with trim expanded, with no covered buttons or horizon overlap. The guided tests spanned 320 × 480, 400 × 320, 844 × 390, 768 × 1024 and 1366 × 768. The 738 and Skyhawk on the public 073304f build also passed the three-finger manual flap and trim checks in both phone orientations.

### Westview at night

Compressed JS and CSS totaled 1,210,547 bytes (+380). Early 844 × 390 captures with the Sierra parked at the end of the Harbor drive in rain showed better visibility. The first pass also kept the sidewalk mesh visible past the junction. Software WebGL was used for image comparisons, so these costs do not predict device FPS.

From the seat, mean weighted RGB on the left crossing rose from 9.7 to 86.5 and on the right from 20.5 to 103.2 on a 0–255 scale. The boxes began at (169,173) and (526,174) and measured 48 × 8 and 46 × 9 pixels. The two rain reflections on the road also remained distinct. The layout check sampled 12,424 walking positions against lamps, benches and signs and found no obstruction from those fixtures.

On the Integra drive, the first highway frame after the crossing rose from 138,914 to 251,042 main triangles before the visibility fix. Keeping the junction objects in separate batches brought it back to 139,778 with 54 main draws (originally 50). Mean absolute pixel change between the lit and optimized versions was less than 0.002 on an 8-bit scale. Farther up the highway the stopped view used 50 draws and 148,738 triangles, 36 triangles above the original. The tradeoff on approach at z = 1176 m was 97 main draws versus 78, or 221 versus 201 across all passes.

### Braking downhill

The updated production build used 1,211,234 bytes of JS and CSS at gzip level six, up 687 bytes. No scene geometry or textures were added. The slip calculation runs at a maximum step of 1/600 s only while braking at speed.

From 16.06 m/s the Sierra stopped in 27.12 m before and 28.52 m after the change on wet pavement. From 16.10 m/s the Integra stopped in 18.81 m before and 19.35 m after in the dry. Each pair used the same 12% downhill segment, automatic transmission, emulated accelerator and full brake. Distances integrate ground speed at 50 Hz from the pedal change. The original simulation held ideal peak grip. The new one had brief pressure reductions and wheel recovery.

The wet Sierra cabin replay peaked at 0.1483 and the exterior at 0.1996. The last 50 ms of each were silent. The 48 kHz stereo recordings isolate tires and brakes at unity street gain. The tests used stepped Chromium with selected software WebGL frames.

## Returning from Alder Heights in night rain

The production build measured 1,213,339 gzip bytes of JS and CSS at level six, up 2,105 bytes. The new signs share one 512 × 512 canvas texture. At the crest they added two draws and 308 triangles in isolation. Culling static tiles behind the weather reduced submissions overall.

| Sierra, 844 × 390 | Previous draws | New draws | Previous triangles | New triangles |
| --- | ---: | ---: | ---: | ---: |
| Crest, dipped beams | 613 | 589 | 1,762,457 | 1,503,969 |
| Braked near Westview | 627 | 601 | 1,972,044 | 1,707,976 |

These totals include all passes in the captured frames. The crest low beam image with signs changed by at most five levels per colour channel after adding weather culling. In a fixed 17 × 18 pixel region around the grade sign, mean weighted RGB was 62.3 with low beams, 62.5 with the previous high beams and 68.7 with the wider high beam. This measures the visible effect on the rendered image. Chromium used a stepped simulation clock and software WebGL, so these captures cannot establish hardware frame rates.

## Engine response under load

The production build measured 1,213,679 gzip bytes for JS and CSS at level six, up 340 bytes. The audio processor adds one smoothed throttle value. No additional oscillators, audio files or geometry are required. The workshop refreshes numerical output and bar positions at up to 30 Hz.

In a Chromium run from startup through full acceleration, lift and stopping, the first Sierra gear change previously held audio load at 40% for eight consecutive 20 ms samples. It now falls from 85% to 34% and climbs back to 97%. For the exterior track from 2.95 to 6.10 seconds, the 30–155 Hz band rose from 17.6% to 23.6% of total energy using a Hann window. Unweighted RMS level was −16.38 dBFS before and −16.39 after. The 48 kHz mono renders isolate the engine worklet. No device loudness inference is possible.

The 844 × 390 studio check showed 515 N·m and 313 hp at roughly 4,326 rpm on the Sierra. On the Integra it showed 241 N·m and 197 hp near 5,842 rpm. The same test checked the bars at 320 × 480, 768 × 1,024 and 1,366 × 768. Stepping each assembly in 5° increments gave one visible ignition interval per cylinder over 720° under load, zero with fuel cut and unchanged piston travel.

In each 15.26 s engine capture the load control matched input torque divided by rated peak in all 307 samples above 98% throttle. The Sierra reached 64 mph and the Integra 65 mph, with zero blocked movements. Exterior and cabin peak levels were 0.392 and 0.371 for the Sierra and 0.444 and 0.358 for the Integra at the test gain.

## Ground and wet reflections at Westview

Two 844 × 390 Chromium drives started on Highway 8 at x = −997.23 m, z = 1318 m. In the low-beam Sierra view the top part of both reflections previously ended at the same depth. In a fixed crop (248 ≤ x < 544, 160 ≤ y < 196) there were 305 amber pixels before and 986 after the survey change. The sample used R > 70, R > 1.4 B and G > 1.2 B in the captured 8-bit image. This is a coverage check, not a measurement of light intensity.

| View | Draws before / after | Triangles before / after |
| --- | ---: | ---: |
| Integra, sunset, 28 mph | 628 / 628 | 1,919,148 / 1,920,690 |
| Integra, crossing Westview | 613 / 613 | 1,899,772 / 1,901,318 |
| Sierra, rain, low beam | 597 / 597 | 1,700,132 / 1,701,828 |
| Sierra, rain, high beam | 598 / 598 | 1,700,196 / 1,701,896 |
| Sierra, rain, 20 mph | 602 / 602 | 1,691,254 / 1,692,968 |

The 19 scripts and eight stylesheets compressed with gzip at level six grew by 407 bytes in total to 1,214,086 bytes. The flight journey started the Skyhawk, climbed through 39 ft at 75 kt, switched to the 738 over the city and completed a guided landing at 174 ft/min and shutdown. Browser runs used emulated touch and software WebGL. Physical phone GPU timing remains unmeasured.

## Pine Hills pedestrian entrances

The two drives on Library Street started at z = 1256 m. The Integra at sunset and the Sierra in night rain both passed the paths and stopped without a blocked movement. The two walks started at Plaza Way's sign and looked back from inside the park. The comparison included 320 × 480, 844 × 390, 768 × 1024 and 1366 × 768 in Chromium with touch emulation. Across 19 matched images the largest increases were two draws and 6,516 triangles. The largest relative geometry change was 0.401% rounded up. These counts include all passes and give no physical-device frame rate.

| Render | Draws before / after | Triangles before / after |
| --- | ---: | ---: |
| Approach in the Integra | 600 / 601 | 1,993,862 / 2,000,150 |
| Approach in the Sierra | 576 / 577 | 1,751,132 / 1,757,428 |
| 320 px on foot | 249 / 250 | 1,509,298 / 1,514,758 |
| Night on foot | 384 / 385 | 1,958,582 / 1,964,806 |

All sign faces share a 512 × 384 canvas with three street names. The base RGBA image takes 768 KiB before mipmaps. The gzip size of scripts and stylesheets rose by 1,596 bytes to 1,215,682 bytes.

## Library Street gardens

Compared 19 matched views against the signed entrances. The Integra at sunset and the Sierra in rain each started, drove past the park and stopped. Position differences at the 12 driving samples were under 0.1 mm. The largest increase across those views and seven on foot was 10 draws and 58,110 triangles, up to 3.32%. Chromium with SwiftShader and a controlled simulation clock measures submitted work here. These numbers cannot predict phone frame rates.

| Render | Draws before / after | Triangles before / after |
| --- | ---: | ---: |
| Integra beside the gardens | 599 / 609 | 1,988,290 / 2,046,400 |
| Sierra by the gateway | 577 / 587 | 1,757,428 / 1,815,538 |
| Plaza Way sign at 320 px | 250 / 254 | 1,514,758 / 1,544,668 |
| On the path | 264 / 266 | 1,619,312 / 1,652,010 |

The 196 fir crowns share one 252-triangle mesh in nine batches with 320 m cells. Grass samples the same 128 × 128 single-channel texture at two scales, 16 KiB before mipmaps. Scripts and stylesheets total 1,217,812 bytes gzipped, an increase of 2,130 bytes.

## Crossing and boarding from the curb

The new checks read the height already sampled for the walking camera. They add 86 bytes to the compressed scripts and stylesheets, now 1,217,898 bytes. In Chromium at 320 × 480 the rainy view waiting at Pine Avenue submitted 421 draws and 1,660,440 triangles. During the eight-second countdown it submitted 323 draws and 1,459,700 triangles. The train departure from Market Street at 844 × 390 submitted 540 draws and 2,062,398 triangles. These are software-rendered samples.

Five matched views of the daytime walk and three matched views at transit stops had identical triangle and draw counts before and after the prompt fix. Both frames taken in the roadway were pixel-identical. The changed pixels were at the sidewalk, stop and station.

## Pine Avenue ramps and signal bases

The 80 corners use eight batches of one shared mesh. Across 12,960 samples, the rendered slope and the walking and wheel surface agreed to within 0.001 mm. Another 320 rays checked the hardware at the bases of the relocated signals. Compressed scripts and stylesheets total 1,219,811 bytes, up 1,913 bytes.

In Chromium with software rendering, the 844 × 390 daylight view at the curb went from 689 to 691 draws and from 2,262,888 to 2,270,270 triangles. The rainy 320 × 480 view at the curb went from 421 to 423 draws and from 1,660,440 to 1,668,362 triangles.

When the car is parked on the corner the walk starts farther from the signal pole. Of 22 views taken from the same parking position, 19 differed by less than 1% in triangle count. Two rainy 320 × 480 views on the stripes added 44 draws and up to 10.8% more triangles. Looking across the road in rain at 844 × 390 added 35 draws and 14.8% more triangles. These samples include the change in viewpoint.

For a controlled comparison the browser set both walkers on the original landing at (−990.72, 409.28). Their positions matched at the curb and at both countdown readings. In those three portrait views the new crossing added two draws and 5,120 triangles each. The landscape view of the eight-second countdown added two draws and 5,192 triangles. The largest increase was under 0.36%. A separate walk from 5.7 m farther back stopped behind a pedestrian in both versions. None of these tests measures a physical phone's frame rate.

## Pedestrians at the Pine Avenue crossing

On a rainy 320 × 480 crossing that started on Walk, the first four views matched the previous build exactly in draw and triangle counts. At the curb, both drew 1,668,172 triangles in 424 calls across all passes. At the meeting point both drew 1,664,024 in 396. The views diverge after that because the walker now reaches the far sidewalk. These are Chromium software WebGL samples. The production JavaScript and CSS total grew by 1,510 bytes to 1,221,321 bytes gzip.

## Market Street gutters

The road gained 133,056 bytes of vertex data for 1,636 block faces. Its 5,844 inlets share the road draw and use no new image textures. The 32 m lookup grid occupies 3,724 cells. Production scripts and styles grew by 2,309 bytes gzip to 1,223,630.

All ten matched software WebGL views from the sidewalk had identical draw and triangle counts before and after. At 320 × 480, daylight took 354 calls and 1,317,972 triangles. Night rain took 581 calls and 1,110,820 triangles. These counts exclude the cost of extra shading instructions. They do not establish a hardware frame rate.

The 48 kHz stereo tyre render at 6 m/s placed the strongest responses 457 ms apart in the Integra and 634 ms apart in the Sierra. For a right-side pass the added signal was about three times as strong in the right channel by RMS. The highest absolute sample across the four new clips was 0.1512 or less on a scale of 0 to 1. These tests isolate the tyre mix.

## Market Street corner castings

The original Exchange Street photo walk caught an obstruction and the first layout exceeded the 650 batch limit. A new shared batch now draws the anchors near the camera. All the paving remains in the scene at flight distance. The original photo walk and the original geometry budget both passed.

The final rainy 320 × 480 approach to Market Street went from 593 to 596 calls and from 1,220,264 to 1,254,988 triangles. The close view of the tactile panel went from 456 to 459 calls and from 876,510 to 890,678 triangles. The three views near the curb and one tablet view all added less than 2.9% by triangle count. These are software WebGL samples. The production JS and CSS total was 1,224,840 bytes gzip, up 1,210.

## Windshield motor and rain sensor

Production scripts and styles grew by 1,334 bytes gzip to 1,226,174. The blades use their existing morph targets. The first audible sweep allocates three mono buffers with a combined 408,672 bytes of sample data at 24 kHz. Each reversal reuses the same short recording of the synthesized linkage and blade flip.

In eight-second stereo renders at 48 kHz, the rain stopped at five seconds. The Integra made its final return at 5.20 s and the Sierra at 5.50 s. Each produced eight reversals. Absolute peaks in the cabin were 0.06375 and 0.07376 respectively. From outside they were 0.03113 and 0.03125. The final second was silent in all four isolated mixes.

The eight matched cabin renders at Alder Fuel include the change to the Market Street anchor batch. The approaches added 14,496 triangles and no draws. At the pump, both cars added 9,568 triangles and dropped one draw across the main view and mirrors. Across all eight views the triangle count grew by less than 0.5%. A separate run with rasterization suppressed checked the glass and audio events through the exit in each vehicle.

## Orchard House descent

The 144 existing tire spray streams now carry two additional floats each, for 1,152 bytes of instance data. The existing shader positions each spray stream using the axle height and the grade. The production JS and CSS grew by 184 bytes to 1,226,358 bytes gzip.

In the 844 × 390 driver views at the ticket gate both builds drew 3,710,873 triangles in 765 calls for the Integra and 3,253,487 in 1,088 for the Sierra. Final camera positions on B1 differed because both cars stopped sooner. The counts include mirrors and shadow passes in Chromium software WebGL.

Four isolated 48 kHz stereo renders use a constant speed of 6 m/s through the Orchard House ramp. In the left channel, 2.4 to 4 kHz power dropped by 6.51 dB inside the Integra and 5.92 dB inside the Sierra between the wet approach and dry deck. Outside it dropped by 7.60 dB and 7.01 dB respectively. The two windows run from 0.6 to 1.3 s and 5.4 to 6.1 s. These are digital signal comparisons.

## Exhaust and compressor response

The production JS and CSS total 1,226,482 bytes gzip, up 124 bytes. At 48 kHz the extra V8 return path holds 109 floats (436 bytes) and a damping value. The Integra adds a scalar compressor state. Neither change adds geometry, downloaded audio or per-event buffers.

A Node benchmark replayed eight seconds of 48 kHz stereo in 3,000 blocks of 128 frames per run. After two warmups the median CPU time over eight alternating runs changed from 337.5 to 336 ms for the Sierra and 304 to 319 ms for the Integra. The range across individual runs was 244 to 500 ms on this shared host. These results measure synthesis cost. Device latency and dropped audio buffers still need hardware checks.

## Starter and rundown

The production JS and CSS grew by 180 bytes to 1,226,662 bytes gzip. The starter now runs its gear and clutch filters only while engaged or releasing. In the same eight-second 48 kHz Node benchmark, median CPU time for the Sierra changed from 322.5 to 272 ms and the Integra from 332.5 to 293 ms. Individual runs ranged from 215 to 659 ms under variable host load. The figures cannot establish a speedup on a phone.

## Pedestrian signals and traffic

The JS and CSS grew by 591 bytes to 1,227,253 bytes gzip. All 752 display faces still share one instanced draw. The atlas grew from 1664 × 96 to 1456 × 168, adding 339,456 bytes at four bytes per pixel before mipmaps. Each corner adds two boxes to static geometry. The 1366 × 768 daylight close-up at Market and Library used 302 calls in both builds and 1,212,286 versus 1,212,118 triangles. The 768 × 1024 rainy night view changed from 251 to 260 calls and 1,033,762 to 1,048,004 triangles. Moving traffic and people differed between frames.

With transit enabled, 3,000 steps of 100 ms sampled 168 approaches along Library, Market and Pine. The old timing produced 1,759 through and turning exits in five minutes. Lengthening the pedestrian interval yielded 1,572. Requesting an open path at braking distance on green brought that up to 1,605. Across 50,232 lane observations the mean stopped queue rose from 1.21 to 1.33 vehicles and the 95th percentile fell from six to five.

## Permissive turns at Union Square

Run `npm run bench:signals` to replay ten minutes of seeded traffic with transit, using the simulator's 50 ms maximum step. The 168 approaches include signalized intersections on Market Street, Library Street and Pine Avenue. Counts exclude buses and bicycles. For each approach the benchmark samples the queue once per second and records the elapsed wait of each vehicle below 0.3 m/s. A vehicle stopped for a long time can therefore contribute multiple observations.

| Metric | 78eff98 | Revised turns |
| --- | ---: | ---: |
| Vehicles clearing these approaches | 3,017 | 3,377 |
| Mean queue across 100,632 lane observations | 1.42 | 1.34 |
| 95th percentile queue | 6 | 5 |
| 95th percentile elapsed wait | 101.55 s | 44.15 s |
| Longest observed wait | 380 s | 142.4 s |
| Pedestrian phases with seven positive one-second samples out of 903 | 871 | 897 |
| Pedestrian phases with zero positive samples | 3 | 0 |

In a separate replay at 100 ms per step, 3,246 and 3,465 vehicles cleared the same approaches. The 95th percentile elapsed waits were 89.6 and 43.5 seconds. The result depends on the timing of arrivals.

The production JS and CSS grew by 716 bytes to 1,227,969 bytes gzip. The driving and flight views share 94 additional bytes of pedestrian timing per traffic packet. In matched 910 × 534 street views eight seconds into the green, both builds submitted 1,047 calls and 2,170,966 triangles by day, and 1,256 calls and 1,866,874 triangles in night rain. These counts include shadow passes. The browser ran on software WebGL.

For a separate Node timing comparison, alternated builds over eight runs of 1,200 steps each with transit. Discarding two warmups, the median elapsed time per step rose from 2.095 to 2.352 ms. Median process CPU time rose from 2.097 to 2.500 ms. The new build includes computing signal holds on every step. These are local simulation costs on a shared host, independent of rendering. Physical phone frame times remain unmeasured.

A 2,600-step CPU profile attributed 47.3% of samples inside the bundled module to the vehicle step, 19.8% to junction reservations, 10.9% to building queues and 8.7% to positioning vehicles. Computing the additional red holds accounted for 1.5%. These shares describe the revised simulation. The profile does not isolate the causes of the increase in elapsed time.

## Market Loop and bicycle turns

Replayed ten minutes with transit in 50 ms steps. As in `npm run bench:signals`, sampled queues once per second on 168 signalized approaches along Library, Market and Pine. The vehicle rows exclude buses and bicycles. The walk counts include 903 intervals across all 94 signals.

| Metric | 266d630 clear | Revised clear | Revised rain |
| --- | ---: | ---: | ---: |
| Vehicles clearing the sampled approaches | 3,377 | 3,464 | 3,073 |
| Mean queue | 1.34 | 1.30 | 1.25 |
| Peak queue | 11 | 12 | 12 |
| 95th percentile elapsed wait when stopped | 44.15 s | 42.55 s | 43.35 s |
| Longest observed wait | 142.40 s | 111.10 s | 105.60 s |
| Walk phases with seven positive samples | 897 | 895 | 886 |
| Walk phases with six positive samples | 6 | 8 | 17 |

Production JS and CSS grew by 743 bytes to 1,228,712 bytes compressed with gzip level six. The new waiting flag fits the existing traffic packet. Both bike lights use the existing pavement reflection batch. In the 320 × 480 handlebar view both builds drew 339 calls and 1,287,102 triangles including shadows. At Maple, 9.69 seconds after green, the daylight street view changed from 254 to 262 calls and 1,398,438 to 1,416,910 triangles with traffic in different positions. These are Chromium software WebGL counts.

Across all signalized left turns in the clear run, the 95th percentile elapsed wait for stopped buses fell from 118.60 to 46.25 seconds, excluding scheduled door dwell. For riders it fell from 99 to 43.50 seconds. Buses finished 12 such turns, up from 11. Riders finished 56, down from 66. The vehicles choose routes as they finish each block, so changes in the order of arrivals can change where they go.

## Turn signals and reversing lamps in night rain

Compared the same 844 × 390 chase view at Alder Market against 9f9efce. All 14 pairs had identical draw counts including shadows (523–526 for the Integra, 954–957 for the Sierra). The existing reflection batch gained 0–12 triangles per frame. At the Route 7 stop, the two bus signal phases held at 716 and 717 calls, with 10 and 16 additional triangles respectively. Production JS and CSS grew by 1,220 bytes to 1,229,932 bytes compressed with gzip level six.

In a fixed 40 × 38 pixel patch behind the left lamp, the Integra left flash changed the mean RGB from (118, 6, 23) to (184, 108, 19) and the Sierra from (93, 4, 21) to (155, 80, 11). The right side changed by at most two levels per channel. Both patches matched between flashes. With hazards and brakes together, the green channel rose on both sides from 26/20 to 117/128 on the Integra and 12/11 to 86/96 on the Sierra. These are rendered pixel and geometry comparisons in Chromium with SwiftShader. Device frame rates remain unmeasured.

## Opposing left turns at 32 intersections

Ran the same ten-minute simulation, 50 ms steps and transit settings as the Market Street comparison. The 64 left-turn pockets span 32 intersections. For the first-green check, count the leading car or van in each pocket with its nose within 1 m of the bar and at least 0.3 seconds of waiting at the start of green. Count a miss if that same driver still heads the waiting queue at 11.5 seconds. Wait percentiles here use half-second observations of stopped vehicles in the pockets.

| Measure | Clear before | Clear after | Rain before | Rain after |
| --- | ---: | ---: | ---: | ---: |
| Misses / sampled starts | 11 / 137 | 0 / 125 | 5 / 105 | 1 / 123 |
| 95th percentile left wait (s) | 58.35 | 39.35 | 48.95 | 40.60 |
| Longest left wait (s) | 111.10 | 54.20 | 99.70 | 72.20 |
| Exits from the 64 approaches, all directions | 1,443 | 1,518 | 1,125 | 1,249 |
| Exits on the broader 168 approaches | 3,464 | 3,360 | 3,073 | 2,923 |
| Longest stopped wait on those 168 approaches (s) | 111.10 | 102.80 | 105.60 | 102.10 |
| All city blocks completed by cars and vans | 44,229 | 44,120 | 38,090 | 37,970 |
| Total bus distance (km) | 6.37 | 6.10 | 7.31 | 5.70 |
| Walk intervals with six positive one-second samples out of 903 | 8 | 11 | 17 | 18 |

Every other measured crossing interval had seven Walk samples. No vehicle body overlaps were detected at the sampled signals within 20 m of the junction, checked every 100 ms. The two sets of approaches overlap and measure different movements. In the normal simulation, route choices depend on the order in which vehicles reach junctions. The change improved the paired lanes while the broader set had fewer exits. The busiest clear-weather queue grew from 12 to 13.

A separate diagnostic gave each driver an individual sequence of random route choices, starting with the same vehicles as in the normal run. With clear weather, missed starts fell from 13 of 149 to zero of 141 and total bus distance increased from 6.299 km to 6.670 km. With rain, bus mileage was 6.673 km before and 6.664 km after, and first-green misses fell from 19 of 138 to zero of 129. This diagnostic changes the source of route choices only in the test harness.

The 512 × 2048 road texture and the road mesh keep their dimensions. The first matched view at Grand and Library drew 320 calls and 1,169,942 triangles by day, 480 calls and 1,446,976 triangles in night rain, including shadows. Each matched its own earlier view. Production JS and CSS grew by 796 bytes to 1,230,728 bytes compressed with gzip level six. These are software WebGL counts, with hardware frame times still open.

## Short turn lanes on Grand Avenue and Ferry Boulevard

Ten minutes at 50 ms per step with the full transit fleet. The twenty approaches are the two ends of ten 110 m blocks. Each now has a dedicated left-turn pocket. Count a car or van when it reaches the next block, including through and right-turn movements. The wait distribution samples stopped cars and vans every half second.

| Measure | Clear before | Clear after | Rain before | Rain after |
| --- | ---: | ---: | ---: | ---: |
| Exits from the 20 approaches | 427 | 512 | 387 | 434 |
| 95th percentile wait there (s) | 46.00 | 35.25 | 45.40 | 35.95 |
| Longest sampled wait there (s) | 99.10 | 91.40 | 102.10 | 48.85 |
| Exits on the wider 168 approaches | 3,360 | 3,477 | 2,923 | 2,882 |
| Longest sampled wait on those 168 approaches (s) | 102.80 | 99.80 | 102.10 | 109.90 |
| All blocks completed by cars and vans | 44,120 | 44,269 | 37,970 | 38,536 |
| All five buses combined (km) | 6.100 | 7.064 | 5.702 | 5.704 |
| Longest stopped bus wait (s) | 54.70 | 56.65 | 102.65 | 75.00 |

Across the wider approaches, rainy exits fell 1.4%. The same ten minutes with a separate route sequence for each driver gave 2,918 to 2,925 rainy exits and 3,329 to 3,326 clear exits. On the 20 new approaches the same comparison gave 460 to 488 rainy exits and 511 to 527 clear exits. Route choices in ordinary play depend on arrival order. The fixed sequences are a diagnostic.

No vehicle overlaps were detected at 100 ms intervals within 20 m of the signals or along the short approaches out to 59 m. For each weather run, 894 complete pedestrian intervals were observed every 50 ms through the end of the latest possible WALK. Each showed 140 positive samples. The largest delay was 5.1 seconds in clear weather and 8.6 in rain. The previous whole-second check ended before a late invitation could finish. It would miss up to three seconds of the new window.

The road atlas remains 512 × 2048. The twenty extra signal heads share the existing instanced material and include the wet-pavement lens positions. JS and CSS together grew by 397 bytes to 1,231,125 bytes compressed at gzip level six.

In matched street views on Grand looking toward Library, daylight held at 559 calls including shadows and increased from 2,015,655 to 2,019,055 triangles. Night rain held at 767 calls and went from 1,647,555 to 1,651,299 triangles. These counts are from Chromium with software WebGL. Frame times on physical phones remain unmeasured.

## Windows on Library Street

Local release builds before and after opening ten lobbies. Matched camera positions and clocks at Grand and Library in Chromium with software WebGL. All passes including shadows. Walking views are 910 × 534. Driving views are 844 × 390. Device frame times remain open.

| Camera | Calls before | Calls after | Triangles before | Triangles after | Change |
| --- | ---: | ---: | ---: | ---: | ---: |
| Night rain · corner | 244 | 250 | 1,052,400 | 1,061,708 | +0.88% |
| Night rain · Aria entrance | 222 | 229 | 1,068,154 | 1,078,654 | +0.98% |
| Night rain · Aria across the curb | 318 | 322 | 1,354,150 | 1,362,664 | +0.63% |
| Night rain · Cassia across the curb | 805 | 811 | 1,566,254 | 1,574,380 | +0.52% |
| Night rain · inside Aria | 1169 | 1179 | 1,654,424 | 1,665,324 | +0.66% |
| Night rain · inside Cassia | 779 | 783 | 1,534,534 | 1,542,648 | +0.53% |
| Night rain · Cassia sidewalk | 243 | 252 | 1,091,978 | 1,102,086 | +0.93% |
| Night rain · at the wheel, stopped | 1037 | 1044 | 1,765,890 | 1,776,390 | +0.59% |
| Night rain · crossing Library | 1018 | 1023 | 1,750,734 | 1,759,254 | +0.49% |
| Daylight · corner | 243 | 249 | 1,010,766 | 1,020,074 | +0.92% |
| Daylight · Aria entrance | 222 | 229 | 1,027,582 | 1,038,082 | +1.02% |
| Daylight · Aria across the curb | 328 | 332 | 1,437,516 | 1,446,030 | +0.59% |
| Daylight · Cassia across the curb | 813 | 819 | 1,557,140 | 1,565,266 | +0.52% |
| Daylight · inside Aria | 971 | 981 | 2,057,504 | 2,068,404 | +0.53% |
| Daylight · inside Cassia | 783 | 787 | 1,507,554 | 1,515,668 | +0.54% |
| Daylight · Cassia sidewalk | 240 | 249 | 1,051,494 | 1,061,602 | +0.96% |
| Daylight · at the wheel, stopped | 391 | 397 | 1,444,972 | 1,454,680 | +0.67% |
| Daylight · crossing Library | 359 | 364 | 1,436,674 | 1,445,194 | +0.59% |

Each room adds one glass draw and one planter draw when visible. The fascia, metalwork, stone and lights reuse the city batches. Five rooms show a second print using their existing artwork. No new texture files. JS and CSS went from 1,231,125 to 1,232,748 bytes at gzip level six.

The precipitation mesh keeps the same 18,500 drop limit. Scanning the downtown 16 m cells found at most nine of 254 lobby roofs in range of a camera. Each roof and its canopies take two of the 32 available vec4 entries. A camera moving to a new cell updates the list. A comparison with the first glazing prototype at Aria showed the streaks across the lift were gone. Exterior streaks and the wet pane remained visible.

## Beacon Studio street display

Matched 910 × 534 walking views at Grand and Library in Chromium with software WebGL. Counts include shadows. The camera, initial traffic and clock were held constant for each pair.

| View | Calls before | Calls after | Triangles before | Triangles after | Change |
| --- | ---: | ---: | ---: | ---: | ---: |
| Daylight · across Grand | 567 | 572 | 2,002,642 | 2,033,014 | +1.52% |
| Daylight · near the ramp | 405 | 410 | 1,532,528 | 1,562,900 | +1.98% |
| Daylight · paint samples | 348 | 353 | 1,474,750 | 1,505,122 | +2.06% |
| Daylight · alloys | 355 | 360 | 1,506,362 | 1,536,734 | +2.02% |
| Daylight · ticket lane | 849 | 854 | 1,742,586 | 1,772,958 | +1.74% |
| Daylight · from the alley | 312 | 317 | 1,149,106 | 1,179,478 | +2.64% |
| Night rain · across Grand | 773 | 778 | 1,650,468 | 1,680,840 | +1.84% |
| Night rain · near the ramp | 393 | 398 | 1,407,884 | 1,438,256 | +2.16% |
| Night rain · paint samples | 375 | 380 | 1,462,598 | 1,492,970 | +2.08% |
| Night rain · alloys | 358 | 363 | 1,473,502 | 1,503,874 | +2.06% |
| Night rain · ticket lane | 836 | 841 | 1,604,226 | 1,634,598 | +1.89% |
| Night rain · from the alley | 313 | 318 | 1,189,874 | 1,220,246 | +2.55% |

The display uses the parking kit’s shell, light and sign batches, one glass plane and a single instanced draw for ten painted forms. The B4 car and deck remain unloaded during a street visit. JS and CSS grew by 1,872 bytes to 1,234,620 bytes compressed with gzip level six.

### Loaded city geometry across the three changes

Ran the same city geometry benchmark on the earlier source, both intermediate commits and the display build. It counts unique geometry index and attribute buffers once, with browser drawing and traffic downloads excluded. It omits instance data, textures and renderer allocations.

| Source | Geometries | Vertices | Buffer bytes |
| --- | ---: | ---: | ---: |
| cb39994, earlier build | 1,347 | 7,056,438 | 192,001,474 |
| 6120703, turn lanes | 1,347 | 7,056,518 | 192,005,074 |
| a9fe8ce, windows and roofs | 1,349 | 7,057,650 | 192,034,554 |
| Beacon Studio window | 1,354 | 7,074,421 | 192,552,828 |

The display step added 518,274 buffer bytes. Across the three changes the increase was 551,354 bytes (0.29%). This comparison measures geometry storage. Concurrent browser jobs and software rasterisation prevent a useful mobile frame time estimate.

## Wet pavement at underground entrances

Repeated the Sierra night drive in rain on the Beacon Studio build and after the reflection change. Chromium rendered the same four views at 844 × 390 with software WebGL. Total draw calls including shadow passes were unchanged in each pair.

| Frame | Calls per build | Earlier triangles | New triangles | Change |
| --- | ---: | ---: | ---: | ---: |
| Waiting | 1,107 | 1,978,646 | 1,980,372 | +0.087% |
| Gate open | 1,148 | 2,217,312 | 2,219,034 | +0.078% |
| At the crest | 1,136 | 2,162,172 | 2,163,964 | +0.083% |
| Braking on the ramp | 1,078 | 2,085,804 | 2,087,470 | +0.080% |

The extra triangles subdivide the active reflections in the entrance view. The ramp profile uses 27 floats. All ten public underground garages passed the strip height and enclosed deck checks. The estate and above-ground parkades keep their existing paths. These counts do not establish phone frame rates.

## 738 downwind acceleration

Replayed the guided departure at 60 updates per simulated second with the default 6,450 kg fuel load, calm air and the dry runway. The comparison used the flight, guidance and engine functions from `1d2433a` and the revision, with TypeScript annotations removed in a standalone V8 runtime. The original trajectory reproduced the earlier 20,155.52 m circuit and 629.43 m landing roll.

| Measurement | Previous | Revised |
| --- | ---: | ---: |
| Time with flaps fully retracted | 0 s | 17.73 s |
| Peak indicated speed | 163.95 kt | 195.31 kt |
| Largest downward rate on city leg | 571 ft/min | 179 ft/min |
| Circuit duration | 276.1 s | 269.0 s |
| Simulated fuel used | 184.97 kg | 180.69 kg |
| Sink at touchdown | 175.31 ft/min | 175.55 ft/min |
| Runway remaining after stop | 526.97 m | 527.29 m |

After one warmup each, seven interleaved unpaced circuits took a median 28.9 µs before and 26.2 µs after per 1/60 s physics update. The ranges overlapped at 24.6–32.2 and 24.6–32.5 µs. This measures the equations only. It excludes rendering, input, audio, TypeScript compilation and phone performance.

Across 30 runs with 850, 3,200 and 6,450 kg starting fuel, 10, 30, 47, 60 and 120 updates per second, and runway grip 1.0 or 0.74, the flaps stayed fully up for 17.7–20.9 seconds. Every run finished on the runway, with at least 390 m remaining. No run triggered a stall warning or overspeed.

## 738 missed approach

Replayed the simulator equations in standalone V8 at 10, 30 and 60 updates per simulated second. Each run began either on the runway with a guided departure or on final. At each start and update rate both runway grip values, 1 and 0.74, were used. The guided requests were at 80, 150, 350 and 450 ft. Two more runs per combination took over manually just before the request, with trim set to −6 at 210 ft or +8 at 340 ft.

All 72 flights reached the next rollout and stopped on the strip. Across these runs the gear retraction command came at 297–339 ft/min of climb. Sink at the eventual touchdown was 174.75–176.34 ft/min and at least 389 m remained after stopping. In the 60 Hz wet final at 80 ft the jet descended to 17.86 m above the strip, began raising the gear after 3.05 seconds and ultimately stopped with 390.70 m remaining.

The first handoff design permitted four hard landings in 144 combined boundary cases. With the revised guard all 72 requests at 76 ft in manual mode were rejected and all 72 at 450 ft were accepted. An additional 216 manual handoffs at 201 ft tested idle engines, residual control deflection, and both together. During 15 seconds of recovery all 216 remained airborne and were climbing at the end. These tests exclude terrain meshes, rendering and device input. Frame time and actual touch targets require browser verification.

## 738 wing, landing gear and instrument panel

Counts from Three.js r186 scene traversal at full detail against `f974992`. Each mesh instance contributes its indexed or non-indexed triangle count.

| Assembly | Meshes before → after | Triangles before → after |
| --- | ---: | ---: |
| Wings and tail | 52 → 50 | 9,824 → 12,664 |
| Landing gear | 9 → 13 | 22,888 → 23,016 |
| Flight deck | 17 → 20 | 8,730 → 13,948 |

All six display faces use one mesh. Reusing the two pilots’ PFD and ND regions reduces the canvas from 1280 × 256 to 1024 × 256. This saves 256 KiB per base-level RGBA upload. The cockpit still loads on demand. The geometry adds five mesh instances overall with the deck active. GPU timing, actual draw calls after culling and mobile performance remain unmeasured.

## 738 leading edge and gear selector

Three.js r186 scene traversal against `cd0718d`. Buffer bytes include attributes and indices summed per mesh instance.

| Assembly | Meshes before → after | Triangles before → after | Buffer bytes before → after |
| --- | ---: | ---: | ---: |
| Detailed wings and tail | 50 → 54 | 12,664 → 18,044 | 580,720 → 867,304 |
| Lightweight wings and tail | 32 → 42 | 10,368 → 13,732 | 417,184 → 647,896 |
| Flight deck | 20 → 21 | 13,948 → 14,254 | 1,051,596 → 1,074,824 |

Grouping spoilers along common hinges saved six detailed meshes. World positions of all 1,824 spoiler vertices agreed within 2 × 10⁻¹⁵ m at five tested positions. The flap and gear panel shares the instrument mesh and increases the canvas from 1024 × 256 to 1120 × 256, adding 96 KiB per base-level RGBA upload. Actual GPU work, frame times and memory on mobile remain unmeasured.

## 738 windshield and wipers

Against `9123ef6`, the full body including the wipers goes from five to six meshes and 11,300 to 12,204 triangles. The flight deck retains 21 meshes and drops from 14,254 to 14,206 triangles. The lightweight flyover uses fixed parked arms and retains five body meshes.

The detailed pair shares one 424-vertex mesh. Interpolating the 25 cached half-poses uses 63,600 bytes of keyframe data. Each motion update marks 5,088 position bytes for upload. The position version stayed unchanged during pause, dry parking and the intermittent dwell. These are geometry measurements. WebGL timings are still open.

## 738 guidance panel

Three.js r186 counts against `42e8e4e` went from 21 to 22 deck meshes and 14,206 to 16,054 triangles. The instrument windows and 14 raised caps share the same map. The new 1472 × 128 texture uses 736 KiB at the base RGBA level, down from 1024 KiB.

The isolated runner sampled both panels 5,020 times at 0.1 simulated second intervals through departure, a missed approach at 60 m and a second arrival at 0.74 runway grip. The map version ended at 15 versus 3,923 including initialization. The new panel updates on reference or mode changes. The primary displays still update independently. Both flights reached the same position, touchdown rate and fuel value. Map versions indicate requests to update the texture. They do not measure actual driver uploads or frame rate.

## 738 fairing profile and cabin framing

Compared with `9e43a64`, the detailed wings and tail stay at 54 meshes, with 18,044 → 19,244 triangles and 867,304 → 906,472 bytes of vertex attributes and indices per scene traversal. The lightweight version stays at 42 meshes, with 13,732 → 14,164 triangles and 647,896 → 663,448 bytes. The passenger camera adjustment adds no meshes or textures.

At 480 × 270, the visible main and aft flap skins from seat 24A at flaps 30 increased from 2.25% to 7.64% of pixels. At flaps 5 the 10F engine projection increased from 5.19% to 6.90%. Both results use the same pose before and after. WebGL frame times, draw calls and physical phone behavior remain open.

## 738 control stand and flight computer displays

Compared with `82cf1a1`, the pilot deck goes from 22 to 31 meshes, 16,054 to 23,016 triangles and 1,186,992 to 1,534,184 bytes of attributes and indices counted per mesh. The new scale map is 512 × 384. The 512 × 448 computer map shares legends and both screens. Together they add 1,664 KiB of base RGBA pixels before mipmaps or canvas copies. Keyboard bodies join the existing fixed mesh.

Only the pilot camera updates the deck. The two pages compare formatted readings at most twice per simulated second during a flight. At 20 model updates per second, 5,380 calls on a guided circuit advanced the computer texture to version 503. With a go-around, 10,097 calls reached version 932. A paused model made no further changes. These are texture versions and geometry counts. Browser draw calls, frame time and device memory remain unmeasured.

## 738 map and pedal assembly

The navigation display reuses the same 256 × 256 region on the existing cockpit texture and its existing refresh schedule. The two pedal meshes each include both crew positions. Fixed rails and footwells join the cockpit batch. Relative to `e1d6501`, the pilot deck changed from 31 to 33 meshes, 23,016 to 25,364 triangles and 1,534,184 to 1,685,072 bytes of vertex attributes and indices. No additional maps were allocated. CPU drawing time and WebGL frame costs still need measurement on devices.

## 738 nose wheel well

Compared with `a62f759`, the combined visible body and gear at full extension changed from 18 to 24 meshes and 34,412 to 37,476 triangles. Unique visible geometry buffers grew from 605,088 to 786,872 bytes. They include attributes and indices with shared wheels counted once. At full retraction, visible meshes changed from 5 to 7 and triangles from 11,396 to 13,792. The lightweight version at full extension increased from 20,588 to 22,188 triangles and from 456,432 to 531,368 unique geometry bytes. No extra spotlight or image texture is used. Frame time and renderer draw calls remain unmeasured.

## 738 exposed wheels in cruise

The comparison covers the body, wings, empennage and gear. Visible detailed geometry at full extension increased from 78 meshes and 56,720 triangles at `ac5b870` to 80 meshes and 62,721 triangles. The corresponding unique attribute and index buffers grew from 1,693,344 to 1,862,546 bytes. The lightweight model rose from 36,352 to 41,737 triangles at full extension.

The previous cruise view omitted both main assemblies. Keeping them visible brought the detailed cruise view from 33,036 to 54,349 triangles before optimization. Skipping the covered hardware at full stow removed 6,336 triangles for a total of 48,013 in 73 meshes. The lightweight cruise view uses 34,325 triangles in 61 meshes. Counts use the active index ranges. They do not predict mobile frame times. Neither version adds a texture or light.

## 738 shadow and linkage review · 2026-12-27

Chromium 156 on Linux with SwiftShader, DPR 1. At 1072 × 560 on final from seat 24A, the full frame including shadow passes used 196 draw calls both before and after. Submitted triangles rose from 892,462 to 901,528 (+1.02%). The detailed model batches all 16 guides into existing flap meshes. The new parts add no textures. The Vite jet entry is 32.22 kB gzip.

On separate runs without competing tests, eight warm hangar frames from 24A at 844 × 390 (844 × 261 canvas) took median 1,331 ms before and 1,143 ms after, including synchronous pixel readback. Both used 141 calls. These are software rendering times. The small sample cannot establish a speedup or a mobile frame rate. Avoid comparing timings from the approach captures, which overlapped other jobs.

At 452 ft and Flaps 30, a strip of paint clear of panel joints in the two JPEG captures had a mean absolute brightness difference between adjacent rows of 12.97 before and 1.33 after on a 0–255 scale. Sample columns 630–759 within five pixels of round(0.17x + 127), using 0.2126R + 0.7152G + 0.0722B. This measures the local ripple only.

A separate geometric sweep checked both cheeks of all 16 guides every 0.25° from 0 to 40°. For each of the 5,152 samples, subtracting the 14 mm axle radius from the shortest distance to the fixed triangles gave 1.987–2.000 mm clearance. The first version pinched by up to 2.77 mm before correcting the slot offset direction.

## Port Alder runway lights · 2026-12-27

Chromium 156 on Linux, SwiftShader, DPR 1. At 844 × 390 the 738 was parked on runway 36, facing forward in rain at night. The WebGL frame including shadow passes submitted 677 draw calls with 1,594,557 triangles at `8e6ebf3` and 677 with 1,596,677 after the lighting change (+0.13%). Runway lighting still takes two calls, one for cases and one for all light sources. The four identifier cases and 316 new emitters add 680 triangles dry. Wet pavement adds 1,440 reflection triangles in the existing instance draw. The shader clips ineligible and distant patches. No new texture, shadow map or reflected scene render is required.

The WebGL check in `scripts/check-glide-lights.py` ran at 763 m and with `--jet` at 2,660 m. Both approaches, three slopes, six screen configurations and two lighting conditions gave 144 correct four-lamp readings. At 480 m the two identifier lenses at each end measured minimum RGB channels of 253, 9, 253 and 9 out of 255 in quarter-second samples. This confirms the cadence in simulation time. Real phone motion, contrast and frame cost are open. Full approach captures used stepped browser frames with concurrent jobs and cannot establish device frame rates.

## 738 sidewall check · 2026-12-27

Chromium with SwiftShader at 844 × 390, DPR 1. Looking down at the captain's console on the runway, the full WebGL frame changed from 181 calls and 788,531 triangles at `e8adf11` to 182 and 791,719 (+0.40% triangles). In the standard left glance the wheel was outside the frustum. Calls remained at 243, with 1,269,508 triangles compared to 1,266,960. The jet entry grew from 32.22 to 33.34 kB gzip. The new equipment uses the existing vertex colors and material, with one moving mesh for the steering wheel and no additional texture.

Lateral ray checks against the inside of the 16 mm inset glazing at the coordinates of 4,684 static console vertices found a minimum separation of 22.7 mm. The first hoop overlapped the footwell guard's height by 81 mm. With the lowered guard, a sweep from −34° to +34° in one-degree increments measured a 30 mm minimum vertical gap. These checks cover sampled geometry in the local model, without simulating structural flex.

## 738 taxi to stand J1 · 2026-12-27

The new markings reuse the runway and apron textures. In paired 844 × 390 Chromium captures of the dry runway start, the cockpit held at 690 draw calls and 1,782,927 triangles, seat 10F at 275 and 1,180,114, and Chase at 782 and 1,997,372. Baseline was `5c66053`. Compared with its 33.34 kB, the jet script now compresses to 33.50 kB. The tiller sweep now covers 157 positions from −78° to +78°. The smallest vertical gap to the top of the pedal enclosure remained 30 mm.

With the same initial right turn at idle, the prior physics reported a runway excursion at 58.97 s. The new dry route stopped at 139.6 s and the wet route at 139.8 s. Allowing extra brake time in the wet, the simulated nose axle stopped 0.16 m and 0.31 m from the center of the J1 stop mark respectively. Times are simulation seconds in the no-wind physics run. The separate browser captures used stepped frames and software WebGL. Device frame rates remain unmeasured.

## J1 ground operations · 2026-12-27

The tractor is built on the first stand start. Its body and towbar share one mesh. Four spinning wheels reuse the same geometry and one beacon changes color. Together they submit six meshes and 3,968 triangles before any shadow passes. No new texture or light is allocated. At a distance beyond 175 m on either horizontal axis, or above 100 m, the group is hidden. The jet entry changed from 33.50 to 34.97 kB gzip. In this first version only a stand start built the tractor. See the later J1 turnaround measurements for the updated approach.

In a 60 Hz simulation of an uninterrupted push from J1, the main axle covered 44.83 m in 54.38 s. The peak nose axle speed was 4.56 km/h and the maximum fork angle was 47.23°. Setting the brake immediately yielded a clear tug at 80.25 s. The tug's final tow eye was 9.03 m to the side of the lead-in. These are simulated times. Browser checks used software WebGL and stepped frames on emulated screens.

## Port Alder stand-to-stand circuit · 2026-12-27

In matching 844 × 390 dry daylight Chromium captures on final, the chase view at a full stop changed from 374 draws and 1,282,708 triangles to 378 and 1,283,784. The cockpit at the same stop changed from 296 draws and 1,158,623 triangles to 298 and 1,159,725. The new pavement uses 52 triangles and a repeating 256 × 256 texture. Taxi lights share the approach light draw. The jet entry grew from 34.97 to 35.52 kB gzip. Draw counts include shadow passes. These are stepped software WebGL measurements. Physical phone frame rates remain unmeasured.

At 60 Hz with 120 Hz physics substeps and no wind, the guided jet took 74.25 s from brake release after startup to the hold on dry pavement, and 73.85 s at 0.74 grip. The nose cleared the first solid bar by 2.22 m and 2.03 m respectively. Lateral deviation during the takeoff roll stayed below 0.88 m. Both circuits passed 17 s with the flaps fully retracted over the city.

| Simulated route | Taxi in | Nose axle error at J1 | Total time | Fuel used |
| --- | ---: | ---: | ---: | ---: |
| Dry | 284.9 s | 0.25 m | 806.4 s | 273.3 kg |
| Wet | 263.4 s | 0.33 m | 789.7 s | 271.4 kg |
| Dry with go-around | 284.9 s | 0.25 m | 1,033.3 s | 402.2 kg |
| Wet with go-around | 263.3 s | 0.33 m | 1,016.5 s | 400.2 kg |

Time runs from the pushback command through setting Park at J1. These runs started the fans two seconds after tug clearance, allowed 40 s for startup, waited four seconds at A and two after rollout. The wet aircraft rolled about 136 m farther down the runway, shortening the taxi to C. Taxi speed peaked below 15 kt. The simulated missed approach began at about 256 ft.

## J1 turnaround

The 738 builds the tractor on its first approach within 175 m of the service bay on both horizontal axes below 100 m. The board uses a 256 × 128 canvas texture and redraws only when the displayed cue changes. The jet entry grew from 35.52 to 35.86 kB gzip.

| Daylight Chromium at 900 × 460 | Draws before → after | Triangles before → after |
| --- | ---: | ---: |
| Cold start at J1 | 309 → 310 | 925,524 → 926,018 |
| Return to J1, pilot view | 507 → 509 | 1,356,025 → 1,357,155 |
| Return to J1, chase view | 592 → 594 | 1,445,950 → 1,447,318 |

The comparison uses stepped software WebGL against 6154093. Physical phone frame rates remain unmeasured. A dry simulation started with 6,450 kg and finished its two circuits with 6,169.8 kg and 5,890.3 kg respectively, including the scripted waits. After the first shutdown the tug left its bay at 18.6 s, stopped at 33.4 s, began reversing at 35.0 s and was ready at 47.9 s. Across 45 combinations of parking offset and heading, every repeat push reached the parallel taxiway and the following guided taxi reached the hold on A. Peak inbound tractor speed was 1.551 m/s.

## Alder Sound and Gannet Bay · 2026-12-28

Stepped 900 × 460 Chromium, software WebGL. The old build had no intercity flight. The reference samples place its camera and aircraft over empty water at representative positions on the proposed route. The new samples come from a continuous guided flight. Positions and attitude vary slightly. Counts include the aircraft and shadows.

| View | Draw calls | Submitted triangles |
| --- | ---: | ---: |
| 10F over the sound, 6,000 ft | 118 → 123 | 271,546 → 295,230 |
| Chase, 09L final at about 450 ft | 175 → 194 | 192,694 → 234,356 |
| Pilot at 138 ft | 126 | 174,843 |
| Parked at B2, pilot | 122 | 176,545 |
| Parked at B2, chase | 191 | 236,060 |

The hangar stayed at 170 calls and 188,860 triangles. The jet entry grew from 35.86 to 37.85 kB gzip. Offshore terrain and the hub build by distance. Hidden sectors remain resident for re-entry. Counts alone do not establish phone frame rates.

In a separate physics run starting on 36 with 6,450 kg, the 738 reached 235.6 kt IAS, spent 106 s level near 6,000 ft, crossed 09L at 49 ft, touched down at 176 ft/min and stopped 1,054 m from the threshold. It used 505 kg through parking. With grip 0.74 and a go-around from about 267 ft, the second approach crossed at 48 ft, touched down at 177 ft/min and stopped 1,189 m from the threshold. Both nose wheel stops were within 0.25 m of the B2 bar in those runs.

## Gannet Bay departure and Port Alder return · 2026-12-28

Two development runs at 900 × 460 in Chromium sampled the same stages before and after adding the E4 signs, islands and inlet scenery. Both already had the return route. The aircraft position varied slightly between samples. The final hold moved 3 m farther from the bars after these measurements.

| View | Draw calls | Triangles |
| --- | ---: | ---: |
| B2 exterior | 202 → 205 | 242,274 → 243,470 |
| E4 hold | 116 → 118 | 164,895 → 166,089 |
| Seat 10F | 122 → 123 | 264,572 → 268,780 |
| Inlet channel | 177 → 179 | 227,298 → 237,740 |
| Right turn to 36 | 199 → 206 | 312,516 → 325,852 |

The jet entry changed from 37.85 to 38.59 kB gzip. Timing a synchronous pixel readback on the shared software renderer includes GPU emulation and capture costs. These measurements do not establish physical phone frame rates.

In a dry physics run from a cold B2 start, pushback took 126.5 simulated seconds. The tractor cleared at 174.7 s. After a 40 s engine start interval, taxi to the E4 hold took 287.7 s. The 738 crossed the runway 36 threshold at 51.5 ft, touched down at 177 ft/min and stopped 1,071 m from the threshold. It used 599 kg through parking at J1. A separate run at 0.74 grip started on runway 36, parked at B2, returned with a go-around at Port Alder, touched down at 178 ft/min and stopped 1,205 m from the threshold. That trip used 1,236 kg and finished 0.23 m from the J1 stop mark.

A sweep of 45 wet B2 parking poses varied longitudinal error up to 1.45 m, lateral error up to 1.95 m and heading error up to 0.095 rad. All reached the E4 hold with at least 28.77 m of nose wheel clearance to the bars. At 0.1 s intervals the sampled tractor points stayed at least 4.68 m from the padded bridge posts, 1.88 m from the sign post and 2.21 m from the terminal face. These checks cover selected points and obstacles. A full swept-volume collision check remains open.

## Walk from B2 through arrivals

Chromium WebGL 2 with SwiftShader, 900 × 460, daylight. Figures count submitted triangles including instance counts, across the rendered frame. The cold stand comparison uses the B2 shortcut and the attached tug in both builds.

| View | Draw calls | Triangles |
| --- | ---: | ---: |
| Hangar, 900 × 331, both versions | 170 | 188,860 |
| Cold B2, 49b15f3 | 205 | 243,470 |
| Cold B2, working bridge | 221 | 253,598 |
| On foot at L1 looking toward the bridge corner | 158 | 269,610 |
| Gate lounge | 166 | 298,228 |
| Looking down the reclaim hall | 163 | 320,068 |
| At the carousel before collection | 147 | 207,768 |
| Curb facing the taxi rank | 139 | 260,136 |
| Return corridor facing the apron | 223 | 347,732 |
| Facing the open entry | 173 | 318,554 |
| Back on board at B2 | 222 | 253,600 |

The jet entry grew from 38.59 to 40.36 kB gzip. The hall builds within 12 km of the airport. Furniture and the floor map build on the first visit. Passenger models, 24 cases in two instanced draws and curb traffic use the walker's position. The normal cabin view still uses all 32 seat rows. Culling the seats behind the first block from the bridge and batching the bags reduced the return corridor trial from 575,270 to 347,732 triangles. The doorway trial fell from 455,302 to 318,554.

Three blocking readbacks per view returned medians of 2,352 ms in the reclaim hall, 1,716 ms at the curb and 1,302 ms after reboarding. The software renderer shared the CPU with tests. These capture timings include readback stalls and cannot establish phone frame rates. Physical frame pacing and peak device memory remain unmeasured.

## The drive from Terminal B to Ferry Pier

Chromium with software WebGL, 900 × 460, daylight. The previous curb capture used the public deployment at fe12abb. The cold stand baseline used the same shortcut in the previous B2 walkthrough. A cold B2 spawn includes the tractor. A completed flight has no tractor until the next dispatch.

| View | Draw calls | Submitted triangles | Median readback, ms |
| --- | ---: | ---: | ---: |
| Cold B2 before | 221 | 253,598 | — |
| Cold B2 with road | 225 | 259,908 | 2,733 |
| Pickup after landing, before | 139 | 229,928 | — |
| Pickup after B2 shortcut | 146 | 253,082 | 1,886 |
| Airport Road, passenger seat | 174 | 280,018 | 1,820 |
| Sound Bridge, chase | 144 | 199,304 | 1,310 |
| Quay Street, chase | 311 | 402,456 | 3,268 |
| Walking from the market | 280 | 370,038 | 2,210 |
| End of the pier | 151 | 249,076 | 766 |
| Reboarded 738 | 226 | 259,972 | 1,458 |

Each timing is the median of three synchronous pixel readbacks. Tests and a second browser shared the software renderer. The measurements include CPU contention and blocking captures, so they cannot establish hardware FPS. The busiest measured part of the drive is Quay Street. The player can see several blocks, pedestrians, approaching cars and the pier at once. The updated route culls terminal furnishings at 365 m, quay blocks at 650 m and pier detail at 1,040 m. These samples precede a final two-box planter foundation at the turnaround. The repeated drive with that foundation submitted 311 draws and 402,480 triangles on Quay Street.

A 60 Hz simulation following the two carriageways covered 5,830.57 m outbound and 6,611.35 m on return. Maximum measured grade was 3.731%. At dry grip the legs took 379.2 and 504.8 simulated seconds. At 0.74 grip they took 380.4 and 506.4 seconds. The largest sampled lateral error under automatic steering was 7.2 cm. Guided rides allow 4× clock speed. Hand driving runs at normal speed.

Chromium OfflineAudioContext rendered twelve seconds of acceleration, coasting and braking at 22,050 Hz per take. The dry exterior peaked at 0.078, the dry cab at 0.058 and rain outside at 0.097 on a scale of 0 to 1. Reducing the filtered rain layer brought the final stopped second from −32.6 to −40.0 dBFS RMS. These are synthesized comparisons. No microphone or physical speaker test was performed.

Vite reported a 41.10 kB gzip jet entry and a 524.20 kB gzip shared world module, up from 40.36 and 516.34 kB respectively. The cold hangar still submitted 170 draws and 188,860 triangles.

### Reusing the shadow of the parked 738

In the daylight route a separate pass still drew both turbofans, the landing gear, the wings and other parts into the directional shadow map throughout the waterfront trip. For each comparison, Chromium rendered the current view with its saved map, read back the pixels, requested a new shadow and rendered again with the same camera and simulation state. Counts include all passes at each checkpoint. The aircraft retains its original geometry.

| View at 900 × 460 | Calls, fresh → saved | Triangles, fresh → saved |
| --- | ---: | ---: |
| Viaduct approach | 142 → 57 | 182,586 → 93,262 |
| Sound Bridge | 143 → 58 | 199,240 → 109,916 |
| Quay Street | 311 → 226 | 402,480 → 313,156 |
| Taxi stop | 279 → 194 | 373,280 → 283,956 |
| Covered walk | 173 → 88 | 269,210 → 179,886 |
| Pier rail | 152 → 67 | 249,200 → 159,876 |
| Return bridge | 150 → 65 | 218,562 → 129,238 |

The saved pass removed 85 calls and 89,324 submitted triangles per sampled ride frame. That reduced submissions by 22.2% on Quay Street and 44.8% on Sound Bridge. The jet module grew from 41.10 to 41.16 kB gzip. A reduction in submitted geometry alone does not establish a frame rate.

Daylight at 900 × 460 and wet night at 320 × 480 each covered 15 pairs, from the attached tug to the returning passenger's view after boarding. All 30 comparisons returned zero changed RGB pixels. The ten distant views per run reused the map. The other five updated it at the aircraft. On the wet Quay Street frame, reuse reduced calls from 181 to 96 and triangles from 316,588 to 227,264. Browser emulation used SwiftShader with a controlled clock.

## 738 approach display and instrument sight line

Chromium with SwiftShader at DPR 1, runway 36 manual takeover at 136 kt. The 900 × 460 forward view submitted 584 draws and 1,308,407 triangles at 452 ft both at `7a4184e` and with the approach display. The new PFD glance at 446 ft submitted 128 draws and 274,902 triangles. At 320 × 480 the same glance submitted 120 draws and 266,060 triangles. Both pilots share the original texture and geometry. The small forward repeater is SVG. These counts describe sampled WebGL work and exclude browser compositing.

## Clock faces, cautions and EFIS hardware

In the same Chromium run style, the new 900 × 460 forward frame at 452 ft submitted 585 draws and 1,311,383 triangles. Against the approach-only build that adds one draw and 2,976 triangles. The 446 ft PFD close-up submitted 128 draws and 277,398 triangles. The new RGBA atlas occupies 1,024,000 bytes before mipmaps. Its upload is gated by counter and lamp changes. Software readbacks were sensitive to concurrent browser tests, so no physical frame-rate estimate follows from these captures.

### 738 spoiler travel

In Chromium with SwiftShader at 900 × 460, seat 24F at the runway start with flaps 40 and spoilers raised went from 752 draws and 1,819,292 triangles to 758 draws and 1,827,070 triangles. That is about 0.8% more draws and 0.43% more triangles in the complete scene, including moving airport activity. Each detailed wing uses one instanced draw for the moving cylinders only while open. The 24A view with flaps and spoilers retracted went from 279 draws and 1,506,734 triangles to 286 and 1,514,388. These counts measure scene cost. Device frame rates remain unverified.

### 738 wing flex

At 900 × 460 on final the forward cockpit view went from 589 calls and 1,314,939 submitted triangles to 597 and 1,317,075. The 24A window went from 207 and 934,770 to 217 and 931,250, including the effect of the changed sight line. Orbit went from 192 calls to 210, including shadow draws. Both wings reuse their fixed geometry and the moving cylinders remain instanced. At each moving winglet joint 45 positions need updating, 540 bytes per side.

Three forced WebGL readbacks per view in a single Chromium SwiftShader session had medians of 2,638 ms forward, 1,113 ms on the panel and 1,597 ms from 24A. The preceding build measured 3,112, 1,383 and 2,038 ms respectively. A simultaneous browser run produced a forward median of 5,722 ms. The variation makes these software measurements unsuitable for inferring a hardware speedup or phone frame rate.

### 738 exterior lighting

Chromium with SwiftShader, DPR 1, 900 × 460 on the rainy night approach to runway 36. Both runs used identical frame steps after taking control.

| View | Calls on `74eeac0` | Calls with lights | Triangles before | Triangles with lights |
| --- | ---: | ---: | ---: | ---: |
| Cockpit at 452 ft | 551 | 552 | 709,929 | 711,627 |
| 10F at 449 ft | 163 | 164 | 387,870 | 390,072 |
| 24A at 446 ft | 192 | 194 | 668,720 | 670,986 |
| Orbit at 441 ft | 212 | 211 | 306,256 | 308,626 |
| Chase at 436 ft | 633 | 633 | 784,606 | 787,248 |

The old beacons had separate geometry draws during their flash. Their housings now share the body batch. The new glow pass uses 18 triangles. Each receiving vertex adds three unsigned bytes. Counts include other activity in the view. They measure submitted scene work and do not predict phone frame rates.

### Port Alder approach terrain

The old snow ridge used 29,832 separate vertices and 9,944 triangles. The new indexed ridge has 8,621 vertices and 16,574 triangles. The position, normal, colour and index arrays occupy 409,800 bytes, down from 1,073,952 bytes. The generator gives the loading loop 16 opportunities to yield. These counts exclude temporary construction data and the separate highway and airfield meshes.

At 900 × 460 in Chromium with SwiftShader, the daytime runway 36 cockpit at 452 ft went from 599 draws and 1,318,837 triangles on `c1ce599` to 599 draws and 1,327,267. The captain's left view at 439 ft changed from 164 draws and 534,503 triangles to 164 and 542,933. Seat 24A at 412 ft changed from 217 and 933,388 to 218 and 941,882. These are whole-scene samples, including moving traffic. No hardware frame-rate result follows from the draw counts.

For all 38 Ridge Highway tiles the before and after totals were 600,888 and 430,528 vertices, 336,348 and 339,720 triangles, and 29,799,064 and 20,981,552 bytes in vertex and index arrays. The 330,166 close-range triangles had identical positions at every index in draw order. The added triangles belong to the distant terrain. The two levels use the same existing texture atlas.

### 738 ground lights

At 900 × 460 in Chromium software WebGL the rainy cockpit on 36 at rest went from 691 draws and 1,619,717 submitted triangles to 689 and 1,618,143 after the change of eye point. The seat 10A sample went from 246 draws and 1,155,386 triangles to 247 and 1,157,122. On the 105 kt rollout the counts were 370 and 1,298,535 before and 370 and 1,300,907 after. Traffic and view culling vary from frame to frame. The four glows use one instanced batch of eight triangles. Housings share the wing mesh. No extra scene lights, depth maps or pavement draws were needed. Simultaneous test jobs affected software readback times. These counts give no phone frame-rate guarantee.

### 738 overhead and steering lamps

In a wet night at 900 × 460 with Chromium and SwiftShader, the first overhead prototype rendered 209 draws and 914,495 triangles after turning the taxi and both turnoff lamps off. Drawing just the paused switch assembly took 3 draws and 5,826 triangles. Only switch updates and invalidation such as a viewport resize request a new draw. The 1440 × 480 panel texture contains 2,764,800 RGBA bytes before mipmaps. The APRON sign adds a 512 × 128 face. The three runway signs reuse the previous resolution. At 4 kt on C facing 090°, the whole view changed from 411 draws and 1,176,222 triangles to 414 draws and 1,182,976. These samples include moving traffic.

From the nose camera with engines idling and the parking brake set after pushback at J1, the taxi light alone moved the centre of the bright area across the wet concrete from x = 369 px at 34% left input to 447 px centred and 525 px at 34% right input. For each frame the measure weights columns by positive grayscale change beyond eight counts relative to the unlit reference, using rows 228 through 317 of the 900 px wide image. The steady samples with and without the lamp each used 250 draws and 1,061,364 triangles. These are screen measurements in software rendering. Physical phone timing and luminance remain unmeasured.

The same method on runway 36, using rows 225 through 318 and switching on one lamp at a time, put the landing light centres at 401 and 503 px and the wider turnoff pair at 165 and 739 px. With both landing lights the centre was 452 px. The view, parking brake and aircraft position stayed fixed while the rain continued to move.

## 738 flight spoilers and systems screen

The 900 × 460 Chromium rain capture with the lever extended and right roll held used 178 draws and 431,887 triangles both before and after. The forward daylight view at 452 ft stayed at 598 draws and 1,333,385 triangles. The 24A view at 435 ft changed from 216 draws and 932,750 triangles to 217 and 932,814. The new indicators reuse the existing systems canvas. Three daylight panel frame readbacks had medians of 1,258 ms before and 1,212 ms after under shared software rendering. The busier forward view varied from 2,610 to 4,932 ms with concurrent checks. These timings include synchronous readback and cannot establish device FPS. Touch checks ran at eight emulated sizes including 320 × 480, 400 × 320, tablet and desktop.

## 738 speed brake lever and aft controls

At 900 × 460 on manual final, the new Levers angle with the brake down used 150 draws and 291,133 triangles before the radio racks and 150 draws and 298,131 triangles after. Forward at 420 ft had 600 draws before and after. The revised stand adds 6,998 triangles to its fixed cockpit batch and scales mesh. Its single RGBA scale map grew from 512 × 384 to 512 × 1024, adding 1.25 MiB at the base level. The frequency readouts do not schedule per-frame uploads. These were software WebGL measurements.

The camera picker check covered 75 viewport and inset combinations per mode with two control sizes and two sets of views. No sampled button blocked the central sight line. At 320 × 320 with large controls the six cockpit buttons are 44 CSS px tall and the main camera row is 31 CSS px high. Physical touch accuracy and frame rates remain unmeasured.

## 738 crosswind and flight path display

At 900 × 460 in Chromium with software WebGL, the primary display at 450 ft used 140 draws and 292,435 triangles both before and after. At 201 ft the previous build used 161 draws and 578,621 triangles. With the flight path vector and rising runway visible, it used 162 draws and 578,685 triangles. At 6 ft the figures were 170 and 628,347 before, 169 and 628,283 after. These samples include moving traffic. The symbols reuse the existing cockpit maps and meshes. The switch intersection runs only on a short press. These counts cannot establish hardware frame rates.

At 60 Hz with runway grip 0.74, each of six 738 go-arounds began after 0.4 s of roll input in each direction at 34% wheel in wind, then 1 s at neutral. The calm baselines held neutral throughout. The following are simulated vertical speeds at contact in ft/min.

| Runway | E 6 kt | Calm | W 6 kt |
| --- | ---: | ---: | ---: |
| Port Alder 36 | 175.25 | 175.02 | 175.70 |
| Gannet Bay 09L | 162.13 | 175.53 | 196.65 |

The east and west winds are across 36 and along 09L. Separate regression runs check one contact, less than 1 m lateral offset on contact and less than 0.2 m offset at rest. On 09L the difference between ground speed and airspeed at contact is within 1 kt of the selected wind component.

On an emulated 400 × 320 screen with large controls and wind, the same-frame comparison with the short-screen styles disabled and enabled left 58.2% then 62.6% clear in the Skyhawk and 57.9% then 60.1% in the 738. The 4 CSS px sampling grid excludes control bounds and now includes the ILS indicator, previously missed. The jet figure excluding that indicator had been 59.7%. The sampled central horizon stayed clear. The throttle or thrust input remained 98 × 44 px, the yoke 100 × 100 px and each pedal 100 × 44 px. At 320 × 480 the revised figures were 67.3% for the Skyhawk and 66.9% for the jet. Physical-device legibility requires separate testing.

### 738 over South Inlet

On the 900 × 460 Chromium run, the view from 24A at 448 ft went from 216 draws and 932,750 triangles to 220 and 972,316. The 437 ft view towards runway 36 went from 582 draws and 1,313,140 triangles to 585 and 1,352,642. The 549 ft climb facing away from the district used 423 draws in both versions. Small differences in moving traffic affect whole-frame counts.

The four local batches are a 1536 × 1152 terrain map on 864 triangles, a mesh of 10,968 triangles, 1,848 instances of a 15-triangle crown, and 43 points. Before city attribute packing, their combined geometry, transform and instance colour buffers measured 948,692 bytes. The first prototype used 4,147,172 bytes. The map costs 6.75 MiB at RGBA8 before mipmaps. The district uses no additional file requests.

Median times for three SwiftShader frames including pixel readback were 2,502.1 → 2,574.6 ms at 437 ft, 3,719.8 → 3,776.1 ms at 209 ft and 2,206.3 → 2,254.2 ms in the climb. The after measurements came from an isolated replay after the test suite finished. During concurrent tests the 437 ft median had been 5,193.5 ms. These results describe a software renderer on a shared host. Mobile GPU performance remains unmeasured.

### 738 flap drives

With both complete trailing edges in a test scene, the geometry and index buffers grew from 928,258 to 1,477,994 bytes. Both versions used 39 mesh draws, including one batch for fixed parts. The three rotating screws on each side share one geometry. Their threads, the tracks, rollers, carrier brackets and discharge wicks add 12,936 triangles across the two wings. The 1024 × 512 atlas costs 2 MiB at RGBA8 before mipmaps. It is generated locally, shared by 24 moving batches and omitted on the distant 738.

| Chromium, 900 × 460 | Draws before → after | Triangles before → after |
| --- | --- | --- |
| 24F on final, 452 ft | 408 → 409 | 1,170,294 → 1,193,210 |
| 24A on final, 448 ft | 220 → 221 | 972,316 → 992,496 |
| Under the wing, 422 ft | 224 → 225 | 486,018 → 511,882 |
| Positive climb, 711 ft | 213 → 212 | 456,950 → 482,758 |

The comparison used the same controls and flight timings against `5f33e9a`. Moving city traffic affects the complete frame. In the hangar at Flaps 40 the Wing, Track and Drive views recorded 150, 134 and 109 draws. Three-frame median times including pixel readback were 1,053, 1,217 and 733 ms respectively with SwiftShader and a 900 × 353 drawing buffer. These software-rendering measurements cannot predict phone frame rates.

### 738 slat hardware and wing sound

| Chromium view | Draws before → after | Triangles before → after |
| --- | --- | --- |
| Hangar Drive, flaps up | 109 → 109 | 146,532 → 150,156 |
| Hangar Drive, Flaps 40 | 109 → 110 | 146,532 → 150,956 |
| Cockpit panel, 5° | 210 → 210 | 964,607 → 968,223 |
| Chase on final, 443 ft | 684 → 686 | 1,479,988 → 1,488,784 |
| 24F on final, 435 ft | 456 → 459 | 1,219,484 → 1,228,536 |
| Cockpit in the climb, 576 ft | 654 → 654 | 1,608,525 → 1,612,939 |

Replayed the same controls from `9027cc2` and the release build at 900 × 460. The hangar drawing buffer was 900 × 353. Each visible bank of four actuators submits one instanced draw, 20 parts and 800 triangles. Both banks disappear at flaps up. The city rows count the entire scene including changing traffic. The slat sheet adds 640 KiB of RGBA before mipmaps across the whole aircraft. The new Slats view recorded 125 draws and 178,670 triangles at 22°. The initial three-frame median with pixel readback was 643 ms under SwiftShader. Hardware frame time remains unmeasured.

For sound, Chromium rendered stereo at 48 kHz with 50 simulation updates per second and identical initial noise. The isolated aft cabin with ventilation had a 349 Hz peak of −37.6 dBFS before and −73.3 dBFS after, using a Hann window from 1 to 3 seconds during extension. A separate Flaps 1 command at 0.5 s left the slats moving after the flap stopped. With engines off, the exterior mix measured −33.3 dBFS RMS from 1.4 to 2.6 s and digital silence from 3.5 to 4.5 s. The highest sample across 18 new renders was −12.8 dBFS. These are digital levels before the listening copy's gain. All playback, touch and graphics checks used browser emulation.

### 738 inboard flap hardware and flight deck indicator

Chromium with SwiftShader, 900 × 460, compared with `bbb2325`. The two new views use the same hangar canvas as the slat inspection, 900 × 353. Flight captures include the whole scene and changing traffic.

| Camera and state | Draw calls | Submitted triangles |
| --- | ---: | ---: |
| Hangar opening, stowed | 195 → 195 | 237,764 → 248,356 |
| 24F on final, 452 ft | 409 → 411 | 1,196,634 → 1,214,246 |
| 24A on final, 448 ft | 221 → 223 | 998,656 → 1,016,268 |
| Under the wing, 422 ft | 226 → 230 | 520,650 → 545,078 |
| 24A clean, 192 kt | 163 → 163 | 517,200 → 525,856 |
| Krueger, fully out | 108 | 174,752 |
| Dial, Flaps 10 | 113 | 174,658 |

Each visible wing adds one instanced draw for 24 moving pieces. Skipping enclosed ribs, plumbing and brackets at zero travel reduced opening geometry from 257,444 to 248,356 triangles. The leading edge sheet adds 800 KiB before mipmaps. The dial adds 768 KiB net on the flight deck. Removing the old strip from the shared display atlas saves 96 KiB per display upload. The new face uploads only when the lights change.

Three-frame medians with synchronous pixel readback measured 784 ms in the opening view, 805 ms under the open Krueger and 715 ms at the hangar dial. These software timings include readback stalls and cannot predict phone frame rates. In the daylight go-around, 24A and 24F showed flaps up at 1,174 ft. Taking manual control and extending one notch returned the cockpit to 1° at 194 kt.

### 738 root transmissions

Matched Chromium touch runs at 900 × 460, comparing `d43aa43` with the eight-drive aircraft. Draws include shadow passes. The wing in the hangar used a 900 × 353 canvas. Approach views used the entire window.

| Frame | Draws before → after | Triangles before → after |
| --- | ---: | ---: |
| Hangar, stowed | 195 → 199 | 248,356 → 255,316 |
| Wing, 40° | 154 → 155 | 235,634 → 240,934 |
| Drive, 40° | 110 → 107 | 164,524 → 167,376 |
| Root cutaway, 40°, gear up | 149 | 201,962 |
| Pilot, 454 ft | 604 → 601 | 1,380,376 → 1,380,552 |
| 24F, 450 ft | 413 → 412 | 1,229,102 → 1,233,158 |
| 24A, 445 ft | 223 → 223 | 1,016,304 → 1,020,588 |
| Low exterior, 419 ft | 229 → 232 | 542,314 → 549,210 |
| 24A, 1,174 ft, flaps up | 163 → 165 | 525,856 → 530,660 |

The first pass cost 209 draws and 261,828 triangles in the opening frame. The shaft inside each housing and the two root nuts now skip the shadow pass. The links and housings still cast shadows. The cutaway adds no textures. The same screws and wing structures remain in the aircraft while changing views.

Three-frame medians with synchronous pixel readback on SwiftShader measured 797 → 921 ms opening, 1,201 → 1,151 ms over the deployed wing, 1,239 → 1,248 ms at Track and 656 → 711 ms at Drive. The go-around at 709 ft measured 1,390 → 1,941 ms with other tests running during the second pass. These samples include readback and host contention. Check frame pacing on actual mobile GPUs.

### 738 main gear doors

On the same 900 × 460 touch layout in Chromium, compare the production build at `2d383ba` to the three-door model. Counts include shadow passes. The hangar canvas measured 900 × 331 on entry and 900 × 353 in the wing views. In flight it filled the viewport.

| Camera | Draws | Triangles |
| --- | ---: | ---: |
| Opening | 199 → 191 | 255,316 → 264,748 |
| Wing at 40° | 155 → 147 | 240,934 → 250,366 |
| Track | 136 → 131 | 199,430 → 209,418 |
| Drive | 107 → 104 | 167,376 → 175,162 |
| Pilot, 454 ft | 601 → 597 | 1,380,552 → 1,385,580 |
| 24F, 450 ft | 412 → 406 | 1,233,158 → 1,240,388 |
| 24A, 445 ft | 223 → 217 | 1,020,588 → 1,027,818 |
| Below the wing, 419 ft | 233 → 225 | 549,274 → 561,442 |
| Gear retracting, 434 ft | 234 → 226 | 549,518 → 561,686 |
| Gear up, 709 ft | 220 → 212 | 520,150 → 529,582 |
| 24A, 1,174 ft, flaps up | 165 → 158 | 530,660 → 537,826 |

The new Gear camera used 141 draws and 208,354 triangles with the gear down, 143 and 219,026 in transit and 139 and 205,222 at full stow with Flaps 40. At 320 × 480 the same inspection with gear down and Flaps 30 used 123 draws and 194,572 triangles. All three hangar jacks share one mesh. Neither the jacks nor the doors add textures.

Both legs use the same posed geometry. The complete landing gear on the aircraft went from 21 meshes to 17. The unique attached vertex and index buffers grew from 457,200 to 571,260 bytes at full detail and from 208,800 to 251,148 bytes at reduced detail. This excludes the CPU source meshes. When the gear or shock moves, 102,096 bytes of positions and normals change at full detail and 59,616 at reduced detail. Wheel rotation alone generates no updates to those buffers.

A Node benchmark of gear updates including world matrices took the median of nine batches of 500 steps. With the gear down and wheels turning, full detail measured 4.62 → 3.26 µs per step. In transit it measured 3.28 → 202.53 µs. Reduced detail measured 3.15 → 4.18 µs rolling and 2.70 → 147.15 µs in transit. These figures exclude GPU uploads and drawing.

SwiftShader medians over three synchronous frame readbacks measured 800 → 1,359 ms opening, 1,160 → 1,525 ms at Wing, 1,168 → 1,461 ms at Track, 821 → 754 ms at Drive and 1,999 → 2,916 ms climbing through 709 ft. The second flight shared the host with the gear video capture. These timings include readback stalls and host contention. Measure on a physical phone before drawing conclusions about frame pacing.

### 738 wheel rotation and tire profiles

Compared with `e6fa372`, the new wheel sections increased the unique attached full landing gear buffers from 571,260 to 644,268 bytes. Full triangles with gear down went from 30,128 to 36,752 at the same 17 meshes. The lower detail version went from 251,148 to 233,916 bytes and from 11,904 to 11,640 triangles. The dynamic buffer size stayed fixed. Tire rotation uses object transforms. No new textures or audio nodes were needed.

| Chromium touch view | Draws before and after | Triangles |
| --- | ---: | ---: |
| Opening, 900 × 460 | 191 | 264,748 → 277,918 |
| Gear down, flaps up | 141 | 208,354 → 217,108 |
| Gear moving, flaps at 6.8° | 143 | 219,026 → 227,780 |
| Gear up, flaps at 40° | 139 | 205,222 → 209,208 |
| Gear down, flaps at 30°, 320 × 480 | 123 | 194,572 → 203,326 |

A Node replay sampled the original and new aircraft every 1/60 s over 38 seconds of departure and 50 seconds of final at grip 1 and 0.74. Position, heading, speed, altitude, fuel, gear, touchdown and ground distances matched at every sample. In 17 alternating timed runs after four warmups, the median cost per 1/60 s update was 3.28 → 3.57 µs departing and 2.36 → 2.30 µs on final. These figures exclude rendering and sound.

A 900 × 460 exterior takeoff used 508 draws and 1,142,206 triangles during rotation at 140 kt, 489 and 1,068,586 at liftoff and 322 and 887,566 climbing out at 457 ft. Three synchronous frame readbacks on SwiftShader gave medians of 4,171, 4,089 and 3,321 ms respectively while the other browser flew the route to Gannet Bay. These measurements include the cost of the software renderer, readbacks and simultaneous loads. They cannot predict mobile FPS.

The first inspection release also had a second timing run with the recording stopped. On SwiftShader the three-frame readback medians at `e6fa372` were 1,003 ms in the hangar, 1,312 ms at Wing, 1,326 ms at Track, 828 ms at Drive and 1,344 ms climbing through 709 ft. Host variation exceeds the small differences between many views.

## 738 glare shield

The windshield and glare shield assemblies together rose from 2,572 to 3,074 triangles and from 205,980 to 233,652 bytes in the geometry builder. The same static cockpit mesh draws both grilles. There are no additional textures or per-frame updates.

| Touch Chromium, 900 × 460 unless indicated | Draws | Triangles |
| --- | ---: | ---: |
| Hangar | 112 → 112 | 187,396 → 187,898 |
| Runway at 320 × 480 | 363 → 363 | 1,451,741 → 1,452,243 |
| Runway at 1366 × 768 | 689 → 688 | 1,850,359 → 1,850,797 |
| Approach at 438 ft | 599 → 599 | 1,441,314 → 1,441,816 |
| Side window | 162 → 161 | 630,547 → 630,985 |
| Panel | 176 → 177 | 478,852 → 479,418 |

The runway readback median was 3,667 → 5,330 ms. The panel median was 1,411 → 1,371 ms. These are three-frame samples on shared SwiftShader with changing host load. The baseline ran separately. The second browser started while other checks were still running. These readings include synchronization with the renderer. Use isolated geometry counts to evaluate the mesh cost, since city visibility also varies between loads. Mobile frame times remain unmeasured.

## 738 navigation display ranges

The 900 × 460 Chromium run used the same Gannet Bay departure, seats, simulation steps and camera settings on both builds. At 31.1 NM the jet was at 6,001 ft and 235 kt. The earlier build was `56ffd60`.

| View | Draw calls | Submitted triangles | Median readback |
| --- | ---: | ---: | ---: |
| Hangar panel with matching ranges | 126 → 127 | 193,258 → 193,466 | |
| Row 24A | 145 → 146 | 416,630 → 416,694 | 1,327 → 1,129 ms |
| Cruise panel at 5 NM versus split 40 and 5 NM | 142 → 144 | 217,630 → 217,838 | 1,406 → 1,364 ms |
| Captain’s 40 NM close-up | 113 | 194,275 | |

The rotating collars share one draw. In the hangar, setting only the captain to 10 NM took the panel from 127 to 128 calls. Moving the other selector to match brought it back to 127. The second image adds a 256 × 256 canvas and texture on first use, about 256 KiB each at four bytes per pixel before mipmaps. Matching the ranges stops the second paint and draw. The allocation remains available until the cockpit is disposed.

The timing samples are three synchronized WebGL readbacks per view on shared SwiftShader. Their spread and variation in visible scenery preclude a frame rate or speedup claim. Physical device rendering and thermal behavior remain unmeasured.

## 738 flight computer review

WebGL submissions from the same Chromium touch sequence before and after the route update. Counts include all rendered passes. The 900 × 460 hangar page uses a 900 × 331 canvas.

| View | Draws before → after | Triangles before → after |
| --- | ---: | ---: |
| Hangar, instrument panel | 127 → 128 | 193,466 → 194,142 |
| Hangar, control stand | 126 → 127 | 194,265 → 194,941 |
| Cold J1, looking at levers | 188 → 190 | 669,043 → 669,783 |
| Taxi A, both engines at idle | 179 → 179 | 675,949 → 676,561 |
| Computer during a change, either seat | 2 | 4,068 |

The new key surrounds cost one hardware batch and 676 triangles in the hangar. The city samples varied by an additional small batch between runs. Both keyboards and lights use the existing 512 × 448 canvas. The close-up renders only on input or resize and skips the city and shadow passes. Changing from 320 × 480 to 1366 × 768 kept the same submission counts in the close-up.

Three synchronized software WebGL samples per hangar view gave median panel times of 915 and 1,051 ms and lever times of 1,029 and 1,072 ms on either side of the change. The second run shared the host with another browser and preceded the last key shading and hint edits. The final build repeated the counts above. These samples measure shared SwiftShader readbacks. They do not establish mobile frame rates or a hardware regression.

## 738 flight directors

The comparison used Chromium with SwiftShader, a controlled animation clock and selected WebGL frames on the same Gannet departure from runway 36. The baseline was `0e6f791`. The day captures used the first working command bars. The night pass included separate index ranges for the two displays. Later edits corrected the manual final and go-around speeds without changing the meshes.

| View | Draw calls before → after | Triangles before → after |
| --- | --- | --- |
| Hangar panel, 900 × 460 | 128 → 128 | 194,142 → 194,142 |
| Seat 24A in the climb, 900 × 460 | 145 → 145 | 416,630 → 416,630 |
| Cruise panel, 900 × 460 | 145 → 144 | 218,514 → 218,450 |
| Hand-flown descent, 320 × 480 | 108 → 108 | 193,351 → 193,351 |

During the rainy night climb, turning the first officer’s director on with the captain’s off raised the panel from 142 to 143 calls and held 271,400 triangles. The extra RGBA image is 256 KiB at its base level. Switching a director on changes the texture content of the existing instrument, with no added HUD.

Three synchronous software readbacks per view gave panel medians of 1,439 ms before and 1,477 ms after, and wing medians of 1,180 ms before and 1,328 ms after. The day wing view submitted the same geometry and draw calls in both runs. These small, variable samples include GPU synchronization on a shared CPU. Hardware timing and sustained phone frame rates remain unmeasured.

In a separate physics run a scripted pilot sampled the split-axis guidance, speed request and aircraft response at 10 Hz while the flight model integrated at 120 Hz. The script operated the yoke, throttle, brakes and switches. It rotated at 131 kt and landed on 09L at 785.8 simulated seconds with 152 ft/min of sink. It stopped 1,100.3 m past the threshold with 6,011 kg of fuel. Replaying the same inputs after 0 to 1.15 seconds at idle kept the stop within 0.1 m along the runway and 0.23 m across. These are results for a scripted pilot in calm air.

## Instrument framing at handoff

Projection of the installed 244 × 239 mm primary display through the pilot camera gives the following bounding rectangles in CSS pixels. At 568 × 320 the display gains about 18% in height. At 400 × 320 the new height leaves space for the second row of controls. In portrait the display moves down below that row.

| Browser viewport | Previous bounds | New bounds | New vertical extent |
| --- | --- | --- | --- |
| 568 × 320 | 135 × 122 | 160 × 144 | 56–201 |
| 400 × 320 | 135 × 122 | 121 × 110 | 94–203 |
| 320 × 480 | 269 × 243 | 268 × 243 | 104–347 |
| 900 × 460 | 287 × 260 | 299 × 270 | 61–331 |

These are projections of all four display corners from the pilot eye. Both pilots use the same angles mirrored across the centerline. The change reuses the current camera, mesh and instrument textures. On a rainy 900 × 460 departure, the first officer’s display held its framing from CMD at 1,354 ft to FD at 1,365 ft. The two Chromium frames submitted 114 and 113 draws respectively, with 244,213 and 244,149 triangles. The build and all 883 tests passed.

## 738 crossing progress

These figures compare the flight computer with the same guided simulation at the runway threshold in calm air. The test advances in 0.25 s steps and samples every five simulated seconds from cruise through final. The first departure starts on 36 and the return starts cold at B2. The arrival clock includes pushback and taxi. The estimates use the two routes for calibration and the measurements cover the standard departure fuel load.

| Destination | Samples | Arrival on ET | Fuel at threshold | Largest time error | Largest fuel error |
| --- | ---: | ---: | ---: | ---: | ---: |
| Gannet Bay 09L | 124 | 12 min 56.5 s | 6,029.7 kg | 3.91 s | 11.87 kg |
| Port Alder 36 | 135 | 24 min 4.75 s | 5,921.2 kg | 4.28 s | 7.82 kg |

In a separate Node 24 check on the return at cruise, projecting the jet onto the route took a median 0.81 µs and calculating the remaining estimates took 4.67 µs per call. Nine timed batches after one warm-up used 15,000 projections or 5,000 forecasts each, with Chromium running concurrently. These CPU timings exclude canvas drawing and GPU work. The installed computer still used two WebGL draws and 4,068 triangles in the focused view at all six emulated screen sizes. No extra texture, geometry or light was added. Phone frame rates remain unverified.

## Port Alder passenger stairs and arrivals

In a 60 Hz walking simulation, the centered J1 start reached the carousel in 38.1 s and walked 71.94 m. The curb was another 68.89 m and the route back to the aircraft measured 132.63 m. Across 75 combinations of nose-wheel offset, stop position and heading, all round trips reached the belt, curb and door. The closest approach to a canopy column center was 2.43 m.

A separate model check sampled the 2,700 moving door vertices at 1,001 points from the start of the swing through guard deployment. The minimum height above the platform was 22 mm. Estimated minimum horizontal clearances to the sliding guard and fixed rail were 96 mm and 239 mm. Sampling vertices against simplified rail envelopes does not establish full mesh or real equipment clearance.

The following WebGL counts include instanced draws and shadow passes on selected 900 × 460 frames during a guided B2 to J1 crossing. The comparison starts at commit `0181a7d`. City traffic can change across runs.

| View | Draw calls before → after | Triangles before → after |
| --- | ---: | ---: |
| Cold B2 | 247 → 248 | 348,984 → 349,048 |
| Climb, seat 10F | 173 → 173 | 411,828 → 411,864 |
| Inlet turn at 284° | 118 → 119 | 252,645 → 252,709 |
| Final at 646 ft | 586 → 588 | 1,258,258 → 1,258,418 |
| Taxi C | 430 → 430 | 1,187,866 → 1,186,506 |

The dedicated hall and stair equipment are created on the first J1 visit. Once the door has opened and the stairs have stopped, the 738 retains its shadow map until boarding, a lighting change or a graphics reset. During the separate rainy night walk the view down the stairs used 368 calls and 1,161,246 triangles. The aisle view used 474 calls and 1,394,300 triangles. These are Chromium software renders. The automation advanced the simulation between captures and cannot establish sustained frame rates on phones.

## 738 go-around displays

Chromium repeated a night approach in rain to 09L at 900 × 460. The earlier build was `0d2cc56`. Pressing O at 365 ft selected a go-around. The following counts are WebGL frames from the captain’s navigation display and computer, including the rest of the visible scene.

| View | Draw calls before → after | Triangles before → after |
| --- | ---: | ---: |
| Final at 365 ft | 140 → 139 | 293,185 → 293,123 |
| Go-around at 350 ft | 141 → 142 | 315,241 → 315,307 |
| Climb at 1,167 ft, 0.88 NM before turn | 124 → 123 | 253,073 → 253,011 |
| Computer on LEGS | 2 → 2 | 4,068 → 4,068 |
| Downwind at 270° | 117 → 118 | 226,665 → 226,731 |

The map reuses the existing screen texture and shared panel when both ranges agree. The one-call variation includes moving scenery and changes in the shared display. These samples cannot measure sustained frame rate or hardware battery cost.

A separate sweep used the actual director and a canvas call recorder to check 10,024 maps at Gannet Bay and 8,440 at Port Alder. It sampled all eight ranges every quarter second until touchdown. The active name remained present. The 4,005 in-map names sampled did not collide with each other using the display’s text bounds. The check excludes glyph rasterization, compass numerals and foreshortening at the pilot’s eye.

## North shore from the 738 and taxi · 2026-12-28

Compared f8fd91b and the north shore build in Chromium with software WebGL at 900 × 460. Draw calls and triangles refer to the sampled view.

| View | Previous calls | New calls | Previous triangles | New triangles |
| --- | ---: | ---: | ---: | ---: |
| B2 parked | 247 | 250 | 348,984 | 357,682 |
| Cabin at 778 ft | 157 | 162 | 377,912 | 396,506 |
| Cabin at 1,239 ft | 173 | 178 | 411,864 | 430,526 |
| Bridge bend | 230 | 238 | 326,249 | 357,023 |

Distance gating the trim cut the first draft at B2 from 382,586 triangles to 357,682. Three forced readbacks at 1,239 ft had medians of 2.65 s before and 3.78 s after with unequal concurrent browser and test loads. These are stalled software readbacks, unsuitable for estimating device frame rates. Rain checks covered widths 320, 390, 568, 768, 844 and 1366 in browser emulation. Hardware timings remain open.

## Bay Roasters and Quay Street walking · 2026-12-28

The café shell replaces a solid stall. The near furnishings and moving parts are created only on the ground trip within 152 m. In the 900 × 460 daylight walkthrough the counter submitted 86 draws and 198,564 triangles. During extraction the stream and crema brought that to 89 and 198,756. A rainy 320 × 480 counter visit with a bag used 68 draws and 165,564 triangles. These captures preceded the separate material adjustment at the outer beaches.

A search all the way to the pier spine took 90–220 ms over six Node samples from the window bar. Indexing nearby obstacles and limiting indoor routing to the street door reduced that to 0.36–0.65 ms on a repeat. Both ran alongside other work on the cloud CPU. A sweep from 146 walkable positions to three destinations finished all 438 walks after widening the path around the stools. This measures path selection separately from rendering. The small screen and landscape checks used emulated touch.

A WebGL readback after each draw at the booth identified a streak from the shoreline batch. Breaking long slabs at the market deck cleared it in the same view. At B2 the pavement and shell added 1,200 triangles over the first skyline checkpoint. Close furnishing geometry stayed out of that view.

The final departure used a separate depth offset for the outer beaches, with normal depth under the roads. The [24F view at 1,678 ft](docs/738-roasters-shore.jpg) cleared the large striped area on the west beach. B2 registered 251 calls and 358,882 triangles, four more calls and 2.84% more triangles than f8fd91b. The 10F view at 771 ft registered 163 calls and 397,826 triangles.

## Rain on the 738 flight deck · 2026-12-28

The glass adds one single-pass draw of 1,664 triangles when wet and visible to the pilot. The two rows of sweep data take 256 bytes per upload. The geometry and texture are created on first use. In a guided climb above 3,740 ft the baseline and revision both submitted 129 draws and 232,822 triangles. The side and cabin cameras use the same aircraft and weather. The cabin omits the glass pass.

On final to 09L at 631 ft the 900 × 460 Chromium view went from 221 draws and 376,978 triangles at `3c19600` to 221 and 378,614. The scene also varies by a few road and traffic objects. The median of three synchronous SwiftShader readbacks rose from 1,029 ms to 2,052 ms with the full suite and a second browser sharing the CPU on the latter run. This comparison cannot isolate the cost of the glass. Physical GPU measurements remain open.

## Wiper selectors and cockpit mix · 2026-12-28

Repeated the 900 × 460 crossing with the new glass and overhead, without a second flight or the full test suite. Chromium used 4 draws and 1,978 triangles for the overhead wipers, independent of the city. At 320 × 480 each dial presents a 118 × 99 CSS pixel target. The first wet pilot view creates the glass, and the switches share one 1,440 × 480 face texture. The two motor voices allocate on first use. Once active, rain impacts need at most four stereo buffers per second at 16 kHz, about 150 kB/s of temporary PCM data.

| Guided approach | Baseline median | Repeat median | Repeat draws | Repeat triangles |
| --- | ---: | ---: | ---: | ---: |
| 631 ft | 1,029.4 ms | 1,089.0 ms | 221 | 378,266 |
| 440 ft | 1,082.4 ms | 1,090.8 ms | 222 | 378,330 |
| About 240 ft | 1,097.7 ms | 1,115.6 ms | 220 | 381,418 |

The figures are three synchronized readbacks per stop on SwiftShader, measured before adding cockpit sound. The largest median difference was 5.8% at 631 ft. These are small samples of complete scene renders with variable traffic. They cannot establish device FPS.

Offline Chromium rendered the final procedural mix in stereo at 48 kHz. The peak was −32.1 dBFS during a nine-second cold-stand sequence and −28.2 dBFS with both engines idling on the runway. In the 0.8 s sample beginning at 1.15 s, the left channel was 1.49 dB louder with Low selected on the left. At 3.15 s the right channel was 1.47 dB louder with High selected on the right. Listening copies use the same +22 dB gain. The game volume did not change.

## 738 flap seals and access hardware

Both trailing edges together use 40 distinct geometries in the isolated construction check. Against `f27180c`, the detailed version went from 33,203 to 38,823 triangles and 1,590,106 to 1,889,362 bytes of position, normal, paint and index arrays. The lighter scenery version remained at 5,135 triangles and 249,258 bytes. Counting the CPU arrays excludes driver storage, temporary construction memory, textures and the rest of the aircraft.

Chromium at 900 × 460 with Flaps 40 submitted the following work across the WebGL draws in one frame of each view.

| Camera | Earlier draws | Current draws | Earlier triangles | Current triangles |
| --- | ---: | ---: | ---: | ---: |
| Wing | 147 | 147 | 263,536 | 272,742 |
| Track | 131 | 163 | 215,964 | 273,012 |
| Drive | 104 | 104 | 181,708 | 187,910 |

The covers share the original paint batches. The wider Track view includes the full unit and brings the nearby wing, wheel well and fuselage into view. At the unchanged Wing angle, triangulating the fasteners from the rim saved 2,340 submitted triangles compared with the first pass. Measure this framing on a mobile GPU before drawing conclusions about frame pacing.

In a separate comparison with public build `3c19600`, three synchronized SwiftShader readbacks per view gave medians of 1,320 → 1,189 ms for Wing, 1,448 → 1,793 ms for Track and 713 → 729 ms for Drive. The wider Track inspection was 24% slower in this software run. The comparison includes the changes to the windshield and overhead. Recheck occluded geometry in this close inspection camera and measure hardware frame times. These samples cannot establish gameplay FPS.

## 738 carriage inspection and hangar shadows

Compared with `6b99202`, the two detailed trailing edges rose from 1,889,362 to 2,003,986 bytes of geometry and from 38,823 to 41,463 unique triangles. The new total excludes 2,688 bytes of instance matrices. Repeated instances add 4,272 triangles. The scenery version remains at 5,135 triangles. The isolated **Nut** section takes three draws and 24,864 triangles including all 28 balls. It is built on demand.

Chromium with SwiftShader, 900 × 460 emulated touch viewport, L3 at 40°. The canvas grew from 900 × 353 to 900 × 361. Times are medians of three synchronized readbacks in milliseconds.

| Resting view | Draws before → after | Triangles before → after | Readback before → after |
| --- | ---: | ---: | ---: |
| Wing | 147 → 62 | 272,742 → 138,625 | 1,212.9 → 1,018.8 |
| Track | 163 → 76 | 273,012 → 133,647 | 1,796.3 → 1,533.2 |
| Drive | 104 → 19 | 187,910 → 51,701 | 725.0 → 552.7 |

The aircraft writes depth before the hangar. In the flap inspection cameras the light can reuse the shadow texture after the controls and gear stop. Track submitted 162 draws and 271,324 triangles on entry, again at 39.8° and on return to 40°. It dropped to 76 draws on the next stationary frame. Changes of inspection camera, a view near the intakes or a restored WebGL context also refresh the shadow. The flight renderer retains its existing shadow policy. A software readback cannot predict hardware FPS.

## 738 standby instruments

Compared with `e972a10`, the hangar panel at 900 × 460 went from 129 draws and 200,506 triangles to 131 draws and 201,588 triangles. The screen and legends share one draw. The moving pressure knob adds the other. The remaining hardware joins the main panel batch. The additional 320 × 320 RGBA canvas contains 409,600 bytes before mipmaps or driver copies. In flight it refreshes at intervals of at least 68 ms unless the pilot changes a setting. In the hangar it rests after alignment. The compressed jet script increased from 67.21 to 69.93 kB.

Over three synchronized Chromium SwiftShader readbacks, the median for the full panel was 910.1 ms before and 869.5 ms after. The close view used 108 draws, 190,417 triangles and a median of 754.0 ms. These small software samples establish rendering cost in this environment. The difference falls within the spread of the samples. Hardware pacing and memory remain unmeasured.

### 738 passenger views · 2026-12-28

WebGL submissions in a 900 × 460 Chromium window, against `96f4950`. The 10F, 24A and aisle canvases are 900 × 331. Look in gains 85 pixels of height when the hangar console hides.

| Hangar | Calls before → after | Triangles before → after |
| --- | --- | --- |
| 10F window | 139 → 138 | 369,636 → 272,416 |
| 24A window | 141 → 136 | 499,590 → 310,132 |
| Aisle looking aft | 194 → 189 | 566,544 → 640,112 |
| Aisle looking forward | 111 → 110 | 321,933 → 290,469 |
| 10F facing into the cabin | 149 → 117 | 448,754 → 329,748 |
| 10F reading the screen | 110 | 267,518 |

The long aisle sees the new hardware on every visible chair. This increases triangles by 13%. The two window views submit 26% and 38% fewer triangles. A single 768 × 432 canvas is shared by the four selected seats and the other displays share a static 256 × 144 texture. Window views avoid live map painting. A full screen view in flight still renders the surrounding world, including 839,474 triangles over the runway after a missed approach.

Three synchronized readbacks per pose with SwiftShader during the return flight varied with CPU contention. At 10F the prior median was 1,232 ms and the new one was 2,293 ms. A repeat in isolation is needed to attribute a timing difference. The drawing counts are reproducible. This software renderer cannot establish phone frame rates.

### 738 galley and aft-facing view · 2026-12-28

Chromium with SwiftShader, at 900 × 460 against `97c55b8`. The last column is the median of three frames synchronized by a one-pixel WebGL 2 readback. Each hangar run used the same sequence of views. These software timings include readback and host scheduling. They do not measure sustained mobile performance.

| Cabin view | Calls | Triangles | Median ms |
| --- | --- | --- | --- |
| 10F window | 138 → 137 | 272,416 → 269,992 | 1,115 → 1,350 |
| 24A window | 136 → 137 | 310,132 → 302,050 | 1,629 → 1,248 |
| Aisle towards tail | 189 → 202 | 640,112 → 566,966 | 3,404 → 2,808 |
| Aisle towards nose | 110 → 111 | 290,469 → 285,781 | 1,742 → 2,221 |
| 10F Look in | 117 → 118 | 329,748 → 325,060 | 2,752 → 3,375 |
| 10F Screen | 110 → 111 | 267,518 → 262,830 | 4,240 → 3,168 |

An earlier measurement overlapped the end of the automated test suite. That run took 4,997 ms looking down the aisle. The table uses a repeat after the suite finished.

The 30-row layout and conservative occlusion test eliminated 73,146 submitted triangles down the aisle. Each monitor, bezel and port assembly remains complete wherever the headrest fails to cover its projected bounds. Aft views include the custom cabin fittings, four rotating axles, pedal, catch, placards and soft ground shadows. This costs 13 more calls in the full aisle. The 900 × 416 hangar galley submitted 121 calls and 235,086 triangles and the 320 × 436 canvas submitted 117 calls and 234,638 triangles. The work lights share the metal material and require no extra shadow pass.

The 22 emitted JavaScript files grew by 12,414 bytes before compression. At gzip level 6 their combined size changed from 1,334,914 to 1,340,414 bytes. The jet entry accounted for 4,670 of those 5,500 extra bytes. This is a comparison of the complete build output. A visit loads a subset of those files.

### 738 reading lights · 2026-12-28

Comparing the released `af55ac8` with the refit in a 900 × 460 Chromium window. Each time is the median of three synchronized WebGL 2 frame readbacks using SwiftShader, with all lights initially off. The two runs used the same hangar route, outside the flight and test runs. Look in now includes the tray and Screen includes the reading key. Timings vary with host scheduling and cannot establish sustained device frame rates.

| View | Draw calls | Triangles | Median ms |
| --- | --- | --- | --- |
| 10F window | 137 → 139 | 269,992 → 238,040 | 913 → 1,135 |
| 24A window | 137 → 139 | 302,050 → 280,042 | 1,274 → 1,726 |
| Aisle towards tail | 202 → 207 | 566,966 → 559,150 | 2,933 → 3,450 |
| Aisle towards nose | 111 → 116 | 285,781 → 265,773 | 1,762 → 1,898 |
| 10F Look in | 118 → 123 | 325,060 → 304,254 | 2,585 → 2,546 |
| 10F Screen | 111 → 118 | 262,830 → 254,770 | 3,218 → 3,101 |

The overhead view in the hangar drew 103 calls and 198,172 triangles with one lamp on. All active lenses share one draw, with 204 triangles per lit lamp. The near hardware appears within 1.6 m. The plate retains its printed labels and controls beyond that distance. Three visible-cabin textures cover both letter groups and the row placards, plus a 64 × 64 key icon. Together they use 4,354,048 RGBA bytes before mipmaps and driver copies. The 22 JavaScript outputs totalled 1,344,634 bytes at gzip level 6, up by 4,220 bytes.

The repeats along the straight fuselage now share a single window moulding. Local frustum checks remove hidden instances. Each tapered aft frame still follows the body loft. The close galley view went from 235,086 to 202,110 triangles with 121 calls in both builds.

### 738 cockpit lighting · 2026-12-28

Comparison with `70b9eb2` in the 900 × 460 hangar. The same cameras were tested in sequence, first on the earlier release and then on the candidate. Each timing is the median of three synchronized WebGL frame readbacks with SwiftShader. The first run shared the host with a flight. The figures below are from the repeat with no competing simulator or test run.

| View | Calls | Triangles | Median ms |
| --- | --- | --- | --- |
| Captain forward | 116 → 119 | 192,392 → 194,958 | 613 → 740 |
| Instrument panel | 131 → 137 | 201,588 → 205,712 | 895 → 859 |
| Levers | 130 → 135 | 202,459 → 205,835 | 961 → 1,028 |

Readback times rose in the forward and lever views. This small CPU sample cannot establish sustained hardware frame rates. In the paused close-up the captain's lighting panel takes 3 calls and 3,518 triangles, the first officer's 3 and 1,558, and the pedestal 2 and 810. The three face textures total 3,039,232 RGBA bytes before mipmaps. The 22 JavaScript outputs total 1,349,148 bytes at gzip level 6, up 4,514 bytes across the build. The jet stylesheet grew by 206 compressed bytes.

In the guided wet-night departure at 156 ft, the throttle grip patch from (399, 140) to (420, 169) changed from 64.6 to 182.3 mean grayscale on a 0–255 scale. At 33 ft the windshield patch from (110, 90) to (740, 229) measured 41.01 and 41.01. These samples are from 900 × 460 JPEGs with the same flight path. The hangar check dimmed only the captain’s primary flight display from 84% to 5%. The left sample fell from 110.82 to 31.22 and the opposite sample stayed at 101.65. These measurements describe the captures, not physical luminance.

### 738 control wheels · 2026-12-28

Compared with `0543a4c` on the same 900 × 460 hangar page in Chromium with SwiftShader. The original and rebuilt wheels use the same pan gestures. The table shows draw calls, submitted triangles and median time for three synchronous WebGL frame readbacks on the 900 × 331 canvas.

| View | Calls | Triangles | Median ms |
| --- | --- | --- | --- |
| Forward | 119 → 119 | 194,958 → 196,238 | 1,012 → 1,348 |
| Panel | 137 → 143 | 205,712 → 222,736 | 1,470 → 1,288 |
| Look down | 131 → 133 | 201,342 → 212,134 | 999 → 1,027 |
| Levers | 135 → 135 | 205,835 → 215,651 | 1,120 → 1,128 |

The first forward result prompted a second, isolated comparison in reverse order. After a warm-up frame, seven readbacks per build gave 684.4 ms on the earlier release and 678.5 ms with the new wheels. Timing was variable. Neither run establishes sustained frame rates on a phone. The new Yoke preset uses 123 calls and 206,288 triangles at 900 × 351. Both wheels share a 1,572,864 byte RGBA texture before mipmaps. At gzip level 6 the jet entry grew by 4,245 bytes, all JavaScript by 4,612 bytes and all CSS by 191 bytes.

### Alder Air 380 at Gannet Bay

Chromium with SwiftShader, touch emulation and a stepped clock. Counts include the submitted shadow passes. The first two rows use the 738 at B2 with the same camera at 900 × 460. The remaining views use the 380 at 900 × 416.

| View | Draw calls | Triangles |
| --- | ---: | ---: |
| B2 looking at the empty apron, 52485d7 | 255 | 377,114 |
| B2 with the parked widebody and Lantern Point | 266 | 436,606 |
| B3 day | 83 | 182,854 |
| B3 night with rain | 84 | 219,854 |
| Both bridges | 106 | 231,192 |
| 27R lineup | 136 | 244,586 |
| Waterfront | 103 | 176,546 |
| Lantern Point on approach | 34 | 115,398 |

The first populated B2 view used 275 calls. Combining the stationary metal parts and adding the plan shadow brought this to 266. The B3 model is built within 3.25 km of the stand. The first frame at B3 transferred to the test browser in 5.6 s including setup and screenshot. Isolated medians of five full renders with a one-pixel readback after warm-up were 1,064.4 ms by day and 1,107.7 ms in rain at night. These include CPU rasterization. Physical device frame rates and memory remain unmeasured.

Stereo browser output at the engine camera measured −40.2/−33.0 dBFS RMS with number 2 alone, −29.5/−28.9 at four-engine idle and −18.4/−18.4 at takeoff power. The highest sample in the takeoff excerpt was 0.446 full scale. These short captures measure signal levels only.

### 380 taxi back to B3

With the same touchdown and no wind, 20 ms steps gave 1,285 m to decelerate to 13 m/s in the dry and 1,627 m on a fully wet surface. In both runs the bogie centre entered E2 at 4.6 m/s. The tail stopped 7.27 m past the holding bars. The dry run took 1,131 s and the wet one 1,113 s when each command was accepted at the first opportunity. The dry run covered more runway at taxi speed.

Moving the two direction signs 35 m off the parallel centreline increased the minimum horizontal gap at the B3 sign from 0.13 to 5.23 m. The check sampled stations along the fan cases using a conservative 1.97 m radius. It does not cover the entire airframe or ground equipment.

At 900 × 416 the daytime E2 turn used 76 draw calls and 198,292 triangles, the last 10.7 m to B3 used 68 and 175,540, and the engine shutdown view used 53 and 164,496. These stepped Chromium captures preceded relocating the direction signs.

#### 380 pilot views at runway 27R

A stepped day flight in Chromium with SwiftShader at 900 × 416 used the following draw calls and triangles including both scenes. Each timing is the median of three renders with synchronous pixel readback. Software rendering times vary with host load.

| View | Calls | Triangles | Median ms |
| --- | ---: | ---: | ---: |
| Chase before the cockpit | 138 | 245,238 | 908.1 |
| Chase with the cockpit available | 138 | 245,238 | 1,262.6 |
| Cockpit | 122 | 184,206 | 1,124.7 |
| Observer | 141 | 191,382 | 1,039.8 |
| Panel | 128 | 189,562 | 1,243.8 |
| Pedestal | 37 | 73,342 | 714.4 |

The initial exterior at B3 stayed at 83 calls and 183,502 triangles. The interior is created on first use. A stationary panel skips unchanged page uploads. The production 380 entry was 16.89 kB gzipped before shared dependencies. The higher Chase readback time despite identical submission counts warrants a hardware check. These samples cannot establish mobile frame rates.

Browser stereo capture at takeoff power measured −18.85/−18.91 dBFS RMS from Engines and −32.52/−32.43 from Cockpit, with peak sample magnitudes of 0.469 and 0.096. Muting produced zero samples. These levels characterize the procedural mix only.

#### Tern Strait and the B3 arrivals gallery

Daytime Chromium software WebGL, 900 × 460 viewport. Submitted work includes instances. The 380 uses a 900 × 416 canvas, the 738 uses 900 × 460. The first column of measurements uses the flight deck checkpoint bdefd57.

| Station | Previous draws | Current draws | Previous triangles | Current triangles |
|---|---:|---:|---:|---:|
| 380 at B3, opening exterior | 83 | 87 | 183,502 | 192,698 |
| 380 at B3, pilot | 58 | 61 | 107,514 | 115,058 |
| 380 at 27R, pilot | 122 | 124 | 184,206 | 191,876 |
| 738 at B2, opening exterior | 265 | 269 | 437,190 | 446,448 |

The new Tour view over the offshore turbines at 3,349 ft submitted 26 calls and 82,212 triangles. The six islands total 9,956 triangles after clipping. At above-zero grid vertices the terrain query agreed with the mesh to within 2.5 mm. The production 380 entry grew from 16.89 to 17.63 kB gzipped, excluding shared chunks.

Three synchronous readbacks per station on SwiftShader gave medians of 1,009.3 ms on the B3 opening exterior and 912.5 ms on the runway in the cockpit. The earlier medians were 987.8 and 1,124.7 ms. Host load varies and neither the size nor the direction of these differences predicts hardware frame rates.

A dry circuit sampled every 20 ms placed discs along the fuselage and at the engine, gear and wingtip stations. The smallest horizontal gap to the cart and cone rectangle was 5.89 m. The minimum horizontal gap to turbine centres after subtracting 82 m and sample radii exceeded 913 m. These are sampled checks of the guided path. The tug and full airframe surfaces still need individual clearance checks.

#### 380 passenger sections

A daytime Chromium run at 900 × 416 on SwiftShader recorded submissions and three synchronous pixel readbacks per stationary view. Each seating plan is instanced. The cockpit and exterior use neither cabin pass.

| Station at B3 | Draw calls | Triangles | Median readback ms |
|---|---:|---:|---:|
| Main aisle | 92 | 266,850 | 1,652.4 |
| Port main deck window | 68 | 190,496 | 999.2 |
| Upper aisle | 92 | 240,118 | 1,371.2 |
| Starboard upper deck window | 131 | 261,528 | 1,283.0 |

The first main window version submitted 269,482 triangles. The final camera and seat layout, including view-dependent instance selection, reduced this to 190,496. The opening exterior held at 87 calls with 193,594 triangles, up 896 for the curved nacelle markings and their shadow pass. The 380 entry grew from 17.63 to 21.63 kB gzipped, excluding shared dependencies.

A stereo Web Audio capture at takeoff power measured left and right levels of −18.4 and −18.8 dBFS RMS outside, −33.1 and −33.0 in the cockpit, −28.7 and −28.0 at the main deck window and −28.9 and −29.6 at the upper window. The peak magnitude was 0.565 and the muted block contained only zeros. These short samples establish differences in the procedural mix. They do not calibrate real cabin levels.

A short three-sample runway comparison varied from 891.1 to 1,371.3 ms. Repeating with seven readbacks each against the public build 9623e8a and then the local candidate gave 804.9 and 813.9 ms respectively. The two cockpit screenshots were byte-identical. Both submitted 124 calls and 191,876 triangles. These are software readbacks. Physical device timings and sustained frame rates are unverified.

## Sound Landing from the 380

At 900 × 460 in Chromium with a 900 × 416 drawing buffer, the upper window at 166 kt and 165 ft submitted 54 calls and 180,520 triangles at e0c0071. The full wheel brought the same view to 59 calls and 198,084 triangles. A faceted rim, two-sided cables and instanced cabins across the channel brought this to 59 calls and 185,092 triangles. The detailed lattice and close cabin frames load inside 420 m. This removes 74% of the added triangles from the climb frame. The software renderer shared CPU time with tests, so the draw counts are more comparable than readback times. No physical phone frame rate is inferred.

## Aircraft surfaces and depth

At a 900 × 460 emulated viewport, the old 380 used a 900 × 416 canvas. The shared flight interface now leaves all 460 pixels of height for the world. Chromium WebGL counts at 4 kt in the sunset pushback view changed from 81 calls and 192,696 triangles to 81 calls and 206,112 triangles. The new Nose preset submitted 71 calls and 200,728 triangles. The new wing construction removes 480 triangles from the aircraft itself. A stationary roll check and a static shape count measure different things because the shadow pass and visible scenery also submit geometry.

A geometry scan used transformed mesh vertices rounded to 0.01 mm and compared unordered corners above 20 mm², including instance transforms. It ignored the intentional strict-depth Skyhawk glazing pass. Matching triangles fell from 730 to zero on the retracted 380, 294 to zero at full flap, 136 to zero on the 738 and 322 to zero on the Skyhawk. The two 380 aisle views and the flight deck also returned zero. The regression test checks the welded 380 shell, frames and glazing for open edges ahead of the tail.

For a 24-bit buffer with the 380's 0.28 m and 17,500 m clipping planes, the theoretical depth interval at 1 km changes from about 213 mm to 0.58 mm. Real precision depends on the implementation. In nine 900 × 460 cockpit frames while panning one pointer pixel per frame on 27R, a distant centreline region (x 430–509, y 173–179) contained 9–14 bright pixels before the depth and pavement changes and 69–74 afterwards. The threshold required all three 8-bit channels above 162. This measures how well the lights and paint remain visible in this view.

Chromium used SwiftShader in the cloud. Browser sizes included 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768, with rain at night and separate daylight and sunset flights. Concurrent test jobs distort readback times. These figures do not measure hardware FPS.

## 380 manual flight

In Chromium with SwiftShader, the 320 × 480 practice cockpit at 27R issued 131 calls for 201,726 triangles, the same counts as the guided cockpit on the runway. The manual controls are DOM elements. In a 568 × 320 departure, the frame at 89 ft used 88 calls and 184,712 triangles. In an 844 × 390 night approach in rain, touchdown used 131 calls and 238,468 triangles. These are individual frame counts using a controlled clock.

At the paused guided handoff the 320 px tape held 173 kt, 270°, 429 ft and 2,293 fpm. The first 100 ms of manual flight reached 432 ft. A separate night approach touched down at 129 kt and 384 fpm and stopped under braking with reverse. The takeoff, turn, pause, restart and controls checks used browser input with emulated touch, including 390 × 844, 768 × 1024 and 1366 × 768 layouts. Hardware tilt, physical controllers and sustained mobile frame times remain unverified.

## Port Alder surface checks

A CPU scan compared sorted world-space corners rounded to 0.01 mm, including instanced transforms, above a 20 mm² area threshold in scene units. The Sierra uses its own model scale. Matching triangles fell from 1,351 to zero on the closed Integra and from 1,259 to zero on the closed Sierra. With all four doors swung out the corresponding counts fell from 247 and 7 to zero. A separate Gannet Bay scan near B3 went from 12 matching tower faces to zero. These tests covered the source bodies and the airport scene. Export checks parsed the generated GLBs, compared bounding boxes and verified the animation clips and wheel pivots.

Port Alder measurements used the seeded city fixture after a simulation update, excluding streamed traffic downloads and meshes positioned by custom shaders. Eight views at Alder Fuel (two), the Market Street bridge, Port Alder airport, the waterfront, Alder Heights, the stadium and Sound Pier submitted 11,884,621 triangle instances to the CPU check in total. No matching triples remained in those samples. Views overlap, so this is neither a unique city count nor a GPU benchmark.

A separate browser check drove both cars to a dispenser, restarted during refueling, stopped, walked, opened and closed the driver's door, and returned to the same parked car. The test used emulated touch at 844 × 390 and software WebGL.

[Integra on Market Street](docs/market-bridge-motion.jpg) used a test start 274 m closer to the bridge after the normal start met a queue. The test changed only the initial station in the browser. Before and after runs used the same seeded traffic and drove from x = −649 m. Near the first tower (x = −662.34 m) the frame stayed at 609 draw calls, falling from 2,240,900 to 2,240,871 triangles. Near midspan at 43 mph, both frames used 614 calls with 2,256,978 and 2,256,911 triangles respectively. The counts include traffic and other moving geometry. They do not imply a measured frame rate improvement.

An additional CPU check updated the Integra and Sierra V8 cutaways before comparing faces at crank angles of 0, 0.732, 2.25, π and 5.2 radians. Neither assembly had matching triangles at those positions. Partial intersections and positions between samples still require visual inspection.

## Sea Lark and the wheel

Chromium with software WebGL completed a round trip from B2 in daylight and another in rainy darkness with the bundled build offline. Both used a controlled clock and accelerated travel. A crossing at normal speed takes 283.82 simulation seconds. Boarding, the crossing and the wheel were checked in daylight at 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768.

At 900 × 460, the camera behind the ferry used 55 calls and 118,258 triangles during the day and 58 calls and 155,334 triangles in rain at night. Facing the airport from the cabin on the way up used 221 calls and 377,727 triangles by day. Facing the city near the top used 41 calls and 118,098 triangles. These are individual frames. The CPU check found no duplicate triangles in the ferry at berth or under way (6,152 triangles each) or in the sampled landing (33,178 triangles).

## Partial surface overlaps on the aircraft

A second CPU pass groups transformed triangles by plane. It projects each candidate pair onto the dominant plane, clips one triangle against the other and checks for more than 20 mm² of common projected area. The vertex-to-plane tolerance is 0.01 mm. Shared edges do not count. A qualifying overlap is a geometry finding. Visibility depends on material, camera, occlusion and motion.

For the initial poses, pairs dropped from 242 to zero on the 380 pedestal, 296 and 444 to zero in the upper and main cabins, 1,088 to zero on the 738 and 194 to zero on the Skyhawk. The Skyhawk count included 160 overlapping transparent propeller faces. A separate sweep found up to 560 pairs on the extended 738 actuators. After seating the rods, six sampled combinations of gear and flap travel returned zero pairs on each jet. These captures exclude custom shader geometry and strict-depth glazing.

Chromium with software WebGL exercised extension, reversal and stowage in the 738 inspection views. At 900 × 460 the 380 engine masters stayed at 59 calls while triangle count fell from 115,054 to 114,822. At 900 × 361 the extended Krueger view kept 100 calls and fell from 192,250 to 190,950 triangles. Main gear in motion kept 145 calls and fell from 240,178 to 238,508. A separate 568 × 320 Skyhawk run reached 55 kt with 10° flaps after starting the engine and releasing the brake.

## Gannet taxiway and boarding bridges

At the same B3 sample, the CPU geometry check found 18,905 partially overlapping triangle pairs before the ground changes and 5,253 afterward. Of these, 5,736 were between taxiway, shoulder or apron surfaces and none remained between those materials. There were 395 remaining pairs with the same orientation, all sharing the same vertex colour. The other pairs face opposite directions. Colour comparison does not account for textures, lighting, surface normals in the shader or visibility. The separate B3 bridge assembly (3,144 triangles) showed zero matching areas at extensions of 0, 0.125, 0.35, 0.5, 0.65, 0.875 and 1.

A guided 27R flight from B3 returned to the stand in daylight and another completed the circuit at night in rain. Chromium used software WebGL, a controlled clock, 10× playback and a 900 × 460 viewport. At 11 kt looking forward, the daytime frame before the pavement changes used 47 calls and 146,930 triangles. The revised frame used 47 and 146,348. Rain at night used 49 and 185,316. These comparisons preceded the final taxi road tangent adjustment at the B2 kerb. The flight starts and finishes at B3.

### B3 double-deck arrivals

Chromium software WebGL at 900 × 460, same stand, camera and weather. The outside view changed from 89 calls and 206,232 triangles to 90 and 206,292. Three draw-and-readback samples had medians of 1.39 s before and 1.05 s after. These short software samples include synchronization overhead and cannot establish hardware frame rate or a speedup. The new interiors load on entry.

| On foot | Draw calls | Triangles |
| --- | ---: | ---: |
| Upper bridge | 71 | 211,278 |
| Upper ramp | 175 | 308,786 |

An offline triangle check found 1,956 coplanar overlaps in the initial gallery prototype, including 409 between different finishes. After joining panels and trimming ends it found zero across the 29,454 gallery triangles. A separate pass included the adjoining hall and stand (84,372 triangles total), checking the new pieces against their neighbours. No remaining pairs over 20 mm² within 10 µm of the same plane in that sample. This check excludes shader movement and pairs entirely within the old geometry.

The day trip covered the upper door, bags, curb, taxi to the quay and return to the original flight. A rainy night circuit finished at B3 with a walk and reboarding. Checked both decks, the separate B2 arrival and emulated viewports from 320 × 480 through 1366 × 768, including 568 × 320 and 768 × 1024. Physical mobile performance remains unmeasured.

### Passenger sound on the two airliners

A controlled 18-second stereo render in Chromium used the real audio graphs, 24 kHz samples, a repeatable noise seed and 25 updates per second. The physics advanced between excerpts. Readings are RMS dBFS at the graph output. The original 380 played nearly constant parked noise. The original 738 rendered silence on the walk and ferry.

| Excerpt | 380 before | 380 now | 738 now |
| --- | ---: | ---: | ---: |
| Bridge | −71.3 | −41.2 | −39.0 |
| Carousel | −71.4 | −36.0 | −36.1 |
| Taxi exterior | −71.3 | −36.5 | −36.4 |
| Taxi interior | −71.2 | −39.5 | −39.5 |
| Ferry exterior | −71.3 | −35.2 | −34.7 |
| Sun deck | −71.3 | −34.0 | −33.9 |

Both renders reached digital silence during the last 300 ms of pause. Peak sample magnitude was below 0.109 full scale. The graph reuses the aircraft noise buffer, adds no network requests and starts on the first walk. These readings describe the specific comparison, without measuring speaker loudness or hardware audio latency.

### A380 control surfaces, gear and audio

Chromium with software WebGL, 900 × 460 canvas, manual 27R approach at 142 kt with full flaps and gear down. Chase went from 150 draw calls and 268,952 triangles to 202 and 305,866. The new Gear view used 88 calls and 145,394 triangles down, 91 and 163,410 in transit, then 50 and 126,498 stowed. The open gear adds work. The wing and moving panels update in two batches and fully retracted trucks skip drawing. These counts include shadow passes. Software rendering and scripted frame steps do not establish device frame rates.

A clearance sweep sampled 121 gear positions against door, well, fairing, wing and fuselage triangles. No intersections were detected with the sampled tire profiles after revising the pivots and well depth. A separate scan of seven exterior configurations found no overlapping coplanar patches above 20 mm² in the tested meshes. The browser checks covered 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768 viewports.

At 44.1 kHz stereo, the same scripted wing-side excerpts measured −38.4 dBFS RMS at idle and −22.3 dBFS at high power, previously −36.7 and −25.8. Peak amplitude across the revised 20-second wing comparison was 0.479 of full scale. The recordings join selected stages of startup, takeoff, gear travel and power reduction. Levels describe the digital output before playback hardware.

#### Main wheel batching

Compared with 0776488 at the same camera, viewport and flight state, Gear dropped from 88 to 70 calls down and from 91 to 73 in transit. Chase dropped from 202 to 184. Triangle counts were unchanged in these views. Stowed Gear stayed at 50 calls. Wing dropped from 67 to 57 calls but rose from 139,140 to 150,308 triangles because the main wheels share one visibility test.

Across 121 poses with steering and wheel rotation, 2,541 transforms for wheels, struts and axle beams agreed within 0.000002 per matrix entry. The stowed and Chase screenshots were byte-identical. The rendered gear-down and mid-cycle JPEG pairs measured 71.1 and 74.5 dB PSNR respectively.

#### A380 intake detail and audio

In Chromium at 900 × 460, the close Engines view at B3 went from 222,584 to 233,480 triangles at 96 draws. After pushback, Engines went from 292,520 to 303,496 triangles at 135 draws. At 8 kt on runway 27R the view went from 192,844 to 203,820 triangles at 76 draws. Baseline 72323e4. The Intake preset used 132 draws and 292,788 triangles both cold and at idle. These counts include the scene. Software WebGL readbacks are unsuitable for inferring handset frame rates.

A 25-second, 44.1 kHz stereo Web Audio render of engine 3 alone measured −41.1 dBFS RMS during motoring, −37.0 during ignition and −41.9 at idle, with peak amplitude 0.075 of full scale. The separate four-engine wing-side excerpts peaked at 0.482, with −37.7 at idle and −22.3 dBFS RMS at high power. Figures precede any adjustment for listening. Browser pause measured below the −180 dBFS measurement floor.

#### A380 wing surface update

The 900 × 460 underside view on Final 27R retained 72 draws level and 77 in a right roll. Triangle counts went from 189,480 to 197,976 and from 198,338 to 206,906 respectively, compared with 1ba45f9. A close look at the engines at B3 kept 96 draws and went from 233,480 to 241,904 triangles. The seven gear, flap and reverser samples had no detected coplanar overlaps above 20 mm² in the scanned meshes. The scan excludes strict depth materials.

Using Node on the cloud CPU, four alternating runs of 1,400 timed updates after 200 warm-up calls measured the cost of updating both wing meshes. The median of the four run medians was 0.375 ms with general hinge math for every vertex and 0.211 ms with a separate fixed-skin update. Across 121 poses, all 8,033,190 position and normal components compared equal. Timings exclude GPU submission and rendering.

In a full extension sweep at 201 flap settings the minimum sampled trailing assembly height was 1.544 m level, 0.835 m at 0.10 rad pitch and 0.413 m at the maximum 0.159 rad ground pitch. Before the change the lowest fairing extended 0.551 m below the level runway. This uses the model's wing at rest and a rotation about the aft body axle with zero bank.

### A380 strut and axle motion

In Chromium with SwiftShader at 900 × 460, **Gear** on Final 27R at 855 ft still submitted 70 draws and 165,034 triangles, matching 0888b48. The 129 kt rollout used 129 draws and 250,314 triangles in both builds. The moving links and strut remain in one mesh per leg. Seven sampled flap and gear positions returned zero partial overlaps in the coplanar triangle scan.

On the cloud CPU, the median of twelve Node run means was 0.033 ms per gear update while rocking on and off the runway and 0.014 ms during a turn. Each run used 200 warm-up and 2,000 timed updates of the five legs, their geometry and all eleven axle transforms. This excludes rendering and audio.

At 44.1 kHz, the seven-second stereo Web Audio render peaked at 0.238 full scale beside the gear and 0.075 at the captain's seat. The last 50 ms were silent after mute. With the same seed, gear camera and 50 Hz inputs, RMS on approach stayed at −31.69 dBFS. The main contact interval went from −26.63 to −26.16 dBFS. These are digital sample levels, with no calibration to real cabin sound pressure.

### A380 tire detail and distant wheels

On Final 27R in Gear at 855 ft, the 900 × 460 browser replay measured 70 draws and 194,098 triangles, up from 70 and 165,034 in 7bcf09e. This view shows the added wheel detail close up, including its shadow pass. The twenty main tires and two nose tires require two draws per pass. Across all 22 tires the full geometry has 31,136 triangles. At long range this falls to 16,360. Alternating the index ranges near, far and near again preserved valid vertex references. Two 1,024 × 256 RGBA maps take about 2.67 MiB with mipmaps. Near the ground all 22 contact shadows use one additional draw and at most 44 triangles.

Bogie on final used 57 draws and 180,263 triangles at both 320 × 480 and 568 × 320. At 1366 × 768, the nose tires also used their detailed range and the count reached 181,519. Chromium with SwiftShader and controlled frame steps verified the transitions. Physical mobile frame time remains unmeasured.

### A380 lift dumping and stereo air noise

The 900 × 460 Controls view at the start of reverse used 94 draws and 247,824 triangles in both 2e05bc4 and the revised build. At rest the two runs each used 103 draws and 266,616 triangles. The same control-surface mesh handles roll, air braking and lift dumping.

Two seeded 44.1 kHz stereo renders used 50 Hz inputs, 42% thrust, full flaps and an observer above the wings looking forward. During right roll the right channel went from −24.3 to −22.1 dBFS RMS. During left roll the left channel went from −23.5 to −21.3 dBFS. Both reached −22.2 dBFS with symmetric speed brakes. The neutral interval remained at −24.3 and −24.0 dBFS. A separate 142 m/s full-power test near the starboard wing found 31 saturated samples before the high-speed gain adjustment. The repeat peaked at 0.713 full scale. The landing render peaked at 0.287 outside and 0.074 on the flight deck.

Across 2,996 timed poses in Node, computing strut travel, wheel transforms and contact shadows took 0.017 ms median and 0.043 ms at the 95th percentile. Updating the wing mesh under varying load, roll and spoiler input took 0.257 ms median and 0.584 ms at the 95th percentile. This synthetic run excludes rendering and audio.

### A380 slats and flaps

In Wing on a 900 × 460 final approach at 857 ft, the previous build submitted 200,472 triangles and the updated one 214,872, including shadows. Both used 58 draws. Slats at 855 ft used 47 draws and 165,301 triangles. A synthetic Node run over 2,996 poses varied wing load, spoiler, roll and slat position. Wing mesh updates took 0.180 ms median and 0.401 ms at the 95th percentile, excluding rendering. Chromium used software WebGL.

A 20-second stereo Web Audio replay at 44.1 kHz held the aircraft on 27R at idle and selected 1+F after one second. During the first part of extension, RMS near the wing rose from −31.4 to −29.1 dBFS. With the flaps stopped and the slats still running it rose from −31.5 to −30.0 dBFS. The final idle period was −31.7 dBFS in both recordings. The revised mix peaked at 0.189 full scale near the wing and 0.014 on the flight deck.

### A380 reversers

In Chromium at 900 × 460 the same panned Intake view during braking went from 87 draws and 282,311 triangles at 88 kt to 95 draws and 304,973 triangles at 86 kt. The extra eight draws include the two cascades and the two blocker rings with shadows. They disappear at stow. The new Reverse view at 109 kt used 96 draws and 306,063 triangles. The two sleeves share a single deforming door mesh. A Node run of 4,000 updates measured 0.113 ms median and 0.691 ms p95 in motion. Repeating an unchanged input cost under 0.001 ms median. These are CPU measurements during concurrent browser tests.

In 15-second, 44.1 kHz stereo Web Audio replays, the pilot selected reverse at 0.9 s and released it at 8.06 s. Between 5.8 and 7.9 s at the right inboard engine, 70–180 Hz RMS rose from −27.9 to −23.5 dBFS and 1.5–5 kHz dropped from −28.1 to −31.0 dBFS. Flight deck broadband RMS in that interval rose from −43.7 to −33.9 dBFS. The two revised recordings peaked at 0.461 and 0.081 full scale. These levels describe the digital mix.

### A380 fan audio

Four stereo Chromium Web Audio runs per revision used the same noise seed and 50 Hz simulation updates. On 27R the pilot selected 37% thrust at 1 s, full power at 3.64 s and idle at 12.8 s. The table uses 40 consecutive 100 ms windows from 8 to 12 s at full power. Variation is the 95th percentile minus the 5th percentile of the window RMS levels. Peak is the highest absolute sample in either channel over the entire 20 seconds.

| Observer | RMS before → after (dBFS) | Variation before → after (dB) | New peak |
| --- | --- | --- | --- |
| Ahead of engine 3 | −20.22 → −19.33 | 2.87 → 1.54 | 0.467 |
| Wing | −22.66 → −22.74 | 2.82 → 1.38 | 0.316 |
| Flight deck | −36.87 → −36.43 | 4.22 → 1.77 | 0.060 |
| Aft of engine 3 | −16.33 → −16.49 | 2.00 → 1.93 | 0.609 |

The new mix adds one filtered noise source per engine and shares the existing noise buffer. The four sets of harmonic coefficients are computed once. The standalone A380 build grew from 1,431,603 to 1,432,128 bytes.

### A380 wing inspection

Chromium with SwiftShader, 900 × 460, **Final 27R**, rain at night, 138 kt, FULL. Matched WebGL submissions against `e632ba8` include the shadow pass.

| Camera | Draws before and after | Triangles before | Triangles after |
| --- | ---: | ---: | ---: |
| Wing | 59 | 260,584 | 261,064 |
| Slats | 48 | 209,759 | 210,239 |
| Main deck window | 54 | 228,481 | 228,961 |
| Tail | 181 | 387,512 | 387,992 |

Four fittings add 240 triangles to the existing fairing. The shader adds per-pixel work on illuminated metal. No new shadow map or scene light. Counts do not measure physical device frame times.

### A380 exterior signal lights and daylight shadow check

Against `b7916ca`, the signal housings brought the 900 × 460 rainy Wing frame from 261,064 to 264,216 submitted triangles with the same 59 draws. Main deck went from 228,961 to 232,113 at 54 draws. Both include shadows. The signal batch grew from five to thirteen points. The simulator still uses a single 1536 × 1536 sun shadow map.

In matching daylight Intake captures at 855 ft, the rim had visible fine stripes. For each of 5,251 samples in an elliptical ring centred at (449, 197), compare brightness (R + 2G + B) / 4 to the mean of the four neighbours two pixels away. The mean absolute difference fell from 4.33 to 2.62 on an 8-bit scale. Disabling shadows temporarily for diagnosis measured 2.64. The released version retains shadows. This measures local contrast in a JPEG frame, not a temporal flicker rate.

### A380 gear sound comparison

Chromium OfflineAudioContext, 44.1 kHz stereo, 31 seconds, identical noise seed, manual Final 27R at 138 kt, gear commands at 1 and 16 s. Each comparison uses both channels before playback gain or encoding. The difference compares RMS from 0.15–0.9 s with the gear down to 14.5–15.8 s with it up. Other flight sounds remain in the mix.

| Listener | Down minus up before (dB) | Down minus up after (dB) | Peak sample after |
| --- | ---: | ---: | ---: |
| Gear | 0.18 | 1.21 | 0.638 |
| Cockpit | 0.29 | 1.43 | 0.102 |
| Nose gear | 0.52 | 4.31 | 0.539 |
| Main cabin over the body gear | 0.06 | 2.60 | 0.352 |

Three panners feed nine filtered noise bands in place of the single gear actuator, pump and lock loops. Short impacts reuse one 0.38 s mono buffer, about 65 KiB at 44.1 kHz. No external recordings are loaded.

### A380 hydraulic cylinders

Chromium with software WebGL, same Final 27R inputs, 900 × 460 Gear view, including shadow passes. Counts describe individual frames.

| Gear position | Earlier draws | New draws | Earlier triangles | New triangles |
|---|---:|---:|---:|---:|
| Down and locked | 70 | 70 | 221,642 | 221,642 |
| Opening | 70 | 72 | 221,642 | 228,234 |
| Retracting | 73 | 75 | 239,658 | 246,250 |
| Stowed | 50 | 50 | 173,698 | 173,698 |

All eight actuators share one 3,296-triangle mesh. The renderer skips it with the powered doors shut. The stationary aircraft in the shared world skips construction as well. The Gear bay camera uses the existing aircraft material for a soft inspection spot. These counts do not measure mobile GPU time.

### A380 spoiler drives

At 900 × 460 on Final 27R, the new Spoilers camera and a matching camera on the previous geometry both recorded 60 draws in Chromium. With the panels stowed, submitted triangles went from 227,700 to 227,772. With air brakes deployed the count rose to 240,700. Releasing the brakes returned it to 227,772. The counts include shadows. The maximum added cost here is about 5.7% more triangles with the panels open. Parked scenery aircraft skip the linkage geometry.

### A380 air brake sound

Chromium rendered four pairs of 13 s stereo approaches through the flight audio graph at 44.1 kHz. Each pair used the same noise seed, roll reversals and brake command. The table compares the overall RMS level during air braking (5.50–7.75 s) with the preceding level segment (4.55–4.90 s), before any listening gain or encoding.

| Listener | Earlier change, dB | New change, dB | New absolute sample peak |
|---|---:|---:|---:|
| Above the wings | +0.78 | +2.01 | 0.458 |
| Starboard spoiler camera | +1.09 | +2.52 | 0.569 |
| Flight deck | +0.71 | +1.02 | 0.055 |
| Main cabin | +1.07 | +2.38 | 0.140 |

With the controls centered, the difference between the earlier and new recordings was at most one 16-bit sample increment in the 0.35–0.95 s and 10–12 s windows. Two extra stereo panners and two additional filtered noise bands share the existing mono buffer.

### A380 moving surface uploads

Recorded WebGL 2 `bufferSubData` requests during Final 27R from the Spoilers camera at 568 × 320 in Chromium with SwiftShader. Each changed pose previously uploaded the positions and normals for 17,466 vertices. With both spoiler banks closed, the two requests now cover 8,298 vertices. This reduces the combined transfer for this mesh from 419,184 to 199,152 bytes per update (52.5%). Opening either bank restores the full transfer on the first frame.

The sampled frames used 59 draws each, with 224,604 triangles stowed and 237,532 deployed. These counts include shadows. The transfer measurement excludes initialization, unchanged poses and other meshes. Frame time on physical devices remains unmeasured.

### A380 Fowler panels

In Chromium with software WebGL at 900 × 460, manual Final 27R at 138 kt and full flap used 84 draw calls in Controls both before and after the rebuild. Submitted triangles including shadow work rose from 252,234 to 273,258 (+8.3%). Chase held at 182 calls and rose from 361,710 to 382,734 triangles. The matching close view with flaps stowed used 62 calls and went from 219,224 to 232,408 triangles. The draw counts compare the same poses against d04cd47. Device frame rates remain unmeasured.

### A380 flap sound

Only moving carriages and their 240 ms release tails use the additional four scheduled audio sources. Both wings reuse the engine noise buffer. In six 20-second Chromium renders at 44.1 kHz with stereo output, the largest absolute sample was 0.212 or less. The rendered cases covered the track view, the main and upper window seats, the pilot, an observer above the centreline and a camera change during travel. They exclude playback gain added for the comparison clips.

A dry-run subtraction using the identical idle engines isolated the high-lift sound. From 4.1 to 5.1 seconds, after the slats settled, main deck RMS changed from −49.5 to −47.3 dBFS, upper from −49.7 to −47.4 and pilot from −53.6 to −52.0. In the 10.1–10.6 and 18.6–19.5 second holds, residual RMS was below −125 dBFS at all three seats and at the tracks. The comparison uses identical engine settings and seeded noise.

### A380 wing update cost

Node 24.22.3, one thread in the cloud runner. The comparison rotated the order of the three builds and used 23 batches of 96 updates per case after six warmup batches. The table gives median thread CPU time per update in milliseconds. Wings were built once, without the wheel-well cut. Frame rendering and audio were excluded.

| Input while both wings bend | Before rebuild d04cd47 | Detailed tracks 76714fa | Packed attribute updates |
| --- | ---: | ---: | ---: |
| Retracted | 0.375 | 0.541 | 0.333 |
| Full extension | 0.569 | 1.061 | 0.626 |
| Flaps and roll moving together | 1.019 | 1.536 | 0.880 |

Full extension took 41% less time than the initial detailed implementation. It remains about 0.06 ms above the former simpler wing at this setting. The denser wing still submits additional triangles. These measurements cannot predict overall device frame rates.

### A380 ailerons and roll spoilers

The 26 fittings, recessed spar lips and hinged control surfaces added 12,672 submitted triangles including shadow passes in each of four matching 900 × 460 Controls views. On Final 27R at 138 kt with full flap and centred input, 51bb433 used 273,258 triangles and this change used 285,930 (+4.6%). The draw calls held at 84. After 0.9 seconds of right stick both builds used 76 calls. The centre roll history adds 288 bytes of floating point samples per aircraft.

The Ailerons view was also used for a seeded eight-second stereo comparison at 44.1 kHz. A fine right roll command (0.34) from 0.7 to 3.5 seconds gave −23.43 dBFS RMS before and −24.01 after in the 1.2–3.4 s interval. Subtracting a matching run with spoiler assistance disabled gave −31.25 and −36.99 dBFS, about 5.7 dB less in that difference signal. The corresponding full-stick comparison at 5.6–6.5 s gave −25.97 and −26.51 dBFS. Subtraction includes any secondary changes in wing bend and mix dynamics. The levels are from the simulator before playback gain.

Repeating the 23-batch wing CPU comparison after the hinge work gave median times of 0.458 ms clean, 0.740 ms full and 1.108 ms for simultaneous flap and roll changes. The detailed wing before packed attribute access measured 0.542, 0.998 and 1.205 ms respectively in the same run. Batch times varied, with clean and full 95th percentiles of 3.13 and 2.13 ms for the new wing. The extra geometry still needs a hardware frame-time check.

### A380 engine stereo comparison

Chromium rendered eight matched pairs at 44.1 kHz from revision `138dbb0` and this engine change. A fixed random seed, 40 simulation updates per second, equal gains and two-channel RMS were used. The start command and fuel cut were at 0.8 s in their respective runs. Values below are dBFS before any playback boost.

| View and interval | Earlier | Revised |
| --- | ---: | ---: |
| Engine 3 starting, 9 to 11 s | −40.00 | −38.43 |
| Engine 3 after starter release, 12 to 14 s | −45.85 | −40.27 |
| Intake at takeoff thrust, 6.6 to 7.9 s | −19.29 | −20.62 |
| Behind engine 3 at the same thrust | −16.37 | −15.40 |
| Upper deck window at the same thrust | −31.30 | −35.57 |
| Cockpit at the same thrust | −36.39 | −39.43 |
| Intake before shutdown, 0.3 to 0.75 s | −35.93 | −33.84 |
| Intake during coast, 6 to 8 s | −37.96 | −39.18 |

The remaining two comparisons were final approach and the four-engine start sequence. The highest absolute sample among all eight revised runs was 0.850 of full scale. These levels describe the game mix. They do not establish how closely it matches a real A380.

Seven alternating runs per build, after a warmup, rendered 15 s of takeoff thrust and rollback in median wall times of 1.906 s before and 1.995 s after (+4.6%). The earlier prototype with per-band resampling cost 28.5% more in its own paired run. The revised graph staggers loop lengths and skips duplicate AudioParam targets. These offline measurements include suspension callbacks, simulation steps and automation. Host timing was variable, from 1.65 to 2.70 s across the final pairs. No physical-device frame or audio deadline measurement was made.

### A380 fan geometry

Chromium with SwiftShader, matching 900 × 460 touch captures and shadow passes included. Counts compare the original fan with the new model. All four engines share each set of rotor buffers.

| View | Draws in both | Original triangles | Revised triangles |
| --- | ---: | ---: | ---: |
| Intake before start | 133 | 384,244 | 398,324 |
| Intake with No. 3 at idle | 133 | 384,244 | 391,796 |
| Intake at takeoff power | 71 | 292,402 | 290,162 |
| Engines at 28 kt | 78 | 278,672 | 275,984 |

The full blade and spinner assembly adds 3.7% to the cold close-up. Once all four fans are spinning the cheaper integrated surface takes over. These are geometry counts, not mobile GPU frame times.

### A380 moving wing in cruise

Across 894 level samples 0.1 s apart over Bay waterfront, the standard deviation of starboard tip height relative to the wing root changed from 1.2 mm in either condition to 25.6 mm in clear air and 114.6 mm in rain. This motion costs CPU time where a previously static pose could skip updates. For flush, unlinked moving panels the solver can now apply local bend directly. Across 82 poses all 25,612,536 sampled position and normal values matched the general solver.

On the cloud CPU, 27 alternating pairs of 24 updates at 40 Hz gave median thread times of 0.744 to 0.373 ms in clear weather and 0.611 to 0.341 ms in rain with that optimization. This measures circuit and surface updates only. The 900 × 460 rainy Ailerons capture during relief used 35 draws. Browser emulation does not establish physical device frame rates.

### A380 nacelles and parked model

Matched 900 × 460 Chromium views during pushback dropped from 387,402 to 385,178 triangles in Engines at 136 calls and from 398,324 to 396,656 in Intake at 133 calls. A 768 × 864 RGBA texture shared across all four engines costs about 3.38 MiB including mipmaps. Mesh paint replaces the former decal strips. The Wing shot before reframing used 75 calls and 254,436 triangles, down from 256,104 at the same call count.

A 900 × 490 isolated rendering of the whole B3 assembly compared with 2f9d7db dropped from 36 calls and 135,921 triangles to 10 calls and 134,809 triangles. The earlier attempt to merge plain and fan geometry logged an incompatible attribute error and fell back to separate meshes. In a tight intake view, grouping draws more triangles by including distant engines that were individually culled. The same close shot changed from 20 calls and 98,701 triangles to 6 calls and 131,521 triangles. These measurements exclude terminal scenery.

The final wider landscape camera includes more of the ground. The 568 × 320 Wing view over the waterfront went from 74 calls and 253,056 triangles to 75 and 254,436. The wider 900 × 460 capture went from 75 calls and 254,436 triangles to 81 and 272,238. Both portrait phone captures retained 74 calls and 253,056 triangles.

### A380 flyby

At 900 × 460 in Chromium, the 195 kt waterfront pass used 48 draws and 196,324 triangles on approach, 112 and 320,286 broadside, then 52 and 224,642 going away. The flare used 86 and 281,808. In rain at night the manual final used 75 draws and 293,554 triangles abeam at 320 × 480. These are WebGL submissions from emulated viewports. The video samples 25 frames per simulated second offline and does not measure device frame rate.

Three paired eight-second stereo renders in Chromium used a 44.1 kHz sample rate and 40 updates per simulated second. Both versions used the same pass, engine commands and noise seed. The baseline set acoustic source velocity to zero. At 0.5 s over the waterfront, the strongest right-channel component between 450 and 1,030 Hz moved from 681 to 955 Hz in a 400 ms Hann window. The right channel led by 6.3 dB RMS in the first second. The left led by 14.8 dB in the last. The largest absolute samples before playback gain were 0.305 on the runway, 0.298 climbing and 0.185 over the bay. These measurements describe the synthesis.

### A380 stabilizer

At a fixed 900 × 460 framing on 27R, the initial Elevators camera in Chromium SwiftShader submitted 107 calls and 326,488 triangles across render passes on the previous tail. The new fixed and hinged geometry at the same pose submitted 107 and 336,284 (+3.0%). The wider gameplay framing submitted 110 and 344,468. Guided climb in this view used 84 and 311,486, flare used 109 and 344,424. The horizontal surfaces now share the fin batch and update position and normal ranges only on trim or pitch movement. These counts measure submitted work in browser emulation, not device frame rate.

### A380 auxiliary power

At the same B3 opening pose (900 × 460, Chromium SwiftShader) the earlier model submitted 125 draw calls and 354,046 triangles. The revised tail submitted 127 and 363,286 (+2.6% triangles across passes). The flap adds one mesh plus its shadow. The static aircraft batches the closed door into the belly. The 900 × 460 APU inspection view stayed at 96 calls and 315,858 triangles through opening. Sound sources are created on demand and stopped once the shafts and door are at rest.

At the tail camera, eight seconds at steady unloaded power measured −36.55 dBFS RMS. The 19-second staggered engine start measured −35.39 dBFS with the auxiliary sources suppressed and −31.86 dBFS with them active, peak 0.204 full scale. Both mixes used the same 44.1 kHz stereo Chromium OfflineAudioContext, listener, seed and master gain. This measures the synthetic mix, not real aircraft sound pressure.

### A380 wing seat and ground contact

On a dry manual approach with the actuators neutral, the new seat submitted 63 calls and 315,742 triangles at 900 × 460, equal to the trial camera before ground loads. Holding right roll at 320 × 480 submitted 54 calls and 271,332 triangles. Both readings include the interior and world passes in software WebGL. The forward and rear positions reuse one upper cabin. The ground model has no new meshes and skips wheel surveys in sustained flight.

Sampling the same dry circuit every 20 ms gave a maximum change at the starboard tip of 1.05 cm on pushback, 0.81 cm on takeoff roll and 5.51 cm at first contact. The sampled speed, height and pitch traces were unchanged. Ten seconds of stereo cabin pushback went from −57.1 to −53.0 dBFS RMS with the joint impulses.

### A380 fin and moving surfaces

At full right pedal on 27R in the 900 × 460 Tail view, Chromium software WebGL submitted 400,838 triangles across 174 calls, up from 398,766 across 174. The isolated B3 stand viewed from the rear quarter remained at ten calls and six textures, with 145,363 triangles versus 144,327. Rudder motion now updates its part of the tail buffer independently. A gust no longer uploads the rudders with the wing, and pedal movement alone no longer deforms the wing buffers.

### A380 cabin audio

Matched 44.1 kHz stereo Chromium renders used the same noise seed and 40 Hz simulation updates. At the forward upper window over the waterfront, RMS changed from −34.23 to −37.24 dBFS. Comparing the middle five seconds by frequency band, 500–4,000 Hz fell 6.7 dB and 25–165 Hz rose 0.5 dB. The same six seconds measured −36.44 dBFS on the main deck, −34.79 at the aft window and −38.71 on the flight deck. During the first engine start, the second immediately before the command averaged −47.0 dBFS. Two seconds into motoring the level was −54.3 dBFS. The highest sample in seven new recordings was 0.1712 full scale.

Six seconds of stereo upper-deck audio rendered offline in a median of 486 ms versus 551 ms before the cabin change. This compares five alternating render pairs after warm-up with 40 updates per simulated second. With the flight state held constant, nine pairs gave 414 ms versus 507 ms. Timing varies with host load and includes browser scheduling. These are desktop offline measurements and do not establish real-time mobile capacity.

At B3, the initial cabin build ran 78 sources outdoors and 96 inside. Starting broadband layers only when audible brought those counts down to 21 outside and 38 on either deck, in the cockpit and by the wing. In the 13-second manual gear and brake recording, two reversals of gear travel and two spoiler commands reached 0.895 peak without clipping.

### A380 Flyby propagation

At 44.1 kHz stereo with 40 simulation updates per second, the loudest spectral peak between 215 and 1,190 Hz in a 250 ms window centred at 2.25 s in the parked run-up moved from 475 to 387 Hz. The accelerating pass reached 0.301 peak and −28.84 dBFS RMS. During its first second the approaching aircraft favoured the right channel by 17.6 dB, up from 12.8 dB. Across eight seconds the attached engine view differed from the previous recording by at most one 16-bit step.

A Node run of 46,200 flight steps at 60 Hz took a median of 110 ms before and 104 ms after across eleven timed runs per build. The spread was larger than the difference. The engine history uses fixed storage, with no additional audio buffers or delay nodes. Body wind and buffet share one additional stereo panner.

### A380 wing flex

In Chromium, ten batches of 400 changing wing poses measured the CPU time to update the geometry. With the clean wing the median rose from 0.24 to 0.37 ms. At 80% extension with air brakes out it fell from 0.77 to 0.45 ms. The first version of the revised motion took 0.98 ms in that extended pose. Caching each panel’s angle, local height and normal removed repeated actuator calculations. These measurements exclude GPU work.

The parked B3 aircraft and bridges from the same rear quarter used ten draws and six textures before and after. The triangle count grew from 145,363 to 147,515 for both fences, lamps and the eight moving discharge wicks per wing. The two moving wing meshes still share the airframe material.

### A380 wheel effects

Matched 139 kt Chromium Flyby frames at 900 × 460 in daylight went from 95 draws and 337,062 triangles to 96 and 337,162. In night rain at 568 × 320 the count went from 97 draws and 375,724 triangles to 98 and 375,848. The 128 × 128 mist map and 208 slots cover both effects. An inactive batch submits no draw. At 60 Hz the median process CPU time for 46,200 guided steps was 102 ms before and 112 ms after across eleven Node trials. That includes the wheel sound history. It excludes rendering.

In two 8 s stereo renders at 44.1 kHz the dry Flyby reached 0.190 peak and the wet Flyby 0.210. Relative to the previous recordings, average spectral power in the dry spin-up band (890–1,550 Hz, 2.98–3.45 s) rose 1.7 dB. The wet hiss band (2–5 kHz, 5.6–7.6 s) rose 2.8 dB. Both comparisons use the same noise seed and Hann window. These are changes to the mix, not calibrated aircraft sound levels.

### A380 forward lights

Matched 900 × 460 night rain captures in Chromium retained 77 draws from Nose gear at rest and 87 from Front. The landing fixtures, taxi lamps and larger nose cluster added 2,104 submitted triangles in both views. The pavement shader shares its coordinates and wet response with the 738. The scene still uses one spotlight for forward spill.

On the original nose door, 58.8% of a 33 × 32 pixel patch beginning at (434, 88) exceeded 250 in 8-bit grayscale. The new image measured 0% there. In the paired cockpit images, median grayscale in a 96 × 34 patch of runway beginning at (404, 198) rose from 8 to 78. These are screenshot measurements from software rendering. They do not measure real illuminance.

### A380 bend and twist

At 900 × 460 in Chromium software WebGL the aft window stayed at 63 draws before and after a right roll. The longer fairing and wheel-well cuts added 340 submitted triangles to the original 323,794 at rest on final and 336,722 during the roll. A Node benchmark of two wing batches, median of seven sets of 380 updates after warmup, moved from 0.32 to 0.48 ms in clean flex and 0.55 to 0.73 ms during full flap roll. The extra local coordinates cost about 658 KiB over 56,124 vertices. These are CPU updates, excluding GPU upload or drawing.

### A380 run-up sound

A 44.1 kHz stereo Chromium OfflineAudioContext render updated the simulation and mix at 25 Hz with seed 888. For each engine, measure energy within 1.5 Hz of orders four through twelve of the LP shaft from 7.2 to 8.4 s with a Hann window. Compare mean power per bin with bins in 170–555 Hz at least 4.5 Hz from the orders. On the main deck the contrast rose from 3.1 to 11.4 dB. On the upper deck it rose from 3.1 to 10.8 dB. At the aft wing seat on an airborne approach it changed from 1.5 to 1.8 dB. Full 12-second main-deck RMS rose by 1.5 dB. The highest absolute unencoded sample in the four revised renders was 0.376 on the outside wing camera. The listening copies use the same +6 dB gain. These values describe the digital signal, independent of speaker volume.

### A380 approach condensation

Matched daytime rain on Final 27R in Chromium software WebGL, Chase at 900 × 460 and 837 ft. Adding the four trails took the frame from 185 draws and 454,262 submitted triangles to 186 draws and 454,472 triangles. During a right bank the extra draw used 180 triangles. The strips are bounded by 46 samples each and share a 64 × 1 opacity texture. Clear air skips the draw once the wake expires. These are submission counts, without a physical-device frame-rate measurement.

### Engine strake condensation

At 138 kt and 841 ft on wet Final 27R, the 900 × 460 Wing view in Chromium went from 321,148 to 321,372 submitted triangles. Both captures used 61 draws. The four streams share the existing wake mesh. Each has 29 sample positions and uses at most 56 triangles. In clear weather the paths stay idle.

### A380 wet glass

Matched 900 × 460 daytime rain captures in Chromium software WebGL on Final 27R. At 849 ft the flight deck went from 155 draws and 249,130 submitted triangles to 154 and 250,078. At 854 ft the pilot view went from 133 and 241,968 to 132 and 242,964. Outside at 844 ft the close nose went from 68 and 313,854 to 69 and 314,838. These are scene counts at matched poses, with no device frame rate inferred.

Eight seconds of stereo Web Audio at 44.1 kHz, identical inputs and noise seed, measured before encoding. The rain approach changed from −40.10 to −39.07 dBFS RMS and the parked sequence from −46.20 to −44.82. The dry approach stayed at −40.37. Peak sample magnitude on the wet approach was 0.0712 or less. Both linked listening examples add 14 dB.

### Fan sound on final

Two eight-second 44.1 kHz stereo renders per position, at 138 kt in rain with the same thrust and noise seed. Wing RMS changed from −28.07 to −28.43 dBFS and the close front estimate from −26.85 to −27.27 dBFS. The 12-second wing run-up peaked at 0.376. The change reuses the existing oscillators and filters.

To isolate the pulse, average the channels and apply a fourth-order Butterworth bandpass of 552–648 Hz. Discard the first and last half second, take RMS in consecutive 10 ms windows and measure the amplitude of each sinusoidal component relative to mean RMS. The wing recording’s 2.125 Hz component fell from 72.3% to 3.8%. Searching 0.5–10 Hz in 0.0125 Hz increments, the strongest remaining component was 8.8%. In front, the maximum fell from 77.5% to 8.4%. Percentages refer to modulation within the fan band. The downloadable examples apply the same 8 dB gain to all four recordings.

### A380 engine supports

At 900 × 460 the same reverse camera at idle took 78 draws before and after, with 317,011 → 319,587 triangles. Main deck on final took 54 draws and 245,689 → 247,897 triangles. Upper deck took 58 draws and 265,893 → 268,101 triangles. The atlas grows from 768 × 864 to 768 × 1024 (+480 KiB RGBA before mipmaps). Chromium software WebGL counts, with no physical-device frame rate inferred.

### A380 intake across two changes

Against b86bd1e, including the new support geometry, 900 × 460 engine 3 idle changed from 417,556 to 418,020 triangles at 135 draws. On final the intake used 263,782 → 264,246 triangles with 58 draws. Pausing at full thrust restored 16,320 triangles of individual blades across the four engines. Resuming returned to 264,246. Fan coordinates use eight bytes per vertex including the blade flag and sweep.

### A380 touchdown audio

Five additional single-precision values per wheel sample cost 4,160 bytes across 208 history entries, before array overhead. The first strike creates one shared 0.48 s mono buffer (84,672 bytes at 44.1 kHz). One-shot sources disconnect after decay. With identical simulated pilot inputs, the 40–200 Hz band in the 250 ms after the first main-deck thump rose from −28.0 to −19.0 dBFS in the firmer run and from −32.0 to −22.9 dBFS with flare. These are Hann-windowed stereo energy measurements from Chromium OfflineAudioContext.

### A380 full-power audio and intake motion

Each running engine adds one filtered noise voice sharing the existing source buffer. At zero speed it releases the nodes. Across seconds 5–8 of the same full-thrust run, the 1.6–3.6 kHz band behind the engine rose from −31.3 to −27.5 dBFS. Integrated level moved from −16.0 to −15.7 dBFS. In front, integrated level was −17.1 dBFS both times. Peak absolute sample behind the engine was 0.850 on a 1.0 scale. These use 44.1 kHz stereo OfflineAudioContext renders before encoding.

Over 72 consecutive 768 × 432 software frames in rain, the 95th percentile absolute change in fan-face luma was 1 level out of 255. This measured a 45–78 px annulus around the hub in the fixed Intake view, excluding the moving spiral. The sample covers that camera and power change only.

### A380 moving skins

At 900 × 460 in Chromium software WebGL, the flush Spoilers view went from 285,106 to 285,298 triangles at 80 calls. At full lift dump it went from 330,264 to 339,448 triangles at 87 calls. The atlas adds about 3 MiB with mipmaps per visible aircraft material. The static stand keeps a separate wing batch. The active aircraft skips the hidden fittings when closed.

### A380 hydraulic audio

Six noise filters at most, sharing the existing noise buffer. They wind down on hold. The two wings share a 190 ms contact buffer created on demand. In 44.1 kHz stereo Chromium renders at idle, with the right roll input held from 1.00 to 2.52 s, the 125–300 Hz band over 1.00–1.80 s changed from −35.90 to −33.19 dBFS. From 2.14 to 2.48 s it was −34.30 dBFS in both renders. The peak absolute sample for the new full idle comparison was 0.216.

### A380 fan spectrum and wing motion

At 21% N1 the 24 blades pass at 243.6 Hz, placing the second harmonic at 487.2 Hz. In the Spoilers camera the energy within 2 Hz of that frequency increased from −49.81 to −38.76 dBFS over seconds 5.7–7.7 at idle. The overall mix moved from −28.80 to −28.48 dBFS. The highest absolute sample in the full-power climb comparison was 0.836 at the engine outlet. Each outlet adds one oscillator and one gain node.

### A380 night inspection and wing animation

With lift dump at 134 kt in rain at night, the median brightness of a 516 × 152 px area across the exposed mechanisms rose from 26 to 68 on a 0–255 scale. Both 900 × 460 Chromium frames used 91 draws and 382,214 triangles. During 75 frames of flap deployment the pixels in a fixed 99 × 55 px upper skin sample stayed identical. The flap sample moved by a mean 104 levels between the first and last frame.

In a separate Node 24 CPU comparison against 390660b, animating full flaps, flex and alternating roll took 0.80 ms per update versus 0.70 ms previously. These are medians of 24 batches of 40 updates after two warmup batches. This measures the wing pose alone and excludes rendering, the world and device performance.

### A380 lower wing detail

In the same 900 × 460 Chromium inspection at Flaps 2, the underside took 63 draws both times. Visible triangles changed from 303,060 to 304,340 (+0.42%). The wing atlas grew from 768 × 768 to 768 × 960, adding 576 KiB per uncompressed RGBA8 base level. The extra rows hold the entire fairing finish. It uses the existing material and no new transparent layers.

A triangle sweep of the exposed linkages, flaps and fore and aft covers at 21 settings and two wing loads found intersections in 504 of 4,796 comparisons on 7bb2be0. The revised shape had zero in the same sweep. Each comparison tests a group of triangles, so multiple crossings within one group count once.

### A380 wing gear

At 900 × 460 in Chromium with SwiftShader, the same runway Gear view went from 360,476 to 363,660 submitted triangles at 102 draws. On manual final at 854 ft the same view went from 281,236 to 284,420 at 72 draws. The 768 × 1152 wing atlas adds one 192 px strip (576 KiB at RGBA8 before mipmaps). The parked B3 model retains both door faces in the existing merged wing batch. Closed and parked wings skip the concealed inner linkage with the other five.

### A380 gear audio

Sixteen-second seeded stereo renders at 44.1 kHz, repeating the same manual 27R gear command, measured −19.99 to −20.01 dBFS RMS under the wing at the inspection position and −33.52 to −33.36 dBFS at the upper deck seat. In the open-bay interval from 6.9 to 10.8 seconds, 45–120 Hz energy increased by 1.70 dB in the exterior recording. The largest absolute sample in six new scenarios was 0.847. The compressor and final output curve are unchanged. Five panners replace three. The additional cavity filters run only while a door opens into the airflow, with a short decay after closing.

### A380 slats

Through 21 settings at 0 and 3.8 m tip rise on both sides, tested 1,008 rail and 504 slat skin positions against the fixed nose and adjoining skin. Before the change all 1,008 rail positions crossed solid faces. Afterward none of the 1,512 comparisons found an intersection. This sweep keeps the hardware in the batch at zero extension for inspection.

In the 900 × 460 Slats view, runway triangles increased from 285,934 to 297,534 at Flaps 2 and 278,094 to 281,982 at Flaps 0 compared with 9313c1b. Both include the intervening gear work. All four captured frames used 63 draws. Packing the slat finish into the door strip kept the texture at 768 × 1152. The stowed draw range omits the racks, which parked scenery also skips at construction.

### A380 leading-edge sound

The slats share one panner per wing for wind and one for the mechanism. Each moving wing adds one shaft oscillator and one filtered noise source. Both ramp out when motion ceases. The two wind bands run only with an open slot and airflow.

In a 19 s stereo Web Audio recording of a runway 1+F command at 44.1 kHz, the Slats camera changed from −28.37 to −27.31 dBFS RMS and the upper deck from −40.39 to −39.46 dBFS. During seconds 10–15 the right channel in the 550–590 Hz band went from −45.7 to −32.1 dBFS. Once the slats stopped, that band returned to −47.1 dBFS in both versions. The largest absolute sample across six new slat cases was 0.663.

### A380 droop seals

At Flaps 2 the 900 × 460 close-up went from 283,795 to 283,523 triangles at 63 draws. The moving mesh grows by 352 vertices. Removing buried walls saves 584 fixed triangles for 448 additional moving triangles per model. The runway view also includes the parked aircraft.

In a Node 24 comparison against 83ec4b0, median main-thread CPU time per wing update was 0.465 → 0.432 ms clean, 0.500 → 0.513 ms extended and 0.916 → 1.047 ms with the high-lift devices moving. Each median uses seven alternating 240-step samples after warmup, with continuously changing bend on both wings. Some batches had timing outliers. These are isolated update costs, excluding rendering, other physics and audio.

### A380 bogie steering

Against 7bc4010, an isolated gear assembly with the untextured test wheels used 12 mesh draws both times. The assembly rose from 34,792 to 39,948 submitted triangles and from 282,132 to 607,788 bytes of geometry attributes and indices. Median CPU time over seven warmed runs of 450 updates including contact physics was 10 to 68 µs while steering, 7 to 8 µs taxiing straight and 12 to 13 µs retracting. The production Gear bay view also changes framing. At 900 × 460, full right steering went from 178 draws and 452,579 triangles to 182 and 470,993 in Chromium software WebGL. These are submission counts and CPU timings, without physical device FPS data.

### Body leg pin and brace

One shared mesh updates both pairs of dragstays only when the fold angle changes. In the same 900 × 460 close inspection of the extended gear, Chromium recorded 54 submissions and 283,279 triangles including shadows, up from 52 and 277,255 at 572014c. The isolated untextured gear model uses 13 meshes, 43,044 triangles and 731,628 bytes of geometry attributes and indices. Median CPU time for a retraction step including ground contact was 18 µs over seven warmed sets of 450 steps.

### Body door fold

In 568 × 320 Chromium touch emulation during night rain, the revised doors added 6,160 submitted triangles including shadow passes. Compared with 5104fde, the right turn stayed at 185 draws, gear stowed at 44 and braking with reverse at 189. Braking submitted 531,093 triangles. The two moving jacks share the existing door batch. These counts come from software WebGL. Physical phone frame time remains unmeasured.

For the same 16 second gear selection, Web Audio stereo renders at 44.1 kHz measured −19.59 to −19.50 dBFS RMS outside and −33.31 to −33.23 upstairs. Peak absolute sample across the four new renders, including reversals and a moving listener, was 0.875. These are signal measurements at a fixed mix gain.

### A380 aileron bearings and drives

At 900 × 460 in Chromium software WebGL, the Ailerons camera retained 84 submissions during a full right input on runway 27R. Triangles including shadows went from 350,487 at 307c92f to 354,647. The opposite roll on final stayed at 74 submissions, moving from 349,815 to 353,975 triangles. The service markings reuse the wing texture. Idle pump oscillators and filter sources stop after their release.

Eight-second stereo Web Audio comparisons used the same engine state, inputs and deterministic noise at 44.1 kHz. At the runway wingtip, RMS changed from −30.35 to −29.33 dBFS. In the approach wing view it changed from −23.66 to −23.55 dBFS. The new upper-deck mix measured −33.34 dBFS. The largest absolute sample among the four new comparisons was 0.375. These are emulator measurements.

### A380 flap surface finish

Sharing vertices across the upper skin reduced the moving wing batch from 46,696 to 45,674 vertices in flight and from 21,620 to 20,598 in the parked build. Geometry buffer attributes and indices fell by 44,968 bytes per assembly. Triangle counts stayed at 35,738 and 17,002 respectively. A dedicated 768 × 192 strip adds 576 KiB to the base RGBA8 wing texture, roughly 768 KiB with mipmaps. No extra texture binding is needed.

At 900 × 460 in software WebGL, the runway Wing seat view stayed at 71 submissions and 353,274 triangles. Flap tracks on final stayed at 53 and 282,096. In seven warmed runs of 180 updates through the stroke with flex, median thread CPU time was 2.01 ms before and 1.75 ms after. Individual runs varied from 1.66 to 3.06 ms. This excludes GPU rendering.

### A380 Controls camera

At 568 × 320, matched daytime runway captures in Chromium software WebGL changed from 94 draw calls and 371,604 triangles to 89 and 351,706. At 320 × 480 the same view went from 180 and 449,260 to 184 and 447,660. On a right roll at 830 ft the 568 × 320 view included more scenery, moving from 75 and 351,146 to 89 and 388,010. The opposite input at 788 ft stayed at 89 submissions and went from 387,742 to 380,514 triangles. These are whole frames including shadows. The inspection light reuses a material pass and the model geometry is unchanged from 29fcd02.

### A380 flap drive and fairings

At 900 × 460 on 27R, the same low Flap tracks view at FULL retained 64 draw calls and went from 301,873 to 309,917 submitted triangles including shadows. Wing seat stayed at 71 calls and went from 353,274 to 362,542. The new Flap drive camera at FULL used 65 calls and 322,599 triangles. These are instrumented Chromium software WebGL frames.

Against ac25bb7, moving wing geometry grew from 45,674 to 48,271 vertices excluding the inspection fittings. The fixed wing grew from 24,938 to 27,350. A Node benchmark with both flex and flap travel changing every step rose from 1.69 to 2.32 ms of thread CPU per update (median of seven warmed 180-step runs). Host timing varied. This is an isolated cost, separate from GPU work and device frame rate. The extra inspection batch stays out of normal animation and rendering.

### A380 ramp animation and flap sound

A wing with zero bend and twist now copies the hinged geometry directly. Against de44c70, a sweep on the unloaded wing went from 2.20 to 1.51 ms per step in a Node thread CPU benchmark (median of seven warmed 180-step runs). Host timing varied considerably. This shortcut applies only when the wing is unloaded. The moving and fixed geometry counts stayed the same.

In matching 13-second stereo Web Audio renders at 44.1 kHz, RMS from ac25bb7 to this mix changed from −25.25 to −25.48 dBFS at the mechanism and −40.02 to −40.08 dBFS on the upper deck. Approach levels changed from −19.28 to −19.16 dBFS outside and −33.46 to −33.32 inside. Peak sample magnitude stayed below 0.66 in all four revised takes. The held portion at 11–12 seconds stayed within 0.01 dB of the earlier aircraft in each case.

### A380 intake at static thrust

Matched stereo Web Audio captures used a 44.1 kHz context, 25 control samples per second and a fixed random seed. Apply full thrust at 1 second with the brakes set and pull it back at 10.68 seconds. Over seconds 7–10, the four indicated fan speeds settled around 93.00, 92.57, 92.14 and 91.70 percent.

| Listener | 271b218 RMS | Revised RMS |
| --- | ---: | ---: |
| Engines | −20.72 dBFS | −21.40 dBFS |
| Intake | −17.14 dBFS | −17.84 dBFS |
| Upper deck | −31.10 dBFS | −31.12 dBFS |
| Behind fan | −15.71 dBFS | −15.88 dBFS |

Using a Hann window over the same three seconds, integrate the two channels within 1 Hz of orders 1–24 of each fan, counting overlapping bins once. In the 38–1,130 Hz band the fraction of intake energy in those bins fell from 90.17% to 52.47%. Peak absolute sample magnitude across the four revised 17-second takes was 0.838 or less. These numbers compare game mixes. They do not estimate real engine sound pressure.

At 900 × 460 the first revised gate capture kept 99 calls and added 480 triangles including shadow passes. After opening up the camera to clear the HUD, the stopped inlet went from 99 calls and 397,208 triangles on 271b218 to 101 and 403,976. The static full-thrust view went from 75 calls and 363,982 triangles to 77 and 367,486. These counts include the surrounding world in Chromium software WebGL.

### A380 aft fairing profiles

The moving wing batch grew from 48,271 to 49,643 vertices and from 38,970 to 40,582 triangles. Its attribute and index arrays grew by 70,040 bytes. The fairings reuse the wing material, atlas and draw call. The parked aircraft has the same 1,612 additional triangles. At 900 × 460, looking through the same window with flaps up took 71 calls in both versions and 343,382 versus 346,606 triangles, including shadows.

An alternating Node benchmark with an oscillating wingtip around 1.85 m and 180 steps of flap travel measured median thread CPU time of 3.41 ms before and 3.08 ms after, across seven warmed runs. Individual runs spanned 1.55–6.40 ms during concurrent software rendering. This does not establish a speed improvement or a device frame rate.

The geometry sweep used 121 positions from clean to full flap. It checked 32,682 selected pairs of parts near the supports without flex. A second sweep tested the posed outer cover triangles against the flap undersides at −0.35, 0, 1.85 and 3.1 m tip displacement on all ten covers. None of the 4,840 comparisons detected an intersection. These are selected contact checks at discrete poses.

On the revised 568 × 320 Wing seat approach at 839 ft and 138 kt the whole scene took 60 calls and 344,996 triangles, compared with 63 calls and 359,990 before the framing change. At 320 × 480 and 849 ft, both frames used 56 calls. Triangle count rose from 309,722 to 312,946. The moving aircraft and its shadow are both included. Both checks used Chromium software WebGL.

### A380 upper wing condensation

The production build passed 104 flight tests. In paired Chromium software WebGL captures at 900 × 460 in rain, Controls on 27R final moved from 90 draws and 407,258 triangles to 91 and 407,810. Wing seat changed from 65 and 400,542 to 66 and 401,104. With the spoilers up after landing both versions submitted 95 draws and 442,084 triangles. The one cloud batch allocates on demand and uses one 64 × 64 procedural texture.

Night rain touch checks covered both stick directions and control hit targets at 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768. These are emulated viewports. Readback and controlled stepping do not establish device frame rates.

### A380 powered reverse

Paired 14 s stereo Web Audio renders in Chromium at 44.1 kHz used the same noise seed, 25 updates per second, a 138 kt wet approach, idle at 2.6 s and reverse selection at 5.24 s. Comparing 5.35–6.85 s against 11–13.65 s isolates sleeve opening at low power and established reverse. Stereo RMS change at the wing window went from −0.9 to +4.8 dB, in the aisle from −0.9 to +5.6 dB, and outside aft of the wing from +0.8 to +5.2 dB. The new exterior peak was −2.0 dBFS. The window peak remained −7.5 dBFS.

In separate flap reversal and gear extension recordings the window measured 3.3 dB above the aisle during 5.35–6.85 s, up from 0.8 dB. Timings and levels use the uncompressed files before review encoding. These are relative measures of the simulated mix.

### A380 tip response

In two paired Node runs of 1,800 manual final steps per version, each step included physics and posing the wing meshes with alternating roll. Median CPU time changed from 1.79 to 1.87 ms and 1.73 to 2.02 ms. The respective 95th percentiles changed from 4.85 to 5.41 ms and 5.57 to 6.73 ms. These timings vary with host load and exclude drawing. Both versions retained 27,350 vertices in the fixed wing batch.

At 900 × 460 the rendered reversal sample held at 77 draws and 404,967 triangles. The wing seat sample after spoiler deployment held at 78 draws and 432,722 triangles. The comparison used software WebGL with fixed flight inputs.

### A380 reverser drives and spray

At 900 × 460 in daytime rain, paired 114 kt Chase captures stayed at 193 draws. Triangles rose from 541,984 to 548,736 with both reversers deployed. The 113 kt Engines view held at 94 draws and grew from 427,226 to 432,348 triangles. Both versions used 185 draws and 529,292 triangles before reverse selection. The 100 kt Chase view after stow used 178 draws in both. These are WebGL counts in Chromium with software rendering. They exclude the cost of alpha blending on device GPUs.

### A380 moving flap sound and rain film

Compared four pairs of 12 s stereo Web Audio recordings at 44.1 kHz, with the same seed and 25 control updates per second. Across the full clip, stereo RMS changed by +0.48 dB at Ailerons, +0.35 dB in the window seat, +0.63 dB near the exposed flap and +0.28 dB at the distant microphone. In the 2.65–3.12 s reversal sample the Ailerons right channel gained 2.4 dB in the 140–285 Hz band. The largest new peak was 0.512 of digital full scale beside the flap. The uncompressed levels describe this mix and these inputs only.

The wet surface adds a 64 × 32 single-channel texture with mipmaps and uses the wing’s existing draw. At 900 × 460 in daytime rain the Slats view retained 53 draws and 316,648 triangles and the wing seat retained 66 draws and 401,104 triangles. These counts do not measure the additional fragment work.

Vite reported a combined 457.31 kB gzip for the twelve JavaScript files referenced directly by the A380 page after adding the moving sound sources and wet paint. The preceding reverser build reported 456.16 kB for the corresponding files. These totals exclude CSS, fonts and lazy loads.

### A380 intake and airframe sound

Chromium WebGL, 900 × 460, daytime rain. Compared to `c71fee8`, an intake run-up at rest changed from 78 draws and 407,710 triangles to 80 and 410,262. At 78 kt the ground vortices had faded. At 86 kt after closing the thrust lever the original 82 draws and 407,902 triangles returned. At 172 ft in the go-around, Engines changed from 84 draws and 402,320 triangles to 85 and 404,624. These counts include the whole frame. They do not establish a device frame rate.

Rendered stereo Web Audio at 44.1 kHz, updating at 25 Hz. In seconds 6–9 of the exterior go-around the 96–200 Hz band rose 4.24 dB while 1.2–2 kHz fell 2.01 dB. In the same window by the wing, 25–96 Hz rose 1.32 dB. Whole-clip RMS changed from −21.64 to −20.42 dBFS outside and −29.03 to −28.57 at the window. The highest sample in the three new recordings including static run-up was 0.517 of full scale.

### A380 rotation loads

Full thrust on 27R in rain, flaps 2, pitch input from 31.9 s. In a 60 Hz simulation the first airborne sample was at 144.48 kt in both builds. The right wingtip rose 1.19 m above the unloaded datum in the earlier build and 1.79 m with the new runway load. Across ±1.5 s around this point, peak vertical speed at the last rib relative to the fuselage fell from 2.63 to 0.67 m/s. At 20 Hz it changed from 2.67 to 0.67 m/s. These are simulation rates.

At 900 × 460 in Chromium, Controls at 142 kt held 112 draws and changed from 451,432 to 451,514 triangles. At 144 kt the frame changed from 120 draws and 464,866 triangles to 123 and 473,148. Wing seat at 156 kt held 93 draws and 439,248 triangles. The twelve directly referenced A380 scripts totaled 457,593 bytes using gzip level 6.

In the 20 Hz guided runway test the first vertical rate changed from 10.88 to 0.001 m/s. Gear retraction still began above 16 m and took 13 s. The simulated round-out used to increase the sink rate from 3.77 to 6.57 m/s. It now begins at 3.76 m/s and eases toward 0.86 m/s. Touchdown occurred 516.8 s after the roll command in both builds.

A Node comparison alternated six 300-step runs per build, with identical 60 Hz inputs through rotation. Process CPU time for the simulation step and control surface update had medians of 1.93 ms at `c71fee8` and 1.76 ms with both changes. The corresponding 95th percentiles were 7.62 and 6.60 ms. Other software-rendered checks shared the host. This measures CPU work only and the difference is too small to infer a hardware speedup.

### A380 loaded tires

Chromium software WebGL at 900 × 460 against `cca095b`, stationary on 27R. Bogie held 76 draws and went from 358,229 to 361,837 triangles. Gear bay held 184 draws and went from 478,653 to 482,349. Both radial detail levels sample the bottom of the tread. The interactive wheel meshes add one static four-float attribute per vertex and 352 bytes of per-instance data for the 22 wheels.

Alternating six 300-step Node runs per build through manual landing at 60 Hz yielded median elapsed time of 0.0323 and 0.0346 ms for simulation plus landing gear pose. The pose alone measured 0.0174 and 0.0206 ms. The host was shared and these measurements exclude drawing. Peak right wingtip speed around manual rotation remained 0.669 m/s at both 20 and 60 Hz.

### A380 touchdown

At 136 kt in Gear bay, the same 900 × 460 Chromium software WebGL frame went from 178 draws and 502,077 triangles on `7bf1968` to 179 and 502,165 with all 22 tire streaks. A 20 Hz run reproduced an 8.39 m lateral displacement of the low Gear camera within 0.25 s of touchdown. With the clearance change the lateral coordinate held at −19.85 m throughout that interval.

In matched nine-second 44.1 kHz stereo Web Audio renders, upper-deck RMS changed by +0.03 dB at touchdown (5.63–6.16 s) and +2.85 dB during rollout (6.4–8.6 s). The 25–96 Hz band rose 5.20 dB in the latter interval. Peak absolute sample stayed below 0.59 across the new window, dry exterior and wet exterior runs. These are digital levels in a comparison run.

Six alternating 300-step Node samples per build compared the combined change with `cca095b`. The median 60 Hz step including landing gear pose was 0.0313 ms before and 0.0346 ms after. The 95th percentiles were 0.1182 and 0.1138 ms on a shared host. Drawing and audio are excluded. Peak simulated right wingtip speed relative to the airframe in a wet manual landing held at 2.44 m/s at 60 Hz.

### A380 passenger windows in rain

Against `0610b3c`, the rainy 320×480 wing seat at B3 went from 132 to 133 draws and 451,850 to 454,898 triangles. At 138 kt on final, the 900×460 night view went from 66 to 67 draws and 404,712 to 407,760 triangles. Matched 11 s, 44.1 kHz Web Audio captures at B3 measured −50.24 to −47.35 dBFS RMS by an upper window and −51.03 to −50.57 in the aisle. Browser emulation does not establish phone frame rates.

### A380 wing response and seated passengers

On manual 27R final, roll right for 0.5 s, left for 0.5 s, then release and extend the speed brakes for 1 s. Sample every 0.1 s. Against each revision's 240 Hz reference the largest 20 Hz error in common bending fell from 72.9 to 3.8 mm. The error in left minus right deflection fell from 79.9 to 7.2 mm. Six alternating 300-step Node replays per build gave median step times including gear pose of 0.038 ms on `0610b3c` and 0.037 ms here. The 95th percentile was 0.264 and 0.323 ms respectively under concurrent software rendering.

Reserving seat travel in the visibility check brought the rainy 900×460 night approach to 69 draws and 408,348 triangles. In matched 44.1 kHz stereo renders the added vibration changed the rainy 5.60–5.95 s impact interval from −23.17 to −23.06 dBFS RMS. The peak stayed below 0.35 in the cabin.

### A380 exhaust and low-pressure turbine

With identical inputs in 900 × 460 Chromium software WebGL, a direct view of the exhaust at idle on 27R changed from 433,451 to 440,571 in 171 draws and open reverse from 447,869 to 454,989 in 177 draws. Night rain at B3 with stopped rotors changed from 378,857 to 389,897 in 100 draws. Counts include the world. At speed, each turbine uses a single annular surface in the running fan mesh.

Five matched 19 s stereo renders at 44.1 kHz used the same random seed and 40 ms control intervals. During the aft run-up, RMS changed from −16.67 to −16.56 dBFS with peak 0.895 in both. Idle energy from 912 to 1,075 Hz in the 0.40–1.40 s interval rose from −41.3 to −32.9 dBFS with a peak at 995 Hz. The cabin changed from −33.24 to −33.27 dBFS across the run. No source recording or additional audio asset is loaded.

Widening the default Reverse camera from the framing in `809faa3` exposes more of the surroundings. On 27R at idle, the 320 × 480 view went from 78 draws and 347,411 triangles to 83 and 356,565. The 568 × 320 view went from 78 and 373,171 to 89 and 377,281. These are Chromium software WebGL counts. The camera adjustment adds no meshes or textures.

### A380 bank response, wing skins and airflow

Compared with d9d1ad4, the two wing batches with the wheel wells cut changed from 77,449 to 75,185 vertices. In Chromium software WebGL the Ailerons camera on 27R at 900 × 460 changed from 355,395 to 352,851 triangles at neutral and from 377,315 to 374,771 during left input. Both poses used 84 draws. The extra atlas column costs about 2.63 MiB per RGBA8 texture including mipmaps.

In an alternating test of 1,800 wet manual flight steps per version, the median elapsed time to simulate one step and update the two wing batches went from 2.69 to 2.79 ms. The 95th percentile went from 19.21 to 17.43 ms. These timings were noisy under concurrent software rendering. The new controller kept at least one spoiler open in 98% of those frames versus 79% before. Average transformed and uploaded wing vertices rose from 74,125 to 74,875 despite the smaller meshes. This is a CPU comparison and does not measure device FPS.

Five pairs of 8 s stereo renders used Chromium Web Audio at 44.1 kHz with matched random seeds and 40 ms updates. In the 120–390 Hz band between 4.0 and 4.7 s, the level near the hinge changed from −24.27 to −21.26 dBFS and the wing seat from −34.10 to −32.97 dBFS. The parked runs both measured −29.66 dBFS overall. The highest absolute sample across the revised recordings was 0.678. The 8 s flight clip used 100 game frames and a separate render of its matching input sequence.

### A380 spoiler drive batches

Compared with `88e7e8c`, during roll the moving wing batch went from 49,237 to 45,537 vertices in the upload range and from 39,890 to 37,394 triangles. Gust relief alone needed 39,409 vertices and 33,162 triangles. Speed brakes and ground spoilers still draw all 39,890 triangles. Across seven sampled poses, all retained triangles matched their previous positions. The 900 × 460 hold frame in Chromium software WebGL went from 371,291 to 366,299 triangles at 72 draws.

With the browser and test runs finished, 1,800 alternating wet manual flight steps per build averaged 74,875 and 71,247 vertices in the two requested wing uploads, a 4.8% reduction. A closing linkage can still require one last CPU transform outside that range. Median CPU time for a simulation step and both wing updates was 1.85 ms before and 1.84 ms after. The 95th percentile went from 5.65 to 5.49 ms. The timing difference is small and does not establish a frame rate improvement.

### A380 elevators and pitch response

Compared with `cf2f25c`, the tail retained 10,547 vertices and 6,543 triangles. UVs add 84,376 bytes to the detailed mesh and reuse the wing texture. The isolated parked model and bridges still needed 12 draws, 178,047 triangles and seven textures. At 900 × 460, the neutral daytime Elevators camera on final went from 133 to 146 draws and 418,892 to 419,786 triangles with the change in framing. The wet night view at 568 × 320 with aft stick used 156 draws and 465,920 triangles.

Three alternating CPU runs each measured 4,680 wet manual flight steps and tail updates per build at a simulated 60 Hz. Median time rose from 0.0515–0.0527 ms to 0.0536–0.0562 ms. The 95th percentiles varied from 0.203–0.383 ms before and 0.217–0.441 ms after. The drive now moves for longer through reversals. Requested position uploads averaged 3,087 vertices per step, up from 2,602. This excludes GPU and audio costs.

Six pairs of eight-second stereo recordings used Chromium Web Audio at 44.1 kHz with the same inputs, random seed and 40 ms sound steps. On the stationary aircraft the 300–510 Hz level rose from −39.30 to −36.77 dBFS during the first stroke at 1.00–1.36 s. Holding still from 1.50 to 1.64 s changed that band by just 0.06 dB. In flight the first stroke added 2.11 dB near the hinge and 0.36 dB at the upper deck window. The wing recording used roll inputs. Energy at 626–683 Hz fell 1.52 dB during reversal from 1.85 to 2.25 s. The highest absolute sample across all six revised recordings was 0.506. These comparisons measure the synthesized mix before compression.

### A380 rudder and fin

The tail retained 10,547 vertices, 6,543 triangles and 84,376 bytes of texture coordinates. The fin reuses the wing atlas. In 4,680 alternating steps per build at 60 Hz, the median CPU time to simulate a step and update the tail changed from 0.0296 to 0.0330 ms. The 95th percentile went from 0.2334 to 0.2442 ms. Valve acceleration and deceleration kept the rudder moving for more steps. Mean requested position uploads rose from 896 to 1,048 vertices. Other jobs were running on the same machine.

Five matched pairs of eight-second stereo Web Audio recordings at 44.1 kHz used a common random seed and 40 ms updates. The first stroke at 1.00–1.25 s raised the 375–535 Hz band by 2.73 dB on the runway, 3.23 dB near the upper rudder in flight and 0.56 dB at the upper deck window. The same band on the runway changed by just −0.02 dB while the pedal was held from 1.49 to 1.66 s. Near the upper rudder in flight, the held surface raised the 115–275 Hz band by 1.40 dB. The highest absolute sample among the five revised files was 0.271.

The daytime Tail view on final used 185 draws and 477,876 triangles at 900 × 460 in both builds. The new portrait framing at 320 × 480 changed the count from 184 draws and 476,228 triangles to 160 and 439,848. At 568 × 320 the wider frame changed it from 184 and 476,228 to 186 and 477,876. Across 61 deflections, the projected rudder stayed between 57 and 199 pixels from the top of the short screen. These are scene counts from software WebGL and projections using the camera geometry. They do not establish frame rates on a physical phone.

### A380 exhaust

Forward thrust at 26 kt in Engines at 900 × 460 went from 82 draws and 368,372 triangles to 83 draws and 368,564 triangles. Three streams contributed to that frame. The shader copied a 640 × 128 rectangle once. At 29 kt in Reverse, 92 draws and 403,349 triangles became 93 and 403,541. The copy covered 384 × 460. Looking directly up the exhaust from inside the cone used the full 900 × 460 buffer. The upper deck retained 73 draws and 387,941 triangles, with no copy.

After a turn from landscape, the 320 × 480 Reverse view used 84 draws, 354,213 triangles and one 256 × 480 copy. The 1366 × 768 view used 85 draws, 382,957 triangles and one 512 × 768 copy. Allocations use 128-pixel increments up to the drawing buffer size and can reuse spare space across frames. The maximum added geometry is 256 triangles in a single instanced draw. Chromium used software WebGL. GPU frame time on a phone remains unmeasured.

Eight matched pairs of stereo Web Audio renders used 44.1 kHz, 40 ms updates and identical random seeds. On the 38-second takeoff roll, 40–75 Hz rose by 5.80 dB behind engine 3 and 5.55 dB at an upper deck window at 7–10 seconds. The differences fell to 1.83 and 0.95 dB at 32–35 seconds. The 2.25–9 kHz band aft fell 3.18 dB early and 2.94 dB late. At 80 m beside the runway 40–75 Hz rose 2.03 dB and 2.25–9 kHz fell 3.02 dB during seconds 34–37. The highest absolute sample in the five new stationary tests was 0.895 on a unit scale. These are signal levels before MP3 encoding.

### A380 fan speeds at the gate

A guided circuit returned to B3, waited one second and cut fuel to all four engines. At 60 Hz, engine 3 fell to 13.07%, 7.46% and 3.55% N1 at 6, 12 and 18 seconds after cutoff. The linear decay had given 16.35%, 11.61% and 6.87%. The four stop times spanned 26.32–27.10 seconds, compared with 26.70–26.73 seconds before. Final fan angle on each engine differed by less than 0.07° across 20, 60 and 120 Hz runs. The median CPU time to advance the whole aircraft during the 28-second shutdown at 60 Hz changed from 0.0082 to 0.0088 ms on a shared machine. This excludes graphics and sound.

Matched 44.1 kHz stereo recordings used 40 ms updates. On the 30-second cutoff from the engine 3 intake, overall RMS fell from −42.18 to −43.90 dBFS. On the 37-second staggered start with a fixed observation point 42 m ahead of the nose, RMS changed from −46.29 to −46.62 dBFS. These levels precede playback gain and MP3 conversion.

The active startup view at 900 × 460 showed a dark line across row 207. In the centre 20 pixels the mean red channel was 98 on a 0–255 scale. Hiding the liners gave 131. With the liners back and centroid interpolation, the same row read 131. This comparison used JPEG screenshots.

The parked visitor test rendered the actual merged stand in isolation. It swept camera height from 4.25 m through 4.65 m in 2 cm steps, 42 m in front of the radome. For each raw WebGL frame it compared the centre 16 pixels of each row against the average of its immediate neighbours in a 39-row section of the nose. The largest red-channel dip fell from 47.97 to 0.56 on a 0–255 scale. Centroid sampling left the vertex and draw counts unchanged. This checks a specific edge-on artifact in Chromium with software WebGL.

In the 900 × 460 startup view, moving the camera to show all four fans changed 141 draws and 472,662 triangles to 147 draws and 485,554 triangles. Subdividing the taxiway added 804 triangles with no extra draws. The final frame used 147 draws and 486,358 triangles. At 320 × 480 the view used 146 draws and 486,294 triangles. These are renderer counters from Chromium with software WebGL. Physical phone frame times remain unmeasured.

### A380 flap clearance and airflow

In the previous model the flap crossed the fixed socket in 30 of 600 sampled cases. The sweep covered six leaves, four tip displacements (−0.58, 0, 1.85 and 3.8 m) and 25 extension settings spaced more closely near retraction. On the revised model 81 settings across the same bends gave zero crossings in 1,944 leaf checks. This uses segment and triangle intersections on the deformed meshes and excludes shared endpoints and coplanar faces. A separate section sweep sampled 303 stations and 101 extensions. Minimum lip clearance was 8.8 mm. At FULL the opening measured 1.27–1.39% of local chord.

The added sections cost 2,584 triangles per complete aircraft wing assembly including both wings. The 900 × 460 Wing seat view submitted 378,954 triangles before and 384,122 after, both with 67 draws. The right bank used 397,086 and 402,254 triangles with 89 draws. The renderer submits the wing twice in these views. The two wing meshes had 75,185 and 76,981 vertices combined before and after. No extra texture was needed.

Thirteen alternating batches of 66 moving poses in Node took a median 12.88 ms per update before and 9.28 ms after on a shared CPU, using thread time after three warmups each. The ranges overlapped substantially (4.99–18.09 and 6.39–17.11 ms). An earlier run measured about 4 ms for each, so the timing cannot establish a speedup or predict device frame rate.

The 44.1 kHz stereo comparisons used matching random seeds and control updates every 40 ms. Near the right tracks with full flap, 260–550 Hz rose 2.94 dB in seconds 1–4, falling to a 0.72 dB difference with the speed brakes raised in seconds 13–15. Total level rose 1.37 and 0.39 dB respectively. At the window during retraction the band rose 2.28 dB in seconds 7–10. At rest the level matched to 0.01 dB during drive reversal. All five 19-second revised renders peaked at or below 0.708 of full scale before listening gain.

### A380 high lift on reversal

The two drives now solve a motion profile once per moving shaft per physics step. They reuse the existing animated batches and audio nodes. From clean at 60 updates per second the slats reached 23° at 17.15 s and the flaps reached 33° at 30.60 s. The tests at 20, 60 and 144 Hz found less than 0.002° error relative to the calculated stopping travel of 0.1564° for slats and 0.1744° for flaps.

Compared with 072e931, the parked 30–100 Hz level increased 1.63 dB during steady travel (3–7.5 s). It fell 3.60 dB during the reversal (9.12–9.75 s). The first 1.25 s of idle matched to 0.01 dB. At the window in flight the same band changed by +1.25 and −0.70 dB in the two movement intervals. The new parked, window and outside approach Web Audio renders peaked at 0.316, 0.163 and 0.646 of full scale at 44.1 kHz, before encoding.

### A380 leading edge geometry and sound

A matched 900 × 460 Chromium capture on 27R at Flaps 2 used 60 draws in both versions. Submitted triangles across the frame went from 313,993 to 316,769. On final the same comparison used 52 draws, with 303,087 and 305,863 triangles. The extra 1,388 triangles per aircraft fit the existing batches. The idle slat drive skips the airflow update at zero airspeed. The distance to each lip is cached through steady flight and reused on the second wing.

Stereo Web Audio at 44.1 kHz, fixed 138 kt, same input and random seed as 77f2b4a. The 260–550 Hz band measured within 0.01 dB of the earlier mix with the slats closed and rose by 2.91 dB from 16 to 19 seconds with the slats at 20°. The approach reversal from 7 to 10 seconds gained 1.93 dB in that band outside and 0.92 dB at the upper deck window. Peak amplitude across the five revised renders was 0.63. No physical device frame rate or acoustic level was measured.

### A380 forward camber

The revised contour uses the existing vertices. With wheel well cuts applied, each aircraft still submits 22,710 triangles in the two wing boxes and 41,750 in the batch for high lift, spoilers and ailerons. On the shared CPU, 13 alternating runs of 66 moving poses gave trimmed means of 5.06 ms per update before and 5.04 ms after, excluding the two fastest and two slowest runs on each build. Individual runs varied considerably. This measures the mesh update in Node, without GPU rendering.

### A380 guided takeoff

On 27R at 60 physics steps per second, release of the last axle moved from 51.20 s and 2,088.5 m in 972ba45 to 45.07 s and 1,744.8 m. The revised 20 Hz run cleared at 45.10 s and 1,748.9 m. Peak rotation reached 3.00°/s at both rates. Tip flex at release measured 1.78 m and 1.81 m respectively. The largest 60 Hz change in longitudinal acceleration per second during departure fell from 123.6 to 2.01 m/s³.

At 900 × 460 in Chromium, the original and revised Engines views each submitted 88 draws and 392,400 triangles at 142 kt. The Bogie view at 145 kt used 123 draws and 414,577 triangles in both builds. Web Audio renders from ahead of the fans at 44.1 kHz stereo measured −19.76 dBFS RMS before and −21.81 dBFS after across 16 s, including one second at idle. The recording includes the change in power setting. These are software measurements.

### A380 floor sound during rotation

The audio change adds 689 bytes to the A380 JavaScript entry before compression. Four additional bandpass voices run only during audible rolling vibration and a short decay. Compared with b431016 in Chromium Web Audio, using identical 44.1 kHz stereo inputs, the same noise seed and 16 seconds starting at 66 m/s, the 34–110 Hz band changed as follows.

| Listener | Ground roll, seconds 1–6 | Climb, seconds 10–15 | Peak absolute sample, revised |
| --- | ---: | ---: | ---: |
| Pilot | +6.94 dB | <0.01 dB | 0.215 |
| Main deck window | +4.70 dB | <0.01 dB | 0.330 |
| Upper deck wing seat | +3.23 dB | <0.01 dB | 0.278 |

Levels use the original PCM samples before listening gain. In the 110–210 Hz band the same ground segments gained 4.23, 2.63 and 1.98 dB respectively.

### A380 approach and braking on 27R

Measured from the guided aircraft reaching its loaded ground height to 13 m/s. The tires begin contacting the runway earlier as the trucks hang down. The revised dry run reached that datum at 135.6 kt. Each run used the same 395 t mass. Step rates below describe the simulation clock.

| Run | Distance at 60 Hz | Distance at 20 Hz | Time at 60 Hz | Peak change in acceleration at 60 Hz |
| --- | ---: | ---: | ---: | ---: |
| Previous dry | 1,286 m | 1,285 m | 30.27 s | 117.0 m/s³ |
| Revised dry | 1,206 m | 1,204 m | 29.88 s | 5.83 m/s³ |
| Previous rain | 1,627 m | 1,626 m | 38.30 s | 92.43 m/s³ |
| Revised rain | 1,520 m | 1,516 m | 37.78 s | 5.49 m/s³ |

A dry 60 Hz landing put 23.4–26.7 MJ into each braked wheel through runway clearance. The highest indicated temperature then was 184 °C dry and 122 °C wet. At 900 × 460 in Chromium, the raised Spoilers view changed from 98 draws and 420,590 triangles to 97 and 415,914. Bogie changed from 83 and 413,145 to 84 and 413,225. The aircraft occupied slightly different positions at the same elapsed times. These are software WebGL captures.

Six pairs of 16 s stereo renders used the same random seed, 44.1 kHz PCM and 25 Hz simulation updates. Starting at 39 m/s, the 65–115 Hz band in seconds 7–11 gained 2.55 dB near the dry main gear and 3.05 dB at a main deck window. The exterior 490–570 Hz band rose 3.02 dB. The maximum absolute sample across all six revised recordings was 0.623, before listening gain.

### A380 wheel detail and batching

Matched Chromium WebGL captures at 900 × 460 with the same view, wheel speed and configuration. Both the main and nose wheels remain instanced. Triangle counts include the passes drawn in each captured frame.

| View | Draw calls, both | Earlier triangles | Revised triangles |
| --- | ---: | ---: | ---: |
| Bogie, close | 75 | 374,825 | 396,205 |
| Bogie, 23 kt | 76 | 375,353 | 396,733 |
| Through rear axle | 177 | 484,153 | 506,001 |
| Engines, 54 kt | 84 | 375,632 | 383,908 |

One main wheel uses 1,710 triangles up close and 716 in the distant range. A nose wheel uses 1,646 and 700 respectively. Both ranges returned zero collapsed triangles in the mesh check. In an isolated render of the parked B3 body truck, adding the tread texture increased draw calls from eight to nine at the same 189,915 triangles. The texture takes 512 KiB as RGBA8 before mipmaps. These results describe geometry and submissions on software WebGL. Physical phone frame times remain unmeasured.

### A380 control check at B3

Chromium with SwiftShader, 900 × 460, same instant 16.7 seconds into the taxi from B3. Controls stayed at 91 submitted draws. Opening the spoiler bays increased submitted triangles from 400,766 to 417,694. The stowed view at 24.4 seconds was unchanged at 89 draws and 391,910 triangles. The captain's left view at full left stick went from 37 draws and 117,888 triangles to 39 and 120,166. Counts include secondary passes. These controlled captures do not measure phone FPS.

A seeded 44.1 kHz stereo Web Audio comparison between 7 and 11 seconds of the recording showed a 3.24 dB rise in the 490–570 Hz band near the right wing during the check. The 18-second render peaked at 0.252 of full scale there and 0.053 at the rear window. These are signal levels in the simulation.

### A380 recessed lights and hydraulic sound

In Chromium with SwiftShader at 900 × 460 on 27R, the daylight Wing view held at 76 draws and rose from 414,248 to 418,560 submitted triangles. Engines held at 82 draws and rose from 385,796 to 390,108 triangles. The isolated parked right wing view held at 9 draws and went from 189,915 to 192,071 triangles. Counts include secondary passes. A Node comparison of 12 alternating 1,800-step runs after warmup gave median CPU times of 13.1 and 13.7 µs per 60 Hz simulation step. The ranges overlap. This excludes rendering and audio processing.

An 18 second stereo Web Audio render at 44.1 kHz used the same idle, listener, control sequence and noise seed with and without pump sound. Near engine 3, 8.35–8.95 seconds into the clip, the 450–490 Hz band rose from −42.10 to −33.95 dBFS. Overall RMS rose from −28.73 to −27.53 dBFS. Both runs measured −31.22 dBFS at 17.0–17.6 seconds. Peak amplitude with pumps was 0.181 of full scale beside the engine, 0.255 near the right wing and 0.053 at the upper deck window. These figures describe the generated signal.

### A380 runway excursions

Matching 50 kt frames before and after the change held at 194 draws and 548,568 triangles at 320 × 480 in night rain and 191 draws and 509,416 triangles at 900 × 460 in daylight. During the wet edge crossing the old restart screen muted the audio at 54 kt. The new run still had audio at 55 kt (−27.45 dBFS sample). Chromium with software rendering also covered 390, 568, 768 and 1366 px widths. These are emulated views and render counts. Physical device frame rates remain unmeasured.

### A380 wheel effects on grass

At 69 kt during the 900 × 460 turn, dry soil took the frame from 184 to 185 draws and from 503,014 to 503,178 triangles. The 320 × 480 wet crossing held at 194 draws and 553,656 triangles. The rolling sounds reuse the existing Web Audio sources.

Stereo Chromium renders at 44.1 kHz used the same descent, flare and noise seed. From seconds 5–8 of the grass landing, the exterior level went from −18.62 to −14.36 dBFS RMS. The 25–95 Hz band gained 7.08 dB. The upper cabin went from −25.90 to −21.64 dBFS RMS. A paved run held at −18.50 dBFS RMS. All four new renders, including rain, peaked below 0.90 full scale.

### A380 speed brake and pitch response

Chromium with SwiftShader at 320 × 480 on Final 27R showed the same 186 draws and 499,686 triangles in Chase before and after. The Spoiler panels camera held at 63 draws in both positions, with 360,644 triangles flush and 382,564 extended. Pedestal held at 31 draws and went from 42,518 to 42,482 visible triangles with the adjusted camera. The flight HUD left 73.7% of the screen open at 320 × 480, 86.7% at 390 × 844, 74.2% at 568 × 320, 89.0% at 768 × 1024 and 91.8% at 1366 × 768. These are emulated layouts and submitted geometry counts. Hardware frame times remain unmeasured.

In matched manual replays starting at 138 kt, brake input began 2.4 seconds into final and lasted 1.2 seconds. Descent at release changed from 1,286 to 809 ft/min and 1.8 seconds later from 1,523 to 736 ft/min. The unbraked replay was at 738 ft/min. With the same roll reversal and brake input, the two-second wingtip deflections at 20 and 120 Hz were 1.756 and 1.759 m.

### A380 selector audio

Matched eight-second, stereo Chromium OfflineAudioContext renders at 44.1 kHz used the same approach, controls and noise seed. The cockpit went from −37.84 to −37.59 dBFS RMS with a peak of −16.49 dBFS. Isolated speed brake strikes were 3.84 dB stronger on the left, and the flap latch was 3.84 dB stronger on the right. The upper deck and exterior renders differed from their baselines by at most one 16-bit quantization step. Each cached impact occupies 94 ms of stereo float audio, about 65 KiB for the pair at 44.1 kHz. There are no additional continuously running sources.

The manual pedestal camera and lever fittings moved the 320 × 480 view from 31 draws and 42,482 triangles to 32 and 42,806. In night rain at 900 × 460 the same comparison went from 35 and 95,828 to 36 and 96,152. Measured with SwiftShader in Chromium.

### Gannet Bay runway surface and arrivals

In Chromium at 320 × 480 the earlier view from the A380 cockpit after stopping on 27R submitted 98 draws and 193,792 triangles. The cutouts, curved paint, signs and taxi display submitted 97 draws and 197,658 triangles in the repeat, about 2% more geometry. The spoiler view at 126 kt went from 87 draws and 411,530 triangles to 88 and 415,400. One canvas atlas and one draw cover the new exit sign faces. The turf shares its original island batch.

At 900 × 460 in night rain the cockpit at rest submitted 119 draws and 234,682 triangles. The E2 turn in Chase used 121 draws and 472,978 triangles. These counts include the visible aircraft and airport. Software rendering with concurrent Chromium replays and skipped intermediate draws cannot establish physical phone frame rates.

### A380 guidance after manual taxi

Both production builds list 12 JavaScript resources on the A380 page. Across those resources, resuming guidance and supporting manual docking added 1,633 bytes before compression and 690 bytes after gzip at level 6 (486,209 to 486,899 bytes). The docking board reuses its existing canvas and mesh.

On a 320 × 480 emulated phone at 6 kt, taking over 23 m from B3 used 49 draws and 113,040 triangles before the manual docking board correction. Keeping the board visible used 50 draws and 113,042 triangles. On the parallel at 19 kt, the cockpit submitted 125 draws and 201,222 triangles with both manual and guided controls.

### A380 fuel load, stance and engine sound

Compared with d775fec, the 12 JavaScript resources on the A380 page grew from 1,460,865 to 1,465,544 bytes. Their combined gzip size at level 6 rose from 486,899 to 488,753 bytes (+1,854). The new 288 × 384 cockpit canvas costs 432 KiB per RGBA copy before mipmaps. The comparison recordings are outside the simulator bundle.

At 900 × 460, the stationary Engines view submitted 83 draws and 393,978 triangles in both builds. Slats held at 61 draws and 336,323 triangles, Panel at 141 and 209,572, Wing seat at 75 and 414,518. A Node replay of the first 60 seconds of manual flight measured 12.32 and 15.52 µs of process CPU time per 1/60 s simulation step respectively. These are medians of 15 alternating runs after five warmups, with other browser work on the host. The measurements varied substantially. Browser captures used software WebGL with intermediate draws skipped, so they give no device frame rate.

For a seeded 14 s throttle sweep near the right engines, 40–150 Hz RMS rose from −26.50 to −23.39 dBFS in seconds 2–5. The 250–500 Hz band rose from −29.91 to −26.84 dBFS. Uncompressed peaks over the full sweep were −2.28 and −0.97 dBFS. Both published comparison clips have 1.5 dB of additional headroom before MP3 encoding.

### A380 crosswind practice

The 12 A380 JavaScript resources grew from 1,465,544 bytes at a200dd1 to 1,469,575 bytes. Level 6 gzip rose by 1,377 bytes to 490,130. The track marker shares the existing display canvas. The wind drift uses the existing plume particles.

At 900 × 460 in rain, the earlier calm and new north wind runs each submitted 135 draws and 250,298 triangles in the cockpit and 186 draws and 544,830 triangles in Chase during the flare. Rollout used 187 draws with 566,006 and 565,994 triangles respectively. A 60 s manual departure replay at 60 Hz used median process CPU times of 13.10 and 13.96 µs per step over 15 alternating runs after five warmups. Results varied with concurrent work. Chromium used software WebGL and a controlled clock with intermediate draws skipped. This does not measure hardware FPS.

The dry landing comparisons use the same random seed and a fixed listener near the main wheels. In ten seconds of 44.1 kHz stereo, peak absolute levels before MP3 encoding were 0.784 in calm air, 0.717 with assistance and 0.783 with pedals held centered. RMS levels were −18.21, −18.18 and −18.22 dBFS.

### Gannet Bay wind indicators

Compared with f3cc585, the 12 A380 scripts grew from 1,469,575 to 1,473,583 bytes. At gzip level 6 the total rose from 490,130 to 491,806 bytes. The four windsocks share geometry, materials and one sleeve with 304 vertices. Past 1,300 m the sleeve and pole are hidden and fabric work stops. Mast lights use existing lamp batches.

In Node, replacing per-frame triangle normal calculations with the tube normals and caching still fabric reduced the median CPU time per update from 153.92 to 14.76 µs at 10 kt and from 103.73 to 0.24 µs in calm air. Both versions ran 13 alternating batches of 720 updates after five warmups. These are costs of the wind indicators only. They exclude GPU work and do not establish a frame rate.

At 900 × 460 facing the nearest mast, the daytime view increased from 97 to 100 draws and from 379,897 to 381,179 triangles. The night rain view increased from 98 to 101 draws and from 416,705 to 417,987 triangles. These are WebGL submissions in Chromium using software rendering, with intermediate draws skipped.

### A380 manual rewind

Against 10d8497 the twelve initial A380 scripts grew by 2,199 bytes, 696 bytes with per-file gzip level 6. The first simulated minute of a wet manual takeoff at 60 steps/s used a median 17.08 µs of Node CPU per step before and 18.30 µs after (15 alternating pairs after five warm-ups, concurrent browser load). Sixteen reusable samples are indexed at manual takeover, with no particle or audio history duplication. There are no extra render passes.

In the matched 320 × 480 night rain approach the cockpit kept 139 draws and 246,562 triangles at 67 ft. The stopped Chase view at impact used 187 draws and 576,648 triangles on both builds. The two recovery actions left 89.1% to 97.2% of the canvas clear in Chromium at 320 × 480, 568 × 320, 390 × 844, 768 × 1024 and 1366 × 768. The Web Audio output returned from silence to −29.6 dBFS RMS after retry in Chase. These are emulated displays with sampled software rendering. They do not establish hardware frame rates or perceived audio quality.

### 738 grass recovery

At a starting speed of 26 m/s with idle thrust, the simulated dry stopping distance under full braking grew from 90.1 m on pavement to 123.2 m on grass. With the wet grip multiplier at 0.74 the corresponding distances were 119.9 m and 153.0 m. After six seconds coasting without brakes the speeds were 25.97 m/s on pavement, 24.20 m/s on dry grass and 23.70 m/s on wet grass. These are simulator comparisons, not certified landing figures.

The 320 × 480 Chromium practice run before and after the new contact model used 528 and 527 draws at 55 kt in Chase, with 1,565,724 and 1,565,992 triangles. The ground calculations add no render passes.

The fourteen scripts linked by jet.html grew by 270 bytes over 38e09d4, or 106 bytes with per-file gzip level 6. TypeScript, Vite and all 242 focused checks passed after applying the same contact check to the tow tractor.

### A380 on grass at Gannet

From about 73 kt with idle thrust, 0.4 seconds of settling and then full wheel braking, the 60 Hz simulation produced these distances to rest. The split run put the two port main trucks on grass and the other two on pavement.

| Surface | Dry before | Dry after | Wet before | Wet after |
| --- | ---: | ---: | ---: | ---: |
| Paved runway | 196 m | 196 m | 274 m | 274 m |
| Split | 189 m | 223 m | 257 m | 303 m |
| Grass | 181 m | 256 m | 238 m | 334 m |

In 900 × 460 Chromium with SwiftShader, Chase at 55 kt on the shoulder stayed at 191 draws and fell from 513,284 to 511,940 triangles. At 67 kt with tracks visible, 193 draws became 194 and 518,588 triangles became 517,492. The 256 × 256 RGBA grass tile uses about 341 KiB with mipmaps. The 64 × 128 impression texture and the track mesh load only after soft contact.

Median CPU time per 60 Hz physics step in a wet excursion, rejoin and stop was 14.1 µs before and 14.9 µs after. Takeoff, gear retraction and banking measured 19.6 and 19.5 µs. Each comparison used 15 runs after five warmups on a shared host. These measurements exclude rendering. The twelve A380 entry scripts grew by 1,782 bytes at gzip level 6 relative to 3b3949d.

Five seconds recorded from the Bogie view at 44.1 kHz stereo gave peaks of −5.86 and −3.66 dBFS in the old and new builds. The 28–120 Hz band rose from −22.6 to −20.8 dBFS. Both runs started at 73 kt. The revised aircraft retained more speed under braking, so the clips include the changed deceleration.

### A380 runway bearing and recovery shortcut

Against 6a25017, the A380 entry scripts grew by 484 bytes, or 195 bytes after gzip level 6. The rain crossing at 65 kt on a simulated 320 × 480 phone stayed at 192 draws and 555,120 triangles. The stationary recovery target measured 109 × 36 CSS pixels at 320 × 480, 390 × 844, 400 × 320 and 568 × 320, and 109 × 44 at 768 × 1024. A centre tap hit the button at 320 pixels. Browser hit testing found the button at its centre on every layout.

The full suite passed 1,076 tests for the grass simulation checkpoint. After the directional cue and shortcut, the production build and all 244 focused tests passed, including the new bearing test at both runways.

### Wheel loads at the Gannet shoulder

Against dbfbd6d, the twelve scripts linked from a380.html grew by 4,130 bytes, or 1,487 bytes with gzip level 6. The nose and main wheel materials use two 256 × 128 single-channel grain textures, about 85 KiB combined including mipmaps, and 176 bytes of additional instance data. The parked aircraft keeps its baked tires. The 22 extra surface samples run only in manual operation near ground level outside the runway centre, near a threshold or while clearing a previous sample.

Matched 900 × 460 Chromium frames at 67 kt had 91 draws and 439,607 triangles before and after. The close bogie view at 73 kt retained 165 draws and 504,605 triangles. In rain on a 320 × 480 layout the chase view at 65 kt retained 192 draws and 555,120 triangles. These are WebGL submission counts on SwiftShader.

With the browser and test workers active, 15 warmed alternating runs in Node gave median CPU costs of 23.1 and 29.6 µs per 60 Hz simulation update for a wet excursion and return. Wet takeoff medians were 17.8 and 20.9 µs. Individual runs varied widely under load. These measurements exclude rendering and do not establish phone frame rates.

### Rolling over the A380 runway edge

Relative to 2bdc090, the A380 entry scripts grew by 1,010 bytes, or 389 bytes with gzip level 6. The 208 history entries hold 4,160 additional bytes of floating-point audio data across the five struts. A mono 230 ms buffer uses about 43 KiB at 48 kHz and is generated on the first audible rolling crossing. It uses the existing panning and propagation path.

The suspension checkpoint passed 1,079 tests in the full suite. After adding the tire sound, the production build and 247 focused tests passed. In six-second 48 kHz stereo renders, cabin RMS during the return went from −26.75 to −26.51 dBFS. The loudest sample in the three new renders reached −0.97 dBFS on the full-power departure. The other peaks were −6.64 beside the bogie on return and −11.86 in the cabin.

### Airliner runway recovery

Against 4d0f595, the initial 738 scripts grew by 2,626 bytes (938 bytes with gzip level 6). The A380 scripts grew by 375 bytes (113 compressed). Both pages kept the same script counts, 14 and 12 respectively. The direction uses one trigonometric projection per grass advisory. The optional tow reuses the flight and scene.

At 320 × 480 the 738 takeoff view drew 560 calls and 1,779,906 triangles in both runs. At 75 kt in the nose view the readings went from 235 calls and 1,163,623 triangles to 237 and 1,163,947. Parked on grass in chase view they went from 342 calls and 1,383,232 triangles to 342 and 1,382,660. These are individual Chromium WebGL frames with live traffic. The local touch replay used software rendering and stepped simulation time. These figures cannot establish device frame rates.

### A380 Brake to Vacate

Relative to ee3f26a, the same 12 A380 entry scripts grew by 3,455 bytes or 1,157 bytes compressed at gzip level 6. The mode reuses the eight existing brake pairs, primary display and map. The 320 × 480 daytime cockpit approach drew 136 calls and 214,798 triangles before and after. The chase frame at 126 kt on touchdown drew 184 calls and 527,342 triangles in both runs. These are individual WebGL frames in Chromium touch emulation with software rendering.

For a direct comparison, a simulated 27R final used the reference mass, calm air, a flare at 66.6 s, idle thrust, ground spoilers and no pedal input. Without reverse or automatic braking the aircraft reached the far threshold at 41 kt. Brake to E2 released at 10.08 kt, 92.9 m before the bend, after absorbing 401 MJ across the 16 braked wheels. Brake to E1 released at 10.09 kt with 94.1 m left. The later exit allowed a longer coast and 129 MJ of wheel braking. The hottest indicated temperatures at release were 101°C and 52°C respectively. In rain with reverse stowed at 23 m/s the E2 run took 232 MJ of wheel braking. All values describe this simulation.

### Mobile landing controls and A380 reverser drives

Against e81e898 the yoke grew from 88 × 88 CSS pixels to 187 × 157 at 568 × 320 and 157 × 221 at 320 × 480. The two landscape pedals each measure 187 × 74. Comparing the same A380 cockpit frame with the controls visible and hidden, 86.8% of pixels inside the landscape yoke and 88.8% in portrait stayed within one channel value. The remaining pixels include the outline, crosshair, indicator and direction labels.

The 568 × 320 cockpit approach drew 132 calls and 210,206 triangles before and after. At 320 × 480 both readings were 136 calls and 214,798 triangles. Entry scripts at gzip level 6 grew by 817 bytes for the A380, 163 for the 738 and 165 for the Skyhawk. Measurements used Chromium with touch emulation and software WebGL. The simulation clock was stepped for replay. Physical phone frame rates remain unmeasured.

In matched 48 kHz stereo renders the idle exterior level before selection stayed at −29.53 dBFS RMS. During deployment from 1.38 to 2.53 s the 1.2–1.8 kHz band rose from −43.90 to −36.61 dBFS. During the stow latch at 6.18–6.41 s the cabin level rose from −41.55 to −37.86 dBFS. The separate powered rollout peaked at −0.97 dBFS outside and −6.53 dBFS in the cabin.

The adjustment to the maximum control height adds 34 bytes to the shared flight stylesheet at gzip level 6 relative to 4a583c4. At the 64 px setting, the applied lift with no safe insets is 9 px at 400 × 320, 31.8 px at 320 × 480 and 64 px at 390 × 844.

### A380 flare and voice

Relative to fcf834a, A380 entry scripts grew by 1,337 bytes at gzip level 6. The shared preference added 63 bytes to the 738 entry scripts and 133 to the Skyhawk. Sound unlock on the A380 loads a separate 39,140-byte voice file. At 48 kHz its decoded 6.4 s mono buffer takes about 1.17 MiB.

Chromium with SwiftShader at 568 × 320 drew 132 calls and 210,206 triangles on Final 27R and 133 calls and 203,554 triangles at 34 ft in both builds. These counts measure scene complexity. Physical phone frame times remain unmeasured.

In 81 wet physics runs, nine thrust reduction heights were combined with 20, 60 and 120 Hz updates and calm air or a 10 kt crosswind from either side. Selecting idle at 40 ft produced 244–287 ft/min at touchdown, 516–540 m past the threshold. Waiting until 10 ft produced 613–632 ft/min. The 14 s stereo cockpit render at 48 kHz peaked at −13.1 dBFS with seven spoken heights. A separate passenger render triggered zero calls.

### Gannet Bay instrument and visual approach

Against 052acce, the scripts linked by the A380 entry page grew by 3,242 bytes at gzip level 6, from 499,794 to 503,036 bytes. The 738 grew by 208 bytes and the Skyhawk by 11 bytes. The approach graphics add no network requests.

At the start of Final 27R, the 568 × 320 daytime cockpit changed from 132 calls and 210,206 triangles to 133 calls and 210,974. At 320 × 480 in night rain, the counts went from 138 and 251,870 to 139 and 252,638. The extra draw separates the runway lamps from the city. Sixteen lamp cases and their supports account for the additional 768 triangles. These are Chromium SwiftShader frame counts. The practice start moved about 100 m farther from the threshold at the same altitude. The captures do not establish device frame rates.

The isolated runway batch ran in one draw. A pixel probe compared the displayed PAPI colors at 2°, 2.68°, 3°, 3.32° and 4° on all four ends, at 890 and 5,000 m in both day and night lighting. Viewports were 320 × 480, 568 × 320, 390 × 844 at double density, 768 × 1024 and 1366 × 768. All 400 four-light patterns matched. Sampling a second at 60 intervals also distinguished two inward pulses at the outer, middle and inner flashers in each direction. With reduced motion enabled these points stayed at their baseline brightness.

At 353 ft in the [1366 × 768 night view](docs/380-ils-night.jpg), the last adjustment to beam direction reduced the brightest grayscale value over the parallel runway from 253 to 99 on a 0–255 scale. The area over 27R still peaked at 255 and retained all 221 pixels above 200. The same camera, time and image settings were used for both captures. This measures the rendered image only.

### A380 go-around

In a 60 Hz model run, Final 27R began the go-around after 41.3 s at 353 ft. It descended to 334 ft, reached a positive climb at 2.65 s and commanded gear up at 4.20 s. The guide peaked at 3,741 ft and 23.7° of bank. Wheel contact came 548.15 s after the command, 438 m past the threshold at 247 ft/min and 0.17 m from centre. The flight covered 49.38 km and consumed 1,916 kg up to the handoff to E2 at 596.73 s. Two wet returns with opposite 10 kt crosswinds touched down at 276 and 277 ft/min, within a metre of centre. The lower entry from 75.6 ft reached a minimum of 56.7 ft.

A warm Node comparison alternated seven 60 Hz manual and assisted runs in rain and a 10 kt crosswind. Across 10,010 physics steps each, median CPU time was 0.010 ms by hand and 0.013 ms with guidance. The respective 95th percentiles were 0.044 and 0.036 ms on a shared machine. The 568 × 320 cockpit at the 353 ft decision point used 134 WebGL draws and 201,184 triangles on both builds. The 320 × 480 night view on the second final used 140 draws and 242,848 triangles both before and after Take controls. These measurements exclude native device frame pacing. Chromium used software WebGL and rendered sampled frames during automated flight.

Compared with 9d1dda3 at gzip level 6, the twelve scripts linked by the A380 page grew from 503,036 to 504,853 bytes. The 738 scripts grew by 50 bytes and the Skyhawk scripts stayed the same size. The styles linked by each flight page grew by 53 compressed bytes. The number of files stayed the same.

### A380 handoff in wind

Against 89eddb9, the twelve scripts linked to a380.html went from 504,853 to 505,050 bytes compressed at gzip level 6. The shared settings text added two compressed bytes on the 738. Skyhawk script and all three stylesheet totals stayed constant. Before and after at about 350 ft in the 568 × 320 cockpit, Chromium with SwiftShader submitted 134 draws and 201,184 triangles both immediately before and after taking control.

A Node comparison alternated calm, wind from the north at 10 kt and manual takeover in the same wind. Across 18,000 warmed 60 Hz simulation steps per case in rain on final, median CPU time per step was 0.0120, 0.0115 and 0.0104 ms respectively. The corresponding 95th percentiles were 0.0337, 0.0327 and 0.0309 ms. These measurements exclude rendering, sound and touch latency. The host was also running browser tests.

A 20 Hz rain sweep used 20, 80 and 180 t block fuel, calm, N/S 10 kt and E/W 6 kt. All 15 guided landings cleared E2, with a maximum absolute touchdown offset of 0.934 m. In 45 handoffs at 1,000, 850 or 350 ft with no steering, flare assist and thrust to idle below 40 ft, touchdown rates were 243–288 ft/min and maximum offset was 2.45 m. At 350 ft the largest offset was 0.939 m. A separate 60 Hz wet return from a 320 ft go-around with a 6 kt tailwind and 180 t dispatch touched down at 247 ft/min and cleared E2.

### A380 along 09L at Gannet Bay

With gzip level 6, the JavaScript linked from a380.html increased from 505,050 bytes at b7a4bc3 to 505,970 bytes. Linked CSS remained 15,861 bytes. At the same 812 × 375 cockpit position on 27R with a 10 kt north wind, the original and updated builds submitted 136 WebGL draws each. The shared taxiway detail took the triangle count from 204,686 to 204,922. Looking east on 09L took 104 draws and 163,898 triangles. The 09L short final at 362 ft took 132 draws and 211,846 triangles. Counts include the aircraft and nearby scenery. Browser captures used time-stepped Chromium with SwiftShader. They give no physical phone frame rate.

A 20 Hz sweep covered calm air, 10 kt winds from north and south and 6 kt winds from east and west at 20, 80 and 180 t block fuel. Each combination flew a wet landing and a dry go-around at 350 ft with a manual takeover at 350 ft on the second final. The pilot enabled flare assist, left steering neutral and selected idle below 40 ft. Two more wet flights at 80 t used north wind and a south wind with a go-around. All 32 returned through E3 to B3. Every individual wheel stayed on the modeled pavement during sampled ground operations. Touchdown was 425–476 m past the threshold, at 243–288 ft/min and within 0.98 m of center.

At 60 Hz, an 80 t flight with a 10 kt north wind crossed 350 ft on heading 085.83° and ground track 090.00°. It touched down 435.22 m beyond the threshold with 0.73 m lateral offset. A separate wet 6 kt headwind go-around and handoff touched down at 240 ft/min. Across both runs a 5 Hz check of the airframe center and eight neighboring points out to 40 m on each axis found at least 712.5 m above the sampled ridge and island terrain. The closest sampled distance to an offshore turbine exceeded 1.4 km.

### Full panel touch areas

Chromium with touch emulation, measured in CSS pixels. On the A380, yoke width × height changed from 99 × 99 to 157 × 214 at 320 × 480, from 100 × 100 to 187 × 112 at 568 × 320 and from 100 × 100 to 233 × 179 at 812 × 375. At 568 × 320 on the 738, the yoke grew from 152 × 72 to 222 × 115 and each pedal grew from 34 to 55 pixels high.

The paired 568 × 320 cockpit captures submitted 132 draws and 212,882 triangles on the A380 and 600 draws and 1,444,921 triangles on the 738, unchanged in both comparisons. Compared with efc8131, gzip level 6 increased linked CSS by 365 bytes for each flight entry. Linked JavaScript grew by 56 bytes for the A380, 15 for the 738 and 19 for the Skyhawk. These counts exclude browser compositing and physical input latency.

### A380 landing takeover

Compared with `ac1ea52`, the A380 entry's referenced scripts went from 506,026 to 506,650 bytes and its styles from 16,226 to 16,257 bytes at gzip level 6. The 738 and Skyhawk entry totals were unchanged. On the 812 × 375 cockpit approach in Chromium with software WebGL, both builds submitted 133 draws and 216,054 triangles before the yoke movement. Half a second after the guide was selected both still submitted 132 draws and 211,846 triangles. The two trajectories diverge after handoff. Later scenery counts are no longer directly comparable. These are sampled frames with a stepped clock. They do not measure hardware FPS.

A sweep of both directions, eight initial conditions, five winds and 20 or 60 steps per second exercised all four exits in dry or wet conditions. Of 160 trials, 12 exceeded the permitted ground track error. All 148 accepted flights reached their selected exit and stopped clear of the runway within 310 simulated seconds. Maximum touchdown offset was 3.62 m rounded up, maximum touchdown sink 288 ft/min and peak bank 11.46°. An earlier version peaked at 22.74°. The sweep starts at prescribed states and does not test terrain collisions in the renderer.

### More travel for the transparent yoke

Relative to `2e022fc`, the styles referenced by each of the three aircraft entries grew by 139 bytes at gzip level 6. The script totals changed by at most two bytes. The layout adds no scene objects. For an 812 × 375 cockpit the same 15 px right and 15 px down movement requested 8.9% roll and 13.6% pitch before, then 6.8% and 9.5% after. This measures input travel with default sensitivity and dead zone, independent of aircraft speed and bank response.

| Screen, CSS px | Previous yoke | Larger yoke |
| --- | --- | --- |
| 320 × 480 | 156 × 221 | 156 × 231 |
| 390 × 844 | 194 × 277 | 194 × 320 |
| 568 × 320 | 187 × 157 | 187 × 182 |
| 812 × 375 | 233 × 184 | 266 × 225 |

Sizes use Chromium touch emulation with no cutout and default offsets, rounded to the nearest CSS pixel. On the 812 × 375 layout, each pedal is now 108.5 pixels high. No physical-device FPS or touch-latency measurement was made.

The A380 cockpit immediately after that movement submitted 132 draws and 212,882 triangles on both builds. The frame with yoke, rudder and brake held simultaneously submitted 133 draws and 212,954 triangles on both. The comparisons used the performance setting and software WebGL. The larger yoke adds about 40% more area in this landscape view.

### Gannet approach lights on small screens

Matched the 13 daylight A380 samples and 13 night rain samples against `5f93978` using Chromium, software WebGL and the Performance preset. Each pair had the same draw count and triangle count. This includes 123 calls and 200,966 triangles at 320 × 480, 125 and 202,018 at 568 × 320, and 108 and 168,514 at 812 × 375 just before the threshold. The lights still share one point batch. Only 16 PAPI points have larger sprites.

The A380 entry referenced 503,406 bytes of JavaScript at gzip level 6, down from 506,650. The 738 entry referenced 448,194 on both builds. Styles were unchanged. On the shared software renderer, three forced readbacks at the daylight threshold gave a median 2.09 s before and 4.12 s after with a different concurrent test load. The two timings cannot establish hardware frame rate or isolate a lighting cost.

A paired check isolated the Gannet runway and approach light batch in an 812 × 375 WebGL canvas. It alternated which version rendered first at six distances in night rain. After eight warm-up pairs the median of 48 within-pair changes was −0.15 ms including a readback. The individual measurements were noisy on the shared host. There was no clear timing change for the light batch.

### Port Alder cockpit lighting

Runways 18 and 36 still share two draws for light sources and housings. Chromium WebGL readbacks checked all five red and white patterns at four distances from 325 to 2,700 m in daylight and darkness. Before moving the lens forward, 18 of 400 samples fell below the brightness criterion at the threshold. All 400 passed after the change at 320 × 480, 568 × 320, 390 × 844 with a pixel ratio of two, 768 × 1024 and 1366 × 768. A closer sweep from 250 to 620 m on the two smallest layouts passed 180 of 180 checks. These tests isolate the lights and their housings. Gameplay captures include the cockpit, runway and city.

Relative to `f5b9c02`, the 738 initial JavaScript references grew from 448,194 to 448,221 bytes at gzip level 6. The Skyhawk grew from 329,849 to 329,851 and the A380 remained at 503,406. Initial style sizes were unchanged.

At 812 × 375 the Skyhawk cockpit near 68 ft submitted 1,122 draws and 1,970,146 triangles in both builds. Two separate night rain benchmarks isolated the runway lights and housings. Each alternated the draw order over six distances, discarded eight warm-up pairs, and timed 48 pairs with a pixel readback. The median within-pair change was −26.9 ms under heavy contention, then +1.6 ms in the second run. In the latter run 25 of 48 pairs were slower. The shared software renderer was too variable to identify a consistent timing change or predict device FPS.

### Wet runway lights at Gannet Bay

Compared with `b64265e`, the 812 × 375 A380 chase view at 111 kt in rain went from 165 to 166 draws and from 544,760 to 545,282 triangles. In the cockpit approaching E3 at 13 kt, the change was 48 to 49 draws and 159,324 to 159,848 triangles. At 320 × 480 on the bend it was 40 to 41 and 131,352 to 131,900. The dry daylight flare remained at 102 draws and 162,960 triangles. Initial level 6 gzip JavaScript references rose by 2,154 bytes on the A380, 28 on the 738 and 25 on the Skyhawk. Those totals exclude lazy chunks.

In a separate test at six runway stations, Chromium with SwiftShader drew just the wet runway light system at 812 × 375 with a one-pixel readback. Over 48 alternating pairs after eight warmups the previous and revised medians were 12.45 and 17.30 ms. The median paired increase was 5.2 ms. These times include software rasterization and synchronization. They do not measure gameplay FPS or hardware GPU time. Indexing by station reduced the test taxiway reflection batch from 688 to 186 triangles and two draws to one. A dry surface and a camera 72 m high both submitted zero reflection draws.

### A380 forward exterior views

The two camera housings add 408 triangles to the existing airframe batch. The stand-alone geometry measured 14,148 bytes across the index, positions, normals and colours. Both cameras use the existing scene pass. On 812 × 375 in night rain at 119 kt, Tail cam drew 167 calls and 550,700 triangles during rollout. Taxi cam at 106 kt drew 131 and 478,637. At 9 kt on E3, Taxi cam drew 71 calls and 362,725 triangles on 320 × 480 and 69 calls and 361,773 triangles on 568 × 320. The measurements include the scenery visible from each lens.

The A380's initial JavaScript rose from 505,560 to 506,025 bytes at gzip level 6 relative to `301d8c0`. No secondary render target or image texture is used for the cameras. These are submission counts in emulation. Mobile frame time remains unmeasured.

## Pine Avenue parking and driveway crossings · 2026-12-30

The shared city fixture in `tests/city.test.ts` includes 646 instanced meshes. The earlier arrangement with separate batches for the posts and plants reached 651, over the fixture limit of 650. Each planted island now shares a single mesh for its rim, soil, plants and posts. Two color variants and a third batch for the hedges use the main and mirror frustums. The nearby list refreshes after 5 m of camera motion and covers 216 m. The curb markings add a 216 KiB R8 texture. The hedge material reuses the lawn grain.

The scenery benchmark counts these three camera-dependent batches separately from the fixed tiles. Run `npm run bench:scenery -- --walk --bounds` for per-aspect visibility and the bounds comparison. The two fixtures include different parts of the world.

In the scenery benchmark all 593 static tile bounds agreed with Three, covering 861,624 instances. Across 64 walking views at 844 × 390 the three extra batches submitted 20 draws and 52,652 triangles in total. At 320 × 480 the totals were 13 draws and 20,610 triangles. At 768 × 1024 they were 13 and 20,610. At 1366 × 768 they were 20 and 51,290.

Matched WebGL frames in Chromium at Pine and Central, facing down Pine toward Central, compared with b0284d3. These samples include all triangle draws and the driver mirror refresh. They precede the final two end triangles per visible hedge.

| Integra by day | Earlier draws | New draws | Earlier triangles | New triangles |
| --- | ---: | ---: | ---: | ---: |
| 844 × 390 chase | 473 | 478 | 2,512,876 | 2,532,844 |
| 320 × 480 chase | 399 | 404 | 2,136,458 | 2,155,890 |
| 1024 × 660 driver | 1,184 | 1,192 | 4,308,473 | 4,359,593 |
| 844 × 390 on foot | 298 | 302 | 1,978,936 | 1,998,574 |

The 844 × 390 chase view used 427.3 MB of JavaScript heap before and 427.6 MB after. The controlled cold entries took 55.1 and 114.3 seconds. A single frame including readback took 57.6 seconds on the second run. Other software WebGL sessions and tests competed for CPU at different times, so elapsed times cannot establish a change in frame rate or startup cost. Physical phones and hardware GPU timings remain open.

The finished hedge geometry in Chromium with Mesa llvmpipe at 844 × 390 produced 478 draws and 2,532,862 triangles in the same chase view. The two frame readbacks took 2,040 and 1,849 ms. The resolved hedge ends added 18 triangles to that view. A 768 × 1024 touch viewport produced 407 draws and 2,202,446 triangles. The 1366 × 768 desktop view produced 457 draws and 2,501,462 triangles. These are software renders under concurrent load. The difference from SwiftShader cannot be attributed to the street changes.

## Central Avenue street trees and paths · 2026-12-30

The curb map grew by 20 KiB. The trees reuse the hedge texture and material with one new instanced mesh. The Central signs use a 512 × 384 atlas. In Chromium with Mesa llvmpipe, an Integra facing Birch 24 m before the first path gave these full frame counts relative to `3d8bfbb`.

| Day view | Earlier draws | New draws | Earlier triangles | New triangles |
| --- | ---: | ---: | ---: | ---: |
| Chase 844 × 390 | 721 | 725 | 2,658,328 | 2,713,136 |
| Chase 320 × 480 | 515 | 519 | 1,986,856 | 2,041,628 |
| Driver 1024 × 660 with mirrors | 914 | 917 | 4,152,466 | 4,271,730 |
| Walking 844 × 390 | 627 | 631 | 2,232,460 | 2,285,906 |

Chase heap went from 429.6 to 430.0 MB. Controlled page entry took 67.1 and 68.1 seconds. Four synchronous frame readbacks had medians of 1,405 and 2,055 ms. The latter run shared CPU with a second renderer and the build. These software numbers measure the test environment. Hardware frame time and mobile memory remain open.

## Parked vehicles on Central

Eight parked vehicles share the existing fleet renderers. In the matched Integra chase view the 844 × 390 frame now took 749 draws and 2,754,342 triangles. Relative to the empty bays at `ec3d28e` this is 24 more draws and 1.5% more triangles. The 320 × 480 view rose from 519 to 537 draws and from 2,041,628 to 2,071,146 triangles. Heap readings for those two layouts were 430.1 and 430.3 MB respectively.

Two concurrent llvmpipe sessions and the build shared four CPU cores. The new page took 128.8 seconds to enter and four frame readbacks took 3,925, 3,553, 4,755 and 3,673 ms. The first build on this machine entered in 67.1 seconds with one browser. Compare geometry and draw counts under these conditions. Frame timing on a dedicated GPU and an actual phone is still needed.

## Vista Road crossing at Central

The 844 × 390 Integra view approaching Vista on Harbor drive rose from 728 to 729 draws and from 2,667,332 to 2,667,892 triangles. The warning signs share one 256 × 384 texture. The ramps reuse the existing corner mesh. These frames were taken 21.88 m and 21.31 m from the intersection center with traffic active, so the draw totals describe adjacent positions on the route. Both captures came from Chromium with Mesa llvmpipe.

The Sierra in rain with the parked vehicles at `f959a9c` used 1,174 draws and 2,209,398 triangles in the 844 × 390 chase frame. With mirrors in the 1024 × 660 cab frame, that became 1,282 draws and 4,034,236 triangles. The second view includes the wet windshield and mirror passes.

Additional daylight views of the second block at `f959a9c` used the same software renderer. Each row covers one full frame, including secondary passes. The desktop and touch presets use different rendering settings.

| Chase view | Draws | Triangles | JS heap |
| --- | ---: | ---: | ---: |
| Integra desktop 1366 × 768 | 609 | 2,229,022 | 429.7 MB |
| Sierra tablet 768 × 1024 | 966 | 1,476,948 | 425.0 MB |
| Sierra phone 390 × 844 | 934 | 1,390,565 | 425.5 MB |

## Runway Overlook on Birch Lane

The comparison used the same camera and vehicle position at the start of the parking strip. It covers the first shelter build against `470fd00`, before the final fence sign and paving adjustment. Local Chromium used Mesa llvmpipe. Counts include all passes for the frame.

| View | Draws before | Draws after | Triangles before | Triangles after |
| --- | ---: | ---: | ---: | ---: |
| Daylight chase 844 × 390 | 474 | 475 | 2,199,350 | 2,203,124 |
| Daylight driver 1024 × 660 | 1,248 | 1,250 | 3,657,219 | 3,664,767 |
| Night rain Sierra chase 844 × 390 | 910 | 911 | 1,701,510 | 1,705,288 |
| Night rain Sierra parked 844 × 390 | 911 | 912 | 1,706,300 | 1,708,712 |

The two new parking rows add 4,096 bytes to the R8 curb lookup. The sign sheet grew from 512 × 768 to 512 × 1024, an extra 512 KiB at RGBA8 before mipmaps. No extra sampler is needed. The driver frame included 179 and 180 mirror draws, respectively. The chase frame used 428.8 MB and 433.5 MB of JS heap. Entry took 48.1 s and 102.8 s. The second run shared four cores with another city drive and the full test suite. CPU scheduling and software shader compilation make these two times unsuitable for inferring a change in loading performance.

The final sign and paving adjustment kept the daylight chase at 475 draws and 2,203,124 triangles. The view from the north bench used 573 draws and 1,681,460 triangles after the change, compared with 574 and 1,681,524 in the first shelter build.

### Birch Lane crossings

In an 844 × 390 emulated phone view from Central Avenue, splitting the airfield curb initially raised visible static scenery from 719,528 to 789,512 triangles. The long curb sections enlarged the bounds of two distant 720 m tiles. Grouping long rails and curb edges in their own batch brought the same scenery check to 719,960. The ramp and corner meshes share their material. The new crossing signs reuse Vista’s texture and draw.

Chromium and Mesa llvmpipe rendered the following views of the Integra. Totals include all passes.

| View | Previous draws | New draws | Previous triangles | New triangles |
| --- | ---: | ---: | ---: | ---: |
| 844 × 390 approach | 643 | 646 | 2,254,614 | 2,255,094 |
| 320 × 480 approach | 493 | 496 | 1,855,709 | 1,856,237 |
| 844 × 390 looking across Birch on foot | 464 | 468 | 1,166,978 | 1,167,522 |

Heap at the first view was 430.1 and 432.4 MB. Entry took 60.1 and 121.1 seconds. Median synchronous frame readback was 1,231 and 2,509 ms respectively. The second run shared the four software rendering cores with other checks. These timings include GPU synchronization and cannot establish a frame rate for a phone.

### Street paint

At the Birch checkpoint there were 376 signal arms, 263 stop approaches and four priority crossings. The previous geometry used 4,209 boxes for these markings, or 50,508 triangles before culling. The new layout uses six bytes per road vertex and no additional texture. The city still consumes the same seeded random sequence without painting 30,000 flecks on an offscreen canvas.

In the same 844 × 390 Integra approach, the scene went from 646 draws and 2,255,094 triangles to 646 draws and 2,254,734 triangles for all passes. The 320 × 480 view changed from 496 draws and 1,856,237 triangles to 496 and 1,855,949. The larger saving is outside this view. Heap on approach was 429.9 MB. Entry took 108.5 seconds and median readback was 2,801 ms in shared llvmpipe. The fragment work needs a physical GPU comparison.

### Depot Road

The Integra faced east on Depot Road. These are complete scene counts including mirrors and shadows where active. The earlier build was c10bddd. Both captures used the same starting pose, input sequence and simulated time in Chromium.

| View | Earlier draws | New draws | Earlier triangles | New triangles |
| --- | ---: | ---: | ---: | ---: |
| Daylight chase, 932 × 430 | 594 | 599 | 2,227,116 | 2,236,170 |
| Driver, 1280 × 720 | 746 | 751 | 3,748,098 | 3,699,318 |
| Night rain, 844 × 390 | 602 | 607 | 2,337,084 | 2,346,106 |

The 512 × 192 destination board uses one canvas texture for both locations. The chase view used 428.6 and 429.1 MB of JavaScript heap. Time to the first active scene was 134.3 and 87.4 seconds on the shared llvmpipe host. Those times include software graphics initialization and variable CPU contention.

### Local lane markings and stop lettering

The two-way lines use the existing road material and block coordinates. In the matched 1280 × 720 chase view, the lane change alone retained 554 draws and 2,183,034 triangles across all passes. The driver view recorded 749 draws and 3,699,182 versus 3,699,174 triangles. Driver-view JavaScript heap was 435.6 versus 430.4 MB. Shared software rendering gave median frame readbacks of 1,586 and 4,170 ms under different loads. The isolated comparison below repeats the scene with the final markings and gardens.

Integrating the STOP words removes a 256 × 256 image and a batch of 263 separate quads. The first Depot Road comparison after that change used 553 draws and 2,154,167 triangles at 932 × 430, including the extra passes. The daylight capture used exactly the same draw and triangle counts after repairing the plain texture coordinates.

### Crown Green

Two local runs with the same Integra, pedestrian and traffic starting positions compared 86a81a8 and the park update. On a 932 × 430 emulated screen the northbound chase view used 476 draws and 1,839,400 triangles before planting and 477 draws and 1,843,798 afterward. The increase is 0.24% in that view. At the garden entrance on foot, the counts were 476 and 1,583,720 versus 477 and 1,590,162. The five signs share a 512 × 740 canvas texture. The benches, planters, sloping entrances and trees use the city batches.

The northbound view used 425.7 and 425.9 MB of JavaScript heap. Time to the first active scene was 139.9 and 142.6 seconds in shared software rendering with concurrent tests. The developer machine does not model a physical phone GPU.

### Depot Road in separate browser runs

With other builds and tests stopped, a fresh browser loaded each local build at the same 1280 × 720 position in daylight. Both runs used an Integra in chase view. Counts include the additional rendering passes. Each median uses the last eight of ten timed frame readbacks.

| Build | Draw calls | Triangles | JS heap | First active scene | Median readback |
| --- | ---: | ---: | ---: | ---: | ---: |
| Depot sidewalk · 1f96ac3 | 554 | 2,183,034 | 429.7 MB | 69.9 s | 1,664 ms |
| Markings and Crown Green · fc92c67 | 554 | 2,187,198 | 429.7 MB | 56.3 s | 1,306 ms |

The revised scene added 4,164 triangles (0.19%). The large timing difference under concurrent load did not recur. Both runs used Chromium with llvmpipe software WebGL and synchronous pixel readback. Individual readings overlap. A single run per build cannot establish a speedup or predict hardware frame rates.

### Harbor Drive crossings

These captures use the same daylight approach to Harbor Drive from Union Square in the Integra. In each 844 × 390 browser run the car stops at the sign and waits for traffic. The counts include the additional rendering passes and, in the driver view, the mirrors.

| View | Draws before | Draws after | Triangles before | Triangles after |
| --- | ---: | ---: | ---: | ---: |
| Chase, 36 m to the turn | 392 | 396 | 1,470,545 | 1,488,577 |
| Chase, 19 m to the turn | 397 | 401 | 1,481,083 | 1,499,115 |
| Driver, 18 m to the turn | 957 | 959 | 3,160,039 | 3,161,431 |

The crossings, signs and graded pavement added about 1.2% to the chase view and 0.04% to the driver view by triangle count. Both builds used the same software renderer. These simultaneous drives were used for geometry comparisons only.

### Sierra at Union Square in night rain

A separate pair of runs used 7d22a34 and ff604a7 at the same position before the Harbor Drive stop sign. Both started in a new browser and presented a 1280 × 720 chase view. Each readback includes the cost of waiting for software WebGL. The median excludes the first two of ten observations.

| Build | Draw calls | Triangles | JS heap | First active scene | Median readback |
| --- | ---: | ---: | ---: | ---: | ---: |
| Before the pier crossings | 824 | 962,585 | 424.6 MB | 59.3 s | 1,003 ms |
| With the pier crossings | 828 | 980,617 | 424.3 MB | 58.2 s | 871 ms |

At 320 × 480 the same change took the total from 816 to 820 draws and from 992,603 to 1,010,587 triangles. At 768 × 1024 the Sierra driver view with mirrors used 1,112 draws and 2,206,074 triangles before the change and 1,115 draws and 2,207,442 triangles after it. These are single runs per build with llvmpipe. The ranges overlap. There is no evidence here for a hardware frame rate or speedup.

### Three pier service windows

On foot in daylight at 844 × 390, the same camera positions on ff604a7 and the counter update gave the following full frame counts. The two walks started at the same parking spot and used the same control sequence.

| View | Draws before | Draws after | Triangles before | Triangles after |
| --- | ---: | ---: | ---: | ---: |
| Salt & Fin after the reply | 79 | 80 | 383,338 | 385,924 |
| Alder Coffee before ordering | 75 | 76 | 341,350 | 345,572 |
| Alder Eye ticket desk | 64 | 65 | 311,952 | 314,538 |

The extra draw is the shared board mesh. The changes to the local instance batches include the removal of the placeholder jars at the three booths. The new 1024 × 768 RGBA texture needs 3 MiB at the base level or approximately 4 MiB with mipmaps. These are estimated texture sizes. The measurements above do not include physical GPU memory or hardware timing.

### Harbor Drive lighting and shelter in rain

The same Sierra stop on Union Square was repeated with the new counters, awnings and approach lights. The comparison starts at ff604a7 with the crossings already in place.

| View | Draws before | Draws after | Triangles before | Triangles after |
| --- | ---: | ---: | ---: | ---: |
| Chase at 1280 × 720 | 828 | 829 | 980,617 | 983,721 |
| Chase at 320 × 480 | 820 | 822 | 1,010,587 | 1,013,927 |
| Driver and mirrors at 768 × 1024 | 1,115 | 1,114 | 2,207,442 | 2,213,264 |

With the counters already in place, shelter and lighting left the draw count at 84 during the chowder conversation and 80 at the coffee window. At Salt & Fin the total fell from 430,324 to 429,588 triangles after the vendor put away the umbrella. The browser shared the machine with other checks during the latest captures. Use these counts to compare visible geometry only.

### Alder Fuel driveways

In Chromium at 844 × 390 with an Integra leaving pump 3 in daylight, the first chase frame submitted 545 draws in both builds. Triangles went from 2,173,729 to 2,175,045. At 24 m the counts were 556 draws in both builds and 2,226,337 to 2,227,653 triangles. These are whole-frame counts including extra passes, measured before the final lamp aim adjustment. The guide boards share the existing sign batch. Its atlas grew from 256 × 256 to 384 × 640, about 0.92 MiB more for uncompressed RGBA with mipmaps. Software WebGL and stepped driving provide no phone frame-rate reading.

### Union Square lighting

The 37 fixtures use the shared street batches, baked ground light and the existing limit of four street lamps affecting a vehicle. The largest spacing along Union Square between Willow Street and Harbor Drive is 32.84 m. The two new sets of signal bases use the existing hardware batch. Correcting the route atlas also preserves the original speed limit text baseline.

Two matching Sierra frames at 844 × 390 in night rain include shadows and other render passes. At pump 3 the before and after frames both submitted 972 draws. Triangles increased from 1,630,183 to 1,639,113. After pulling forward 24 m, 984 draws submitted 1,690,531 and 1,698,599 triangles respectively. This comparison includes the station signs, ramp changes and lamps. Software rendering with a stepped clock and concurrent runs cannot establish hardware frame rates.

At the Crown Avenue approach, the 844 × 390 driver view through the wet windshield and mirrors went from 1,221 to 1,224 draws and from 3,662,008 to 3,688,278 triangles. Both samples were taken 953 m before the turn onto Harbor Drive. Traffic moves independently, so the difference includes any changes in nearby vehicles and pedestrians.

### Tamarack Point from Union Square

At the same Sierra starting point near Linden Street, compare dd3f477 with the lobby windows and the lower entrance plates. Both runs used rain at night, DPR 1 and Chromium on llvmpipe. These counts include other passes such as shadows and mirrors. The new rooms share glazing and planter geometry and use the existing room visibility range.

| View | Draws before | Draws after | Triangles before | Triangles after |
| --- | ---: | ---: | ---: | ---: |
| Chase, 1280 × 720 | 1,000 | 1,010 | 1,585,630 | 1,609,274 |
| Chase, 320 × 480 | 914 | 923 | 1,319,002 | 1,341,462 |
| Driver with mirrors, 768 × 1024 | 1,098 | 1,113 | 3,240,638 | 3,284,154 |

The three views added 1.0 to 1.4% more draws and 1.3 to 1.7% more triangles. In the desktop sample, JS heap after the readbacks was 427.8 and 428.5 MB. A 512 × 80 sign costs 160 KiB of RGBA pixels before mipmaps. The city paints these maps on approach and reuses them for identical names and finishes.

Elapsed load through the first controlled frame was 153.9 and 81.3 s. Median forced readback time for the final eight of ten desktop frames was 5,310 and 4,338 ms. Other builds and browser runs shared CPU time in different proportions. The timings are diagnostics only. Hardware frame rates, GPU memory and physical phones remain unmeasured here.

### Marina Way and the Ridge Highway approach

The ten extra speed panels on Union Square add 20 triangles to the existing sign mesh. Posts and bases use the existing street batches. The signs share the existing atlas. In each direction the before and after driver captures were within 0.2 m of one another on the road. Both used an 844 × 390 viewport in Chromium with software WebGL and included the mirrors.

| Driver view after crossing Marina Way | Draws before and after | Triangles before | Triangles after |
| --- | ---: | ---: | ---: |
| Sierra toward the pier, night rain | 1,260 | 2,654,135 | 2,664,031 |
| Integra toward downtown, daylight | 979 | 3,547,087 | 3,542,287 |

Changes in nearby traffic and culling affect these totals. The largest difference in submitted triangles was 0.37%. A separate daylight drive in the Integra measured 1,111 draws and 4,087,337 triangles at Westview, then 1,077 draws and 3,728,467 triangles after the taper. A driver capture on Library Street in Pine Hills reached 5,027,295 triangles including other passes. Profile this part of the trip on hardware before increasing the number of distant buildings or vehicles in view.

### Window displays and taxi stands on Harbor Drive

The two street entrances initially put the static city at 651 meshes. Grouping the eight glass panels across both addresses and sharing one set of entrance planters brought that count to 649. The existing limit is below 650. A single taxi sign mesh now carries 80 faces across 20 bays. Both curbs use the same 1,024 × 528 destination atlas. The symbols on the moving taxi roofs remain independent.

The window displays stop drawing beyond 86 m. In walking range of a door, the full room replaces the display. When returning through that door, the room stays allocated until the walker leaves the entrance area. The interaction check compares the actual room object across both directions of travel. It also checks that the group is empty again as the player walks away.

### Route guidance at Westview Drive

A separate Node survey updated directions once per metre from the paved stretch below Cedar Pass to Westview. It tested 3,200 positions each for Pine Hills, Crown Center, Alder Fuel and Harbor Pier. None of the 12,800 updates increased the distance remaining or lost the first city turn. The first segment midpoint stayed within 0.26 m of the lane centre and at least 1.57 m from either stripe centre. The survey followed the painted lane mathematically. It did not drive the cars or measure frame rate.

### Harbor Drive captures

The comparison started at 1acc0fd and used local production builds. The Sierra and Integra each travelled 158 m through the two junctions in Chromium. The frames below include all passes, including mirrors in Driver view. Each pair used the same direction, 844 × 390 viewport and camera. Small differences in position and traffic remain. These moving captures preceded the addition of the fourth face to each projecting taxi sign.

| Frame | Draws before | Draws after | Triangles before | Triangles after |
| --- | ---: | ---: | ---: | ---: |
| Sierra in night rain, chase | 1,001 | 1,011 | 1,419,037 | 1,476,541 |
| Sierra in night rain, driver | 1,233 | 1,236 | 2,466,197 | 2,537,823 |
| Integra in daylight, chase | 496 | 504 | 1,770,647 | 1,826,139 |
| Integra in daylight, driver | 794 | 806 | 3,360,194 | 3,436,128 |

The parked view used a fresh browser for each build, night rain, the Sierra and a saved spot opposite the pier. The second build included all four sign faces and the closed-door room change. The 1,280 × 720 chase view went from 981 to 992 calls and from 1,431,327 to 1,471,613 triangles. Live WebGL textures went from 44 to 46. After sampling, the reported JavaScript heap went from 427,562,249 to 427,695,430 bytes. This excludes browser and GPU allocations.

Initial load through the first road update took 59.4 s before and 76.5 s after. After two warm-up frames the median of five forced readbacks rose from 1,798 to 2,068 ms. The individual times ranged from 1,207 to 2,321 ms before and 1,687 to 2,920 ms after. These are software WebGL runs on a shared CPU. Both timings were slower on the second run. Repeat the comparison on physical hardware before drawing conclusions about frame rate, especially on phones.

### Westview crossing cost

Two matched 844 × 390 daylight chase frames on the descent had the same draw counts before and after adding the signs, ramps and fourth lamp. At 63 m from the intersection centre the frame used 884 calls and went from 2,983,061 to 2,983,619 triangles. At 19 m it used 894 calls and went from 3,006,103 to 3,006,661 triangles. Both increases were 558 triangles across all passes. At the highway boundary the striping lives in the terrain material, so it has no extra geometry. These counts do not include a measurement of fragment shader time.

### Waterfront foot traffic

The two pedestrian routes use the existing character batches and add 32 bytes of float data to a shared traffic snapshot. Only the two approaches nearest the pier have new walkers. The in-car pedestrian search radius grew from 11 m to 27 m. Before sampling the curved path, the brake controller excludes people farther away than the vehicle and pedestrian can travel within the search window. Check this additional CPU work in crowds on a physical phone.

In the two 844 × 390 downhill comparisons the same stopped Integra at the top of the grade used 878 draws and 2,690,925 triangles before opening the map. Immediately after closing it the frame used 879 draws in both builds. Totals were 2,690,673 triangles with the gamepad waiting for neutral and 2,690,677 with the driver's brake engaged. These comparisons preceded the two new Harbor Drive pedestrians.

### Alder Fuel displays and sidewalk detours

The pedestrian detour reuses walking meshes. The space check runs on a nearby route when a stationary nose overlaps it. The first placement check only runs when a circuit enters the active area or the simulation clock jumps. Normal motion uses the existing step budget.

The meters add 192 rows to the existing 512 px wide station sign sheet, or 384 KiB of RGBA pixels before mipmaps. The atlas uploads once. Changing the amount edits texture coordinates. In paired daylight Chromium views at pump 3, the ready screen used 91 live texture handles on both builds. The walk to the meter ended at 146 in both.

| Integra view | Calls before and after | Triangles before | Triangles after |
| --- | ---: | ---: | ---: |
| Ready, 844 × 390 | 1,108 | 2,489,234 | 2,489,842 |
| Dispensing, 844 × 390 | 1,119 | 2,516,776 | 2,517,384 |
| On foot, 844 × 390 | 509 | 1,999,692 | 2,000,300 |
| On foot, 1280 × 720 | 453 | 1,800,510 | 1,801,118 |

The first road update took 136.58 s before and 119.89 s after while two other browser scenes were running. At the desktop capture the reported JS heap was 443.0 MB before and 434.4 MB after. Earlier heap readings varied with collection. These timings come from concurrent software WebGL runs and cannot establish a speedup or a physical device frame rate.

### Return to Pine Hills

These 844 × 390 chase frames include all WebGL triangle draws, including auxiliary passes. The cars, weather, traffic and stage of development differed. The table records the workload encountered during the two trips.

| Capture | Integra daylight calls | Triangles | Sierra night rain calls | Triangles |
| --- | ---: | ---: | ---: | ---: |
| Harbor Drive parking bay | 538 | 2,164,218 | 937 | 1,473,206 |
| Highway taper | 448 | 1,725,233 | 881 | 1,224,877 |
| Above Westview | 400 | 1,570,550 | 831 | 1,068,849 |
| Pine Hills arrival | 521 | 2,617,748 | 938 | 2,109,422 |

The driving controller advanced intermediate simulation frames without submitting a complete image. Elapsed wall time for a trip is unsuitable for reporting gameplay FPS. The tall geometry counts at the city end of the trip warrant GPU profiling on mobile.

### Ridge Highway traffic and the Cedar Pass turn

The initial traffic packet grew from 2,211 to 2,247 road users with transit enabled. The six-float records grew from 53,064 to 53,928 bytes. On this shared Linux host, Node ran the previous and updated traffic steps in alternating order, reversing the order for the second pair. Each run warmed up for 240 ticks. Across 60 groups of 24 ticks per build, the median process CPU cost per 50 ms step was 8.32 / 7.92 ms and the 95th percentile was 21.82 / 23.24 ms. Other builds and the software renderer were active. These numbers include garbage collection and show variation at the slow end.

Local Chromium used Mesa llvmpipe with a stepped clock. Counts include all submitted passes in the captured frame. Heap figures are live JavaScript allocations in decimal MB. The first comparison used the initial turnaround paint. The second includes the directional sign, arrow and revised road guidance.

| Integra view | Draws before / after | Triangles before / after | Heap MB before / after |
| --- | ---: | ---: | ---: |
| Cedar Pass approach, 960 × 540 | 337 / 335 | 1,344,696 / 1,344,658 | 422.76 / 423.06 |
| Parked on the shoulder, 1280 × 720 | 334 / 332 | 1,334,810 / 1,334,834 | 421.16 / 423.56 |

The first pair took 61.83 / 65.54 seconds to reach the interactive page. Medians for five complete frames with a synchronous pixel readback were 2,178.7 / 2,159.0 ms. Parallel jobs made the later loading times much longer. These are software rendering measurements. The viewport and touch checks do not establish a frame rate on physical hardware.

### Paired running lights and sign visibility

In the 844 × 390 night rain approach from Westview the Sierra's chase view went from 906 draws and 1,273,038 triangles to 907 and 1,273,046. The added draw contained four lamp quads on one oncoming vehicle. In the driver view at the junction, including mirrors, the counts were 943 / 945 and 2,802,730 / 2,802,842. These runs used the initial light highlights, before revising the offsets of the wet streaks. Traffic moved slightly between captures.

An isolated 640 × 320 Chromium render in rain placed a car 34 m away. The two lamp regions had red-channel peaks of 224 and 224 on an eight-bit target. A wall covering one light gave 0 and 224, then 224 and 0 on the opposite side. Full cover gave 0 and 0. The rear pair went from 99 and 99 to 248 and 248 on braking. Both conventional and logarithmic depth produced those values.

A second run of the alternating traffic CPU comparison, with both browser drives still active, gave medians of 5.27 / 8.13 ms per step and 95th percentiles of 43.45 / 41.67 ms. The spread between runs exceeds the change measured in the first run. An isolated hardware measurement is still needed.

A survey from 1.35 m above the driving lane tested 27 points on each of 12 timber boards. Six paved approaches per board and four gravel approaches per board gave 1,512 rays. Before clearing the approaches, trees and other roadside objects intercepted 53 rays at Cedar Pass, Axle Twist, The Chute and Pine Camp. After relocation the same survey reported zero. The 5,250 firs still occupy 48 batches. Placement runs once when building each tile.

In the matching 1280 × 720 Cedar Pass view, the updated sign frames and planting kept 333 submitted draws and increased geometry from 1,304,212 to 1,304,500 triangles. The board at 40 m from the turn was fully visible from the original start.

### Salt & Fin

The first order builds five meshes. The cook shares the existing pedestrian batch. With the bowl on the counter, the first 844 × 390 night visit in software Chromium recorded 85 draws and 440,308 triangles across all passes. The spoon lift recorded 87 draws and 436,300 triangles. The camera moves during service, so these whole-frame figures include visibility changes. No tray is built for a player who drives past.

### Library Street by night

With the Integra parked in the same lane in rain, adding the traffic lamp pairs took the chase view from 548 draws to 549 across all passes. The driver view with mirrors went from 880 to 882. With the new storefronts, the chase view reached 551 draws and 2,387,667 triangles, down 736 triangles. The matching driver view reached 885 draws and 3,981,410 triangles, down 752. Used JS heap snapshots were 439.17 MB and 438.47 MB in the latter two driver views. These are single observations in 844 × 390 Chromium emulation with other tests running.

### Crown Avenue market doors

The first implementation used one more instanced mesh than the static city budget allowed. Both streets now reuse one eight-panel batch. The two 185 m visibility zones never intersect. The two new 1024 × 256 sign maps total 2 MiB of RGBA pixels before mipmaps.

The first walk in 844 × 390 Chromium compared the same saved curb position with the market doors first closed off and then connected. The second capture used the separate door batch, before the two streets began sharing it. Counts include all passes.

| View | Draws before and after | Triangles before and after | JS heap before and after |
| --- | --- | --- | --- |
| Looking along the sidewalk | 1,040 → 1,053 | 2,360,201 → 2,422,339 | 436.3 → 441.1 MB |
| Facing the store | 358 → 367 | 1,982,409 → 2,022,693 | 434.9 → 436.5 MB |
| At the door | 385 → 399 | 1,726,844 → 1,890,754 | 438.8 → 439.6 MB |

The largest increase is at the threshold where the full room loads. The old entrance showed a solid wall. Median synchronous frame and pixel readback over three samples went from 5.51 s to 6.61 s and initial load from 287 s to 363 s under concurrent software rendering and build jobs. These timings include contention on the four shared CPU cores. Mobile frame rate and loading time still need hardware measurement.

### Shop interior visibility

In isolated 844 × 390 WebGL views from the front of the room, Bay Produce went from 9 draws and 164,734 triangles to 7 and 123,612. Lemon Grove went from 9 and 166,570 to 7 and 122,960. Opening the back rooms restored 36,228 triangles in each hall. Three textures per room remained. The door plate map grew from 1,024 × 96 to 1,024 × 512, about 1.63 MiB more at RGBA8 before mipmaps. Only the active interior needs that map.

### Rear lamps

A 460 × 240 WebGL scene used the actual housing positions, road lights and wet reflections. In a dry brake application, the number of pixels with red above 60 out of 255 fell from 15,612 to 9,228 for the Integra and from 17,752 to 9,120 for the Sierra. With the new settings, dry peak red went from 57 to 131 when braking in the Integra and from 45 to 105 in the pickup. Both retained separate bright glints on the wet plane. On a wall 1.61 m behind the lamps, reverse lighting produced peak red values of 204 and 187 with the running lights on. The empty road needed one draw and two triangles. Adding the wall took that to two draws and four triangles in both versions.

These pixel readings compare the same surface, exposure and camera in software Chromium. They do not measure lamp output in candela.

Two night starts at the same point on Ridge Highway ended at the same brake location. Both frames used 409 draws and 1,574,625 triangles across all passes. JS heap was 434.6 and 431.3 MB. Load times were 390 and 209 s. The first three warmed software frame readbacks had medians of 3.52 and 7.51 s with other browser jobs running. To separate the lamps from the rest of the scene, a single browser alternated old and new lights for 20 measured pairs per car and surface. Dry medians changed from 36.05 to 21.60 ms for the Integra and from 29.45 to 32.15 ms for the Sierra. Rain changed from 20.55 to 36.60 and 31.85 to 27.75 ms respectively. The mixed results under CPU contention leave the effect on hardware frame time unresolved.

### Harbor Drive crossing warning

The warning reuses the gear indicator and the list of nearby pedestrians. Only people moving mainly across the lane use the longer forecast. A second position check runs in the same path loop. In the 844 × 390 night rain run the driver frame with the amber warning used 772 draws and 3,086,411 triangles across all passes, including 172 mirror draws. Traffic position changes between captures, so the figure describes that view only.

### A market transaction

The two daylight walks used the same saved Integra position and stopped at the same coordinates inside Bay Produce. At the apples the full scene used 327 draws in both builds and changed from 1,771,894 triangles to 1,770,922. At the counter the earlier room used 841 draws and 1,866,828 triangles. The new room with an apple and paper bag used 844 draws and 1,869,878 triangles. The register with its printed receipt at 320 × 568 used 281 draws and 1,265,424 triangles. Values include all render passes. Traffic and animation timing vary between walks.

The reported JavaScript heap at the counter was 440.7 MB before and 461.1 MB during the second walk. Initial load took 135 and 258 seconds respectively on shared software WebGL with different concurrent workloads. These are individual process readings. The second walk also rendered an extra view while carrying the fruit. Neither run measures physical phone performance.

The isolated Bay Produce counter took seven draws before and after the change at rest. Geometry fell from 123,612 to 122,640 triangles. With the apple on the plate, the live display and the printed receipt, the room used 12 draws and 123,786 triangles. The following medians include a synchronous pixel readback in Chromium on Mesa llvmpipe. Each group interleaved the three views over three warm-ups and twelve measured frames.

| View and concurrent work | Former counter | New counter, empty | Paid sale |
| --- | ---: | ---: | ---: |
| 844 × 390 during the test suite and drives | 310.4 ms | 398.0 ms | 330.4 ms |
| 320 × 568 during the test suite and drives | 153.9 ms | 164.5 ms | 265.0 ms |
| 844 × 390 during one drive | 96.9 ms | 97.6 ms | 85.2 ms |
| 320 × 568 during one drive | 72.5 ms | 50.0 ms | 54.2 ms |

The timing differences reverse under different loads. Check frame pacing on physical hardware before drawing a performance conclusion.

### Central Avenue return

Two 844 × 390 emulated Sierra runs reached the comparison frame at 23 mph in night rain, 134.50 m into the drive near Vista. The earlier scene used 899 calls and 1,992,864 triangles across all passes. The corrected scene used 897 and 1,996,840. Other traffic, lamp and streetscape changes also separate these two builds. The comparison checks the direction and placement of the parked cars.

### Daylight Sierra to Cedar Pass and back in rain

The continuous run on `1c085b7` captured 21 in-game views at 844 × 390. The Crown Center stop registered 1,494 calls and 2,168,594 triangles across all passes. Parking by Maple Place registered 996 and 1,726,894. A bowl at Salt & Fin registered 73 and 404,104. The Cedar Pass turn registered 761 and 758,216. The rainy approach to Meadow Road registered 1,226 and 2,291,256. Arrival at Pine Hills registered 940 and 2,136,957. This run advanced the simulation between captures using a stepped clock. It supplies no real-time frame rate.

## Crown Center from the market sidewalk

Matched local builds at `5b8516f` and `c0e6ddb` with the same parked Integra, clear daylight and touch emulation in Chromium. Counts include all submitted passes.

| View | Draws before → after | Triangles before → after |
|---|---:|---:|
| Across Crown Avenue, 844 × 390 | 594 → 591 | 2,256,966 → 2,292,162 |
| Fountain approach, 1280 × 720 | 270 → 270 | 1,234,302 → 1,262,782 |
| Library Street in night rain, 844 × 390 | 312 → 312 | 1,295,794 → 1,326,930 |

The fountain approach used 445.5 → 451.2 MB of JavaScript heap. One run to driving controls took 86.9 → 103.8 seconds under varying host load. A close view of the new water took 1,064.5 ms median across three synchronous pixel reads after one warm-up. These are software WebGL timings on the shared host. They do not establish device frame rates or a loading speed change.

The water brought the count of top-level static instance batches in the city test fixture to 650. Keeping the trees on the last 20 m of Southport Road with the rest of their block reduced it to 641. The 185 m detail batches and bounds computed from actual instance transforms remain separate.

## Crown Center lift and fountain recordings

At the lobby in night rain, the 844 × 390 view used 146 main draws in both recordings. Main triangles changed from 1,035,176 to 1,036,884. A 320 × 568 view changed from 761,872 to 763,432 triangles at 113 draws. The sky deck used 133 draws in both captures. These were stepped Chromium runs with software WebGL.

In an eight-second Chromium audio export, the revised fountain layer peaked at 0.046 of full scale. Turning through the same position reversed the 12 dB stereo difference. The wet spray and resonant layer together measured −49.38 dBFS on foot and −63.28 dBFS inside the car. The comparison recordings share a 16 dB playback boost.

## South Inlet field survey

The 168 × 126 grid uses 42,336 terrain triangles. The inspected field groups include 63,150 triangles for trees and windbreaks and 61,294 for structures, bridges and equipment. The road sign face adds two. The survey found a 35.98 m crest, zero height through the canal and pond samples and less than 0.1 mm of deviation across all 18 sampled farm pads. After adjusting the grade near two silos, the surveyed obstacles cleared the 1 in 50 approach check. This is a game clearance test. It does not establish airport suitability.

A stepped Chromium walk at 844 × 390 along Orchard Walk recorded 13 draws and 137,946 triangles in the primary view, 24 draws and 311,276 triangles across the frame in the pre-release build. Later changes added surface grain, fence collision and roof detail. The test used software rendering. A physical phone frame-rate measurement remains open.

## Port Alder A380 practice

Offline Chromium with software WebGL ran the A380 page extracted from the first signed package. The flight used the same runway mesh and pavement plan as the other city aircraft. At 844 × 390 the aircraft reached 5.05 m above the strip after travelling 1,145 m. It climbed to 41 m with gear selected up before the pilot selected a separate Final 36. The approach passed the canal at 138 kt. A tablet-sized chase view and a 390 × 844 stopped view checked rotation. With flare assist, thrust closed at 11.78 m and full braking after contact, the dry landing registered 244 ft/min. The aircraft stopped on centreline at city X −945.37 m with about 595 m of runway left. No JavaScript or WebGL errors were recorded. Controls used emulated taps and keyboard input. The browser stepped through frames. Physical phone frame rates remain unmeasured.

## Android package size and compatibility

The initial South Inlet build packages 46,171,120 bytes of game assets into a 13,073,347-byte signed APK including the WebView shell. All 76 assets matched the web release byte for byte, including five HTML entry points and 20 GLB files. The package passed alignment, v2 and v3 signature checks. The manifest declares API 26 minimum, API 36 target, OpenGL ES 3.0 and WebView, with no requested permissions. The second build kept the signing certificate and increased the Android version code. Local HTTP tests served every built resource from the browser ZIP.

The first APK was opened as a ZIP and its files supplied directly to offline Chromium requests at the Android appassets origin. An emulated 320 × 568 city view drew the Sierra and surrounding city. This checks the contents and request paths. The Java activity, Android OS, GPU compatibility and installation still need a device.

## South Inlet close views

A 1,536 × 1,152 map over 2,980 × 2,224 m gave the yard about 1.94 m per texel. The shared 1,024 × 896 inset covers 128 × 112 m at 0.125 m per texel. The garden and orchard share one 1,024 × 512 sheet. Neither image needs a network request.

A fixed 974 × 514 software WebGL view facing the first farmhouse measured 4 draws and 166,780 triangles in the old isolated scene. The detailed scene reached 208,073 triangles before splitting the farmyards into six batches. After the split and the entrance orchard it submitted 9 draws and 175,481 triangles. The barn view submitted 8 draws and 133,791 triangles. Draw calls increased to let off-camera farms fall out of view.

The full-game 1,024 × 690 approach on foot went from 175 draws and 945,157 triangles to 180 draws and 951,526 triangles in a reference run before extending the gravel to the sidewalk. The reported JS heaps were 445.8 and 447.1 MB respectively. These browser snapshots include traffic and other scenery. They do not establish frame rate, GPU memory or phone performance.

### Orchard Farm entrance and map

The signed build with the South Inlet map stop contains 46,192,899 bytes of game files. All 76 assets matched the build output, including 20 models in GLB format. The 13,085,635-byte APK passed archive integrity, alignment, v2 and v3 signature checks. The browser ZIP also served all 76 assets over local HTTP.

After adding the braced wooden entrance and sign, the same 974 × 514 isolated house view submitted 9 draws and 176,009 triangles. In the full city, the Orchard Walk entrance after extending the gravel measured 39 draws and 362,971 triangles across the frame, compared with 39 draws and 360,457 before. The gate survey still found zero obstructions in the 1 in 50 clearance check and zero pad corner errors above 0.1 mm.

### Furnished South Inlet farmhouses

Compared with `c670ac4`, the farm layer uses 12,569,779 bytes of distinct geometry buffers, up from 9,777,361 bytes, or 2.66 MiB extra. The count of distinct textures on these materials stayed at six. These figures count the raw typed arrays for vertex attributes and indices, excluding driver allocations, render targets and JavaScript objects.

| Fixed camera in the farm layer | Previous draws / triangles | Furnished draws / triangles |
| --- | --- | --- |
| Looking down the driveway from the lane | 11 / 181,561 | 16 / 176,647 |
| Facing the house from 28 m | 8 / 176,009 | 16 / 207,291 |
| On the porch at the door | 9 / 180,163 | 18 / 211,883 |
| Above the valley | 7 / 139,636 | 8 / 135,862 |

The table counts visible triangles and draws in the lowlands geometry with a 956 × 536 camera frustum, excluding the sky, city and extra passes. Replacing the far walls with exterior faces reduced distant geometry. At the porch the new work includes the furnished floors, transparent panes, moving door and frames. Only one of the eight plots draws the near rooms at a time.

### Looking out of Orchard Farm

At the dining seat (844 × 390, facing north), a controlled frustum comparison covering the airfield, district meshes, streets, waterfront and taxi stands went from 384 draws and 1,271,886 triangles to 328 draws and 533,178 triangles. This measures static submissions, excluding the farm, vehicles and render passes. The change limits the distance for city pavement and street fittings only when the walker is inside a farmhouse.

| Full browser frame at the dining seat | Draws | Instanced triangles | All triangles | JS heap |
| --- | ---: | ---: | ---: | ---: |
| Earlier limit, Integra parked | 721 | 1,176,722 | 2,135,320 | 448 MB |
| Revised limit, Sierra parked | 865 | 442,428 | 1,110,180 | 441 MB |

The full game captures use different cars and elapsed times. Total draw calls increased between those runs. The change in total draws cannot be attributed to the distance limit alone. Mean absolute differences in the two window samples were 0.62 and 0.004 per RGB channel on a 0–255 scale.

Chromium ran with software WebGL on a shared host. First city loads in these two runs were 158 s and 123 s. On the Integra walk, median frame time with a synchronous pixel read was 3,679 ms at the door and 1,869 ms on the sofa over three samples per view. These timings include software rendering and competing builds. Physical device performance and real-time frame targets remain unverified.

The revised signed Android package contains 46,219,170 bytes of web assets in 76 files, including 20 GLB models. All assets matched the production build byte for byte. The package uses the previous signing identity and version code 1798653460.

## Southport to the orchard

A controlled mobile Chromium run at 1024 × 694 measured the old and new approaches within 0.25 m of one another. In the first road build the chase camera submitted 327 draws and 1,498,105 triangles, compared with 327 draws and 1,503,741 triangles previously. JavaScript heap readings were 461 MB and 446 MB respectively. The driver view with the mirrors refreshing increased from 811 draws and 3,139,357 triangles to 895 draws and 3,208,894 triangles. Traffic state and braking differed, and the second drive had active navigation. These were software WebGL submissions before the final verge planting and stand. The controlled clock skipped rendering between sampled views. This run cannot measure native frame rate.

On the build with the cider stand and grass blend, the same chase view in files extracted from the APK was within 3 cm of the earlier position. It used 329 draws, 1,515,413 triangles and 441 MB of JavaScript heap. The first playable frame took 197 seconds on this shared software renderer. Four forced WebGL readbacks under load took 6.86, 8.89, 3.88 and 2.63 seconds each. These figures include software rasterization while tests ran on the same host. The 568 × 320 rainy pickup parking view submitted 749 draws and 826,113 triangles. No physical Android performance figures are available.

### Stone path

Matched 974 × 514 renders of the lowlands alone in Chromium showed 18 calls at the gate before and after finishing the stones. Submitted triangles rose from 223,047 to 223,527. The visitor bay used 19 calls both times and rose from 217,129 to 217,609 triangles. The soil uses one more sample from the existing 256 × 256 tile. These scene comparisons exclude the car, mirrors and city.

### Orchard planting

The 844 × 390 road runs used a stepped clock, an emulated gamepad and software WebGL in Chromium. Only sampled frames reached the GPU. A matched 1024 × 694 chase frame at the first fence differed in position by less than 1 mm between the two Integra runs. The whole scene went from 327 to 328 draw calls and from 1,499,009 to 1,516,881 triangles (+1.2%). The initial loads took 68.4 s and 78.6 s under different host loads. The second drive ran alongside a Sierra test. Neither startup time predicts phone performance.

The apple trees share bark, leaves and fruit on the existing sheet. The terrain adds a 1536 × 768 RG8 texture, 2.25 MiB before mipmaps and approximately 3 MiB with the chain. The foliage at the driveway is culled beyond 243 m. Fixed camera passes over just the farm used the following counts at 974 × 514.

| View | Draws before | Draws after | Triangles before | Triangles after |
| --- | ---: | ---: | ---: | ---: |
| Apple trees by the fence | 6 | 7 | 131,206 | 148,946 |
| Entrance drive | 17 | 19 | 187,757 | 213,501 |
| Visitor parking | 19 | 21 | 217,129 | 242,873 |
| Garden gate | 18 | 20 | 223,047 | 248,791 |
| Above the farm | 14 | 16 | 186,443 | 212,187 |

With the mirrors on at that first fence, the driver view went from 895 to 897 calls and 3,210,282 to 3,245,894 triangles. The JavaScript heap samples were 448.7 and 450.8 MB. At the farm entrance, the 844 × 390 chase frame went from 410 to 412 calls and 2,021,141 to 2,046,885 triangles. Synchronous pixel readbacks at the bay took 2,779 / 1,698 / 2,870 ms for the Integra and 2,279 / 1,179 / 2,062 ms for the Sierra at 568 × 320 in night rain. Other software WebGL scenes were running on the same host.

### Orchard views after camera filtering

At 974 × 514 in Chromium, the following isolated views of the farm used the same two tree meshes before and after camera filtering. Ten fixed views plus a return to the driveway showed zero pixels changing by more than 3 levels per RGB channel out of 500,636 pixels each. The set includes a runway approach. These counts exclude the player vehicle and the rest of the city.

| Camera | Draws both runs | All trees, triangles | Filtered, triangles |
| --- | ---: | ---: | ---: |
| First fence | 7 | 148,946 | 73,026 |
| Driveway | 19 | 213,501 | 163,495 |
| Visitor parking | 21 | 242,873 | 200,909 |
| Garden gate | 20 | 248,791 | 191,427 |
| Above the farm | 16 | 212,187 | 147,795 |

The 2,125 windbreak trees and 222 apple trees retain their transforms and colours in cell order on the CPU. This uses about 174 KiB for the extra arrays (19 floats per tree), plus cell bounds. The two GPU instance buffers keep their original capacity.

A separate 844 × 390 software WebGL run alternated all six possible orderings twice per view, with the rest of the simulator closed. Each cell below gives the median time in milliseconds across 12 renders with a synchronous pixel readback. The filtered run includes its camera check. These are isolated scenery timings on a shared CPU.

| View | Before planting | New planting, all trees | New planting, camera filtering |
| --- | ---: | ---: | ---: |
| Driveway | 208 | 241 | 257 |
| Visitor parking | 245 | 260 | 259 |
| Gravel track | 277 | 255 | 315 |
| Garden gate | 277 | 234 | 275 |
| Above the farm | 158 | 200 | 218 |

Filtering lowered submitted geometry. The run did not establish a frame time improvement. In particular, the driveway still cost about 24% more than the original farm in this isolated test. Full-game GPU timing on a phone remains open.

In the full simulator the final APK's web assets took 63.3 s to start on the test host. At the turn into Orchard Farm the Integra chase frame landed within 8 cm of both earlier runs. At 844 × 390 the original submitted 410 draws and 2,021,141 triangles, the planted version 412 and 2,046,885, and the filtered version 412 and 1,997,187. The last frame sampled 458 MB of JS heap. The view from the driver's seat on the approach included 149 mirror draws. Traffic, camera timing and startup state differed. The controlled clock skipped intermediate renders, so these comparisons do not measure frame rate.

## Pine Hills gardens and the first Harbor drive turn

These 844 × 390 Chromium captures use the web assets extracted from the signed APKs before and after the garden work. Both runs selected Harbor drive and used a stepped clock with a virtual gamepad. The captures include WebGL triangle submissions across all passes. Intermediate steps skipped drawing. The camera and traffic were live, so even a repeat from the same coordinates can show a different passing vehicle.

| Daylight view | Draws before | Draws after | Triangles before | Triangles after |
| --- | ---: | ---: | ---: | ---: |
| Pine Hills, chase | 495 | 503 | 2,461,752 | 2,460,188 |
| Pine Hills, driver and mirrors | 1,235 | 1,252 | 4,613,369 | 4,659,101 |
| Pine at Central, stopped | 515 | 523 | 2,618,884 | 2,615,462 |
| Right turn | 688 | 695 | 2,758,201 | 2,735,877 |
| Central at the footpath, chase | 721 | 723 | 2,758,782 | 2,743,888 |
| Central at the footpath, driver and mirrors | 994 | 1,018 | 4,625,682 | 4,613,222 |
| Stationary on the sidewalk facing 1566 Pine | 662 | 667 | 2,442,630 | 2,343,858 |
| Same spot facing the mailbox | 1,095 | 1,101 | 2,587,191 | 2,604,059 |

All six car samples matched to within 1 cm. Driver-view JavaScript heap at the starting point rose from 451.2 to 452.5 MB. At the sidewalk it rose from 449.9 to 452.6 MB. The city fixture has 649 direct instanced meshes. The first garden prototype had 663. Filtering shrubs and blossoms into two shared batches cut that to 645 before adding the two mailboxes and two carts. Tree and plant cutouts use one 768 × 256 RGBA sheet. The lawn contact texture uses 512 KiB before mipmaps. The address texture is 1024 × 1144 for 176 homes.

Three software-rendered frames facing the front walk, including synchronous pixel readback, took 2,821, 2,475 and 2,437 ms before, then 2,051, 1,796 and 1,414 ms after. The initial Integra drive took 61.5 and 96.8 seconds respectively to reach the road controls on this host. The later run shared CPU with another browser and tests. These timings do not establish a change in frame rate or loading speed on a phone.

### Filtering the garden trees

The preceding table describes the first planting build. Moving maple and fir placement into the shared camera selection preserved the two batches and skipped whole trees outside both views. A second drive from the signed build after that change gave the following submissions. The starting driver view sampled 453.7 MB of JS heap. Monitor draw overhead on real hardware, especially when the mirrors refresh.

| Daylight camera | Draws | Triangles after filtering | Reduction from first planting |
| --- | ---: | ---: | ---: |
| Pine Hills, chase | 503 | 2,415,654 | 44,534 |
| Pine Hills, driver and mirrors | 1,252 | 4,593,465 | 65,636 |
| Pine at Central, stopped | 523 | 2,565,198 | 50,264 |
| Right turn | 695 | 2,691,919 | 43,958 |
| Central at the footpath, chase | 723 | 2,689,934 | 53,954 |
| Central at the footpath, driver and mirrors | 1,018 | 4,550,642 | 62,580 |

In night rain before the final camera change, the Sierra driver frame at the start cost 1,557 draws and 4,081,927 triangles. The old crowns cost 1,540 and 4,034,623. At the Central footpath, the driver view changed from 1,308 and 4,152,238 to 1,322 and 4,142,178. The largest change in total triangles across the nine matched rainy views was 1.18% or less.

For a separate test, desktop Chromium rendered the same group of residential blocks at 900 × 510 with antialiasing, a plain road and no traffic. Each value below is the median of 12 software WebGL frames including a one-pixel readback after two warmups. The three versions ran in alternating order with the other browser tests stopped.

| Garden view | Earlier trees, ms | New trees, ms | New trees with filtering, ms |
| --- | ---: | ---: | ---: |
| Front yard | 93.7 | 128.6 | 127.2 |
| Porch | 96.6 | 134.9 | 120.2 |
| Road | 81.3 | 109.6 | 106.5 |
| Along the sidewalk | 68.8 | 113.8 | 112.0 |
| Night | 108.1 | 138.8 | 174.3 |

In the yard the filtered scene submitted 158,484 triangles in 27 calls, down from 183,982 in 27 calls at first planting. The original had 177,524 triangles in 23 calls. All eight test images matched the first planting byte for byte. The richer gardens still take longer to render than the original on this software renderer. Check overlapping foliage on mobile GPUs before extending this density to other districts.

### Round bales in the South Inlet fields

All 56 bales use the same mesh and 768 × 640 straw texture. Each farm submits its own instances so the camera can skip the other lots. In an isolated view across the two rows at Orchard Farm, draws increased from 12 to 15 and triangles from 182,005 to 184,437, including the short grass beside the track. Looking back from the wheel track, draws changed from 12 to 13 and triangles from 168,589 to 169,453. Each view used one additional texture. In the complete simulator at 1366 × 768, the walk to the front of the bales submitted 35 draws and 223,903 triangles. Looking the other way toward the house and cider stand submitted 241 draws and 1,423,843 triangles.

### Pine Hills greenway

Chromium used ANGLE with Mesa llvmpipe and a stepped simulation clock. The walking comparison starts with an Integra parked by the Union Sq gate at 844 × 390. Both builds followed the same steps. Numbers include all passes in the captured frame.

| Daylight view | Previous draws | Current draws | Previous triangles | Current triangles |
| --- | ---: | ---: | ---: | ---: |
| Pine Avenue stop line | 523 | 524 | 2,565,198 | 2,567,160 |
| Bench from the sidewalk | 996 | 990 | 2,535,671 | 2,538,943 |
| Looking through the gate | 987 | 982 | 2,524,943 | 2,532,544 |
| Beyond the gate | 856 | 850 | 2,068,063 | 2,069,449 |

The full city fixture has 643 instanced meshes, down from 649. Centering fir tiles on Library Street and keeping Southport’s outer fence pieces with their block saved submissions. The pavers share one material across the 16 gated paths. The four pairs of basins share one mesh and use the union of the main and rear camera views. The inactive water has no draw calls.

On the first stop at the arch, the Integra chase camera submitted 725 draws and 2,710,967 triangles. Its driver camera with mirrors submitted 989 draws and 4,536,816 triangles. At the gate on foot, repeated full-frame readbacks took 1.92–2.97 seconds in daylight and 1.47–2.96 seconds in night rain. The corresponding JavaScript heap samples were 465 MB and 461 MB. Starting the four road and walking sessions from unpacked APK files took 87–125 seconds each, including the first step. These software timings include competing jobs. They do not measure Android startup or gameplay FPS.

For a closer look, a separate 932 × 520 scene drew just the two blocks at the Union Sq gate. With other browser jobs closed, the camera alternated between the previous and current scenes. After two warmups per scene, the median of 12 draws with GPU readback increased from 116.9 to 153.7 ms facing the gate, 82.9 to 102.3 ms along the path, 115.3 to 131.1 ms facing the bench, 96.0 to 165.9 ms from the road and 113.3 to 158.5 ms at night. The texture count stayed at seven. The road view rose from 21 to 23 calls and 57,302 to 64,723 triangles. This is a local rendering cost on a software GPU. Profile foliage overlap and the wet stone shader on hardware before extending this planting to other blocks.

### Orchard Farm sunflower rows

From the same 974 × 514 WebGL camera beside the hay, the isolated valley rendered 164,457 triangles in 19 draws before planting. With the current crops, gate and lights it rendered 178,043 triangles in 25 draws. Texture counts rose from seven to nine. The 1,484 heads use one sheet shared with their leaves. A second surface holds the gate lettering. The new lamps reuse the post mesh and existing light batch.

With camera filtering disabled in both versions, the first field pass drew 250,811 triangles facing the gate from the end of the gravel loop. Keeping the close plants detailed within nine metres, reducing the distant geometry and spacing the wheat clumps brought that to 230,451 before installing the eight shielded fixtures. The fixtures add 288 triangles. The field batches use the same camera selection in the mirrors as on the road.

In Chromium with software WebGL, the first Android package loaded the simulated gamepad drives in 157.4 seconds for the Integra and 102.8 seconds for the Sierra. This includes the first stepped frame while other jobs were active. In the 844 × 390 daylight parking view, the Integra submitted 330 draws and 1,334,439 triangles, with three frame readbacks taking 1.88–2.96 seconds. In the 568 × 320 rainy night view, the Sierra submitted 762 draws and 830,623 triangles with readbacks of 2.06–3.02 seconds. These are different workloads and include synchronous readback. They do not establish a phone frame rate.

The sampled JavaScript heap at visitor parking was 470 MB in the daylight run and 453 MB in night rain. In the first daylight visit the cross path facing the field submitted 42 draws and 288,531 triangles. Looking back toward the barn and city from the same path took 636 draws and 2,028,931 triangles. The large increase when facing town makes that view a priority for distance culling. JavaScript heap measurements exclude graphics memory.

### Street views from Orchard Farm and Crown Avenue

A matched daytime walk from the Integra to the field side of the sunflower gate submitted 637 draws and 2,028,541 triangles looking toward the barn before filtering. With distant fittings and hidden crews filtered it submitted 607 draws and 1,636,377 triangles. Facing the flowers on the cross path stayed at 42 draws and 288,549 triangles. At the far end of that path, five synchronized software WebGL frames had median readbacks of 2,025 and 2,466 ms with different concurrent workloads. Those timings cannot establish a speedup.

On the first planted Crown Avenue build, the 1120 × 640 Integra driver view including the mirror went from 1,540 draws and 4,928,927 triangles to 1,521 draws and 4,668,237 triangles. The walk toward the shops went from 1,001 draws and 2,425,493 triangles to 999 draws and 2,355,681 triangles. These are Chromium submission counts including the other render passes.

### Packing house and market checks

In the first packaged build the daytime walk to the barn at 960 × 540 showed 541 draws and 1,289,722 triangles at the front elevation, compared with 562 draws and 1,537,476 triangles for the closed original. The two visits used matching camera positions with touch and keyboard overlays respectively. The camera in front of the rollers showed 109 draws and 858,417 triangles. The sample of JavaScript heap there was 463 MB. The five synchronized readbacks after an initial warmup in the lane had a median of 2,326 ms during concurrent testing on software WebGL.

In the 844 × 390 rainy Sierra visit to Crown Avenue, chase went from 1,630 draws and 2,461,296 triangles to 1,636 draws and 2,451,242 triangles. Driver including mirrors went from 1,877 draws and 4,326,193 triangles to 1,868 draws and 4,160,363 triangles. The shop and packing line lighting passes reuse the existing fruit meshes.

### Closed barn sight lines

An isolated South Inlet benchmark showed the equipment still being submitted through the closed front. Each of the two versions rendered at 960 × 540 in Chromium on the software GPU with a synchronous one-pixel read. The order alternated. Each median excludes the first two pairs and includes nine measured pairs.

| Camera | Before filtering | With closed doors filtered | Triangles before | Triangles after |
| --- | ---: | ---: | ---: | ---: |
| Visitor lane | 240.9 ms | 155.4 ms | 172,421 | 113,129 |
| Barn front | 197.2 ms | 152.9 ms | 172,365 | 113,073 |
| Barn front at night | 168.9 ms | 122.7 ms | 172,365 | 113,073 |

Each view fell from 17 to 15 draws and retained nine textures. The comparison isolates the visibility change between two builds of the new barn. The original solid building in an earlier run took 119.3 ms at the front and used 103,135 triangles. The new building still costs more geometry at this angle. The orchard, front trim, truck, farm sign and moving doors remain visible. No phone frame rate is inferred from this benchmark.

### Orchard Walk and the wheat fields

The original 1024 × 512 foliage sheet still covers tree crowns, bark, verge grass, wildflowers and standing grain. The shader moves the upper corners using the existing weather clock. No plant positions are uploaded per frame. The new groups beside each driveway cost 3,024 extra triangles per visible garden. On the ridge the narrower groups cover the same field and leave the same wheel tracks open.

### Veranda and entrance

A matched 960 × 540 WebGL render of the isolated farm layer from the front steps used 22 draws both times. The earlier build had 196,779 triangles and the new build has 200,535. This comparison includes the finer crops behind the house. At the door the counts were 21 draws in both runs, with 196,061 and 199,817 triangles. Both runs reported eight loaded textures at the door. The camera stayed fixed for each daylight and nighttime comparison. Figures exclude the rest of the city, UI and vehicle.

### Looking up the tractor track

The ridge uses 48 groups along each 64 m row. This keeps the same individual wheat heads as the first detailed version and removes 1,008 triangles from that view. Reducing cross stalks instead left visible gaps from above.

Chromium rendered just the farm at 960 × 540 on the software GPU. Each set cycled through all three builds with a rotating starting order. Medians cover 24 frames per build after three warm-ups and include a synchronous one-pixel read.

| View up the ridge | Draws | Triangles | Textures | Median |
| --- | ---: | ---: | ---: | ---: |
| Packing House (`01a55ba`) | 18 | 182,508 | 8 | 223.0 ms |
| First detailed wheat (`9da6a82`) | 18 | 187,584 | 8 | 259.8 ms |
| Evenly spaced wheat (`93d8bc8`) | 18 | 186,576 | 8 | 232.1 ms |

The final view still cost 4,068 triangles more than Packing House. Timing varied enough across runs for the first two builds to swap order. This sample gives no estimate of Android frame rates.

### Daytime walk in the full simulator

Chromium used the same 960 × 540 desktop viewport, Integra and daylight settings in both runs. The browser loaded the earlier game and then the extracted Android files at `93d8bc8`. The walk started in visitor parking. Measurements below are from the gravel lane between the wheat plots looking toward the road. They precede the dashboard and footpath change.

| Build | Startup | Main view draws | Main view triangles | All passes | JS heap sample | Median of 7 readbacks |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Packing House | 62.1 s | 24 | 215,338 | 50 draws, 403,553 triangles | 487 MB | 470.3 ms |
| Evenly spaced wheat | 59.5 s | 26 | 236,030 | 52 draws, 428,993 triangles | 474 MB | 470.7 ms |

These are individual software WebGL sessions with local assets. Startup includes the first game frame. Heap samples come from the browser at capture time. Running multiple builds and browsers simultaneously pushed one intermediate startup to 212.5 seconds, so that sample is excluded from the comparison.

The full ridge walk on build 1798676569 used 14 primary draws and 51,596 triangles at the foot of the wheel track, or 34 draws and 266,358 triangles across all passes. The median of seven synchronized reads was 578.3 ms. Turning back toward Port Alder from the crest exposed 606 draws and 1,681,259 triangles across all passes. The heap samples were 462 and 467 MB. Both views used Chromium software WebGL at 960 × 540. The city-facing view warrants further visibility work.

### From the wheat ridge to Alder Market

Chromium with Mesa llvmpipe, local production bundles, 960 × 540, daylight and clear weather. The first column uses the city at `a41bb2a`. Both runs use the Integra with the same seat, steps and camera angles. Counts include every pass, including mirrors in the driver view. The ridge pair uses a draw counter in a copy of the game. These comparisons precede the separate leaf detail pass below.

| View | Draws before → after | Triangles before → after | JS heap MB before → after |
| --- | ---: | ---: | ---: |
| On foot beside the Integra, looking down the wheat track | 629 → 630 | 1,930,021 → 1,708,841 | 455.0 → 455.4 |
| Same place looking back at the new bench | 209 → 211 | 1,039,388 → 1,041,064 | 458.6 → 459.6 |
| Alder Fuel driveway, chase camera | 518 → 520 | 1,986,933 → 1,888,395 | 455.7 → 457.1 |
| Driveway, seated driver with mirror refresh | 1,387 → 1,388 | 3,851,323 → 3,630,641 | 461.1 → 460.2 |
| Stopped at the pump | 534 → 536 | 2,018,795 → 1,919,399 | 462.5 → 465.4 |
| Facing the garden from the shop | 671 → 672 | 1,386,372 → 1,239,140 | 479.0 → 478.8 |
| Looking directly through the pergola | 172 → 165 | 1,075,454 → 875,476 | 484.6 → 480.5 |

The city view from the crest lost 221,180 triangles across all passes. Instanced geometry fell from 737,370 to 514,506 triangles. Distant district fittings accounted for 156,192 of that reduction and signal lenses another 66,816. The physical lights continue to cycle. The reverse view gains two draws for the foreground bench and flowers.

The median of six synchronized frame reads on the crest went from 2,725.5 to 2,729.2 ms. Browser start to the first interactive frame took 90.1 and 165.8 seconds at the crest and 107.1 and 151.2 seconds on the driveway. These software runs shared CPU time with builds, tests and other browsers. The runs measure work submitted to WebGL. Timing varies too much to infer a frame rate or a loading change on a phone.

### Apple rows and windbreaks

At 960 × 540 in the isolated farm layer, a fixed camera looking down the orchard used 25 draws before and after. Triangles rose from 216,471 to 219,495. A nearby branch view used 24 draws and rose from 186,419 to 189,443 triangles. The view over the two lanterns into the windbreak held at 18 draws and 166,704 triangles. The renderer reported the same number of textures in each pair.

The shared foliage sheet grew from 1,024 × 512 to 1,024 × 1,024. The extra RGBA8 data with mip levels costs about 2.67 MiB. The two-channel 1,776 × 768 shadow map adds about 0.47 MiB over the earlier 1,536 × 768 map. Those are estimated texture sizes. JS heap samples do not measure graphics memory.

With the new sheet installed, the four fixed cameras at the gate, among the stems, along the ridge and across the rows all showed movement under wind. In each camera, zero pixels changed when comparing two calm frames at different times or two windy frames at the same paused time.

The Sierra night drive used the signed build just before the final leaf pass in an 844 × 390 touch viewport. Crown Avenue in the rain used 1,627 draws and 2,316,035 triangles across all passes. The approach on Library Street used 890 draws and 1,308,027 triangles. At the dispenser the same chase camera used 980 draws and 1,442,568 triangles. The controls used an emulated gamepad and touch. The simulation clock advanced between captured frames.

On returning from the table, a driver frame in the Sierra with 170 mirror draws used 1,572 draws and 3,186,124 triangles in total. The final Android files loaded to an interactive Integra at the farmhouse in 101.8 seconds on the shared software renderer. The first view of the apple rows recorded a transient JS heap sample of 681.6 MB. The next photo beside the same row showed 459.0 MB. The 320 × 480 view at the gate used 41 draws and 247,809 triangles across all passes. The earlier build used 40 draws and 244,947 triangles at a slightly different walking position.

On the final walk, the 390 × 844 portrait view up the track used 30 draws and 205,814 triangles. At the top, the 960 × 540 view back toward Port Alder on foot used 607 draws and 1,469,503 triangles with 468.9 MB in the sampled JS heap. The Integra remained parked at the farmhouse, outside the near field. The comparison at the top of this section includes a parked car near the camera.

### Walking through Market Green

These 960 × 540 Chromium captures used the same pump position, walk and viewing directions before and after building the park. Counts include secondary passes. The first walk used the park build before the location hint and final adjustment to the grass edges.

| Day view | Earlier draws | Current draws | Earlier triangles | Current triangles |
| --- | ---: | ---: | ---: | ---: |
| Pergola aisle | 170 | 173 | 880,980 | 916,308 |
| Park entrance | 170 | 175 | 908,764 | 938,061 |
| Turn toward the pavilion | 315 | 318 | 956,276 | 972,207 |
| Centre of the park | 324 | 327 | 1,003,158 | 1,016,035 |

The centre capture used about 465 MB of JavaScript heap in both walks. The park uses the existing sign sheet and fountain instances. The building has one static mesh for the woodwork and roof. Lanterns use the city light batches and ground spill map.

At the gravel bend by the hay bales, the fixed 844 × 390 farm view went from 45 draws and 256,051 triangles to 51 draws and 262,193 triangles. The figures include the earlier stage of world loading. In the closer view at the brake the two counts were 46 and 47, with 258,983 and 263,097 triangles. These captures used the same route from the visitor parking space.

A four-frame readback on the shared software renderer had a median of 2,776 ms at the mill bend and 3,060.8 ms facing the pavilion from Airport Road. The timed load through the first controlled game frames took 174.3 seconds on the farm and 115.7 seconds at the pumps. These Chromium runs used llvmpipe alongside another browser and compilation or tests. They include GPU synchronization and heavy CPU contention. They do not establish a phone frame rate or isolated loading time.

### Mobile views from the Android game files

At 844 × 390 the Sierra was in the same position at the pump for both walks. The walk was in night rain. The separate drive toward the pier was in daylight. All figures include secondary passes. The new run used the files extracted from APK 1798681401 in offline Chromium.

| View | Earlier draws | Current draws | Earlier triangles | Current triangles |
| --- | ---: | ---: | ---: | ---: |
| From the pergola | 191 | 194 | 984,462 | 1,020,812 |
| Park entrance | 180 | 185 | 992,724 | 1,022,635 |
| Turn toward the pavilion | 239 | 242 | 911,811 | 927,742 |
| Centre of the park | 336 | 331 | 1,035,696 | 1,030,503 |
| Leaving the pump | 968 | 969 | 1,415,833 | 1,420,767 |
| Driver at the exit | 1,665 | 1,668 | 3,223,781 | 3,240,717 |
| Turning into Union Square | 1,072 | 1,072 | 1,721,688 | 1,723,756 |

The centre sample used 461.4 MB of JavaScript heap in the first walk and 490.7 MB in the second. On the same walk the sample fell to 461.9 MB after sitting down. The four readbacks at Airport Road had a median of 2,994.7 ms. The earlier and current loads took 67.5 and 154.4 seconds respectively under different levels of CPU contention. The driver view remains the most expensive, with 185 mirror draws in the current capture.

### From the visitor bay to the windmill

The Integra remained in the bay while the player walked along the bend. The baseline is the build before Market Green and the windmill. The current walk uses the game files from Android version 1798682392 with the duplicate verge removed. Chromium ran offline at 1280 × 720 in daylight. All passes are included.

| View | Earlier draws | Current draws | Earlier triangles | Current triangles |
| --- | ---: | ---: | ---: | ---: |
| Gravel at the wheat edge | 541 | 543 | 1,127,670 | 1,133,774 |
| Visitor loop facing the house | 679 | 681 | 1,712,204 | 1,718,308 |
| Field from the loop | 42 | 48 | 267,283 | 273,613 |
| Looking along the wheat | 40 | 46 | 245,087 | 251,417 |

At the gravel the sampled JS heap went from 458.1 to 459.7 MB. Removing the overlapping border saved 912 triangles in the field view. The shoots share the existing leaf texture and shadow map. The two first-frame loads measured 88.0 and 122.7 seconds respectively on the shared software renderer. Switching to night rain on the same walk at 960 × 540 used 51 draws and 310,685 triangles facing the mill.

### Orchard Farm return lane and lanterns

Compared with `f46c46c`, the following full game views repeat the walk from the same parked Integra. The first two use daylight at 1280 × 720. The last two use rain at night at 844 × 390. Counts include every pass submitted for the frame.

| View | Earlier draws | New draws | Earlier triangles | New triangles |
| --- | ---: | ---: | ---: | ---: |
| Along the return lane | 543 | 544 | 1,133,774 | 1,141,562 |
| Across the yard | 681 | 682 | 1,718,308 | 1,726,096 |
| At the bales | 65 | 65 | 546,063 | 551,727 |
| Facing the wind pump | 51 | 51 | 300,155 | 306,095 |

The JS heap at the lane sampled 459.7 and 458.9 MB. The first playable frame took 122.7 and 225.5 seconds on desktop and 62.6 and 161.4 seconds in phone emulation. The four frames at the pump ranged from 453 to 1,165 ms before and 2,161 to 3,405 ms after. Multiple browser runs and tests shared the software renderer during the new runs. These times require a separate check on a phone.

For a closer comparison, Chromium drew both versions of the lowlands at 640 × 360 with the same four cameras, alternating which version went first. Each median includes a one-pixel readback and eight measured frames per version after two warm-ups. The night camera uses the wet surface. The mill view kept the same number of draws. Each daylight view added one draw. Texture counts were unchanged at 9, 9, 10 and 12. Geometry counts went from 21 to 22 in the first pose and stayed at 25, 34 and 38 in the others.

| Lowlands only | Earlier median ms | New median ms |
| --- | ---: | ---: |
| Gravel close up | 667.0 | 489.3 |
| Wet yard at night | 494.7 | 408.9 |
| Farmhouse | 605.4 | 606.8 |
| Farm entrance | 1,081.2 | 799.1 |

These timings vary with contention and shader warm-up. The repeated geometry and submission counts are the most useful cost comparison here.

## Orchard Farm harvest and ridge

Compared the previous production build `607df75` with the web files extracted from Android build 1798686357. Both runs started the Integra in the visitor bay in clear daylight. A keyboard walk and the same changes in view size brought the player to the following points. Counts include all passes in the captured Chromium frame.

| View | Earlier draws | Updated draws | Earlier triangles | Updated triangles |
| --- | ---: | ---: | ---: | ---: |
| Visitor bay | 331 | 334 | 1,369,927 | 1,355,977 |
| Just past the cider stand | 86 | 89 | 600,943 | 591,737 |
| Facing the row | 45 | 48 | 316,697 | 307,491 |
| First apple at arm’s reach | 45 | 49 | 310,153 | 289,685 |
| Beside the sign | 47 | 53 | 311,545 | 316,337 |
| Garden entrance | 306 | 308 | 1,151,644 | 1,155,562 |
| Looking back at the barn | 466 | 466 | 1,645,799 | 1,641,833 |
| Looking toward the windmill | 238 | 240 | 1,223,991 | 1,228,425 |
| Through the open door | 135 | 136 | 781,883 | 773,747 |
| Hall lights off | 216 | 219 | 928,867 | 936,459 |

Beside the sign, only the second player had picked an apple. The bag was in view. At the first tree before picking, sampled JS heap was 457.7 MB and 457.8 MB. The two visitor bay starts took 125.5 and 141.3 seconds on this shared software renderer. Five readbacks at the tree gave median elapsed times of 955.9 and 2,155.6 ms. The house runs took 67.3 and 123.3 seconds to load and the five porch readbacks had medians of 2,236.1 and 2,524.8 ms. Parallel work differed across these runs. The night rain visit in the Sierra loaded in 145.5 seconds. These measurements include software rendering and scheduling contention. They cannot establish mobile frame rates.

Before adding new geometry, we compared parcel culling alone in ten 640 × 360 views of the lowlands. All ten PNGs were byte identical. The picking row adds a 768 × 336 sign texture, one shared apple geometry and one batch of branches, grass and leaves. The hills and sky together retained two draws, 28,930 triangles, a single texture and two geometries in the isolated 1000 × 336 views. The ridge surface uses more shader arithmetic. Eight alternating samples with a one-pixel readback took 130.8 and 111.8 ms looking from the porch, 75.7 and 119.8 ms facing the orchard and 53.7 and 87.8 ms over the crest. These last two views need particular attention on hardware.

A repeat of the ridge comparison took 22 samples per camera after two warm-ups. We measured both elapsed time and CPU time across the benchmark's Chromium processes. Elapsed medians were 48.4 to 55.3 ms at the porch, 56.9 to 61.3 ms facing the orchard and 51.8 to 63.7 ms over the crest. Respective CPU medians were 70 to 75, 90 to 90 and 80 to 100 ms. CPU totals can exceed wall time because the software renderer uses multiple threads. The new rock and vegetation detail costs most when the mountainside fills the frame.

For a second look at the farm, we alternated the older and updated lowlands at 640 × 360. The table reports the median of 12 samples after two warm-ups. CPU time covers the benchmark browser processes. The full city, car, weather particles and sky were absent. The wet scene uses wet surfaces and night lighting.

| Lowlands camera | Elapsed ms before / after | CPU ms before / after | Draws before / after | Triangles before / after |
| --- | ---: | ---: | ---: | ---: |
| First apple | 343.5 / 320.8 | 600 / 605 | 29 / 31 | 232,221 / 208,595 |
| First apple at night, wet | 416.9 / 563.3 | 740 / 955 | 29 / 31 | 232,221 / 208,595 |
| Orchard sign | 302.9 / 294.3 | 550 / 545 | 30 / 33 | 237,537 / 223,587 |
| Front gate | 324.2 / 317.8 | 575 / 570 | 23 / 25 | 224,615 / 228,533 |
| Barn and shade tree | 264.0 / 320.0 | 495 / 560 | 22 / 22 | 224,439 / 220,473 |
| Gravel lane | 282.3 / 276.3 | 475 / 530 | 20 / 20 | 209,199 / 205,233 |

The first set of eight pairs varied considerably under load. For example, a single updated frame facing the sign ranged from 364 to 1,402 ms. The drop in triangles is consistent at the first tree. Frame times need a phone check, particularly in night rain.

The final shader skips the reflection power calculation once a light’s existing falloff reaches zero. We alternated the previous release, the first harvest build and this change over 18 measured frames per view. At the first tree in wet darkness, CPU medians were 590, 685 and 575 ms. Wall medians were 330.9, 368.8 and 289.6 ms. Looking toward the pump, CPU medians were 545, 410 and 475 ms and wall medians were 285.0, 192.6 and 247.0 ms. Both final views measured below the old release in this run. The second view was slower than the first harvest build. In six fixed lowland views, including both wet views, the PNG files from before and after the shader change matched byte for byte. The final source also produced the same test bundle as the optimized prototype.

### Harbor Drive promenade

Compared with a76a18c, the web files grew by 11,055 bytes to 46,378,362. The apron and the wayfinding signs share no new external image downloads. Their canvas textures are generated at startup along with a 4096 × 32 one-channel contact mask. Both lantern groups use the same shader. Each visible pier uses one draw of 24 triangles for the reflections. Daylight with all lanterns off submits neither group.

In isolated Chromium WebGL captures at 640 × 360, the camera, lighting and time were fixed. Eleven images compared byte for byte before and after filtering rowing crews. Six more comparisons matched after filtering the sailboats, gulls and water rectangles. These include views across the ferry lane and from the pier. This checks visibility separately from the new surface details.

The same rainy night visit in Chromium started the Integra at the library-side bay. The first column of each pair uses a76a18c. The second uses the game files extracted from Android build 1798689622. Counts include other render passes such as the driver mirror refresh. Traffic and pedestrian positions can vary slightly.

| View | Draws | Triangles | JS heap in MB |
| --- | ---: | ---: | ---: |
| Chase | 603 / 609 | 2,160,583 / 2,101,234 | 462.4 / 460.3 |
| Driver | 835 / 849 | 3,064,505 / 3,110,211 | 461.1 / 466.6 |
| Crossing | 104 / 111 | 440,423 / 434,406 | 473.6 / 471.7 |
| At the water | 88 / 92 | 372,864 / 364,432 | 483.2 / 480.6 |
| Toward the pier | 337 / 345 | 1,235,310 / 1,241,450 | 479.7 / 478.4 |
| Bench | 87 / 92 | 375,144 / 366,983 | 479.8 / 478.4 |

Wall time from navigation to the first simulated drive step was 156.4 s before and 177.7 s after, including software shader compilation under concurrent load. In the updated build, five full frame readbacks after a warm-up at 1064 × 572 on the wet promenade took a median 1,434.5 ms. The driver view added 14 draws and 45,706 triangles while the chase view saved 59,349 triangles. This host used software rendering with competing workloads. Neither the load times nor these readbacks establish phone performance.

The isolated waterfront test alternated two builds over 12 measured pairs per view after two warm-up pairs. Wall time includes synchronous readback. CPU time sums the browser processes. The last two columns show resident WebGL resource counts after rendering each view in order.

| 640 × 360 view | Median wall ms | Median CPU ms | Draws | Triangles | Textures | Geometries |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Day walk | 161.5 / 203.6 | 125.0 / 150.0 | 42 / 48 | 97,930 / 101,830 | 10 / 14 | 27 / 34 |
| Rain at night | 166.9 / 198.2 | 150.0 / 185.0 | 42 / 49 | 97,930 / 101,854 | 10 / 14 | 27 / 35 |
| Landing | 195.1 / 161.4 | 115.0 / 120.0 | 42 / 44 | 91,492 / 82,613 | 11 / 15 | 32 / 40 |
| From the bay | 88.8 / 129.7 | 85.0 / 95.0 | 56 / 58 | 142,606 / 60,096 | 19 / 23 | 52 / 59 |
| Tree bed | 123.1 / 146.3 | 110.0 / 125.0 | 38 / 44 | 79,480 / 82,791 | 19 / 23 | 52 / 59 |
| Near the pier | 118.7 / 202.6 | 135.0 / 225.0 | 37 / 43 | 75,028 / 79,760 | 19 / 23 | 52 / 59 |

The view from the bay submits 82,510 fewer triangles. Trees, detailed seating and wet paving still cost time near the pier. The 12 updated CPU samples there ranged from 100 to 640 ms. Disabling anisotropic filtering on the leaves gave inconsistent results across the dry and wet views, so the sharper filtering remains. The waterfront cost still needs a GPU profile on an Android handset.

### Ridge Highway tire spray

At 844 × 390, the two 21 mph chase views of the Integra in night rain matched within 1 mm. The mean RGB channel values beside the left and right wheels fell from 85 to 27 and 60 to 19 on a 0–255 scale. The wet road behind the left lamp stayed at 45 while rolling and 75 under braking. Both builds submitted 465 draws while rolling, 466 while braking, 464 in daylight and 455 at rest. The new vertex shading adds a streetlight texture lookup inside the map and one float per trailing wheel. These counts do not establish GPU time.

### Westview to Cedar Pass

Matched daylight Chromium captures at the foot of Ridge Highway compare b548192 with the forest in 41eeff1. The latter used the game assets extracted from Android build 1798692099. The table counts instanced submissions, including the mirror refresh in Driver view.

| Integra | Earlier draws | Updated draws | Earlier triangles | Updated triangles |
|---|---:|---:|---:|---:|
| Chase 844 × 390 | 66 | 64 | 260,506 | 233,918 |
| Chase 320 × 480 | 58 | 56 | 262,620 | 226,462 |
| Driver 1024 × 660 | 338 | 335 | 2,088,048 | 2,053,412 |
| Walking 844 × 390 | 70 | 68 | 180,288 | 155,900 |

Including ordinary meshes, the landscape chase captures used 462 calls each and went from 1,730,194 to 1,711,156 triangles. Driver captures used 1,040 calls each and went from 3,835,208 to 3,812,894 triangles. The sampled chase JS heap rose from 458.6 to 470.7 MB. Startup through the first drive step took 62 and 127 s respectively on software GL under different concurrent workloads. Use a single device under repeatable load for a startup comparison.

Alternating the two isolated terrain and forest scenes at 800 × 450 on llvmpipe gave median synchronized read times of 161 to 213 ms at road level, 165 to 251 ms on the shoulder and 157 to 137 ms looking down from above. Eight samples followed two warm-ups per scene. At road level the renderer had five textures instead of two. The extra sampling and transparent foliage cost time on the CPU renderer despite fewer triangles. These measurements include a blocking pixel read. Phone frame times remain open.

### Cedar Pass pull-off

The same Sierra maneuver in offline Chromium used game files from Android builds 1798692099 and 1798693091. Both stopped at the same point within a millimetre. These are totals including ordinary geometry and mirrors during the captured frames.

| View | Earlier calls | Updated calls | Earlier triangles | Updated triangles |
|---|---:|---:|---:|---:|
| Approach 844 × 390 | 760 | 763 | 739,230 | 742,068 |
| Driver 1064 × 638 | 1,117 | 1,120 | 2,201,358 | 2,205,278 |
| Parked 844 × 390 | 761 | 764 | 738,202 | 741,040 |

The timber, sign and guide add three submissions here. The plants join the existing roadside batch. The frames inside the truck each included 118 instanced mirror draws and sampled about 463 MB of JS heap. The guide adds a 1024 × 512 texture and the parking sign adds a 192 × 248 texture.

### Pine Avenue and Orchard Farm

The following are complete WebGL submissions in touch-emulated Chromium, including the mirrors in the two cabs. The earlier release was 74596a3. The Pine comparison used 1798695141 before the planting clearance correction. The farm comparison used 1798695982. The last change for 1798696358 was to the Pine planters.

| View | Earlier calls | Updated calls | Earlier triangles | Updated triangles |
|---|---:|---:|---:|---:|
| Sierra approaching Pine, day, 844 × 390 | 922 | 922 | 1,672,564 | 1,674,056 |
| Integra driver on Pine, night rain, 844 × 390 | 1,212 | 1,212 | 4,071,169 | 4,074,153 |
| Pine sidewalk, night rain, 1064 × 638 | 375 | 375 | 1,927,381 | 1,928,873 |
| Sierra in the farmyard, day, 844 × 390 | 1,176 | 1,181 | 1,543,946 | 1,570,620 |
| Sierra driver in the farmyard, day, 844 × 390 | 1,083 | 1,088 | 1,974,892 | 2,001,776 |
| Walking up to the workshop, day, 1232 × 714 | 820 | 825 | 1,318,537 | 1,345,211 |
| Facing the shutter, day, 844 × 390 | 551 | 555 | 1,148,808 | 1,165,414 |

The new workshop adds five calls in the yard and 1.73% more triangles in chase view. The isolated farm at the front door went from eight textures and 16 geometries to nine textures and 21 geometries. The sign accounts for the extra texture. The JS heap sample in the yard increased from 466.1 to 467.5 MB. On Pine it increased from 467.9 to 471.8 MB in the daytime chase view. These are snapshots of the full city.

Cold startup to the first controlled drive step took 87.2 and 97.3 s in the yard, 60.1 and 89.7 s on Pine. Medians of four blocking frame readbacks on foot at the workshop were 1,402 and 1,907 ms. The Pine chase readings were 1,042 and 5,544 ms. These software WebGL runs overlapped different loads from builds, tests and other browsers. They cannot isolate changes in startup time or frame cost. Time the route on hardware before making a mobile performance claim.

The same Sierra in the same yard at (1156, −1029.189) in night rain on 1798696358 rendered an 844 × 390 drawing buffer in Performance and 1688 × 780 in High. Both used an 844 × 390 touch viewport with device scale 2. Switched quality using the Driving controls dialog. The two chase frames submitted 1,163 and 1,162 calls respectively, with 1,447,710 and 1,447,646 triangles. High shaded four times as many screen pixels. The closed shutter ribs, sign lettering and individual rain streaks are visibly sharper at native scale. Auto remains the default.

### Back-face culling at the workshop

The shutter, trusses, tires, tools and shell use closed sections. The gables need two windings. Build the opaque workshop shell ahead of the interior so visible doors and walls can occlude the contents. The shutter still retracts course by course, and both sides of every window remain open to the camera.

The first isolated readbacks under concurrent browser load varied widely. A repeat in Chromium with only the farm running used 1,000 × 562 frames on software WebGL. Each cell is the median time in ms for a render and blocking pixel read after four warm-ups. The 12 measured rounds rotated through all six orders twice.

| View | Old shed | Workshop as built | Culling hidden faces |
|---|---:|---:|---:|
| Yard approach | 171.0 | 234.0 | 210.1 |
| At the shutter | 164.4 | 213.0 | 184.5 |
| Night front | 138.8 | 199.6 | 151.3 |

The changes retain all the modeled parts. The two extra triangles face the opposite sides of the gables. The night and close captures have 19 calls, 211,621 submitted triangles, nine textures and 21 geometries. The 14 camera comparisons include the side windows, both gables, the loft, the open shutter, the workbench, the tires and the view back through the doorway. Edge samples differ after the changes to winding and submission order. These timings apply to the isolated scene. The detailed building still costs more than the original closed shed. Check real Android frame intervals separately.

### Maple Place and Harbor Pier

Replayed the same Sierra approach in two offline APK bundles. Captures used Chromium software WebGL and a controlled clock at 844 × 390. The walking view used 1064 × 638. Counts include all passes, including both mirrors in Driver.

| View | Draws before | Draws after | Triangles before | Triangles after |
|---|---:|---:|---:|---:|
| Passing the taxi | 1,068 | 1,069 | 1,624,826 | 1,625,972 |
| Driver | 1,261 | 1,262 | 2,562,717 | 2,565,007 |
| Parked | 981 | 982 | 1,532,961 | 1,534,107 |
| Walking | 651 | 653 | 1,350,478 | 1,351,148 |

The approach adds one 960 × 800 chart, approximately 3.91 MiB in RGBA8 with mipmaps. Both signs use the existing sign atlas. Heap reported at the parked frame went from 478.2 to 477.8 MB. Time to the driving controls went from 94.8 to 108.6 seconds with concurrent software rendering and build jobs. Those times include the automation harness and are unsuitable for estimating Android startup or frame rate.

### Orchard Farm hay meadow

The scene study uses Chromium and Mesa software WebGL at 1000 × 562. Measurements include the terrain, vegetation, farm buildings and equipment. The old and new cameras match. The test omits the car, city and controls.

| View | Draw calls before | Draw calls after | Triangles before | Triangles after |
|---|---:|---:|---:|---:|
| Meadow | 15 | 17 | 153,741 | 127,055 |
| Workshop approach | 17 | 19 | 196,537 | 168,990 |
| Above the yard | 41 | 43 | 277,825 | 244,834 |

The replacement ground adds 2,940 triangles before culling. The straw and planting share the existing textures. Folding each course from a continuous steel profile removed 1,170 triangles from the closed workshop shutter.

For a moving approach, advanced the camera in 115 mm steps for twelve frames. Measured absolute differences of the green channel between horizontal neighbours in a 104 × 76 pixel patch entirely on the shutter. The largest step fell from 21 to 5 on an 8-bit scale. Across the twelve captures, differences greater than 16 fell from 146 to zero. This check measures bright flecks on that panel at one approach angle.

Grouping field triangles into 144 m parcels kept a single ground draw. Before culling, the same three updated views submitted 167,533, 209,159 and 290,447 triangles. Eleven matched PNGs from the new farm were byte-identical with and without parcel culling, including both night views, an overhead image and a close view of the roll-up door.

At the fixed workshop approach, 18 readbacks per version in rotating order gave 626 ms for the original, 744 ms with the new field and 779 ms with the new field and parcel culling. The middle halves of the original and final samples spanned 398–1,104 and 448–949 ms respectively. These are wall times with concurrent city drives, a build and tests on a shared software renderer. The reduction in submitted triangles is repeatable. This run did not demonstrate a frame-time improvement.

In a separate 844 × 390 offline drive from the first meadow APK before parcel culling, the capture at the gate approach in chase view reported 891 draws and 1,153,640 triangles across all passes. Switching to the driver camera used 808 draws and 1,690,924 triangles including mirrors. The heap reading was 464.5–479.9 MB over the drive and time to controls was 181 s on this host.


### Orchard Farm cab and service loop

The packaged scene in build 1798700055 repeated the 844 × 390 run from the same apron. At rest, the chase frame used 1,117,942 triangles across 891 draws. Driver view with mirrors used 1,649,174 triangles across 808 draws. This removed 35,698 and 41,750 triangles respectively, with no change in draw count. Heap readings were 459.0 and 463.7 MB. Loading took 257.0 s with concurrent tests and software renderers.

A second alternating comparison used 10 readbacks per view and build after three warm-ups. It also tracked the CPU time consumed by Chromium's software graphics process. The workshop medians were 455 ms before the meadow, 475 ms with the updated field and culling, and 535 ms with an experimental texture lookup change. The corresponding field readings were 465, 535 and 540 ms. Median wall times for the first two versions in this repeat were 988 and 932 ms at the workshop and 1,114 and 936 ms in the meadow. These noisy software measurements disagree on the direction of the timing change. The multi-texture experiment was dropped.

The final change only skips the colour mix when the yard weight is zero. At the low fence-line camera, the test counted pixels with all three colour channels at or below 15 in a 370 × 5 region near the horizon. Counts changed from 98 to 0, then returned to 98 when the original shader was restored. The test covered both the isolated field and the same camera with the surrounding airfield grass texture. Both versions used 40 draws and submitted 304,786 triangles.

The latest cab readback with the updated route canvas in Android build 1798701294 used 806 draws, 1,649,046 triangles and 470.2 MB of JavaScript heap. The on-foot view inside the gate used 206 draws, 729,932 triangles and 464.8 MB of heap. Both were recorded at 844 × 390 in the full city. The test used the files extracted from the APK offline. Time to controls was 241.9 s on the software host.

## Alder Heights · 2026-12-31

Matched a Sierra facing uphill at 1,576 m on Highway 8 in day mode. Chromium software WebGL used the same saved pose and control sequence on both runs. Before trimming hidden terrain, adding the banks, sign, trees and stones took the 844 × 390 chase view from 836 draws and 990,777 triangles to 838 and 999,847. At 320 × 568 the counts went from 799 and 888,272 to 802 and 893,778. The 1280 × 720 cab with mirrors went from 1,372 and 3,127,259 to 1,374 and 3,145,285. JS heap in the cab measured 468.1 and 468.4 MB. Startup took 82 and 126 seconds on the shared software renderer with differing concurrent workloads.

A second pass groups near terrain and verge indices by position. Six isolated 1000 × 562 views matched the full new scenery pixel for pixel. The approach dropped from 196,704 to 186,754 triangles and from 48 to 47 calls. Downhill dropped from 79,036 to 68,657 and from 23 to 22 calls. The original bare road used 189,262 and 70,738 triangles in those two views. The sign adds a texture. Alternating old and final builds gave median readbacks of 479 and 497 ms uphill and 168 and 230 ms downhill. Software rendering was slower downhill even with fewer triangles. Recheck the time cost on mobile hardware before expanding this treatment up the pass.

## Hay rows and tyre paths · 2026-12-31

The near grass batch adds 9,582 triangles and reuses the leaf atlas. At 103 m from the plot centre the extra range drops out. Isolated 1000 × 562 meadow, gate and workshop views took 487, 540 and 601 ms before the cut and 451, 764 and 625 ms afterward, alternating builds over ten software readbacks per view. GPU process CPU time rose most at the gate, from 720 to 895 ms. Check that angle in motion on a phone. The extra draw count was zero in all three views.

Once the first wheel enters the parcel, its 1200 × 720 RGBA8 map occupies 3,456,000 bytes on the CPU and about as much on the GPU. The 844 × 390 Sierra run at the same start used 891 draws and 1,127,524 triangles in chase and 808 draws and 1,668,338 triangles with the mirrors, both before and after adding the interactive effect. At the first crest both versions used 883 draws and 1,050,724 triangles. Inputs and screenshots came from offline Chromium running the web bundle in each signed Android package.

## Kitchen wall and rain barrel · 2026-12-31

Fixed camera looking from the meadow at the end of the kitchen, 1000 × 562, farm layer only. The new wall fittings and vines took 41 draws and 221,560 triangles to 43 and 225,036. Both used 12 textures. Opening the tap in the close view added two draws and 24 triangles for water and soil. The moving pieces are shared across the district and stop drawing beyond 32 m.

In Chromium using the Android bundle of build 1798704317, the 844 × 390 view of the tap running used 202 draws, 1,027,287 triangles and 485.8 MB of JS heap. After automatic shutoff at 390 × 844 the scene used 168 draws, 733,479 triangles and 472.2 MB. Software WebGL took 214.9 s to reach the first drivable frame with two other city runs on the same host.

The integrated recheck traced WebGL uploads while driving through the gate and over the far hill. After getting out, 4,946 texels contained a pressure mark and 8,666 contained some fold. Both counts stayed fixed on the walk. There was one full upload followed by 2,720 row updates over the entire 57.66 m run. Check upload cost on mobile. At 844 × 390 the walk used 442 draws and 818,642 triangles including the new garden. The prior run at nearly the same spot used 443 draws and 815,254 triangles.

With the slope and verge cuts active at Alder Heights the Sierra submitted 838 draws and 991,127 triangles at 844 × 390, 802 and 882,096 in portrait at 320 × 568 and 1,374 and 3,138,373 in the 1280 × 720 cab. The cab used 477.0 MB of JS heap.

### Orchard Farm and Birch Lane

Android build 1798704841 is 13,192,035 bytes. Verified v2 and v3 signing, the previous Harbor Walk certificate, zero requested permissions and all 75 bundled files against the web build, including 20 GLBs. SHA-256 `ab5db43b9d3c75fd65ea739a9ce310cb03eed7852c3d1678f77c08b619da3a8a`.

After turning left from Central onto Birch in the rain, the 844 × 390 chase view used 142 draws and 830,543 triangles in the main view. The frame including other passes used 508 draws and 2,004,251 triangles. Chromium reported 480.2 MB of JS heap. The route test runs WebGL in software and skips intermediate paints between captures. It measures simulation progress and individual frames. A physical Android frame rate remains unmeasured.

### Red alders and understory

Matched Orchard Farm views in Chromium at 1000 × 562, software WebGL, farm layer alone. Both versions bound 16 textures. The same lowlands camera was used for each pair. The changes add one instanced draw for the group of alders in view. The hedge shares the field border draw, and the contact shadows use the existing ground map.

| Camera | Previous draws | Current draws | Previous triangles | Current triangles |
| --- | ---: | ---: | ---: | ---: |
| Across the meadow | 49 | 50 | 291,965 | 308,069 |
| At the bend in the tractor lane | 22 | 23 | 176,477 | 181,889 |
| Looking through the gate | 18 | 19 | 147,983 | 152,323 |
| Orchard kitchen | 43 | 44 | 225,036 | 230,956 |
| Above the farm | 45 | 46 | 257,892 | 274,532 |

Android build 1798706107 is 13,192,035 bytes. It passed the signing and manifest checks with the same certificate as the previous build. Compared all 75 files in the bundle against the build output. Their uncompressed total is 46,456,792 bytes. APK SHA-256 `b14256e6ae00917ad6b1e1710eceea6d8436d92d38f572849d14be004564c0e5`.

In the packaged game, the Sierra cab at 844 × 390 used 808 draws and 1,696,602 triangles including mirrors and other passes. JS heap was 465.8 MB. From the same starting position the earlier drive recorded 808 and 1,690,924. The far walk at 844 × 390 went from 442 and 818,642 to 443 and 835,818. The second walk used 347 draws at 320 × 568 and 367 at 1024 × 768. The new session took 174.1 s to start in Chromium on a shared software renderer while a rainy city drive and the full suite ran. This is a host load measurement.

Interleaved renders at 844 × 390, with a synchronous one-pixel readback and the separate rainy drive still running on the host. Median times from 24 samples in separate WebGL contexts were 404.9 → 396.1 ms through the gate, 497.7 → 686.3 ms across the field and 405.1 → 401.2 ms at night with wet ground. Repeated the field view with a single renderer, rotating the order of the previous version, the new version and a diagnostic run with alders hidden. Medians were 433.7, 391.7 and 465.5 ms respectively. The field comparison changed direction and individual captures sometimes exceeded a second. There is no reliable speed estimate from these software runs. Profile the view toward the house on a phone before drawing conclusions about frame rate.

### Farm path and Meadow Road gardens · 2026-12-31

Chromium with touch emulation and software WebGL. The earlier game was build 1798706107. The new game was verified against all 75 web files in Android build 1798708778. These captures use the same starting saves, viewpoints and controls. Counts include all rendered passes.

| Walking or driving view | Draws before / after | Triangles before / after |
| --- | ---: | ---: |
| Farm path entrance, 844 × 390 | 199 / 199 | 893,830 / 897,576 |
| Farmhouse windows, 1024 × 768 | 176 / 176 | 794,854 / 798,600 |
| Trellis, 320 × 568 | 159 / 159 | 762,473 / 766,219 |
| Sierra chase on Meadow, 844 × 390 | 853 / 864 | 1,398,484 / 1,415,702 |

The new path adds 3,746 triangles in the matched farm views. In the separate yard-layer render both versions used 8 textures and 35 geometries at the side of the house. The Meadow lawn strip adds 512 KiB before mipmaps. Limiting small stonework and irises to 132 m removed 7,920 triangles in the Sierra chase view compared with the first draft. Shrubs retain the 216 m range.

The package is 13,196,131 bytes. Signatures matched the previous Android key and the manifest requests no permissions. The software-rendered farm visit took 210.8 seconds to enter gameplay with other work running, versus 132.8 seconds under a different load. JavaScript heap at the first path capture was 492.5 MB versus 475.2 MB. Both are individual readings. These figures do not predict phone performance.

In the Sierra cab at 1024 × 660, the full scene changed from 998 to 1,018 draws and 2,999,270 to 3,080,314 triangles. Mirror calls changed from 171 to 180. Trimming the small planting range saved 15,840 triangles over the first pass in this view.

### Kitchen garden timing

Each column gives the median of 16 software WebGL draws per camera and build after four warm-ups. The 844 × 390 farm scene alternated draw order on successive samples and waited for a pixel readback. The two builds used separate WebGL contexts on the same Chromium page. Other gameplay checks were active.

| Farm view | Earlier → path, earlier context created first (ms) | Earlier → path, path context created first (ms) |
| --- | ---: | ---: |
| Side yard | 1,181 → 1,827 | 1,099 → 986 |
| Kitchen | 1,485 → 2,035 | 1,891 → 970 |
| Front lawn | 1,209 → 1,374 | 1,277 → 1,093 |

The second context was slower in all six cases. Reversing context creation reversed the apparent cost of the new detail. Neither series establishes a speed change on phones.

In a third run both versions used the same renderer and context. After six warm-ups, the median times across 24 pairs were 1,116 → 1,258 ms in the side yard, 1,418 → 1,588 ms by the kitchen and 536 → 454 ms on the front lawn. The new path took longer in 12, 12 and 9 of the 24 pairs respectively. The paired time ratios varied widely. In the side yard the middle half ranged from 0.78 to 1.61. These timings include a synchronous readback under shared CPU load. A frame rate comparison on a phone is still open.

### Orchard Farm fence borders

The grass and wildflowers reuse the existing 1024 × 1024 foliage atlas, index buffers and two channels of the ground shade map. Compared with the first flagstone build, the 844 × 390 view from the workshop side still used 199 draws and 897,576 triangles. The updated 1000 × 562 farm layer used 28 draws and 250,209 triangles on the front lawn and 34 draws and 263,564 triangles from the field side of the fence. Adding shade to the roots did not change any of those counts.

### Meadow Road stop

The Sierra chase camera at the curb facing Library Street used 997 draws and 1,859,083 triangles before the crossing and driveway work. The same 844 × 390 view used 999 draws and 1,880,755 triangles with the lamps, signs and new paving. The separate column initially obscured part of the stop sign. Sharing the pole added 144 visible triangles for the clamps without changing the draw count. Chromium reported 467.0 and 472.1 MB of JavaScript heap. Both runs used software WebGL from the packaged game files. Android build 1798711280 contains 75 game files totaling 46,465,158 bytes and is 13,196,131 bytes signed.

### Phone resolution at the trellis

Both captures used a 320 × 568 touch viewport, a device pixel ratio of 2 and the same game files from build 1798711280. The driving harness advances 50 ms per step. This is an artificial 20 Hz input to the resolution controller. Both PNGs are 640 × 1136, but the 3D buffers differ.

| City graphics | WebGL buffer | Draws | Triangles | JavaScript heap |
| --- | ---: | ---: | ---: | ---: |
| Auto after sustained 50 ms intervals | 320 × 524 | 158 | 766,155 | 480.4 MB |
| High selected through Driving controls | 640 × 1048 | 158 | 766,155 | 481.2 MB |

High kept the original leaves, siding and path edges legible on the emulated display. The larger buffer has four times as many pixels. Heap figures exclude GPU allocations. These captures cannot establish a frame rate or battery cost on Android.

### Auto while looking at the trellis

In touch Chromium at 320 × 568 CSS pixels and device pixel ratio 2, the active canvas below the controls rose from 320 × 524 to 480 × 786 when the camera settled. That is 2.25 times the pixels. The moving view used 158 draws, 766,155 triangles and 480.5 MB of JS heap. The later frame used 159 draws, 766,219 triangles and 482.2 MB. The scene continued to run between captures. The first turn input restored 320 × 524. After a second stop the buffer reached 480 × 786 again and returned to 320 × 524 when the clock slowed from 50 to 70 ms steps.

This measures the controller response to simulated intervals and the resulting WebGL pixels. A phone's actual frame pacing, power and GPU memory cost still need hardware testing.

### Cider stand and rose arbor

Matched 844 × 390 WebGL views of the farm layer on Chromium with antialiasing and logarithmic depth. Baseline is `e1d3394`. The new lever is drawn separately. The labels share the fascia texture. The larger atlas adds 112 rows of 1024 texels. The number of textures in use stayed the same.

| View | Previous draws | New draws | Previous triangles | New triangles |
| --- | ---: | ---: | ---: | ---: |
| Approaching the stall | 44 | 45 | 322,002 | 325,716 |
| Facing the first tree | 31 | 31 | 186,809 | 190,357 |
| Rain lighting at the counter | 44 | 45 | 333,864 | 337,578 |

Each scene ran five warm-up pairs and 16 timed pairs in alternating order with a synchronous pixel read. On shared software WebGL the median paired time ratios were 0.98, 1.14 and 1.13 respectively. All three interquartile ranges included 1.0. The first trial before removing the hidden barrel hoop caps was slower at all three poses. This variability leaves the frame cost unresolved. The counts above cover only the isolated landscape.

In the complete game extracted from Android build 1798713564, the parked Integra at 844 × 390 recorded 338 draws, 1,376,982 triangles and 474 MB of JS heap across the frame. Mid-pour at 1280 × 720 recorded 147 draws, 889,231 triangles and 488 MB. Holding the cup at 320 × 568 recorded 99 draws, 666,272 triangles and 491 MB. The harness stepped game time to inspect interactions and skipped renders between captures. No device frame rate can be inferred from these runs.

### Orchard Farm camera visibility

Compared the `c754f13` landscape to the version with ordered triangle runs, using the same renderer and cameras at 844 × 390. Read back both WebGL color buffers for 24 views, including both floors, the stove, the porch, the orchard, a pouring cup, the visitor drive, the wet counter at night and a flyover. All 7,899,840 pixel pairs matched in RGB. A first attempt that grouped triangles by world position changed some pixels where depths tied. Ordered runs removed that discrepancy.

| Farm layer | Before | After | Draws before → after |
| --- | ---: | ---: | ---: |
| Approach to stand | 325,716 | 258,661 | 45 → 44 |
| Facing the orchard | 190,357 | 141,366 | 31 → 31 |
| Wet stand at night | 337,578 | 275,819 | 45 → 45 |
| Beside the stove | 308,304 | 240,097 | 35 → 35 |
| Upstairs | 286,900 | 233,583 | 34 → 33 |
| All 24 views combined | 6,378,326 | 5,349,110 | 3 fewer in total |

These figures measure submitted triangles. The 16.1% reduction across the sampled views excludes other city layers, traffic and vehicles. It does not predict the change in phone frame time. The field test includes a room behind the driver, both house orientations, a deferred mirror camera and restoration of the full geometry when camera filtering ends.

### Full game on the walk to the apples

Replayed the same saved visitor space, walking inputs, cider order, sip and apple picking in the bundled game files from the two Android versions. At the last tree the test selected **Back to car** to resume driving. The new version used the same number of draw calls at eight stops and one fewer beside the first tree.

| View | CSS pixels | Triangles in 1798713564 | Triangles in 1798714876 | New draws | New JS heap |
| --- | --- | ---: | ---: | ---: | ---: |
| Parked Integra | 844 × 390 | 1,376,982 | 1,329,431 | 338 | 473 MB |
| Garden gate | 844 × 390 | 901,016 | 842,713 | 197 | 491 MB |
| Counter | 1024 × 768 | 837,929 | 810,735 | 135 | 495 MB |
| Mid-pour | 1280 × 720 | 889,231 | 862,229 | 147 | 491 MB |
| Holding cider | 320 × 568 | 666,272 | 607,782 | 99 | 492 MB |
| Facing the arbor | 844 × 390 | 300,779 | 254,036 | 54 | 496 MB |
| Pick apple | 844 × 390 | 325,389 | 284,942 | 55 | 501 MB |

Time to simulator startup in the shared software-rendered runs was 284 s and 259 s respectively, including browser work, the initial simulation and shader compilation. Other jobs were running during both visits. The heap snapshots differ by up to 5 MB and exclude GPU allocations.

Compared with the simpler pre-arbor landscape in `e1d3394`, paired median render and readback time ratios after clipping were 1.24 at the entrance, 1.07 at the grove and 1.17 at night on wet pavement. A repeat with one llvmpipe thread measured median paired graphics-process CPU time ratios of 1.11, 1.17 and 1.19. All three CPU interquartile ranges crossed 1.0. The extra shading and plants may still cost frame time despite the geometry savings. A separate experiment removing the stand's back faces changed pixels and did not show a consistent benefit, so it was discarded. The device frame rate and power cost remain open.

The return walk used build 1798714876 in night rain on High with a device pixel ratio of 2 at 320 × 568 CSS pixels. The canvas was 640 × 1048. The outbound approach recorded 382 draws, 484,284 triangles and 475 MB of JS heap. Facing the Sierra and packing house on the way back recorded 797 draws, 1,114,645 triangles and 480 MB. The phone was emulated and the clock was stepped.

### Sierra at night on Harbor Drive · build 1798714876

Sampled the bundled game at 844 × 390 in Chromium with software WebGL, traffic, an emulated gamepad and touch. The 9.54 km run used a stepped clock and sampled renders. Counts include mirror and shadow passes. The different viewpoints capture heavy frames and cannot establish real-time performance.

| Camera and location | Draws | Triangles | JS heap |
| --- | ---: | ---: | ---: |
| Driver on the approach to Crown Center | 1,122 | 3,035,276 | 480 MB |
| Parked outside Maple Place | 988 | 1,597,106 | 504 MB |
| Walking at Salt & Fin | 87 | 348,073 | 498 MB |
| Ridge Highway merge | 894 | 1,182,401 | 518 MB |
| Facing downhill after the turnaround | 1,329 | 2,324,883 | 491 MB |
| Visitor space at Pine Hills | 941 | 1,707,074 | 506 MB |

### Windows at Orchard Farm

Compared 18 cameras with and without the window check, using the same updated farm in both renders. Chromium software WebGL, 844 × 390, multisampling and logarithmic depth enabled. These are farm scene submissions. They exclude vehicles, UI and much of the rest of the city.

| Camera | Triangles before | Triangles after | Draws before → after |
|---|---:|---:|---:|
| Bench facing the barn in daylight | 283,352 | 226,744 | 38 → 38 |
| Same bench after dark | 273,256 | 216,648 | 38 → 38 |
| Lawn by the path | 229,669 | 212,901 | 34 → 34 |
| Workshop window | 161,754 | 102,782 | 20 → 20 |
| Inside the packing house | 222,851 | 179,591 | 46 → 46 |
| Porch | 207,218 | 158,486 | 38 → 37 |
| Farm gate | 280,819 | 280,819 | 47 → 47 |

The two renders produced identical PNGs at 15 positions. Three views changed by 6, 45 and 3 pixels. At all 54 screen positions the updated RGB matched a third render with the entire packing equipment group hidden. This checks the visible siding behind the workshop glass as well as the direct view across the yard. The control render was used only for this comparison. The game keeps the interior and tests both camera positions.

A separate Chromium offline audio test used a fixed noise seed, 48 kHz, one stationary listener on foot and no passing traffic. The left channel RMS from sample 24,000 to 93,999 was 0.01248 on the open path. It fell by 5.89 dB at the bench, 6.31 dB under the centre of the stall roof and 9.31 dB on the porch. These are simulated mix levels. Device volume and speakers were outside the test.

### Orchard visits in rain

A separate comparison used the rain shader, 844 × 390 and 16 timed frames per view after five warm-up pairs. Each frame included GPU readback. The captures alternated which version rendered first. The earlier scene came from `69cef04`. The later one included the fruit, table, roof runoff and visibility changes in `2c98c8a`. Both use stationary farm cameras without a walker. Counts include the rain and other rural scenery visible in that direction.

| Camera | Draws before → after | Triangles before → after | Median ms before → after |
|---|---:|---:|---:|
| Lawn | 34 → 36 | 253,485 → 235,577 | 1,441 → 1,456 |
| Looking back from a bench | 40 → 40 | 314,840 → 254,112 | 1,194 → 1,058 |
| Beside the table after dark | 35 → 36 | 243,525 → 227,905 | 984 → 1,163 |
| Along the picking row | 35 → 35 | 258,567 → 227,655 | 1,407 → 1,451 |

Chromium used ANGLE and Mesa llvmpipe while other browsers and tests were running. The night medians increased, with overlapping ranges of 545–1,936 and 708–1,595 ms. The drawing work decreased in triangle count at each camera. Frame time varied in both directions, with no evidence of a consistent speedup. The two versions reported identical texture counts at each timed view. Run this comparison on target hardware before making a frame rate claim.

With only the picnic table and three apples in a basket, anchoring the basket added a single 24-triangle contact shadow to the bench view (3 draws and 7,112 triangles to 4 draws and 7,136 triangles). The four bulbs affect the existing materials. A 0.48 radian head turn moved the old basket by 0.244 m in world space. The new basket stayed at the same point on both the narrow and wide cameras.

### A walk from the visitor bay

These captures used the complete game from Android build 1798721428 in offline Chromium. Each visit started at the same parking bay. The counter in `scripts/check-city-shading.py` includes all triangle submissions during the capture, including ordinary meshes and instances. The last column is Chromium’s estimated JavaScript heap after the screenshot. It excludes GPU memory.

| View | CSS pixels | Draws | Triangles | JS heap (MiB) |
|---|---:|---:|---:|---:|
| Day, carrying three apples toward the table | 844 × 390 | 530 | 1,406,007 | 480 |
| Day, seated facing the arbor | 1280 × 720 | 635 | 1,523,472 | 460 |
| Day, opposite bench facing the trees | 844 × 390 | 60 | 289,341 | 464 |
| Night rain, basket on the table | 320 × 568 | 763 | 955,904 | 460 |
| Night rain, eating the apple | 320 × 568 | 763 | 959,692 | 459 |

From navigation to the first drive input, the two runs took 189.7 and 195.0 seconds respectively. Both shared the software renderer and CPU with other browser and test jobs. These times include the test harness starting the drive. The portrait run used High at a device pixel ratio of two, with a 640 × 1,048 game buffer below the toolbar.

### Roses on the arbor and kitchen trellis

The two new garden tiles share the old atlas dimensions and material. With the same camera, all twelve pairs of rural scenes submitted the same triangle and draw counts. The table below isolates the planting change against `1934e42`, before shortening the plaster. It uses eight pairs of 844 × 390 frames per view, alternating the draw order and reading back one pixel after each frame.

| View | Draw calls | Triangles | Median ms before → after |
|---|---:|---:|---:|
| Beside the arbor lantern | 36 | 240,454 | 1,519 → 1,337 |
| Kitchen trellis | 32 | 223,364 | 1,468 → 1,192 |
| Clearing | 34 | 212,901 | 2,564 → 2,338 |

The shared renderer held 27 textures and 110 geometries after warming both scenes. The software renderer ran alongside other tests. The times reflect that load and cannot establish a frame rate benefit on phones.

Two fresh renders of the new 1,024 × 1,024 texture matched byte for byte in Chromium. Compared with the old texture, 74,907 pixels changed in the two shrub tiles. A further 113 pixels differed in the wheat tile during canvas rasterization. The wheat drawing instructions and field geometry are unchanged. The other tiles, including the trunk pattern, matched exactly.

In the full game from 1798723246, a simulated 20 Hz walk at 320 × 568 with a device pixel ratio of two used a 320 × 524 buffer while moving. At rest Auto increased this to 480 × 786. The first turn restored 320 × 524. After a second rest restored the extra pixels, a sequence of nine 70 ms intervals triggered the lower resolution again. These were injected intervals to exercise the controls. The resting trellis capture recorded 159 triangle draws, 704,689 triangles and a reported JS heap of 462 MiB. Navigation to first input took 264.8 s on the shared CPU with another drive and the test suite running.

## Harbor Drive pedestrian beacons · 2026-12-31

In the same 844 × 390 opening chase view beside Maple Place, both releases submitted 619 draws, with 2,120,208 triangles before and 2,120,712 after. The 1,280 × 720 driver frame, including the mirrors, held at 805 draws and went from 2,978,225 to 2,979,233 triangles. The 844 × 390 driver view while approaching the crossing held at 832 draws. Those captures landed in dark intervals. The 1,024 × 768 chase view with a flash took 512 draws versus 511. Counts include all passes. The opening heap readings in Chromium were 477.0 and 478.2 MB.

In a separate street-only scene all sixteen 50 ms slots were rendered from the same camera. The dark, single and double indications used 21, 22 and 22 draws respectively. Each active site adds eight triangles for one lamp on each sign and sixteen for both. The texture is a single 128 × 64 canvas. These tests use software WebGL.

A first short timing pass had medians ranging from 76.3 to 152.8 ms across four blocks. With the builds then interleaved in alternating order and six warmup frames per build discarded, 32 timed frames each gave 125.6 ms before and 116.8 ms after at 844 × 390 including pixel readback. Individual times varied from 52.3 to 819.5 ms under concurrent workloads. The timings do not establish a speedup or a device frame rate. The full city also loaded under different workloads, taking 125 s and 205 s to reach the first controlled simulation step.

## Orchard Farm front steps · 2026-12-31

Chromium with Mesa software rendering, 844 × 390, farm scene only. All 17 matched day and night views used the same draw counts as the previous entrance. After visiting the same set of views both runs held 16 textures and 59 geometries.

| View | Draws | Previous triangles | New triangles |
| --- | ---: | ---: | ---: |
| Gate | 30 | 202,283 | 211,283 |
| Path | 30 | 196,115 | 204,923 |
| Landing | 27 | 185,737 | 191,665 |
| Door | 25 | 165,261 | 166,493 |
| Threshold | 18 | 80,864 | 82,024 |

The first view can include an additional 15,280 triangles of interior furnishings. A separate check with the same camera order gave a 3,552 triangle increase at the planter both cold and warm. World rendering, vehicles and shadows add separate costs.

The interactive walk in Chromium used the preceding porch build before the final planter adjustments. Including all passes, the gate at 844 × 390 used 345 draws and 1,318,022 triangles. Looking up the steps at 320 × 568 used 119 draws and 737,497 triangles. At the door in portrait it used 61 draws and 361,952 triangles. Inside the hall at 844 × 390 it used 108 draws and 438,207 triangles. The measured JavaScript heap ranged from 480 to 490 MB across those stops. These are emulated touch viewports on a shared software renderer. Hardware frame rates and Android memory use remain unmeasured.

## Farmhouse roof · 2026-12-31

Seven matching views in the isolated Chromium farm scene at 844 × 390 used the same draw counts, with 288 to 712 additional triangles per view. Looking up at the round vent used 15 draws and 58,183 triangles. From the path the house used 30 draws and 207,163 triangles. The overhead view used 24 draws and 155,673 triangles. Both runs ended with 13 textures and 44 geometries. The gables share the existing porch draw.

## Ridge Highway and the rainy pier crossing · 2026-12-31

Chromium, 844 × 390 touch emulation, Mesa software rendering. The daytime Integra trip used the build with the pedestrian sidestep before the warning lamps and farmhouse work. The night drive used the game files verified against Android build 1798727592. Counts include all passes at the pictured stop. Mirror draws are instanced draws within the total. Heap values are decimal MB.

| View | Draws | Triangles | Mirror draws | JS heap |
| --- | ---: | ---: | ---: | ---: |
| Pine Hills departure | 499 | 2,286,963 | 0 | 480 |
| Driver facing Crown Center | 799 | 3,500,806 | 184 | 493 |
| Pump 3 at Alder Fuel | 543 | 1,965,572 | 0 | 497 |
| Parked by Maple Place | 554 | 2,144,900 | 0 | 494 |
| Salt & Fin on foot | 86 | 364,818 | 0 | 502 |
| Facing uphill at Ridge Highway | 402 | 1,526,814 | 0 | 527 |
| First bend | 330 | 1,122,048 | 0 | 505 |
| Summit turn | 326 | 1,227,395 | 0 | 505 |
| Facing downhill at Ridge Highway | 848 | 2,852,082 | 0 | 505 |
| Library crossing clear in night rain | 514 | 1,853,569 | 0 | 487 |
| Moving again in night rain | 521 | 1,867,647 | 0 | 490 |

At the same elevation on opposite lanes, facing the city cost 446 more draws and 1,325,268 more triangles than facing uphill. Compare the visible city blocks in those views before changing distant detail. The route driver advanced the simulation between selected rendered frames, so elapsed trip time cannot measure FPS. No physical phone took part.

## Ridge Highway at the city overlook

Offline Chromium, software WebGL, production bundles either side of the change to tile and lens selection. The cars began on opposite sides of the road at z = 1576 m. Counts include the main camera, mirrors and shadows. These short drives started from saved positions and ran separately from the complete route above.

| 844 × 390 view | Draws before → after | Triangles before → after | Geometries before → after | Textures before → after |
| --- | ---: | ---: | ---: | ---: |
| Integra downhill, chase | 901 → 886 | 2,876,647 → 2,464,243 | 562 → 525 | 154 → 154 |
| Integra downhill, driver | 1,036 → 1,006 | 3,719,450 → 3,008,858 | 644 → 607 | 163 → 163 |
| Sierra uphill, chase in rain | 842 → 842 | 1,028,193 → 1,028,193 | 481 → 445 | 30 → 28 |
| Sierra uphill, driver in rain | 1,306 → 1,287 | 2,903,528 → 2,354,914 | 853 → 817 | 173 → 173 |

Driver heap samples were 487 → 485 MB for the Integra and 476 → 485 MB for the Sierra. The Integra rear view alone dropped from 850,932 to 576,000 triangles. In the ten matched captures across phone, tablet and desktop sizes, at most 0.131% of pixels changed by more than six levels in any RGB channel. Some distant fittings do change. The two concurrent runs reached the road in 93 → 117 s and 81 → 118 s with varying CPU competition and shader warmup. No claim of faster loading or device FPS follows from those timings.

## Orchard Farm at harvest

Eighteen matched farm-layer views at 844 × 390 used the same draw counts before and after. The 73 driveway trees and 18 trees by the visitor gate share an instanced apple mesh with the rest of South Inlet. It has 328 triangles per tree close up and 172 when every visible packet is at least 204 m away. The earlier geometry used 162 at any distance. No new textures were added. The heaviest increase was 18,638 triangles at the driveway. Looking back out of the drive added 16,434 to a smaller baseline.

| Isolated farm view | Draws | Earlier triangles | Updated triangles |
| --- | ---: | ---: | ---: |
| Drive toward the house | 55 | 311,849 | 330,487 |
| Drive toward the gate | 11 | 50,697 | 67,131 |
| Picking row | 34 | 181,463 | 188,185 |
| Lamp and sign | 38 | 195,965 | 203,185 |
| Boxes in close-up | 15 | 50,791 | 58,011 |
| Above the trees | 42 | 280,939 | 288,063 |

Full-game daylight walks in offline Chromium started at the same saved visitor bay. At the first tree, the whole frame went from 284,440 to 291,660 triangles in 55 draws. After collecting an apple, the view went from 281,360 to 288,580 in 57 draws. The updated browser sampled 481 MB of JS heap at the first tree and 487 MB with the fruit. The two updated sessions took 82 s and 83 s to reach the saved position on the cloud software renderer. The offline harness advances gameplay between selected frames. These times include shader and world setup and cannot predict startup on a handset.

Repeated the 844 × 390 comparison using two software WebGL contexts in Chromium with antialiasing and a synchronous pixel read after each farm-layer draw. An eight-sample run had large outliers, including a 2.34 s driveway frame. The table uses a separate run with four warm frames and 24 measured samples per version at each position, alternating the order. The last column takes the median of the ratios within each pair. It can differ from the ratio of the two medians.

| View | Earlier median (ms) | Updated median (ms) | Median paired change |
| --- | ---: | ---: | ---: |
| Drive toward the house | 226.4 | 247.0 | +6.7% |
| Picking sign | 505.2 | 544.6 | +1.8% |
| Along the aisle | 431.9 | 461.9 | +5.0% |
| Picking sign at night | 403.2 | 486.6 | +5.9% |

The night results were especially noisy. The earlier version ranged from 224 to 940 ms and the update from 208 to 1,155 ms. Thirteen of 24 pairs took longer with the new geometry. These figures include scheduling delays on the shared host and do not represent Android frame rates.

A separate pass summed process CPU time in the dedicated browser with Chromium’s SystemInfo.getProcessInfo. Across 12 pairs per angle, the median change within each pair was −8.5% on arrival, −1.6% at the sign by day, −0.7% along the aisle and +21% at the sign by night. This sample agreed with the wall time on the night penalty but gave different results by day. The clearest place to reduce work is the area around the lit sign.

### Follow-up at the orchard gate

The preceding timing runs used the initial harvest build. After narrowing the apple cells and culling offscreen sections of the well tower, all 18 isolated farm PNGs matched that build byte for byte. The renderer submitted 1,640 to 10,944 fewer triangles per view with a median saving of 5,632. Two views saved a draw and 16 kept the previous draw count. Texture counts were unchanged. The updated numbers below are for Android build 1798731270’s source.

| Farm view | Before harvest | First harvest build | After culling |
| --- | ---: | ---: | ---: |
| Drive toward the house | 311,849 | 330,487 | 324,911 |
| Drive toward the gate | 50,697 | 67,131 | 59,915 |
| Picking row | 181,463 | 188,185 | 182,977 |
| Sign with wet ground at night | 195,965 | 203,185 | 197,553 |
| Crates up close | 50,791 | 58,011 | 51,483 |
| Inside the canopy | 219,132 | 226,256 | 217,280 |
| Above the trees | 280,939 | 288,063 | 284,223 |

In the full game, the final daylight walk from the Integra used 55 draws and 286,124 triangles at the first tree. On a 320 × 568 viewport looking along the path, the frame went from 341,589 to 332,037 triangles. At night in rain the Sierra walk dropped from 276,425 to 270,561 at the first tree and from 324,823 to 315,271 along the path. All four draw counts stayed the same. The concurrent replays reached their saved starts after 86 s and 84 s. The daylight JS heap sample reached 790 MB after picking, then fell to 479 MB in the narrow view. The night samples at the same stops were 483 MB and 474 MB.

Repeated the paired software WebGL measurement against the pre-harvest version after culling. The median of 12 paired wall-time changes was +2.5% at the lit sign and −28.4% on the driveway. Corresponding paired CPU time changes were −1.7% and −17.1%. Individual frames at the sign ranged from 219 to 664 ms before and 232 to 1,045 ms in the final version. The large swings make the geometry counts a more reliable measure of the change than the apparent speedup on the driveway.

## Orchard Walk at the side road and farm gate

Replayed two saved approaches from Android builds 1798731270 and 1798732721 in offline Chromium. These are software WebGL measurements at 844 × 390 with touch emulation. Counts include shadows and any mirror refresh in the captured frame.

| Seat and scene | Draws before → after | Triangles before → after |
| --- | ---: | ---: |
| Integra, chase in daylight | 756 → 759 | 1,940,487 → 1,953,263 |
| Integra, driver in daylight | 861 → 867 | 2,371,149 → 2,407,225 |
| Sierra, chase in rain at night | 743 → 746 | 610,812 → 617,620 |
| Sierra, driver in rain at night | 764 → 771 | 1,458,592 → 1,503,134 |

The new guides, rails and hay rolls cost three draws in each chase view. The largest full-game change was 3.05% in the Sierra cab. A single city batch of 3,583 instances accounted for 28,664 of the additional 44,542 triangles. The daylight driver frame used 526 geometries and 157 textures, up from 524 and 156. Reported JS heap went from 482.6 to 485.1 MB at that point. The night driver frame used 505 geometries, 51 textures and 480.4 MB, previously 503, 50 and 478.8 MB.

The harness reached the first live road state in 117.3 s by day and 94.7 s at night, previously 96.4 and 85.1 s. These times include scene building and shader compilation on a shared CPU. With only the farm layer, eight alternating samples after warmup gave medians of 586 → 700 ms looking downhill, 222 → 460 ms on the cross lane, 307 → 469 ms at the wet exit and 698 → 501 ms beside the junction. Other browser work overlapped the measurement. Individual samples ranged from 177 to 1,350 ms. Handset frame pacing and sustained memory use still need direct measurement.

### Visibility from the farm

Compared the first junction build to Android build 1798733436 in the full game. The building groups preserve draw order and add no draw calls. The median saving across ten shared camera positions was 10,068 submitted triangles.

| View | Original farm | Graded junctions | With building culling |
| --- | ---: | ---: | ---: |
| Integra, chase | 1,940,487 | 1,953,263 | 1,944,895 |
| Integra, driver | 2,371,149 | 2,407,225 | 2,405,873 |
| Integra, 320 px driver | 2,117,824 | 2,155,568 | 2,137,440 |
| Integra, tablet | 1,898,367 | 1,911,143 | 1,894,003 |
| Integra, moving | 1,937,016 | 1,949,600 | 1,937,832 |
| Sierra, chase | 610,812 | 617,620 | 617,620 |
| Sierra, driver | 1,458,592 | 1,503,134 | 1,411,810 |
| Sierra, 320 px driver | 1,238,676 | 1,250,586 | 1,197,418 |
| Sierra, tablet | 605,031 | 609,939 | 609,939 |
| Sierra, moving | 605,197 | 612,065 | 612,065 |

Pixel differences between the last two builds were at most 3 levels out of 255 in eight frames. Two rainy cab views had 53 and 19 pixels with larger differences along the wipers. The Sierra driver frame used 769 draws, 505 geometries, 51 textures and 484.9 MB of reported JS heap. The Integra driver frame used 867 draws, 526 geometries, 157 textures and 485.5 MB. Both final startup measurements overlapped other long drives in the same CPU environment, reaching the first road state after 199 s for the Sierra and 230 s for the Integra.

With the other browser runs finished, a separate 844 × 390 farm-only comparison of the original and graded junctions gave these median frame times. Eight samples per camera, alternating versions after warmup, included a one-pixel readback on the software GPU. The fixture omits the city batches. It measures the cost of the new field scenery separately.

| Farm camera | Original | Graded |
| --- | ---: | ---: |
| Downhill from farm | 193.2 ms | 210.2 ms |
| Along cross lane | 155.0 ms | 185.9 ms |
| Driveway, wet night | 99.3 ms | 100.8 ms |
| At the fork | 91.6 ms | 143.1 ms |

The close fork view needs attention. It rose from 30,665 to 36,446 triangles and 8 to 11 draws. Individual times varied from 77 to 145 ms before and 93 to 402 ms after. These software timings cannot predict a handset frame rate.

For the separate city visibility change, three static batches contain 6,019 buildings and parts. Their retained matrix and color arrays cost 447 KiB. A Node scene probe checked the visible transforms and colors against per-instance bounds in seven forward and mirror pairs, including the farm, downtown and two elevated views. All visible entries remained present. Clearing the lenses restored the original buffers. A 360° rotation at the fork in 1° steps took a median 0.027 ms and p95 0.103 ms per selection on this host, excluding GPU uploads.

### Farm entrance · 2026-12-31

Compared Android builds 1798733436 and 1798735071 using offline Chromium and software WebGL. Both started at the same coordinates, with fixed inputs, camera and weather per car. All ten full-game frames saved one draw each, including the two mirror views for each driver. The median reduction was 23,658.5 triangles.

| Car and conditions | View | Earlier triangles | Updated triangles | Draws after |
|---|---|---:|---:|---:|
| Integra, clear | 844 × 390 chase | 1,257,135 | 1,233,831 | 324 |
| Integra, clear | 844 × 390 driver | 2,273,819 | 2,239,891 | 758 |
| Integra, clear | 320 × 568 driver | 2,064,003 | 2,030,679 | 725 |
| Integra, clear | 1024 × 768 chase | 1,207,161 | 1,185,479 | 319 |
| Integra, clear | 1280 × 720 moving | 1,227,974 | 1,203,841 | 320 |
| Sierra, rain at night | 844 × 390 chase | 617,620 | 594,382 | 745 |
| Sierra, rain at night | 844 × 390 driver | 1,411,810 | 1,390,650 | 768 |
| Sierra, rain at night | 320 × 568 driver | 1,197,418 | 1,172,828 | 690 |
| Sierra, rain at night | 1024 × 768 chase | 609,939 | 590,097 | 744 |
| Sierra, rain at night | 1280 × 720 moving | 612,065 | 588,052 | 744 |

The final moving views had 429 geometries and 149 textures in daylight, 506 and 51 at night. The initial rainy frame reported 764 MB of JS heap, then 477–487 MB in the remaining four captures. The corresponding previous range was 477–485 MB. First simulated input was ready after 106.3 s and 102.8 s in concurrent instrumented sessions. These are shared CPU timings.

Isolated South Inlet at 844 × 390. The junction close-up went from 36,446 triangles in 11 draws to 23,847 in 9. The wet driveway exit went from 38,155 in 12 to 14,698 in 11. Before adding the new posts, an alternating 16-sample comparison put the close fork at 160.6 → 137.3 ms and the view down the cross lane at 163.2 → 179.7 ms. The same test had outliers over one second. Recheck frame pacing on a handset. The visibility change alone matched every pixel across 26 isolated views. Skipping inactive texture samples changed individual channels by at most 3/255 in the same set.

### Orchard Farm kitchen · 2026-12-31

Compared 844 × 390 Chromium WebGL frames in the South Inlet scenery layer before and after finishing the kitchen. From the garden the first draw had been missing the interior (39 calls, 239,226 triangles). A second frame used to show the room (40 calls, 264,090 triangles). Both frames now draw it in 40 calls and 269,178 triangles. The pantry view went from 260,174 to 263,887 triangles in 49 calls with 18 textures in daylight and at night. At the range the count went from 180,788 to 181,844 in 31 calls. These counts cover only the scenery layer.

The 161 × 161 clock face changed 848 pixels after 15 simulated seconds and 660 after a minute relative to the starting frame. A repeat at the same time changed zero pixels within that region. All four close-ups used 48 calls and 242,964 triangles.

In the full game from build 1798735702, the emulated walk in Chromium used selected frames on software WebGL. The first simulated input took 197.3 s while other browser checks ran on the same CPU. The table includes all passes per capture. The JS heap excludes GPU allocations. Physical handset load and frame times remain unmeasured.

| View | CSS viewport | Draws | Triangles | JS heap |
| --- | --- | ---: | ---: | ---: |
| Kitchen from dining room | 844 × 390 | 105 | 378,419 | 499 MB |
| Coffee machine and window | 844 × 390 | 104 | 367,154 | 501 MB |
| Holding coffee and facing the pantry | 844 × 390 | 307 | 1,070,587 | 489 MB |
| Shelves after a sip | 320 × 568 | 56 | 246,447 | 489 MB |

### Library Street and Seaport Terrace · 2026-12-31

Isolated the Seaport Terrace entrance, parking structure, vegetation, curb ramps and sidewalks in Chromium WebGL at 844 × 390. Both versions used the same camera poses. The new street planters share the city leaf atlas. The raised beds and side lawns use existing materials. The isolated view now binds six textures instead of three because it includes paving, turf and garden plants.

| View | Previous calls | Current calls | Previous triangles | Current triangles |
| --- | ---: | ---: | ---: | ---: |
| Garden path | 15 | 17 | 27,794 | 28,087 |
| Bench from the clearing | 11 | 14 | 26,984 | 19,880 |
| Corner across the intersection | 22 | 25 | 30,938 | 35,803 |
| Garage side | 18 | 16 | 27,974 | 24,542 |
| Plinth at night | 21 | 24 | 30,866 | 35,753 |

These are scenery comparisons. The city already binds the shared textures elsewhere. Verify the cost in the complete route and measure on a handset.

### Both cameras at Seaport Garden · 2026-12-31

Compared the city in Android builds 1798735702 and 1798738213 in offline Chromium with touch emulation and software WebGL. The Integra approached the corner on Harbor Drive in clear daylight. The Sierra faced down Library Street at night in rain. Each run started from the same saved pose as its comparison, used a fixed simulation clock and instrumented renderer calls, switched cameras and accelerated. The totals include the extra rendering passes. These runs include the garden and the new planters.

| Vehicle and view | Calls | Triangles | All calls | All triangles | Reduction across passes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Integra · 844 × 390 chase | 183 → 185 | 708,819 → 632,674 | 620 → 622 | 2,097,510 → 2,006,429 | 4.3% |
| Integra · 844 × 390 driver | 369 → 372 | 1,602,416 → 1,476,279 | 839 → 842 | 2,983,159 → 2,827,146 | 5.2% |
| Integra · 320 × 568 driver | 329 → 331 | 1,291,212 → 1,115,389 | 665 → 667 | 2,524,367 → 2,318,668 | 8.1% |
| Integra · 1024 × 768 chase | 170 → 171 | 613,198 → 509,655 | 520 → 521 | 1,939,068 → 1,820,589 | 6.1% |
| Integra · 1280 × 720 rolling | 183 → 185 | 657,251 → 573,974 | 538 → 540 | 1,993,233 → 1,895,020 | 4.9% |
| Sierra · 844 × 390 chase | 127 → 129 | 371,903 → 291,110 | 881 → 883 | 999,377 → 903,648 | 9.6% |
| Sierra · 844 × 390 driver | 352 → 352 | 1,359,794 → 1,199,817 | 1,188 → 1,189 | 2,178,904 → 1,974,145 | 9.4% |
| Sierra · 320 × 568 driver | 294 → 293 | 1,187,462 → 1,017,621 | 1,049 → 1,050 | 1,896,082 → 1,696,429 | 10.5% |
| Sierra · 1024 × 768 chase | 95 → 97 | 306,108 → 223,739 | 840 → 843 | 931,336 → 834,061 | 10.4% |
| Sierra · 1280 × 720 rolling | 105 → 107 | 326,151 → 243,668 | 852 → 855 | 951,383 → 853,994 | 10.2% |

Integra maxima across these captures were 471 → 474 geometries, 95 → 95 textures and 468.0 → 469.2 MiB of JS heap. Wall time to the first controlled frame was 90.971 → 173.627 s. Sierra maxima across these captures were 701 → 702 geometries, 129 → 129 textures and 466.9 → 464.2 MiB of JS heap. Wall time to the first controlled frame was 98.391 → 265.201 s. The captures shared CPU time with different build and test workloads. Neither these cold starts nor screenshot times estimate phone frame rates.

An independent test compared every transformed box in the 45 participating batches against the union of two camera frusta in ten poses, including the farm entrance, mirror views and flight altitude. Every visible placement kept its transform and tint. A 360° pan at one degree per step gave 0.16 ms median and 2.14 ms p95 CPU time for the selection, excluding rendering. All reference transform and tint buffers together used 1.91 MiB, including the existing skyline selection. Those are additional CPU copies, separate from the GPU buffers.

### The bend past Orchard Farm

Compared 16 matching 844 × 390 views of the South Inlet layer in Chromium with software WebGL. The turn now has 1,883 additional flowers, the last stretch of planted verge and two groups of trees. Front views cost one to three extra draw calls. The return toward the earlier orchard junction kept the same 11 calls and 48,966 triangles. Both beds share the original flower atlas. The new angle brings that texture into view earlier. The full camera sequence reached 18 textures in both versions.

| View | Calls | Triangles | Textures | Median frame, ms |
| --- | ---: | ---: | ---: | ---: |
| Bend | 16 → 19 | 88,593 → 101,265 | 7 → 8 | 130.2 → 185.8 |
| Driveway | 57 → 58 | 311,007 → 311,092 | 16 → 16 | 471.4 → 391.3 |

Thirty measured frames per version and view after two warmups. The order alternated each frame in the same browser. Measurements include the camera update, rendering and synchronous pixel readback. The table uses a longer repeat with the loading order reversed after the other browser and build jobs completed. A ten-frame check with the original loading order measured 165 → 225 ms at the bend and 374 → 391 ms at the driveway. During the first pass with concurrent work, median time rose from 476 to 479 ms at the bend and from 828 to 1,154 ms at the driveway, with individual driveway frames ranging from 508 to 3,796 ms. The figures describe the scenery layer only. Hardware frame pacing on Android remains open.

In the complete city drive, the new chase view by the gate went from 314 calls and 1,179,432 triangles to 316 and 1,193,502 across all passes. Driver view at the same stop went from 819 calls and 2,238,901 triangles to 822 and 2,201,149. The new street visibility work is included in that comparison. The timing above flags a local rendering cost along the flower beds that needs attention.

### Wheat and flower rendering at the bend · 2026-12-31

In the original camera facing down Orchard Walk the wheat draw included 8,120 triangles. Subdividing its selection by cell and saving two triangles per distant sunflower reduced the scenery layer from 101,265 to 90,587 triangles, with the same 19 calls. The original unplanted bend used 88,593 triangles in 16 calls. At the driveway, the planted layer changed from 311,092 to 302,454 triangles. The full sequence of 16 views retained a maximum of 18 textures.

Ten alternating software WebGL samples after two warmups per view measured 210.5 → 190.7 ms at the bend and 418.8 → 357.0 ms by the flowers. The trial compares the two planted versions within a single run. It includes synchronous readback. The planting still has a cost relative to the bare field and the samples do not establish device FPS.

The final packaged game (1798739943) submitted 1,186,608 triangles in 316 calls by the gate, 2,195,239 in 822 calls from the driver’s seat with mirrors, and 1,170,925 in 311 calls farther along the bend at 1280 × 720. That last comparison was 1,167,307 in 308 calls before planting. This run loaded the saved start in 67.2 seconds on software WebGL. The first chase capture measured 460 MiB of JS heap and the driver view 464 MiB.

### Ridge Highway sight lines · 2026-12-31

Captured both directions at the same station (z 1,576 m) in the daytime Integra, using Chromium and software WebGL with game assets from build 1798739943. Each run started in its own lane with a saved pose, started the engine, selected each camera and drove away. The figures include shadows, vehicle detail and mirrors. Mirror counts come from the separate 512 × 224 target.

| 844 × 390 view | Calls | Triangles | Mirror triangles |
| --- | ---: | ---: | ---: |
| Downhill chase | 888 | 2,366,913 | 0 |
| Uphill chase | 406 | 1,527,418 | 0 |
| Downhill driver | 1,008 | 2,951,108 | 576,000 |
| Uphill driver | 990 | 2,874,414 | 1,346,823 |

The downhill chase view submitted 55% more geometry. From the driver's seat the gap was just 2.7%. Turning uphill kept most of the city in the mirror. Both city-facing passes included 234 distant apple trees, the full rowing fleet and at least 177 Pine Hills maples. Preserve the rear view when filtering this geometry.

### First hay ridge build · 1798741211

At the sunflower gap the Sierra chase capture went from 552,715 triangles in 742 draws to 561,342 in 744. Driver view on the far side of Orchard Walk went from 1,204,194 triangles in 763 draws to 1,217,256 in 766. It retained 49 textures with 507 geometries and a measured 467 MiB JS heap. The 320 × 568 portrait view added three calls and 9,092 triangles. These counts include the vehicle, mirrors and shadow passes in software WebGL. The isolated oak view was more expensive than the old empty lot. Check overlapping leaf surfaces and close views from the seat.

### Hay Ridge dashboard and trees · 1798741779

Sierra at five matching points, Chromium touch emulation, packaged game assets and a controlled clock. Counts include every pass, including the shadow map and rear view. The earlier car hit a tree just beyond the last comparison.

| View | 1798739943 draws | Final draws | Earlier triangles | Final triangles |
| --- | ---: | ---: | ---: | ---: |
| Sunflower gap, chase 844 × 390 | 742 | 744 | 552,715 | 561,108 |
| Across the gravel, driver 844 × 390 | 763 | 766 | 1,204,194 | 1,217,022 |
| Same stop, driver 320 × 568 | 696 | 699 | 1,154,260 | 1,163,118 |
| Climbing, chase 844 × 390 | 732 | 735 | 551,234 | 556,361 |
| Outside bend, chase 1024 × 768 | 729 | 731 | 531,913 | 534,847 |

The landscape cab view retained 49 textures. Geometry count rose from 505 to 507 and sampled JS heap from 468 to 469 MiB. With two simultaneous browser runs and the full test suite, the Sierra and Integra took 114.6 and 113.7 s to load. The Integra facing the field at night in rain used 292 geometries and 50 textures, with 1,597,034 triangles across 443 calls at 1280 × 720. These cloud measurements use software WebGL. No handset frame rate can be inferred.

Repeated the two Ridge Highway starts with the Integra using the extracted build. The 234 visible apple trees went from 40,248 to 25,272 triangles in both the downhill main pass and the uphill 512 × 224 mirror. Per tree the far range takes 108 triangles, the middle 172 and the close 328. A camera test checks the return to the full mesh in both directions.

| Ridge Highway view at 844 × 390 | All triangles before | All triangles after | Draws in both builds |
| --- | ---: | ---: | ---: |
| Downhill chase | 2,366,913 | 2,352,345 | 888 |
| Downhill driver | 2,951,108 | 2,936,540 | 1,008 |
| Uphill chase | 1,527,418 | 1,527,418 | 406 |
| Uphill driver | 2,874,414 | 2,859,846 | 990 |

The farm changes together saved 14,568 triangles wherever the orchard appeared. The chase view looking away from the farm stayed unchanged in triangle count. Each view retained its previous counts of geometries and textures.

Compared the first oak and the final crown in South Inlet alone at 844 × 390. Alternated render order, discarded two warm-ups and took the median of ten renders per build including one pixel readback. Under concurrent load the walk to the seat went from 334.8 to 411.9 ms. After the other jobs finished, it went from 241.5 to 186.3 ms and 42,676 to 42,433 triangles in 13 calls. The oak alone went from 188.5 to 153.3 ms in seven calls and the track from 95.2 to 96.2 ms in eight calls. The opposite timing trends warrant an Android check. Only the reduction in geometry was consistent.

### Hay Ridge windbreak · 1798744003

Repeated the same 143.4 m loop in locally extracted APKs 1798741779 and 1798744003. The analog controls, selected stops and initial position were the same. The counts cover all passes in the sampled frames, including shadows and mirrors. The emulated browser used software WebGL and advanced simulation time separately from rendering.

| Car and view | Earlier draws | New draws | Earlier triangles | New triangles |
| --- | ---: | ---: | ---: | ---: |
| Sierra driver, 844 × 390 | 766 | 772 | 1,217,022 | 1,292,772 |
| Sierra driver, 320 × 568 | 699 | 704 | 1,163,118 | 1,197,846 |
| Sierra at the bend, 1024 × 768 | 731 | 735 | 534,847 | 547,794 |
| Sierra looking downhill, 1280 × 720 | 715 | 724 | 1,223,568 | 1,286,814 |
| Sierra parked by the road, 844 × 390 | 959 | 960 | 1,309,255 | 1,305,864 |
| Integra on high beams, 1280 × 720 | 441 | 447 | 1,596,922 | 1,669,650 |
| Integra at the bend in rain, 844 × 390 | 309 | 313 | 1,117,728 | 1,135,188 |
| Integra back at the road, 320 × 568 | 358 | 358 | 1,313,448 | 1,309,136 |
| Walking 24 m from the oak, 844 × 390 | 35 | 38 | 108,713 | 131,322 |

At the bend the Sierra used 512 geometries and 50 textures, up from 509 and 49. Its sampled JS heap rose from 463.1 to 466.8 MiB. The Integra used 378 geometries and 100 textures, up from 375 and 99, and 474.2 MiB of JS heap, up from 469.9. At the first chase frame the Sierra heap reached 664.8 MiB and fell to 470.2 in the cab. These are individual samples subject to garbage collection. Time to the initial saved pose changed from 114.6 to 109.8 seconds for the Sierra and 113.7 to 113.8 for the Integra with concurrent test jobs.

The largest increase among the listed driver views is 6.2% in the Sierra. A tree visible through either lens can keep the whole visible batch at the nearest detail level. The 6 m cells and separate cutoffs for internal branches brought the first version of the new windbreak down from 43,664 to 36,956 triangles in 12 calls when looking up the track in isolation. The outside of the bend went from 23,628 to 21,848 triangles in nine calls.

The walk up to the oak had the largest relative increase, 20.8%. In that frame the alders accounted for 11,792 triangles, shrubs and ground cover 8,821, cedars 2,200 and ferns 1,008. At the grove itself the full scene took 37 calls and 143,219 triangles at 844 × 390 and 26 calls and 92,486 triangles at 320 × 568.

Isolated the South Inlet scenery at 844 × 390 for a second comparison between the original field and the final windbreak. Alternated builds, discarded two warm-up pairs and measured the median of ten frames with a one-pixel readback. These figures include the software GPU. They do not predict a phone's frame rate.

| Camera | Earlier ms | New ms |
| --- | ---: | ---: |
| Looking up the track | 99.1 | 115.1 |
| At the outside of the turn | 81.9 | 147.5 |
| Beside the roots | 114.3 | 166.6 |
| Looking downhill from the seat | 382.2 | 320.3 |
| Approaching the bench on foot | 80.0 | 113.2 |
| Looking across the trees from the bench | 175.4 | 175.7 |

Repeating the outside turn after the gallery check gave 85.3 and 120.7 ms. Individual samples varied widely. Both runs showed extra cost when trees and ground cover fill the view.

For the full game, loaded each signed build at the recorded outside turn with the Sierra engine running and foot brake held. The 844 × 390 chase camera looked across the tree line. Alternated which build rendered first for each pair of frames, advanced the simulation in 16 ms steps and waited for a one-pixel readback. Repeated from a cold start, beginning with the opposite render order. Each of the 36 measured pairs in the repeat added exactly 14,645 triangles. Both vehicles finished in the same position at zero speed.

| Full game, software WebGL | Earlier median ms | New median ms | Earlier mean ms | New mean ms |
| --- | ---: | ---: | ---: | ---: |
| 14 pairs after two warm-ups | 790.1 | 1,003.7 | 894.5 | 966.7 |
| 36 pairs after four warm-ups | 819.5 | 906.2 | 894.6 | 970.5 |
| All 50 measured pairs | 809.5 | 931.7 | 894.6 | 969.5 |

This is a measurable cost at the bend. Mean frame time rose 8.4% and median frame time rose 15.1% across the two runs. The new scene took longer in 30 of 50 pairs. Individual frames ranged from 380 to 1,902 ms across both builds on this host. Profile the foliage fill cost separately from the number of vertices and recheck on a device before drawing conclusions about mobile frame pacing.

### Hay Ridge in two cameras, December 31

Compared the grove in 1798744003 with the same planting in 1798746266. In 19 fixed views the change to tree instance lists alone left all RGB pixels unchanged. Repeated with the changes to terrain and ground cover, using 28 fixed views of the lowlands and mountains at 844 × 390 with the rest of the city hidden. The set included both directions at the crossing, a distant highway, a flyover, the airport and the approach to runway 36. Twenty-seven images matched exactly. At the terrace one pixel changed from RGB (109, 121, 66) to (109, 120, 66).

| Scenery only, one camera | Previous triangles | Current triangles | Calls before → after |
| --- | ---: | ---: | ---: |
| Sunflower crossing, forward | 131,475 | 57,197 | 15 → 15 |
| Sunflower crossing, rear | 335,640 | 286,498 | 58 → 58 |
| Hay turn, forward | 122,416 | 45,560 | 13 → 13 |
| Hay turn, rear | 292,025 | 254,722 | 53 → 53 |
| Night gate, rear | 203,511 | 108,514 | 19 → 18 |
| Final approach, runway 36 | 307,640 | 287,658 | 43 → 43 |

Full-game results below include every pass in the captured frame. Chromium loaded the game assets extracted from each APK with a probe at the renderer's draw call. The Sierra drove by day, the Integra in rain at night. Matching the same controller inputs gave positions within 4 mm at all twelve stops. Weather, traffic, and exact visibility at a cell boundary can still differ.

| Full game | Triangles before → after | Change | Calls before → after |
| --- | ---: | ---: | ---: |
| Sierra, driver 844 × 390 | 1,292,772 → 1,155,608 | −10.6% | 772 → 772 |
| Sierra, driver 320 × 568 | 1,197,846 → 1,078,024 | −10.0% | 704 → 704 |
| Sierra, chase 1024 × 768 at the turn | 547,794 → 525,289 | −4.1% | 735 → 735 |
| Sierra, driver 1280 × 720 downhill | 1,286,814 → 1,143,342 | −11.1% | 724 → 722 |
| Sierra, chase back at the gate | 1,305,864 → 1,288,738 | −1.3% | 960 → 961 |
| On foot, approaching the seat | 123,877 → 105,522 | −14.8% | 38 → 38 |
| Seated under the oak | 1,119,499 → 1,105,846 | −1.2% | 709 → 713 |
| On foot, close to the roots 320 × 568 | 92,486 → 69,300 | −25.1% | 26 → 25 |
| Integra, driver on high beams | 1,669,650 → 1,553,379 | −7.0% | 447 → 447 |
| Integra, chase at the turn | 1,135,188 → 1,114,442 | −1.8% | 313 → 313 |

The Sierra's 844 px driver capture went from 510 to 513 geometries with 50 textures in both runs. Three additional geometry objects describe the rear draw ranges and share the existing buffers. Tree instances need a further 76 bytes per allocated mirror slot for the transform and tint on the CPU, plus the GPU copy. Sampled JS heap was 470.2 → 476.6 MiB there and 470.9 → 465.9 MiB downhill. These single samples include garbage awaiting collection. The two concurrent cold starts took 148.8 and 156.1 seconds on this host during the test suite.

Repeated the stationary bend test in one Chromium session at 844 × 390. Started each build at the same saved position, started the Sierra, held the brake and used the chase camera. Rotated through all six rendering orders and discarded one full cycle. Each measured frame includes a one-pixel readback on software WebGL. All three cars finished at the same position with zero speed.

| Build | Frames | Median triangles | Median calls | Median ms | Mean ms | Range in ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1798741779 before the grove | 30 | 543,614 | 735 | 732.9 | 801.9 | 388.7–1,603.3 |
| 1798744003 with the grove | 30 | 558,259 | 739 | 740.0 | 877.3 | 396.1–3,652.3 |
| 1798746266 with per-camera visibility | 30 | 537,393 | 739 | 776.8 | 905.8 | 404.5–1,644.9 |

The current build submitted exactly 20,866 fewer triangles than the first grove build in every measured frame. Median frame time still rose 5.0% and mean time rose 3.2%. The current build was faster in 12 of the 30 rounds. This run does not establish a frame-rate improvement. In the 1024 × 768 turn capture during the drive, the Sierra and its shadow accounted for 461,422 of the 525,289 triangles. The shadow alone accounted for 230,246. Profile that pass separately before changing vehicle detail. Physical phone timing remains open.

## Orchard Farm blueberry field · 2026-12-31

Compared Android game assets from 1798746266 and 1798747773 in offline Chromium with software WebGL, emulated touch and a controlled simulation clock. Instrumented draws in memory. Both runs started from the same save on Orchard Walk. Figures include the shadows and mirrors submitted for each captured frame.

| View | Draw calls | Triangles | Geometries | Textures | JS heap in MiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sierra driver, clear day, 844 × 390 | 1,141 → 1,142 | 1,579,310 → 1,584,962 | 724 → 725 | 154 → 155 | 463.1 → 477.6 |
| Sierra chase, parked, 844 × 390 | 744 → 745 | 603,092 → 608,364 | 752 → 753 | 160 → 161 | 470.5 → 469.4 |
| On foot by row 03, 1024 × 768 | 29 → 31 | 137,419 → 147,269 | 760 → 762 | 160 → 161 | 477.2 → 472.7 |
| By marker 08, 320 × 568 | 25 → 27 | 97,924 → 106,738 | 760 → 762 | 160 → 161 | 469.0 → 475.1 |
| Between rows 08 and 09, 844 × 390 | 37 → 39 | 179,685 → 198,382 | 760 → 762 | 160 → 161 | 467.0 → 470.7 |
| Looking toward the barn, 1280 × 720 | 836 → 838 | 1,184,085 → 1,197,185 | 765 → 767 | 162 → 163 | 477.6 → 481.4 |
| Integra driver, high beams in rain, 844 × 390 | 799 → 800 | 1,801,236 → 1,806,888 | 504 → 505 | 156 → 157 | 469.8 → 471.2 |

The 900 bushes and 18 marker posts use 5,652 triangles in one draw on approach. That adds 0.36% to the Sierra driver frame and 0.31% to the Integra high beam frame. Both cameras skipped the close branches. The second draw between rows 08 and 09 covered 14 bushes, adding 13,580 triangles for folded leaves, individual berries and stems. The rest of the field added another 5,117 there. Together these cost 10.4% more triangles in this view. The 1024 × 640 RGBA texture uses about 3.33 MiB including mipmaps.

Cold loads to the first driving step took 106.9 → 190.5 s for the Sierra and 158.3 → 190.5 s for the Integra. Concurrent builds, tests and browser runs varied across those samples. The heap readings include garbage awaiting collection. Repeat the timing and memory checks on a physical phone before drawing performance conclusions.

After restarting the Sierra on the shoulder under brake, the separate shadow probe recorded 779.5, 690.2, 1,093.0 and 646.7 ms per frame including a one-pixel readback. Each frame used 744 draws and 593,266–593,270 triangles. The shadow pass included 350 objects totalling 230,246 triangles. All their world matrices changed slightly, by at most 1.08 × 10⁻⁹ per entry. No geometry, position attribute version or instance matrix version changed. Exact matrix comparisons would force a redraw at rest. A cache would also have to account for changes in the light and the vehicle. This release keeps shadows live.

## Blueberry pull-off · 2026-12-31

Compared 1798747773 and 1798749193 with the same input sequence on Orchard Walk. Instrumented the signed game files in offline Chromium with emulated touch, DPR 1 and software WebGL. Both builds used the same departure point. The Sierra ended up 5.3 mm from the previous parking position and the Integra 0.4 mm away. There were no blocked travel reports while driving.

| View | Draw calls | Triangles | Geometries | Textures | JS heap in MiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sierra driver approaching the rows, 1280 × 720 | 1,085 → 1,084 | 1,551,145 → 1,550,473 | 753 → 753 | 161 → 161 | 466.3 → 475.0 |
| Sierra chase, parked, 844 × 390 | 745 → 744 | 608,364 → 608,108 | 753 → 753 | 161 → 161 | 469.4 → 471.9 |
| Integra driver at night in rain, 1280 × 720 | 740 → 737 | 1,780,449 → 1,776,869 | 535 → 535 | 163 → 163 | 471.4 → 479.3 |
| Integra chase, parked, 844 × 390 | 310 → 310 | 1,143,754 → 1,143,562 | 535 → 535 | 163 → 163 | 476.8 → 475.4 |

The board, two posts, cap, lower rail and light fittings use 132 triangles in the existing field draw. Adding 256 rows to the 1024 px texture costs about 1.33 MiB with mipmaps. The gravel and lighting use the existing ground mesh. Counts include mirrors where active and the current shadow pass. The comparisons only describe these frames. The JavaScript heap varies with garbage collection. Start to first driving step took 139.8 s and 140.6 s respectively with two instances and the test suite running on the same CPU.

Used the City graphics buttons in an emulated 320 × 568 touch viewport with device pixel ratio 2. Captured the same three subjects twice using the Sierra. Performance rendered the parked city at 320 × 568 and the walking views at 320 × 524. High rendered at 640 × 1136 and 640 × 1048 respectively. The upper toolbar occupied 44 CSS pixels on foot. High used four times as many 3D pixels, improving the clarity of the lettering, wood grain and individual leaves. The camera positions on the two walks differed by about 6 cm at the sign and 11 cm near the rows. This test used the signed build in desktop Chromium and did not measure physical phone frame rate or battery use.

In a separate experiment, rendered one fixed Sierra chase view twice at 844 × 390, first with its normal sun shadow and then reusing that same shadow. The two readbacks matched in every RGB channel. Reuse cut draws from 744 to 394 and triangles from 593,017 to 362,771. Alternated the order for ten further pairs after warm-up. Median render time including a one-pixel readback fell from 676.9 to 610.7 ms. Mean times were 809.6 and 810.2 ms. Reuse was faster in six pairs. Physics and camera motion were frozen for this comparison. The experiment used [Three.js LightShadow.autoUpdate](https://threejs.org/docs/pages/LightShadow.html) in the browser harness only. The APK continues to update shadows normally.

## Orchard Farm dairy pasture · 2026-12-31

Replayed the same approach, parking manoeuvre and walk in builds 1798749193 and 1798751328. Used offline Chromium with touch emulation, DPR 1 and Mesa software WebGL. The Sierra drive was in daylight and the Integra drive at night in rain. Counts include shadow work and active mirrors. Geometry and texture counts are resources known to the renderer at that point in the drive. The heap varies with garbage collection.

| View | Draw calls | Triangles | Geometries | Textures | JS heap in MiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sierra approach, 844 × 390 | 743 → 749 | 616,817 → 650,111 | 359 → 365 | 19 → 21 | 472.5 → 467.2 |
| Sierra driver, 1280 × 720 | 1,015 → 1,024 | 1,387,593 → 1,428,535 | 729 → 736 | 155 → 157 | 484.2 → 468.4 |
| Sierra parked, 844 × 390 | 744 → 752 | 631,344 → 661,336 | 729 → 736 | 155 → 157 | 472.7 → 471.1 |
| Integra parked, 844 × 390 | 308 → 316 | 1,141,891 → 1,173,442 | 144 → 151 | 22 → 24 | 552.2 → 477.4 |
| Day, nearest animal, 1024 × 768 | 429 → 434 | 586,088 → 621,624 | 753 → 760 | 160 → 162 | 474.9 → 480.9 |
| Day, trough, 844 × 390 | 225 → 232 | 642,227 → 702,457 | 753 → 760 | 160 → 162 | 477.4 → 474.7 |
| Day, looking along the fence, 1280 × 720 | 39 → 45 | 206,610 → 235,254 | 753 → 761 | 160 → 162 | 477.5 → 475.2 |
| Rain, narrow phone, 320 × 568 | 173 → 177 | 635,722 → 657,029 | 522 → 529 | 159 → 162 | 473.5 → 477.2 |

At the trough in daylight the herd used two draws, four close animals at 4,050 triangles each and nine distant animals at 1,084 each. The other five were outside the view. The gate notice is a 512 × 256 texture and the coat pattern a shared 512 × 256 single-channel mask. The two lamps use the same shading pass as the surfaces beneath them.

In a separate 320 × 568 touch viewport at DPR 2, used the City graphics buttons and repeated the walk in Performance and High. The parked image went from 320 × 568 to 640 × 1136 with 740 draws and 571,925 triangles in both frames. On foot, at the nearest animal, valve and sign the buffer went from 320 × 524 to 640 × 1048. The top strip uses 44 CSS pixels. The extra resolution makes the sign lettering and small leaves clearer and quadruples the number of 3D pixels.

Load to the first driving step took 157.1 s for the Sierra and 167.2 s for the Integra with three concurrent Chromium instances and the test suite on the same four CPU cores. The earlier pair took 85.2 and 87.9 s with only two instances. The differing contention prevents a comparison of startup performance. These host timings do not predict load time, frame rate or battery use on Android.

For a desktop timing check, loaded both builds in Chromium at 1280 × 720, DPR 1. Parked the Sierra at the same point on the bend with the brake held and the engine running. Alternated render order, discarded two pairs and measured twelve pairs with one-pixel WebGL readback. Median workload rose from 744 to 751 calls and from 629,614 to 660,553 triangles. Median frame time rose from 1,689.1 to 1,718.5 ms (+1.7%). Mean frame time rose from 1,569.6 to 1,670.6 ms (+6.4%). The newer build was slower in seven pairs. Individual times spanned 910.7–2,345.2 ms on this software renderer. Physical mobile performance remains an open check.

## Alder Valley roads and greenhouses · Android build 1798753575

Compared the game files in signed builds 1798751328 and 1798753575 in offline Chromium under software WebGL. The cars followed the same route with a virtual gamepad. These are full-frame counts, including active mirrors and shadow passes. The final three rows use a walking camera.

| View | Draw calls before → after | Triangles before → after |
| --- | ---: | ---: |
| Sierra, 844 × 390, looking towards the rise | 738 → 741 | 619,290 → 652,434 |
| Sierra driver, 1280 × 720, before the turn | 1,024 → 1,028 | 1,417,408 → 1,452,118 |
| Sierra, 1280 × 720, on the tree-lined drive | 734 → 739 | 535,972 → 567,816 |
| Integra, 1280 × 720, same drive in night rain | 304 → 309 | 1,110,620 → 1,142,466 |
| Daylight yard, 1024 × 768 | 29 → 34 | 100,051 → 133,313 |
| Doorway, daylight, 320 × 568 | 285 → 290 | 262,511 → 294,583 |
| Doorway, night rain, 320 × 568 | 149 → 154 | 594,045 → 626,117 |

The daylight yard adds 33,262 triangles at close range. The renderer reported 732 → 738 resident geometries, 155 → 157 textures and 492.5 → 494.9 MiB used JS heap. The two textures are a shared 1536 × 960 tomato atlas and a 1024 × 224 sign. The field material computes the road and bed detail on the ground itself without a road draw. A single instance batch per detail layer covers every grower visible to either lens. At the parked Sierra the total triangle increase was 5.7%.

The first interactive driving frame took 118.2 → 131.6 s for the daylight run and 115.7 → 132.6 s in the wet night run. These cold starts included software shader compilation, use separate browser processes and overlapped other CPU-heavy tasks. The new runs overlapped the test suite. The differences cannot isolate the cost of the new models. Test on hardware before drawing conclusions about Android load times, sustained FPS or thermals.

At the 320 × 568 emulated phone viewport with device pixel ratio 2, the walking canvas occupies 320 × 524 CSS pixels. Performance submitted 320 × 524 pixels and High submitted 640 × 1048. Both used 141 calls and 230,177 triangles at the first plants. The higher setting makes lettering and leaf edges sharper at four times the pixel count. Auto remains the default.

A separate 1280 × 720 desktop run parked the Sierra in chase view at the rise before the greenhouse turn. Two warm-up pairs preceded 12 measured pairs in alternating order. The median software WebGL frame time was 1,146.6 ms before and 913.9 ms after. The full ranges were 710.2–1,546.2 ms and 627.5–1,339.1 ms respectively. Eight pairs favoured the new build. The median rose from 737 to 740 calls and 607,584 to 617,142 triangles. Startup took 80.7 s then 60.6 s in the same browser. The overlapping timings, shared caches and CPU rendering make a hardware performance gain uncertain.

### Alder Canal · Android builds 1798753575 and 1798755615

Chromium drove the same crossings using the offline game files from the two APKs. The cars started at saved positions. Gamepad inputs followed each revision's road centreline. The stop on the span differed by 2.6 cm for the Sierra and 3.1 cm for the Integra. The reshaped approaches differed by up to 3.1 m. Counts include the car, shadows, any active mirrors and the visible world. Heap values are individual JavaScript snapshots in MiB, subject to garbage collection.

| Matched view | Draws | Triangles | Geometries | Textures | Heap |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sierra driver, daylight, 844 × 390 | 1,011 → 1,028 | 1,300,735 → 1,353,969 | 707 → 718 | 151 → 152 | 481.3 → 489.2 |
| Sierra chase, stopped on the span | 736 → 743 | 596,662 → 622,862 | 707 → 718 | 151 → 152 | 483.3 → 480.7 |
| Walking by the canal, daylight | 263 → 271 | 276,666 → 299,011 | 717 → 727 | 152 → 153 | 475.9 → 480.6 |
| Integra chase, stopped in night rain | 701 → 708 | 1,528,628 → 1,538,679 | 479 → 489 | 150 → 152 | 488.6 → 491.6 |
| Walking by the canal, night rain | 140 → 145 | 590,633 → 620,460 | 490 → 500 | 152 → 154 | 501.1 → 494.0 |

Cold startup through the first driving frame took 74.5 → 112.9 s in daylight and 86.6 → 134.2 s at night on software WebGL. The new runs overlapped the full test suite and shader compilation. Compare isolated runs before attributing a loading regression to the scenery. The extra bank geometry is visible in the walking cost. A 390 × 844 view along the rail in rain went from 117,922 to 144,707 triangles. Restricting distant rock batches and using twenty faces per rock brought the fixed bank camera down from 162,275 triangles in the first planting pass to 153,195 in the final version, including the extra waterline grasses.

At device pixel ratio 2 on the sunset drive, switching City resolution from Performance to High changed the 320 × 568 canvas to 640 × 1136 and the 844 × 390 canvas to 1688 × 780. The fourfold increase in pixels does not imply a frame-rate improvement. These were emulated screens. Physical Android frame times, sustained thermals and battery use remain unmeasured.

The 1280 × 720 desktop comparison used the Sierra chase camera at the same parked position on Orchard Bridge with the brake held. Both sessions alternated frame order and waited for WebGL readback. Twelve pairs after two warm-ups took 1061.2 → 1242.8 ms per median frame. Reversing load order and measuring 24 pairs after four warm-ups gave 1040.5 → 1172.5 ms. Combined medians were 1042.3 → 1179.3 ms, a 13.1% cost on this host. The median of the 36 individual time ratios rose 10.9%. The first session submitted 736 → 743 calls and 590,297 → 616,649 triangles. The second session loaded the new package in 65.3 s and the earlier package in 71.9 s. The cold-start difference seen under load did not recur here. Frame time still needs improvement.

### Alder Canal visibility · Android build 1798757457

The first canal build (1798755615) submitted 597,032 triangles for reeds and stones across 31 fixed 844 × 390 views. With separate draw ranges for the banks, the same views submitted 311,569, a reduction of 47.8%. Thirty frame pairs matched pixel for pixel. The other differed by at most 6 out of 255 at one pixel beside the pier. These counts cover the banks alone.

The table compares the first canal build with the new build from the same saved positions in offline Chromium. The draw and triangle totals include the rest of the scene. The final two columns show the new build only.

| View | Bank triangles | Total draws | Total triangles | Geometries / textures | JS heap (MiB) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sierra, cab at ramp, day | 40,024 → 12,890 | 1,021 → 1,017 | 1,351,401 → 1,319,531 | 715 / 152 | 484.4 |
| Sierra, cab on span, day | 42,848 → 6,665 | 1,028 → 1,022 | 1,353,969 → 1,317,786 | 716 / 152 | 478.7 |
| Sierra, stopped in chase view | 20,012 → 2,529 | 743 → 741 | 622,862 → 605,379 | 716 / 152 | 483.0 |
| Walking, looking upstream | 16,000 → 11,801 | 271 → 271 | 299,011 → 294,812 | 727 / 153 | 487.6 |
| Integra, stopped in night rain | 16,108 → 3,255 | 708 → 707 | 1,538,679 → 1,525,826 | 488 / 152 | 490.5 |
| Looking along the rail in rain, portrait | 20,596 → 0 | 29 → 25 | 144,707 → 124,111 | 499 / 154 | 503.6 |

With the test suite and both drives running, loading through the first driving frame took 121.3 s in the daylight run and 139.2 s in the night run on software WebGL.

The 1280 × 720 desktop run compared the original flat crossing (1798753575) with the detailed crossing after culling (1798757457). Chromium loaded the two packages in 68.5 and 59.1 s respectively while the galleries were being checked. With the Sierra parked at the same position on the span, we alternated render order, discarded four warm-up pairs and measured 18 pairs including one-pixel readback. Median frame time was 904.25 → 1067.0 ms (+18.0%). The middle half of frame times ranged from 764.5 to 1207.8 ms and from 881.1 to 1671.3 ms respectively. Median draws were 735 → 742 and triangles were 590,233 → 602,537 (+2.1%). This comparison includes all canal changes. The different baseline times and wide spread preclude attributing a time saving to culling from these runs. Profile the water, deck and field shading on a phone before raising default resolution.

### Alder Ridge · December 31, 2026

The Sierra climbed from the canal by day and the Integra descended in rain after dark. Each run used a saved road position, gamepad steering and touch camera changes in offline Chromium. For each direction the driver stopped eight times in builds 1798757457 and 1798759471. Counts include the vehicle, shadows and mirrors. The route was the same in both builds. Grade, stopping position and camera orientation varied with the surface.

| View | Draw calls before → after | Triangles before → after |
| --- | ---: | ---: |
| Sierra, first vines, 844 × 390 | 737 → 743 | 599,083 → 646,874 |
| Sierra, mid-climb chase | 734 → 741 | 594,892 → 630,720 |
| Sierra, mid-climb driver | 1,027 → 1,027 | 1,328,847 → 1,419,560 |
| Sierra, 320 × 568 near crest | 728 → 733 | 550,339 → 563,615 |
| Integra, farmhouse, 844 × 390 | 708 → 712 | 1,542,017 → 1,565,608 |
| Integra, downhill driver | 681 → 685 | 1,568,948 → 1,613,486 |
| Integra, downhill chase, 1024 × 768 | 699 → 702 | 1,490,738 → 1,509,533 |

Across the 17 captures per drive, the highest sampled JS heap changed from 523.5 to 539.9 MB in the Sierra and from 528.2 to 542.7 MB in the Integra. The largest renderer counts changed from 661 to 671 geometries and 151 to 152 textures by day, and from 508 to 518 geometries and 153 to 154 textures at night. The extra foliage and sign texture is 2048 × 1024. The two-channel soil shadow map grows from 1776 to 2046 pixels wide at the same 912 pixel height.

With other jobs using the same software renderer, the time from navigation through the initial simulated driving frame was 97.7 → 119.4 s by day and 116.8 → 154.2 s at night. The new sunset run loaded in 96.7 s. This test includes local file interception, browser startup work and simulation initialization. Different concurrent jobs limit the comparison.

The first 1280 × 720 comparison held the Sierra at the mid-climb stop. It alternated render order for four warm-up pairs and 18 measured pairs. Median end-to-end frame time went from 1204 to 1538 ms (+27.7%). The median change within each pair was +18.5%. Draw calls increased from 733 to 739 and triangles from 587,235 to 619,270. The measurements varied considerably on this shared software WebGL renderer, including one frame over six seconds. Investigate the cost of the vine supports, layered alpha-tested vegetation and field shading before promotion. These numbers cannot predict mobile frame rate.

### Filtering the vineyard by distance

The follow-up compares 1798759471 with 1798760956. Eleven isolated scenery views used matching positions, lens settings and lighting. Each submitted fewer triangles. In the closest look at a grape cluster, 0.005% of pixels changed by more than 10 out of 255 in any colour channel. In the aisle it was 0.022% and looking down the hill it was 0.939%. Distant trunks and their small branches account for some visible differences. Sampling the two sides of a leaf can also differ near a clipped edge.

| View | Calls before → after | Triangles before → after |
| --- | ---: | ---: |
| Scenery only, uphill | 19 → 20 | 125,937 → 111,986 |
| Scenery only, downhill | 41 → 42 | 280,880 → 262,902 |
| Sierra, chase mid-climb | 741 → 741 | 630,720 → 616,933 |
| Sierra, driver mid-climb | 1,027 → 1,029 | 1,419,560 → 1,389,362 |
| Sierra, crest on 320 × 568 | 733 → 733 | 563,615 → 558,004 |
| Integra, driver mid-descent | 685 → 687 | 1,613,486 → 1,585,137 |
| Integra, chase mid-descent | 706 → 707 | 1,532,444 → 1,516,938 |

The rainy drive peaked at 154 textures, 520 geometries and 543.7 MB of sampled JS heap, compared with 154, 518 and 542.7 MB. Both touch runs shared the machine with other work. The initial frame took 144.9 s by day and 162.6 s at night on software WebGL. The optimized Sierra took a different route after the crest, stopped for grapes and continued as far as the road beyond the driveway.

The repeat desktop timing test compared the original hill (1798757457) and the filtered vineyard (1798760956). It held the brake from the same saved X, Z and heading. The ground and camera pitch differ between builds. At 1280 × 720 in Chromium, the harness alternated the order of each pair and waited for a pixel readback. After four warm-up pairs it collected 26 pairs. An output formatting error occurred after saving the samples when the CPU column was added. A separate pass verified all 52 saved frames, the stopped poses and the rendering counts before computing the medians.

| Measurement | Original hill | Filtered vineyard |
| --- | ---: | ---: |
| Median frame with readback | 897.4 ms | 1,341.2 ms |
| Middle 50% | 729–1,081 ms | 1,086–1,675 ms |
| Browser process CPU time per frame | 3,410 ms | 5,035 ms |
| Draw calls | 734 | 740 |
| Triangles | 587,291 | 608,114 |
| Time to first driving frame | 97.7 s | 81.9 s |

The median frame cost increased 49.5%. The median of the within-pair percentage changes was +50.6%. The two desktop runs used different host loads and each measured against the pre-vineyard version. The geometry savings alone do not establish a frame time improvement. Profile the terrain and overlapping leaves separately before release. Physical phone performance is unknown.

### Isolating the mid-climb frame cost · January 1, 2027

A separate Chromium session used the optimized package, the same 1280 × 720 Sierra chase view and the same software WebGL renderer. A diagnostic hook skipped selected draws. The simulation, visibility checks and scene traversal remained active. After one warmup for each selection, the harness shuffled the order for ten rounds.

| Draws included | Median frame with readback |
| --- | ---: |
| Entire view | 994 ms |
| Everything except the valley floor | 889 ms |
| Everything except the Alder Ridge batches and red alders | 919 ms |
| Everything except alpha-tested materials | 950 ms |
| Valley floor alone | 317 ms |
| Valley floor, Alder Ridge batches and red alders | 582 ms |

The last two rows include the common frame overhead. The ground is one draw with 9,209 triangles. Its shader also paints the grass, tracks and shadows under the vines, so skipping the trellises leaves some vineyard work in place. The differences between medians do not add up to a breakdown of total frame time.

A second paired run loaded 1798760956 first and 1798757457 second. It shuffled the draw selections and varied which page rendered first. The table uses 13 pairs after two warmup rounds. These three selections kept the game's own chase camera at the parked Sierra.

| Selection | Original hill | Filtered vineyard | Median of paired changes |
| --- | ---: | ---: | ---: |
| Entire view | 1,056.5 ms | 1,148.6 ms | +5.6% |
| Without Alder Ridge batches and red alders | 1,053.6 ms | 960.0 ms | −6.2% |
| Without valley floor | 905.8 ms | 880.5 ms | −13.4% |

The full view took longer in 8 of 13 pairs. The ratio of full-frame medians increased 8.7%, compared with 49.5% in the earlier session. Loading order, instrumented draws and host load varied between sessions. The smaller result does not establish a fix. Applying the graded road camera directly to the old terrain also put the lens below the original hill. Both forced-camera selections in that run were excluded after inspecting the images.

For the scenery comparison the two lowland scenes shared one browser page at 844 × 390. The fixed camera at (2478, 21.2, −1078.13) looked toward (2503, 16.8, −1082.47). The second camera used a constant pitch and an eye height of 3.36 m above each road. Inspection confirmed all four views were above the ground. Each measurement included visibility updates, the selected scenery draws and a pixel readback. Neither scene contained the vehicle, traffic, its shadow pass or the city interface. Each camera and selection used 14 measured pairs after two warmup pairs.

| Camera and selection | Original hill | Filtered vineyard | Slower pairs |
| --- | ---: | ---: | ---: |
| Fixed, ground only | 98.3 ms | 99.0 ms | 7 of 14 |
| Fixed, full scenery | 156.2 ms | 263.1 ms | 12 of 14 |
| Road height, ground only | 77.2 ms | 113.2 ms | 10 of 14 |
| Road height, full scenery | 199.1 ms | 269.9 ms | 11 of 14 |

At the fixed overlook the ground medians were within 1 ms. The full scenery increased from 12 draws and 74,195 triangles to 19 draws and 97,225 triangles. The ground difference was larger at road height, where the new uphill view fills more of the image with soil. Measure the number of overlapping flower, canopy and leaf layers in each view and test the cost of grading and shading the visible area separately. These observations come from software rendering. Physical Android performance remains unmeasured.

### Projectors and field overdraw · January 1, 2027

At 844 × 390 the isolated road camera pointed up Alder Ridge with an eye height of 3.36 m. An additive pass counted screen samples before alpha rejection, with depth testing off. The counts include transparent texels and obscured surfaces. These totals describe projected coverage, including repeated samples at each pixel.

| Layer | Original samples | After trimming | Peak layers before and after |
| --- | ---: | ---: | ---: |
| Grape curtains | 164,943 | 58,566 | 36 → 16 |
| Mustard | 122,506 | 85,111 | 17 → 17 |
| Valley floor | 285,701 | 247,994 | 8 → 4 |

The floor still covered the same 242,876 pixels. At least one grape panel covered 14,715 pixels compared with 14,752 previously. The equivalent figures for mustard were 26,467 and 27,410. These totals do not establish identical foliage coverage after the alpha test.

In a separate timing pass two mapped projectors and two rear spots illuminated the isolated scenery. The projectors used a uniform test image. Each median covers 11 pairs after two warm-ups, with alternating order, shuffled views and a pixel readback. These observations compare the prior vineyard with the lighting and panel optimizations before the final artwork.

| Isolated camera | Earlier | Optimized |
| --- | ---: | ---: |
| Road, day | 278.4 ms | 217.7 ms |
| Road, night | 259.9 ms | 183.5 ms |
| Overlook | 244.6 ms | 205.4 ms |
| Driver height | 262.2 ms | 188.1 ms |

### Signed build 1798763495 · gameplay

Offline Chromium rendered the packaged web files with software WebGL. Both drives ran under a controlled clock with WebGL draws at stops. A probe recorded rendering passes, geometry and texture counts, and JavaScript heap in those views. The test runner used touch emulation and simulated controller input. During concurrent startup, the Sierra took 164.4 s and the Integra took 191.1 s from navigation to the first simulated pose. This includes test initialization on a shared software renderer. A physical phone load time and sustained driving frame rate remain unknown.

| View | Draw calls | Triangles before | Triangles now | Textures now |
| --- | ---: | ---: | ---: | ---: |
| Sierra looking uphill from the cab | 1,029 | 1,389,362 | 1,389,362 | 151 |
| First bunch at 390 × 844 | 532 | 774,329 | 773,449 | 152 |
| Two bunches at 320 × 568 | 198 | 257,592 | 256,064 | 153 |
| Rainy downhill from the Integra | 687 | 1,585,137 | 1,585,137 | 154 |

The preceding build was 1798760956. Draw and texture counts in the table were unchanged in all four comparisons. Daytime captures reached 686 geometries, 153 textures and 544,519,229 bytes of used JavaScript heap. The wet return reached 520 geometries, 154 textures and 542,937,809 bytes. Each figure is the maximum observed for that measure.

The 1280 × 720 comparison used a stopped Sierra facing uphill in three separate Chromium pages on the same software renderer. A saved road position was applied to each hill. The two vineyard builds reached identical coordinates. The original hill placed the stopped vehicle roughly 11 mm away horizontally and at a different pitch. All pages used the same clock increment and readback. The test cycled through all six page orders four times after six warm-up rounds, after both drives and the automated suite ended.

| Build | Median frame | Middle 50% | Median draws | Median triangles |
| --- | ---: | ---: | ---: | ---: |
| 1798757457, original hill | 1,303.0 ms | 1,051–1,798 ms | 734 | 587,289 |
| 1798760956, first optimization | 1,679.2 ms | 1,283–2,375 ms | 740 | 608,112 |
| 1798763495, revised vineyard | 1,622.4 ms | 1,137–1,938 ms | 740 | 608,112 |

The revised vineyard was faster than the previous one in 13 of 24 pairs. Its median fell by 3.4%, with a median paired change of −10.8%. Compared with the original hill, only 9 of 24 pairs were faster. The median increased by 24.5%, with a median paired change of +13.1%. The timing distributions overlap substantially. This run does not establish that the vineyard fits the original frame budget.

The final artwork was also tested directly against 1798760956 in the isolated two-projector setup, with 11 measured pairs after two warm-ups. In this repeat, the road median went from 325.1 to 338.5 ms, the night road from 257.9 to 228.2 ms, the overlook from 188.2 to 195.8 ms and the driver's eye height from 268.7 to 221.6 ms. The new build was faster in 6, 7, 7 and 10 of 11 pairs respectively. The mixed results at road height and at the overlook are another reason to keep the isolated timings separate from a complete drive.

### Alder Ridge storage barns and harvest truck · 2027-01-01

Compared the same 17 isolated views of the lowlands with the full green flatbed at all distances and with the smaller model beyond 83 m. No RGB pixels changed in those captures. The distant truck took 1,668 triangles instead of 8,232. The daytime road scene fell from 108,550 to 101,986 triangles with one additional draw. The barn gable view retained 184,647 triangles in both cases. These are two variants of the new truck. With the previous rectangular cab and the original siding that gable view took 173,911 triangles.

The Sierra comparisons below use the web bundles from APKs 1798763495 and 1798764958 in offline Chromium with a controlled simulation clock. The input replay emulated touch and gamepad controls. A rendering probe counted the WebGL submissions at each stop. The first two approaches took 153.4 and 159.7 seconds respectively to reach the first simulated pose during concurrent loading and tests on this host.

| Arrival at 844 × 390 | Calls before → after | Triangles before → after | Textures after | Geometries after | JS heap after |
| --- | ---: | ---: | ---: | ---: | ---: |
| Between gate posts | 738 → 739 | 571,774 → 573,754 | 16 | 367 | 501.9 MiB |
| Looking up the drive from the cab | 621 → 622 | 753,948 → 759,758 | 29 | 400 | 501.8 MiB |
| End of the wheat, chase camera | 738 → 739 | 609,678 → 618,174 | 29 | 405 | 496.4 MiB |
| Same stop, including mirrors | 626 → 627 | 832,698 → 841,427 | 29 | 405 | 497.6 MiB |
| Parked at the house | 740 → 740 | 602,733 → 602,882 | 29 | 405 | 492.1 MiB |

For a separate timing pass, both versions started with the same Sierra pose at the end of the wheat. The engine was running and the brake held, using the 844 × 390 chase view. After four warm-up pairs I timed 20 pairs, alternating the order of the versions. Software WebGL frame time including one pixel readback went from 861.0 ms (middle half 650–1,174) to 871.9 ms (767–1,272). The newer version was faster in 9 pairs. The 1.3% increase in the median is small relative to the variation. These measurements cannot predict phone frame rates or resolve the earlier desktop slowdown on the vineyard climb.

The complete drive follows the same turn into the farm. Both replays stopped at the same eight marks. The largest gap between corresponding recorded vehicle positions was under 5 mm. The walking cameras and traffic can differ slightly, so the figures below include changes outside the barn and truck. Renderer memory counts accumulate as new views open.

| Location and viewport | Calls before → after | Triangles before → after | Textures after | Geometries after | JS heap after |
| --- | ---: | ---: | ---: | ---: | ---: |
| Garden path, 844 × 390 | 385 → 385 | 397,208 → 396,397 | 19 | 380 | 501.4 MiB |
| Barn from the loop, 1024 × 768 | 481 → 482 | 923,695 → 943,741 | 146 | 660 | 492.7 MiB |
| Looking at the flatbed, 390 × 844 | 25 → 25 | 97,564 → 103,984 | 146 | 660 | 494.1 MiB |
| Siding, 320 × 568 | 126 → 124 | 311,807 → 308,510 | 146 | 662 | 501.7 MiB |
| Cab on the way out, 844 × 390 | 638 → 636 | 858,441 → 874,129 | 150 | 734 | 503.1 MiB |

### Farmhouse camera visibility · 2027-01-01

At the turn in the drive, both the windshield and the rear feed submitted all 20,897 triangles of the porch and 12,076 triangles of the garden. The far edge of the plant and path bounds can reach the mirror while most of the scene is ahead of the car.

I compared seventeen fixed captures of the lowlands at 844 × 390 with and without independent camera ranges for the shared porch and garden meshes. All RGB pixels matched and all the captures took fewer triangles, with the same number of draws or one fewer. Splitting indoor furniture as well changed a few pixels in the hallway, so the interior draw order stayed unchanged.

| Isolated view | Triangles in 1798764958 scenery | With camera ranges | Reduction |
| --- | ---: | ---: | ---: |
| Looking back at the gate | 146,998 | 114,121 | 22.4% |
| Turn toward the house, front | 98,121 | 89,789 | 8.5% |
| Same position, rear | 155,787 | 127,038 | 18.5% |
| Gable, day or night | 184,647 | 153,210 | 17.0% |
| Barn doors | 227,817 | 197,244 | 13.4% |
| Inside, looking toward the porch | 235,386 | 227,833 | 3.2% |

The shared vertex arrays and textures stay the same. Each of the seven plots now has two independent index buffers and visibility bounds for groups of triangles. The separate mirror range reuses each mesh's index buffer. The triangle savings alone do not measure the cost of updating these buffers.

### Farmyard gameplay in 1798766243

The same Sierra approach with the optimized porch and garden meshes ran in Chromium against the signed APK's web bundle. The browser emulated touch at 844 × 390, 1024 × 768, 390 × 844 and 320 × 568. It reached the initial pose in 87.4 s during concurrent tests. Heap readings were 803.2 MiB at the entrance and 498.3 MiB at the next stop. These are individual readings without forced garbage collection.

At the barn turn, the porch and garden went from 32,973 triangles in each lens to 24,833 in the front and 3,840 behind. The two ranges together saved 37,273 triangles. The first farmyard version kept the full models in both lenses there. The counts below include the rest of the simulator. Small differences in view angle, moving traffic and people can affect the totals.

| View | Draw calls, 1798764958 → 1798766243 | Triangles before → after | Textures after | Geometries after | JS heap after |
| --- | ---: | ---: | ---: | ---: | ---: |
| Approach, driver | 622 → 621 | 759,758 → 747,978 | 29 | 400 | 499.4 MiB |
| Barn turn, driver | 627 → 627 | 841,427 → 804,154 | 29 | 407 | 500.4 MiB |
| Parked, chase | 740 → 740 | 602,882 → 588,993 | 29 | 407 | 505.9 MiB |
| Barn from the loop, 1024 × 768 | 482 → 482 | 943,741 → 917,116 | 149 | 669 | 521.1 MiB |
| Flatbed, 390 × 844 | 25 → 26 | 103,984 → 71,267 | 149 | 669 | 516.3 MiB |
| Siding, 320 × 568 | 124 → 123 | 308,510 → 275,665 | 150 | 670 | 518.4 MiB |
| Return toward the road, driver | 636 → 635 | 874,129 → 840,092 | 153 | 738 | 507.4 MiB |

On return, the rear feed retained 31,629 porch and garden triangles. The house and wheat remained visible in the mirrors. The forward pass only needed 288. An additional timing probe at the exit referenced a frame counter outside its script scope. The drive and captures had already finished. No exit timing is reported.

I repeated the timing test separately at the recorded barn turn using the driver camera. The two APKs used the identical saved position, heading, engine and brake state. The controlled clock advanced by 125 ms to request a mirror refresh on every frame. The counter confirmed a mirror render in all samples. After four warm-up pairs, sixteen pairs alternated their order. The software WebGL measurement includes one pixel readback.

| Version | Median | Middle half | Draw calls | Triangles |
| --- | ---: | ---: | ---: | ---: |
| 1798764958 | 1,501.0 ms | 1,387–1,899 ms | 630 | 845,279 |
| 1798766243 | 1,531.3 ms | 1,291–1,702 ms | 630 | 808,006 |

The second version was faster in 9 of 16 pairs but 2.0% slower by the ratio of medians. The test confirms the geometry savings with the mirrors active. It does not establish a frame time improvement or device performance.

### Alder Ridge at picking distance · 1798767962

These are fixed 844 × 390 scenery cameras in software WebGL. They separate the cost of the new details from the change in the walking camera angle. Each comparison starts with the source of 1798766243. The close views add modeled leaves, tendrils, hardware and small plants. Both versions use the same number of textures in every pair.

| Scenery view | Draw calls before → after | Triangles before → after | Textures |
| --- | ---: | ---: | ---: |
| Along the uphill road | 20 → 20 | 101,986 → 102,670 | 14 |
| Along the picking aisle | 27 → 28 | 191,307 → 214,267 | 14 |
| Toward the row at eye level | 42 → 44 | 285,957 → 298,748 | 14 |
| Looking down at the fruit | 9 → 11 | 16,924 → 28,352 | 14 |
| Facing the end post | 26 → 28 | 178,930 → 192,653 | 9 |
| Across the numbered row ends | 46 → 48 | 324,210 → 333,141 | 14 |

With the new plants and hardware held constant, skipping the original orchard soil work east of the blend produced identical pixels in 16 comparisons. Seven covered the road and vines, including a night view. Nine covered the two farms, including the apple rows, pasture, driveway and porch at night. Across 12 alternating pairs after two warmups, the optimized shader was faster in seven pairs in each of the two uphill day views and eight at night. Other work was running at the time and the two night medians disagreed with the paired result. These timings alone cannot establish a speedup.

### Road and picking comparisons · 1798766243 to 1798767962

Both drives used the web files extracted from signed APKs in offline Chromium. A controlled clock advanced between stops with rendering suppressed. The counts include the vehicle, shadows and any active mirrors on the captured frames. Most screens were 844 × 390. The two walks used slightly different foot positions because the second walker stopped to read the new sign. Every Sierra stop was within 3 mm of the original drive.

| Daylight view | Draw calls before → after | Triangles before → after | Textures after | Geometries after | JS heap after |
| --- | ---: | ---: | ---: | ---: | ---: |
| Beyond the bridge, cab | 1,023 → 1,023 | 1,400,060 → 1,400,468 | 149 | 651 | 503.2 MiB |
| Uphill, chase | 742 → 744 | 616,865 → 618,150 | 149 | 655 | 501.8 MiB |
| Uphill, cab | 1,030 → 1,034 | 1,399,854 → 1,402,908 | 150 | 669 | 503.6 MiB |
| Approaching turnout, 1024 × 768 | 738 → 739 | 561,437 → 561,905 | 150 | 669 | 504.5 MiB |
| Parked, cab | 1,027 → 1,029 | 1,348,504 → 1,350,295 | 151 | 677 | 506.7 MiB |
| Row 56 prompt, 390 × 844 | 532 → 167 | 776,749 → 184,047 | 151 | 687 | 516.1 MiB |
| Row 55 prompt, landscape | 474 → 443 | 914,008 → 928,961 | 153 | 691 | 509.2 MiB |
| Back in the truck, chase | 737 → 737 | 561,915 → 561,915 | 153 | 691 | 515.1 MiB |

The camera now looks down toward the fruit. The smaller count in row 56 comes largely from hiding the horizon. Row 55 still includes distant scenery. Memory peaked at 520.0 MiB of sampled JS heap, up from 517.4 MiB with the older game. Renderer textures peaked at 153 for both drives. With other browser contexts running during startup and the unit suite running during the daylight test, the new daylight and night sessions took 173.5 s and 125.6 s from navigation to the first simulated vehicle pose. The first measured stop took a further 59.1 s and 113.3 s to render, read back and capture on this software renderer. Those loads are unsuitable for estimating phone startup times.

A separate 320 × 568 emulated phone at 2× device density repeated the walk to the sign and the first bunch using the controls in the game. Performance used 320 × 568 driving and 320 × 524 walking. High used 640 × 1136 and 640 × 1048 respectively. The captured screen remained 640 × 1136 in both modes. Only the 3D canvas changed resolution. A downward drag on a 320 px screen in row 55 moved the camera pitch from −35.9° to +14.3°. The view held after release.

The Integra repeated the descent in rain at night. The same eight stops were within 2.2 mm of the earlier drive. Sampled JS heap peaked at 533.2 MiB, up from 521.8 MiB. Both runs reached 154 textures. The new run reached 527 geometries and the old one reached 523.

| Wet night view | Draw calls before → after | Triangles before → after |
| --- | ---: | ---: |
| Vineyard gate, cab | 686 → 686 | 1,561,399 → 1,562,127 |
| Turnout, 1024 × 768 | 702 → 702 | 1,505,548 → 1,505,717 |
| Descent, chase | 707 → 708 | 1,523,538 → 1,524,291 |
| Descent, cab | 688 → 692 | 1,595,768 → 1,598,266 |

### Sierra uphill timing at X ≈ 2486.8 m · 2027-01-01

I opened all three builds in desktop Chromium at 1280 × 720, held the brake with the engine running and timed the chase camera. Each round rotated through one of the six possible orders. Six warmup rounds preceded 24 measured rounds. Each timing ran one 16 ms simulation step, rendered the scene and read one pixel back from WebGL. The cars remained stationary. Horizontal coordinates of the two vineyard builds agreed and were about 11 mm from the pre-vineyard car. The grade and the resulting camera pitch differ. CPU time sums the browser process tree across cores, including the other open pages. The middle half uses inclusive quartiles.

| Terrain and build | Median frame | Middle half | Median browser CPU | Median draws | Median triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original hill, 1798757457 | 1,224.4 ms | 991–1,577 ms | 4,885 ms | 734 | 587,289 |
| Vineyard and barn, 1798766243 | 1,323.9 ms | 1,001–1,811 ms | 5,160 ms | 741 | 612,732 |
| New vines and soil change, 1798767962 | 1,446.7 ms | 1,138–1,786 ms | 5,625 ms | 741 | 613,196 |

The new build took 18.2% longer by the ratio of medians against the original hill and was faster in 7 of 24 pairs. Relative to 1798766243 the median was 9.3% higher. It was faster in 11 of 24 pairs, with a median paired time change of +6.5%. The latter comparison adds only 464 triangles at the median with no additional draw calls. The differences vary considerably across rounds. This experiment cannot assign the difference to a specific part of the rendering work. It also cannot establish device FPS. The uphill regression remains open.

### Night walk at the hilltop farmhouse · 1798767962

The separate Sierra test used the signed game files and the same gated drive in rain. The first pose took 85.7 s in software Chromium. The first presented stop took 23.9 s to render and capture. Across 19 views, sampled JS heap reached 726.2 MiB at the entrance and fell to 503.9 MiB at the exit. The renderer reached 741 geometries and 147 textures.

| View | Draw calls | Triangles | Textures | Geometries |
| --- | ---: | ---: | ---: | ---: |
| Toward the barn and porch | 742 | 649,962 | 16 | 376 |
| Front walk | 387 | 424,881 | 19 | 380 |
| Hall looking upstairs, lamps on | 38 | 149,377 | 19 | 380 |
| Hall switch facing the windows, lamps off | 441 | 552,077 | 144 | 660 |
| Garden from the kitchen | 34 | 99,826 | 144 | 664 |
| Preserves shelf, 320 × 568 | 80 | 223,485 | 145 | 672 |
| Sierra and flatbed from the front walk | 1,153 | 1,054,373 | 147 | 672 |

The first view of the switch took 42.4 s including the screenshot. The two hall frames have different viewing directions as well as different lighting. The later garden frame retained the textures but used fewer draws. Separate the effect of the window view from the lamp state in a repeat test.

### Farmhouse and Orchard Bridge · 1798767962 to 1798771025

Chromium used software WebGL, an offline copy of each APK and the same saved starts. The controlled replay skipped intermediate renders and counted selected frames, including any mirror passes. Textures and geometries are renderer allocations at that point in the trip. The JavaScript heap varies with collection. At the rainy hall turn it measured 508.0 MiB before and 509.0 MiB after. At the daylight barrel it measured 513.0 and 514.2 MiB.

| View | Draw calls | Triangles | Textures | Geometries |
| --- | ---: | ---: | ---: | ---: |
| Hall looking toward town, day | 448 → 315 | 729,862 → 730,712 | 145 → 69 | 659 → 575 |
| Hall looking toward town, night rain | 441 → 45 | 552,077 → 207,865 | 144 → 22 | 660 → 416 |
| Kitchen looking outside, night rain | 35 → 28 | 99,890 → 105,897 | 144 → 22 | 664 → 419 |
| Barrel looking toward bench, 844 × 390 | 29 → 30 | 90,806 → 95,503 | 150 → 72 | 738 → 655 |
| Same garden, 1024 × 768 | 24 → 26 | 70,593 → 75,290 | 150 → 72 | 738 → 655 |
| Looking back under the roses, day | 518 → 514 | 715,608 → 719,931 | 150 → 72 | 739 → 656 |
| Integra driver passing the gate, night rain | 686 → 282 | 1,562,127 → 1,159,578 | 152 → 24 | 503 → 160 |
| Integra driver near the bridge, night rain | 685 → 310 | 1,598,361 → 1,260,727 | 154 → 33 | 525 → 199 |

On the earlier night walk, turning away from the stairs before touching the switch raised the texture count from 19 to 144. The first capture took 47.12 s. Switching the lamps off and on then took 1.20 and 2.21 s with no new textures. With the updated rain range the count went from 19 to 22. Those three captures took 12.47, 3.08 and 2.94 s. In the new close kitchen view, 4,014 pixels changed by more than eight levels in at least one RGB channel between two stationary frames. All were in the window opening, which also shows the exterior.

On the bridge we changed weather without moving. The new chase view submitted 300 calls in fog, 605 in clear weather and 337 back in rain. The driver view included 16, 20 and 20 mirror draws respectively. Renderer textures reached 80 after clearing and stayed resident in the next shower.

These totals come from trips with different workloads on the host. Time to the first road step on the two previous Sierra trips was 68.44 s in daylight and 67.13 s in rain. During the concurrent checks the new Sierra trips took 154.64 and 145.21 s, and the downhill Integra took 160.55 s. The first clear hall capture took 50.46 s before and 106.79 s under that heavier load. Capture timings include the browser round trip and screenshot. They cannot predict Android frame rate.

At the uphill Sierra stop a separate diagnostic delayed the sky draw. The view matched, but across 18 balanced rounds after six warmups it won only nine times. The median paired time ratio was 1.010. Hiding the vineyard as a diagnostic reduced the ratio to 0.883 with 11 wins. The build retains the original draw order and the full grape rows. The earlier uphill timing concern remains open.

### Repeat measurements at the switch · 1798767962 and 1798771025

Two fresh sessions drove to the same porch and approached the light switch from the stairs at 844 × 390. The first pair of sessions waited for the other driving replays and regression suite to finish. The first time the view turned toward town, capture took 55.59 s on the earlier build and 47.56 s on the garden build. In a second pair with reversed order the garden capture took 56.75 s and the earlier build took 48.20 s. The type check overlapped part of the second garden capture. The order changed the result and there are too few samples to establish a first-view improvement.

After both sessions had shown the view, the test alternated individual renders, reversing the order on each round. Each sample included a readback of one pixel to force completion, plus the Playwright round trip. The view stayed fixed and each renderer discarded four warmup samples. The software renderer submitted the same geometry on each measured repeat in a session.

| Sequence | Pairs | Earlier median | Garden median | Median of paired time ratios | Garden faster |
| --- | ---: | ---: | ---: | ---: | ---: |
| Earlier build loaded first | 12 | 742 ms | 995 ms | 1.158 | 4 |
| Garden build loaded first | 48 | 843 ms | 1,040 ms | 1.099 | 18 |

The longer series ranged from 444 to 2,187 ms on the earlier build and 443 to 2,511 ms on the garden build. The median paired ratio across all 60 samples was 1.101. The reduction in distant signs and renderer allocations has yet to yield a faster stationary frame. The hall still draws the valley floor and several distant parking decks before the near interior walls.

### Walking directory trip · 1798772577

From a saved Sierra start at Orchard Farm the first road step took 122.26 s on software WebGL during the regression suite. The trip used the walking directory to reach Alder Ridge. The previous drive parked next to the new garden while this visit left the truck over a kilometre away. That changes the number of vehicle parts in view. The comparison above uses matched driving starts.

| Stop | Width × height | Draw calls | Triangles | Renderer textures | Geometries |
| --- | --- | ---: | ---: | ---: | ---: |
| Arrival facing the bench | 320 × 568 | 23 | 66,205 | 27 | 409 |
| Same view after rotating | 844 × 390 | 31 | 95,495 | 28 | 416 |
| Seated facing the kitchen | 844 × 390 | 84 | 445,655 | 39 | 441 |
| Same seat in portrait | 390 × 844 | 35 | 174,934 | 39 | 441 |

### Drawing the room before the valley · 1798772577

A local experiment at the same hall switch compared the packaged renderer, drawing the opaque walls and furnishings first, and substituting the plain dry glass material. Each variant matched every channel in the 844 × 346 WebGL buffer. Drawing the walls first moved the room from draw index 165 to index 0. The two glass surfaces stayed transparent. We alternated all six orders, warmed up for six rounds and measured 24 more after the suite and directory trip ended. Each render included a pixel readback and browser round trip.

| Variant | Median | Median time ratio to packaged | Faster rounds |
| --- | ---: | ---: | ---: |
| Packaged | 934 ms | 1.000 | — |
| Walls first | 925 ms | 0.886 | 16 of 24 |
| Plain dry glass | 1,073 ms | 1.158 | 10 of 24 |

The difference between the individual medians for the wall order was only 9 ms. Check multiple views, particularly the west windows and the stairs, before changing draw priority. The package retains the existing render order and rain glass.

### Orchard Farm entrance · Android build 1798774557

Offline Chromium with software WebGL, controlled clock and emulated touch. The baseline uses the game files from 1798772577. The daylight replay used files extracted from the signed update. The night replay used the same Vite output, checked byte for byte against the APK. The replay begins 19 m before the visitor bay, facing the house, with the Sierra by day and the Integra in night rain. The cab captures include a mirror refresh. Each row counts WebGL triangle submissions in one frame, including shadow and mirror passes. In the mirror column only the 512 × 224 rear target is counted.

| View | Draw calls | Triangles | Mirror triangles | Geometries after | Textures after | JS heap after |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Sierra, chase by barn | 789 → 798 | 899,195 → 959,475 | — | 407 | 31 | 502.7 MiB |
| Sierra, cab by barn | 986 → 988 | 1,825,457 → 1,787,258 | 950,278 → 912,931 | 620 | 85 | 508.4 MiB |
| Sierra, chase at turn | 781 → 782 | 869,277 → 881,379 | — | 620 | 85 | 505.0 MiB |
| Sierra, cab at turn | 988 → 986 | 1,795,899 → 1,754,023 | 953,464 → 924,954 | 623 | 86 | 506.0 MiB |
| Sierra, 320 × 568 chase | 766 → 767 | 686,175 → 698,321 | — | 623 | 86 | 506.9 MiB |
| Sierra, 1024 × 768 chase | 772 → 772 | 791,946 → 804,004 | — | 623 | 86 | 509.6 MiB |
| Sierra, 390 × 844 walk | 592 → 629 | 592,108 → 668,833 | — | 708 | 86 | 522.2 MiB |
| Sierra, 1280 × 720 walk | 758 → 713 | 784,268 → 768,057 | — | 708 | 86 | 518.4 MiB |
| Integra, chase by barn | 348 → 357 | 1,345,682 → 1,397,416 | — | 182 | 33 | 811.6 MiB |
| Integra, cab by barn | 416 → 416 | 1,670,785 → 1,632,338 | 423,864 → 387,577 | 244 | 48 | 508.7 MiB |
| Integra, chase at turn | 342 → 343 | 1,312,923 → 1,324,905 | — | 245 | 48 | 512.7 MiB |
| Integra, cab at turn | 415 → 415 | 1,637,641 → 1,596,637 | 426,794 → 398,828 | 247 | 49 | 504.6 MiB |
| Integra, 320 × 568 chase | 328 → 328 | 1,173,645 → 1,185,363 | — | 247 | 49 | 506.0 MiB |
| Integra, 1024 × 768 chase | 334 → 335 | 1,261,874 → 1,274,360 | — | 247 | 49 | 505.3 MiB |
| Integra, 390 × 844 walk | 290 → 303 | 1,119,073 → 1,182,254 | — | 447 | 49 | 512.8 MiB |
| Integra, 1280 × 720 walk | 338 → 340 | 1,286,323 → 1,293,020 | — | 447 | 49 | 512.8 MiB |

The former barn view was an opaque wall. Recovering the chase view adds nine calls in each frame. At the turn, the new track and landscaping add one chase draw and about 1.4% more triangles by day and 0.9% in rain. In the driver view both complete frames at the turn save more than 41,000 triangles. The number of resident textures in each cab stays the same. A few additional geometries share the original vertex data.

On foot, both stops moved with the post. The wider portrait field of view keeps the two-sided display in frame. It also admits more scenery. At 390 × 844, daytime submissions rose 13% in the walk up to the parking face. The 1280 × 720 shot of the same post needed 2.1% fewer triangles. Recheck portrait frame times on mobile before changing the close view or the background.

First load to a drivable state in the final replays took 177.0 s by day and 176.8 s at night, with the suite and other browser jobs sharing four CPU cores. These times include offline routing and shader initialization. The initial rainy view read 811.6 MiB of JavaScript heap. The next reading was 508.7 MiB without forcing collection. The readings exclude native and GPU memory.

At the last stop after restarting the Sierra, the clock-controlled harness measured a median of 986 ms in chase and 2,114 ms in the cab at 844 × 390. Each sample advances three simulation steps, submits one measured image and reads a pixel back synchronously. The cab also renders the rear target. Eight samples per camera after two warmups ranged from 647 to 2,064 ms and 1,212 to 3,031 ms respectively. These are software-renderer harness times, including waits for the GPU process. They cannot establish a hardware frame rate.

### Orchard Farm wheel tracks · daylight

The matched Sierra runs used the same start on the service lane in Android builds 1798774557 and 1798776713. Offline Chromium loaded the game files from each build with a draw counter and a controlled simulation clock. The new lamp glow is inactive in daylight. Counts include the passes used to display the frame, including shadows and mirrors.

| Emulated viewport and view | Draw calls before → after | Triangles before → after | Geometries after | Textures after | JS heap after |
| --- | ---: | ---: | ---: | ---: | ---: |
| 844 × 390, lane by the barn | 798 → 798 | 959,475 → 959,475 | 407 | 31 | 501.0 MiB |
| 844 × 390, cab with mirrors | 988 → 986 | 1,787,258 → 1,787,394 | 620 | 85 | 505.6 MiB |
| 1280 × 720, approaching the bay | 781 → 782 | 852,797 → 854,553 | 623 | 86 | 508.4 MiB |
| 320 × 568, approaching the bay | 767 → 766 | 698,321 → 698,301 | 623 | 86 | 507.3 MiB |

For the 1280 × 720 parking approach, I measured absolute luma differences between horizontally neighbouring pixels in two unobstructed gravel patches. The mean rose from 5.07 to 6.42 behind the pickup (201 × 85 pixels starting at 260, 570) and from 4.78 to 7.00 in the service lane (160 × 32 starting at 971, 476). These are local contrast readings in the captured image on a 0–255 scale using Rec. 709 weights. The raster resolution stayed fixed. Compare the same regions visually at actual size to see whether the extra variation reads as stone.

### Paired lamps at night

The Integra faced visitor parking in rain. The Sierra faced the junction in Pine Hills in clear weather. Both were stationary in Drive with the brake held. The scatter mesh submitted 32 triangles for the Integra and 20 for the Sierra in each of these 844 × 390 captures. The Sierra added one draw. The new ground reflection path also removes work from the flat street pass at the farm.

| Car and view | Draw calls before → after | Triangles before → after | Geometries after | Textures after | JS heap after |
| --- | ---: | ---: | ---: | ---: | ---: |
| Integra, chase | 357 → 357 | 1,397,490 → 1,398,058 | 182 | 33 | 504.8 MiB |
| Integra, driver | 416 → 415 | 1,632,107 → 1,632,667 | 244 | 48 | 502.9 MiB |
| Sierra, chase | 932 → 933 | 1,593,873 → 1,593,893 | 474 | 41 | 500.6 MiB |
| Sierra, driver | 1,563 → 1,564 | 3,629,911 → 3,629,931 | 822 | 91 | 504.4 MiB |

For the Integra chase view, three 12 × 8 patches across the brake reflection started at y = 304 and were centred at x = 398, 430 and 465. Mean red channel values went from 130.8, 71.8 and 113.3 to 171.6, 15.6 and 187.5. The darker valley between two brighter patches matches the separated reflections visible in the screenshot. The channel values describe the final image only.

Two pages in one Chromium process ran the Integra in rain at the same point on the service lane. The order of rendering the two builds alternated in each pair. Each measurement covers three simulated steps, submission of one image, and a synchronous pixel readback. The lamp state and car position matched at the end. Of 14 pairs per camera, I discarded the first two to warm the caches.

| Camera | Median ms before → after | Median change within each pair | Faster pairs | Range after, ms |
| --- | ---: | ---: | ---: | ---: |
| Chase | 1,724 → 1,583 | −10.9% | 10 of 12 | 1,112–3,776 |
| Driver with mirror | 2,379 → 2,271 | −7.2% | 7 of 12 | 1,742–3,043 |

The software renderer had substantial timing variation, especially with the mirror active. The run found no consistent slowdown. The first page reached the road in 89.4 seconds and the second in 51.3 seconds. The second could reuse compiler caches, so those times do not establish a load time improvement. Both frame and load measurements require a hardware follow-up.

### At the garden gate · January 1, 2027

Compared 1798776713 with 1798779300 on the same approach and walk at Orchard Farm. All 46 matched views had the same draw and texture counts before and after. The largest increase in submitted triangles was 0.42%. The final daytime return to the car retained 719 geometries against 715 before. The other 45 geometry counts matched.

| View | Draw calls | Triangles before → after | Geometries | Textures | JS heap MiB before → after |
| --- | ---: | ---: | ---: | ---: | ---: |
| Night rain, Integra driver | 414 | 1,597,197 → 1,599,021 | 247 | 49 | 510.5 → 508.9 |
| Night rain, gate at 844 × 390 | 244 | 975,105 → 976,779 | 338 | 55 | 510.3 → 508.2 |
| Night rain, gate at 320 × 568 | 171 | 677,928 → 679,314 | 338 | 55 | 510.2 → 508.4 |
| Day, Sierra driver | 988 | 1,754,343 → 1,756,263 | 623 | 86 | 506.1 → 505.6 |
| Day, gate at 844 × 390 | 502 | 951,355 → 952,933 | 709 | 88 | 509.8 → 509.6 |

In the 844 × 390 night rain captures the mean sRGB luma of a 46 × 56 px patch at (413, 308) on the walk went from 33.1 to 66.3 out of 255. Flowers at (371, 278), 13 × 28 px, went from 20.2 to 49.1. The 25 × 14 px roof sample at (407, 145) stayed at 44.7. These are image values, not calibrated illumination measurements.

The first rainy approach sampled 730.6 MiB of JS heap against 508.1 MiB before. All subsequent rainy views of the new build ranged from 503.4 to 518.7 MiB. The initial peak needs a check on device. Elapsed time from page launch to the prepared road increased from 87.8 to 191.0 s for night rain and from 92.0 to 179.7 s for daylight. The new runs shared the software renderer host with other browser work and the full test suite, so load time needs an isolated comparison.

The separate comparison against the website's game code used archived 1798735702 and current 1798779300. It includes all intervening changes. The new build submitted between 8.0% and 21.3% fewer triangles at the six daylight stops. In the 320 × 568 gate view the count went from 613,689 to 482,705 at 414 draw calls. Renderer geometry counts fell from 755 to 709. Texture counts rose from 61 to 88 here and fell from 157 to 88 when looking toward the barn. The gate sample used 509.8 MiB of JS heap compared with 455.8 MiB earlier. The APK run included the drive into the yard, while the older run started at the parked position.

On the emulated device with pixel ratio two, the game rendered the portrait gate view at 320 × 524 pixels on Performance and 640 × 1048 on High. In landscape the two buffers measured 844 × 346 and 1688 × 692. The parked view used 320 × 568 and 640 × 1136. The extra resolution is most evident on the edges of window frames, thin leaves and individual fence boards. The phone test used the existing user choice in Driving controls. The default remains Auto.

#### Repeated frames in rain

Two offline Chromium pages used the same saved parking position, Integra and walk to the gate. The camera stopped at (1177.25, −1049.01) in night rain at 844 × 390. This shorter visit had a different set of resident objects from the full drive. It submitted another 1,674 triangles on the new build with matching draw counts. Timings include a controlled simulation advance, one full render and a synchronous pixel readback on llvmpipe. Each series alternated page order and discarded two warmup pairs.

| Run | Pairs | Median ms before → after | Median time change within pairs | Faster on 1798779300 |
| --- | ---: | ---: | ---: | ---: |
| Other replays active | 10 | 2,163 → 2,064 | +3.2% | 5 |
| New build loaded first, other replays active | 14 | 1,688 → 1,889 | +13.2% | 4 |
| After other replays finished | 32 | 1,131 → 925 | −13.7% | 23 |

The first run sampled 508.6 → 811.9 MiB median JS heap. The next two runs requested garbage collection before and after the samples. Final heap after collection was 501.95 → 502.66 MiB and 502.14 → 502.69 MiB respectively. The earlier large difference did not persist. These readings exclude GPU memory. Time to the prepared road in seconds was 96.4 → 94.9, 99.7 → 122.5 and 148.6 → 58.6. Other replays were still active when the first page of the last pair loaded. Timing varied substantially. A physical device is needed to assess startup and sustained frame rates.

## Orchard Farm on a paced phone · Android 1798782099

Offline Chromium replayed the game files from signed builds 1798779300 and 1798782099 with emulated touch and a device pixel ratio of two. Each visit began at the same point in the service lane. The Auto controller received 135 intervals of 50 ms followed by 165 intervals of 33.33 ms before driving. Simulation time was controlled and intermediate WebGL draws were skipped. The screenshots and counts are from fully rendered selected frames. Each buffer size excludes any toolbar outside the 3D view.

| View | Buffer in pixels | Draws | Triangles | Geometries | Textures |
| --- | --- | ---: | ---: | ---: | ---: |
| Sierra in daylight, driver | 844 × 390 → 1223 × 565 | 1,060 → 1,062 | 1,801,558 → 1,803,118 | 693 → 695 | 89 |
| Sierra in daylight, parked | 844 × 390 → 1223 × 565 | 780 → 782 | 845,683 → 847,243 | 693 → 695 | 89 |
| Sierra in daylight, gate | 844 × 346 → 1223 × 501 | 494 → 496 | 921,473 → 923,073 | 701 → 703 | 91 |
| Sierra in daylight, 320 px | 320 × 524 → 463 × 759 | 411 | 473,449 → 473,585 | 701 → 703 | 91 |
| Sierra in daylight, hall | 844 × 346 → 1266 × 519 | 111 | 396,316 → 396,452 | 711 → 715 | 92 |
| Sierra in daylight, slowdown | 844 × 390 | 773 | 813,422 → 813,418 | 721 → 717 | 92 |
| Integra in night rain, driver | 844 × 390 → 1223 × 565 | 413 → 415 | 1,594,316 → 1,595,876 | 249 → 251 | 49 |
| Integra in night rain, parked | 844 × 390 → 1223 × 565 | 338 → 340 | 1,285,741 → 1,287,301 | 249 → 251 | 49 |
| Integra in night rain, gate | 844 × 346 → 1223 × 501 | 251 → 253 | 962,740 → 964,340 | 279 → 281 | 60 |
| Integra in night rain, 320 px | 320 × 524 → 463 × 759 | 176 | 702,063 → 702,583 | 279 → 281 | 60 |
| Integra in night rain, hall | 844 × 346 → 1266 × 519 | 93 | 290,439 → 290,575 | 370 → 372 | 61 |
| Integra in night rain, slowdown | 844 × 390 | 329 → 330 | 1,249,350 → 1,249,414 | 387 → 393 | 61 |

At 844 × 390 the moving view drew 2.10 times as many pixels after recovery. After rotating to a 390 × 844 phone the old buffer initially stayed at 390 × 788, then rose to 584 × 1,181 when the walker paused for two seconds. The new one held at 565 × 1,141 throughout that stop. Keeping the moving scale avoided a canvas reallocation at the cost of 3.4% of the paused height. On a 1,024 × 768 tablet and 1,280 × 720 desktop the respective buffers stayed at 1,024 × 702 and 1,280 × 654 in both versions.

The detailed mailbox cost two additional draws and 1,560 triangles through either windshield. From directly in front of the house at 320 px, draw counts and texture counts stayed unchanged. The detailed flag and door share shapes across eight houses. The postcard appears only while opening, posting or retrieving it. The High setting recorded 779 → 781 draws and 845,699 → 847,259 triangles from the same parked Sierra. The camera points down when looking at the new mailbox so its close views cover different scenery.

Time to the prepared road varied with host contention. The day replays took 73.9 → 272.3 s and the night replays took 80.3 → 229.6 s. Other browser jobs, TypeScript and tests ran concurrently on a four-CPU host with software rendering. These times include starting the instrumented scene. They cannot establish the loading time on an Android device.

### Cost of the extra pixels

A separate test parked the Integra by the sign in night rain, using an 844 × 390 touch viewport. At this start position the three startup intervals and the subsequent slowdown left three late intervals in the first measurement window. A check after 165 steady intervals was too early to observe recovery. In a repeat with 225 steady intervals at 33.33 ms, sampled every five frames after 165, the new buffer rose from 844 × 390 to 1,223 × 565 between samples 185 and 190. The previous build stayed at 844 × 390. Both were back at 844 × 390 after seven 50 ms intervals and stayed there through another 165 steady intervals during the cooldown.

Each timing includes a full render and synchronous pixel readback, alternating build order per pair and excluding two warmup pairs. The rain drive from Pine Hills ran concurrently. The simulation clock advanced independently of wall time. This is a relative cost check on Mesa llvmpipe. Actual Android frame pacing is unmeasured.

| Condition | Pairs | Median ms before → after | Median paired change | New build faster |
| --- | ---: | ---: | ---: | ---: |
| 844 × 390 → 1,223 × 565 | 14 | 1,707 → 2,242 | +30.9% | 2 |
| Both 844 × 390 after rollback | 14 | 1,700 → 1,641 | +0.5% | 7 |

The earlier scene submitted 341 draws and 1,327,685 triangles, the new scene 343 draws and 1,329,245 triangles at both resolutions. At equal resolution the direction of the difference varied. The median of the per-pair ratios need not equal the ratio of the two medians. With garbage collection requested, JS heap before timing was 499.45 → 499.78 MiB and after timing was 500.06 → 500.47 MiB. This excludes GPU allocations. Time to the prepared road on this run was 77.6 → 65.0 s. The recovery steps limit additional work to small screens that are keeping pace.

## Orchard Farm beds, drive and windbreak · Android 1798784933

Offline Chromium on Mesa llvmpipe, emulated touch and DPR 2. Compared game files extracted from signed builds 1798782099 and 1798784933. The garden walk used High. Both drives used Auto with 135 intervals at 50 ms followed by 165 at 33.33 ms before driving. Controlled steps advanced the simulation between rendered captures. All 22 recorded buffer checks on each drive matched the earlier APK, including the final rollback under load. The default viewport was 844 × 390. Counts include the passes for mirrors and shadows where present.

| Scene and viewport | Draws | Triangles | Change | Geometries | Textures |
| --- | ---: | ---: | ---: | ---: | ---: |
| High · parked Sierra | 781 → 784 | 847,259 → 879,324 | +3.78% | 392 → 395 | 24 |
| High · grassy drain | 437 → 439 | 580,239 → 590,714 | +1.81% | 413 → 416 | 31 |
| High · front path | 573 → 574 | 1,000,272 → 1,014,523 | +1.42% | 688 → 691 | 58 |
| High · mailbox · 390 × 844 | 466 → 467 | 745,610 → 750,003 | +0.59% | 692 → 695 | 87 |
| Day · Sierra driver | 1,062 → 1,065 | 1,803,118 → 1,836,061 | +1.83% | 695 → 698 | 89 |
| Day · entrance · 320 × 568 | 411 → 412 | 473,585 → 479,051 | +1.15% | 703 → 706 | 91 |
| Day · entrance · 1,280 × 720 | 472 → 473 | 825,077 → 835,937 | +1.32% | 703 → 706 | 91 |
| Day · entrance · 1,024 × 768 | 441 → 442 | 640,003 → 649,843 | +1.54% | 703 → 706 | 91 |
| Day · looking back down the steps | 450 → 453 | 632,229 → 662,011 | +4.71% | 715 → 716 | 92 |
| Day · farmhouse hall | 111 | 396,452 → 396,368 | -0.02% | 715 → 716 | 92 |
| Night rain · Integra driver | 415 → 418 | 1,595,876 → 1,627,670 | +1.99% | 251 → 254 | 49 |
| Night rain · parked Integra | 340 → 343 | 1,287,301 → 1,315,782 | +2.21% | 251 → 254 | 49 |
| Night rain · lantern | 208 → 210 | 1,072,848 → 1,083,822 | +1.02% | 368 → 371 | 60 |
| Night rain · hall | 93 | 290,575 → 290,491 | -0.03% | 372 → 375 | 61 |

The nine High views, 23 daytime frames and 23 rainy frames used the same texture count in each pair. The largest change was three extra draws. At the fence, individual plants use 17,196 triangles for the full bed. Another 8,208 cover both drains. The renderer selects visible pieces for each view. Looking into the hall submitted neither flower mesh. The highest sampled JS heap in the High, day and night frames changed from 512.1 to 510.3, 529.6 to 517.9 and 517.0 to 520.4 MiB respectively. These samples depend on garbage collection.

### Comparing the public version

The public site's entry, world, navigation and traffic files matched a saved copy byte for byte on January 1 at 06:33 UTC. With the same replay at the visitor sign the public build stayed at 844 × 390. The road renderer in both recent APKs recovered to 1,223 × 565. The latter supplies 2.10 times as many scene pixels at this size. The public Sierra driver view submitted 1,174 draws and 2,039,678 triangles against 1,065 draws and 1,836,061 triangles in the new APK. That comparison includes earlier improvements to rendering, visibility and the landscape. It cannot isolate the effect of this garden update.

### Repeated frames along the gravel drive

The Integra was stopped at (1164.87736, −1051.18926) in night rain, facing the visitor bay. Each measured frame ended in synchronous pixel readback. Each pair alternated which release drew first, with two warmup pairs excluded per condition. The paired change is the median of the individual ratios. The average change compares the two arithmetic means.

| 3D view | Pairs | Median ms before → after | Median paired change | Average change | New build faster |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1,223 × 565 | 14 | 1,527 → 1,692 | −2.8% | −2.3% | 7 |
| 844 × 390 | 14 | 1,082 → 1,369 | +33.1% | +11.9% | 5 |
| 844 × 390 repeat | 32 | 1,861 → 1,898 | +1.5% | +10.0% | 15 |

The first run used three llvmpipe threads. The repeat loaded the new build first, used two threads and ran alongside the Integra route. The browser's combined CPU time increased by a median 5.7% per pair in the repeat. Outliers affected both sets of wall times considerably. The extra work at reduced resolution merits attention, especially when the full 17,196 triangles of the front bed are still submitted from the lane. These software-rendered timings do not establish performance on Android.

Median draw and triangle counts in the first run were 343 → 346 and 1,329,245 → 1,363,629 at both resolutions. Both builds recovered by sampled step 190, fell back within seven 50 ms intervals and stayed at 844 × 390 during the next 165 intervals at 33.33 ms. With collection requested, JS heap went from 499.87 → 503.32 MiB before timing and 500.49 → 504.03 MiB afterwards. This excludes GPU allocations. Times to a prepared road were 104.7 → 54.4 s in the first run and 61.9 → 84.1 s in the second in old → new order. The page loaded second was faster in both runs.

### Flower detail by distance · builds 1798784933 and 1798787480

This comparison isolates the flower changes before the subsequent vehicle shadow work. The same paths ran in offline Chromium with the game files from each signed APK. Counts include front and mirror views. Both runs used High on the mailbox walk and Auto on the wet drive.

| View | Flower triangles | All triangles | All draws |
| --- | ---: | ---: | ---: |
| Sierra in the bay | 21,937 → 10,836 | 879,324 → 868,223 | 784 |
| Across the drains | 5,147 → 3,198 | 590,714 → 588,765 | 439 |
| Facing the house | 11,743 → 8,588 | 1,014,523 → 1,011,368 | 574 |
| Beside the mailbox | 3,529 → 3,660 | 750,003 → 750,134 | 467 |
| Integra chase in rain | 25,404 → 4,592 | 1,436,398 → 1,415,586 | 361 |
| Integra driver at the start | 25,404 → 4,820 | 1,672,652 → 1,652,068 | 424 |
| Integra driver near the bay | 22,050 → 6,658 | 1,627,670 → 1,612,278 | 418 |

All 29 clumps along the fence and path use 17,196, 8,936 or 3,056 triangles across the three levels. The 24 clumps in the drains use 8,208, 4,272 or 1,536. New CPU index ranges cost about 104 KiB in total for the two reduced levels. They reuse the existing GPU index capacity and vertex attributes. The tallest point of each garden clump stayed at its original height. The maximum difference in a drain clump was 6.62 mm.

A whole clump can keep slightly more of the nearby flowers in view than the previous square grid. The mailbox close-up gained 131 triangles. A direct comparison of RGB values found 390 changed pixels out of 1,316,640 with a maximum channel change of 13 out of 255. At the start of the rainy drive, 0.077% of pixels changed by more than 10 in any channel. The 81.9% reduction in flower triangles here reduced total triangles by 1.45%. Neither value measures frame rate.

### The walk from the visitor bay · 1798784933 to 1798788343

The release combines the distance changes with rejection of parked vehicle shadow casters facing away from the player. Counts cover the full frame in offline Chromium with emulated touch at DPR 2. The 55 pairs include nine High views, 23 Auto frames in the daylight Sierra visit and 23 in the rainy Integra visit. Each Auto run included a simulated slowdown followed by a 30 Hz recovery. The two builds matched in all 22 scene resolution samples on each drive. All pairs used the same texture counts. An unmarked viewport is 844 × 390.

| Scene and viewport | Draws | Triangles | Change | Geometries | Textures |
| --- | ---: | ---: | ---: | ---: | ---: |
| High · parked Sierra | 784 | 879,324 → 868,223 | -1.26% | 395 | 24 |
| High · grassy drain | 439 | 590,714 → 588,765 | -0.33% | 416 | 31 |
| High · front path | 574 → 232 | 1,014,523 → 799,014 | -21.24% | 691 | 58 |
| High · mailbox · 390 × 844 | 467 → 209 | 750,003 → 564,148 | -24.78% | 695 | 87 |
| Day · Sierra driver | 1,065 | 1,836,061 → 1,819,548 | -0.90% | 698 | 89 |
| Day · entrance · 320 × 568 | 412 → 70 | 479,051 → 265,047 | -44.67% | 706 | 91 |
| Day · entrance · 1,280 × 720 | 473 → 131 | 835,937 → 621,931 | -25.60% | 706 | 91 |
| Day · entrance · 1,024 × 768 | 442 → 100 | 649,843 → 436,241 | -32.87% | 706 | 91 |
| Day · looking back down the steps | 453 | 662,011 → 649,887 | -1.83% | 716 | 92 |
| Day · farmhouse hall | 111 | 396,368 | +0.00% | 716 | 92 |
| Night rain · Integra driver | 418 | 1,627,670 → 1,612,278 | -0.95% | 254 | 49 |
| Night rain · parked Integra | 343 | 1,315,782 → 1,305,603 | -0.77% | 254 | 49 |
| Night rain · entrance · 844 × 390 | 254 → 124 | 977,474 → 483,144 | −50.57% | 284 | 60 |
| Night rain · entrance · 320 × 568 | 177 → 47 | 708,241 → 215,243 | −69.61% | 284 | 60 |
| Night rain · entrance · 390 × 844 | 174 → 44 | 681,085 → 188,940 | −72.26% | 284 | 60 |
| Night rain · entrance · 1,280 × 720 | 232 → 102 | 917,129 → 424,129 | −53.75% | 284 | 60 |
| Night rain · entrance · 1,024 × 768 | 203 → 73 | 782,854 → 290,258 | −62.92% | 284 | 60 |
| Night rain · lantern | 210 → 153 | 1,083,822 → 892,174 | -17.68% | 371 | 60 |
| Night rain · hall | 93 | 290,491 | +0.00% | 375 | 61 |

The shadow change alone can be compared by using the intermediate 1798787480 build. In the same rainy 320 px portrait frame, 492,020 triangles in the shadow pass fell to 672. The other passes kept all 214,571 triangles. Of 727,040 RGB pixels in the full screenshot, 37 changed by one intensity level. Turning toward the lantern retained 176,652 shadow triangles and walking back to the car retained all 172,134 in that view. The next chase frame restored the original 493,208 shadow triangles. Looking across the drain from beside the Sierra also kept all 229,058. The daytime drive ended about 0.5 mm farther from the initial parking marker than the baseline, so the daylight frames can differ slightly even with identical steering inputs.

The highest sampled JS heap in the High, daylight and rain captures went from 510.3 to 517.2, 517.9 to 519.7 and 520.4 to 523.5 MiB. Sample peaks vary with collection. Concurrent runs took 107.7, 244.4 and 206.8 seconds respectively to prepare the road on software WebGL. Loading times here include shader work and contention with the route replay. These runs measure submitted geometry and capture appearance. The frame times below use a separate paired run.

### Timed views toward the farmhouse · 1798784933 to 1798788343

Offline Chromium ran both APKs' game files with two llvmpipe threads. The Integra was stationary at (1164.87736, −1051.18926) in rain at night. Each sample included three 31.25 ms steps on the controlled game clock, a single presented frame and a one-pixel synchronous readback. The time column measures real elapsed time for that sample. The builds alternated order within each pair. Each condition had 24 measured pairs after two warmup pairs. The paired change is the median of the ratios within each pair. Browser CPU time includes all processes reported by Chromium, including software graphics.

| Scene resolution | Draws | Median triangles | Median ms | Paired time change | Mean ms | New faster | Paired CPU change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Chase · 1,223 × 565 | 346 | 1,363,629 → 1,346,975 | 1,956 → 1,871 | −7.3% | 2,113 → 1,919 | 17/24 | −8.0% |
| Chase · 844 × 390 | 346 | 1,363,661 → 1,347,007 | 1,410 → 1,502 | +2.5% | 1,515 → 1,513 | 11/24 | +2.5% |
| On foot · 320 × 524 | 177 → 47 | 709,609 → 215,234 | 726 → 502 | −38.3% | 803 → 536 | 19/24 | −37.2% |

The strongest saving was on foot looking at the visitor sign with the car behind the player. Turning back to the Integra restored all 492,020 shadow triangles in both versions. The timing change for the chase camera at reduced resolution was mixed. There is no demonstrated speedup at that setting. Software rendering has considerable timing variance and these results cannot establish Android frame rates.

The new page loaded first in 98.4 s and the older one second in 53.4 s. With JS collection requested, the old and new heap readings were 503.28 and 503.55 MiB before the driving samples and 504.05 and 504.23 MiB after them. GPU allocations are excluded. Both builds recovered at sampled step 190, fell back within seven 50 ms intervals and held at 844 × 390 over the following 165 intervals at 33.3 ms.

### Orchard Farm after a change of display size · January 1, 2027

Two runs with the Sierra in daylight and the Integra in night rain compared 1798788343 and 1798791914. Chromium ran the packaged game offline with touch emulation, DPR 2 and Auto. This exercise used controlled timestamps and sampled renders. The 50 ms pressure and 33.33 ms recovery intervals are inputs. They give no estimate of Android frame rate.

| Walking view | Earlier buffer | Updated buffer | Calls in each build, day / rain | Triangles in each build, day / rain |
| --- | --- | --- | --- | --- |
| 320 × 568 phone | 463 × 759 | 463 × 759 | 70 / 47 | 265,047 / 215,243 |
| 1280 × 720 desktop | 1280 × 654 | 1280 × 654 | 131 / 102 | 621,931 / 424,129 |
| 1024 × 768 tablet | 1024 × 702 | 1024 × 702 | 100 / 73 | 436,241 / 290,258 |
| 844 × 390 phone, back at gate | 844 × 346 | 1223 × 501 | 149 / 119 | 704,029 / 470,470 |
| 844 × 390 walkway | 844 × 346 | 1223 × 501 | 143 / 112 | 681,697 / 451,334 |

At the gate this raises the number of pixels drawn from 292,024 to 612,723. It retains 706 geometries and 91 textures by day and 284 geometries and 60 textures at night. Sampled JS heap there went from 518 to 519 MiB by day and 519 to 522 MiB in rain. The view from the mailbox adds 144 triangles for the sign trim, leaving the 470 and 153 calls unchanged. The earlier release eventually reached 1266 × 519 at the front door. Holding the recovered step throughout the walk kept the new view at 1223 × 501 at the door. Both cars fell back to 844 × 390 after 15 deliberately late intervals on departure.

The loaded test computer took 157.6 s and 157.0 s respectively to start the game under simultaneous software rendering. The previous runs took 244.4 s and 206.8 s under different background work. These are elapsed times for these runs only. Neither hardware startup speed nor an improvement in loading follows from them.

At the same reading position by the Integra in rain, 1798788343 and 1798792853 alternated order in two sets of paired samples. After two warm-up pairs, 16 pairs per size measured one complete rendered view with two additional simulation ticks, a WebGL pixel readback and the time to submit and finish that work. At 844 × 346 the medians were 650 and 560 ms, a median paired change of −12.2%. Calls went from 120 to 112 and median triangles from 469,548 to 393,548. At 1266 × 519 the medians were 975 and 998 ms, a median paired change of +2.1%. Calls went from 118 to 111 and triangles from 465,180 to 394,174. The closer framing changes what is visible. The new build was faster in 11 of 16 pairs at the lower setting and 7 of 16 at the higher one. Individual times varied substantially. Both heaps were about 507–508 MiB after collection.

The measured clearance from the projected board face to the directions panel was 11.9 layout pixels at 568 × 320, 10.2 at 667 × 375, 79.6 at 844 × 390 and 58.7 at 320 × 568. The 1024 × 768 initial prompt sat 5.2 pixels below the panel. These checks used one reading position. The walking pad can cover a small corner of the decorative planting at the shortest size.

### Harvest lane and apple picking

The daylight check drove the same route with the Sierra in 1798792853 and 1798795575. At 844 × 390 the 3D buffer was 1223 × 565 in both, with 1223 × 501 available on foot. Counts include the shadow and mirror work reported for the entire captured frame. The previous run also opened the cab before reaching the trees, so the inventory of GPU resources can differ early in the drive.

| View | Calls before → after | Triangles before → after |
| --- | ---: | ---: |
| Barn to wheat | 1,131 → 1,134 | 1,444,521 → 1,451,499 |
| Start of orchard, cab | 711 → 718 | 1,203,510 → 1,234,845 |
| Between trees, chase | 755 → 759 | 601,530 → 622,763 |
| Between trees, cab | 705 → 713 | 1,171,642 → 1,206,360 |
| At gate pillars | 752 → 754 | 577,461 → 581,158 |
| Westbound, cab | 971 → 972 | 1,612,321 → 1,609,442 |
| First bin on foot | 228 → 234 | 624,925 → 641,736 |
| Same bin at 320 × 568 | 62 → 65 | 158,313 → 171,055 |
| Same bin at 390 × 844 | 52 → 55 | 143,861 → 156,531 |
| Ladder at 1024 × 768 | 284 → 287 | 692,876 → 707,825 |
| Ladder at 1280 × 720 | 318 → 322 | 788,888 → 807,220 |

The narrow views show the largest proportional change in geometry. At the first bin the renderer held 513 geometries and 58 textures, up from 510 and 57. The 320 × 568 and 390 × 844 views retained 463 × 759 and 565 × 1141 buffers. The two larger views used 1024 × 702 and 1280 × 654. At the beginning of the orchard the first prototype submitted 681,375 triangles in chase, reduced to 653,937 with the distance levels and final foreground foliage. There are 3,375 individually folded leaves across 15 trees. Each has eight faces up close, four at middle distance and two farther out. The two loads of fruit drop to 1,872 faces combined in the distance. Hanging apples reduce from 376 to 48 faces outside the ten metre detail range.

Startup here includes navigation, assembly and the first controlled frames on a shared software renderer. The daylight drive took 74.7 s to start on the earlier build and 193.4 s during the later run with a second browser and the test suite running. The two walking runs took 79.2 and 160.7 s. The workloads differed. These elapsed times cannot establish a startup regression or predict an Android launch time.

### Public build and final orchard comparison

At 09:29 UTC the public entry, renderer and world matched the saved d2b3197 build byte for byte. The comparisons below replay that build offline against 1798796423. The runs started with 135 simulated 50 ms frames and then used a 30 Hz clock. Auto recovered after the slowdown on the updated build. This comparison spans all changes since the last public release, including the earlier render scale and shadow work.

| Scene | 3D pixels, public → APK | Calls | Triangles |
| --- | --- | ---: | ---: |
| Sierra, parked in lane | 844 × 390 → 1223 × 565 | 744 → 758 | 578,635 → 622,673 |
| First bin, walking | 844 × 346 → 1223 × 501 | 595 → 234 | 938,887 → 641,736 |
| First bin, 320 × 568 phone | 320 × 524 → 463 × 759 | 361 → 65 | 456,350 → 171,055 |

At 320 × 568 the captured shadow submissions fell from 307 to 7. The trace includes submissions that may not issue a draw. The inventory at that point went from 542 geometries and 90 textures to 513 and 58. On the matched rainy Integra runs, comparing APK 1798792853 to 1798796423 at 1223 × 565, the chase view by the bin went from 318 to 322 calls and 1,148,758 to 1,169,682 triangles. The cab went from 359 to 367 and 1,468,698 to 1,505,501. Both versions had 53 textures loaded there.

The public build walking run took 201.7 s to start. The final walking run took 153.3 s and the Integra in rain took 178.0 s. As with the daylight runs, other jobs were active and the browser used software rendering. The screenshots and frame counts are suitable for checking the scene and the resolution decisions. They give no physical phone frame rate.

At the same walking position beside the orchard, a separate two-tab comparison alternated 1798792853 and the scenery build 1798795575 at 1223 × 501. One sample covered the simulation ticks for a selected frame and rendering through a WebGL pixel readback. Two warm-up pairs preceded 16 measured pairs. Median calls went from 239 to 243, triangles from 651,487 to 668,234, and geometry count from 514 to 517. Both used 62 textures. JavaScript heap after collection was 502.2 and 505.2 MiB.

Median elapsed times were 2,173 and 2,279 ms with a median paired change of +3.1%. The new scene was faster in 7 of the 16 pairs. Times ranged from 1,022 to 7,724 ms before and 1,016 to 4,452 ms after, with other checks running on the same host. Relative to that variation the timing difference is small. This test cannot rule out a cost on mobile hardware.

### Orchard floor and low lamps · Android builds 1798796423 and 1798798499

The walks used the files extracted from each APK. Chromium ran offline with a controlled simulation clock, an emulated gamepad, keyboard walking and touch actions. Only the selected frames were rendered. Each sample includes all measured passes, including the mirror refresh in the Integra. Startup varied with concurrent software rendering and compilation. The two Sierra runs took 73 and 144 seconds to load. The Integra runs took 95 and 136 seconds. These times cannot isolate the cost of the orchard changes.

| Matched view | Render pixels | Draws before / after | Triangles before / after | Geometries before / after | Textures before / after |
| --- | --- | --- | --- | --- | --- |
| Sierra on the drive | 1223 × 565 | 758 / 760 | 622,677 / 641,252 | 380 / 382 | 23 / 23 |
| Looking down the aisle | 1223 × 501 | 540 / 540 | 1,064,086 / 1,088,356 | 638 / 640 | 86 / 86 |
| Same aisle in portrait | 463 × 759 | 83 / 85 | 288,470 / 305,502 | 638 / 640 | 86 / 86 |
| Across the rows | 1024 × 702 | 355 / 355 | 883,053 / 903,679 | 640 / 642 | 86 / 86 |
| Integra windshield in rain | 1223 × 565 | 366 / 370 | 1,502,193 / 1,548,770 | 216 / 219 | 42 / 42 |
| Night walk in rain | 1223 × 501 | 294 / 296 | 1,091,257 / 1,115,839 | 387 / 390 | 63 / 63 |

The daytime aisle sample used 523.4 and 524.2 MiB of JavaScript heap. The rain samples used 526.1 and 527.5 MiB. Garbage collection and vehicle streaming affect these readings. The two largest additions in the daytime aisle were 14,976 triangles in the nearby shoots and 8,200 in the ground cover. In the rain at the wheel, the first implementation submitted ten sets of shoots in each lens, including trees seen in only one direction.

A separate paired test started from the parked Sierra and walked toward the barn. Chromium used a 1223 × 501 buffer and waited for WebGL readback after each frame. With two warmup pairs and 16 measured pairs in alternating order, median software frame time rose from 1,114 to 1,325 ms. The median of the paired changes was +14.1%. Median submissions rose from 252 to 263 draws and from 869,663 to 961,363 triangles. After collection the tabs held 506.4 and 511.0 MiB of JS heap. The renderer reported 692 and 696 geometries and 59 and 60 textures.

This comparison includes a difference at the edge of the view. In the two frames used to inspect submissions, the parked truck and its shadow accounted for 4,814 and 76,706 triangles respectively. Their difference accounted for 71,892 of the 92,006 additional triangles. The shoots added 11,232 and the ground cover 6,840. These samples cannot isolate the farm’s effect on frame time. The tabs took 71.8 and 153.5 seconds to reach driving input, with the latter sharing the CPU with the test suite. Neither readback nor startup here predicts phone performance.

### Separating close branches by camera · Android build 1798799344

The 844 × 390 Integra run at night in rain used the same 1223 × 565 windshield and 512 × 224 mirror as 1798798499. Each tree contributes 1,872 triangles for leaves and twigs under the main crown. The old lists had ten such trees in each pass. The new lists had two in each. The change from 1,548,770 to 1,518,818 triangles matches the 29,952 saved across both lenses. Draws stayed at 370, with 219 geometries and 42 textures. Heap samples were 522.0 and 521.4 MiB.

From the aisle at night, the number of nearby trees receiving the extra leaves fell from eight to five, saving 5,616 triangles. The two samples had 296 draws each, with 390 geometries and 63 textures. At the ladder, by the fruit and after picking, all five sets remained visible with unchanged totals. These measurements count WebGL submissions from the game, including the shadow and mirror passes.

### Public farm and the signed Android game on the same phone route

I checked the public HTML, entry and city script against the local copy on January 1 at 10:35 UTC. The public scripts were `index-BwhhaOob.js` and `world-CjKXq6E0.js`. The APK used `index-BMINOGvF.js` and `world-D0pmnYyf.js`. Both replays started with a slow clock, then switched to 30 Hz with Auto and device pixel ratio 2. The recorded approach inputs, speeds and stopping position matched exactly. The public game predates picking apples. The APK walk included that action and the basket.

| View | WebGL buffer, site → APK | All draws | Triangles | Geometries | Textures |
| --- | --- | --- | --- | --- | --- |
| Sierra on gravel | 844 × 390 → 1223 × 565 | 744 → 760 | 578,635 → 633,764 | 367 → 382 | 21 → 23 |
| Grass aisle | 844 × 346 → 1223 × 501 | 538 → 542 | 1,082,262 → 1,083,052 | 689 → 640 | 154 → 86 |
| Aisle on a 320 px phone | 320 × 524 → 463 × 759 | 80 → 85 | 401,206 → 301,662 | 689 → 640 | 154 → 86 |

Startup to driving input took 90.8 and 101.7 seconds on shared software rendering. The landscape aisle used 467.0 and 519.3 MiB of JS heap. These snapshots include different vehicle and world assets in memory. The resolution recovery comes from the earlier Auto work in the release queue. The new branches and mulch use that resolution. After a change from desktop size back to the 844 px phone, both Android versions briefly used 844 × 346 and then reached 1266 × 519 while walking.

In the desktop Sierra at 20 mph, two replays had the same position and speed beside the picking ladder. The camera over the bonnet went from 13 sets of folded leaves to four. The mirror went from 13 to five. The result was 1,194,280 triangles instead of 1,226,104, a saving of 31,824.

Whole-scene counts can also change when small differences in position bring distant objects into the view. In the portrait close-up by the picking ladder, the new leaf selection saved 1,872 triangles but total geometry increased by 21,547. The submission log included 23,136 extra triangles on the Alder Eye alone.

### Rechecking frame cost away from the parked truck

I repeated the timing run across the rows in daylight. The submitted meshes confirmed that neither the body of the Sierra nor its shadow entered either frame. I compared 1798796423 with 1798799344 at 1223 × 501 on the same software GPU. After two warmup pairs, 24 pairs alternated the order of the tabs and waited on a WebGL readback. Median submissions went from 426 to 428 draws and 977,566 to 993,354 triangles (+1.6%). The renderer ended with 651 and 653 geometries and 82 textures each. JS heap after collection was 506.8 and 512.3 MiB.

The earlier and final builds had median frame times of 1,255 ms and 1,477 ms respectively. Their middle halves spanned 1,054–2,031 ms and 1,191–2,174 ms. The median change within a pair was +6.7%, with the final build faster in 10 of 24 pairs. Timing varied substantially. A percentile bootstrap of the paired median with 10,000 resamples gave a wide range from −19.7% to +34.3%. These runs show a small, reproducible rise in geometry and a possible slowdown. Check frame times and the cost of shading the orchard on a physical phone before increasing foliage density.

### Lavender Hill in Android build 1798802810

Each flowering row shares a 1024 × 512 texture with the other rows. The 2,384 plants use 57,216 vertices in a single indexed batch. In each group of up to nine plants the two main sprays remain visible beyond the near range. Four additional sprays enter at 17 m and leave at 20 m of camera detail distance. The renderer selects the index ranges for the windshield and mirror separately.

Compared with build 1798799344 in offline Chromium, ten stops in daylight and the corresponding ten in rain at night had a median increase of one main-view draw and 7.5 total draws. Some differences include traffic and aircraft. The largest change in total draws was 72 looking across the rows. That frame included 738 glazing, wings and control surfaces that were absent in the earlier capture. The flower section itself took three draws in that view.

| Sierra in daylight | Previous total draws | New total draws | Previous triangles | New triangles |
| --- | ---: | ---: | ---: | ---: |
| Driver approaching the sign | 1,428 | 1,433 | 1,832,364 | 1,865,383 |
| Parked beside the counter | 1,266 | 1,275 | 1,122,914 | 1,154,199 |
| Walking toward the hill | 794 | 798 | 1,053,825 | 1,068,503 |

A separate parked comparison alternated two warm tabs at the same coordinates and 1223 × 565 rendering resolution. After two warmup pairs, 24 pairs including pixel readback had medians of 1,036 ms and 1,211 ms on the software renderer. The median within-pair increase was 15.7%. The newer build was faster in 8 of 24 pairs. Collected JS heap rose from 511 to 522 MiB. Geometry and texture counts in these tabs rose from 671 and 58 to 680 and 60.

The full route runs took 306 to 307 seconds to start under concurrent browser and test workloads. The separate parked runs took 123 seconds for the new build and 69 seconds for the old one, with different concurrent work during startup. None of those load timings isolate the cost of the change. The route clock advances without drawing intermediate frames. The paired timings use full frames and a GPU readback on software. Neither measurement predicts sustained phone FPS.

### Lavender Hill from the road and on foot · January 1, 2027

In the Sierra approach capture, the shed and rack together went from 22,808 triangles to 11,128 at the entrance and 17,192 while parked. Walking up to the counter restored all 22,808 triangles on both the Sierra and Integra routes. Raising and lowering the rack kept the same close detail.

The following run used three warm tabs parked at the same spot in the Sierra. Each rendered at 1223 × 565 with pixel readback. After two warmups, the tabs rotated through all six orders five times. Counts include the other views rendered in the frame.

| Build | Median frame ms | Draws | Triangles | Geometries | Textures | Collected JS heap MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Field before planting, 1798799344 | 998 | 1,335 | 1,171,451 | 671 | 58 | 510 |
| First full hill, 1798802810 | 1,275 | 1,344 | 1,201,878 | 680 | 60 | 522 |
| Distance detail, 1798804335 | 1,205 | 1,344 | 1,196,262 | 680 | 60 | 523 |

Taking the median of the ratios within each trial, build 1798804335 took 9.7% less time than the first hill and 9.1% more than the original field. It was faster in 18 of 30 trials against the first hill and 13 of 30 against the original. Variation was substantial. The middle half of final frame times ranged from 935 to 1,614 ms. The separate day and rainy night drives took 142 and 126 seconds to load with concurrent work. These results describe software rendering in the shared test environment. Sustained frame rates, load time and thermal behavior on Android hardware remain unmeasured.

### Southport crossing and Meadow Trail

These paired views compare the signed game files in builds 1798804335 and 1798807761. Chromium emulated a touch device with software WebGL. Traffic, rain and simulation time ran on a controlled clock. The instrumentation submitted graphics on selected frames and counted triangle calls across all passes, including the mirrors. The last three columns are live renderer resources and a heap sample without a forced collection. Heap variation here is too small to establish a change in retained memory.

| Matched view | Buffer | Draws | Triangles | Geometries | Textures | JS heap (MiB) |
|---|---:|---:|---:|---:|---:|---:|
| Integra, driver approaching the stop | 1223 × 565 | 945 / 948 | 2,768,036 / 2,798,420 | 563 / 566 | 144 / 145 | 532 / 536 |
| Integra, parked at the kerb | 1223 × 565 | 381 / 386 | 1,643,763 / 1,666,844 | 563 / 568 | 144 / 145 | 539 / 544 |
| Sierra, parked in rain | 1223 × 565 | 804 / 809 | 971,868 / 1,002,330 | 568 / 573 | 84 / 85 | 538 / 539 |
| Southport crossing, day | 1223 × 501 | 97 / 103 | 650,947 / 681,262 | 567 / 572 | 144 / 145 | 543 / 547 |
| Gate, landscape | 1223 × 501 | 89 / 95 | 553,284 / 613,277 | 770 / 775 | 158 / 159 | 546 / 543 |
| Gate, portrait | 463 × 759 | 75 / 81 | 426,320 / 447,116 | 770 / 775 | 158 / 159 | 543 / 541 |
| Gate, landscape in rain | 1223 × 501 | 74 / 79 | 407,136 / 461,508 | 792 / 798 | 96 / 97 | 543 / 536 |

At the landscape gate in daylight, 31,800 of the 59,993 additional triangles were in the trees. Flowering grasses accounted for 12,284 and nearer lupines and poppies another 7,860. On the narrow screen the scene submitted 9,497 grass and 5,556 flower triangles. The labels and honeycomb share one 1024 × 1024 texture. The two sliding shutters and 52 foreground workers are separate from the fixed cabinet. In a close view the workers accounted for 11,856 triangles in one instanced mesh. They leave the draw list when the shutters close.

The scripts advanced steering, braking, walking and weather between the captures. The 844 × 390 viewport yielded a 1223 × 565 driving buffer. It yielded 1223 × 501 while walking with the navigation bar. The 320 × 568 portrait view yielded 463 × 759 for the walk. These tests left graphics on Auto. The simulator did not reduce these sizes to fit the extra planting.

### Return to Port Alder past the meadow

On the return drive, all nine stops for each car were within 4 mm of their earlier positions. The following samples use the same buffer, counters and build order as the gate table. The Sierra drove in daylight and the Integra in rain after dark.

| Matched view | Buffer | Draws | Triangles | Geometries | Textures | JS heap (MiB) |
|---|---:|---:|---:|---:|---:|---:|
| Sierra heading into town, chase | 1223 × 565 | 1,040 / 1,046 | 1,245,193 / 1,263,034 | 548 / 554 | 71 / 72 | 541 / 551 |
| Sierra alongside the hives, driver | 1223 × 565 | 1,459 / 1,465 | 2,093,582 / 2,100,905 | 892 / 899 | 113 / 114 | 532 / 536 |
| Integra in rain, driver | 1223 × 565 | 526 / 528 | 1,895,681 / 1,902,629 | 314 / 321 | 72 / 73 | 535 / 544 |

Approaching the crossing from town, the instrumented Chromium launch in a shared four-core cloud session took 241 s in daylight and 231 s in rain to reach the first settled driving state. On the tablet follow-up with build 1798808892 the same stage took 274 s. These include software WebGL, the controlled loading ticks and competition with the other browsers and test runners. They cannot establish real loading time on Android. The new package contains 46,800,539 bytes of game files before Android compression. The map fix accounts for 45 additional bytes. Both signed APKs were 13,331,300 bytes.

#### Paired timings at the gate

I parked both builds at (820.129, −1147.318) facing town, with the same chase camera, Sierra, weather, vehicle state and 1223 × 565 buffer. The earlier build was 1798804335 and the new build was 1798808892. Each sample included the controlled simulation steps, one submitted frame and WebGL pixel readback. No other driving sessions or builds ran during the comparisons. I discarded two warmup pairs per run and alternated the order of the two pages. The second run also reversed launch order and which page went first on even pairs.

| First page loaded | Earlier median | New median | Median of paired changes | Faster pairs for new build |
|---|---:|---:|---:|---:|
| Earlier build | 1,488 ms | 1,616 ms | +10.0% | 9 of 24 |
| New build | 1,524 ms | 1,447 ms | +8.5% | 8 of 24 |
| Combined | 1,500 ms | 1,561 ms | +9.7% | 17 of 48 |

The change column divides the new time by the earlier time within each pair before taking the median. The middle half of paired changes ran from −8.3% to +26.0%. The GPU process used 8.6% more CPU time in the median pair. The page that launched first took 82 s to settle in both runs. The second page took 59 s for the new build and 67 s for the earlier one.

Median work rose from 1,040 to 1,046 calls and 1,245,246 to 1,263,095 triangles. The renderer retained 547 geometries and 71 textures before, 553 and 72 afterward. After forced collection the JS heaps were about 523 MiB and 528 MiB respectively. Photographing the same scene counted 8,042 flowering grass triangles, 3,648 lupine and poppy triangles, 1,424 additional tree triangles, six label triangles and 408 shutter triangles. The added cost in software WebGL warrants profiling ground shading and distant foliage on a phone. These measurements do not predict Android FPS.

### Buildings hidden from Orchard Walk · January 1, 2027

A diagnostic run forced a WebGL readback at each change of draw category. The open garages alone accounted for 113,780 submitted triangles in the parked Sierra view. The readbacks serialize the pipeline and overstate elapsed time. They helped identify work to remove. The separate frame comparison does not insert those stalls.

I replayed the same camera, clock and 1223 × 565 buffer before and after screening city geometry, with the gravel unchanged. On this run the Seaport Terrace garage was fully hidden. The other two garages stayed on screen. The renderer submitted 1,026 draws and 1,197,535 triangles, down from 1,046 and 1,262,787. Garage geometry accounted for 31,988 of the 65,252 triangles saved. The renderer retained 537 geometries and 70 textures, down from 551 and 72. In the 1688 × 780 PNGs, 1,004 pixels had any RGB difference. Only one pixel differed by more than five levels in an 8-bit channel. This checks one camera pose. It cannot rule out a visible change in another view.

#### Driving on the revised gravel

The signed game files in 1798807761 and 1798812427 followed the same two routes from x = 837 m to 672 m. The Sierra ran in daylight and the Integra in rain at night. All nine stops matched exactly in the daylight run and to within 8 mm in the rain. The driving buffer stayed at 1223 × 565 on an emulated 844 × 390 phone. Each pair lists the earlier result first. Calls and triangles include shadow and mirror passes. Texture and geometry counts are totals retained by the renderer.

| View | Calls | Triangles | Geometries | Textures | JS heap in MiB |
|---|---:|---:|---:|---:|---:|
| Sierra chase, orchard bend | 1,046 / 1,026 | 1,263,034 / 1,197,782 | 554 / 540 | 72 / 71 | 551 / 550 |
| Sierra driver, apiary | 1,465 / 1,443 | 2,100,905 / 2,031,997 | 899 / 885 | 114 / 113 | 536 / 543 |
| Sierra chase, Marina Way | 1,186 / 1,164 | 1,455,536 / 1,383,188 | 972 / 958 | 167 / 166 | 540 / 546 |
| Integra chase, orchard bend | 466 / 463 | 1,476,755 / 1,437,299 | 228 / 228 | 47 / 48 | 543 / 550 |
| Integra driver, apiary | 528 / 528 | 1,902,629 / 1,867,397 | 321 / 321 | 73 / 74 | 544 / 554 |
| Integra chase, Marina Way | 500 / 493 | 1,606,233 / 1,562,469 | 529 / 529 | 105 / 106 | 551 / 560 |

The stone map adds one 512 × 512 RGBA8 texture with mipmaps, about 1.33 MiB. The number of other textures that the renderer needs depends on what the buildings hide. The instrumented browser took 175 seconds to settle for the Sierra and 181 seconds for the Integra. Both ran alongside the test suite in software WebGL with the test clock. These are cloud session timings. The two software sessions do not measure phone launch time.

For a direct check on the softness of the road, I measured the mean absolute difference between horizontally adjacent pixels in the same 1688 × 780 screenshots using Rec. 709 luma weights on 8-bit RGB values. Each rectangle starts at the listed pixel measured from the upper left. These values describe local contrast. They cannot tell us how fine stone moves across the screen on a phone.

| Surface | Left, top | Width × height | Previous | New |
|---|---|---|---:|---:|
| Day, beside the Sierra | 550, 525 | 175 × 90 | 3.83 | 5.58 |
| Day, behind the Sierra | 745, 531 | 305 × 60 | 2.73 | 4.26 |
| Night rain, beside the Integra | 550, 525 | 175 × 90 | 0.85 | 1.32 |
| Walking through the meadow | 700, 600 | 178 × 110 | 3.43 | 4.64 |

At the meadow bend the 3D buffer stayed at 1223 × 501. The main and shadow passes went from 813,820 triangles to 801,664 in the same 133 calls. With the hive open they went from 1,018,839 to 957,359 triangles and from 618 to 616 calls.

#### Three builds at the orchard bend

The Sierra was stationary at (820.129, −1147.318), facing Southport at 0.17841 radians in daylight with a 1223 × 565 buffer. Three Chromium pages ran a simulated step, rendered the scene and read one pixel back from WebGL. After two warmups I cycled through the six possible measurement orders five times. Each row lists the individual median over the same 30 groups. The last columns show retained resources after the run and JS heap after collection before timing.

| Android files | Median ms | Calls | Triangles | Geometries | Textures | JS MiB |
|---|---:|---:|---:|---:|---:|---:|
| 1798804335 before the trail | 1,489 | 1,040 | 1,245,686 | 547 | 71 | 522.5 |
| 1798808892 with Meadow Trail | 1,464 | 1,046 | 1,263,535 | 553 | 72 | 527.5 |
| 1798812427 with gravel and occlusion | 1,497 | 1,026 | 1,198,283 | 539 | 71 | 534.1 |

The new version took less time than 1798808892 in 16 of 30 groups. Dividing the new elapsed time by the previous time within each group gave a median change of −6.0%, with the middle half spanning −15.4% to +21.8%. The corresponding median change in GPU process CPU time was −7.4%. Against 1798804335 the new version took less time in 15 groups, with a median change of −0.2% and a middle half from −16.7% to +27.9%.

The geometry reduction was consistent. The individual median times and the median paired change disagree in direction. The scatter is too large to establish a speed gain. Page startup took 114, 67 and 63 seconds in launch order. The first launch shared the machine with the walk. All three used the same four-core cloud host and software WebGL. Hardware frame rate, thermal behaviour and memory pressure remain open.

### Southport exit crossing · Android build 1798814745

An isolated replay used an Express van already admitted to the Orchard Walk junction, a person entering from the Marina Way side at 2.35 m/s and 30 simulation steps per second. In 137 starting positions each, I varied the distance along the two through paths and the right turn from town. For the through runs the van started between 24 m before and 10 m beyond the centre at 8.2 m/s. Turning runs began between 21 m before and 3.48 m past the reference station on the arc at 4.5 m/s. The walker aimed along z = −1140.07 m. A blocked run counted more than 145 consecutive ticks with no forward step.

| Van path | Blocked before | Blocked after |
|---|---:|---:|
| Toward the occupied exit | 13 | 0 |
| Turn from Marina Way | 27 | 0 |
| Opposite through lane | 0 | 0 |

The collision test found no overlaps in either sweep. In the new run nobody waited for more than 24 consecutive ticks. This measures passage at one crossing with a single vehicle. The new check uses the lane and existing turn length when someone is on the relevant stripes. It adds no rendering resources.

At the matched browser frame in the van test, the 3D buffer was 1266 × 519. Separate runs without staged traffic reached the same crossing with 108 submissions and 640,191 triangles by day and 93 submissions and 453,328 triangles at night in rain. Both walks continued to the bench and Meadow Trail entrance. These are two gameplay samples with different traffic and weather.

### Marina Gardens · January 1, 2027

I repeated the drive to the South Inlet bay with Android builds 1798814745 and 1798818070. Both used the default graphics setting and the same simulated gamepad inputs. Measurements include secondary passes, including the mirrors when enabled. The last column counts the new plant and sign geometry across all passes. Trees and bench hardware use the existing city batches.

| Camera | 3D buffer | Draws before → after | Triangles before → after | Garden triangles |
| --- | --- | --- | --- | --- |
| Integra driver, day | 1223 × 565 | 928 → 932 | 2,733,784 → 2,767,191 | 15,587 |
| Integra parked | 1223 × 565 | 386 → 389 | 1,666,848 → 1,675,969 | 3,809 |
| Sign at 320 px width | 463 × 759 | 643 → 645 | 793,778 → 811,392 | 9,020 |
| Path entrance | 1223 × 501 | 667 → 669 | 978,933 → 1,007,362 | 18,059 |
| First arbor, desktop | 1280 × 654 | 902 → 904 | 1,175,125 → 1,194,618 | 10,583 |
| Sierra parked, rain at night | 1223 × 565 | 809 → 812 | 1,001,944 → 1,011,776 | 4,520 |
| Path entrance, rain at night | 1223 × 501 | 644 → 646 | 743,994 → 772,443 | 18,059 |

The first attempt always submitted the 31,861 bed triangles together and used a separate instance batch for the sign. That hit the city's ceiling of 650 instanced meshes. The revised sign uses the same 1024 × 840 sheet as the beds. The packed normal, colour and UV attributes occupy ten bytes per vertex, in addition to the position. The 16-bit index buffer contains separate runs for the main view and mirror. Each small group drops raised flowers first and then the stones, without removing the underlying plants. At the entrance in daylight, resident geometry and texture counts went from 758 and 166 to 760 and 167. JavaScript heap samples were 578.3 and 584.6 MB. The sheet and added strip in the contact texture cost about 5.04 MiB together including mip levels.

For comparison with the currently hosted farm, I also replayed the walk from the Sierra to the farmhouse in build 1798818070. At the gate the archived website build used 580 calls and 1,043,238 triangles. The new frame used 233 calls and 746,683 triangles. This comparison spans many changes, including previous work to hide distant scenery. The earlier test did not record the framebuffer dimensions, so the gallery leaves those unknown.

I also compared 1798814745 and 1798818070 on foot beside the parked Sierra in daylight. Both sessions rendered 1223 × 501 pixels and used the same simulated clock. I alternated the order and discarded the first two pairs, leaving 12 pairs. The median within-pair time increase was 23.9%. The new view was faster in two pairs. Median wall times including one pixel readback were 1,648 ms and 2,332 ms. At the start of the samples, used heap after collection was 538.7 and 545.0 MiB. The two initial loads took 82.8 and 172.2 seconds in software Chromium with differing contention. These wall times include browser and test costs and don't predict hardware FPS. The increase at this angle merits isolating the plant rendering cost before promotion.

### Marina Gardens and phone clarity · January 1, 2027

In software Chromium I toggled the flower beds, nearby tree batches, texture filtering and the light map in shuffled order in the same garden view. With the flower bed draw disabled, median paired wall time fell 22% across twelve rounds. Just lowering the texture filtering had a smaller effect. Build 1798820595 keeps the guide opaque and independent. The lettering retains its 4× anisotropic filtering. The leaves keep all eight 256 px tiles. The city shadow and streetlight map has one value per two metres, so the plants now interpolate that lighting across each spray.

At the Sierra parking bay I alternated the order of three builds in a 1223 × 501 framebuffer. The three sessions used the same clock and eye position, with 18 measured rounds after two warm-ups. These are medians for one frame with a one-pixel readback on software WebGL.

| Build | Wall time | Draws | Triangles | JS heap after GC | Initial load |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1798814745, lawn | 2,577 ms | 995 | 1,350,384 | 537.0 MiB | 157.8 s |
| 1798818070, original garden | 3,038 ms | 997 | 1,384,045 | 545.7 MiB | 183.1 s |
| 1798820595, separate guide | 2,876 ms | 998 | 1,375,641 | 546.7 MiB | 94.0 s |

In the median of the within-round ratios the revision was 4.5% faster than the first garden and 8.4% slower than the lawn. Another browser test was finishing during the earliest rounds. The final twelve rounds alone gave 6.5% faster and 16.0% slower respectively. The spread is large. The loads also had different contention. None of these times predicts phone FPS. The guide and border submitted 13,639 triangles together in the captured frame, down 8,404. Another 413 submissions came from a single vehicle on the runway about 1.35 km away.

I also reproduced the soft edges at the farmhouse on the archived public game, Android build 1798735702. Both games ran in Auto at a device pixel ratio of 2 with a test clock. I began with 135 intervals of 50 ms and then allowed 195 intervals of 33.3 ms before getting out of the Sierra. I walked to the same gate and rotated the screen. The two visitors stopped at the same position and angle. The buffers exclude the navigation bar.

| View | Archived website | 1798820595 |
| --- | ---: | ---: |
| 320 × 568 after the initial slowdown | 320 × 568 | 320 × 568 |
| Same parked view after recovery | 320 × 568 | 480 × 852 |
| Walking view at the gate | 320 × 524 | 640 × 1048 |
| After turning the phone | 844 × 346 | 1298 × 532 |
| Stationary for 350 more ticks | 1266 × 519 | 1298 × 532 |

The new portrait view rendered four times as many scene pixels while retaining the same CSS layout. Waiting at the gate did make the older landscape view sharper. The difference was largest on arrival. This measures the response of the graphics setting under simulated load. It does not establish the frame rate on a real phone.

### Marina Way sightline across the airfield · January 1, 2027

At the garden sign the road scene submitted 413 draws for a 95,388-triangle companion on the runway. No eligible solid commercial facade hid its entire bounds, so the model must remain visible. Grouping the fixed opaque parts cut the visible mesh count from 405 to 54. Both versions contain 155,043 vertices counting repeated shapes, 92,780 triangles casting shadows and 2,608 transparent triangles. Transforming shared shapes into the parent’s frame increases unique attribute and index storage from 1,816,976 to 5,227,512 bytes.

I reran the test at the Sierra parking bay in a single Chromium process with the same simulated input. The three builds alternated in all six orders three times after two warm-up rounds. The initial load measurements include other tests running at the same time. The timed rounds began after the test suite and road sessions finished.

| Build | Median time with readback | Median calls | Median triangles | JS heap after GC | Load |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1798814745, lawn | 1,710 ms | 995 | 1,350,384 | 537.9 MiB | 232.7 s |
| 1798820595, garden | 2,317 ms | 998 | 1,375,641 | 546.4 MiB | 158.9 s |
| 1798822009, garden and grouped companion | 1,891 ms | 647 | 1,375,965 | 548.4 MiB | 306.3 s |

The median of the paired changes was 15.8% faster than 1798820595, with 13 faster samples out of 18. The new view was still 12.1% slower than the original lawn by the same measure. These are software WebGL results. In the matched still images, both garden versions sent 1,378,427 triangles. Draws fell from 998 to 647, resident geometries from 969 to 839 and texture count stayed at 162. Of the 1,316,640 pixels in the 1688 × 780 screenshots, 249 differed. The normalized RMS difference was 0.0001074. The comparison includes the game HUD, traffic and weather.

### Orchard Farm equipment strip · build 1798827816

I replayed the walk from the parked Sierra in the previous and current Android game files. In the opening view toward the windmill the count rose from 101 draws and 409,123 triangles to 103 draws and 425,733 triangles. Beside the flowers it rose from 79 draws and 301,363 triangles to 81 draws and 317,973 triangles. Both pairs used 1,266 × 519 scene pixels on an emulated 844 × 390 phone. The second pair had 35 and 36 resident textures.

The body adds 16,540 triangles up close. The instrument panel, three lenses and two badges share 70 triangles and a 1,024 × 512 canvas. The gravel uses the existing surface shader with a switch for the beams. All the tread and controls stay in one indexed mesh with a shorter draw range outside the yard. The world script grew by 16,047 uncompressed bytes.

In a separate comparison, both pages faced the tractor from beside the visitor bay. They used the same 1,266 × 519 buffer. After the other driving sessions ended, the test alternated which build ran first. It discarded two warm-up pairs and recorded 14 pairs with a one-pixel readback on the cloud software renderer. The single load times include other browser work and the initial construction of the city.

| Build | Median frame with readback | Draw calls | Triangles | JS heap after GC | Initial load |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1798822009 | 1,487 ms | 96 | 395,059 | 543.5 MiB | 116.2 s |
| 1798827816 | 1,354 ms | 98 | 411,669 | 543.7 MiB | 158.1 s |

The newer build finished first in seven pairs. Its median within-pair time change was 6.2% slower. The individual times spanned 602 to 5,855 ms across both builds. The two summaries disagree on direction and the spread is too large to infer a change in frame rate. The attached CSV includes both warm-up pairs. Android hardware measurements are still needed.

### What the driver sees in the rain · January 1, 2027

The two headlamps share one 128 × 384 RGBA8 projector map per beam setting. Compared with 128 × 128, that costs an extra 128 KiB for dipped lights and another 128 KiB after the first use of high beams. The fog map is unchanged. Surface response uses the existing samples and spotlight loop.

The browser repeated the same saved approaches with a seeded clock. The camera and the road height survey projected a 1.95 m strip within the lane onto each screenshot. Each reading is the median of the distinct pixels sampled in the interval, using 0.2126 R + 0.7152 G + 0.0722 B on an 8-bit scale. These values include glass, rain and the wiper where they overlap the sample.

| Scene | Distance ahead | Pixels | Previous | Updated |
| --- | ---: | ---: | ---: | ---: |
| Integra driver, dipped, Ridge Highway | 18–26 m | 395 | 10.9 | 29.8 |
| Integra driver, high, Ridge Highway | 18–26 m | 395 | 16.0 | 53.5 |
| Sierra chase, dipped, Orchard Walk | 18–26 m | 985 | 34.9 | 56.9 |
| Sierra chase, dipped, Orchard Walk | 36–46 m | 377 | 13.1 | 25.9 |

The matched 1,688 × 780 chase views retained the same draw and triangle counts. The Sierra at the farm submitted 763 draws and 717,774 triangles. The Integra on the hill submitted 409 draws and 1,537,730 triangles. The measurements use Chromium with software WebGL.

### The first steps on Ridge Highway by the Glasshouse

At a stop near the Alder Heights sign, the outdoor camera position and projection matched before and after the walking fix. Both captures used a buffer of 844 × 346 in a landscape viewport of 844 × 390. The development build already had the new headlamps.

| After stepping out of the Integra | Triangle draws | Triangles | Instanced triangles |
| --- | ---: | ---: | ---: |
| Outdoor filter disabled near the house | 448 | 11,745,155 | 9,918,921 |
| Filter using the final walking camera | 399 | 1,949,394 | 175,377 |

The earlier frame included 3,136 vineyard shoots, 3,136 grape bunches, 900 berry shoots and 1,440 tomato instances in South Inlet. The second frame submitted none of these. The total triangle count fell 83.4%. The images matched within one level per channel on 99.989% of pixels. In separate views of the suite vanity, the reflection target still received 24 submissions in landscape and 13 in portrait. Turning away hid the reflector. These results describe the tested views in software WebGL.

### Orchard Farm packing house · January 1, 2027

These are full-frame WebGL submissions for builds 1798832686 and 1798835934 at 844 × 390 CSS pixels, DPR 2, with a controlled clock. Chromium ran the game files from each signed package using software rendering. The Sierra views include the exterior of the barn. The Integra stayed parked during the wet night walk. Each pair below follows the same camera sequence.

| View | Triangle draws | Triangles | Loaded textures |
| --- | ---: | ---: | ---: |
| Sierra chase, day | 1,080 → 1,080 | 1,468,041 → 1,469,965 | 82 → 82 |
| Sierra driver, day | 982 → 982 | 1,736,362 → 1,738,286 | 91 → 91 |
| Walking toward the barn, rain | 126 → 126 | 477,055 → 478,979 | 45 → 45 |
| Doorway open, rain | 124 → 125 | 519,643 → 529,028 | 45 → 45 |
| Standing at the running conveyor, rain | 115 → 116 | 369,329 → 377,901 | 59 → 59 |

The wider sign uses 2,048 × 256 texels in place of 1,536 × 256. It adds 512 KiB before mipmaps at four bytes per texel. The extra equipment draw contains all 82 roller instances and stays out of the closed front view. The equipment room still becomes visible through a side window or the first gap in the sliding doors.

### Orchard Farm from Orchard Walk · January 1, 2027

The driveway uses the valley's indexed terrain. Its new samples stop at the edges of the drive. The sign faces reuse the entrance draw and the grass and roses join the existing garden mesh. The 896 × 1,120 sign sheet grew to 896 × 2,030, which adds 3.11 MiB of uncompressed RGBA before mipmaps.

Chromium compared Android builds 1798835934 and 1798839308 at 844 × 390 CSS pixels and DPR 2. Both runs used the files verified against the APK, with touch emulation, a controlled clock and selected frames rendered in software. The totals below include the mirror and shadow passes.

| View | Draws | Triangles | Textures |
| --- | ---: | ---: | ---: |
| Sierra entering the orchard | 935 → 936 | 1,218,098 → 1,229,722 | 63 → 63 |
| Sierra approaching the arrow | 831 → 832 | 1,432,307 → 1,441,342 | 63 → 63 |
| Integra in night rain | 403 → 402 | 1,634,714 → 1,642,049 | 59 → 59 |
| Integra at the bend | 385 → 387 | 1,469,387 → 1,471,437 | 59 → 59 |
| Standing beside the wheat | 375 → 376 | 950,204 → 951,771 | 63 → 64 |

With both driving tests closed, a stationary walk view used a 1,688 × 692 drawing buffer. Two runs reversed the order of the builds and alternated the order of each pair. Each run dropped two warm-up pairs. The first 14 pairs had a median within-pair change of +7.5% for a frame with pixel readback. The second 36 matched the same X, Z and orientation and gave +3.0%. The centreline grade moved eye height by less than 1 mm. The median change across all 50 pairs was +3.6%, with the new build quicker in 22 pairs. The separate frame medians were 1,596 and 1,811 ms. Individual samples varied from 907 to 3,343 ms.

In the second run the JavaScript heap after collection was 545.9 → 546.8 MiB. The visible apple and parking faces put the entrance texture into this view. The first controlled driving step took 66 to 108 seconds in these runs, with the first build loaded taking longer in both orders. The software renderer and automation overhead limit what these measurements say about a phone. Check frame pacing, heat and memory on Android.

### Orchard Farm porch · January 1, 2027

The porch shares its material and index storage across the eight sites. The two chairs, table and lamp add geometry at Orchard only. The new panel uses a 960 × 1,090 texture, 3.99 MiB before mipmaps at four bytes per pixel. A single pass draws both sides of the glass. The window tint and the lantern glow add no camera or shadow pass.

Chromium rendered selected frames from builds 1798839308 and 1798842250 at DPR 2 under a controlled clock. The views below match the walking direction, starting point and input sequence. The totals include all passes. The narrow portrait capture used 640 × 1,048 scene pixels. The landscape views used 1,688 × 692.

| View on foot | Draws | Triangles | Textures |
| --- | ---: | ---: | ---: |
| Gate in daylight, 320 × 568 | 64 → 64 | 220,318 → 227,850 | 56 → 57 |
| House from the apple stand, 844 × 390 | 226 → 226 | 721,614 → 736,010 | 56 → 57 |
| Porch in daylight | 207 → 207 | 652,050 → 658,190 | 56 → 57 |
| Looking toward the chairs | 446 → 446 | 1,156,223 → 1,167,355 | 91 → 92 |
| Porch in night rain | 178 → 178 | 439,253 → 445,105 | 55 → 56 |
| Close to the door in night rain | 107 → 107 | 389,176 → 393,780 | 65 → 66 |

In the night rain captures the table patch at (475, 658) averaged 13.8% gray with the lantern off and 58.1% with it on. A sample on the distant barn at (816, 322) stayed at 12.2%. Both rectangles were 32 × 24 image pixels in the 1,688 × 780 screenshot. This measures the displayed image. It cannot establish illuminance in lux.

A separate stationary test walked straight to the porch without the intermediate captures. Both cameras reached the same point at the top of the stairs and used a 1,688 × 692 drawing buffer. Across 24 pairs after two warm-up pairs, each frame submitted 206 draws. Triangles went from 651,986 to 658,126, resident textures from 51 to 52, and JavaScript heap after collection from 546.3 to 552.1 MiB.

The test alternated which build went first and read back a pixel after every frame. The new build took less time in 13 of those pairs. The median within-pair difference was −3.6%. The separate medians were 2,221 and 2,266 ms. Frames ranged from 1,401 to 4,944 ms under software WebGL. The variation rules out a reliable speed claim. The first controlled driving step took 220 and 76 seconds respectively. The first page loaded while other checks were active. Both pages were warm and the other checks had finished before frame timing began.

### Garden below the farmhouse porch · 2027-01-01

Build 1798844320 shares the lamps and stonework across the house models. Its added geometry costs 3,412 triangles before culling. The existing flower mesh now has 53,252 vertices, still within 16-bit indices. The ten groups of hydrangeas account for 14,340 triangles nearby, 6,360 at the middle distance and 1,320 in the distance. They use the garden atlas. Lamp falloff on the flowers runs per vertex. These lights have no shadow maps.

Chromium rendered selected frames from the game files extracted from Android builds 1798842250 and 1798844320. The replay used a controlled clock, DPR 2 and touch emulation with software WebGL. Counts include all passes. Different times on the walk can change traffic, shadow and reflection draws. The daylight visitor made a short correction on the path after changing the screen size.

| View on foot | Draws | Triangles | Textures |
| --- | ---: | ---: | ---: |
| From the apple stand in daylight, 844 × 390 | 226 → 226 | 736,010 → 745,782 | 57 → 57 |
| At the gate in daylight | 219 → 219 | 707,689 → 720,653 | 57 → 57 |
| Looking past the mailbox, 320 × 568 | 197 → 197 | 534,656 → 541,352 | 80 → 80 |
| Looking across the steps, 1,024 × 768 | 71 → 70 | 372,889 → 382,071 | 87 → 87 |
| At the gate in night rain, 844 × 390 | 187 → 187 | 485,018 → 497,982 | 56 → 56 |
| Facing the bed in night rain | 123 → 123 | 422,858 → 431,904 | 72 → 72 |

In the rainy view facing the bed, at 1,688 × 780 image pixels, the 64 × 44 patch on the lawn at (815, 690) changed from 7.1% to 23.9% mean grayscale. The 45 × 25 patch at (837, 522), now on the stone, changed from 8.6% to 44.8%. The 45 × 32 reference on the porch at (333, 189) stayed at 57.6%. These values describe the brightness in the screenshots.

A separate replay walked from the Sierra to the lawn in each build, ending at (1173.077, −1042.694) with the same heading and pitch. Both used a 1,688 × 692 drawing buffer. The first recorded view after warm-up submitted 142 draws in each build. The bed added 7,170 flower triangles and 2,452 visible porch triangles, a 1.51% increase across all passes. Both runs ended at 707 geometries and 52 textures. The JavaScript heap after explicit garbage collection went from 552.5 to 554.7 MiB.

The replay alternated the render order for two warm-up and 24 measured pairs. Each frame included a pixel readback. Separate frame medians were 1,924 and 1,960 ms. The new frame was quicker in 15 pairs and the median change within each pair was −3.2%. Individual frames ranged from 1,276 to 3,410 ms in software WebGL. This variation prevents a firm conclusion about a speed difference. Load times of 168.7 and 57.6 seconds included different concurrent work during start-up. Neither measure predicts Android frame rate or load time.

### Orchard Farm lawn · 2027-01-01

Compared the game files from Android builds 1798844320 and 1798847393 in Chromium at a device pixel ratio of two. The grass and bark occupy a single RG8 texture, 512 KiB for level zero and about 683 KiB including mipmaps. The full flower mesh now has 62,852 vertices and still uses 16-bit indices. Before culling, the extra stems, blades and clover account for 3,696 triangles close up, 1,344 at medium range and 144 in the distance. The ground uses its existing geometry.

| View | Draws across all passes | Triangles | Textures |
| --- | ---: | ---: | ---: |
| Sierra in visitor parking | 786 → 786 | 900,225 → 901,119 | 26 → 27 |
| Inside the Sierra, with mirrors | 994 → 994 | 1,788,696 → 1,789,068 | 92 → 93 |
| Garden gate in night rain | 187 → 187 | 497,982 → 500,859 | 54 → 55 |
| Looking down below the lamp in rain | 50 → 50 | 139,979 → 141,827 | 67 → 68 |
| Along the wet lawn | 52 → 52 | 151,932 → 153,318 | 67 → 68 |

In the original 1,688 × 780 screenshots, the 570 × 148 patch of wet grass starting at (596, 543) had a mean absolute difference of 2.11 → 4.98 between neighbouring pixels, averaging horizontal and vertical differences on a 0–255 grayscale. Mean brightness fell from 17.31% to 12.85%. The 160 × 38 patch at (796, 419) under the wall brightened from 12.95% to 22.66% where the excess soil was removed. An 86 × 33 sample on the stone at (932, 335) stayed at 40.78% brightness. These readings describe the local contrast and tone in these views.

In daylight the same lawn sample went from 3.15 to 6.84 mean absolute difference and 29.43% to 24.32% brightness. The stone sample held at 6.16 and 39.0%. Turning to look along the fence, a 214 × 328 patch at (685, 348) went from 3.60 to 6.20 mean absolute difference. The 320 × 568 portrait view kept 45 draws with 100,197 → 101,583 triangles.

The first version of the lawn, build 1798846043, shaded gravel and bark even when their coverage was zero. On a 1,688 × 692 drawing buffer, 24 paired software WebGL frames with pixel readback gave 775 → 870 ms separate medians. The median change within a pair was +17.3%. The final material skips these calculations where they have no effect. It samples both kinds of fine detail together and shades both at their shared edge. In the rainy close-up, 146 of 1,316,640 pixels differed from the first version. No colour channel changed by more than three levels out of 255.

Replayed the walk from the Sierra to (1173.077, −1042.694) in 1798844320 and 1798847393. The two cameras matched in heading, pitch and resolution. The first close-ups after warm-up each submitted 52 draws. Triangles went from 113,729 to 115,577, with 703 geometries and 40 → 41 textures. The JavaScript heap after garbage collection went from 553.9 to 554.6 MiB. Loading took 103.9 and 65.7 seconds with different concurrent work, so these runs do not isolate a loading change.

Alternated the order of the two builds, discarded four warm-up pairs and timed 48 more pairs with pixel readback. The new build finished first in 24 pairs. The median percentage change within each pair was +1.5%. The separate medians were 883 and 992 ms, and the overall range was 512–2,047 ms. The two medians and the median of the paired ratios measure different things. The spread makes small differences inconclusive. These are software WebGL measurements on the cloud host. Phone frame pacing still needs device testing.

For a rotation check, captured six frames about 3.4° apart from the same eye position. Projected a 570 × 121 area of grass from the first image into each subsequent frame using the recorded camera matrices. The average absolute grayscale change along those fixed lines of sight was 0.49 → 2.18 levels out of 255. In the new build, 0.063% of samples changed by more than 24 levels. The finer grass has more variation during rotation. This short check covers one viewing angle and one drawing resolution.

### Orchard Farm cider stand · 2027-01-02

Compared the game files from Android builds 1798847393 and 1798849186 with Chromium touch emulation, software WebGL, a controlled clock and selected frames. The parked Sierra at 844 × 390 submitted 901,119 → 897,755 triangles in chase view and 1,789,068 → 1,785,704 in the cab. Both cab views included 117 mirror draws. The newly independent fruit batch costs one draw in each of these frames. It uses 3,840 triangles from the bay.

Walking in from the Integra at night in rain, the view down at the fruit used a 1,688 × 692 buffer in both builds. Draws rose from 171 to 172, triangles from 515,401 to 538,157 and textures from 59 to 60. The near fruit accounts for 30,080 triangles, including the stalks. The previous crates held 60 fixed apples in the timber batch. Each apple taken from the new display removes 376 triangles from the near draw and 48 from the far draw. The basket has its own cost when carried.

On a second visit to the barrel, stopped at (1183.049, −1048.191) with matching pitch and heading. Chromium started both copies of the game at the visitor bay and walked to the counter. The pages took 201.2 and 98.5 seconds to initialize under different concurrent CPU loads. These startup times are not comparable.

Alternated first renderer on each pair at 1,688 × 692, discarded four warm-up pairs, then recorded 24 with WebGL pixel readback. Per-build medians were 2,443 → 2,305 ms, spanning 1,459–3,112 and 1,794–3,789 ms. The median of the 24 paired percentage changes was **+2.7%**. The new build finished first in ten pairs. Both figures are noisy software rendering results. Draws were 209 → 210, triangles 728,946 → 751,782, geometries 537 → 539, textures 52 → 53 and JavaScript heap after collection 554.24 → 554.91 MiB.

### Orchard picnic · 2027-01-02

Compared the packaged city from 1798849186 and 1798850590 in software Chromium. Both walked from the same Sierra to the table and sat facing the tree row with two apples. The 844 × 390 landscape viewport at DPR 2 used a 1,688 × 692 world buffer. At the same seat and pitch, total draws held at 72, textures at 30 and geometries at 550. Triangles went from 328,350 to 331,242 (+0.88%). JavaScript heap after collection was 554.57 → 555.08 MiB. Cold loads were 103.2 and 76.0 seconds under different concurrent loads.

After four warm-up pairs, the alternating 24 pairs including readback took 44.65 and 44.11 seconds in total. Median frames were 1,730 and 1,642 ms. The median of the *paired* changes was +9.3% and the new scene finished first in eight pairs. Single samples ranged from 924 to 3,520 ms. The variation and disagreement between aggregate and paired timings leave the speed change inconclusive. These are software measurements. A phone GPU check is still open.

### Sierra wheels at Orchard Farm · 2027-01-02

Builds 1798850590 and 1798852329 use the same Sierra and tire contact model. Compared each metal finish, the caliper, five rubber sections and all 288 tread instances per corner under steering and unequal wheel speeds. The largest position change between corresponding triangle vertices was under 6.53 × 10⁻⁸ model units and the largest change in a normal was under 3.87 × 10⁻⁸. Each assembly retained 21,020 triangles and went from 34 draws to ten.

With the 5.3 L V8 selected, the 844 × 390 touch studio rendered at 1,266 × 585. Opening and closing the cutaway changed WebGL draws from 961 → 865 with the body on, 925 → 829 with cutaway on and 961 → 865 after closing. Only four pixels differed between versions in each capture.

In Chromium Auto at the visitor bay, the same 320 × 568 phone view produced a 640 × 1,136 buffer and 666,462 triangles in both builds. The truck went from 357 to 261 regular draws and from 350 to 254 depth draws for the shadow. Total draws went from **767 to 575**. Geometries decreased from 381 to 285. Both builds used 29 textures. The separate look back from the orchard and the road test use Performance mode.

On the first bend the driver camera went from 736 to 594 draws, including mirrors and shadows. The truck itself contributed 524 → 380 draws and 386,472 triangles in both runs. On the second bend, chase went from 1,080 to 888 draws. At the end of the loop, draws dropped from 789 to 597 with 895,476 triangles in both builds. The two runs differ in heading by up to 0.0011 radians at the moving captures. Traffic and tire effects can differ slightly.

### The Southport crossing and Meadow Trail · 2027-01-02

Compared the city in signed Android packages 1798852329 and 1798855763. The route starts in Marina Way traffic. A simulated gamepad steers into the last bay, then the player walks through Marina Gardens and crosses Southport. Chromium used software WebGL, touch emulation, DPR 2, Auto graphics, a controlled clock and a draw probe. Unpresented frames skip GPU work. The counts include shadow passes. Vehicle traffic, people, rain and time spent warming the renderer vary between visits.

| View | Canvas | Draws before → after | Triangles before → after |
| --- | --- | ---: | ---: |
| Day, at the crossing | 1223 × 501 | 103 → 125 | 705,676 → 735,330 |
| Day, across at the entrance | 1223 × 501 | 284 → 285 | 984,074 → 987,672 |
| Day, reading the map on a 320 px phone | 463 × 759 | 124 → 119 | 502,320 → 481,009 |
| Day, 390 px phone | 565 × 1141 | 119 → 108 | 423,332 → 383,826 |
| Day, 1024 px tablet | 1024 × 702 | 163 → 140 | 734,265 → 680,908 |
| Day, 1280 px desktop | 1280 × 654 | 284 → 269 | 941,039 → 911,157 |
| Rain, at the crossing | 1223 × 501 | 89 → 110 | 512,368 → 588,104 |
| Rain, reading the map on a 320 px phone | 463 × 759 | 113 → 106 | 449,314 → 435,175 |
| Rain, looking up the path through the arch | 1223 × 501 | 91 → 84 | 496,816 → 492,098 |

The approach now draws the extra signs, lights and a visitor. At the map, the two signs use a single opaque material. The existing 1024 × 320 sheet grew to 1024 × 976, adding 2.56 MiB of RGBA8 pixels or about 3.42 MiB with a full mip chain. Earlier captures included more camera changes before the walk. The count of resident textures depends on the views already rendered, so the table cannot isolate the cost of the guide.

The first usable driving frame took 148.8 s for the Integra and 240.8 s for the Sierra during concurrent work on the four-core host. These times include loading, shader compilation and browser instrumentation.

For a separate timing check, started two 320 × 568 Auto pages in the same browser with a parked Sierra and walked to the map in daylight. A first attempt in the old build stopped west of the crossing. Allowed a sidestep on the next run. Both pages reached the panel within 7 cm of one another at the same heading and used a 640 × 1048 buffer. Waited for the other captures and tests to finish. Alternated which page went first, discarded four warmup pairs and timed 24 more. Each sample includes three simulation steps, the presented scene and a synchronous one-pixel readback.

The median time increased from 593.65 to 609.05 ms. The median of individual paired changes was +19.2%, with the new scene faster in 8 of 24 pairs. Times varied from 302 to 1540 ms on the old build and 401 to 2661 ms on the new one. Median draws increased from 104 to 114 and triangles from 471,214 to 475,889. Browser GPU process CPU time went from a median of 1240 to 1720 ms across the software renderer's threads. The old view was mostly lawn and sky. The new one fills the screen with the guide, tree and flowers.

After garbage collection the pages used 555.69 and 555.85 MiB of JS heap respectively. The last frames had 408 and 387 geometries, 37 and 38 textures. The close view has a measurable cost on this setup. Check it with an Android GPU before drawing conclusions about phone frame rates.

### Reading the Meadow Trail map · 2027-01-02

A parked Sierra and a walk across Southport reproduced the slow frame at the map in build 1798855763. In a 320 × 568 touch viewport with a 640 × 1048 drawing buffer, repeated the same daylight draw with a one-pixel readback. Shuffled five variations each round and retained 11 rounds after two warmups. On this software renderer, the full view took a median 632 ms. Hiding the two tree batches gave 612 ms, hiding the flower mesh gave 758 ms and hiding the guide gave 633 ms. Hiding 15 large groups with standard materials gave 483 ms. The samples varied considerably. These diagnostic runs suggested checking the amount of city geometry behind and beside the reader. The shipped scene keeps the plants and trees.

To isolate changes in visibility, repeated the walk at the same camera angles after `7e73c39` and `7a2062b` with the previous artwork. The table counts all passes. The final column counts pixels where any colour channel changed by more than four levels out of 255 in a full screenshot, including controls.

| View | Screenshot | Draws before → after | Triangles before → after | Changed by over 4 |
| --- | --- | ---: | ---: | ---: |
| Facing the guide | 640 × 1136 | 114 → 109 | 474,899 → 248,121 | 2 |
| Landscape | 1688 × 780 | 372 → 366 | 1,028,734 → 909,048 | 17 |
| Close landscape | 1688 × 780 | 373 → 366 | 1,025,081 → 840,519 | 50 |
| Close portrait | 640 × 1136 | 114 → 106 | 472,435 → 181,253 | 1 |
| Reading directions | 780 × 1688 | 108 → 99 | 378,526 → 158,792 | 0 |
| Roof and gate | 2048 × 1536 | 141 → 134 | 610,940 → 393,560 | 62 |
| Toward the path | 2560 × 1440 | 96 → 96 | 629,139 → 619,911 | 54 |
| Back toward town | 1688 × 780 | 812 → 811 | 1,412,608 → 1,326,296 | 3 |

The first build with new artwork, 1798858986, adds 48 rows to the shared 1024 px sheet. The cedar and stone cost 192 KiB in RGBA8, about 256 KiB with mipmaps. The guide faces and new supports still use one draw. This first version kept copies of transforms and colours so garage doors could finish moving off screen. In the daytime 320 px walk the JS heap sample at the map rose from 568.32 to 629.47 MiB. This build stayed in development.

With the same generated city in Node, 827,983 instances qualified for grouping. Replacing each copy of 19 floats with two 16-bit indices saved 59,578,232 bytes in measured ArrayBuffer storage, from 199,066,545 to 139,488,313 bytes. V8 heap used after two garbage collections dropped from 137,311,768 to 128,370,568 bytes. All eight camera poses in the scene probe retained the same counts, including the turns away from the map, Pine Hills and downtown. These figures describe the scene generator, which runs without WebGL.

Compared the previous production build 1798855763 to 1798860294 in Chromium. Drove the Integra in daylight and the Sierra at night in rain from Marina Way into the parking bay, then walked to the farm. Auto graphics, DPR 2, a controlled clock and a draw probe were active. Unpresented frames skipped GPU work. Traffic, weather and exact footsteps vary. Both 320 px walks used a 463 × 759 drawing buffer. Their 640 × 1136 screenshots include the browser page and touch controls.

| View | Draws before → after | Triangles before → after |
| --- | ---: | ---: |
| Day, 320 px at map | 119 → 116 | 481,009 → 245,181 |
| Day, tablet at arch | 140 → 136 | 680,908 → 495,484 |
| Day, close landscape | 357 → 352 | 1,018,008 → 833,424 |
| Rain, 320 px at map | 106 → 95 | 435,175 → 220,717 |
| Rain, tablet at arch | 138 → 119 | 572,319 → 385,375 |
| Rain, close landscape | 282 → 270 | 761,748 → 605,308 |

In daylight at 320 px both builds reported 635 geometries and 74 textures. The sampled JS heap changed from 568.32 to 566.78 MiB. In rain the values were 688 to 696 geometries, 73 textures in both, and 559.19 to 567.47 MiB. The first usable driving frame on this host took 223.3 s in daylight and 256.3 s in rain with compilation and other tests running concurrently. The old runs took 148.8 and 240.8 s under different load. These times include shader compilation, instrumentation and contention in software WebGL.

A separate stationary comparison used two parked Sierra pages in the same Chromium browser. Walked to the map at the same heading with 640 × 1048 buffers and waited for the other jobs to finish. Alternated which page went first, dropped four warmup pairs and retained 24. Each timed sample included three steps, a presented draw and a one-pixel synchronous readback. The median triangle count fell from 475,727 to 249,337 and median draws from 112 to 111. After garbage collection the pages used 555.50 and 554.01 MiB of JS heap. The final counts were 385 and 387 geometries and 38 textures each.

The median times were 957.3 and 980.6 ms. The new build was faster in 13 pairs with a median paired change of −4.8%. Individual times ranged from 520 to 4602 ms. That spread and the difference between the two comparisons leave the effect on frame time uncertain. Check frame pacing on an Android GPU. In a separate driving check at Pine Hills with the mirror on, the Integra driver view went from 4,294,057 to 3,823,825 triangles and from 909 to 907 draws. That view still has substantial rendering cost.

## Driving and walking controls · 2027-01-02

Compared builds 1798860294 and 1798863763 at Pine Hills in the Integra in daylight. Chromium used software WebGL, a controlled simulation clock, a desktop window at DPR 1 and touch emulation at DPR 2. Map offset is measured from the top of the scene, below the simulator header. All dimensions are in CSS pixels.

| Walking view | Map offset | Height of street actions | Height of Back to car |
| --- | ---: | ---: | ---: |
| Desktop 1366 × 768 | 82 → 15 | 175 → 44 | 38 → 44 |
| Landscape 844 × 390 | 44 → 9 | 40 → 44 | 32 → 44 |

In the landscape chase view both builds drew 2,368,153 triangles in 692 draws and used about 561 MiB of JS heap. Desktop chase changed from 2,261,007 triangles in 674 draws to 2,258,187 in 673. Recorded time to the first testable driving state went from 115.5 to 116.7 s on desktop and 122.0 to 117.5 s on touch with other jobs running. These single samples include shader compilation. They cannot establish a frame rate or loading improvement on Android.

With the large controls raised 64 px, all 57 automatic and 57 manual layout checks kept the center of the road clear. At least 62.4% of the safe area remained open before starting directions. On foot the smallest open area at Pine Hills was 66.9% at 400 × 320. This was the only size where any of the walking interface entered the center sample region (90 grid samples, below the 160 limit).

## Map and driving settings · 2027-01-02

At Pine Hills, counted the destination buttons that fit completely below the header on opening each view. These include Harbor drive when Directions is selected. The map now keeps the chart visible when filtering for parking on desktop, which costs one visible garage row.

| View in CSS pixels | Build 1798863763 | Build 1798865827 |
| --- | ---: | ---: |
| Directions at 320 × 568 | 0 | 1 |
| Directions at 844 × 390 | 0 | 4 |
| Directions at 768 × 1024 | 5 | 7 |
| Directions at 1366 × 768 | 1 | 7 |
| Parking at 1366 × 768 | 9 | 8 |
| On foot at 844 × 390 | 0 | 3 |

Rendered both packaged frontends in Chromium with the Integra facing Union Square in clear daylight. Directions kept the same geometry in both builds. At 320 × 568 it used 431 draws and 1,501,756 triangles. At 844 × 390 it used 692 draws and 2,370,187 triangles. At 1366 × 768 it used 674 draws and 2,258,251 triangles. The JS heap in landscape went from 562.0 to 565.8 MiB and on desktop from 565.4 to 563.8 MiB.

Time to the first testable driving state was 99.3 → 110.1 s on desktop and 101.4 → 163.1 s in landscape. These are single cold software WebGL runs sharing four CPUs with other tests. They include shader compilation before the map opens. Repeat under equal load on a phone before drawing conclusions about startup or frame rate.

On build 1798865827, measured elapsed time from the map button's click event to the chart entering the document with a measurable header. The first open took 87.2 ms on desktop and 161.8 ms on emulated touch. The next three took 17.2–26.7 ms and 28.9–38.9 ms respectively. These samples use the browser's real clock while the simulation clock is controlled. They exclude the time from the initial press to the click and from layout to display.

After switching from the Sierra to walking at 320 × 568 and rotating the open Parking map to 844 × 390, the scroll offset went from 718 px in build 1798865827 to 0 in build 1798867195. The header had hidden 98 px of the 192 px chart. The chart now starts 4 px below the header. Both runs used Chromium touch emulation with the same saved car position.

Both matched frames used 223 draws and 863,650 triangles. The JS heap measured 556.9 and 553.4 MiB respectively.

### Vehicle tools and tuning · 2027-01-02

Compared the Integra in clear daylight in the packaged frontends from signed builds 1798867195 and 1798868467. Count a slider when its whole input fits in the dialog above the footer and a hit test at the center reaches the input.

| View in CSS pixels | Sliders before scrolling, earlier | Updated |
| --- | ---: | ---: |
| 320 × 568 | 4 | 5 |
| 390 × 844 | 7 | 11 |
| 568 × 320 | 1 | 3 |
| 844 × 390 | 2 | 4 |
| 768 × 1024 | 10 | 13 |
| 1366 × 768 | 6 | 10 |

All 20 matched daylight frames retained the same draw and triangle counts, including shadow and mirror passes. At 844 × 390 the open tuning dialog used 691 draws and 2,367,993 triangles. JavaScript heap in that frame went from 564.8 to 563.7 MiB. At 1366 × 768 the dialog used 675 draws and 2,258,499 triangles, with 566.7 and 562.0 MiB respectively. These individual heap samples exclude graphics memory.

Cold navigation to the first simulated driving state took 84.7 → 146.0 seconds on desktop and 85.9 → 154.4 seconds on emulated touch. Parallel test workloads differed across those runs, including the repository test suite during the second pair. Chromium used software WebGL with a controlled simulation clock and rendered selected frames. These runs cannot establish a startup or frame rate change on a phone.

In the Sierra at night in rain, timing from the Vehicle tuning click event to measurable slider layout was 12.5, 48.0, 18.8 and 27.1 ms in the earlier build and 17.1, 12.5, 9.1 and 14.1 ms in the update. The four samples include first use. They do not measure input hardware, compositing or display latency. All six matched night frames retained their draw and triangle counts. At the stop, both used 1,046 draws and 2,761,486 triangles. JS heap was 573.1 and 578.7 MiB.

Repeated the 844 × 390 Integra cold start sequentially after the other tests finished. Each used a fresh Chromium process and the same start position and simulation steps. The update ran first at 71.55 s and the earlier build followed at 79.18 s. The initial slowdown did not recur. One run each is insufficient to claim a speedup.

## Controller settings and the Sierra dashboard · 2027-01-02

Compared the Sierra at Pine Hills in signed builds 1798868467 and 1798870682. A visible slider has its complete input above the footer and passes a hit test at its center. Measured after connecting the gamepad and navigating to its settings.

| View in CSS pixels | Sliders before | Sliders after | New input area in CSS pixels |
| --- | ---: | ---: | ---: |
| 400 × 320 | 0 | 2 | 184 × 44 |
| 568 × 320 | 1 | 2 | 248 × 44 |
| 844 × 390 | 1 | 2 | 248 × 44 |
| 320 × 568 | 2 | 2 | 234 × 44 |
| 390 × 844 | 2 | 2 | 184 × 44 |
| 768 × 1024 | 2 | 2 | 184 × 44 |
| 1366 × 768 | 2 | 2 | 184 × 44 |

The old inputs were 26 px high. The wider layouts trade some horizontal travel for room to place labels beside the inputs. At 844 × 390 the tilt angle and smoothing controls went from neither to both in view. In the driving view the two 155 × 96 px control areas remained at x = 10 and 679. The 44 × 44 px horn moved from x = 560 to 290 at the same height.

Four matched daylight desktop frames and ten rainy night touch frames retained their draw, triangle and mirror draw counts. In the gamepad panel at 844 × 390, DPR 2, both builds issued 930 draws including 167 for mirrors, with 2,555,839 triangles. JS heap was 559.7 and 558.4 MiB. At 1366 × 768, DPR 1, the same panel took 1,044 draws and 3,061,712 triangles, with 563.0 and 557.7 MiB of JS heap. These are individual samples excluding graphics memory. The additional 400 × 320 layout check used paused rendering.

In a UI check with graphics paused, six samples from Connect gamepad click to layout of both inputs took 170.4, 251.8, 21.7, 83.6, 31.6 and 68.2 ms before and 153.5, 90.5, 62.8, 76.0, 37.4 and 20.9 ms after. The median was 75.9 and 69.4 ms. The host was running other tests. This excludes controller hardware, compositing and display latency.

Navigation to the first simulated driving state took 72.2 → 133.7 s on desktop and 73.8 → 146.2 s on touch. The second pair ran concurrently with the full unit suite. These Chromium runs used software WebGL with a stepped clock and selected rendered frames. They cannot establish device frame rates.

With the other tests stopped, repeated the 844 × 390 Sierra cold start in rain at night. Build 1798870682 ran first in a fresh browser at 73.47 s. Build 1798868467 followed in a second fresh browser at 91.78 s. The initial slowdown did not recur. One sample per build does not establish a speedup.

## Harbor drive directions · 2027-01-02

Compared signed builds 1798870682 and 1798872606 at Pine Hills in Chromium, with a stepped clock and selected WebGL frames. Seven Sierra touch frames at DPR 2 and three Integra desktop frames at DPR 1 matched exactly in draw, mirror draw and triangle counts. At 320 × 568 the leg field went from 124 px for 136 px of content to 146 px with no overflow. The panel stayed 36 px tall. At 1366 × 768 the first rainy frame retained 737 draws including 167 mirror draws and 2,886,575 triangles. JS heap across the ten captures went from 556.9–571.4 to 556.5–568.6 MiB.

With two other simulated drives running, scene initialization took 117.3 and 114.2 seconds on the emulated phone and 148.5 and 165.0 seconds on desktop respectively. The desktop sample was slower. Contention and software rendering limit this comparison. These timings do not establish device performance.

## Port Alder 18/36 · 2027-01-02

Compared the A380 in the signed Harbor drive package 1798872606 and the signed airport package 1798874964. Chromium emulated 844 × 390 touch at DPR 1. The clock advanced between selected WebGL frames. The first runway frames used 582,989,017 and 584,582,577 bytes of JS heap. Across the same six exterior and cockpit images the highest samples were 591,091,975 and 591,430,141 bytes. The 8,192 × 512 runway atlas is unchanged in size. W1 adds one flared pavement mesh and a 1,024 × 1,024 texture. Additional runway and taxi lights use the existing light batches.

Time to the first simulation step was 173.9 s before and 206.8 s after. A separate start on wet final took 201.7 s. The latter runs shared CPU and software rendering with the complete test suite, a second flight and a city drive. The intermediate wider runway alone reached the first step in 173.6 s. These loaded runs cannot isolate startup overhead. Recheck without background load and on hardware. No physical Android frame rate or GPU memory measurement is available.

The full test suite passed 1,255 tests in 563.7 s under that load. The 13,376,441 byte APK matched all 76 game files including 20 vehicle models and passed the Android manifest and signing checks.

## Four-lane corridors · 2027-01-02

Matched the Sierra in Terminal Road daylight between signed builds 1798874964 and 1798876261, before the follow-up street title edit. Chromium used the same 844 × 390 touch viewport at DPR 2. The driving clock was stepped and selected frames used WebGL. The pavement keeps its single material and its original atlas dimensions. The fourth 16-bit approach attribute stores the through lane count on each vertex.

| View | Main draws | All draws | All triangles | JS heap before | JS heap after |
| --- | ---: | ---: | ---: | ---: | ---: |
| Chase | 190 | 977 | 1,573,724 | 584,594,471 | 584,300,015 |
| Driver | 341 | 1,104 | 2,581,283 | 588,189,006 | 588,028,164 |

Both builds produced the draw and triangle counts in the table, including 142 mirror draws in the driver's view. This measures geometry load. It does not measure the extra fragment work of filtering the lane lines. The scripted braking points differed by under 1 mm. Two separate four-lane starts took 187.6 and 301.6 s on this heavily shared software renderer, compared with 196.1 s before. The slower run shared CPU with a second build, the test suite and two other drives. No timing win is inferred.

In the opposite direction at 1,366 × 768 with rain at night, the Integra driver frame had 252 main draws, 144 mirror draws and 601 total draws with 1,588,279 triangles. The car drove 15.53 m in the outer lane before stopping for the T. Each vehicle reached visitor parking via the map, exited on foot and returned.

## Terminal Road visitor entrance · 2027-01-02

Chromium with software WebGL, comparing the same stop-line pose at x −28.85 and z −233 before and after the gate work. The Sierra used the desktop web output at 1366 × 768. The Integra used the packaged frontend at 844 × 390 with touch and a device pixel ratio of two. The simulation clock advanced between selected rendered frames. All draws include additional passes for shadows and mirrors.

| Frame | Main draws, both builds | All draws before → after | All triangles before → after | JS heap in MB before → after |
| --- | ---: | ---: | ---: | ---: |
| Sierra chase, day | 122 | 727 → 728 | 984,351 → 988,733 | 578.1 → 578.4 |
| Sierra driver, day | 352 | 915 → 916 | 1,831,233 → 1,838,391 | 585.1 → 586.1 |
| Integra chase, rain at night | 116 | 493 → 494 | 1,536,502 → 1,541,178 | 584.0 → 585.8 |
| Integra driver, rain at night | 342 | 702 → 703 | 2,239,603 → 2,246,725 | 591.2 → 587.4 |

The Sierra retained 170 mirror draws in the driver view. The Integra used 161. The apron reuses its ground map. The visitor and flight school signs share a 512 × 512 texture. Build 1798876653 carried 46,929,498 bytes of web assets. Build 1798878942 carries 46,937,284 bytes. All 20 model files match exactly.

The first playable Sierra frame took 92.5 s on the previous web build, 89.2 s on the initial gate build and 157.4 s in the final run alongside two CPU test workers. The corresponding Integra runs took 94.7 s, 78.3 s and 132.2 s. These are single wall-clock observations under different host loads. They cannot establish a startup speed change or Android loading time. From destination selection to map closure, the Sierra took 365 ms for Airfield and 510 ms for the return destination in the initial gate build. The Integra took 1,326 ms and 101 ms respectively in the final build. These intervals include browser automation and waiting for two animation frames. Physical touch latency, memory use and frame rate remain unmeasured.

## Both directions on Airport Road · 2027-01-02

The Sierra started at x −369 in daylight on the desktop web build at 1366 × 768. The Integra started at x −1,431 in rain at night on the frontend extracted from each signed APK at 844 × 390 with emulated touch and a device pixel ratio of two. Both used the same inside lane on the previous and updated versions so the road and passing vehicles can be compared. Chromium rendered selected frames in software WebGL and advanced the simulation between captures. Main draws exclude the mirror and shadow passes.

| Frame | Main draws | Mirror draws | All draws | All triangles | JS heap in MB |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sierra chase | 178 → 186 | 0 → 0 | 845 → 853 | 1,247,539 → 1,268,917 | 579.4 → 578.8 |
| Sierra driver | 371 → 387 | 171 → 179 | 1,141 → 1,157 | 2,873,660 → 2,923,938 | 587.3 → 588.7 |
| Sierra at 26 m | 169 → 169 | 0 → 0 | 836 → 836 | 1,199,735 → 1,200,243 | 593.5 → 594.9 |
| Sierra at 62 m | 175 → 174 | 0 → 0 | 836 → 835 | 1,181,426 → 1,187,694 | 600.2 → 600.7 |
| Integra chase | 169 → 169 | 0 → 0 | 635 → 635 | 1,606,094 → 1,606,062 | 585.0 → 587.1 |
| Integra driver | 375 → 359 | 172 → 164 | 863 → 847 | 2,459,236 → 2,447,340 | 592.3 → 587.9 |
| Integra at 26 m | 154 → 154 | 0 → 0 | 599 → 599 | 1,575,364 → 1,574,948 | 603.2 → 599.7 |
| Integra at 62 m | 174 → 182 | 0 → 0 | 686 → 694 | 1,652,195 → 1,651,677 | 604.3 → 605.3 |

The city geometry check counted 646 instanced meshes, down from 649. The previous APK contained 46,937,284 bytes of game assets. The new one contains 46,940,282. All 20 GLB files and all 11 stylesheets match the previous build byte for byte.

The first playable frame took 99.4 and 155.4 seconds in the earlier and current Sierra runs. The corresponding Integra runs took 101.1 and 114.8 seconds. The current Sierra run shared the host with both test workers. These individual software rendering times under different loads cannot establish a startup regression or a device frame rate. In the separate parking runs it took 2,196 ms to close the map after selecting Paws Park, 578 ms for Alder Motors and 313 ms for the return destination. These times include browser automation and two animation frames. Android hardware latency and frame times remain unmeasured.

## Port Alder · W1 turnaround · 2027-01-02

The signed Android build 1798883346 contains 46,946,277 bytes of game assets across 76 files. Compared with 1798880859 the JavaScript grew 5,937 bytes and the CSS grew 58 bytes. All 20 GLB hashes match across the two builds. The apron still uses one 1,024 × 1,024 canvas texture. The four pools of light use a uniform in its wet pavement shader. The tractor is culled beyond 300 m or at 100 m height.

Chromium ran the production desktop site at 1,366 × 768 by day and the extracted Android frontend at 844 × 390 in rain at night. Both used DPR 1. The clock advanced at controlled intervals with selected frames rasterized in software. The first simulation step, including page load, took 182.6 s and 154.9 s respectively. These runs shared CPU with the old build and the test suite. The old desktop and Android runs took 276.0 s and 86.3 s under different loads. Timing comparisons on this host do not predict phone performance.

| W1 flight view | Draws | Triangles | JS heap in MB |
| --- | ---: | ---: | ---: |
| Desktop final on 36 | 468 | 841,266 | 587.4 |
| Desktop turn onto D | 256 | 697,792 | 608.0 |
| Desktop parked at W1 | 130 | 357,928 | 606.1 |
| Desktop holding short of 18 | 125 | 385,928 | 601.2 |
| Android frontend final on 36 | 462 | 660,726 | 584.3 |
| Android frontend turn onto D | 262 | 765,000 | 593.6 |
| Android frontend parked at W1 | 139 | 402,604 | 600.7 |
| Android frontend holding short of 18 | 136 | 431,052 | 601.8 |

The new-build figures count submitted WebGL calls and include instance counts. The earlier desktop comparison used Three.js render submissions and estimated 114 draws and 346,112 triangles at W1, with 612.5 MB in the JS heap. The two counters can differ when a submission draws nothing. The previous Android frontend used 599.8 MB in the same parked view. Moving traffic, rain and light states can vary between captures. These are single frames. Heap sizes exclude GPU allocations and Android runtime memory.

Seven Playwright actions from preparation to parking brake release took a median of 285 ms on desktop and 226 ms under touch emulation. Individual actions ranged from 190 to 912 ms and 173 to 242 ms, respectively. The measurement includes locating the control, browser actionability checks, dispatch and waiting for the page to settle under load. It excludes the subsequent simulation step and measures no physical touch-to-display latency.

## Airport Road · right turns, cab following and small screens · 2027-01-02

The comparison uses the released e9b1e4f simulation and the same seeded traffic with both changes. A 50 ms sweep exercised 29 stop approaches. At each, a stopped right turn could start 2.20 s sooner beside either lane of far-side through traffic. All 58 near-side trials and the 29 opposing left turns kept the previous timing. The separate occupied-crossing and blocked-exit tests passed. In 180 simulated seconds with transit running, 30,650 nearby body comparisons on Airport Road found no overlaps. The smallest separating gap in that sample was 0.783 m. The static bodies include all six stand positions and the three parked vehicles near Terminal.

| Trip and departure time in the simulation | Earlier seconds | New seconds |
| --- | ---: | ---: |
| Airfield gate to Paws Park, 695 m | 249.2 | 174.6 |
| Alder Motors to Paws Park, 832 m | 264.3 | 221.5 |
| Paws Park to Airfield gate, 648 m | 125.4 | 111.1 |
| Airfield gate to Paws Park, 1,015 m | 119.2 | 116.4 |
| Alder Motors to Paws Park, 845 m | 135.0 | 145.4 |
| Paws Park to Airfield gate, 622 m | 103.0 | 94.7 |
| Alder Motors to Paws Park, 832 m, after 30 s | 233.5 | 259.8 |
| Alder Motors to Paws Park, 845 m, after 30 s | 180.9 | 103.6 |
| Alder Motors to Paws Park, 832 m, after 70 s | 231.3 | 186.0 |
| Alder Motors to Paws Park, 845 m, after 70 s | 124.6 | 150.8 |

Each trial used a fresh city with transit, a 100 ms step and a designated departure and arrival curb. The first six started at time zero. The shorter Alder Motors route uses the alternate Paws Park stop when the usual approach is closed. All ten cabs reached their assigned positions within 1 cm. Seven trips improved and three slowed. Mean travel time changed from 176.64 to 156.39 s. These fixed departures only sample part of the traffic cycle.

On the 845 m trip starting after 30 s, a car 3.35 m across the lane divider and 2.45 m ahead made the cab drop from 12 to 0 m/s in one tick. In a replay changing only the destination-lane check, the cab held 12 m/s through the same encounter. The largest difference between measured travel and the trapezoidal speed estimate fell from 0.600 to 0.054 m per tick. The combined rule also changes the timing of other drivers, so the regression test places the two cars directly and separately checks a merge and a same-lane obstruction.

### Browser rides from the same saved vehicle position

Chromium with software WebGL ran a stepped simulation clock and rendered selected frames. Unpresented steps skipped draw submission. The runs opened the stop list, booked the 845 m ride, opened and closed Chat, changed seats, opened and closed Map and stayed aboard through arrival. The browser runs used one parked car and the regular simulated traffic. The isolated traffic trials above used a separate seeded start.

| WebGL capture | Submitted draws | Triangles including instances | JS heap MB |
| --- | ---: | ---: | ---: |
| Sierra, 1366 × 768, first driving frame | 996 | 1,502,505 | 578.3 |
| Sierra, passenger seat at first junction | 468 | 1,078,861 | 590.3 |
| Sierra, parked taxi at Paws Park | 686 | 1,125,687 | 592.1 |
| Integra, 844 × 390 in rain, earlier Android frontend | 642 | 1,608,812 | 583.8 |
| Integra, same position and weather, city checkpoint | 642 | 1,608,812 | 583.2 |
| Integra, passenger seat at first junction | 424 | 664,634 | 604.0 |
| Integra, parked taxi at Paws Park | 483 | 1,239,073 | 598.3 |

Both initial rainy driving frames used the same geometry. After walking to the nearer stand, the camera faced the opposite way so the ride frames show different geometry. The desktop session reached the first loaded position in 187 s and the touch session in 192 s. The earlier touch session took 188 s. Median wall times for the first seven browser actions including settling were 1,271 ms, 474 ms and 898 ms respectively. The actions include waits for React and slow software rendering under concurrent test loads. These timings cannot establish input latency or frame rate on a real handset.

Touch checks covered 320 × 568, 390 × 844, 768 × 1024, 568 × 320 and 844 × 390. The chooser and chat checks inspected hit centres, bounding boxes, text overflow and separation from the map and action buttons. After scrolling to the final destination the close control remained reachable. The combined build limits the chooser height to 64% of the scene on narrow phones.

## Port Alder · runway 18 release point · 2027-01-02

The comparison used the simulator's actual 1,740 m strip, the same 36 final with flare assist, braking, guided taxi to W1 and the 20 t fuel service. The pilot held at D, cleared the tow onto 18, started all four engines, released the brake with flaps 2 and applied full thrust. On rejected runs the pilot selected idle, full brakes and full reverse at the first tick reaching 134 kt, unless the table gives a delay. All tests used still air. Distances are simulated. A positive nose margin puts the nose inside the paved end.

| Runway and pilot action | Earlier nose margin | New nose margin | Wheel contact in new run |
| --- | ---: | ---: | --- |
| Dry, immediate | 133.6 m | 207.6 m | Pavement |
| Wet, immediate | −58.5 m | 20.9 m | Pavement |
| Wet, wait 0.20 s | −86.3 m | −1.0 m | Pavement |
| Wet, wait 0.35 s | −107.1 m | −17.2 m | Grass |

These comparisons used 50 ms steps. On the earlier wet run the wheels went off the end and the last part of the stop used grass friction. The previous extended-strip estimate of 1,624 m described the main gear reference on continuous pavement. Including the 35 m from that reference to the nose matters. The new wet run covered 1,624.1 m with the main gear starting 1,680 m from the far end. Immediate wet stops at 30, 60 and 100 steps per second left 19.6, 20.2 and 20.0 m ahead of the nose. A normal wet departure reached 10.7 m height after about 1,193 m, with the nose still about 452 m short of the far end.

The tail began 22.27 m inside the threshold at release. The wheel, inlet, aft cowl, wingtip and fuselage sweeps followed the two D curves and the added straight. Tractor samples covered coupling, the push and the longer trip back to its box. The largest movement of the tow pin over 50 ms in the connected run was 0.326 m. The additional 37 s of pushing and 17 s for tug clearance took the simulated W1 service through engine start from 208.9 to 262.9 s at normal playback.

Chromium captured the same flight sequence in daylight on desktop (1366 × 768) and rainy night with touch (844 × 390) from the signed APK's assets. Each pair below gives renderer submissions and estimated mesh triangles. The clock was stepped, with software WebGL enabled for the captures. These are individual frames. Traffic can vary between runs.

| View | Previous | New |
| --- | ---: | ---: |
| Desktop, 36 final | 468 / 841,266 | 469 / 841,330 |
| Desktop, D hold | 125 / 385,928 | 125 / 385,672 |
| Desktop, cockpit at brake release | 450 / 1,183,692 | 503 / 1,237,082 |
| Desktop, chase at 145 ft | 215 / 943,181 | 229 / 875,484 |
| Touch, 36 final | 462 / 660,726 | 463 / 660,726 |
| Touch, D hold | 136 / 431,052 | 129 / 429,564 |
| Touch, cockpit at brake release | 485 / 905,220 | 530 / 994,521 |
| Touch, chase at 145 ft | 236 / 937,092 | 238 / 823,700 |

The new release and climb views are 74 m farther north. The new release frame cost 53 more submissions on desktop and 45 more in the touch view. Both showed about 593 MiB of JS heap at brake release. Check frame pacing there on Android hardware. The emulated runs cannot establish device FPS or input latency.

## Northbank Drive and Riverwalk Drive · Ferry Boulevard to Airport Road · 2027-01-02

The two roads now carry four travel lanes for 1,084 m each. I compared the same generated traffic and bus routes at commit 859e69b and with the new lanes. Each run lasted 180 s at 100 ms per step. The traffic clock started at 0, 17 and 36 s to vary the signals. Time and entries cover the final 150 s on both roads, including their local ends. One vehicle below 0.3 m/s for one second counts as one stopped vehicle-second. A vehicle entering successive blocks contributes an entry on each block.

| Clock offset | Northbank stopped vehicle-seconds | Riverwalk stopped vehicle-seconds | Both roads, share of vehicle time stopped | Block entries |
| --- | ---: | ---: | ---: | ---: |
| 0 s | 5,687.8 → 4,251.1 | 5,894.9 → 5,036.5 | 61.9% → 53.5% | 451 → 548 |
| 17 s | 4,304.6 → 3,872.6 | 4,479.0 → 4,180.8 | 53.0% → 53.7% | 478 → 462 |
| 36 s | 5,986.8 → 5,288.5 | 5,046.7 → 4,026.5 | 58.5% → 57.0% | 484 → 479 |

Combined stopped time fell from 31,399.8 to 26,656.0 vehicle-seconds, down 15.1%. Route choices change as queues develop. At 17 s fewer vehicles entered and the share of time stopped rose slightly. On Northbank toward Airport Road at that offset, stopped time rose from 2,332.9 to 2,507.3 vehicle-seconds. An individual journey can still take longer.

The new runs sampled 391,253 close pairs around both banks over the full 180 s at each offset. Oriented body rectangles stayed separated with at least 0.65 m on one tested axis. None of 2,337 transitions touching a two-lane block moved farther than a step at the new speed, within rounding. For the final 150 s at each offset, all 52 eastbound crossings and turns onto or across Ferry Boulevard used the corresponding lane. Independent route checks covered both initial lanes and all three exits at both lights. Each showed the expected track 18 m before the junction centre and the same turn choices for a committed rider.

The approach shader uses the existing pavement batch. In the first desktop build, six of 57 sampled rows of the nearest white dash on Riverwalk Drive at Ferry Boulevard lost the paint. The exact comparison of an interpolated lane code chose the regular broken line on some rows. Rounding that code restored the stripe on all 57 rows with 19 to 23 bright pixels per row. Both captures used the same 1366 × 768 chase camera, eastbound at X = −624.8 m and Z = −1,231 m. The sample took rows 484 to 540 and counted a row when more than six pixels in the stripe had all three colour channels above 144.

Frame samples below use Chromium with software WebGL. Each before and after pair used the same vehicle, saved pose, camera and weather. The traffic clock advanced between captures. The measurements count mirror and shadow draws as well as the main view. They cannot establish phone frame rates. The rainy Riverwalk frames came from the first signed build with both lanes (1798886978). The later correction affects the turn divider at Ferry Boulevard.

| View | Renderer submissions | Estimated triangles | JS heap (MiB) |
| --- | ---: | ---: | ---: |
| Riverwalk, Integra in rain, chase | 552 → 552 | 1,566,544 → 1,566,544 | 557.7 → 560.9 |
| Riverwalk, Integra in rain, driver | 945 → 945 | 2,875,609 → 2,904,573 | 565.0 → 560.9 |
| Riverwalk, Integra in rain, stopped | 552 → 552 | 1,577,687 → 1,577,687 | 575.9 → 570.4 |
| Ferry approach, Integra in daylight, chase | 421 → 412 | 1,174,602 → 1,160,552 | 556.2 → 557.3 |
| Ferry approach, Integra in daylight, stopped | 436 → 437 | 1,241,736 → 1,241,768 | 571.8 → 569.2 |
| Northbank, Sierra in daylight, chase | 849 → 849 | 1,369,360 → 1,369,360 | 554.4 → 554.6 |
| Northbank, Sierra in daylight, driver | 1,092 → 1,092 | 2,479,983 → 2,479,983 | 556.1 → 561.1 |
| Northbank, Sierra in daylight, stopped | 873 → 873 | 1,398,431 → 1,398,245 | 571.9 → 569.4 |

The desktop Sierra driver's view included 133 mirror submissions in both builds. The last rainy Integra test, on the opposite bank using signed build 1798887506, placed both pedal targets fully in bounds through 320 × 568, 390 × 844, 768 × 1,024, 568 × 320 and 844 × 390. After rotation, touch at the top of each pedal reached 100% and release returned to zero. The car travelled 15.53 m before stopping in the curb lane. Chromium ran the packaged frontend with touch emulation. Physical WebView latency and frame pacing remain unmeasured.

## Port Alder · emergency stopping pavement · 2027-01-02

The A380 left W1 on the existing tow to 18 or began at the usual start on 36. Both tests used a 20 t dispatch load, still air, saturated pavement, a 50 ms step and idle thrust with full brakes and reverse after reaching 134 kt. The table gives metres from the aircraft nose to the end of the hard surface. Negative values indicate overhang past the pavement. The nose axle is 4.97 m aft. The comparison uses 34a2bc9 before either stopway.

| Delay | 18 before | 18 after | 36 before | 36 after |
| --- | ---: | ---: | ---: | ---: |
| None | 20.9 | 80.9 | 37.0 | 85.0 |
| 0.50 s | −33.5 | 26.1 | −17.5 | 30.3 |
| 0.65 s | −55.1 | 9.6 | −33.9 | 13.7 |
| 0.80 s | −76.2 | −7.0 | −55.7 | −2.8 |
| 1.00 s | −104.3 | −28.8 | −83.9 | −24.7 |

At 0.8 s the nose wheels were 2.0 m beyond the new southern edge. On 36 the nose projected over grass but the wheels retained 2.1 m. Dry stops with 0.5 s delay still ended inside the white thresholds. Adding pavement changes grip once the wheels cross the former edge. It leaves the distance used for normal takeoff unchanged. The wet takeoffs reached 10.7 m height after 1,193.4 m in both directions to the nearest 0.1 m. These figures describe the simulation only.

The mesh now has six triangles instead of two. The same texture covers the complete strip and the existing instanced lamp draw includes 52 additional directional red lenses. The ground grid cuts out each pad to avoid overlapping triangles. The wet reflection shader clips at the narrower stopway sides.

Chromium with software WebGL rendered these frames at matching flight cues. Daylight used the production bundle at 1,366 × 768. Night rain used files extracted from the signed APKs at 844 × 390 with touch emulation. Counts cover renderer submissions and estimated triangles. The camera changes, traffic, streamed models and collection of unused memory can vary between runs.

| Flight sample | Submissions | Triangles | Used JS heap, MiB |
| --- | ---: | ---: | ---: |
| Day, cockpit on 36 at 108 ft | 590 → 590 | 1,079,645 → 1,081,383 | 589.3 → 578.4 |
| Day, chase above Alder Boulevard at 76 ft | 332 → 374 | 945,914 → 971,876 | 592.8 → 565.5 |
| Rain, chase above Alder Boulevard at 76 ft | 433 → 422 | 908,678 → 890,730 | 564.9 → 566.7 |
| Rain, tractor clearing 18 | 120 → 120 | 439,198 → 439,558 | 579.1 → 572.7 |
| Rain, flight deck with 33 kt remaining | 147 → 147 | 487,350 → 485,816 | 592.6 → 593.1 |
| Rain, overhead after the abort | 139 → 139 | 501,886 → 501,832 | 600.3 → 587.5 |

The daylight chase sample had 42 more submissions. The rainy chase sample had 11 fewer. The runway itself still uses a single draw. Check repeated camera changes on hardware. From page navigation to the test's first flight step took 103.0 s before and 199.8 s after on desktop, 99.4 s and 191.1 s for the touch aborts. The latter runs overlapped other browser and test workers on four shared CPUs. The harness advances a synthetic clock and skips unpresented draws. These numbers cannot isolate startup cost or establish Android frame times.

### Port Alder approach follow-up

The daylight chase sample above prompted another pass through the same approach on 34a2bc9 and f9d309e. The browser counted proposed draw submissions at eight successive 120 ms steps from 78 to 68 ft, suppressing the graphics calls themselves in this pass. At 76 ft the count went from 362 to 368. Across all eight samples, submissions averaged 371.9 → 375.1 and estimated triangles averaged 968,120 → 988,641. The 42-call difference in the original frame did not recur. The captured objects varied, including the train and cyclists. This check gives no device frame rate.

## Port Alder · Depot Road and Alder Boulevard · 2027-01-02

The comparison used the same traffic generation, including transit, in f9d309e and the layout with a second lane each way over 2,448 m. Three trials advanced the city in 100 ms steps with clock offsets of 0, 17 and 36 seconds. At each offset, measurements covered the interval from 30 s through 180 s on the 22 downtown blocks. Waiting sums the time below 0.3 m/s across all vehicles. A vehicle can contribute to several blocks. The exit count includes each vehicle once per block per trial.

| Direction | Stopped vehicle-seconds before | After | Change | Block exits |
| --- | ---: | ---: | ---: | ---: |
| Depot east toward the harbor | 6,389.8 | 4,357.4 | −31.8% | 301 → 360 |
| Depot west toward Airport Road | 3,307.3 | 2,909.2 | −12.0% | 245 → 203 |
| Alder east toward the harbor | 3,724.7 | 3,271.3 | −12.2% | 252 → 248 |
| Alder west toward Airport Road | 4,679.0 | 3,534.0 | −24.5% | 199 → 240 |
| Combined | 18,100.8 | 14,071.9 | −22.3% | 997 → 1,051 |

At the 36-second offset all four directions saw higher waits, a combined 5,991.5 vehicle-seconds compared with 4,754.3 in the previous build. Eastbound Alder accounted for 1,578.4, up from 835.0. The overall reduction cannot predict an individual trip time.

The three trials checked 209,657 nearby pairs using oriented vehicle footprints. None overlapped. The smallest separating gap along a tested axis was 0.84 m rounded down. Across 1,971 transitions with a second lane at either end, travel stayed within the distance allowed by the updated speed to within roundoff. All 50 moves from the downtown side at Airport Road used the correct approach lane. A separate direction and cycling check covered each of three exits from each starting lane on both streets. The clearance sweep checked every 0.5 m on the outer lanes of all 97 four-lane blocks.

The wider grid exposed an abrupt stop on Airport Road at Central Avenue in the 64-second city test. In an isolated six-second replay, two vehicles entered 9.68 m apart longitudinally. With only an entry check the pickup caught the other lane, reached 0.704 m of longitudinal separation and then stopped from 10.74 m/s in one 100 ms step when it needed to merge. The same initial speeds and turns with continuous gap checks kept 7.944 m or more of separation. Minimum pickup speed was 4.26 m/s and the largest single speed drop was 0.54 m/s. These longitudinal measurements refer to centre positions in adjacent lanes.

The painted ONLY message reuses an existing marking. Four reflective R3-7 signs add eight triangles for their faces in the existing road sign batch. The sign texture grows by 384 × 128 pixels. Its additional RGBA8 storage is 192 KiB before mipmaps.

The web drive used a Sierra at 1,366 × 768 in daylight. The night drive in rain used an Integra at 844 × 390 and 2× pixel density, with the web assets extracted from signed builds 1798889030 and 1798891452. Chromium rendered selected frames in software, with the clock stepped between inputs. Counts include mirrors and other passes. Estimated triangles include instances. Heap readings exclude native and GPU memory.

| Matched view | Draw submissions | Estimated triangles | JS heap, MiB |
| --- | ---: | ---: | ---: |
| Depot west · chase | 722 → 722 | 1,041,903 → 1,041,911 | 550.7 → 549.9 |
| Depot west · driver | 835 → 835 | 1,986,835 → 1,986,851 | 550.3 → 555.1 |
| Depot west · after braking | 732 → 732 | 1,086,778 → 1,086,786 | 564.0 → 569.0 |
| Alder west · chase | 740 → 740 | 995,706 → 995,738 | 555.2 → 553.4 |
| Alder west · driver | 903 → 903 | 2,303,813 → 2,303,877 | 560.7 → 560.1 |
| Alder west · after braking | 752 → 752 | 1,073,639 → 1,073,671 | 566.9 → 568.7 |
| Depot east · chase | 508 → 508 | 1,545,988 → 1,545,996 | 557.1 → 556.7 |
| Depot east · after braking | 488 → 486 | 1,518,509 → 1,518,193 | 572.3 → 578.0 |

An additional eastbound stop on Alder in the latest build took 505 submissions and an estimated 1,736,357 triangles with 570.9 MiB of JS heap in use. Both pedals accepted touch after rotating through 320 × 568, 390 × 844, 768 × 1,024, 568 × 320 and 844 × 390. These checks used emulated touch.

Seconds from local navigation through the first controlled road steps measured 170.663 → 245.639 for Depot west, 198.87 → 245.549 for Alder west and 204.925 → 147.203 for Depot east. The first Alder east load took 222.015 s. These wall times include software shader compilation and competing test jobs on a four-core executor. They do not estimate a phone load time, input latency or frame rate.
