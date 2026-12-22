extends Node
# Browser title bass line, 104 BPM. Synthesise short PCM cues once per session.
const BASS = [0,-1,0,12,-1,0,-1,10,7,-1,7,-1,5,-1,3,-1,0,-1,0,12,-1,0,-1,10,12,-1,10,-1,7,5,3,-1]
const RATE = 22050
var sounds := {}
var muted := false
var music := AudioStreamPlayer.new()
var fx := []
var voice := 0

func _ready():
	for key in ["take","cash","win","whoosh","bonk","land","miss","slide","music"]:
		var samples := PackedByteArray()
		var duration := 60.0/104/4*32 if key=="music" else (0.55 if key=="win" else 0.23)
		samples.resize(int(duration*RATE)*2)
		for i in int(duration*RATE):
			var t := float(i)/RATE
			var v := 0.0
			match key:
				"music":
					var beat := t*104*4/60
					var k := int(beat)%32
					var u := fmod(beat,1)*60/104/4
					if BASS[k]>=0:
						var phase := TAU*55*pow(2.0,BASS[k]/12.0)*u
						v = (sin(phase)+0.36*sin(phase*2))*exp(-23*u)
					if k%4==0: v += 0.6*sin(TAU*u*(119-340*u))*exp(-35*u)
					if k%2==0: v += sin(i*37.1+sin(i)*70)*0.17*exp(-62*u)
				"cash","take","win":
					var notes := [523,659,784,1046]
					var note := mini(3,int(t*12))
					v = sin(TAU*t*notes[note]*(0.75 if key=="take" else 1.0))*exp(-7*t)
				"bonk": v = sin(TAU*t*(350-690*t))*exp(-13*t)
				"land","miss": v = sin(TAU*t*115)*exp(-28*t)
				_: v = sin(4200*t+sin(t*119)*11)*sin(PI*t/duration)*0.32
			samples.encode_s16(i*2,int(v*9400))
		var stream := AudioStreamWAV.new()
		stream.format = AudioStreamWAV.FORMAT_16_BITS
		stream.mix_rate = RATE
		stream.data = samples
		sounds[key] = stream
	add_child(music)
	music.stream = sounds.music
	music.stream.loop_mode = AudioStreamWAV.LOOP_FORWARD
	music.stream.loop_end = music.stream.data.size()/2
	music.volume_db = -11
	if DisplayServer.get_name()=="headless": muted = true
	else: music.play()
	for i in 4:
		var channel := AudioStreamPlayer.new()
		add_child(channel)
		fx.append(channel)

func toggle():
	muted = not muted
	music.stream_paused = muted
	if muted:
		for channel in fx: channel.stop()

func cue(key):
	if muted: return
	voice = (voice+1)%fx.size()
	fx[voice].stream = sounds[key]
	fx[voice].play()
