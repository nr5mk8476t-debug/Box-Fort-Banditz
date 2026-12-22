extends Node3D
# One authority owns each slot. Mesh visibility never determines ownership.
const SHOP = preload("res://world/hardware.gd")
const RIMS = ["58ff8a","3fbaff","ff63ca"]
const GOAL = 3
const REACH = 2.65
var stock := []
var held := -1
var banked := 0
var score := 0
var elapsed := 0.0
var punch := 0.0
var bonk := 0.0
var clock := 0.0
var toast := ""
var notice := 0.0
var last_slide := false
var game
var player
var rival
var hands
var sound
var destination := Vector3.ZERO
var actions := []
var won := false

func setup(owner_game):
	game = owner_game
	player = game.player
	rival = game.get_node("Yard/Bandit")
	sound = preload("res://gameplay/sound.gd").new()
	add_child(sound)
	hands = preload("res://player/hands.gd").new()
	player.eyes.add_child(hands)
	for slot in SHOP.PLAN.data.slots:
		var obj: Node3D = load("res://assets/loot/"+slot.item+".glb").instantiate()
		add_child(obj)
		var mesh = obj.find_children("*","MeshInstance3D",true,false)[0]
		var mat := ShaderMaterial.new()
		mat.shader = SHOP.PAINT
		mat.set_shader_parameter("use_vertex",true)
		var outline := ShaderMaterial.new()
		outline.shader = preload("res://render/rim.gdshader")
		outline.set_shader_parameter("rim",Color(RIMS[int(slot.rarity)]))
		outline.set_shader_parameter("width",0.018)
		mat.next_pass = outline
		mesh.material_override = mat
		var pos := Vector3(8-slot.u,slot.get("y",0.03),-2-slot.v)
		# Pull merchandise to the accessible lip instead of embedding it in the shelf spine.
		match slot.item:
			"garden_hose","traffic_cone":
				pos.x = -7.17
				pos.y = 0.98
			"toolbox": pos.x = 2.6
			"box_of_hinges": pos.x = -1.4
			"timber_offcuts":
				pos.x = 6.86
				pos.y = 0.98
			"power_drill":
				pos.y = 1.05
				pos.z = -12.14
			"handy_little_ladder": pos.z = -10.4
		obj.position = pos
		var size: Vector3 = mesh.get_aabb().size
		var item := {"model":obj,"slot":slot,"start":pos,"state":"world","speed":Vector3.ZERO,
			"height":size.y*0.5,"span":size[size.max_axis_index()],"age":0.0,"mat":mat,"rim":outline}
		stock.append(item)
		var pin := Label3D.new()
		pin.text = "$%d" % slot.cash
		pin.font = SHOP.FONT
		pin.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		pin.font_size = 42
		pin.pixel_size = 0.0046
		pin.modulate = Color(RIMS[int(slot.rarity)])
		pin.outline_size = 14
		pin.outline_modulate = Color("171328")
		pin.position.y = size.y+0.2
		obj.add_child(pin)
		item.pin = pin

func reset():
	for item in stock:
		var obj = item.model
		if obj.get_parent()!=self: obj.reparent(self,false)
		obj.transform = Transform3D(Basis.IDENTITY,item.start)
		obj.show()
		item.mat.next_pass = item.rim
		item.pin.show()
		item.state = "world"
		item.speed = Vector3.ZERO
		item.age = 0.0
	held = -1
	banked = 0
	score = 0
	elapsed = 0
	punch = 0
	bonk = 0
	notice = 0
	won = false
	actions.clear()
	player.motor = preload("res://player/motor.gd").new()
	player.velocity = Vector3.ZERO
	player.position = Vector3(-4.2,0.02,7.95)
	player.rotation = Vector3.ZERO
	player.eyes.rotation = Vector3.ZERO
	player.eyes.position.y = 1.55
	player.reset_physics_interpolation()
	player.jump_queued = false
	player.slide_queued = false

func near_van():
	var delta: Vector3 = player.position-SHOP.VAN
	return absf(delta.x)<3.9 and absf(delta.z)<2.65 and delta.y<2.5

func clear_path(a: Vector3,b: Vector3):
	return get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(a,b,1,[player.get_rid()])).is_empty()

func target():
	var eye: Vector3 = player.eyes.global_position
	var aim: Vector3 = -player.eyes.global_basis.z
	var best := -1
	var quality := -1.0
	for i in stock.size():
		var item = stock[i]
		if item.state!="world": continue
		var at: Vector3 = item.model.position+Vector3.UP*item.height
		var offset := at-eye
		var dist := offset.length()
		var dot := aim.dot(offset.normalized())
		if dist>REACH or dot<0.88 or dot-dist*0.025<=quality: continue
		if not clear_path(eye,at-0.12*offset.normalized()): continue
		quality = dot-dist*0.025
		best = i
	return best

func tell(words,fx):
	toast = words
	notice = 0.85
	sound.cue(fx)

