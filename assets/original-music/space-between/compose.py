"""Original Independent Partnership score, generated solely from these authored note events.
Render: python compose.py (NumPy, SciPy, FFmpeg). Outputs a playable MP3 and MIDI.
No samples, recordings, model services, or external music are used.
"""
import json, math, struct, subprocess, tempfile
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io import wavfile
P=Path(__file__).resolve().parent
SR=32000; BPM=64; BEAT=60/BPM; BARS=64; SEC=BARS*4*BEAT
rng=np.random.default_rng(892601)
tracks={k:[] for k in ('lead','sub','cello','strings','pad','kick','rim','double')}
def add(k,start,dur,n,v): tracks[k].append((start,dur,n,v))
# Original harmonic and melodic material: Dm(add9), Bbmaj7, Gm6, Asus4.
chords=[(38,57,62,65,69,76),(34,53,62,65,69,74),(43,55,58,62,64,67),(45,57,62,64,69,70),
        (38,57,62,65,69,76),(36,55,60,64,67,74),(34,53,57,62,65,72),(45,57,60,64,67,70)]
# Phrases are composed independently, with actual rests and intentional irregular rhythm.
motifs=[[(.25,1.5,69),(2.25,.55,64),(3.0,.65,65)],[(.5,1.7,62),(2.75,.8,57)],
        [(0,1,67),(1.5,.75,65),(2.75,1.15,70)],[(.5,2.2,64)],
        [(0.25,1.0,74),(1.75,.9,72),(3,.65,69)],[(0,1.65,67),(2.5,1,65)],
        [(0.5,.8,65),(1.75,1.2,69),(3,.65,62)],[(.25,2.1,64)]]
