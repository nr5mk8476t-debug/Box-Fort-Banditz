extends Node3D
var gloves := []

func _ready():
	for side in [-1,1]:
		var glove := Node3D.new()
		add_child(glove)
		gloves.append(glove)
		glove.scale = Vector3.ONE*0.8
		piece(glove,Vector3(0,-0.049,0.075),Vector3(0.127,0.13,0.17),"e33e32")
		piece(glove,Vector3(0,-0.018,0.033),Vector3(0.14,0.13,0.081),"f4bc31")
		piece(glove,Vector3.ZERO,Vector3(0.148,0.145,0.15),"cb312f")
		for i in 4:
			piece(glove,Vector3((i-1.5)*0.03,0.036,-0.029),Vector3(0.047,0.074,0.091),"fa5036")
		piece(glove,Vector3(-side*0.06,-0.008,-0.02),Vector3(0.064,0.089,0.1),"eb402e")
	pose(0,0,0,false,false)

func piece(parent,at,size,hex):
	var n := MeshInstance3D.new()
	n.mesh = SphereMesh.new()
	n.mesh.radial_segments = 12
	n.mesh.rings = 6
	n.scale = Vector3(size.x,size.y*0.5,size.z)
	n.position = at
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(hex)
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	var line := ShaderMaterial.new()
	line.shader = preload("res://render/rim.gdshader")
	line.set_shader_parameter("rim",Color("1b1123"))
	line.set_shader_parameter("width",0.04)
	m.next_pass = line
	n.material_override = m
	n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(n)

func pose(time,speed,punch,carrying,sliding):
	for i in 2:
		var side := 2*i-1
		var extension := sin(PI*pow(clampf(1-punch/0.32,0,1),0.53)) if i==1 else 0.0
		var bob := sin(time*12)*minf(speed,10)*0.0015*side
		var base := Vector3(side*(0.115 if carrying else 0.264),-0.197+bob,-0.322)
		if sliding: base = Vector3(side*0.153,-0.136,-0.38)
		gloves[i].position = base.lerp(Vector3(0.035,-0.013,-0.55),extension)
		gloves[i].rotation.z = -side*(0.3+extension)
