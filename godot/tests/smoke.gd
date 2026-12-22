extends RefCounted
var failures := 0
var visual: bool
var game
var p
var h

func check(ok,what):
	print("PASS " if ok else "FAIL ",what)
	if not ok: failures += 1

func shot(tag):
	if not visual: return
	for i in 6: await RenderingServer.frame_post_draw
	var dir := OS.get_environment("G2_SHOTS")
	if dir!="":
		check(game.get_viewport().get_texture().get_image().save_png(dir+"/"+tag+".png")==OK,tag)

func place(at,look):
	p.position = at
	p.velocity = Vector3.ZERO
	p.rotation.y = atan2(at.x-look.x,at.z-look.z)
	p.eyes.rotation.x = (look-p.eyes.global_position).normalized().y
	p.reset_physics_interpolation()

func step(axis=Vector2.ZERO,fast=false,jump=false,slide=false):
	p.motor.advance(p,p.Command.new(p.motor.ack+1,axis,p.rotation.y,fast,jump,slide),1.0/60)

func run(root):
	game = root
	p = root.player
	h = root.haul
	var tree = root.get_tree()
	visual = DisplayServer.get_name()!="headless"
	await tree.process_frame
	check(game.ui.menu.visible and not p.playing,"menu")
	check(h.stock.size()==9,"nine slots")
	await shot("G2-Menu")
	game.ui.play.pressed.emit()
	await tree.physics_frame
	check(p.playing and p.eyes.current,"play")
	if visual: check(Input.mouse_mode==Input.MOUSE_MODE_CAPTURED,"capture")
	await shot("G2-Street")
	var motion := InputEventMouseMotion.new()
	motion.screen_relative = Vector2(45,38)
	p._unhandled_input(motion)
	check(p.rotation.y<0 and p.eyes.rotation.x<0,"mouse yaw and pitch")
	game.pause()
	check(not p.playing and Input.mouse_mode==Input.MOUSE_MODE_VISIBLE,"release")
	game.enter()
	p.set_physics_process(false)
	p.set_process_unhandled_input(false)
	h.reset()
	for i in 20:
		await tree.physics_frame
		step()
	check(p.is_on_floor(),"grounded")
	for i in 16:
		await tree.physics_frame
		step(Vector2.UP)
	print("walk velocity ",p.velocity)
	check(is_equal_approx(-p.velocity.z,6.67),"walk")
	for i in 18:
		await tree.physics_frame
		step(Vector2.UP,true)
	print("run velocity ",p.velocity)
	check(is_equal_approx(-p.velocity.z,10.81),"sprint")
	step(Vector2.UP,true,false,true)
	check(p.motor.slide>0 and -p.velocity.z>11,"belly slide")
	for i in 60:
		await tree.physics_frame
		step(Vector2.UP,true)
	check(p.position.z< -2.2,"pass entrance")
	check(not p.motor.advance(p,p.Command.new(p.motor.ack,Vector2.ZERO,0,false,false),1.0/60),"duplicate rejected")
	place(Vector3(-4.15,0.02,-3.33),Vector3(1.2,1.32,-9))
	for i in 5:
		await tree.physics_frame
		step()
	await shot("G2-Shop")
	var peak := 0.0
	for i in 50:
		await tree.physics_frame
		step(Vector2.ZERO,false,i==0)
		peak = maxf(peak,p.position.y)
	check(peak>1.1 and p.is_on_floor(),"jump and land")
	place(Vector3(0,0.01,2.1),Vector3(0,1,0.55))
	h.attack()
	check(h.bonk>0,"punch contact")
	for i in 21: await tree.physics_frame
	place(Vector3(4.1,0.01,-5.6),Vector3(2.6,1.1,-5.6))
	check(h.target()!=2,"blocked by shelf")
	place(Vector3(1,0.01,-5.6),Vector3(2.6,1.15,-5.6))
	await tree.physics_frame
	await shot("G2-Loot")
	h.use()
	check(h.held==2,"take toolbox")
	await shot("G2-Carry")
	h.use()
	check(h.banked==0 and h.held==2,"cannot bank remotely")
	h.attack()
	check(h.stock[2].state=="air" and h.held<0,"throw")
	for i in 170:
		if h.stock[2].state=="air": h.toss(h.stock[2],1.0/60)
	check(h.stock[2].state=="world","settle throw")
	h.reset()
	for id in h.stock.size():
		var it = h.stock[id]
		var side = -1.55 if id in [0,1,2,3,8] else 1.55
		var offset = Vector3(side,0,0) if id not in [5,6] else Vector3(0,0,1.5)
		var spot = it.start+offset
		spot.y = 0.02
		place(spot,it.start+Vector3.UP*it.height)
		check(h.target()==id,"accessible "+it.slot.name)
	for id in [2,5,6]:
		var loot = h.stock[id]
		var offset = Vector3(-1.45,0,0) if id==2 else Vector3(0,0,1.48)
		var at = loot.start+offset
		at.y = 0.02
		place(at,loot.start+Vector3.UP*0.15)
		h.use()
		check(h.held==id,"grab slot "+str(id))
		place(Vector3(3.7,0.02,2.7),Vector3(3.7,1,5.5))
		h.use()
		check(h.held==id,"reject outside van zone")
		place(Vector3(3.7,0.02,3.12),Vector3(3.7,1,5.5))
		h.use()
		h.use()
	check(h.won and h.banked==3 and h.score==155,"three unique deposits")
	await shot("G2-Win")
	h.reset()
	check(not h.won and h.score==0 and h.stock.all(func(i):return i.state=="world" and i.model.visible),"restart")
	if visual:
		place(Vector3(-4.15,0.02,-3.33),Vector3(1.2,1.32,-9))
		var times := []
		for i in 160:
			var start := Time.get_ticks_usec()
			await RenderingServer.frame_post_draw
			if i>=40: times.append(Time.get_ticks_usec()-start)
		times.sort()
		print("Stationary shop 120 frames median us ",times[60]," p95 us ",times[114]," draws ",Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME))
	if failures: tree.quit(1)
	else:
		print("G2 PASS")
		game.ui.exit.pressed.emit()
