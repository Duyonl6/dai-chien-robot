"""Phiếu 12: dựng âm thanh thật cho game.

python -I am_thanh.py <thư mục giải nén 4 gói Kenney> <thư mục assets> <thư mục làm việc>
- Tiếng hiệu ứng: chọn file .ogg CC0 của Kenney (Impact, Sci-fi, RPG, Interface), cắt ngắn file dài, làm mờ đuôi,
  đưa đỉnh về −1 dBFS, ghi vào assets/am-thanh/sfx/<sự kiện>-<n>.mp3 (ffmpeg máy này không có libvorbis; MP3 trình duyệt nào cũng đọc).
- Nhạc nền: tự soạn bằng numpy (pad dây, trống trầm, tiếng kim loại, bass), mỗi bài lặp liền mép, ghi assets/am-thanh/nhac/<cảnh>.mp3.
- assets/am-thanh/am-thanh.json: bảng sự kiện → file, âm lượng, cao độ.
"""
import sys, os, json, subprocess, shutil, wave
import numpy as np

KEN, A, WORK = sys.argv[1:4]
OUT = f'{A}/am-thanh'
os.makedirs(f'{OUT}/sfx', exist_ok=True); os.makedirs(f'{OUT}/nhac', exist_ok=True); os.makedirs(WORK, exist_ok=True)
PACK = {'imp': 'kenney_impact-sounds', 'sci': 'kenney_sci-fi-sounds', 'rpg': 'kenney_rpg-audio', 'ui': 'kenney_interface-sounds'}


def src(pack, name):
    p = f'{KEN}/{PACK[pack]}/Audio/{name}.ogg'
    assert os.path.exists(p), p
    return p


def seq(pack, stem, n, start=0, width=3, sep='_'):
    return [src(pack, f'{stem}{sep}{str(i).zfill(width)}') for i in range(start, start + n)]


# sự kiện: (danh sách file nguồn, âm lượng 0..1, cắt tối đa giây hoặc None, cao độ phát)
SFX = {
    'hit': (seq('imp', 'impactPunch_medium', 5), .8, None, 1),
    'combo': (seq('imp', 'impactPunch_heavy', 5), .9, None, 1),
    'perfect': (seq('imp', 'impactBell_heavy', 3), .55, .7, 1.15),
    'block': (seq('imp', 'impactPlate_medium', 5), .7, None, 1),
    'hurt': (seq('imp', 'impactSoft_heavy', 5), .9, None, .85),
    'kill': (seq('sci', 'explosionCrunch', 5), .7, None, 1),
    'finisher': (seq('sci', 'explosionCrunch', 3, 2), .9, None, .8),
    'dodge': ([src('rpg', f'cloth{i}') for i in range(1, 5)], .7, None, 1.2),
    'dash': (seq('sci', 'thrusterFire', 3), .45, .45, 1.3),
    'pulse': (seq('sci', 'lowFrequency_explosion', 2), .9, 1.3, 1),
    'power': (seq('imp', 'impactPlate_heavy', 5), 1, None, .85),
    'shieldBlock': (seq('sci', 'impactMetal', 5), .7, None, 1),
    'shieldBreak': (seq('imp', 'impactGlass_heavy', 5), .75, None, .9),
    'lock': ([src('ui', f'switch_00{i}') for i in (1, 2, 3)], .6, None, .9),
    'deflect': (seq('sci', 'laserSmall', 5), .6, None, 1),
    'armorBlock': (seq('imp', 'impactMetal_heavy', 5), .8, None, .9),
    'plateBreak': (seq('imp', 'impactTin_medium', 5), .8, None, .8),
    'armorBroken': (seq('sci', 'explosionCrunch', 2, 3), 1, None, .7),
    'bossPhase': (seq('sci', 'lowFrequency_explosion', 2), 1, 1.6, .85),
    'bossLand': (seq('imp', 'impactMining', 5), 1, None, .7),
    'overheat': (seq('sci', 'computerNoise', 2), .4, .8, 1),
    'coreOpen': (seq('sci', 'forceField', 5), .6, None, .9),
    'coreClose': (seq('sci', 'doorClose', 3), .7, .9, 1),
    'coreBlock': (seq('imp', 'impactPlate_light', 5), .7, None, 1),
    'pierce': (seq('sci', 'laserLarge', 5), .7, None, 1),
    'jamAim': ([src('ui', f'glitch_00{i}') for i in (1, 2, 3, 4)], .5, None, 1),
    'jamDeflect': (seq('sci', 'laserRetro', 5), .6, None, 1),
    'lampOff': ([src('ui', f'switch_00{i}') for i in (4, 5, 6)], .6, None, .8),
    'overload': (seq('sci', 'forceField', 3, 2), .8, None, 1.3),
    'linkBlock': ([src('ui', f'error_00{i}') for i in (1, 2, 3)], .5, None, 1),
    'linked': ([src('ui', f'confirmation_00{i}') for i in (1, 2)], .55, None, .9),
    'commanderIntro': (seq('sci', 'spaceEngineLow', 2), .8, 1.8, .8),
    'ui-click': ([src('ui', f'click_00{i}') for i in (1, 2, 3)], .5, None, 1),
    'ui-hover': ([src('ui', f'tick_00{i}') for i in (1, 2, 4)], .3, None, 1),
    'footstep': (seq('imp', 'footstep_concrete', 5), .35, None, .7),
}


