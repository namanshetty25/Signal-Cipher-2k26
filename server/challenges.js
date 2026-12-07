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
    title: 'The phantom load', field: 'Metering forensics', level: 'Intermediate',
    summary: 'Reconcile a smart-meter export with a physical pulse count.',
    brief: 'An independent optical counter watched a meter for three intervals. The meter emits 1,000 pulses per kWh. Flag an export row only if its energy differs from the pulse-derived energy by more than 2%.',
    evidence: 'Interval   Pulses   Exported energy\nA          250      0.251 kWh\nB          320      0.352 kWh\nC          400      0.398 kWh',
    question: 'By what percentage does the flagged row exceed the pulse-derived energy? Enter the number only.', hint: 'Use the independent measurement as the denominator.'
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
    title: 'Borrowed frequency', field: 'Spectrum analysis', level: 'Advanced',
    summary: 'Use two sampling clocks to verify a disputed spectrum peak.',
    brief: 'A monitoring log labels a tone as 300 Hz. Two independent recorders sampled the same steady sinusoid without anti-alias filters. A calibrated analog instrument bounds the true frequency between 600 and 1,600 Hz.',
    evidence: 'Recorder   Sample rate   Observed baseband peak\nA          1000 Hz       300 Hz\nB          1200 Hz       100 Hz',
    question: 'What was the true tone frequency in Hz? Enter the number only.', hint: 'For each recorder, measure the distance from a candidate tone to the nearest multiple of its sample rate.'
  },
  {
    title: 'The rollback ledger', field: 'Embedded trust', level: 'Advanced',
    summary: 'Trace a controller’s trust decisions across two power cycles.',
    brief: 'A controller boots the highest-version available image with a valid signature and a version at least equal to its persistent floor. A passing self-test raises the floor to the running version. A failed test leaves the floor unchanged and removes that image before the next boot.',
    evidence: 'Starting floor   12\nBoot 1 images    v12 valid   v15 valid   v17 invalid\nv15 self-test    FAIL\nBoot 2 adds      v11 valid   v14 valid\nBoot 2 self-test PASS',
    question: 'After boot 2, what is the lowest signed version the controller may boot? Enter the version number.', hint: 'Track the floor separately from the version selected on each boot.'
  }
];
