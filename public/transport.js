// Lives in the outer window on Pages. Only replace the callbacks on a hot swap.
import { verbinde } from "./lib/netz.js";

let room;
export function bindRoom(code, host, onMessage, onState) {
  if (!room) {
    const channel = new BroadcastChannel("driftcrew-" + code);
    room = { code, host, online: false, channel };
    channel.onmessage = (e) => room.onMessage(e.data);
    verbinde(code, host ? "tv" : "handy", {
      onMessage: (m) => room.onMessage(m),
      onState: (v) => {
        room.online = v;
        room.onState(v);
      },
    })
      .then((send) => {
        room.relay = send;
      })
      .catch(console.error);
  }
  if (room.code !== code || room.host !== host) throw Error("Room changed");
  room.onMessage = onMessage;
  room.onState = onState;
  onState(room.online);
  return send;
}
function send(m) {
  room.channel.postMessage(m);
  room.relay?.(
    m,
    m.state
      ? "state"
      : !m.action?.type
        ? "hello"
        : ["walk", "go"].includes(m.action.type)
          ? "motion"
          : "action",
  );
}