def ff(*args):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *args], check=True)


def peak_db(path):
    r = subprocess.run(['ffmpeg', '-v', 'info', '-i', path, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True)
    for line in r.stderr.splitlines():
        if 'max_volume' in line:
            return float(line.split('max_volume:')[1].split('dB')[0])
    return 0.0


manifest = {'sfx': {}, 'music': {}, 'source': 'Tiếng hiệu ứng: Kenney (kenney.nl), CC0. Nhạc nền: tự soạn bằng mã (am_thanh.py), dùng tự do.'}
origin = []
for ev, (files, vol, cut, rate) in SFX.items():
    outs = []
    for i, f in enumerate(files):
        o = f'{OUT}/sfx/{ev}-{i}.mp3'
        tmp = f'{WORK}/{ev}-{i}.wav'
        af = []
        if cut:
            fade = min(.25, cut * .4)
            af.append(f'atrim=0:{cut},afade=t=out:st={cut - fade:.3f}:d={fade:.3f}')
        ff('-i', f, *(['-af', ','.join(af)] if af else []), '-ac', '1', '-ar', '44100', tmp)
        gain = -1.0 - peak_db(tmp)
        ff('-i', tmp, '-af', f'volume={gain:.2f}dB', '-c:a', 'libmp3lame', '-b:a', '96k', o)
        outs.append(f'sfx/{ev}-{i}.mp3')
        origin.append(f'sfx/{ev}-{i}.mp3  ←  {os.path.relpath(f, KEN)}')
    manifest['sfx'][ev] = {'files': outs, 'volume': vol, 'rate': rate}

for pack in PACK.values():
    shutil.copy(f'{KEN}/{pack}/License.txt', f'{OUT}/GIAY-PHEP-{pack}.txt')

# ------------------------------- Nhạc nền tự soạn -------------------------------
SR = 44100
rng = np.random.default_rng(12)
NOTE = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11}


def hz(name, octave):
    return 440 * 2 ** ((NOTE[name] + 12 * (octave + 1) - 69) / 12)


def lowpass(x, cutoff, poles=2):
    """Lọc thông thấp một cực (lặp `poles` lần) qua FFT: đáp ứng H = (1-a)/(1-a·e^{-jω}), đệm 1 giây chống vòng."""
    a = np.exp(-2 * np.pi * cutoff / SR)
    n = len(x) + SR
    w = 2 * np.pi * np.fft.rfftfreq(n)
    H = ((1 - a) / (1 - a * np.exp(-1j * w))) ** poles
    return np.fft.irfft(np.fft.rfft(x, n) * H, n)[:len(x)]


def saw(f, n, phase=0.0):
    t = np.arange(n) / SR
    return 2 * ((t * f + phase) % 1) - 1


def env(n, a, r, hold=None):
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    if na: e[:na] = np.linspace(0, 1, na)
    if nr: e[-nr:] *= np.linspace(1, 0, nr)
    return e


def pad(freqs, dur, cutoff=900, detune=.006, level=.12):
    n = int(dur * SR)
    L = np.zeros(n); R = np.zeros(n)
    for f in freqs:
        for d, side in ((1 - detune, 0), (1 + detune, 1), (1.0, 2)):
            v = saw(f * d, n, rng.random())
            if side == 0: L += v
            elif side == 1: R += v
            else: L += v * .7; R += v * .7
    filt = lambda x: lowpass(x, cutoff, 2)
    e = env(n, min(1.2, dur * .3), min(1.5, dur * .35))
    return np.stack([filt(L), filt(R)]) * e * level / len(freqs)


def drum(dur=.9, f0=120, f1=48, level=.9, noise=.25):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 18)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4.2)
    hit = lowpass(rng.standard_normal(n) * np.exp(-t * 40), 1800, 1) * noise
    x = (body + hit) * level
    return np.stack([x, x])


