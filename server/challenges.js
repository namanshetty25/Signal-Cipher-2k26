export const challenges = [
  {
    "title": "Did you comment on me?",
    "field": "OSINT",
    "level": "Introductory",
    "summary": "Find the hidden spark that starts your journey.",
    "question": "Sometimes, the key to understanding lies not in what’s posted, but in what’s said after. Explore the conversations beneath and uncover the hidden spark that marks the beginning of your journey."
  },
  {
    "title": "Through these doors",
    "field": "OSINT",
    "level": "Intermediate",
    "summary": "Investigate an archival photograph and a short clue.",
    "photo": "/api/cases/02/photo",
    "photoAlt": "An old color photograph of a man in a red jacket carrying a suitcase next to double doors. The sign above the doors reads “To Penn Station and all subway trains.”",
    "question": "Not every journey through these doors ended at a station. One ended an era of invention."
  },
  {
    "title": "Pixelated Truth",
    "field": "Circuit forensics",
    "level": "Advanced",
    "summary": "Solve five electrical measurements to reveal a hidden bitmap.",
    "brief": "In the forgotten town of Electra, five test stations hold fragments of a lost hardware label. Solve the five parts in order. Convert each resulting integer into a 16-bit unsigned binary word, most significant bit on the left, retaining leading zeroes. Place the words in five rows from top to bottom, with 1 lit and 0 dark. Read each group of four columns as one letter. Assume ideal components and use the rounding rule stated in each part.",
    "evidence": "A · BALANCED WHEATSTONE BRIDGE\n       +Vs\n        ├── 2 kΩ ─── L ─── 1 kΩ ─── GND\n        └── 77086 Ω ─ R ─── Rx ───── GND\n    L and R have equal voltage. Find Rx in ohms.\n\nB · RESISTOR CALIBRATION\n    Five bands: Orange | White | Orange | Red | Brown\n    The bench measurement is 2 Ω above the nominal value.\n    Report the measured resistance in ohms.\n    The final brown band is the standard tolerance band.\n\nC · SERIES RLC RESONANCE\n    Source ── 22 Ω ── 1 mH ── 16.3991754 nF ── return\n    Find the ideal resonant frequency in Hz.\n    Take its ceiling (the smallest integer at least as large).\n\nD · LOW-PASS CORNER\n    Vin ── 1000 Ω ──┬── Vout (unloaded)\n                     └── 5.89157263 nF ── GND\n    Find the −3 dB corner frequency in Hz.\n    Round to the nearest integer.\n\nE · PRECISION CURRENT\n    A 7.9074 V ideal DC supply feeds a single 30 Ω resistor.\n    Find the current in amperes, rounded to five decimal places.\n    Multiply that rounded current by 100000 to get the row word.",
    "question": "Submit the four letters you read as eesa{XXXX}."
  },
  {
    "title": "Decoded waves",
    "field": "Audio forensics",
    "level": "Advanced",
    "summary": "Recover a diagnostic code from a recorded sequence of tone bursts.",
    "brief": "An audio file holds a secret, but its meaning is obscured. A laboratory recorder captured five bursts from a diagnostic port, alongside two continuous pilot tones. A pattern of frequencies waits to be uncovered. Recover the five transmitted symbols in time order.",
    "audio": "/api/cases/04/audio",
    "evidence": "Frequency map\nA–Z use indices 0–25, then 0–9 use indices 26–35.\nEach symbol uses f = 600 + 60 × index Hz.\nRead bursts from earliest to latest.",
    "question": "Submit eesa{XXXXX}, replacing XXXXX with the five decoded symbols."
  },
  {
    "title": "ASsign Crazy Intellect Intent",
    "field": "Digital logic forensics",
    "level": "Advanced",
    "summary": "Combine a shift register, a bitwise mask and a counter into an ASCII marker.",
    "brief": "In a forgotten laboratory, a controller leaves three fragments shaped by time and logic. Work through parts A, B and C. Interpret each final unsigned 8-bit value as an ASCII character, then concatenate the three characters in that order. All binary values show the most significant bit on the left.",
    "evidence": "A · SERIAL-IN PARALLEL-OUT REGISTER\n    Initial Q = 10100110\n    On each rising clock edge, shift Q right by one bit,\n    discard bit 0, and insert the serial input at bit 7.\n    Serial inputs for four rising edges: 0, 1, 1, 0.\n    Record Q immediately after the fourth edge.\n\nB · MASK AND LOAD\n    Compute A AND 11110111 (bitwise AND).\n    The register holds A for two further clock edges;\n    serial shifting is disabled during this hold.\n    On the next edge, parallel-load the computed AND value.\n    Record Q after this parallel load, with no further shifts.\n\nC · MOD-256 UP COUNTER\n    A separate counter starts at the value from A, not B.\n    Increment it once per rising edge for 9 edges.\n    Wrap 255 to 0. Record its final value.",
    "question": "Read the three recorded values as ASCII and submit eesa{XXX}."
  },
  {
    "title": "The unmarked photograph",
    "field": "OSINT · Power systems",
    "level": "Advanced",
    "summary": "Match a cropped archival photograph to the exact survey image of a hydropower site.",
    "brief": "This crop came from a survey of a historic AC generating station. Find the full photograph. Compare the window pattern, roofline and angle of the shot with the other views in the same collection.",
    "photo": "/api/cases/06/photo",
    "photoAlt": "Black-and-white crop of a stone industrial building. Three arches and round medallions line the gabled face. A large arched window wraps the view around the right-hand corner, and a lower wing recedes left.",
    "question": "Inside the flag braces, submit three values separated by slashes: exact photograph ID from the survey index / eight-digit heritage register ID for the surviving building / original tailrace tunnel length in feet.",
    "hint": "The station generated at about 2.2 kV and stepped up to about 22 kV for long-distance transmission. Look for the Historic American Buildings Survey photo collection and its separate caption index."
  }
];
