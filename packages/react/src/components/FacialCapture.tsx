import { useState, useRef, useCallback, useEffect } from 'react'

export interface FacialCaptureResult {
  imageData: string // Base64 encoded image
  timestamp: number
  deviceInfo?: string
}

export interface FacialCaptureProps {
  onCapture: (result: FacialCaptureResult) => void
  onError: (error: string) => void
  onStatusChange?: (status: FacialCaptureStatus) => void
  autoStart?: boolean
  captureDelay?: number // milliseconds to wait before auto-capture
  showGuide?: boolean
}

export type FacialCaptureStatus =
  | 'idle'
  | 'requesting_permission'
  | 'ready'
  | 'countdown'
  | 'capturing'
  | 'processing'
  | 'completed'
  | 'error'

// Icons for the component
const Icons = {
  Camera: () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  ),
  Check: () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d="M5 12l5 5L20 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  AlertCircle: () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 8v4m0 4h.01" strokeLinecap="round" />
    </svg>
  ),
  Refresh: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M23 4v6h-6M1 20v-6h6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
}

export function FacialCapture({
  onCapture,
  onError,
  onStatusChange,
  autoStart = false,
  captureDelay = 3000,
  showGuide = true,
}: FacialCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const [status, setStatus] = useState<FacialCaptureStatus>('idle')
  const [countdown, setCountdown] = useState<number | null>(null)
  const [capturedImage, setCapturedImage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Update status and notify parent
  const updateStatus = useCallback((newStatus: FacialCaptureStatus) => {
    setStatus(newStatus)
    onStatusChange?.(newStatus)
  }, [onStatusChange])

  // Stop camera stream
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }, [])

  // Start camera stream
  const startCamera = useCallback(async () => {
    try {
      updateStatus('requesting_permission')
      setErrorMessage(null)

      // Request camera access with front camera preference
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      }

      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      streamRef.current = stream

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
        updateStatus('ready')
      }
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Failed to access camera'
      setErrorMessage(error)
      updateStatus('error')
      onError(error)
    }
  }, [updateStatus, onError])

  // Capture image from video
  const captureImage = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) {
      onError('Camera not initialized')
      return
    }

    updateStatus('capturing')

    const video = videoRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')

    if (!ctx) {
      onError('Failed to get canvas context')
      return
    }

    // Set canvas dimensions to match video
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight

    // Draw video frame to canvas (mirrored for selfie)
    ctx.translate(canvas.width, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(video, 0, 0)
    ctx.setTransform(1, 0, 0, 1, 0, 0)

    // Get base64 image
    const imageData = canvas.toDataURL('image/jpeg', 0.9)
    setCapturedImage(imageData)

    updateStatus('processing')

    // Simulate processing (in production, send to facial recognition service)
    setTimeout(() => {
      stopCamera()
      updateStatus('completed')

      const result: FacialCaptureResult = {
        imageData,
        timestamp: Date.now(),
        deviceInfo: navigator.userAgent,
      }
      onCapture(result)
    }, 1000)
  }, [updateStatus, onCapture, onError, stopCamera])

  // Start countdown and capture
  const startCapture = useCallback(() => {
    if (status !== 'ready') return

    updateStatus('countdown')
    let count = Math.ceil(captureDelay / 1000)
    setCountdown(count)

    const interval = setInterval(() => {
      count -= 1
      if (count <= 0) {
        clearInterval(interval)
        setCountdown(null)
        captureImage()
      } else {
        setCountdown(count)
      }
    }, 1000)
  }, [status, captureDelay, updateStatus, captureImage])

  // Reset and retry
  const retry = useCallback(() => {
    setCapturedImage(null)
    setErrorMessage(null)
    setCountdown(null)
    updateStatus('idle')
    startCamera()
  }, [updateStatus, startCamera])

  // Auto-start camera on mount if enabled
  useEffect(() => {
    if (autoStart) {
      startCamera()
    }
    return () => {
      stopCamera()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="cid-facial-capture">
      {/* Video preview / captured image */}
      <div className="cid-facial-viewport">
        {capturedImage ? (
          <img
            src={capturedImage}
            alt="Captured face"
            className="cid-facial-captured-image"
          />
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="cid-facial-video"
              style={{ transform: 'scaleX(-1)' }}
            />
            {showGuide && status === 'ready' && (
              <div className="cid-facial-guide">
                <div className="cid-facial-oval" />
              </div>
            )}
          </>
        )}

        {/* Canvas for capture (hidden) */}
        <canvas ref={canvasRef} style={{ display: 'none' }} />

        {/* Countdown overlay */}
        {countdown !== null && (
          <div className="cid-facial-countdown">
            <span>{countdown}</span>
          </div>
        )}

        {/* Status overlays */}
        {status === 'idle' && (
          <div className="cid-facial-overlay cid-facial-overlay--idle">
            <div className="cid-facial-icon">
              <Icons.Camera />
            </div>
            <p>Camera ready to start</p>
          </div>
        )}

        {status === 'requesting_permission' && (
          <div className="cid-facial-overlay cid-facial-overlay--loading">
            <div className="cid-spinner" />
            <p>Requesting camera access...</p>
          </div>
        )}

        {status === 'capturing' && (
          <div className="cid-facial-overlay cid-facial-overlay--capturing">
            <div className="cid-facial-flash" />
          </div>
        )}

        {status === 'processing' && (
          <div className="cid-facial-overlay cid-facial-overlay--processing">
            <div className="cid-spinner" />
            <p>Processing facial data...</p>
          </div>
        )}

        {status === 'completed' && (
          <div className="cid-facial-overlay cid-facial-overlay--success">
            <div className="cid-facial-icon cid-facial-icon--success">
              <Icons.Check />
            </div>
            <p>Capture successful</p>
          </div>
        )}

        {status === 'error' && (
          <div className="cid-facial-overlay cid-facial-overlay--error">
            <div className="cid-facial-icon cid-facial-icon--error">
              <Icons.AlertCircle />
            </div>
            <p>{errorMessage || 'An error occurred'}</p>
          </div>
        )}
      </div>

      {/* Instructions */}
      {showGuide && (status === 'ready' || status === 'countdown') && (
        <div className="cid-facial-instructions">
          <span>
            <Icons.Check /> Good lighting
          </span>
          <span>
            <Icons.Check /> Face the camera
          </span>
          <span>
            <Icons.Check /> Remove glasses
          </span>
        </div>
      )}

      {/* Action buttons */}
      <div className="cid-facial-actions">
        {status === 'idle' && (
          <button
            type="button"
            className="cid-btn cid-btn--primary cid-btn--full"
            onClick={startCamera}
          >
            <Icons.Camera /> Start Camera
          </button>
        )}

        {status === 'ready' && (
          <button
            type="button"
            className="cid-btn cid-btn--primary cid-btn--full"
            onClick={startCapture}
          >
            <Icons.Camera /> Capture Photo
          </button>
        )}

        {status === 'error' && (
          <button
            type="button"
            className="cid-btn cid-btn--secondary cid-btn--full"
            onClick={retry}
          >
            <Icons.Refresh /> Try Again
          </button>
        )}

        {status === 'completed' && (
          <button
            type="button"
            className="cid-btn cid-btn--secondary cid-btn--full"
            onClick={retry}
          >
            <Icons.Refresh /> Retake Photo
          </button>
        )}
      </div>
    </div>
  )
}

export default FacialCapture
