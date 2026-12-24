import { addAfterEffect } from '@react-three/fiber';

export type Ratio = 'Original' | '3:4' | '9:16';

// The gift is inline SVG. Embed its local artwork once so it can be drawn on a clean canvas.
async function giftImage(svg: SVGSVGElement) {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const filter = svg.closest('main')?.querySelector('filter');
  if (filter) {
    copy.querySelector('defs')!.append(filter.cloneNode(true));
    copy.querySelector('rect:first-of-type')?.setAttribute('fill','transparent');
    for (const node of copy.querySelectorAll(':scope > g:not(.gift-float,.gift-reflection), .gift-float image:not([style]), .gift-reflection image:not([style])')) {
      node.setAttribute('filter','url(#'+filter.id+')');
    }
  }
  const art = copy.querySelector('image')!;
  const response = await fetch(art.href.baseVal);
  if (!response.ok) throw Error('Gift artwork unavailable');
  const responseBlob = await response.blob();
  const reader = new FileReader();
  const data = await new Promise<string>((resolve, reject) => {
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(responseBlob);
  });
  const image = document.createElementNS(svg.namespaceURI!, 'image');
  image.setAttribute('id','artwork');
  image.setAttribute('href',data);
  image.setAttribute('width','1672');
  image.setAttribute('height','941');
  for (const node of copy.querySelectorAll('image')) {
    const use = document.createElementNS(svg.namespaceURI!, 'use');
    for (const attr of node.attributes) use.setAttribute(attr.name,attr.value);
    use.setAttribute('href','#artwork');
    node.replaceWith(use);
  }
  copy.querySelector('defs')!.prepend(image);
  copy.setAttribute('width','1672');
  copy.setAttribute('height','941');
  const lid = copy.querySelector('.gift-float .gift-lid-motion');
  const body = copy.querySelector('.gift-float')!;
  copy.querySelectorAll('.gift-lid-motion,.gift-released-light,.gift-float').forEach(el => el.remove());
  const defs=copy.querySelector('defs')!;
  async function render(layer?: Element) {
    if (layer) copy.replaceChildren(defs,layer);
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
    await img.decode();
    return img;
  }
  const layers = [render(),render(body)];
  if (lid) layers.push(render(lid));
  return Promise.all(layers);
}