def metal(dur=1.2, base=420, level=.25):
    n = int(dur * SR); t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * base * r * t + rng.random() * 6) * np.exp(-t * (3 + 2 * r)) / (1 + i)
            for i, r in enumerate((1, 2.76, 5.4, 8.93, 13.3)))
    x += rng.standard_normal(n) * np.exp(-t * 60) * .3
    return np.stack([x * .9, x]) * level


def pluck(f, dur=1.6, level=.18):
    n = int(dur * SR); t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * h * t) * np.exp(-t * (2.2 + h * 1.6)) / h for h in (1, 2, 3, 4))
    return np.stack([x, x]) * level


def snare(dur=.35, level=.18):
    n = int(dur * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n) * np.exp(-t * 18)
    x = x - lowpass(x, 700, 1)
    return np.stack([x, x]) * level


def bass(f, dur, cutoff=420, level=.22):
    n = int(dur * SR)
    x = saw(f, n) * .7 + np.sin(2 * np.pi * f * np.arange(n) / SR) * .6
    x = lowpass(x, cutoff, 2) * env(n, .005, min(.08, dur * .3))
    return np.stack([x, x]) * level


def brass(freqs, dur, level=.16):
    n = int(dur * SR); t = np.arange(n) / SR
    x = sum(saw(f, n) + saw(f * 1.004, n) for f in freqs)
    bright, dark = lowpass(x, 3000, 1), lowpass(x, 600, 2)
    y = dark + (bright - dark) * np.exp(-t * 5)          # tiếng kèn: mở sáng rồi tối dần
    return np.stack([y, y]) * env(n, .02, .25) * level / len(freqs)


def place(buf, clip, at):
    i = int(at * SR)
    j = min(buf.shape[1], i + clip.shape[1])
    if i < buf.shape[1]:
        buf[:, i:j] += clip[:, :j - i]


def reverb(x, mix=.22):
    out = x.copy()
    for ch in range(2):
        wet = np.zeros(x.shape[1])
        for d, g in ((1557, .78), (1617, .76), (1491, .77), (1422, .74)):
            d += ch * 23
            y = np.zeros(x.shape[1] + d)
            src_ = x[ch]
            for k in range(0, x.shape[1], d):
                seg = src_[k:k + d] + g * y[k:k + d][:len(src_[k:k + d])]
                y[k + d:k + d + len(seg)] = seg
            wet += y[d:d + x.shape[1]]
        out[ch] = x[ch] + lowpass(wet, 3500, 1) * mix / 4
    return out


