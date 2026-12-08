# Leelanau interaction investment (Experience OS 2.0)
Baseline: ad2eba7b0492bf97f24d2b9841db65186d3adda4. Owner reports clunky interactions despite prior map-first release. Same-agent source diagnosis: drawMap clears all layers and calls fitBounds on every selection; popups are recreated; timed mode removes discovery pins; stale route UI while fetch is pending.
Scope: regional planner only. Preserve shared route, hours, dataset, canonical, ads, telemetry policy, local plan schema and no paid services. 
Alternatives considered (not independent creative evidence):
A. Persistent map and compact anchored inspector + day dock: map first, no scroll trap, local action.
B. Full mobile bottom sheet and desktop detail pane: stronger editorial detail but risks hiding the map, nested scroll and larger layout change.
C. List-first split-pane with map tracking: accessible but makes geographic exploration secondary and repeats controls.
Select A as bounded reversible first candidate; no new venue photographs or claimed real-time reservations. Existing credited masthead remains. 
Acceptance: match existing two-stop journey with baseline; candidate entry map top may not regress more than 24px (this is a non-regression investment, not another map-placement redesign). Inspect actual 390 and 1440 selection screenshots. Require persistent marker DOM, unchanged camera after selection/build/edit, retained discovery pins, keyboard dismissal, route truth during pending/failure and no exceptions. Actual results and independent creative/engineering acceptance remain unverified until run. No auto merge.
