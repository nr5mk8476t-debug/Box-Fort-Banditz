extends RefCounted
const Command = preload("res://network/command.gd")
const T = preload("res://player/reference.tres")
var stamina := 1.0
var cooldown := 0.0
var exhausted := false
var ack := 0

# Called once per authority tick. The future prediction adapter uses the same rules.
func advance(body: CharacterBody3D, cmd: Command, dt: float) -> bool:
	if cmd.sequence <= ack or not cmd.axis.is_finite() or not is_finite(cmd.yaw):
		return false
	ack = cmd.sequence
	var v := Vector2(body.velocity.x, body.velocity.z)
	var fast := cmd.sprint and cmd.axis.y < 0 and not exhausted
	var speed: float = T.sprint if fast else T.walk
	if cmd.axis.y > 0:
		speed *= T.reverse
	if fast:
		stamina = maxf(0,stamina - T.drain * dt)
		cooldown = T.delay
		exhausted = stamina <= 0
	elif cooldown > 0:
		cooldown -= dt
	else:
		stamina = minf(1,stamina + T.refill * dt)
		if stamina >= T.recover:
			exhausted = false
	var target := cmd.axis.limit_length().rotated(-cmd.yaw) * speed
	var accel: float = T.braking if target.is_zero_approx() else T.acceleration
	if target.dot(v) < 0:
		accel *= T.reversal
	if body.is_on_floor():
		body.velocity.y = T.jump if cmd.jump else 0.0
	else:
		accel = T.air if not target.is_zero_approx() else 0.0
		body.velocity.y = maxf(-T.terminal,body.velocity.y - T.gravity * dt)
	v = v.move_toward(target,accel * dt)
	body.velocity.x = v.x
	body.velocity.z = v.y
	body.move_and_slide()
	return true
