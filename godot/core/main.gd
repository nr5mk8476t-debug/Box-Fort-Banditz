extends Node
var suite
var ui = preload("res://ui/overlay.gd").new()
var haul = preload("res://gameplay/haul.gd").new()
@onready var player = $Player

func _ready():
	add_child(ui)
	add_child(haul)
	haul.setup(self)
	ui.play.pressed.connect(enter)
	ui.exit.pressed.connect(leave)
	$TitleCamera.look_at(Vector3(-1.09,0.91,0.55))
	$TitleCamera.make_current()
	if "--g2-test" in OS.get_cmdline_user_args():
		suite = preload("res://tests/smoke.gd").new()
		suite.run.call_deferred(self)

func enter():
	player.eyes.make_current()
	player.playing = true
	ui.show_game(true)
	haul.sound.music.volume_db = -20
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func pause():
	player.playing = false
	player.jump_queued = false
	player.slide_queued = false
	haul.actions.clear()
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	ui.show_game(false)

func leave():
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	player.playing = false
	haul.sound.music.stop()
	for channel in haul.sound.fx: channel.stop()
	await get_tree().create_timer(0.35).timeout
	get_tree().quit()

func _notification(what):
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT and is_node_ready() and player.playing and suite==null:
		pause()

func _input(event):
	if suite!=null: return
	if event.is_action_pressed("ui_cancel"):
		if player.playing: pause()
		elif player.eyes.current: enter()
		get_viewport().set_input_as_handled()
	if event is InputEventKey and event.pressed and not event.echo:
		if event.physical_keycode==KEY_M: haul.sound.toggle()
		if not player.playing: return
		match event.physical_keycode:
			KEY_E: haul.actions.append("use")
			KEY_Q: haul.actions.append("drop")
			KEY_R: haul.actions.append("reset")
			KEY_C, KEY_CTRL: player.slide_queued = true
	if player.playing and event is InputEventMouseButton and event.pressed and event.button_index==MOUSE_BUTTON_LEFT:
		haul.actions.append("attack")

func _physics_process(dt):
	haul.tick(dt)

func _process(dt):
	if player.playing: ui.sample(dt,player.motor.stamina)
