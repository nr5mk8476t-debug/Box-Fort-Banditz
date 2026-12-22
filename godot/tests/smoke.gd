extends RefCounted
var failures := 0

func check(ok,what):
	print("PASS " if ok else "FAIL ",what)
	if not ok:
		failures += 1

func run(game):
	var tree = game.get_tree()
	var p = game.player
	var visual = DisplayServer.get_name() != "headless"
	await tree.process_frame
	check(game.ui.menu.visible and not p.playing,"menu")
	var mesh = game.get_node("Yard/Bandit").find_children("*","MeshInstance3D",true,false)[0].mesh
	var bounds = mesh.get_aabb()
	print("GLB ",bounds," vertices ",mesh.surface_get_array_len(0))
	check(bounds.size.is_equal_approx(Vector3(0.98,2.016,0.5910966)),"GLB metre dimensions")
	check(mesh.surface_get_format(0) & Mesh.ARRAY_FORMAT_COLOR,"vertex colours")
	if visual:
		await RenderingServer.frame_post_draw
		game.get_viewport().get_texture().get_image().save_png("user://menu.png")
	game.ui.play.pressed.emit()
	await tree.process_frame
	check(p.playing and p.eyes.current,"enter")
	if visual:
		check(Input.mouse_mode==Input.MOUSE_MODE_CAPTURED,"capture")
		await RenderingServer.frame_post_draw
		game.get_viewport().get_texture().get_image().save_png("user://yard.png")
		RenderingServer.set_render_loop_enabled(false)
	var motion := InputEventMouseMotion.new()
	motion.screen_relative = Vector2(45,38)
	p._unhandled_input(motion)
	check(p.rotation.y<0 and p.eyes.rotation.x<0,"mouse yaw/pitch")
	p.rotation.y = 0
	p.eyes.rotation.x = 0
	var esc := InputEventKey.new()
	esc.keycode = KEY_ESCAPE
	esc.pressed = true
	game._input(esc)
	check(not p.playing and Input.mouse_mode==Input.MOUSE_MODE_VISIBLE,"pause and release")
	game._input(esc)
	check(p.playing,"resume")
	p.set_physics_process(false)
	for i in 20:
		await tree.physics_frame
		p.motor.advance(p,p.Command.new(p.motor.ack+1,Vector2.ZERO,0,false,false),1.0/60)
	check(p.is_on_floor(),"ground")
	for i in 16:
		await tree.physics_frame
		p.motor.advance(p,p.Command.new(p.motor.ack+1,Vector2.RIGHT,0,false,false),1.0/60)
	check(is_equal_approx(p.velocity.x,6.67),"walk")
	var peak := 0.0
	var speed := 0.0
	for i in 145:
		await tree.physics_frame
		p.motor.advance(p,p.Command.new(p.motor.ack+1,Vector2.UP,0,true,i==24),1.0/60)
		peak = maxf(peak,p.position.y)
		speed = maxf(speed,-p.velocity.z)
	print("peak ",peak," speed ",speed," end ",p.position)
	check(is_equal_approx(speed,10.81) and p.motor.stamina<1,"sprint")
	check(peak>1 and peak<1.4 and p.is_on_floor(),"jump and land")
	check(p.position.z < -10.9 and p.position.z > -11.4,"wall collision")
	check(not p.motor.advance(p,p.Command.new(p.motor.ack,Vector2.UP,0,true,true),1.0/60),"reject duplicate command")
	if failures:
		tree.quit(1)
	else:
		print("G1 PASS")
		game.ui.exit.pressed.emit()
