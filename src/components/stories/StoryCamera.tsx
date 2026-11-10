import { Camera, RefreshCw, Image as ImageIcon, Video } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Alert from '@/components/Alert';
import Button from '@/components/Button';

type Facing = 'user' | 'environment';
type CaptureMode = 'photo' | 'video';
type CameraStatus = 'starting' | 'ready' | 'denied' | 'unavailable' | 'error';

const MAX_RECORD_MS = 30_000;
const VIDEO_TYPES = ['video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];

type StoryCameraProps = {
  onCapture: (file: File) => void;
  onUseGallery: () => void;
};

async function openStream(facing: Facing): Promise<MediaStream> {
  try {
    return await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing }, audio: true });
  } catch (err) {
    if (err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) throw err;
    return navigator.mediaDevices.getUserMedia({ video: { facingMode: facing }, audio: false });
  }
}

function isPermissionError(err: unknown): boolean {
  return err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
}

function pickVideoType(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  return VIDEO_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
}

export default function StoryCamera({ onCapture, onUseGallery }: StoryCameraProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const stopTimerRef = useRef<number | null>(null);
  const [facing, setFacing] = useState<Facing>('environment');
  const [mode, setMode] = useState<CaptureMode>('photo');
  const [status, setStatus] = useState<CameraStatus>('starting');
  const [attempt, setAttempt] = useState(0);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('unavailable');
      return;
    }
    let cancelled = false;
    setStatus('starting');
    openStream(facing)
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => undefined);
        }
        setStatus('ready');
      })
      .catch((err: unknown) => {
        if (!cancelled) setStatus(isPermissionError(err) ? 'denied' : 'error');
      });
    return () => {
      cancelled = true;
    };
  }, [facing, attempt]);

  useEffect(() => {
    return () => {
      if (stopTimerRef.current) window.clearTimeout(stopTimerRef.current);
      const recorder = recorderRef.current;
      if (recorder) {
        recorder.onstop = null;
        if (recorder.state !== 'inactive') recorder.stop();
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  function capturePhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) {
      setError('The camera is still starting. Try again in a moment.');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    if (!context) {
      setError("Couldn't capture this photo. Try again or choose one from your gallery.");
      return;
    }
    if (facing === 'user') {
      context.translate(canvas.width, 0);
      context.scale(-1, 1);
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError("Couldn't capture this photo. Try again or choose one from your gallery.");
          return;
        }
        onCapture(new File([blob], 'story-photo.jpg', { type: 'image/jpeg' }));
      },
      'image/jpeg',
      0.92
    );
  }

  function startRecording() {
    const stream = streamRef.current;
    if (!stream || typeof MediaRecorder === 'undefined') {
      setError('Video recording is not supported in this browser. Take a photo or choose from your gallery.');
      return;
    }
    const mimeType = pickVideoType();
    const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    chunksRef.current = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunksRef.current.push(event.data);
    };
    recorder.onstop = () => {
      const type = (recorder.mimeType || mimeType || 'video/webm').split(';')[0];
      const blob = new Blob(chunksRef.current, { type });
      chunksRef.current = [];
      const extension = type === 'video/mp4' ? 'mp4' : 'webm';
      onCapture(new File([blob], `story-video.${extension}`, { type }));
    };
    recorder.start();
    recorderRef.current = recorder;
    setRecording(true);
    stopTimerRef.current = window.setTimeout(stopRecording, MAX_RECORD_MS);
  }

  function stopRecording() {
    if (stopTimerRef.current) {
      window.clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }
    const recorder = recorderRef.current;
    recorderRef.current = null;
    setRecording(false);
    if (recorder && recorder.state !== 'inactive') recorder.stop();
  }

  function handleShutter() {
    setError(null);
    if (mode === 'photo') capturePhoto();
    else if (recording) stopRecording();
    else startRecording();
  }

  function handleSwitchCamera() {
    setError(null);
    setFacing((current) => (current === 'user' ? 'environment' : 'user'));
  }

  if (status === 'denied') {
    return (
      <div className="space-y-4 p-5 text-center">
        <Alert>
          Camera access is blocked. Allow camera and microphone for this site in your browser settings, then try again.
        </Alert>
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button variant="secondary" onClick={() => setAttempt((value) => value + 1)}>
            Try camera again
          </Button>
          <Button onClick={onUseGallery}>
            <ImageIcon className="h-4 w-4" aria-hidden />
            Choose from gallery
          </Button>
        </div>
      </div>
    );
  }

  if (status === 'unavailable' || status === 'error') {
    return (
      <div className="space-y-4 p-5 text-center">
        <Alert>
          {status === 'unavailable'
            ? 'The camera is not available on this device. You can still add a photo or video from your gallery.'
            : "Couldn't start the camera. Try again or choose a file from your gallery."}
        </Alert>
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          {status === 'error' && (
            <Button variant="secondary" onClick={() => setAttempt((value) => value + 1)}>
              Try again
            </Button>
          )}
          <Button onClick={onUseGallery}>
            <ImageIcon className="h-4 w-4" aria-hidden />
            Choose from gallery
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative aspect-[9/16] max-h-[60dvh] w-full overflow-hidden rounded-2xl bg-black">
        <video
          ref={videoRef}
          muted
          playsInline
          className={`h-full w-full object-cover ${facing === 'user' ? '-scale-x-100' : ''}`}
          aria-label="Camera preview"
        />
        {status === 'starting' && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-ink-300">Starting camera...</div>
        )}
        {recording && (
          <span className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white">
            <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" aria-hidden />
            Recording
          </span>
        )}
      </div>

      {error && <Alert>{error}</Alert>}

      <div className="flex justify-center gap-2" role="group" aria-label="Capture mode">
        {(['photo', 'video'] as const).map((option) => (
          <button
            key={option}
            type="button"
            disabled={recording}
            onClick={() => setMode(option)}
            aria-pressed={mode === option}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${
              mode === option ? 'bg-white text-ink-950' : 'border border-white/15 text-ink-200 hover:bg-white/5'
            }`}
          >
            {option === 'photo' ? <Camera className="h-4 w-4" aria-hidden /> : <Video className="h-4 w-4" aria-hidden />}
            {option === 'photo' ? 'Photo' : 'Video'}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onUseGallery}
          disabled={recording}
          aria-label="Choose from gallery"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 text-ink-100 transition hover:bg-white/5 disabled:opacity-50"
        >
          <ImageIcon className="h-5 w-5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={handleShutter}
          disabled={status !== 'ready'}
          aria-label={mode === 'photo' ? 'Take photo' : recording ? 'Stop recording' : 'Start recording'}
          className="flex h-[72px] w-[72px] items-center justify-center rounded-full border-4 border-white transition active:scale-95 disabled:opacity-50"
        >
          <span
            className={`block rounded-full transition-all ${
              mode === 'video' && recording ? 'h-6 w-6 rounded-md bg-red-500' : mode === 'video' ? 'h-12 w-12 bg-red-500' : 'h-12 w-12 bg-white'
            }`}
            aria-hidden
          />
        </button>
        <button
          type="button"
          onClick={handleSwitchCamera}
          disabled={recording || status !== 'ready'}
          aria-label="Switch camera"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 text-ink-100 transition hover:bg-white/5 disabled:opacity-50"
        >
          <RefreshCw className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </div>
  );
}
