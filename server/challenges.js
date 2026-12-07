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
    "question": "Submit the four letters you read as eesa{XXXX}.",
    "diagrams": [
      {
        "title": "A · Balanced Wheatstone bridge",
        "instruction": "At balance, L and R have equal voltage. Find Rx in ohms.",
        "alt": "A balanced bridge with 2 kΩ and 1 kΩ in the left arm, 77086 Ω and unknown Rx in the right arm; a zero-reading galvanometer joins the midpoints.",
        "src": "/api/cases/03/diagrams/a"
      },
      {
        "title": "B · Resistor calibration",
        "instruction": "Read the nominal resistance. The measured resistance is 2 Ω above nominal. Report the measured value in ohms. The final brown band is the standard tolerance band.",
        "alt": "Five resistor bands from left to right: orange, white, orange, red, brown.",
        "src": "/api/cases/03/diagrams/b"
      },
      {
        "title": "C · Series RLC resonance",
        "instruction": "Find the ideal resonant frequency in Hz. Take its ceiling, the smallest integer at least as large.",
        "alt": "An AC source, 22 Ω resistor, 1 mH inductor and 16.3991754 nF capacitor form a series loop.",
        "src": "/api/cases/03/diagrams/c"
      },
      {
        "title": "D · Low-pass corner",
        "instruction": "Find the −3 dB corner frequency in Hz and round to the nearest integer.",
        "alt": "Vin connects through 1000 Ω to an unloaded Vout. A 5.89157263 nF capacitor joins Vout to ground.",
        "src": "/api/cases/03/diagrams/d"
      },
      {
        "title": "E · Precision current",
        "instruction": "Find the resistor current in amperes, rounded to five decimal places. Multiply that rounded value by 100000 to obtain the row word.",
        "alt": "A 7.9074 V ideal DC source feeds a single 30 Ω resistor.",
        "src": "/api/cases/03/diagrams/e"
      }
    ]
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
    "question": "Read the three recorded values as ASCII and submit eesa{XXX}.",
    "diagrams": [
      {
        "title": "A · Serial-in parallel-out register",
        "instruction": "On each rising edge, shift Q right, discard bit 0 and insert the serial input at bit 7. Apply the four inputs shown in order. Record Q immediately after the fourth edge as A.",
        "alt": "An 8-bit register initially contains 10100110, with Q7 on the left. Serial inputs 0, 1, 1, 0 enter Q7 on four rising edges.",
        "src": "/api/cases/05/diagrams/a"
      },
      {
        "title": "B · Mask and load",
        "instruction": "Compute A AND 11110111 bit by bit. Hold A for two further clock edges with serial shifting disabled. On the next edge, parallel-load the AND result. Record Q as B, with no further shifts.",
        "alt": "The 8-bit value A and mask 11110111 feed a bank of AND gates; its 8-bit output is parallel-loaded into a register after a two-edge hold.",
        "src": "/api/cases/05/diagrams/b"
      },
      {
        "title": "C · MOD-256 up counter",
        "instruction": "Load a separate counter with A, not B. Increment it on each of nine rising edges, wrapping 255 to 0. Record the final value as C.",
        "alt": "A modulo-256 up counter is loaded from A and receives nine rising clock edges before C is read.",
        "src": "/api/cases/05/diagrams/c"
      }
    ]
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
