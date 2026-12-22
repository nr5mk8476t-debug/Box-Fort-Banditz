shader_type spatial;
render_mode cull_front, unshaded;
uniform vec3 grow;
void vertex(){
	VERTEX *= vec3(1.) + grow;
}
void fragment(){
	ALBEDO = vec3(.067,.048,.095);
}
