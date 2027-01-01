import type {
  Command,
  WorkerEvent,
} from '../src/features/web-client/worker/contract';
import { devices } from './fixtures';

// The real session pane consumes these events. No network worker is started.
// Only the device label is painted. Input, files, clipboard and audio are ignored.
export async function createSessionWorker() {
  const { port1, port2 } = new MessageChannel();
  const send = (event: WorkerEvent) =>
    port2.postMessage(event, event.type === 'frame' ? [event.frame] : []);
  port2.onmessage = ({ data }: MessageEvent<Command>) => {
    const { generation, type } = data;
    if (type === 'shutdown') send({ type: 'shutdown-complete', generation });
    if (type === 'disconnect')
      send({ type: 'state', state: 'closed', generation });
    if (type !== 'connect') return;
    const device = devices.find((d) => d.id === data.id);
    const hostname = device?.info?.device_name ?? 'Demo';
    const width = 1280,
      height = 720;
    send({ type: 'state', state: 'connected', generation });
    send({
      type: 'peer',
      generation,
      peer: {
        hostname,
        platform: device?.info?.os,
        version: device?.info?.version,
        displays: [{ width, height, x: 0, y: 0 }],
      },
    });
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, '#091734');
    bg.addColorStop(1, '#1269b2');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#ffffff18';
    for (let i = 0; i < 28; i++) {
      ctx.beginPath();
      ctx.ellipse(1020, 680, 480 + i * 12, 210 + i * 6, -0.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8bd9ff';
    ctx.font = '22px system-ui';
    ctx.fillText('RustDesk Console   /   DEMO', 640, 278);
    ctx.font = '600 52px system-ui';
    ctx.fillStyle = 'white';
    ctx.fillText(hostname, 640, 365);
    ctx.font = '22px system-ui';
    ctx.fillStyle = '#c7e5ff';
    ctx.fillText(
      document.documentElement.lang.startsWith('zh') ||
        localStorage.getItem('umi_locale')?.startsWith('zh')
        ? '模拟会话 · 未连接实际设备'
        : 'Simulated session · No device connected',
      640,
      430,
    );
    send({
      type: 'frame',
      generation,
      displayGeneration: 0,
      frame: new VideoFrame(canvas, { timestamp: 0 }),
    });
  };
  send({
    type: 'ready',
    generation: 0,
    secureContext: true,
    videoDecoder: typeof VideoFrame !== 'undefined',
  });
  return Object.assign(port1, {
    terminate() {
      port1.close();
      port2.close();
    },
  });
}
