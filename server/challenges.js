export const challenges = [
  {
    title: 'The optical witness', field: 'Optical forensics', level: 'Introductory',
    summary: 'Recover an event marker from a status LED capture.',
    brief: 'A controller log is incomplete, but a photodiode recorded its diagnostic LED. Each pair of samples encodes one bit. Read each byte from its most significant bit.',
    evidence: 'Rising pair LH = 1    Falling pair HL = 0\n\nHL LH HL HL LH LH HL HL\nHL LH HL HL LH LH LH LH\nHL LH HL HL HL LH LH LH',
    question: 'Which three-letter ASCII event marker did the LED transmit?', hint: 'The first byte is 01001100. Convert each byte to an ASCII character.'
  },
  {
    title: 'A frame out of time', field: 'Protocol integrity', level: 'Introductory',
    summary: 'Find the stale command in an authenticated relay log.',
    brief: 'A relay accepts a command only when its tag verifies and its counter exceeds the last accepted counter for that sender. Both senders start at 39. Read the capture in arrival order.',
    evidence: 'Frame   Sender   Counter   Tag\nF1      A        40        valid\nF2      B        40        valid\nF3      A        42        valid\nF4      A        41        valid\nF5      B        41        valid',
    question: 'Which frame must the relay reject? Enter its frame ID.', hint: 'Keep a separate high-water mark for each sender.'
  },
  {
    title: "The hidden trace",
    field: "Circuit forensics",
    level: "Intermediate",
    summary: "Turn five bench measurements into a bitmap and verify its checksum.",
    brief: "A maintenance terminal stores a two-letter hardware label as a 5-row monochrome bitmap. Each of the five test stations below supplies one row, from top to bottom. Assume ideal components. Round each result to the nearest whole unit shown, then write it as a 10-bit unsigned word, most significant bit first. Draw a filled pixel for 1 and leave 0 blank. Read columns 1–5 and 6–10 as separate block letters.",
    evidence: "01   Null bridge  [report Rx in ohms]\n          +Vs\n          ├── 2 kΩ ─── L ─── 1 kΩ ─── GND\n          └── 1954 Ω ── R ─── Rx ───── GND\n      L and R are at the same voltage.\n\n02   Five-band resistor  [report nominal ohms]\n      Green | Green | Yellow | Black | Brown\n\n03   Unloaded RC low-pass  [report cutoff in Hz]\n      Vin ── 1651 Ω ──┬── Vout\n                      └── 100 nF ── GND\n\n04   Resistance network  [report ohms at A–B]\n      A ── 330 Ω ──┬── 640 Ω ──┬── B\n                   └── 640 Ω ──┘\n\n05   Unloaded divider  [report Vout in mV]\n      1.186 V ── 3.3 kΩ ── Vout ── 3.3 kΩ ── GND",
    question: "Submit EESA{LL-HHH}. Replace LL with the two letters and HHH with the bitwise XOR of all five row words, written as three hexadecimal digits.",
    hint: "The bridge has equal divider ratios. Use 1/(2πRC) for the cutoff. The five-band resistor has three significant digits, then a multiplier and a tolerance."
  },
  {
    title: 'The unmarked photograph', field: 'OSINT · Power systems', level: 'Advanced',
    summary: 'Match a cropped archival photograph to the exact survey image of a hydropower site.',
    brief: 'This crop came from a survey of a historic AC generating station. Find the full photograph. Compare the window pattern, roofline and angle of the shot with the other views in the same collection.',
    photo: '/api/cases/04/photo',
    photoAlt: 'Black-and-white crop of a stone industrial building. Three arches and round medallions line the gabled face. A large arched window wraps the view around the right-hand corner, and a lower wing recedes left.',
    question: 'Submit three values separated by slashes: exact photograph ID from the survey index / eight-digit heritage register ID for the surviving building / original tailrace tunnel length in feet.',
    hint: 'The station generated at about 2.2 kV and stepped up to about 22 kV for long-distance transmission. Look for the Historic American Buildings Survey photo collection and its separate caption index.',
  },
  {
    title: "Decoded waves",
    field: "Audio forensics",
    level: "Advanced",
    summary: "Recover a diagnostic code from a recorded sequence of tone bursts.",
    brief: "An equipment recorder captured five short tone bursts from a diagnostic port. Two weak pilot tones remain present throughout the recording. The data tone appears only in bursts. Inspect the audio in the time-frequency domain and recover the five transmitted symbols in order.",
    audio: "/api/cases/05/audio",
    evidence: "Frequency map\nA–Z use indices 0–25, then 0–9 use indices 26–35.\nEach symbol uses f = 600 + 60 × index Hz.\nRead bursts from earliest to latest.",
    question: "Submit EESA{XXXXX}, replacing XXXXX with the five decoded symbols.",
    hint: "Open the WAV in a spectrogram or take an FFT of each burst separately. Subtract 600 Hz from each data peak and divide by 60, rounding to the nearest whole index."
  },
  {
    title: "The register trace",
    field: "Digital logic forensics",
    level: "Advanced",
    summary: "Follow a clocked shift-register trace to reconstruct a controller marker.",
    brief: "A logic analyzer captured an 8-bit shift register with a serial input D. On a rising edge, S shifts Q left and places D in bit 0. I also shifts left and places the complement of D in bit 0. H holds Q and ignores D. Each shift drops bit 7. Each line shows ten rising edges in order, with one mode and one D sample per edge. At the end of each line, the firmware latches Q as an ASCII byte. Q carries over between lines.",
    evidence: "Initial Q = 0xD3\n\nLatch   Modes 1–10    D samples 1–10\n  1     SIHSSISSHS    0010111110\n  2     HSSISSHSSI    0000100101\n  3     SSHIISSHSS    0111111010\n  4     ISHSSHISSS    1001110000\n  5     HISSISSHSS    1110100011",
    question: "Read the five latched bytes as ASCII. Submit the resulting marker as EESA{XXXXX}.",
    hint: "Cross out the D samples at H ticks, invert the D samples at I ticks, and keep the other samples. Each line shifts in exactly eight bits."
  }
];
