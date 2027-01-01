// Verschlüsselte Leitung über öffentliche Relays (MQTT, dazu Nostr auf Port 443). Der Code aus dem QR-Link ist der Schlüssel.
import { connect } from './mqtt.js';
import { connect as connectNostr } from './nostr.js';

const KANAL = 'driftcrew-v1';
const RELAYS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const NOSTR = ['wss://relay.primal.net', 'wss://nos.lol', 'wss://relay.snort.social'];

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const hash = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
export const neuerCode = () => b64(crypto.getRandomValues(new Uint8Array(12))).replaceAll('+', '-').replaceAll('/', '_');

/** `ich` ist 'tv' oder 'handy'. Liefert send(nachricht, art): Bei Stau zählt je `art` nur die neueste. */
export async function verbinde(code, ich, { onMessage, onState }) {
  const du = ich === 'tv' ? 'handy' : 'tv';
  const id = Array.from((await hash('id ' + code)).slice(0, 8), (v) => v.toString(16).padStart(2, '0')).join('');
  const key = await crypto.subtle.importKey('raw', await hash('key ' + code), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const gesehen = new Set(), relays = [];

  const empfangen = async (_, text) => {
    try {
      const { iv, data } = JSON.parse(text);
      if (gesehen.has(iv)) return;
      const m = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, key, unb64(data))));
      if (gesehen.has(iv) || m.an !== ich || Math.abs(Date.now() - m.ts) > 600000) return;
      gesehen.add(iv);
      if (gesehen.size > 5000) gesehen.delete(gesehen.values().next().value);
      onMessage(m);
    } catch (e) { if (!(e instanceof SyntaxError || e instanceof DOMException)) console.error(e); }
  };
  const state = () => onState(relays.some((r) => r.ready));
  const topic = (wer) => `${KANAL}/${wer}/${id}`;
  for (const url of RELAYS) relays.push(connect(url, [topic(ich)], empfangen, state));
  relays.push(connectNostr(NOSTR, [topic(ich)], empfangen, state));

  return async (m, art) => {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify({ ...m, an: du, ts: Date.now() })));
    const text = JSON.stringify({ iv: b64(iv), data: b64(data) });
    for (const r of relays) r.send(topic(du), text, art);
  };
}
