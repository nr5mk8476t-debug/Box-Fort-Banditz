// (RB27.1) WHAT THE GRAPHICS CARD IS HOLDING, as near as a page can tell: every buffer, picture and drawing surface the
// game asks for is counted by the size it asks for, and taken off when it is given back. The driver adds its own on top
// (padding, the screen's own buffers), which no web page can see. Costs nothing per frame: only making things is counted.
export interface Held { buffers: number; pictures: number; surfaces: number }
export function meter(gl: WebGL2RenderingContext): Held {
  const held: Held = { buffers: 0, pictures: 0, surfaces: 0 };
  let of = new WeakMap<object, number>();
  const put = (k: keyof Held, o: object | null, n: number) => { if (!o) return; held[k] += n - (of.get(o) ?? 0); of.set(o, n); };
  const gone = (k: keyof Held, o: object | null) => { if (!o) return; held[k] -= of.get(o) ?? 0; of.delete(o); };
  const each: Record<number, number> = { [gl.R8]: 1, [gl.RG8]: 2, [gl.RGBA8]: 4, [gl.SRGB8_ALPHA8]: 4, [gl.R16F]: 2, [gl.RGBA16F]: 8, [gl.RGBA32F]: 16, [gl.R32F]: 4, [gl.DEPTH_COMPONENT16]: 2, [gl.DEPTH_COMPONENT24]: 4, [gl.DEPTH24_STENCIL8]: 4, [gl.DEPTH_COMPONENT32F]: 4 };
  const g = gl as unknown as Record<string, (...a: any[]) => any>;
  const wrap = (name: string, f: (...a: any[]) => void) => { const old = g[name].bind(gl); g[name] = (...a: any[]) => { f(...a); return old(...a); }; };
  wrap("bufferData", (t, d) => put("buffers", gl.getParameter(t === gl.ELEMENT_ARRAY_BUFFER ? gl.ELEMENT_ARRAY_BUFFER_BINDING : gl.ARRAY_BUFFER_BINDING), typeof d === "number" ? d : d?.byteLength ?? 0));
  wrap("deleteBuffer", (o) => gone("buffers", o));
  wrap("texStorage2D", (t, levels, f, w, h) => { if (t === gl.TEXTURE_2D) put("pictures", gl.getParameter(gl.TEXTURE_BINDING_2D), w * h * (each[f] ?? 4) * (levels > 1 ? 4 / 3 : 1)); });
  wrap("texImage2D", (...a) => { if (a[0] === gl.TEXTURE_2D && a[1] === 0 && a.length >= 9) put("pictures", gl.getParameter(gl.TEXTURE_BINDING_2D), a[3] * a[4] * (each[a[2]] ?? 4)); });
  wrap("deleteTexture", (o) => gone("pictures", o));
  wrap("renderbufferStorage", (_t, f, w, h) => put("surfaces", gl.getParameter(gl.RENDERBUFFER_BINDING), w * h * (each[f] ?? 4)));
  wrap("renderbufferStorageMultisample", (_t, s, f, w, h) => put("surfaces", gl.getParameter(gl.RENDERBUFFER_BINDING), w * h * Math.max(1, s) * (each[f] ?? 4)));
  wrap("deleteRenderbuffer", (o) => gone("surfaces", o));
  gl.canvas.addEventListener("webglcontextlost", () => { of = new WeakMap(); held.buffers = held.pictures = held.surfaces = 0; });
  return held;
}
