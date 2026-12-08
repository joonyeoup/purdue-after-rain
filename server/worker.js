import { acceptsRoom } from './room.js';

export function isRoomPath(path){
  return path==='/room'||path==='/night-shift-room';
}

export default {
  fetch(request, env) {
    const path=new URL(request.url).pathname;
    if (!isRoomPath(path)) return env.ASSETS.fetch(request);
    if (!acceptsRoom(request.url,request.headers.get('Upgrade'),request.headers.get('Origin'))) {
      return new Response('The campus room requires a same-origin WebSocket.', { status: 403 });
    }
    if(path==='/night-shift-room')return env.NIGHT_SHIFT_ROOM.get(env.NIGHT_SHIFT_ROOM.idFromName('beta')).fetch(request);
    return env.ROOM.get(env.ROOM.idFromName('campus')).fetch(request);
  },
};
