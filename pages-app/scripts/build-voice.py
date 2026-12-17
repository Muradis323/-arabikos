"""Optional asset rebuild with piper-tts 1.9.2, NumPy and ffmpeg.

Pass the path to ar_JO-kareem-medium.onnx with its adjacent .onnx.json.
The transcription column contains phonemes for this specific voice. Keep
vowel endings and shadda in the text key, even when translations coincide.
"""
import csv
import hashlib
import json
from itertools import batched, groupby
from pathlib import Path
import subprocess
import sys

import numpy as np
from piper_tts import PiperVoice, SynthesisConfig

root = Path(__file__).resolve().parents[1]
voice = PiperVoice.load(sys.argv[1])
voice.use_tashkeel = False


def render(ipa, sentence):
    ids = voice.phonemes_to_ids(list(ipa) + ['.'])
    config = SynthesisConfig(length_scale=1.14 if sentence else 1.22,
                             noise_scale=0.37, noise_w_scale=0.19)
    samples = voice.phoneme_ids_to_audio(ids, config)
    samples /= np.max(np.abs(samples))
    voiced = np.where(np.abs(samples) > 0.008)[0]
    samples = samples[max(0, voiced[0] - 1200):voiced[-1] + 2400]
    samples = np.pad(samples, (900, 1400))
    samples *= min(.84, .125 / np.sqrt(np.mean(samples**2)))
    return subprocess.run([
        'ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', '22050', '-ac', '1',
        '-i', '-', '-codec:a', 'libmp3lame', '-b:a', '64k', '-f', 'mp3', '-'
    ], input=samples.astype('float32').tobytes(), check=True, stdout=subprocess.PIPE).stdout


entries = {}
with (root / 'content/pronunciations.tsv').open(encoding='utf-8') as f:
    for group, items in groupby(csv.reader(f, delimiter='\t'), lambda row: row[0]):
        for batch in batched(items, 16 if group == 'sentences' else 28):
            pack = bytearray()
            spans = []
            for _, text, ipa in batch:
                clip = render(ipa, group == 'sentences')
                spans.append((text, len(pack), len(clip)))
                pack.extend(clip)
            filename = 'ar-' + hashlib.sha256(pack).hexdigest()[:12] + '.bin'
            (root / 'assets' / filename).write_bytes(pack)
            for text, offset, size in spans:
                entries[text] = [filename, offset, size]

with (root / 'lib/voice-index.ts').open('w', encoding='utf-8') as f:
    f.write('// Arabic MP3 ranges. Offsets and lengths are in bytes.\n')
    f.write('export const voiceIndex=new Map<string,[string,number,number]>([\n')
    for text, entry in entries.items():
        f.write(' ' + json.dumps([text, entry], ensure_ascii=False) + ',\n')
    f.write(']);\n')