export function capture(frame: HTMLElement, ratio: Ratio, done: (files?: File[]) => void) {
  const canvas = document.createElement('canvas');
  const initial = frame.getBoundingClientRect();
  const scale = Math.min(1920 / Math.max(initial.width,initial.height), Math.max(1,devicePixelRatio));
  canvas.width = ratio === 'Original' ? 2*Math.round(initial.width*scale/2) : 1080;
  canvas.height = ratio === 'Original' ? 2*Math.round(initial.height*scale/2) : ratio === '3:4' ? 1440 : 1920;
  const ctx = canvas.getContext('2d', { alpha:false })!;
  const tree = frame.querySelector<HTMLCanvasElement>('.christmas-canvas canvas')!;
  const video = frame.querySelector('video')!;
  const separate = !video.hidden;
  const scene = document.createElement('canvas');
  scene.width = canvas.width;
  scene.height = ratio === 'Original' ? canvas.height : canvas.height * 0.6;
  const sceneContext = scene.getContext('2d', { alpha: false })!;
  const camera = document.createElement('canvas');
  camera.width = video.videoWidth;
  camera.height = video.videoHeight;
  const cameraContext = camera.getContext('2d', { alpha: false })!;
  cameraContext.setTransform(-1, 0, 0, 1, camera.width, 0);
  let gift: HTMLImageElement[] | undefined;
  let giftKey = '';
  let last = -Infinity;

  function draw(time: number) {
    if (time-last < 32) return;
    last = time;
    const svg = frame.querySelector<SVGSVGElement>('.spiral-opening svg, .gift-opening:not([data-phase="tracing"]) svg');
    if (svg?.parentElement?.classList.contains('gift-opening')) {
      const key = [frame.parentElement?.dataset.theme,svg.parentElement?.dataset.phase,svg.parentElement?.style.cssText].join();
      if (key !== giftKey) {
        giftKey=key;
        giftImage(svg).then(img=>{ if (key===giftKey) gift=img; }).catch(error=>{
          console.error('Gift capture failed',error);
          if (key===giftKey) gift=[];
        });
      }
      if (!gift) return;
    }
    const box = frame.getBoundingClientRect();
    const fit = Math.min(canvas.width/box.width, canvas.height/box.height);
    ctx.resetTransform();
    ctx.fillStyle='#030108';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(fit,0,0,fit,(canvas.width-box.width*fit)/2-box.x*fit,(canvas.height-box.height*fit)/2-box.y*fit);
    const area = frame.querySelector('.tree-area')!.getBoundingClientRect();
    ctx.save();
    ctx.beginPath();
    ctx.rect(area.x,area.y,area.width,area.height);
    ctx.clip();
    if (svg) {
      const r = svg.getBoundingClientRect();
      const dust = svg.querySelector('canvas');
      if (dust) {
        ctx.drawImage(dust,r.x,r.y,r.width,r.height);
      } else {
        if (gift?.length) {
          ctx.drawImage(gift[0],r.x,r.y,r.width,r.height);
          for (const [i,selector] of ['.gift-float','.gift-float .gift-lid-motion'].entries()) {
            const layer=svg.querySelector<SVGGElement>(selector);
            const m=layer?.getScreenCTM();
            if (!layer || !m || !gift[i+1]) continue;
            ctx.save();
            ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f);
            ctx.globalAlpha=Number(getComputedStyle(layer).opacity);
            ctx.drawImage(gift[i+1],0,0);
            ctx.restore();
          }
        }
      }
      const seed = svg.querySelector<SVGGElement>('.gift-released-light > g, foreignObject + g')?.getScreenCTM();
      if (seed) {
        const glow=ctx.createRadialGradient(seed.e,seed.f,0,seed.e,seed.f,30*seed.a);
        glow.addColorStop(0,'white');
        glow.addColorStop(.18,'#ffd2e7');
        glow.addColorStop(1,'#ff9bcc00');
        ctx.fillStyle=glow;
        ctx.fillRect(area.x,area.y,area.width,area.height);
      }
    } else if (tree.width && tree.height) {
      const r = tree.getBoundingClientRect();
      ctx.drawImage(tree,r.x,r.y,r.width,r.height);
    }
    const title=frame.querySelector<HTMLElement>('.greeting-reveal span');
    if (title) {
      const r=title.getBoundingClientRect(), style=getComputedStyle(title);
      ctx.font=style.fontStyle+' '+style.fontSize+' '+style.fontFamily;
      ctx.textBaseline='middle';
      ctx.shadowBlur=12;
      ctx.shadowColor=ctx.fillStyle=style.color;
      ctx.fillText(title.innerText,r.x,r.y+r.height/2,r.width);
      const heart = new Path2D(frame.querySelector('#greeting-heart-shape')?.getAttribute('d') || '');
      for (const icon of frame.querySelectorAll('.greeting-heart-cluster svg')) {
        const b=icon.getBoundingClientRect();
        ctx.save();
        ctx.translate(b.x,b.y);
        ctx.scale(b.width/32,b.height/32);
        ctx.globalAlpha=Number(getComputedStyle(icon).opacity);
        ctx.fillStyle=getComputedStyle(icon).stroke;
        ctx.strokeStyle=ctx.fillStyle;
        ctx.shadowColor=ctx.fillStyle;
        ctx.shadowBlur=10;
        ctx.fill(heart);
        ctx.lineWidth=1.5;
        ctx.stroke(heart);
        ctx.restore();
      }
    }
    for (const flake of frame.querySelectorAll('.snowfall i')) {
      const r=flake.getBoundingClientRect(),style=getComputedStyle(flake);
      ctx.globalAlpha=Number(style.opacity);
      ctx.fillStyle=style.color;
      ctx.beginPath();
      ctx.arc(r.x+r.width/2,r.y+r.height/2,r.width/2,0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
    // Copy the clean scene before compositing the camera, including in Original mode.
    if (!separate) return;
    const x = (canvas.width - area.width * fit) / 2;
    const y = (canvas.height - box.height * fit) / 2 + (area.y - box.y) * fit;
    sceneContext.fillStyle = '#030108';
    sceneContext.fillRect(0, 0, scene.width, scene.height);
    const wScene = area.width * fit, hScene = area.height * fit;
    sceneContext.drawImage(canvas, x, y, wScene, hScene,
      (scene.width - wScene) / 2, (scene.height - hScene) / 2, wScene, hScene);
    if (video.readyState>=2) {
      const factor = Math.min(camera.width / video.videoWidth, camera.height / video.videoHeight);
      const vw = video.videoWidth * factor, vh = video.videoHeight * factor;
      cameraContext.fillStyle = '#030108';
      cameraContext.fillRect(0, 0, camera.width, camera.height);
      cameraContext.drawImage(video, (camera.width-vw)/2, (camera.height-vh)/2, vw, vh);
      const r=video.getBoundingClientRect();
      const zoom=Math.max(r.width/video.videoWidth,r.height/video.videoHeight);
      const w=r.width/zoom,h=r.height/zoom;
      ctx.save();
      ctx.translate(r.right,r.top);
      ctx.scale(-1,1);
      ctx.beginPath();
      ctx.roundRect(0,0,r.width,r.height,parseFloat(getComputedStyle(video).borderRadius)||0);
      ctx.clip();
      ctx.drawImage(video,(video.videoWidth-w)/2,(video.videoHeight-h)/2,w,h,0,0,r.width,r.height);
      ctx.restore();
    }
  }

  const mimeType=['video/mp4;codecs=avc1.42E028','video/mp4','video/webm;codecs=vp8','video/webm']
    .find(type=>MediaRecorder.isTypeSupported(type));
  const sources = separate
    ? [['Combined', canvas], ['Camera', camera], ['Tree', scene]] as const
    : [['Tree', canvas]] as const;
  const streams: MediaStream[] = [];
  const recorders: MediaRecorder[] = [];
  const files: File[] = [];
  const id = Date.now();
  let unsubscribe: () => void = () => {};
  let closed = false;
  function dispose() {
    closed = true;
    unsubscribe();
    for (const recorder of recorders) {
      recorder.onstop = recorder.onerror = recorder.ondataavailable = null;
      if (recorder.state !== 'inactive') recorder.stop();
    }
    streams.forEach(stream => stream.getTracks().forEach(track => track.stop()));
  }
  function fail() {
    if (closed) return;
    dispose();
    done();
  }
  try {
    for (const [index, [name, source]] of sources.entries()) {
      const stream = source.captureStream(30);
      streams.push(stream);
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: index ? 5000000 : 8000000 });
      recorders.push(recorder);
      const chunks: Blob[] = [];
      recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      recorder.onerror = fail;
      recorder.onstop = () => {
        const type = chunks[0]?.type.split(';')[0];
        if (!type) return fail();
        const extension = type === 'video/mp4' ? 'mp4' : 'webm';
        files[index] = new File(chunks, ['LucyBot', id, name].join('-') + '.' + extension, { type });
        if (sources.every((_, i) => files[i])) {
          dispose();
          done(files);
        }
      };
    }
    recorders.forEach(recorder => recorder.start());
    unsubscribe = addAfterEffect(time => {
      if (recorders[0].state === 'recording') draw(time);
    });
    return {
      dispose,
      pause() { recorders.forEach(recorder => recorder.pause()); },
      resume() { recorders.forEach(recorder => recorder.resume()); },
      stop() { recorders.forEach(recorder => recorder.stop()); },
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
