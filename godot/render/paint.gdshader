shader_type spatial;
render_mode specular_disabled;
uniform vec4 paint : source_color = vec4(1.);
uniform bool use_vertex = false;
varying vec3 pigment;
void vertex(){
	vec3 v = COLOR.rgb;
	if (OUTPUT_IS_SRGB) {
		v = mix(12.92*v, 1.055*pow(v,vec3(1.0/2.4))-0.055,step(vec3(0.0031308),v));
	}
	pigment = use_vertex ? v : paint.rgb;
}
void fragment(){
	ALBEDO = pigment;
}
void light(){
	float n = dot(NORMAL,LIGHT);
	float band = 0.18 + 0.52*smoothstep(0.06,0.1,n) + 0.30*smoothstep(0.69,0.73,n);
	DIFFUSE_LIGHT += LIGHT_COLOR * band * ATTENUATION / PI;
}