def song(name, bpm, bars, build):
    beat = 60 / bpm
    length = bars * 4 * beat
    tail = 4.0
    buf = np.zeros((2, int((length + tail) * SR)))
    build(buf, beat)
    buf = reverb(buf)
    # lặp liền mép: cộng đuôi vang vào đầu bài
    n = int(length * SR)
    loop = buf[:, :n].copy(); loop[:, :buf.shape[1] - n] += buf[:, n:]
    loop /= max(1e-6, np.abs(loop).max()) / .89
    wav_path = f'{WORK}/{name}.wav'
    with wave.open(wav_path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((loop.T * 32767).astype('<i2').tobytes())
    ff('-i', wav_path, '-af', 'loudnorm=I=-20:TP=-2:LRA=9', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '128k', f'{OUT}/nhac/{name}.mp3')
    manifest['music'][name] = {'file': f'nhac/{name}.mp3', 'seconds': round(length, 2), 'bpm': bpm}
    print(name, round(length, 1), 'giây')


CH = lambda *names: [hz(n, o) for n, o in names]


def title_song(buf, beat):
    prog = [CH(('D', 3), ('F', 3), ('A', 3)), CH(('A#', 2), ('D', 3), ('F', 3)), CH(('F', 2), ('A', 2), ('C', 3)), CH(('C', 3), ('E', 3), ('G', 3))]
    for bar in range(16):
        t = bar * 4 * beat
        if bar % 2 == 0: place(buf, pad(prog[(bar // 2) % 4], 8 * beat + 1.6, 700, level=.16), t)
        place(buf, drum(1.2, 90, 40, .55), t)
        if bar % 4 == 3: place(buf, drum(1.0, 100, 44, .4), t + 3 * beat)
        if bar % 4 == 0: place(buf, metal(2.4, 880, .07), t + 2 * beat)


def man1_song(buf, beat):
    roots = [('A', 1), ('F', 1), ('G', 1), ('E', 1)]
    chords = [CH(('A', 2), ('C', 3), ('E', 3)), CH(('F', 2), ('A', 2), ('C', 3)), CH(('G', 2), ('B', 2), ('D', 3)), CH(('E', 2), ('G#', 2), ('B', 2))]
    for bar in range(16):
        t = bar * 4 * beat; k = (bar // 2) % 4
        if bar % 2 == 0: place(buf, pad(chords[k], 8 * beat + 1.6, 650, level=.11), t)
        for b, lv in ((0, .8), (1.5, .45), (2, .6), (3.5, .4)):
            place(buf, drum(.8, 120, 50, lv), t + b * beat)
        for s in (1, 3): place(buf, snare(.3, .11), t + s * beat)
        f = hz(*roots[k]) * 2
        for e in range(8):
            place(buf, bass(f * (1.5 if e == 6 else 1), beat * .45, 380, .17), t + e * beat / 2)


def man2_song(buf, beat):
    roots = [('E', 1), ('C', 1), ('D', 1), ('B', 0)]
    chords = [CH(('E', 2), ('G', 2), ('B', 2)), CH(('C', 2), ('E', 2), ('G', 2)), CH(('D', 2), ('F#', 2), ('A', 2)), CH(('B', 1), ('D#', 2), ('F#', 2))]
    for bar in range(16):
        t = bar * 4 * beat; k = (bar // 2) % 4
        if bar % 2 == 0: place(buf, pad(chords[k], 8 * beat + 1.6, 520, level=.1), t)
        for b in range(4):
            place(buf, drum(.6, 110, 46, .6 if b % 2 == 0 else .38), t + b * beat)
            place(buf, metal(.5, 310 + 40 * (b % 2), .07), t + (b + .5) * beat)
        f = hz(*roots[k]) * 2
        for s in range(16):
            place(buf, bass(f, beat * .2, 300 + 500 * (s % 4 == 0), .14), t + s * beat / 4)
        if bar % 4 == 2: place(buf, metal(1.8, 196, .12), t)


def man3_song(buf, beat):
    roots = [('D', 1), ('A#', 0), ('C', 1), ('A', 0)]
    chords = [CH(('D', 3), ('F', 3), ('A', 3)), CH(('A#', 2), ('D', 3), ('F', 3)), CH(('C', 3), ('E', 3), ('G', 3)), CH(('A', 2), ('C#', 3), ('E', 3))]
    for bar in range(16):
        t = bar * 4 * beat; k = (bar // 2) % 4
        if bar % 2 == 0:
            place(buf, pad(chords[k], 8 * beat + 1.6, 800, level=.09), t)
            place(buf, brass(chords[k], 1.4 * beat, .2), t)
            place(buf, brass(chords[k], .9 * beat, .14), t + 2.5 * beat)
        for b in range(4): place(buf, drum(.5, 130, 52, .75), t + b * beat)
        for s in (1, 3): place(buf, snare(.3, .17), t + s * beat)
        if bar % 2 == 1:
            for s in (3.25, 3.5, 3.75): place(buf, drum(.3, 180, 90, .35), t + s * beat)
        f = hz(*roots[k]) * 2
        for e in range(8): place(buf, bass(f, beat * .42, 460, .17), t + e * beat / 2)


def ket_song(buf, beat):
    prog = [CH(('D', 3), ('F', 3), ('A', 3)), CH(('A#', 2), ('D', 3), ('F', 3)), CH(('F', 2), ('A', 2), ('C', 3)), CH(('C', 3), ('E', 3), ('G', 3))]
    melody = [('A', 4), ('F', 4), ('D', 4), ('E', 4), ('F', 4), ('D', 4), ('C', 4), ('A', 3), ('C', 4), ('F', 4), ('E', 4), ('C', 4)]
    for bar in range(12):
        t = bar * 4 * beat
        if bar % 2 == 0: place(buf, pad(prog[(bar // 2) % 4], 8 * beat + 1.6, 600, level=.14), t)
        place(buf, pluck(hz(*melody[bar]), 3.2, .12), t)
        place(buf, pluck(hz(*melody[(bar + 5) % 12]) / 2, 2.6, .08), t + 2 * beat)


song('cho', 66, 16, title_song)
song('man1', 92, 16, man1_song)
song('man2', 100, 16, man2_song)
song('man3', 124, 16, man3_song)
song('ket', 60, 12, ket_song)

json.dump(manifest, open(f'{OUT}/am-thanh.json', 'w'), ensure_ascii=False, indent=1)
open(f'{OUT}/NGUON.txt', 'w').write(manifest['source'] + '\n\n' + '\n'.join(origin) + '\n')
print('xong', len(manifest['sfx']), 'sự kiện,', sum(len(v['files']) for v in manifest['sfx'].values()), 'file hiệu ứng')
