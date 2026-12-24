import { useEffect, useRef, useState } from 'react';
import { capture, type Ratio } from './capture';

type Props = {
  zh: boolean;
  ratio: Ratio;
  select: (ratio: Ratio) => void;
  open: boolean;
  toggle: () => void;
  cameraOn: boolean;
  toggleCamera: () => void;
};

export default function Recording({ zh, ratio, select, open, toggle, cameraOn, toggleCamera }: Props) {
  const session = useRef<ReturnType<typeof capture>>();
  const [state, setState] = useState<RecordingState | 'saving'>('inactive');
  const [output, setOutput] = useState<{ file: File; url: string }[]>();
  const t = (en: string, cn: string) => zh ? cn : en;
  const errors = {
    save: t('No video saved. Please try again.', '未保存视频，请重试。'),
    camera: t('Camera not ready. Allow camera access or turn Camera off for tree only.', '请允许访问摄像头，或关闭摄像头只录圣诞树。'),
    record: t('Recording unavailable. Try another browser.', '无法录制，请尝试其他浏览器。'),
    share: t('Use Export to download.', '请点击导出下载视频。'),
  };
  const [error, setError] = useState<keyof typeof errors>();
  const [seconds, setSeconds] = useState(0);
  const active = state !== 'inactive';
  const supported = typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream;

  useEffect(() => () => session.current?.dispose(), []);
  useEffect(() => () => { output?.forEach(item => URL.revokeObjectURL(item.url)); }, [output]);

  useEffect(() => {
    if (state !== 'recording') return;
    const timer = window.setInterval(() => setSeconds(previous => previous + 1), 1000);
    return () => window.clearInterval(timer);
  }, [state]);

  function finish(files?: File[]) {
    session.current = undefined;
    setState('inactive');
    if (!files) {
      setError('save');
      return;
    }
    const clips = files.map(file => ({ file, url: URL.createObjectURL(file) }));
    setOutput(clips);
    clips.forEach(download);
  }

  function download({file, url}: {file: File; url: string}) {
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    link.click();
  }

  function record() {
    setError(undefined);
    try {
      const frame = document.querySelector<HTMLElement>('.composition')!;
      const camera = frame.querySelector('video')!;
      if (!camera.hidden && (camera.readyState < 2 || !camera.videoWidth)) {
        setError('camera');
        return;
      }
      session.current = capture(frame, ratio, finish);
      setOutput(undefined);
      setSeconds(0);
      setState('recording');
    } catch {
      setError('record');
    }
  }

  function pause() {
    if (state === 'recording') {
      session.current!.pause();
      setState('paused');
    } else {
      session.current!.resume();
      setState('recording');
    }
  }

  const files = output?.map(item => item.file);
  return <>
    <button type="button" aria-expanded={open} aria-controls="recording-panel" onClick={toggle}>
      {active && <i className="record-dot" />} {state === 'paused' ? t('Paused', '已暂停') : t('Recording', '录制')}
    </button>
    <section id="recording-panel" hidden={!open} aria-label={t('Recording', '录制')}>
      <div className="record-label camera-row">
        <span>{t('Camera', '摄像头')}</span>
        <button type="button" role="switch" aria-label={t('Camera', '摄像头')} aria-checked={cameraOn}
          aria-controls="gesture-preview" disabled={active} onClick={toggleCamera}>
          {cameraOn ? t('On', '开') : t('Off', '关')}
        </button>
      </div>
      <div className="record-label">{t('Aspect Ratio', '画面比例')}
        {active && <span>{String(Math.floor(seconds / 60)).padStart(2,'0')}:{String(seconds % 60).padStart(2,'0')}</span>}
      </div>
      <div className="record-row">
        {(['Original','3:4','9:16'] as const).map(value =>
          <button key={value} type="button" disabled={active} aria-pressed={ratio===value}
            onClick={() => select(value)}>{value === 'Original' ? t('Original', '原比例') : value}</button>)}
      </div>
      <div className="record-row">
        {!active ? <button className="record-start" disabled={!supported} onClick={record}><i className="record-dot" /> {t('Record', '开始录制')}</button>
          : <button disabled={state==='saving'} onClick={pause}>{state==='paused'?t('Resume', '继续'):t('Pause', '暂停')}</button>}
        <button disabled={(!active && !output) || state==='saving'} onClick={()=>{
          if (output) return output.forEach(download);
          session.current!.stop();
          setState('saving');
        }}>{state==='saving'?t('Saving…', '保存中…'):t('Export', '导出')}</button>
        {files && navigator.canShare?.({files}) && <button onClick={()=>{
          navigator.share({files}).catch(e=>{if(e.name!=='AbortError') setError('share');});
        }}>{t('Share', '分享')}</button>}
      </div>
      {output && output.length > 1 && <div className="record-row" aria-label={t('Download individual clips', '单独下载视频')}>
        {output.map(({ file, url }, index) => <a key={file.name} download={file.name} href={url}>
          {(zh ? ['合成', '人像', '圣诞树'] : ['Combined', 'Camera', 'Tree'])[index]}
        </a>)}
      </div>}
      {(!supported || error) && <p role="alert">{error ? errors[error] : t('Recording unavailable in this browser.', '此浏览器不支持录制。')}</p>}
    </section>
  </>;
}
