extends "res://world/yard.gd"

const PLAN = preload("res://assets/shop.json")
const VAN = Vector3(3.7,0,5.5)
const CHARCOAL = "202135"
const ORANGE = "f66929"

func build_world():
	prop(Vector3(0,-0.12,-4), Vector3(32,0.24,32),"69647a",true,0)
	for side in [-1,1]:
		prop(Vector3(side*14,1.6,-4),Vector3(0.3,3.2,32),"913f36",true)
		prop(Vector3(0,1.6,-4+side*15.5),Vector3(28,3.2,0.3),"733844",true)
		for i in 5:
			building(-12+i*6,-4+side*18,10+((i*7+side)%5),["b75840","734653","378187","9a4034","855244"][i])
			building(side*17,-16+i*6,10+i,"7c4455")
		for i in 4:
			crate(Vector3(side*10,0.55,4-i*2))
		for i in 9:
			prop(Vector3(-12+i*3,0.006,2.8),Vector3(1.7,0.01,0.105),"ffd24b",false,0)
	store()
	for x in [-4,4]:
		for z in [-5,-12]:
			var light := OmniLight3D.new()
			light.position = Vector3(x,3.22,z)
			light.light_color = Color("fff2d2")
			light.light_energy = 0.63
			light.omni_range = 7.7
			light.omni_attenuation = 1.5
			add_child(light)
	van()
	flush_batches()

func store():
	# Plan coordinates come directly from the Three.js unturned shop.
	prop(Vector3(0,0.007,-9),Vector3(16,0.012,14),"b9a88d",false,0)
	for i in 7:
		prop(Vector3(0,0.014,-2-i*2),Vector3(16,0.002,0.025),"806e61",false,0)
	for i in 8:
		prop(Vector3(-8+i*2,0.014,-9),Vector3(0.025,0.002,14),"806e61",false,0)
	for x in [-8.1,8.1]:
		prop(Vector3(x,2,-9),Vector3(0.2,4,14.4),"478580",true)
		for y in [0.18,2.95]:
			prop(Vector3(x-sign(x)*0.13,y,-9),Vector3(0.08,0.26,14),ORANGE)
	# Leave both the two-metre shop entrance and loading door open.
	for wall in [[-6.6,-2,2.8],[2.4,-2,11.2],[-7.45,-16,1.1],[1.65,-16,12.7]]:
		prop(Vector3(wall[0],2,wall[1]),Vector3(wall[2],4,0.2),"347576",true)
	prop(Vector3(0,4.1,-9),Vector3(16.5,0.2,14.6),"525065",true)
	for j in 8:
		prop(Vector3(-7+j*2,0.018,-3.12),Vector3(1.94,0.006,0.075),"ffb82e",false,0)
	for j in 6:
		prop(Vector3(-3.01,0.018,-4-j*1.3),Vector3(0.08,0.006,0.96),"ffd342",false,0)
	for j in 3:
		var x := -5.05+j*0.41
		prop(Vector3(x,1.14,-8.85),Vector3(0.32,0.4,0.32),["ff6746","29a990","fcac39"][j],false,0.017,tube)
		prop(Vector3(x,1.36,-8.85),Vector3(0.34,0.04,0.34),"dedacf",false,0.012,tube)
	for z in [-3.6,-7.1,-10.6,-14.1]:
		prop(Vector3(0,3.84,z),Vector3(16,0.29,0.14),CHARCOAL)
		for x in [-5,0,5]:
			prop(Vector3(x,3.64,z),Vector3(2.6,0.12,0.38),"fff9cc")
	for x in [-4.2,-5.8]:
		var z := -2 if x>-5 else -16
		prop(Vector3(x,3.35,z),Vector3(2.2,1.3,0.24),"347576",true)
		letter("EXIT",Vector3(x,2.96,z-0.14),0.006,"fff69f")
	for x in [-5.29,-3.11]:
		prop(Vector3(x,1.42,-1.85),Vector3(0.17,2.84,0.27),ORANGE,true)
	for x in [-6.58,-1.65,0.95,3.55,6.15]:
		prop(Vector3(x,1.55,-1.85),Vector3(2.34,2.01,0.12),"16283e")
		for y in [1.14,2.02]:
			prop(Vector3(x,y,-1.764),Vector3(2.12,0.79,0.05),"63b2c0")
		prop(Vector3(x,1.58,-1.72),Vector3(0.06,1.86,0.04),CHARCOAL)
	for i in 32:
		prop(Vector3(i*0.51-7.91,2.89,-1.57),Vector3(0.51,0.24,1.03),ORANGE if i%2==0 else "ffdfa1",false,0.009,box,Vector3(-0.16,0,0))
	prop(Vector3(0,4,-1.86),Vector3(16.6,1.86,0.46),CHARCOAL,false,0.05)
	prop(Vector3(0,4.81,-1.6),Vector3(16.4,0.09,0.05),ORANGE)
	letter("SCREW LOOSE",Vector3(-2.82,3.99,-1.58),0.0167,"fff3d0")
	letter("HARDWARE",Vector3(5.08,3.96,-1.58),0.0114,"ff8635")
	letter("NO REFUNDS.  NO REGRETS.",Vector3(1,2.55,-15.86),0.007,"ffe197")
	for f in PLAN.data.fixtures:
		var pos := Vector3(8-f.u-f.w/2,f.h/2,-2-f.v-f.d/2)
		var dims := Vector3(f.w,f.h,f.d)
		if f.kind in ["shelf","rack"]:
			collider(pos,dims)
			var tag := pos+Vector3(0,f.h/2+0.08,f.d/2+0.06)
			prop(tag,Vector3(1.34,0.34,0.09),CHARCOAL)
			letter(f.label,tag+Vector3(0,0,0.055),0.0034,"ffd545")
		else:
			prop(pos,dims,"417f80" if f.kind=="wall" else "b44c2f",true)
			if f.kind!="wall":
				prop(pos+Vector3(0,f.h/2,0),Vector3(f.w+0.06,0.07,f.d+0.05),"edaa53")
				letter(f.label,pos+Vector3(0,0,f.d/2+0.03),0.0024 if f.kind=="crate" else 0.008,"fff5d6")
	stock()