func use():
	if won: return
	if held>=0:
		if not near_van():
			tell("GET TO THE RED VAN","miss")
			return
		var item = stock[held]
		if item.state!="held": return
		item.state = "banked"
		item.model.hide()
		item.model.reparent(self,false)
		banked += 1
		score += int(item.slot.cash)
		held = -1
		won = banked>=GOAL
		tell("+$%d   STASHED" % item.slot.cash,"win" if won else "cash")
		return
	var id = target()
	if id<0:
		tell("AIM AT AN OUTLINED ITEM","miss")
		return
	var item = stock[id]
	punch = 0
	item.state = "held"
	held = id
	item.pin.hide()
	item.mat.next_pass = null
	item.model.reparent(player.eyes,false)
	item.model.scale = Vector3.ONE*(0.175/item.span)
	item.model.rotation = Vector3(0.08,1.25,0)
	item.model.position = Vector3(0,-0.17,-0.328)
	item.model.reset_physics_interpolation()
	tell(item.slot.name,"take")

func attack(drop=false):
	if won or (punch>0 and held<0): return
	var dir: Vector3 = -player.eyes.global_basis.z
	var eye: Vector3 = player.eyes.global_position
	if held>=0:
		var item = stock[held]
		item.model.reparent(self,false)
		item.model.transform = Transform3D(Basis.IDENTITY,eye)
		item.model.reset_physics_interpolation()
		item.pin.show()
		item.mat.next_pass = item.rim
		item.state = "air"
		item.age = 0
		item.speed = dir*(1.6 if drop else 15.5)+Vector3.UP*(0.0 if drop else 2.7)
		held = -1
		sound.cue("whoosh")
	elif not drop:
		punch = 0.32
		sound.cue("whoosh")
		var delta: Vector3 = Vector3(0,1.1,0.55)-eye
		if delta.length()<2.45 and delta.normalized().dot(dir)>0.64 and clear_path(eye,eye+delta):
			hit()

func hit():
	if bonk>0: return
	bonk = 1.7
	tell("WHAM!","bonk")

func toss(item,dt):
	var obj = item.model
	item.age += dt
	item.speed.y -= 22*dt
	var dest: Vector3 = obj.position+item.speed*dt
	var ray := PhysicsRayQueryParameters3D.create(obj.position,dest,1,[player.get_rid()])
	var contact := get_world_3d().direct_space_state.intersect_ray(ray)
	if not contact.is_empty():
		dest = contact.position + contact.normal*0.03
		item.speed = item.speed.bounce(contact.normal)*0.36
		if contact.normal.y>0.7 and item.speed.length()<3.5:
			item.state = "world"
			obj.rotation = Vector3.ZERO
			sound.cue("land")
	obj.position = dest
	if item.state=="air": obj.rotate_y(dt*9)
	if dest.distance_to(Vector3(0,1,0.55))<0.98 and item.speed.length()>4: hit()
	# Recover any throw that clears a boundary, lands on a roof or becomes stuck.
	if absf(dest.x)>13.75 or dest.z>11.3 or dest.z< -19.3 or dest.y< -1 or item.age>5 or (item.state=="world" and dest.y>2.55):
		obj.transform = Transform3D(Basis.IDENTITY,item.start)
		item.state = "world"

func tick(dt):
	if not game.player.playing: return
	clock += dt
	if not won: elapsed += dt
	punch = maxf(0,punch-dt)
	notice = maxf(0,notice-dt)
	bonk = maxf(0,bonk-dt)
	for action in actions:
		match action:
			"use": use()
			"attack": attack()
			"drop": attack(true)
			"reset": reset()
	actions.clear()
	for item in stock:
		if item.state=="air": toss(item,dt)
	var sliding: bool = player.motor.slide>0
	if sliding and not last_slide: sound.cue("slide")
	last_slide = sliding
	if sliding and player.position.distance_to(Vector3(0,0,0.55))<1.4: hit()
	var t := 1.7-bonk
	if bonk>0:
		rival.rotation.z = -PI/2*minf(1,t*5)*minf(1,bonk*3)
		rival.position.y = maxf(0,1.05*sin(t*6.2))+0.34*minf(1,bonk*3)*minf(1,t*6)
		rival.rotation.y = -0.18+TAU*minf(t*2,1)
	else:
		rival.rotation.z = sin(clock*3.3)*0.028
		rival.position.y = 0.02+0.02*sin(clock*4)
		rival.rotation.y = -0.18
	hands.pose(clock,player.velocity.length(),punch,held>=0,sliding)
	var aim = target() if held<0 else -1
	var prompt := ""
	if held>=0:
		prompt = "E   STASH   +$%d" % stock[held].slot.cash if near_van() else "LMB   THROW     Q   DROP"
	elif aim>=0:
		prompt = "E   GRAB   %s   $%d" % [stock[aim].slot.name,stock[aim].slot.cash]
	elif player.position.distance_to(Vector3(0,0,0.55))<2.4:
		prompt = "LMB   PUNCH"
	destination = SHOP.VAN if held>=0 else Vector3(-4.2,0,-2)
	if held>=0 and player.position.z< -2:
		destination = Vector3(-4.2,0,-1.5)
		if player.position.z< -16: destination = Vector3(-5.8,0,-15.1)
		elif absf(player.position.x)>8.0: destination = Vector3(signf(player.position.x)*9.1,0,-0.6)
	game.ui.status(self,prompt)
