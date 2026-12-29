// RB39.2: THE GRAPHICS CARD WENT AWAY IN THE MIDDLE OF A GAME (a driver restart, a laptop swapping cards, too many 3D tabs). Usually the browser gives it back within a second and the city is put together again (View.restore), and nobody
// need be told. If it doesn't, the picture stays black for ever: say so, and offer the one thing that helps. (A game that never STARTED is another matter: the script in index.html.)
const WAIT = 4000;
export function lostCard(canvas: HTMLCanvasElement) {
  let timer = 0, card: HTMLElement | null = null;
  const clear = () => { clearTimeout(timer); timer = 0; card?.remove(); card = null; };
  canvas.addEventListener("webglcontextlost", () => {
    console.warn("[Box Fort Banditz] the graphics card was lost"); clear();
    timer = window.setTimeout(() => {
      card = document.createElement("div"); card.id = "lostcard"; card.setAttribute("role", "alert"); card.innerHTML = `<b>THE PICTURE FELL OUT!</b><p>Your computer took the graphics card away from the browser and hasn't given it back. Reload to carry on. If you joined a friend's room, you'll get your own bandit back.</p><button type="button">RELOAD</button>`;
      const b = card.querySelector("button")!; b.onclick = () => { b.disabled = true; location.reload(); }; document.exitPointerLock?.(); document.body.append(card); b.focus();
    }, WAIT);
  });
  canvas.addEventListener("webglcontextrestored", clear);
}
