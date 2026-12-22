extends Node3D
const PAINT = preload("res://render/paint.gdshader")
const INK = preload("res://render/outline.gdshader")
const FONT = preload("res://assets/bungee.ttf")
const PALETTE = {"woodDark":"8a5226","wood":"b5733a","cardboard":"d9a55c","cardboardDark":"b98440",
	"tape":"f2e6c0","tin":"8fa3b3","metal":"9aa9b5","black":"1b1420","white":"f7f2e6",
	"sofa":"a85a8f","canvasRed":"e0452f","flagRed":"e0452f","sign":"ffffff"}
var box := BoxMesh.new()
var ball := SphereMesh.new()
var tube := CylinderMesh.new()
var batches := {}
var walls := StaticBody3D.new()

func _ready():
	add_child(walls)
	ball.radial_segments = 16
	ball.rings = 8
	tube.radial_segments = 12
	tube.height = 1
	var sun := DirectionalLight3D.new()
	add_child(sun)
	sun.rotation_degrees = Vector3(-51,32,0)
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 38
	sun.light_energy = 0.45
	var sky := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color("68cfea")
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("ffefea")
	env.ambient_light_energy = 0.32
	sky.environment = env
	add_child(sky)
	var bandit: MeshInstance3D = $Bandit.find_children("*","MeshInstance3D",true,false)[0]
	var mat := ShaderMaterial.new()
	mat.shader = PAINT
	mat.set_shader_parameter("use_vertex",true)
	bandit.material_override = mat
	build_world()

func build_world():
	collider(Vector3(0,0.85,0.55),Vector3(0.8,1.7,0.62))
	prop(Vector3(0,-0.12,0),Vector3(25,0.24,24),"86818b",true,0)
	for x in [-12,12]:
		prop(Vector3(x,1.55,0),Vector3(0.45,3.1,24),"7a342c",true)
	for z in [-11.8,11.8]:
		prop(Vector3(0,1.55,z),Vector3(24,3.1,0.4),"87433b",true)
		for x in range(-11,12,2):
			prop(Vector3(x,3.14,z),Vector3(1.98,0.16,0.55),"c5916d")
	for i in 6:
		building(-15+i*6,-14,9+(i*7)%5*1.6,["ac503b","704457","388486","994332","aa5d42","674659"][i])
		building(-15+i*6,16,10+(i*5)%3*2,"805063")
	for side in [-1,1]:
		for i in 4:
			building(side*15,-10+i*6,8+(i*7)%5,"9a4a34")
		for i in 11:
			prop(Vector3(side*4.3,0.006,-10+i*2),Vector3(0.14,0.01,1.15),"ffcf54",false,0)
		for i in 5:
			crate(Vector3(side*6.7,0.55,6-i*3))
			if i%2 == 0:
				crate(Vector3(side*6.7,1.65,6-i*3))
		for i in 4:
			prop(Vector3(side*(2.9+i*1.4),0.28+i*0.15,8),Vector3(1.34,0.56+i*0.3,1.6),"c68a49",true)
	for i in 3:
		crate(Vector3(-3.5+i*1.12,0.55,-1.8))
	crate(Vector3(-3,1.65,-1.8))
	crate(Vector3(2.65,0.55,0))
	fort()
	for side in [-1,1]:
		for level in [4.3,7.3]:
			var x = side*9
			prop(Vector3(x,level,-11.43),Vector3(4.6,0.15,1.35),"382837")
			prop(Vector3(x,level+0.91,-10.8),Vector3(4.6,0.08,0.08),"312430")
			for j in 12:
				prop(Vector3(x-2.2+j*0.4,level+0.45,-10.8),Vector3(0.055,0.91,0.055),"322433",false,0)
		for j in 10:
			prop(Vector3(side*9.9,4.4+j*0.3,-10.66),Vector3(0.7,0.055,0.08),"302535",false,0)
		for dx in [-0.35,0.35]:
			prop(Vector3(side*9.9+dx,5.85,-10.66),Vector3(0.07,3.15,0.07),"302535",false,0)
	prop(Vector3(0,7.1,-10),Vector3(10,1.7,0.3),"202434",false,0.06)
	letter("TRASHINGTON",Vector3(0,7.15,-9.82),0.016,"ffcb40")
	for x in [-4,4]:
		prop(Vector3(x,3.2,-10),Vector3(0.19,6.4,0.19),"322438",true)
	for x in [-9,8]:
		prop(Vector3(x,15,-14),Vector3(3,3,3),"965530",false,0.05,tube)
		for y in [14,16]:
			prop(Vector3(x,y,-14),Vector3(3.15,0.16,3.15),"363342",false,0.02,tube)
		for dx in [-1,1]:
			prop(Vector3(x+dx,11,-14),Vector3(0.24,5,0.24),"453540")
	flush_batches()