for bar in range(BARS):
    start=bar*4; c=chords[(bar//2)%len(chords)]
    section=0 if bar<12 else 1 if bar<28 else 2 if bar<44 else 3 if bar<56 else 4
    if bar<12: c=chords[0] if bar<8 else chords[1]
    if section==4: c=chords[0] if bar>=60 else chords[5]
    if bar<56:
        if bar%2==0: add('sub',start,7.7,c[0]-12,40 if section==0 else 62 if section<3 else 82)
        if section>=1:
            for n in c[1:4]: add('cello',start+.05,3.86,n,37+section*9)
            if bar%2==0:
                for n in c[3:]: add('pad',start+.08,7.8,n,32+section*6)
        if section>=2:
            if bar%2==0: add('kick',start,.7,36,65 if section==2 else 91)
            if bar%2==1: add('rim',start+2,.5,37,47 if section==2 else 61)
            if section==3 or bar%4==2:
                add('strings',start+.25,3.45,c[-1],44+section*9)
                if section==3: add('strings',start+1,2.7,c[-2]+12,49)
    # irregular phrases, air on alternating measures in the opening and ending
    if (section in [0,4] and bar%2==1) or (section==2 and bar%8==7): continue
    for off,d,n in motifs[(bar+(bar//8))%8]:
        if section==4: n-=12
        if section==3 and bar%4==2: n+=12
        vel=61+section*6+(bar%3)*3
        add('lead',start+off,d,n,vel)
        if section==3: add('double',start+off+.06,d*.92,n-12,vel-26)

def freq(n): return 440*2**((n-69)/12)
def env(t,d,attack=.10,release=.20):
    return np.minimum(1,t/attack)*np.minimum(1,np.maximum(0,d-t)/release)
def voice(k,n,d):
    t=np.arange(round(SR*d),dtype=np.float32)/SR
    w=2*np.pi*freq(n)*t
    if k=='kick':
        return np.sin(2*np.pi*(48*t+45*(1-np.exp(-t*17))/17))*np.exp(-t*10)*np.minimum(t*.0+1,t/.009)
    if k=='rim':
        noise=signal.sosfilt(signal.butter(2,[750,2900],fs=SR,btype='bandpass',output='sos'),rng.normal(0,1,len(t)))
        return (noise*.55+np.sin(2*np.pi*190*t)*.25)*np.exp(-t*13)*np.minimum(1,t/.004)
    if k=='sub': return np.sin(w)*env(t,d,.7,.65)
    if k in ('cello','strings','pad'):
        vibr=.035*np.sin(2*np.pi*4.1*t)
        a=np.sin(w+vibr)+.28*np.sin(2*w+vibr)+.095*np.sin(3*w)+.04*np.sin(4*w)
        a+=.18*np.sin(w*1.003+.9)
        return a*env(t,d,.9 if k!='pad' else 1.55,.65 if k!='pad' else 1.3)*(.55+.45*np.sin(np.pi*t/d))
    # Singing-like solo instrument (not a generated or cloned human voice).
    vib=.22*np.sin(2*np.pi*5.0*t)*np.minimum(t/.45,1)
    a=(np.sin(w+vib)+.34*np.sin(2*w+vib*.6)+.16*np.sin(3*w)+.055*np.sin(5*w))
    return a*env(t,d,.14,.24)*(.8+.2*np.sin(np.pi*t/d))
mix=np.zeros((round(SEC*SR),2),np.float32)
gains={'lead':.14,'sub':.13,'cello':.038,'strings':.039,'pad':.015,'kick':.14,'rim':.09,'double':.045}
pan={'lead':0,'sub':0,'cello':-.25,'strings':.45,'pad':-.5,'kick':0,'rim':.2,'double':-.3}
def insert(y,start,g,p):
    s=round(start*SR); m=min(len(y),len(mix)-s)
    if m<=0:return
    mix[s:s+m,0]+=y[:m]*g*math.sqrt((1-p)/2)
    mix[s:s+m,1]+=y[:m]*g*math.sqrt((1+p)/2)
for k,notes in tracks.items():
    for beat,d,n,v in notes:
        y=voice(k,n,d*BEAT); time=beat*BEAT
        # Timing remains exact for percussion; melodic rubato is in authored offsets.
        p=pan[k]
        insert(y,time,gains[k]*v/100,p)
        if k in ('lead','double','strings','rim'):
            for delay,amt,side in [(0.19,.12,-.65),(.38,.10,.65),(.703125,.16,-.5),(1.40625,.09,.6),(2.109375,.045,-.3)]:
                insert(y,time+delay,gains[k]*v/100*amt,side)
# Generated low-passed room grain, with a deliberate slow fade and dark space.
for ch in range(2):
    noise=signal.sosfilt(signal.butter(2,1400,fs=SR,output='sos'),rng.normal(0,.004,len(mix)))
    mix[:,ch]+=noise
mix[:SR]*=np.linspace(0,1,SR)[:,None]
mix[-SR*4:]*=np.linspace(1,0,SR*4)[:,None]
# DAW-neutral audition chain. No claim of plugin-equivalent emulation.
raw=P/'raw-preview.wav'
wavfile.write(raw,SR,(np.clip(mix,-1,1)*32767).astype(np.int16))
chain='highpass=f=27,equalizer=f=310:t=q:w=1:g=-1.5,acompressor=threshold=0.14:ratio=2:attack=20:release=180, bass=g=1:f=70,treble=g=-1.5:f=10500,alimiter=limit=0.86:level=0'
out=P/'space-between.mp3'
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(raw),'-af',chain+',loudnorm=I=-13:TP=-1.5:LRA=9','-ar','44100','-c:a','libmp3lame','-b:a','160k','-metadata','title=The Space Between','-metadata','artist=Loptr Lab | Independent Partnership (AI-assisted original demo)',str(out)],check=True)
raw.unlink()
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-ss','104.0625','-i',str(out),'-t','30','-c:a','libmp3lame','-b:a','128k',str(P/'practice-excerpt.mp3')],check=True)
def vlq(n):
    b=[n&127]; n>>=7
    while n:b.insert(0,(n&127)|128);n>>=7
    return bytes(b)
def chunk(data): return b'MTrk'+struct.pack('>I',len(data))+data
tempo=round(60000000/BPM); header=b'MThd'+struct.pack('>IHHH',6,1,len(tracks)+1,480)
meta=bytes([0,255,81,3])+tempo.to_bytes(3,'big')+bytes([0,255,88,4,4,2,24,8,0,255,47,0])
midi=header+chunk(meta)
gm={'lead':(0,71),'sub':(1,38),'cello':(2,42),'strings':(3,48),'pad':(4,89),'kick':(9,0),'rim':(9,0),'double':(5,71)}
for k,notes in tracks.items():
    chan,prog=gm[k]; name=k.encode(); data=b'\x00\xff\x03'+vlq(len(name))+name
    if chan!=9: data+=bytes([0,0xc0+chan,prog])
    ev=[]
    for beat,d,n,v in notes:
        ev.extend([(round(beat*480),1,n,v),(round((beat+d)*480),0,n,0)])
    prev=0
    for tick,on,n,v in sorted(ev,key=lambda x:(x[0],x[1])):
        data+=vlq(tick-prev)+bytes([(0x90 if on else 0x80)+chan,n,v]);prev=tick
    data+=vlq(BARS*4*480-prev)+b'\xff\x2f\x00'
    midi+=chunk(data)
(P/'space-between.mid').write_bytes(midi)
# A 30-second, every-two-beats rhythmic phrase over the 28th-bar build.
start=28*4*BEAT-BEAT; cues=[round(BEAT+i*2*BEAT,6) for i in range(16)]
(P/'chart.json').write_text(json.dumps({'version':1,'title':'The Space Between','bpm':BPM,'sourceStart':start,'excerptStart':0,'duration':30,'cues':cues,'windowSeconds':.30,'source':'space-between.mid; authored score grid, not transcription'},indent=2)+'\n')
# Serialize the editable arrangement. This is the actual event source for the MIDI.
(P/'score.json').write_text(json.dumps({'title':'The Space Between','bpm':BPM,'meter':'4/4','bars':BARS,'units':'beats; MIDI pitch; velocity','tracks':tracks},indent=2)+'\n')
print('Rendered',out, 'seconds',SEC, 'events',sum(map(len,tracks.values())))
