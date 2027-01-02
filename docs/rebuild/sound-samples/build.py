import subprocess,glob,json,os,re
R="/home/user/Box-Fort-Banditz/rebuild/src/sfx/"
def g(p):
    m=sorted(glob.glob("dl/"+p,recursive=True)); assert m,p; return m[0]
Y=lambda n:g(f"male-gruntyelling-sounds/**/yelling sounds/{n}.wav")
C=lambda n:g(f"33-metal*/**/*Marker #{n}.wav")
S1=lambda n:g(f"100-cc0-sfx/**/{n}.ogg")
M=lambda n:g(f"100-cc0-metal*/**/{n}.ogg")
J=lambda n:g(f"85-short*/**/jingles_{n}.ogg")
SQ=lambda n:g(f"squeak-toy-sounds/**/*squeak{n}.wav")
GAS=g("gastric-distress/*.wav"); SIR=g("sirens*/*.mp3"); ENG=g("engine-sounds2/engine_sound.mp3"); CR=g("cricket-sounds/*.wav")
CAR=lambda n:g(f"car-sound-effects*/**/{n}.ogg")
# layer: (file, start, end or None, speed-and-pitch, volume dB, delay s, extra filter)
def L(f,a=0,b=None,r=1,v=0,d=0,x=""): return (f,a,b,r,v,d,x)
SETS={
"bonk":("Bonk","Head meets wall",[
 ("Frying pan",[L(C(5),r=1.25),L(M("wood_hit_03"),r=.9,v=2)]),
 ("Coconut",[L(M("wood_hit_07"),r=1.5),L(M("wood_hit_02"),r=1.9,v=-4,d=.05)]),
 ("Pan and a spring",[L(S1("pot_01"),r=1.1),L(S1("spring_03"),r=1.2,v=-3,d=.06)])]),
"knockdown":("Knock-down","Flat on your back",[
 ("Thud and clatter",[L(R+"heavyLand.ogg",v=2),L(M("metal_falling_02"),v=-5,d=.15)]),
 ("Thud and boing",[L(R+"belly_2.ogg",v=2),L(S1("spring_01"),v=-2,d=.12)]),
 ("Slide whistle and thud",[L(g("slide-whistle-down/*.wav"),r=1.35,v=-3),L(R+"heavyLand.ogg",v=3,d=.85),L(M("wood_falling_01"),v=-4,d=.9)])]),
"fart":("Fart splat","Hit by a car",[
 ("Short and proud",[L(GAS,8.38,8.9)]),
 ("Splat, then fart",[L(g("squish-sounds-effects/squishsplat*"),v=1),L(R+"belly_1.ogg",v=-2),L(GAS,10.34,11.12,d=.28)]),
 ("The long one",[L(GAS,2.24,3.98,r=.95)]),
 ("Squeaky little one",[L(GAS,19.42,19.84,r=1.5)])]),
"duck":("Rubber duck","Picked up, dropped or squeezed",[
 ("Quick squeak",[L(SQ(2))]),("Long wheeze",[L(SQ(3),r=1.1)]),("Squeak-squeak",[L(SQ(5),r=1.1),L(SQ(1),r=1.25,d=.3)])]),
"honk":("Car horn","Get off the road",[
 ("Real horn",[L(CAR("Car_Horn"))]),("Toy-car horn",[L(CAR("Car_Horn"),r=1.45),L(CAR("Car_Horn"),r=1.45,d=.38)]),("Clown horn",[L(g("bicycle-horn/*.wav"))])]),
"siren":("Police siren","They're coming for you",[
 ("Slow wail",[L(SIR,3.5,6.6)]),("Fast yelp",[L(SIR,8.58,11.05)]),("Silly high one",[L(SIR,18.68,21.3,r=1.3)])]),
"forklift":("Forklift","Driving past in Rivet",[
 ("Deep diesel",[L(ENG,4,7,r=1.1)]),("Small engine and rattle",[L(CAR("Car_Engine_Loop"),r=.85),L(M("metal_sheet_03"),v=-12,d=.5),L(M("metal_sheet_05"),v=-12,d=1.5),L(M("metal_sheet_02"),v=-12,d=2.4)]),("Starting up",[L(CAR("Car_Engine_Start_Up"),r=.9)])]),
"cop":("Cop shout","Spotted you",[
 ("Gruff bark",[L(Y("yell7"),r=1.12)]),("Short and sharp",[L(Y("3yell4"),r=1.2)]),("Over a radio",[L(Y("1yell4"),r=1.05,x="highpass=f=500,lowpass=f=2800,acrusher=bits=8:mix=0.35,volume=4dB")]),("\"Hey!\"",[L(g("male-hey/*.mp3"),r=1.12)])]),
"keeper":("Angry shopkeeper","Caught you stealing",[
 ("\"Not so fast!\"",[L(g("not-so-fast/*.ogg"),r=1.1)]),("\"Are you crazy?!\"",[L(g("are-you-crazy/*.ogg"),r=1.12)]),("Wordless rage",[L(Y("2yell11"),r=1.3)]),("\"Gotcha!\"",[L(g("gotcha/*.ogg"),r=1.1)])]),
"pedestrian":("Scared pedestrian","You just punched their mate",[
 ("Shriek",[L(g("girly-scream/*.wav"),r=1.1)]),("Big dramatic aaargh",[L(g("aargh-male-screams/**/aargh5.ogg"),r=1.25)]),("Bean yelp",[L(g("15-vocal*/**/slightscream-10.flac"),r=1.55)]),("Exasperated",[L(g("female-exasperated*/*.ogg"),r=1.15)])]),
"chatter":("Bean chatter","Gibberish as you walk past",[
 (n,[L(g(f"voices-sound-effects-library/mp_Alien_Funny_{i}.mp3"))]) for n,i in (("Chatter A","04"),("Chatter B","13"),("Chatter C","27"),("Chatter D","35"),("Chatter E","44"),("Chatter F","52"))]),
"night":("Night falls","Raiding time",[
 ("Gong and crickets",[L(S1("gong_01"),r=.7),L(CR,3.1,6.1,v=12,d=.5,x="highpass=f=2200")]),
 ("Bell and crickets",[L(S1("bell_03"),r=.55),L(S1("bell_03"),r=.55,d=1.3,v=-3),L(CR,3.1,6.6,v=12,d=.7,x="highpass=f=2200")]),
 ("Sax, lights down",[L(J("SAX07"),r=.8),L(CR,3.1,5.6,v=10,d=.4,x="highpass=f=2200")])]),
"sale":("Big sale","Cashing in at the stall",[
 ("Ka-ching",[L(M("metal_open_01"),.0,.5,r=1.3,v=-4),L(S1("bell_02"),r=1.3,d=.22),L(R+"cash_1.ogg",d=.35,v=-1)]),
 ("Sax and coins",[L(J("SAX10")),L(R+"cash_2.ogg",d=.5,v=-3)]),
 ("Steel drums and coins",[L(J("STEEL10")),L(R+"cash_1.ogg",d=.4,v=-3)])]),
}
out=[]
for k,(name,when,takes) in SETS.items():
    o={"id":k,"name":name,"when":when,"takes":[]}
    for i,(t,ls) in enumerate(takes):
        cmd=["ffmpeg","-y","-v","error"]; fc=[]
        for n,(f,a,b,r,v,d,x) in enumerate(ls):
            cmd+=["-i",f]
            tr=f"atrim=start={a}"+(f":end={b}" if b else "")
            edge="afade=t=in:d=0.008"+(f",areverse,afade=t=in:d=0.04,areverse" if b or a else "")
            # bring every layer to the same peak first, so the dB figures mean something
            pk=subprocess.run(["ffmpeg","-hide_banner","-i",f,"-af",f"{tr},volumedetect","-f","null","-"],capture_output=True,text=True).stderr
            pk=float(re.search(r"max_volume: (-?[\d.]+)",pk).group(1))
            trim="silenceremove=start_periods=1:start_threshold=-38dB,"
            fc.append(f"[{n}:a]{tr},asetpts=PTS-STARTPTS,aresample=44100,aformat=channel_layouts=mono,volume={-6-pk}dB,{trim}{edge},asetrate={int(44100*r)},aresample=44100"+(","+x if x else "")+f",volume={v}dB,adelay={int(d*1000)}[l{n}]")
        fc.append("".join(f"[l{n}]" for n in range(len(ls)))+f"amix=inputs={len(ls)}:normalize=0:duration=longest,areverse,silenceremove=start_periods=1:start_threshold=-50dB,afade=t=in:d=0.03,areverse[m]")
        wav=f"out/{k}_{i+1}.wav"
        subprocess.run(cmd+["-filter_complex",";".join(fc),"-map","[m]","-c:a","pcm_f32le",wav],check=True)
        # even loudness: aim for the same RMS, but never let the peak pass -1.5 dB (soft limit)
        s=subprocess.run(["ffmpeg","-hide_banner","-i",wav,"-af","volumedetect","-f","null","-"],capture_output=True,text=True).stderr
        rms=float(re.search(r"mean_volume: (-?[\d.]+)",s).group(1)); pk=float(re.search(r"max_volume: (-?[\d.]+)",s).group(1))
        gain=min(-17-rms,-1.5-pk+5)
        mp3=wav[:-3]+"mp3"
        subprocess.run(["ffmpeg","-y","-v","error","-i",wav,"-af",f"volume={gain}dB,alimiter=limit=0.84:level=false","-ar","44100","-ac","1","-b:a","96k",mp3],check=True)
        s=subprocess.run(["ffmpeg","-hide_banner","-i",mp3,"-af","volumedetect","-f","null","-"],capture_output=True,text=True).stderr
        dur=float(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",mp3],capture_output=True,text=True).stdout)
        print(f"{k}_{i+1} {t:26s} {dur:.2f}s",re.findall(r"(?:mean|max)_volume: (-?[\d.]+)",s))
        o["takes"].append({"t":t,"f":mp3,"d":round(dur,1),"src":sorted({("the game's Kenney clips" if l[0].startswith(R) else l[0].split("/")[1]) for l in ls})})
    out.append(o)
json.dump(out,open("sets.json","w"))
