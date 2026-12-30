// Talking to people who are near you, and a quick way for movements: a direct line to each other player. Your microphone stays off until you switch it on yourself.
const ICE = [{ urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }];
export class Voice {
  constructor(online) { this.o = online; this.game = online.game; this.peers = new Map(); this.mic = null; }
  get on() { return !!this.mic; }
  /** switch your microphone on or off. Gives back what went wrong, if anything */
  async toggle() {
    if (this.mic) { this.stop(); return ''; } if (!navigator.mediaDevices?.getUserMedia) return 'This browser has no microphone'; let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch (e) { return e.name === 'NotAllowedError' ? 'The browser did not allow the microphone' : 'No microphone found'; }
    if (this.o.line.state !== 'on') { for (const t of s.getTracks()) t.stop(); return ''; } this.mic = s; const t = s.getAudioTracks()[0]; t.onended = () => { if (this.mic === s) this.stop(); }; for (const p of this.peers.values()) p.out?.sender.replaceTrack(t).catch(() => {}); return '';
  }
  stop() { for (const p of this.peers.values()) p.out?.sender.replaceTrack(null).catch(() => {}); for (const t of this.mic?.getTracks() ?? []) t.stop(); this.mic = null; }
  /** the one with the lower number calls, so two calls never cross */
  meet(id) { if (typeof RTCPeerConnection === 'undefined' || this.peers.has(id) || /net=local$/.test(location.search)) return; const p = this.make(id); if (this.o.line.me < id) { p.out = p.pc.addTransceiver('audio', { direction: 'sendrecv' }); this.wire(p, p.pc.createDataChannel('g', { ordered: false, maxRetransmits: 0 })); if (this.mic) p.out.sender.replaceTrack(this.mic.getAudioTracks()[0]); p.pc.setLocalDescription().then(() => this.o.send(['r', { d: p.pc.localDescription }], id)).catch(() => {}); } }
  make(id) {
    const pc = new RTCPeerConnection({ iceServers: ICE }), p = { id, pc, late: [], job: Promise.resolve() }; this.peers.set(id, p); pc.onicecandidate = e => { if (e.candidate) this.o.send(['r', { c: e.candidate }], id); }; pc.ondatachannel = e => this.wire(p, e.channel); pc.ontrack = e => this.hear(p, e.streams[0] ?? new MediaStream([e.track]));
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') { this.drop(id); setTimeout(() => { if (this.o.players.has(id)) this.meet(id); }, 4000); } }; return p;
  }
  wire(p, ch) { p.ch = ch; ch.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (Array.isArray(m)) this.o.got(p.id, m, true); }; }
  /** what the others say about the connection, one thing after the other */
  signal(id, m) {
    if (typeof RTCPeerConnection === 'undefined' || !m || typeof m !== 'object') return; let p = this.peers.get(id); if (m.d?.type === 'offer') { if (this.o.line.me < id) return; if (p) this.drop(id); p = this.make(id); } if (!p) return;
    p.job = p.job.then(async () => { const pc = p.pc; if (m.d) { await pc.setRemoteDescription(m.d); if (m.d.type === 'offer') { p.out = pc.getTransceivers()[0]; if (p.out) { p.out.direction = 'sendrecv'; if (this.mic) await p.out.sender.replaceTrack(this.mic.getAudioTracks()[0]); } await pc.setLocalDescription(); this.o.send(['r', { d: pc.localDescription }], id); } for (const c of p.late.splice(0)) await pc.addIceCandidate(c); } else if (m.c) { if (pc.remoteDescription) await pc.addIceCandidate(m.c); else p.late.push(m.c); } }).catch(e => console.info('online: line', e.message));
  }
  /** their voice comes from their mouth */
  hear(p, stream) {
    const c = this.game.sound.ctx; if (!c) return; p.el = new Audio(); p.el.srcObject = stream; p.el.muted = true; p.el.play?.().catch(() => {}); /* without this some browsers give the stream no sound */
    p.src = c.createMediaStreamSource(stream); p.gain = c.createGain(); p.pan = c.createPanner(); p.pan.panningModel = 'HRTF'; p.pan.distanceModel = 'inverse'; p.pan.refDistance = 1.6; p.pan.rolloffFactor = 1.1; p.ear = c.createAnalyser(); p.ear.fftSize = 512; p.data = new Float32Array(512); p.src.connect(p.ear); p.src.connect(p.gain); p.gain.connect(p.pan); p.pan.connect(this.game.sound.out);
  }
  /** a small message straight to everybody it can reach; gives back who it could not */
  fast(s, ids) { return ids.filter(id => { const ch = this.peers.get(id)?.ch; if (ch?.readyState !== 'open' || ch.bufferedAmount > 6000) return true; try { ch.send(s); return false; } catch { return true; } }); }
  update() {
    const c = this.game.sound.ctx; for (const p of this.peers.values()) { const o = this.o.players.get(p.id)?.who; if (!o) continue; o.direct = p.ch?.readyState === 'open'; if (!p.pan || !c) { o.loud = 0; continue; } const w = o.fig.wp[3], d = w.distanceTo(this.game.body.head), call = this.game.chat.hears(p.id), H = this.game.body.head, k = o.mute ? 0 : call ? 1 : !o.shown ? 0 : Math.max(0, Math.min(1, (30 - d) / 8)); p.gain.gain.setTargetAtTime(k * (call ? 1.1 : 1.5), c.currentTime, .06); /* on the phone they are at your ear, however far away they are */ p.pan.positionX.value = call ? H.x : w.x; p.pan.positionY.value = call ? H.y - .1 : w.y + .1; p.pan.positionZ.value = call ? H.z : w.z; p.ear.getFloatTimeDomainData(p.data); let e = 0; for (const x of p.data) e += x * x; o.loud = k ? Math.sqrt(e / 512) : 0; }
  }
  drop(id) { const p = this.peers.get(id); if (!p) return; this.peers.delete(id); p.pc.onconnectionstatechange = null; try { p.src?.disconnect(); p.pan?.disconnect(); p.pc.close(); } catch { /* gone */ } if (p.el) p.el.srcObject = null; const o = this.o.players.get(id)?.who; if (o) { o.loud = 0; o.direct = false; } }
  clear() { for (const id of [...this.peers.keys()]) this.drop(id); this.stop(); }
}
