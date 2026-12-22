extends RefCounted
const Command = preload("res://network/command.gd")
const T = preload("res://player/reference.tres")
var stamina := 1.0
var cooldown := 0.0
var exhausted := false
var slide := 0.0
var rest := 0.0
var ack := 0

# Called once per authority tick. The future prediction adapter uses the same rules.
func advance(body: CharacterBody3D, cmd: Command, dt: float) -> bool:
	if cmd.sequence <= ack or not cmd.axis.is_finite() or not is_finite(cmd.yaw):
		return false
	ack = cmd.sequence
	var v := Vector2(body.velocity.x, body.velocity.z)
	rest = maxf(0,rest-dt)
	if cmd.slide and cmd.sprint and body.is_on_floor() and rest<=0 and stamina>=0.1 and v.length()>8.05:
		slide = 0.85
		rest = 1.25
		stamina -= 0.1
		cooldown = T.delay
		v = v.normalized()*minf(13.5,v.length()*1.18)
	if slide>0:
		slide = maxf(0,slide-dt)
		var steer := cmd.axis.rotated(-cmd.yaw)
		v = v.normalized().lerp(steer,dt*1.45).normalized()*maxf(0,v.length()-6.5*dt)
		body.velocity = Vector3(v.x,maxf(-T.terminal,body.velocity.y-T.gravity*dt),v.y)
		body.move_and_slide()
		if body.is_on_wall(): slide = 0
		return true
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
