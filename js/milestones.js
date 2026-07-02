// 1 px = 1 ns. All figures are order-of-magnitude reference points, cited per entry.
// Primary sources: Peter Norvig's "Latency Numbers Every Programmer Should Know",
// Brendan Gregg's Systems Performance (2nd ed.), plus per-entry notes.

const MILESTONES = [
  {
    ns: 0.3, side: "r", shift: 40, compact: true,
    label: "1 CPU cycle",
    detail: "0.3 ns. One tick of a 3.3 GHz core. It is smaller than the line marking it.",
    source: "1 / 3.3 GHz. The tick above is wider than the thing it measures."
  },
  {
    ns: 1, side: "r", shift: 111, compact: true,
    label: "L1 cache hit",
    detail: "1 ns. The data was already in the core's pocket.",
    source: "Norvig / Gregg latency tables: ~0.5–1 ns."
  },
  {
    ns: 3, side: "r", shift: 181, compact: true,
    label: "branch mispredict",
    detail: "3 ns. The CPU guessed wrong and flushed the pipeline.",
    source: "Interactive latency tables (Colin Scott): ~3 ns."
  },
  {
    ns: 4, side: "r", shift: 252, compact: true,
    label: "L2 cache hit",
    detail: "4 ns. One drawer further from the desk.",
    source: "Modern x86: ~12–14 cycles."
  },
  {
    ns: 12, side: "r", shift: 322, compact: true,
    label: "L3 cache hit",
    detail: "12 ns. Shared with every other core, still absurdly fast.",
    source: "Modern x86: ~40 cycles."
  },
  {
    ns: 25, side: "r", shift: 392, compact: true,
    label: "mutex lock / unlock",
    detail: "25 ns. The price of politeness between threads.",
    source: "Norvig: 25 ns. Gregg: ~17 ns uncontended."
  },
  {
    ns: 100, side: "r", shift: 362, compact: true,
    label: "main memory access",
    detail: "100 ns. RAM. The first thing on this page a human could almost imagine. Light has traveled 30 meters while you waited.",
    source: "Norvig / Gregg: ~100 ns DRAM access."
  },
  {
    ns: 1000, side: "l", shift: 0,
    label: "HFT tick-to-trade",
    detail: "1 µs. A competitive trading system saw a price, decided, and sent an order. Everything above this line happened a thousand times inside it.",
    source: "Sub-microsecond FPGA tick-to-trade is the competitive benchmark in modern HFT (industry reports, e.g. Exegy / STAC)."
  },
  {
    ns: 2000, side: "r", shift: 0,
    label: "compress 1 KB (Snappy)",
    detail: "2 µs. Cheaper than sending it uncompressed, almost always.",
    source: "Norvig table (updated): ~2–3 µs."
  },
  {
    ns: 5000, side: "l", shift: 0,
    label: "OS context switch",
    detail: "5 µs. The kernel put one program to sleep and woke another. This is why thread pools exist.",
    source: "lmbench / Gregg: ~3–10 µs including cache pollution."
  },
  {
    ns: 100000, side: "r", shift: 0,
    label: "NVMe SSD random read",
    detail: "100 µs. “Fast storage.” You have scrolled 30 meters of CPU time to reach it.",
    source: "Gregg / vendor specs: ~20–100 µs for a 4 KB random read at low queue depth."
  },
  {
    ns: 500000, side: "l", shift: 0,
    label: "datacenter round trip",
    detail: "500 µs. A packet crossed the building and came back.",
    source: "Norvig: 500 µs intra-datacenter RTT."
  },
  {
    ns: 3000000, side: "r", shift: 0,
    label: "same-city network round trip",
    detail: "3 ms. Two machines in one city said hello. A million CPU cycles each, spent waiting.",
    source: "Typical metro RTT: 1–5 ms."
  },
  {
    ns: 10000000, side: "l", shift: 0,
    label: "HDD seek",
    detail: "10 ms. A physical arm physically moved over spinning rust. Mechanical sympathy starts here.",
    source: "Norvig / Gregg: ~10 ms disk seek."
  },
  {
    ns: 16700000, side: "r", shift: 60,
    label: "one frame at 60 fps",
    detail: "16.7 ms. A game simulates and renders an entire world, every single time, inside this budget.",
    source: "1 / 60 Hz = 16.67 ms."
  },
  {
    ns: 70000000, side: "l", shift: 0,
    label: "transatlantic round trip",
    detail: "70 ms. New York to London and back, near the physical limit of glass fiber.",
    source: "~5,600 km each way; light in fiber travels at ~2/3 c. Measured RTTs: 65–75 ms."
  },
  {
    ns: 150000000, side: "r", shift: 0,
    label: "a human blink",
    detail: "150 ms. Your body's fastest reflex. On this page it is a two-minute scroll.",
    source: "Blink duration: ~100–400 ms (physiology literature)."
  },
  {
    ns: 200000000, side: "l", shift: 0,
    label: "a REST API call",
    detail: "200 ms. A typical public API response. From the top of this page: 50 kilometers of scrolling. Software waits like this constantly, and mostly nobody asks why.",
    source: "Typical p50 for public HTTP APIs over the open internet: 100–300 ms."
  },
  {
    ns: 250000000, side: "r", shift: 0,
    label: "human reaction time",
    detail: "250 ms. You saw something and reacted. The computer could have read RAM 2.5 million times.",
    source: "Median simple visual reaction time: ~250 ms."
  }
];

// End of the measured world; the outro card lives just past the last milestone.
const WORLD_END = 268000000;
