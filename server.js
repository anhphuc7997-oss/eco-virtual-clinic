import express from 'express';
import {createServer} from 'node:http';
import {Server} from 'socket.io';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.dirname(fileURLToPath(import.meta.url));
const app=express(), server=createServer(app), io=new Server(server,{maxHttpBufferSize:8192});
app.use(express.static(path.join(root,'public')));
app.use('/three',express.static(path.join(root,'node_modules/three/build')));
app.get('/health',(req,res)=>res.send('OK'));
const players=new Map();
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
io.on('connection',socket=>{
 if(players.size>=30){socket.emit('full');socket.disconnect(true);return;}
 const p={id:socket.id,name:'Khách',x:0,z:6,color:Math.floor(Math.random()*0xffffff)};players.set(socket.id,p);
 socket.emit('init',{id:socket.id,players:[...players.values()]});io.emit('presence',[...players.values()]);
 socket.on('join',name=>{if(typeof name==='string'){p.name=name.trim().slice(0,24)||'Khách';io.emit('presence',[...players.values()]);}});
 let last=0;socket.on('move',v=>{if(!v||!Number.isFinite(v.x)||!Number.isFinite(v.z)||Date.now()-last<40)return;last=Date.now();p.x=clamp(v.x,-8.5,8.5);p.z=clamp(v.z,-6.5,7.5);socket.broadcast.emit('move',p);});
 let chatAt=0;socket.on('chat',msg=>{if(typeof msg!=='string'||Date.now()-chatAt<900)return;chatAt=Date.now();msg=msg.trim().slice(0,250);if(msg)io.emit('chat',{name:p.name,msg});});
 socket.on('disconnect',()=>{players.delete(socket.id);io.emit('presence',[...players.values()]);});
});
server.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('ECO server ready'));
