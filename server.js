import express from 'express';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { timingSafeEqual, createHash } from 'node:crypto';

const hash = v => createHash('sha256').update(v).digest();
const pets = ['dog', 'cat', 'both', 'none'];
const root = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const server = createServer(app);
const io = new Server(server, { maxHttpBufferSize: 32768 });
app.use(express.static(path.join(root, 'public'), {setHeaders(res, file){if(/\.(html|js)$/.test(file))res.setHeader('Cache-Control','no-cache');}}));
app.use('/three', express.static(path.join(root, 'node_modules/three/build')));
app.get('/version',(req,res)=>res.json({version:'4.7.6'}));
app.get('/health', (req, res) => res.send('OK'));
const players = new Map(), voice = new Set();
const voicePresence = () => io.emit('voicePresence', [...voice]);
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

io.on('connection', socket => {
  if (players.size >= 30) { socket.emit('full'); socket.disconnect(true); return; }
  const p = { id: socket.id, name: 'Khách', role: 'visitor', job: 'guest', pet: 'none', joined: false, x: 0, z: 24.5, color: Math.floor(Math.random() * 0xffffff), facing:0 };
  players.set(socket.id, p);
  socket.emit('init', { id: socket.id, players: [...players.values()] });
  io.emit('presence', [...players.values()]);

  let joinAt = 0;
  socket.on('join', (d, ack) => {
    if (typeof ack !== 'function') return;
    if (Date.now() - joinAt < 1200) return ack({ ok: false, error: 'Thử lại sau vài giây.' });
    joinAt = Date.now();
    if (!d || typeof d.name !== 'string' || !pets.includes(d.pet)) return ack({ ok: false, error: 'Vui lòng nhập tên và chọn thông tin thú cưng.' });
    const admin = d.admin === true;
    const secret = process.env.ADMIN_PASSWORD;
    if (admin) {
      if (!secret) return ack({ ok: false, error: 'Render chưa cấu hình ADMIN_PASSWORD.' });
      if (typeof d.password !== 'string' || d.password.length > 256) return ack({ ok: false, error: 'Mật khẩu admin không hợp lệ.' });
      if (!timingSafeEqual(hash(d.password), hash(secret))) return ack({ ok: false, error: 'Mật khẩu Admin không đúng.' });
    }
    p.name = d.name.trim().slice(0, 24) || 'Khách';
    p.role = admin ? 'admin' : 'visitor';
    p.job = admin ? 'guest' : 'guest';
    p.pet = d.pet;
    p.joined = true;
    ack({ ok: true, role: p.role, job: p.job });
    io.emit('presence', [...players.values()]);
  });

  socket.on('adminKick', (id, ack) => {
    if (p.role !== 'admin' || typeof id !== 'string' || id === socket.id || players.get(id)?.role === 'admin') return;
    const target = io.sockets.sockets.get(id);
    if (target) {
      io.to(id).emit('removed');
      target.disconnect(true);
    }
    if (typeof ack === 'function') ack({ ok: true });
  });

  let last = 0;
  socket.on('move', v => {
    if (!p.joined || !v || !Number.isFinite(v.x) || !Number.isFinite(v.z) || Date.now() - last < 40) return;
    last = Date.now();
    p.facing=Number.isFinite(v.facing)?v.facing%(2*Math.PI):0;
    p.x = clamp(v.x, -17.6, 17.6);
    p.z = clamp(v.z, -14.8, 27.5);
    socket.broadcast.emit('move', p);
  });

  let chatAt = 0;
  socket.on('chat', msg => {
    if (!p.joined || typeof msg !== 'string' || Date.now() - chatAt < 800) return;
    chatAt = Date.now();
    msg = msg.trim().slice(0, 250);
    if (msg) io.emit('chat', { name: p.name, msg, role: p.role, job: p.job, pet: p.pet });
  });

  socket.on('voiceJoin', v => {
    if (v === true) {
      if (!p.joined) return;
      if (voice.size >= 8 && !voice.has(socket.id)) { socket.emit('voiceFull'); return; }
      voice.add(socket.id);
    } else voice.delete(socket.id);
    voicePresence();
  });

  let signals = 0, windowStart = Date.now();
  socket.on('voiceSignal', d => {
    if (Date.now() - windowStart > 10000) { windowStart = Date.now(); signals = 0; }
    if (++signals > 150 || !d || typeof d.to !== 'string' || d.to === socket.id || !voice.has(socket.id) || !voice.has(d.to)) return;
    const payload = { from: socket.id };
    if (d.description && ['offer', 'answer'].includes(d.description.type) && typeof d.description.sdp === 'string' && d.description.sdp.length < 24000) payload.description = { type: d.description.type, sdp: d.description.sdp };
    else if (d.candidate && typeof d.candidate.candidate === 'string' && d.candidate.candidate.length < 2000) payload.candidate = { candidate: d.candidate.candidate, sdpMid: d.candidate.sdpMid, sdpMLineIndex: d.candidate.sdpMLineIndex, usernameFragment: d.candidate.usernameFragment };
    else return;
    io.to(d.to).emit('voiceSignal', payload);
  });


  socket.on('setShift',(d,ack)=>{const reply=typeof ack==='function'?ack:()=>{};const t=players.get(d?.id);if(p.role!=='admin'||!p.joined||!t?.joined||t.role==='admin'||!['off','morning','afternoon','night'].includes(d?.shift))return reply({ok:false,error:'Không có quyền hoặc dữ liệu sai.'});t.shift=d.shift;io.emit('presence',[...players.values()]);reply({ok:true});});
  socket.on('setJob', (d, ack) => {
    const jobs = ['guest', 'doctor', 'assistant', 'groomer', 'reception'];
    if (p.role !== 'admin') return typeof ack === 'function' && ack({ ok: false, error: 'Bạn không có quyền.' });
    if (!d || typeof d.id !== 'string' || typeof d.job !== 'string' || !jobs.includes(d.job)) return typeof ack === 'function' && ack({ ok: false, error: 'Dữ liệu không hợp lệ.' });
    const target = players.get(d.id);
    if (!target?.joined) return typeof ack === 'function' && ack({ ok: false, error: 'Không tìm thấy người chơi.' });
    if (target.role === 'admin') return typeof ack === 'function' && ack({ ok: false, error: 'Không phân công lại Admin.' });
    target.job = d.job;
    io.emit('presence', [...players.values()]);
    if (typeof ack === 'function') ack({ ok: true });
  });

  socket.on('disconnect', () => {
    voice.delete(socket.id);
    voicePresence();
    players.delete(socket.id);
    io.emit('presence', [...players.values()]);
  });
});

server.listen(process.env.PORT || 3000, '0.0.0.0', () => console.log('ECO server ready'));
