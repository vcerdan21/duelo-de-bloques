// Servidor de salas de ROW CRASH (Cloudflare).
// Cada sala es un objeto propio: recibe lo que manda un móvil y se lo pasa al otro. No guarda partidas ni datos de nadie.
import { DurableObject } from "cloudflare:workers";

const MAX_JUGADORES = 4;            // los dos que juegan y margen para avisar a un tercero de que está llena
const MAX_MENSAJE = 8192;
const MAX_POR_SEGUNDO = 40;
const ESPERA_ANFITRION = 10 * 60e3; // si a quien creó la sala se le corta la conexión, la sala le espera este rato
const WEBS = ["https://vcerdan21.github.io"];

const origenValido = (req, url) => {
  const o = req.headers.get("Origin");
  if (!o) return false;
  if (WEBS.includes(o)) return true;
  try { return new URL(o).host === url.host; } catch (e) { return false; }
};

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const m = /^\/sala\/([A-Z0-9]{4})$/.exec(url.pathname);
    if (!m) return new Response("No encontrado", { status: 404 });
    if (req.headers.get("Upgrade") !== "websocket") return new Response("Aquí solo se entra desde el juego", { status: 426 });
    if (!origenValido(req, url)) return new Response("Origen no permitido", { status: 403 });
    if (!/^[a-z0-9]{6,24}$/.test(url.searchParams.get("id") || "")) return new Response("Falta el jugador", { status: 400 });
    return env.SALAS.get(env.SALAS.idFromName(m[1])).fetch(req);
  }
};

export class Sala extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ritmo = new WeakMap();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  activos() { return this.ctx.getWebSockets().filter(w => w.readyState === 1 && !(w.deserializeAttachment() || {}).viejo); }

  rechazar(code, motivo) {
    const [cliente, servidor] = Object.values(new WebSocketPair());
    servidor.accept(); servidor.close(code, motivo);
    return new Response(null, { status: 101, webSocket: cliente });
  }

  async fetch(req) {
    const q = new URL(req.url).searchParams, id = q.get("id"), anfitrion = q.get("crea") === "1";
    const dueno = await this.ctx.storage.get("anfitrion");
    if (anfitrion && dueno && dueno !== id) return this.rechazar(4009, "codigo ocupado");
    // El mismo jugador vuelve tras un corte: su conexión anterior deja de contar
    for (const w of this.activos()) if (w.deserializeAttachment().id === id) { w.serializeAttachment({ id, viejo: true }); try { w.close(4001, "sustituida"); } catch (e) {} }
    if (this.activos().length >= MAX_JUGADORES) return this.rechazar(4008, "llena");
    const [cliente, servidor] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(servidor);
    servidor.serializeAttachment({ id, anfitrion });
    if (anfitrion) { await this.ctx.storage.put("anfitrion", id); await this.ctx.storage.deleteAlarm(); }
    else servidor.send(JSON.stringify({ sala: dueno ? "abierta" : "no" }));
    return new Response(null, { status: 101, webSocket: cliente });
  }

  webSocketMessage(ws, msg) {
    if (typeof msg !== "string" || msg.length > MAX_MENSAJE) return ws.close(1009, "mensaje no valido");
    const s = Math.floor(Date.now() / 1000), r = this.ritmo.get(ws);
    if (!r || r.s !== s) this.ritmo.set(ws, { s, n: 1 }); else if (++r.n > MAX_POR_SEGUNDO) return ws.close(4029, "demasiados mensajes");
    for (const w of this.activos()) if (w !== ws) { try { w.send(msg); } catch (e) {} }
  }

  async webSocketClose(ws, code) {
    const a = ws.deserializeAttachment() || {};
    try { ws.close(); } catch (e) {}
    if (a.viejo || !a.anfitrion || (await this.ctx.storage.get("anfitrion")) !== a.id) return;
    if (code === 1000 || code === 1001) {                     // ha salido de la sala o ha cerrado el juego
      await this.ctx.storage.deleteAll();
      for (const w of this.activos()) if (w !== ws) { try { w.send(JSON.stringify({ sala: "no" })); } catch (e) {} }
    } else await this.ctx.storage.setAlarm(Date.now() + ESPERA_ANFITRION);
  }
  webSocketError(ws) { return this.webSocketClose(ws, 1006); }

  async alarm() {
    const id = await this.ctx.storage.get("anfitrion");
    if (!this.activos().some(w => w.deserializeAttachment().id === id)) await this.ctx.storage.deleteAll();
  }
}
