shader_type spatial;
render_mode unshaded,cull_front,shadows_disabled;
uniform vec4 rim : source_color;
uniform float width;
void vertex(){ VERTEX += NORMAL * width; }
void fragment(){ ALBEDO = rim.rgb; }
