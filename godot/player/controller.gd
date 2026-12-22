extends CharacterBody3D
const Command = preload("res://network/command.gd")
var motor = preload("res://player/motor.gd").new()
var slide_queued := false
var playing := false
var jump_queued := false
@onready var eyes: Camera3D = $Eyes

func _unhandled_input(event):
	if not playing:
		return
	if event is InputEventMouseMotion:
		rotation.y -= event.screen_relative.x * 0.0022
		eyes.rotation.x = clampf(eyes.rotation.x - event.screen_relative.y * 0.0022,-1.5,1.5)
	elif event is InputEventKey and event.physical_keycode == KEY_SPACE and event.pressed and not event.echo:
		jump_queued = true

func _physics_process(dt):
	if not playing:
		return
	var axis := Vector2(float(Input.is_physical_key_pressed(KEY_D))-float(Input.is_physical_key_pressed(KEY_A)),
		float(Input.is_physical_key_pressed(KEY_S))-float(Input.is_physical_key_pressed(KEY_W)))
	var cmd := Command.new(motor.ack+1,axis,rotation.y,Input.is_key_pressed(KEY_SHIFT),jump_queued,slide_queued)
	slide_queued = false
	jump_queued = false
	motor.advance(self,cmd,dt)
	eyes.position.y = move_toward(eyes.position.y,0.75 if motor.slide>0 else 1.55,dt*7.5)
