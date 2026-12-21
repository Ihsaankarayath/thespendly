# Roadmap

- [x] Add Privacy Policy and Terms & Conditions pages
- [x] Link legal pages from the site footer and sign-up area
- [x] Audit and harden row-level database access
- [x] Secure the scheduled monthly report endpoint
- [x] Add expenses to missing past dates with a calendar
- [x] Verify chronological placement, refresh persistence, and View more behavior
- [x] Add General to every expense category and rename Haircut to Haircut/Beard
- [x] Preserve and verify existing Haircut expenses under the new label
- [x] Add persistent server-side rate limiting for abuse-sensitive actions
- [x] Apply endpoint-specific limits and verify allowed/blocked behavior
- [x] Create outlined Spendly wordmark and centered square SVG logo files
- [x] Verify both SVG files render correctly and provide downloadable copies
- [x] Add shared branded pages for 400, 401, 403, 404, 408, 429, 500, 502, 503, and 504
- [x] Verify dedicated error routes, automatic 404 handling, and responsive presentation
- [x] Add the public FAQs page, footer link, metadata, and sitemap entry
- [x] Verify accordion behavior, support links, and responsive presentation
- [x] Add the public support inbox page and connect FAQs/footer navigation
- [x] Validate secure support delivery, metadata, sitemap, and responsive presentation
- [x] Restore saved past-month expenses in Monthly Statements
- [x] Verify September statement details, totals, refresh persistence, and current-month scoping

## Prototype rebuild - all nine steps in one pass
- [x] Step 1: Finish data separation, Set up later, empty forecast and later income editing
- [x] Step 2: Apply the mobile app layout, bottom navigation and light/dark/auto themes
- [x] Step 3: Rebuild Home, forecast, negative-balance state and category donut
- [x] Step 4: Rebuild voice-first expense entry with review, manual chips and Undo
- [x] Step 5: Rebuild monthly statement reports and sample-safe exports
- [x] Step 6: Add Analysis periods, monthly category targets, weekly bars and peer comparison
- [x] Step 7: Apply prototype category colours and line icons
- [x] Step 8: Rebuild More with existing secondary screens and device budgets
- [x] Step 9: Add the static decorative first-screen chart

## Orb and blank-budget refinements
- [x] Apply the soft 3D mint orb treatment and subtle listening pulse everywhere
- [x] Make Set up later open a fresh blank budget and remove non-sample defaults
- [x] Keep sample profiles name-free and use Guest or the signed-in first name on Home

## Expense entry date selection
- [x] Add the above-orb date pill, past-date calendar and dated amount label
- [x] Use spoken dates when explicitly supplied, preserving the chosen date otherwise
- [x] Leave saving unchanged without adding a duplicate warning, as confirmed

## Tablet and laptop layouts
- [x] Expand the shared shell and replace laptop bottom tabs with a fixed slim rail
- [x] Adapt the first screen, setup, Home, Analysis, Reports and More grids
- [x] Center larger-screen entry and supporting overlays and notifications
- [x] Review automatic build results without tests, screenshots or preview checks

## Desktop navigation alignment
- [x] Investigate clipping, translations, offsets and desktop breakpoint behavior
- [x] Replace detached desktop navigation with a shared 96px sticky grid from 1024px
- [x] Check Home, Analysis, Reports and More at all requested widths in Chromium and WebKit, and compare mobile layouts

## Exact decimal expense amounts
- [x] Confirm exact database types and apply money validation migration without changing existing amounts
- [x] Use whole paise throughout account, guest and demo calculations and exact comparisons
- [x] Accept decimal input and voice amounts, and format all displays, PDFs and CSVs consistently
- [x] Review the automatic build without running tests, screenshots or preview checks