func stock():
	var raw := Marshalls.base64_to_raw(PLAN.data.stock).decompress(int(PLAN.data.bytes),FileAccess.COMPRESSION_DEFLATE)
	var groups := [[],[]]
	for part in JSON.parse_string(raw.get_string_from_utf8()):
		groups[0 if part[0]==0 else 1].append(part)
	for j in 2:
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.use_colors = true
		mm.mesh = box if j==0 else tube
		mm.instance_count = groups[j].size()
		for i in mm.instance_count:
			var p = groups[j][i]
			var rot := Basis.IDENTITY
			if p[0]==2: rot = Basis(Vector3.FORWARD,PI/2)
			if p[0]==3: rot = Basis(Vector3.RIGHT,PI/2)
			mm.set_instance_transform(i,Transform3D(rot.scaled_local(Vector3(p[4],p[5],p[6])),Vector3(p[1],p[2],p[3])))
			mm.set_instance_color(i,Color.hex((int(p[7])<<8)+255))
		var node := MultiMeshInstance3D.new()
		node.multimesh = mm
		var mat := StandardMaterial3D.new()
		mat.vertex_color_use_as_albedo = true
		mat.roughness = 1
		node.material_override = mat
		node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(node)

func van():
	var marker := Label3D.new()
	marker.text = "STASH HERE"
	marker.font = FONT
	marker.font_size = 52
	marker.modulate = Color("ffcf38")
	marker.outline_modulate = Color("151225")
	marker.outline_size = 15
	marker.pixel_size = 0.005
	marker.position = VAN+Vector3(0,2.8,0)
	marker.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	add_child(marker)
	prop(VAN+Vector3(0,1.19,0),Vector3(4.7,1.85,2.1),"ce3931",true,0.05)
	prop(VAN+Vector3(0,2.18,0),Vector3(4.78,0.16,2.17),"ffe9b7")
	for side in [-1,1]:
		prop(VAN+Vector3(1.6,1.57,side*1.06),Vector3(1.15,0.77,0.09),"253850")
		for dx in [-1.45,1.45]:
			var hub := VAN+Vector3(dx,0.44,1.02*side)
			prop(hub,Vector3(0.91,0.29,0.91),"211c29",false,0.04,tube,Vector3(PI/2,0,0))
			prop(hub+Vector3(0,0,side*0.16),Vector3(0.41,0.08,0.41),"aabec2",false,0.02,tube,Vector3(PI/2,0,0))
		letter("LOOT VAN",VAN+Vector3(-0.61,1.36,1.1*side),0.0075,"fff1ca")
		if side==-1: get_child(-1).rotation.y = PI
	for x in [-2.6,2.6]:
		prop(VAN+Vector3(x,0.015,0),Vector3(0.12,0.02,5),"ffd53c",false,0)
