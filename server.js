import express from 'express';
import {createServer} from 'node:http';
import {Server} from 'socket.io';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.dirname(fileURLToPath(import.meta.url));
const app=express(), server=createServer(app), io=new Server(server,{maxHttpBufferSize:32768});
app.use(express.static(path.join(root,'public')));
app.use('/three',express.static(path.join(root,'node_modules/three/build')));
app.get('/health',(req,res)=>res.send('OK'));
const players=new Map(), voice=new Set();
const voicePresence=()=>io.emit("voicePresence",[...voice]);
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
io.on('connection',socket=>{
 if(players.size>=30){socket.emit('full');socket.disconnect(true);return;}
 const p={id:socket.id,name:'Khách',x:0,z:6,color:Math.floor(Math.random()*0xffffff)};players.set(socket.id,p);
 socket.emit('init',{id:socket.id,players:[...players.values()]});io.emit('presence',[...players.values()]);
 socket.on('join',name=>{if(typeof name==='string'){p.name=name.trim().slice(0,24)||'Khách';io.emit('presence',[...players.values()]);}});
 let last=0;socket.on('move',v=>{if(!v||!Number.isFinite(v.x)||!Number.isFinite(v.z)||Date.now()-last<40)return;last=Date.now();p.x=clamp(v.x,-8.5,8.5);p.z=clamp(v.z,-6.5,7.5);socket.broadcast.emit('move',p);});
 let chatAt=0;socket.on('chat',msg=>{if(typeof msg!=='string'||Date.now()-chatAt<900)return;chatAt=Date.now();msg=msg.trim().slice(0,250);if(msg)io.emit('chat',{name:p.name,msg});});
 socket.on('voiceJoin',v=>{if(v===true){if(voice.size>=8&&!voice.has(socket.id)){socket.emit('voiceFull');return;}voice.add(socket.id);}else voice.delete(socket.id);voicePresence();});
 let signals=0,windowStart=Date.now();socket.on('voiceSignal',d=>{if(Date.now()-windowStart>10000){windowStart=Date.now();signals=0;}if(++signals>150||!d||typeof d.to!=='string'||d.to===socket.id||!voice.has(socket.id)||!voice.has(d.to))return;const payload={from:socket.id};if(d.description&&['offer','answer'].includes(d.description.type)&&typeof d.description.sdp==='string'&&d.description.sdp.length<24000)payload.description={type:d.description.type,sdp:d.description.sdp};else if(d.candidate&&typeof d.candidate.candidate==='string'&&d.candidate.candidate.length<2000)payload.candidate={candidate:d.candidate.candidate,sdpMid:d.candidate.sdpMid,sdpMLineIndex:d.candidate.sdpMLineIndex,usernameFragment:d.candidate.usernameFragment};else return;io.to(d.to).emit('voiceSignal',payload);});
 socket.on('disconnect',()=>{voice.delete(socket.id);voicePresence();players.delete(socket.id);io.emit('presence',[...players.values()]);});
});
server.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('ECO server ready'));
