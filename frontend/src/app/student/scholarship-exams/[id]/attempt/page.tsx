'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Flag,
  Maximize2,
  Mic,
  Send,
  ShieldAlert,
  Wifi,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ApiClientError } from '@/lib/api-client';
import {
  type CandidateAttemptPayload,
  scholarshipExamsService,
} from '@/services/scholarship-exams.service';

interface LocalAnswer {
  selectedOptionIds: string[];
  textAnswer: string;
  numericAnswer: string;
  isMarkedForReview: boolean;
}

interface SystemChecks {
  camera: boolean;
  mic: boolean;
  mediaRecorder: boolean;
  online: boolean;
  fullscreen: boolean;
  storage: boolean;
  singlePerson: boolean;
  lighting: boolean;
}

function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export default function StudentExamAttemptPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const examId = params.id;

  // Pre-exam system check & consent
  const [checks, setChecks] = useState<SystemChecks>({
    camera: false,
    mic: false,
    mediaRecorder: false,
    online: typeof navigator !== 'undefined' ? navigator.onLine : true,
    fullscreen: typeof document !== 'undefined' ? Boolean(document.documentElement.requestFullscreen) : false,
    storage: false,
    singlePerson: false,
    lighting: false,
  });
  const [checkingSystem, setCheckingSystem] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [recordingConsent, setRecordingConsent] = useState(false);
  const [proctoringConsent, setProctoringConsent] = useState(false);
  const [singleAttemptAck, setSingleAttemptAck] = useState(false);
  const [isMinor, setIsMinor] = useState(false);
  const [guardianName, setGuardianName] = useState('');
  const [guardianConsent, setGuardianConsent] = useState(false);

  // Live exam state
  const [starting, setStarting] = useState(false);
  const [attempt, setAttempt] = useState<CandidateAttemptPayload | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, LocalAnswer>>({});
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [remainingSec, setRemainingSec] = useState(0);
  const [warningCount, setWarningCount] = useState(0);
  const [maxWarnings, setMaxWarnings] = useState(3);
  const [warningModal, setWarningModal] = useState<{ count: number; details: string } | null>(null);
  const [terminatedReason, setTerminatedReason] = useState<string | null>(null);
  const [recordingActive, setRecordingActive] = useState(false);
  const [chunksUploaded, setChunksUploaded] = useState(0);
  const [alreadyAttemptedState, setAlreadyAttemptedState] = useState<{
    status: string;
    warningCount: number;
    maxWarnings: number;
    reason?: string | null;
  } | null>(null);
  const [checkingExisting, setCheckingExisting] = useState(true);
  const [personCount, setPersonCount] = useState(1);
  const [aiStatus, setAiStatus] = useState<'loading' | 'active' | 'fallback'>('loading');
  const [submitting, setSubmitting] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  const streamRef = useRef<MediaStream | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunkSeqRef = useRef(0);
  const pendingUploadsRef = useRef<Promise<unknown>[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const detectorRef = useRef<{ detect: (v: HTMLVideoElement) => { detections: unknown[] } } | null>(null);
  const lastVideoTimeRef = useRef(-1);
  const multiFrameCountRef = useRef(0);
  const noFaceCountRef = useRef(0);
  const darkFrameCountRef = useRef(0);
  const camDisconnectedRef = useRef(false);

  const stopMediaAndRecording = useCallback(async (attemptId?: string) => {
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') {
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, 4000);
        rec.addEventListener(
          'stop',
          () => {
            clearTimeout(timer);
            resolve();
          },
          { once: true },
        );
        try {
          if (rec.state === 'recording') rec.requestData();
          rec.stop();
        } catch {
          clearTimeout(timer);
          resolve();
        }
      });
    }
    recorderRef.current = null;
    setRecordingActive(false);

    if (pendingUploadsRef.current.length > 0) {
      await Promise.allSettled(pendingUploadsRef.current);
      pendingUploadsRef.current = [];
    }

    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }

    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }

    if (attemptId) {
      await scholarshipExamsService.finalizeRecording(examId, attemptId).catch(() => {});
    }
  }, [examId]);

  useEffect(() => {
    return () => {
      void stopMediaAndRecording();
    };
  }, [stopMediaAndRecording]);

  // Hard block on mount if student already submitted or was terminated
  useEffect(() => {
    let active = true;
    void scholarshipExamsService
      .checkEligibility(examId)
      .then((res) => {
        if (!active) return;
        if (res.hasAttempted && res.attemptStatus && res.attemptStatus !== 'IN_PROGRESS') {
          setAlreadyAttemptedState({
            status: res.attemptStatus,
            warningCount: res.warningCount ?? 0,
            maxWarnings: res.maxWarnings ?? 3,
            reason: res.terminationReason,
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingExisting(false);
      });
    return () => {
      active = false;
    };
  }, [examId]);

  const setVideoRef = useCallback((el: HTMLVideoElement | null) => {
    previewVideoRef.current = el;
    if (el && streamRef.current) {
      if (el.srcObject !== streamRef.current) {
        el.srcObject = streamRef.current;
      }
      void el.play().catch(() => {});
    }
  }, []);

  const attachStreamToVideo = useCallback((stream: MediaStream) => {
    const el = previewVideoRef.current;
    if (el) {
      if (el.srcObject !== stream) {
        el.srcObject = stream;
      }
      void el.play().catch(() => {});
    }
  }, []);

  // Re-attach live MediaStream whenever React mounts the live exam <video> element
  useEffect(() => {
    if (attempt && streamRef.current) {
      attachStreamToVideo(streamRef.current);
    }
  }, [attempt, attachStreamToVideo]);

  const runSystemCheck = async () => {
    setCheckingSystem(true);
    try {
      const storageRes = await scholarshipExamsService.checkStorageHealth(examId).catch(() => ({
        available: false,
      }));
      const mediaRecorderOk = typeof window !== 'undefined' && typeof MediaRecorder !== 'undefined';

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: true,
      });
      streamRef.current = stream;
      attachStreamToVideo(stream);

      const hasVideo = stream.getVideoTracks().some((t) => t.readyState === 'live');
      const hasAudio = stream.getAudioTracks().some((t) => t.readyState === 'live');

      // Web Audio microphone level monitor
      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);
      const dataArr = new Uint8Array(analyser.frequencyBinCount);
      const micTimer = setInterval(() => {
        analyser.getByteFrequencyData(dataArr);
        const avg = dataArr.reduce((a, b) => a + b, 0) / dataArr.length;
        setMicLevel(Math.min(100, Math.round(avg)));
      }, 250);
      setTimeout(() => clearInterval(micTimer), 60_000);

      // Lighting check via canvas brightness
      let lightingOk = true;
      if (previewVideoRef.current) {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 48;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(previewVideoRef.current, 0, 0, 64, 48);
          const pixels = ctx.getImageData(0, 0, 64, 48).data;
          let sum = 0;
          for (let i = 0; i < pixels.length; i += 4) {
            sum += (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3;
          }
          const avgBrightness = sum / (64 * 48);
          lightingOk = avgBrightness > 20;
        }
      }

      setChecks({
        camera: hasVideo,
        mic: hasAudio,
        mediaRecorder: mediaRecorderOk,
        online: navigator.onLine,
        fullscreen: Boolean(document.documentElement.requestFullscreen),
        storage: storageRes.available,
        singlePerson: hasVideo,
        lighting: lightingOk,
      });
      toast.success('System compatibility check completed.');
    } catch {
      toast.error('Camera and microphone permissions are required. Please allow access and retry.');
      setChecks((c) => ({ ...c, camera: false, mic: false }));
    } finally {
      setCheckingSystem(false);
    }
  };

  const reportViolation = useCallback(
    async (type: string, details: string, confidence?: number, detectedPersons?: number) => {
      if (!attempt || terminatedReason) return;
      try {
        const res = await scholarshipExamsService.logViolation(examId, {
          type,
          details,
          confidence,
          personCount: detectedPersons,
          sessionToken: attempt.sessionToken,
        });
        if (res.warningCount !== undefined) {
          setWarningCount(res.warningCount);
          setMaxWarnings(res.maxWarnings ?? 3);
        }
        if (res.terminated || res.autoEnded) {
          const reason =
            res.terminationReason ||
            'Your examination has been automatically ended after 3 confirmed violations.';
          setTerminatedReason(reason);
          setWarningModal(null);
          await stopMediaAndRecording(attempt.attemptId);
          return;
        }
        if (res.recorded && res.warningCount) {
          setWarningModal({ count: res.warningCount, details });
        }
      } catch {
        // ignore transient network errors
      }
    },
    [attempt, terminatedReason, examId, stopMediaAndRecording],
  );

  const handleFinalSubmit = useCallback(
    async (isAuto = false) => {
      if (!attempt || submitting || terminatedReason) return;
      setSubmitting(true);
      try {
        await stopMediaAndRecording(attempt.attemptId);
        await scholarshipExamsService.submitAttempt(examId, {
          sessionToken: attempt.sessionToken,
          idempotencyKey: `submit-${attempt.attemptId}`,
        });
        toast.success(isAuto ? 'Time expired — exam auto-submitted.' : 'Exam submitted successfully!');
        router.push(`/student/scholarship-exams/${examId}/result`);
      } catch (err) {
        toast.error(err instanceof ApiClientError ? err.message : 'Submission failed');
        setSubmitting(false);
      }
    },
    [attempt, submitting, terminatedReason, examId, router, stopMediaAndRecording],
  );

  const startRealRecording = useCallback(
    (attemptId: string, stream: MediaStream) => {
      if (typeof MediaRecorder === 'undefined') return;
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
        ? 'video/webm;codecs=vp8,opus'
        : 'video/webm';
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 350_000 });
      recorderRef.current = recorder;
      chunkSeqRef.current = 0;

      recorder.ondataavailable = (ev) => {
        if (!ev.data || ev.data.size === 0) return;
        const seq = chunkSeqRef.current++;
        const uploadPromise = scholarshipExamsService
          .uploadRecordingChunk(examId, attemptId, ev.data, seq, mimeType, 3_000)
          .then(() => {
            setChunksUploaded((n) => n + 1);
          })
          .catch(async () => {
            await new Promise((r) => setTimeout(r, 1500));
            return scholarshipExamsService
              .uploadRecordingChunk(examId, attemptId, ev.data, seq, mimeType, 3_000)
              .then(() => setChunksUploaded((n) => n + 1))
              .catch(() => {});
          });
        pendingUploadsRef.current.push(uploadPromise);
      };

      recorder.start(3_000); // Upload real video+audio chunk every 3 seconds
      setRecordingActive(true);
    },
    [examId],
  );

  const beginProctoredExam = async () => {
    setStarting(true);
    try {
      await scholarshipExamsService.saveExamConsent(examId, {
        recordingConsent,
        proctoringConsent,
        singleAttemptAck,
        isMinor,
        guardianName: isMinor ? guardianName : undefined,
        guardianConsent: isMinor ? guardianConsent : undefined,
      });

      const payload = await scholarshipExamsService.startOrResumeAttempt(examId, {
        rulesAccepted: true,
        deviceFingerprint: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 120) : undefined,
      });
      setAttempt(payload);
      setWarningCount(payload.warningCount ?? payload.violationCount ?? 0);
      setMaxWarnings(payload.maxWarnings ?? 3);

      const map: Record<string, LocalAnswer> = {};
      for (const a of payload.savedAnswers) {
        map[a.questionId] = {
          selectedOptionIds: a.selectedOptionIds ?? [],
          textAnswer: a.textAnswer ?? '',
          numericAnswer: a.numericAnswer !== null ? String(a.numericAnswer) : '',
          isMarkedForReview: a.isMarkedForReview,
        };
      }
      setAnswers(map);

      const serverOffset = new Date(payload.serverNow).getTime() - Date.now();
      setRemainingSec(
        Math.max(0, Math.floor((new Date(payload.deadlineAt).getTime() - (Date.now() + serverOffset)) / 1000)),
      );

      if (streamRef.current) {
        attachStreamToVideo(streamRef.current);
        startRealRecording(payload.attemptId, streamRef.current);
      }

      if (payload.exam.requireFullscreen && document.documentElement.requestFullscreen) {
        void document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Unable to start exam.');
    } finally {
      setStarting(false);
    }
  };

  // Load MediaPipe Face Detector lazily inside browser when attempt starts
  useEffect(() => {
    if (!attempt || terminatedReason) return;
    let cancelled = false;

    void (async () => {
      try {
        const vision = await import('@mediapipe/tasks-vision');
        const fileset = await vision.FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm',
        );
        const faceDetector = await vision.FaceDetector.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite',
          },
          runningMode: 'VIDEO',
          minDetectionConfidence: 0.5,
        });
        if (!cancelled) {
          detectorRef.current = {
            detect: (v) => faceDetector.detectForVideo(v, performance.now()),
          };
          setAiStatus('active');
        }
      } catch {
        if (!cancelled) {
          setAiStatus('fallback');
        }
      }
    })();

    const proctorInterval = setInterval(() => {
      const stream = streamRef.current;
      const vTrack = stream?.getVideoTracks()[0];
      if (!vTrack || vTrack.readyState !== 'live' || !vTrack.enabled) {
        if (!camDisconnectedRef.current) {
          camDisconnectedRef.current = true;
          void reportViolation(
            'CAMERA_DISCONNECTED',
            'Camera is disconnected, disabled, or blocked during the examination.',
          );
        }
        return;
      }
      camDisconnectedRef.current = false;

      const video = previewVideoRef.current;
      if (!video) return;
      if (video.srcObject !== stream) {
        video.srcObject = stream;
      }
      if (video.paused) {
        void video.play().catch(() => {});
      }
      if (video.readyState < 2) return;

      // 1. Camera obstruction (dark frame OR low-variance covered/taped lens check)
      const canvas = document.createElement('canvas');
      canvas.width = 48;
      canvas.height = 36;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, 48, 36);
        const px = ctx.getImageData(0, 0, 48, 36).data;
        const countPx = 48 * 36;
        let sum = 0;
        let sumSq = 0;
        for (let i = 0; i < px.length; i += 4) {
          const lum = (px[i] + px[i + 1] + px[i + 2]) / 3;
          sum += lum;
          sumSq += lum * lum;
        }
        const mean = sum / countPx;
        const variance = Math.max(0, sumSq / countPx - mean * mean);
        const stdDev = Math.sqrt(variance);

        if (mean < 18 || stdDev < 6) {
          darkFrameCountRef.current += 1;
          if (darkFrameCountRef.current >= 3) {
            darkFrameCountRef.current = 0;
            void reportViolation(
              'CAMERA_OBSTRUCTED',
              'Camera appears covered, blocked, or completely dark.',
            );
          }
        } else {
          darkFrameCountRef.current = 0;
        }
      }

      // 2. Local MediaPipe Face Detection (multi-person / no-face)
      if (detectorRef.current && video.currentTime !== lastVideoTimeRef.current) {
        lastVideoTimeRef.current = video.currentTime;
        try {
          const out = detectorRef.current.detect(video);
          const count = out.detections.length;
          setPersonCount(count);
          if (count > 1) {
            multiFrameCountRef.current += 1;
            noFaceCountRef.current = 0;
            if (multiFrameCountRef.current >= 2) {
              multiFrameCountRef.current = 0;
              void reportViolation(
                'MULTIPLE_PERSONS',
                `Detected ${count} people in camera frame.`,
                0.85,
                count,
              );
            }
          } else if (count === 0) {
            noFaceCountRef.current += 1;
            multiFrameCountRef.current = 0;
            if (noFaceCountRef.current >= 4) {
              noFaceCountRef.current = 0;
              void reportViolation(
                'FACE_NOT_VISIBLE',
                'Your face was not visible in the camera frame.',
                0.8,
                0,
              );
            }
          } else {
            multiFrameCountRef.current = 0;
            noFaceCountRef.current = 0;
          }
        } catch {
          // ignore transient frame error
        }
      }
    }, 1500);

    return () => {
      cancelled = true;
      clearInterval(proctorInterval);
    };
  }, [attempt, terminatedReason, reportViolation]);

  // Server-authoritative countdown & heartbeat
  useEffect(() => {
    if (!attempt || terminatedReason) return;
    const deadlineMs = new Date(attempt.deadlineAt).getTime();
    const timer = setInterval(() => {
      const left = Math.max(0, Math.floor((deadlineMs - Date.now()) / 1000));
      setRemainingSec(left);
      if (left <= 0) {
        clearInterval(timer);
        void handleFinalSubmit(true);
      }
    }, 1000);

    const hb = setInterval(() => {
      const camLive = streamRef.current?.getVideoTracks().some((t) => t.readyState === 'live') ?? false;
      const micLive = streamRef.current?.getAudioTracks().some((t) => t.readyState === 'live') ?? false;
      void scholarshipExamsService
        .sendAttemptHeartbeat(examId, {
          sessionToken: attempt.sessionToken,
          cameraStatus: camLive ? 'ACTIVE' : 'DISCONNECTED',
          micStatus: micLive ? 'ACTIVE' : 'DISCONNECTED',
          recordingStatus: recordingActive ? 'RECORDING' : 'STOPPED',
          personCount,
        })
        .then((res) => {
          setWarningCount(res.warningCount);
          setMaxWarnings(res.maxWarnings);
          if (res.status === 'TERMINATED') {
            setTerminatedReason('Your examination was terminated after reaching the maximum warnings.');
            void stopMediaAndRecording(attempt.attemptId);
          }
        })
        .catch(() => {});
    }, 15_000);

    return () => {
      clearInterval(timer);
      clearInterval(hb);
    };
  }, [attempt, terminatedReason, examId, recordingActive, personCount, handleFinalSubmit, stopMediaAndRecording]);

  // Tab switch, focus loss, copy/paste, right-click restrictions
  useEffect(() => {
    if (!attempt || terminatedReason) return;
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onVis = () => {
      if (attempt.exam.detectTabSwitch && document.hidden) {
        void reportViolation('TAB_SWITCH', 'Switched browser tab during examination.');
      }
    };
    const onFs = () => {
      if (attempt.exam.requireFullscreen && !document.fullscreenElement) {
        void reportViolation('FULLSCREEN_EXIT', 'Exited fullscreen mode during examination.');
      }
    };
    const onCopy = (e: ClipboardEvent) => {
      if (attempt.exam.blockCopyPaste) {
        e.preventDefault();
        void reportViolation('COPY_ATTEMPT', 'Copy attempt blocked.');
      }
    };
    const onContext = (e: MouseEvent) => {
      if (attempt.exam.blockRightClick) {
        e.preventDefault();
        void reportViolation('RIGHT_CLICK', 'Right-click blocked.');
      }
    };
    const onBlur = () => {
      if (attempt.exam.detectWindowBlur) {
        void reportViolation('WINDOW_BLUR', 'Browser window lost focus during examination.');
      }
    };
    const onPaste = (e: ClipboardEvent) => {
      if (attempt.exam.blockCopyPaste) {
        e.preventDefault();
        void reportViolation('PASTE_ATTEMPT', 'Paste attempt blocked.');
      }
    };
    const onCut = (e: ClipboardEvent) => {
      if (attempt.exam.blockCopyPaste) {
        e.preventDefault();
        void reportViolation('COPY_ATTEMPT', 'Cut attempt blocked.');
      }
    };
    const onVideoTrackEnded = () => {
      void reportViolation('CAMERA_DISCONNECTED', 'Camera stream was stopped or disconnected.');
    };
    const onAudioTrackEnded = () => {
      void reportViolation('MIC_DISCONNECTED', 'Microphone stream was stopped or disconnected.');
    };
    const vTracks = streamRef.current?.getVideoTracks() ?? [];
    const aTracks = streamRef.current?.getAudioTracks() ?? [];
    for (const t of vTracks) t.addEventListener('ended', onVideoTrackEnded);
    for (const t of aTracks) t.addEventListener('ended', onAudioTrackEnded);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVis);
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('copy', onCopy);
    document.addEventListener('paste', onPaste);
    document.addEventListener('cut', onCut);
    document.addEventListener('contextmenu', onContext);
    return () => {
      for (const t of vTracks) t.removeEventListener('ended', onVideoTrackEnded);
      for (const t of aTracks) t.removeEventListener('ended', onAudioTrackEnded);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVis);
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('paste', onPaste);
      document.removeEventListener('cut', onCut);
      document.removeEventListener('contextmenu', onContext);
    };
  }, [attempt, terminatedReason, reportViolation]);

  const persistAnswer = async (questionId: string, next: LocalAnswer) => {
    if (!attempt || terminatedReason) return;
    setAnswers((prev) => ({ ...prev, [questionId]: next }));
    setSaveStatus('saving');
    try {
      await scholarshipExamsService.saveAnswer(examId, {
        questionId,
        selectedOptionIds: next.selectedOptionIds,
        textAnswer: next.textAnswer || null,
        numericAnswer: next.numericAnswer !== '' ? Number(next.numericAnswer) : null,
        isMarkedForReview: next.isMarkedForReview,
        sessionToken: attempt.sessionToken,
      });
      setSaveStatus('saved');
    } catch {
      setSaveStatus('error');
    }
  };

  if (checkingExisting) {
    return (
      <div className="max-w-xl mx-auto py-12 text-center text-sm text-slate-500">
        Verifying examination eligibility...
      </div>
    );
  }

  if (alreadyAttemptedState) {
    return (
      <div className="max-w-xl mx-auto py-12">
        <Card className="p-8 text-center space-y-4 border-slate-300 bg-slate-50">
          <ShieldAlert className="h-12 w-12 text-slate-600 mx-auto" />
          <h1 className="text-2xl font-extrabold text-[#14254C]">
            {alreadyAttemptedState.status === 'TERMINATED'
              ? 'Examination Terminated'
              : 'Already Attempted'}
          </h1>
          <p className="text-sm text-slate-600">
            {alreadyAttemptedState.status === 'TERMINATED'
              ? `This attempt was automatically terminated after ${alreadyAttemptedState.warningCount}/${alreadyAttemptedState.maxWarnings} warnings. You cannot take this examination again.`
              : 'You have already submitted this examination. Only one attempt is permitted per student.'}
          </p>
          <div className="flex justify-center gap-3">
            <Button variant="outline" onClick={() => router.push('/student/scholarship-exams')}>
              Back to Exams
            </Button>
            <Button onClick={() => router.push(`/student/scholarship-exams/${examId}/result`)}>
              View Result
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Terminated Summary Screen (3/3 warnings)
  if (terminatedReason) {
    return (
      <div className="max-w-xl mx-auto py-12">
        <Card className="p-8 text-center space-y-4 border-rose-300 bg-rose-50/40">
          <ShieldAlert className="h-12 w-12 text-rose-600 mx-auto" />
          <h1 className="text-2xl font-extrabold text-rose-900">Examination Terminated</h1>
          <p className="text-sm text-rose-800">
            Your examination has been automatically ended because the maximum number of examination warnings ({maxWarnings}/{maxWarnings}) was reached. Your saved answers have been submitted, and your examination attempt is pending integrity review.
          </p>
          <p className="text-xs text-rose-700">{terminatedReason}</p>
          <Button onClick={() => router.push(`/student/scholarship-exams/${examId}/result`)}>
            View Status Summary
          </Button>
        </Card>
      </div>
    );
  }

  // Pre-Examination System Check & Informed Consent
  if (!attempt) {
    const allMandatoryOk =
      checks.camera && checks.mic && checks.mediaRecorder && checks.online && checks.storage;
    const allConsentOk =
      recordingConsent &&
      proctoringConsent &&
      singleAttemptAck &&
      (!isMinor || (guardianName.trim().length >= 2 && guardianConsent));

    return (
      <div className="max-w-3xl mx-auto py-6 space-y-5">
        <Card className="p-6 space-y-5 border-[#D3DEF0]">
          <div>
            <h1 className="text-xl font-extrabold text-[#14254C]">Pre-Examination System Check</h1>
            <p className="text-xs text-[#475569]">
              Your single examination attempt is NOT consumed during system checks. Complete all checks and consent to begin.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="rounded-xl overflow-hidden bg-slate-900 aspect-video relative border">
              <video ref={previewVideoRef} muted playsInline className="w-full h-full object-cover" />
              {!checks.camera && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-white/80 text-xs gap-2 p-4 text-center">
                  <Camera className="h-8 w-8" />
                  <span>Click &ldquo;Run System Check&rdquo; to verify camera &amp; microphone</span>
                </div>
              )}
            </div>

            <div className="space-y-2 text-xs">
              {[
                { label: 'Camera permission & live video', ok: checks.camera },
                { label: 'Microphone permission & live audio', ok: checks.mic },
                { label: 'MediaRecorder video/audio support', ok: checks.mediaRecorder },
                { label: 'Internet connectivity', ok: checks.online },
                { label: 'Private recording storage health', ok: checks.storage },
                { label: 'Sufficient lighting detected', ok: checks.lighting },
                { label: 'Fullscreen mode supported', ok: checks.fullscreen },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between p-2 rounded-lg border bg-slate-50">
                  <span>{item.label}</span>
                  {item.ok ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <XCircle className="h-4 w-4 text-slate-400" />
                  )}
                </div>
              ))}
              <div className="pt-1">
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="flex items-center gap-1"><Mic className="h-3.5 w-3.5" /> Mic Level</span>
                  <span>{micLevel}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                  <div className="h-full bg-[#2455D6] transition-all" style={{ width: `${micLevel}%` }} />
                </div>
              </div>
            </div>
          </div>

          <Button variant="outline" loading={checkingSystem} onClick={() => void runSystemCheck()}>
            <Camera className="h-4 w-4" />
            Run System Check
          </Button>

          <div className="space-y-2.5 pt-3 border-t text-xs text-[#475569]">
            <label className="flex items-start gap-2 cursor-pointer">
              <input type="checkbox" checked={recordingConsent} onChange={(e) => setRecordingConsent(e.target.checked)} className="mt-0.5" />
              <span>I give explicit informed consent for private video and audio recording during this examination session.</span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input type="checkbox" checked={proctoringConsent} onChange={(e) => setProctoringConsent(e.target.checked)} className="mt-0.5" />
              <span>I consent to automated AI-assisted person/face-presence monitoring and browser integrity checks.</span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input type="checkbox" checked={singleAttemptAck} onChange={(e) => setSingleAttemptAck(e.target.checked)} className="mt-0.5" />
              <span>I understand I have only <strong>1 attempt</strong> and <strong>3 confirmed warnings</strong> will automatically terminate the examination.</span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input type="checkbox" checked={isMinor} onChange={(e) => setIsMinor(e.target.checked)} className="mt-0.5" />
              <span>I am under 18 years old (requires guardian consent).</span>
            </label>
            {isMinor && (
              <div className="grid sm:grid-cols-2 gap-3 pl-5">
                <Input value={guardianName} onChange={(e) => setGuardianName(e.target.value)} placeholder="Parent / Guardian Full Name *" />
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={guardianConsent} onChange={(e) => setGuardianConsent(e.target.checked)} />
                  <span>Guardian approves recording &amp; proctoring</span>
                </label>
              </div>
            )}
          </div>

          <Button
            className="w-full"
            disabled={!allMandatoryOk || !allConsentOk}
            loading={starting}
            onClick={() => void beginProctoredExam()}
          >
            <Maximize2 className="h-4 w-4" />
            Start Proctored Examination
          </Button>
        </Card>
      </div>
    );
  }

  const question = attempt.questions[currentIndex];
  const currentAns: LocalAnswer = answers[question.id] ?? {
    selectedOptionIds: [],
    textAnswer: '',
    numericAnswer: '',
    isMarkedForReview: false,
  };
  const answeredCount = attempt.questions.filter((q) => {
    const a = answers[q.id];
    return a && (a.selectedOptionIds.length > 0 || a.textAnswer.trim() || a.numericAnswer !== '');
  }).length;
  const markedCount = attempt.questions.filter((q) => answers[q.id]?.isMarkedForReview).length;

  return (
    <div className="space-y-4 select-none">
      {/* Warning Modal (1/3 & 2/3) */}
      {warningModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-xl border-2 border-amber-400">
            <div className="flex items-center gap-2 text-amber-800">
              <AlertTriangle className="h-6 w-6" />
              <h2 className="text-lg font-extrabold">
                {warningModal.count === 1
                  ? `Warning 1 of ${maxWarnings}`
                  : `Warning ${warningModal.count} of ${maxWarnings} — Final Warning`}
              </h2>
            </div>
            <p className="text-sm text-slate-700">
              {warningModal.count === 1
                ? 'An examination rule violation has been detected. Please correct the issue immediately. Repeated violations may result in automatic examination termination.'
                : 'Another examination rule violation has been detected. One more confirmed violation will automatically end your examination.'}
            </p>
            <p className="text-xs text-slate-500 bg-slate-50 rounded-lg p-2.5 border">{warningModal.details}</p>
            <Button className="w-full" onClick={() => setWarningModal(null)}>
              I Understand &amp; Continue
            </Button>
          </div>
        </div>
      )}

      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D3DEF0] bg-white px-4 py-3 shadow-xs">
        <div>
          <h1 className="text-sm sm:text-base font-bold text-[#14254C]">{attempt.exam.title}</h1>
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569]">
            <span className="flex items-center gap-1">
              <Wifi className={`h-3.5 w-3.5 ${isOnline ? 'text-[#2455D6]' : 'text-rose-600'}`} />
              {isOnline ? 'Connected' : 'Offline'}
            </span>
            <span className="flex items-center gap-1 font-semibold text-rose-700">
              <span className={`h-2 w-2 rounded-full ${recordingActive ? 'bg-rose-600 animate-pulse' : 'bg-slate-400'}`} />
              {recordingActive ? `REC (${chunksUploaded} chunks)` : 'Not Recording'}
            </span>
            <span>Warnings: <strong className={warningCount > 0 ? 'text-amber-700' : ''}>{warningCount}/{maxWarnings}</strong></span>
            <span>{saveStatus === 'saving' ? 'Saving...' : saveStatus === 'saved' ? 'Saved' : 'Ready'}</span>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="px-3 py-1.5 rounded-lg font-mono text-sm font-bold bg-[#E8F0FF] text-[#14254C] border border-[#D3DEF0] flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-[#2455D6]" />
            {formatCountdown(remainingSec)}
          </div>
          <Button size="sm" loading={submitting} onClick={() => void handleFinalSubmit(false)}>
            <Send className="h-3.5 w-3.5" />
            Submit Exam
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-4 gap-4">
        <Card className="lg:col-span-3 p-5 space-y-4 border-[#D3DEF0]">
          <div className="flex items-center justify-between">
            <Badge variant="primary">Question {question.number} of {attempt.questions.length}</Badge>
            <span className="text-xs font-semibold text-[#475569]">+{question.marks} / -{question.negativeMarks}</span>
          </div>
          <p className="text-base font-medium text-[#14254C] whitespace-pre-line">{question.questionText}</p>
          {(question.questionType === 'MCQ_SINGLE' ||
            question.questionType === 'MCQ_MULTI' ||
            question.questionType === 'TRUE_FALSE') && (
            <div className="space-y-2">
              {question.options.map((opt) => {
                const selected = currentAns.selectedOptionIds.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      const nextIds =
                        question.questionType === 'MCQ_MULTI'
                          ? selected
                            ? currentAns.selectedOptionIds.filter((id) => id !== opt.id)
                            : [...currentAns.selectedOptionIds, opt.id]
                          : [opt.id];
                      void persistAnswer(question.id, { ...currentAns, selectedOptionIds: nextIds });
                    }}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition cursor-pointer ${
                      selected
                        ? 'bg-[#E8F0FF] border-[#2455D6] text-[#14254C] font-semibold'
                        : 'bg-white border-[#D3DEF0] hover:bg-slate-50'
                    }`}
                  >
                    <span className="font-bold mr-2">{opt.label}.</span>
                    {opt.optionText}
                  </button>
                );
              })}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-[#D3DEF0]/70">
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => void persistAnswer(question.id, { ...currentAns, isMarkedForReview: !currentAns.isMarkedForReview })}>
                <Flag className="h-3.5 w-3.5" />
                {currentAns.isMarkedForReview ? 'Unmark' : 'Mark Review'}
              </Button>
              <Button size="sm" variant="outline" onClick={() => void persistAnswer(question.id, { selectedOptionIds: [], textAnswer: '', numericAnswer: '', isMarkedForReview: false })}>
                Clear
              </Button>
            </div>
            <div className="flex gap-2">
              {attempt.exam.allowPrevNavigation && (
                <Button size="sm" variant="outline" disabled={currentIndex === 0} onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}>
                  Previous
                </Button>
              )}
              <Button size="sm" disabled={currentIndex >= attempt.questions.length - 1} onClick={() => setCurrentIndex((i) => Math.min(attempt.questions.length - 1, i + 1))}>
                Save &amp; Next
              </Button>
            </div>
          </div>
        </Card>

        {/* Right Panel: Live Proctoring Camera + Palette */}
        <div className="space-y-4">
          <Card className="p-3 space-y-2 border-[#D3DEF0]">
            <div className="rounded-lg overflow-hidden bg-slate-900 aspect-video relative">
              <video ref={setVideoRef} muted playsInline autoPlay className="w-full h-full object-cover" />
              <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/65 text-white text-[10px] font-semibold">
                Persons: {personCount}
              </span>
            </div>
            <p className="text-[11px] text-[#475569] text-center">
              {aiStatus === 'active'
                ? 'AI Face Detection Active • Stay centered'
                : aiStatus === 'loading'
                  ? 'Loading AI Face Detector...'
                  : 'Camera Obstruction Monitoring Active'}
            </p>
          </Card>

          <Card className="p-4 space-y-3 border-[#D3DEF0]">
            <div className="grid grid-cols-3 gap-1.5 text-[11px] text-center">
              <div className="p-1.5 rounded bg-[#E8F0FF] text-[#1942B5] font-semibold">{answeredCount}<span className="block font-normal">Saved</span></div>
              <div className="p-1.5 rounded bg-slate-100 text-slate-700 font-semibold">{attempt.questions.length - answeredCount}<span className="block font-normal">Left</span></div>
              <div className="p-1.5 rounded bg-amber-50 text-amber-800 font-semibold">{markedCount}<span className="block font-normal">Review</span></div>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {attempt.questions.map((q, idx) => {
                const a = answers[q.id];
                const done = a && (a.selectedOptionIds.length > 0 || a.textAnswer.trim() || a.numericAnswer !== '');
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-8 rounded text-xs font-bold border cursor-pointer ${
                      idx === currentIndex ? 'ring-2 ring-[#2455D6]' : ''
                    } ${
                      a?.isMarkedForReview
                        ? 'bg-amber-100 border-amber-300 text-amber-900'
                        : done
                          ? 'bg-[#E8F0FF] border-[#2455D6] text-[#14254C]'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {q.number}
                  </button>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