func collider(pos: Vector3,size: Vector3):
	var shape := BoxShape3D.new()
	shape.size = size
	var node := CollisionShape3D.new()
	node.shape = shape
	node.position = pos
	walls.add_child(node)

# Batch identical shapes, colours and line weights. In the city each cell owns its own batches.
func prop(pos: Vector3,size: Vector3,hex: String,solid=false,ink=0.023,mesh=box,angles=Vector3.ZERO):
	var key = [mesh,hex,size if ink else Vector3.ZERO,ink]
	if not batches.has(key):
		batches[key] = []
	batches[key].append(Transform3D(Basis.from_euler(angles,EULER_ORDER_XYZ).scaled_local(size),pos))
	if solid:
		collider(pos,size)

func flush_batches():
	for key in batches:
		var m := MultiMesh.new()
		m.transform_format = MultiMesh.TRANSFORM_3D
		m.mesh = key[0]
		m.instance_count = batches[key].size()
		for i in m.instance_count:
			m.set_instance_transform(i,batches[key][i])
		var mat := ShaderMaterial.new()
		mat.shader = PAINT
		mat.set_shader_parameter("paint",Color(key[1]))
		if key[3]:
			var edge := ShaderMaterial.new()
			edge.shader = INK
			edge.set_shader_parameter("grow",Vector3.ONE * 2 * key[3] / key[2])
			mat.next_pass = edge
		var node := MultiMeshInstance3D.new()
		node.multimesh = m
		node.material_override = mat
		add_child(node)
	batches.clear()

func building(x,z,h,paint):
	prop(Vector3(x,h/2,z),Vector3(5.95,h,4),paint,false,0.05)
	prop(Vector3(x,h,z),Vector3(6,0.34,4.25),"35273a",false,0.04)
	var side = 1 if z<0 else -1
	for level in range(4,h-1,3):
		for i in [-1.85,0,1.85]:
			prop(Vector3(x+i,level,z+2.01*side),Vector3(1.1,1.72,0.1),"26344b",false,0.06)
			prop(Vector3(x+i,level+0.37,z+2.08*side),Vector3(0.94,0.7,0.04),"6095ac",false,0)
			prop(Vector3(x+i,level-0.88,z+2.08*side),Vector3(1.35,0.14,0.29),"d29267")

func crate(pos):
	prop(pos,Vector3(1.1,1.1,1.1),"d9a55c",true)
	prop(pos,Vector3(0.22,1.115,1.115),"f2e6c0",false,0)
	prop(pos+Vector3(-0.31,-0.22,0.56),Vector3(0.29,0.22,0.025),"fff3cf",false,0)
	for i in 6:
		prop(pos+Vector3(-0.41+i*0.036,-0.22,0.58),Vector3(0.015,0.14,0.01),"25192c",false,0)

func letter(words,pos,scale_px,hex):
	var label := Label3D.new()
	label.text = words
	label.font = FONT
	label.font_size = 64
	label.pixel_size = scale_px
	label.modulate = Color(hex)
	label.outline_size = 0
	label.position = pos
	add_child(label)

func fort():
	for p in preload("res://assets/fort.json").data:
		if p.z < -28 or p.z > -22:
			continue
		var pos := Vector3(p.x,p.y,p.z+19)
		var color := Color(p.get("board",PALETTE[p.mat]))
		if p.has("color"):
			color = Color.hex((int(p.color)<<8)+255)
		var mesh = ball if p.shape=="ball" else (tube if p.shape=="cyl" else box)
		prop(pos,Vector3(p.w,p.h,p.d),color.to_html(false),false,0.012 if minf(p.w,p.h)>0.06 else 0.003,
			mesh,Vector3(p.get("rx",0),p.get("ry",0),p.get("rz",0)))
		if p.has("text"):
			letter(p.text,pos+Vector3(0,0,0.04),0.00094 if p.w>1 else 0.0026,p.ink)
	collider(Vector3(-1.55,0.85,-5.8),Vector3(1.9,1.7,1.4))
	collider(Vector3(1.5,0.75,-6.5),Vector3(0.15,1.5,2))
