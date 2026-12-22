extends Node
var suite
var ui = preload("res://ui/overlay.gd").new()
@onready var player = $Player

func _ready():
	add_child(ui)
	ui.play.pressed.connect(enter)
	ui.exit.pressed.connect(leave)
	$TitleCamera.look_at(Vector3(-1.09,0.91,0.55))
	$TitleCamera.make_current()
	if "--g1-test" in OS.get_cmdline_user_args() and OS.has_feature("editor"):
		suite = preload("res://tests/smoke.gd").new()
		suite.run.call_deferred(self)

func enter():
	player.eyes.make_current()
	player.playing = true
	ui.show_game(true)
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func pause():
	player.playing = false
	player.jump_queued = false
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	ui.show_game(false)

func leave():
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	get_tree().quit()

func _notification(what):
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT and is_node_ready() and player.playing:
		pause()

func _input(event):
	if event.is_action_pressed("ui_cancel"):
		if player.playing:
			pause()
		elif player.eyes.current:
			enter()
		get_viewport().set_input_as_handled()

func _process(dt):
	if player.playing:
		ui.sample(dt,player.motor.stamina)
