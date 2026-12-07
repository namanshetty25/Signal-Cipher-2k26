const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const sampleRate = 16000;
const burstLength = Math.round(.26 * sampleRate);
const gapLength = Math.round(.14 * sampleRate);
const rampLength = Math.round(.012 * sampleRate);

export function createToneCapture(message) {
  const frequencies = [...message].map(symbol => 600 + 60 * alphabet.indexOf(symbol));
  const stride = burstLength + gapLength;
  const sampleCount = frequencies.length * stride + gapLength;
  const pcmBytes = sampleCount * 2;
  const wav = Buffer.alloc(44 + pcmBytes);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); // PCM
  wav.writeUInt16LE(1, 22); // Mono
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(pcmBytes, 40);

  for (let i = 0; i < sampleCount; i++) {
    const time = i / sampleRate;
    const offset = i - gapLength;
    const burst = Math.floor(offset / stride);
    const sample = offset % stride;
    let signal = .065 * Math.sin(2 * Math.PI * 430 * time) + .04 * Math.sin(2 * Math.PI * 3150 * time);
    if (burst >= 0 && burst < frequencies.length && sample < burstLength) {
      const fade = Math.min(1, sample / rampLength, (burstLength - 1 - sample) / rampLength);
      signal += .68 * fade * Math.sin(2 * Math.PI * frequencies[burst] * time);
    }
    wav.writeInt16LE(Math.round(signal * 32767), 44 + 2 * i);
  }
  return wav;
}
