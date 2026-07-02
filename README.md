# one nanosecond

A page where **1 pixel = 1 nanosecond**.

Scroll from a CPU cycle (0.3 px, smaller than the line that marks it) down to a 200 ms REST API call, which is 200,000,000 pixels below the title. That is about 50 kilometers of scrolling. There is a fast travel button. Even the fast travel animation finishes before the API call does.

## Why

Every engineer has read the latency tables. Almost nobody has felt them. Distance does what the numbers cannot: an L1 hit and a disk seek stop being rows in a table when one is a centimeter away and the other is a hike.

## How it works

Browsers cap element height at around 33 million pixels, and this page needs 268 million. So there is no real scrollbar: a small virtual scroll engine maps wheel, touch, and keyboard input to a position measured in nanoseconds, and only the markers near your current depth get rendered. The HUD converts your depth into time, pixels, and how far light traveled while you scrolled.

No framework, no build step, no backend. Three files.

## Numbers

Reference points from Peter Norvig's "Latency Numbers Every Programmer Should Know" and Brendan Gregg's *Systems Performance*, with per-marker notes visible on hover. All values are order-of-magnitude, not benchmarks.

## Run

Open `index.html`, or serve the folder with anything:

```
python3 -m http.server 8000
```
