extends CanvasLayer
const FACE = preload("res://assets/bungee.ttf")
const BLACK = Color("191527")
const CREAM = Color("fff1d2")
const GOLD = Color("ffca38")
var menu := Control.new()
var hud := Control.new()
var play := Button.new()
var exit := Button.new()
var stats: Label
var energy := ColorRect.new()
var elapsed := 0.0
var frames := 0

func rect(parent,pos,size,color):
	var r := ColorRect.new()
	r.color = color
	r.position = pos
	r.size = size
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(r)
	return r

func label(parent,words,pos,points,color,outline=0):
	var l := Label.new()
	l.text = words
	l.position = pos
	l.add_theme_font_override("font",FACE)
	l.add_theme_font_size_override("font_size",points)
	l.add_theme_color_override("font_color",color)
	l.add_theme_color_override("font_outline_color",BLACK)
	l.add_theme_constant_override("outline_size",outline)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(l)
	return l

func button(b,words,pos,width,fill):
	b.text = words
	b.position = pos
	b.custom_minimum_size = Vector2(width,63)
	b.add_theme_font_override("font",FACE)
	b.add_theme_font_size_override("font_size",23)
	b.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	for state in ["normal","hover","pressed","focus"]:
		var style := StyleBoxFlat.new()
		style.bg_color = fill if state=="normal" else Color.WHITE
		style.set_corner_radius_all(8)
		style.set_border_width_all(4)
		style.border_color = BLACK
		style.shadow_color = BLACK
		style.shadow_offset = Vector2(0,5)
		style.shadow_size = 1
		b.add_theme_stylebox_override(state,style)
		b.add_theme_color_override("font_"+("" if state=="normal" else state+"_")+"color",BLACK)
	menu.add_child(b)

func _ready():
	for layer in [menu,hud]:
		add_child(layer)
		layer.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	rect(menu,Vector2(-80,-130),Vector2(721,1120),Color("191527f9")).rotation = 0.075
	rect(menu,Vector2(637,-130),Vector2(9,1120),GOLD).rotation = 0.075
	label(menu,"G2   /   SCREW LOOSE HARDWARE",Vector2(65,79),19,GOLD)
	label(menu,"BOX FORT",Vector2(56,135),85,CREAM,12).rotation = -0.055
	label(menu,"BANDITZ",Vector2(53,208),101,Color("fa5340"),12).rotation = -0.055
	button(play,"START RUN",Vector2(64,389),307,GOLD)
	button(exit,"QUIT",Vector2(386,389),128,CREAM)
	label(menu,"WASD   MOVE     SHIFT   SPRINT     C   SLIDE",Vector2(66,526),18,CREAM)
	label(menu,"E   GRAB / STASH     LMB   PUNCH / THROW",Vector2(66,560),18,CREAM)
	label(menu,"Q   DROP     SPACE   JUMP     ESC   PAUSE",Vector2(66,594),18,GOLD)
	rect(hud,Vector2(22,22),Vector2(319,52),BLACK)
	stats = label(hud,"G2    /    HARDWARE",Vector2(38,32),17,CREAM)
	rect(hud,Vector2(22,74),Vector2(319,8),BLACK)
	hud.add_child(energy)
	energy.position = Vector2(22,74)
	energy.size = Vector2(319,8)
	energy.color = GOLD
	var dot = rect(hud,Vector2.ZERO,Vector2(8,8),BLACK)
	dot.set_anchors_and_offsets_preset(Control.PRESET_CENTER,Control.PRESET_MODE_KEEP_SIZE)
	rect(dot,Vector2(2,2),Vector2(4,4),CREAM)
	label(menu,"BANK 3 ITEMS AT THE RED VAN",Vector2(66,337),20,GOLD)
	label(menu,"R   RESTART      M   SOUND",Vector2(66,628),16,CREAM)
	goal = label(hud,"",Vector2.ZERO,22,CREAM,9)
	hint = label(hud,"",Vector2.ZERO,23,GOLD,9)
	note = label(hud,"",Vector2.ZERO,27,CREAM,10)
	hud.hide()

func show_game(active):
	menu.visible = not active
	hud.visible = active
	play.text = "RESUME"
	elapsed = 0
	frames = 0

func sample(dt,stamina):
	energy.size.x = 319*stamina
	frames += 1
	elapsed += dt
	if elapsed >= 0.5:
		stats.text = "G2   /   %d FPS    %0.1f MS" % [roundi(frames/elapsed),1000*elapsed/frames]
		frames = 0
		elapsed = 0

var goal: Label
var hint: Label
var note: Label

func status(run,prompt):
	var size = hud.size
	var extra := ""
	if run.held>=0:
		var offset: Vector3 = run.destination-run.player.position
		var local: Vector3 = run.player.global_basis.inverse()*offset
		var yaw := atan2(local.x,-local.z)
		var direction := "AHEAD" if absf(yaw)<0.4 else ("LEFT" if yaw<0 else "RIGHT")
		var route := "EXIT" if run.player.position.z< -2 else "VAN"
		extra = "    %s %s  %dm" % [route,direction,offset.length()]
	goal.text = "STASH  %d / 3     $%d    %02d:%02d" % [run.banked,run.score,int(run.elapsed/60),int(run.elapsed)%60]
	goal.reset_size()
	goal.position = Vector2(size.x-goal.size.x-30,24)
	note.text = run.toast if run.notice>0 else ""
	if run.won:
		note.text = "GETAWAY!    $%d    /    %.1f SEC" % [run.score,run.elapsed]
		prompt = "R   RUN IT BACK"
	elif prompt=="":
		prompt = "GRAB 3 ITEMS  /  STASH AT THE RED VAN" if run.player.position.z> -2 else "FIND OUTLINED LOOT"
	note.reset_size()
	note.position = Vector2((size.x-note.size.x)/2,95)
	hint.text = prompt+extra
	hint.reset_size()
	hint.position = Vector2((size.x-hint.size.x)/2,size.y-58 if run.held<0 else 152)
