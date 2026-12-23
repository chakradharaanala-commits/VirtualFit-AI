import { useRef, useState } from 'react'
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision'
import './Camera.css'

function Camera() {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const landmarkerRef = useRef(null)
  const animationRef = useRef(null)
  const garmentImageRef = useRef(null)

  const [isCameraOn, setIsCameraOn] = useState(false)
  const [error, setError] = useState('')
  const [uploadStatus, setUploadStatus] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [poseStatus, setPoseStatus] = useState('')

  const queryParams = new URLSearchParams(window.location.search)
  const productImageUrl = queryParams.get('productImage')

  const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
  ).replace(/\/$/, '')

  // Load selected garment image
  const loadGarmentImage = () => {
    if (!productImageUrl) return

    const image = new Image()
    image.crossOrigin = 'anonymous'

    image.onload = () => {
      garmentImageRef.current = image
    }

    image.onerror = () => {
      console.error('Unable to load garment image.')
      setError('Unable to load the selected garment image. The shopping website may be blocking access.')
    }

    image.src = productImageUrl
  }

  // Draw garment and body landmarks
  const drawPose = (landmarks) => {
    const canvas = canvasRef.current
    const video = videoRef.current

    if (!canvas || !video) return

    const ctx = canvas.getContext('2d')

    if (
      canvas.width !== video.videoWidth ||
      canvas.height !== video.videoHeight
    ) {
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height)

    if (!landmarks) return

    const leftShoulder = landmarks[11]
    const rightShoulder = landmarks[12]
    const leftHip = landmarks[23]
    const rightHip = landmarks[24]

    const visible = [leftShoulder, rightShoulder, leftHip, rightHip]
      .every(point => point && point.visibility > 0.5)

    // Draw garment overlay
    const garment = garmentImageRef.current

    if (visible && garment && garment.complete && garment.naturalWidth > 0) {
      const shoulderWidth = Math.abs(
        rightShoulder.x - leftShoulder.x
      ) * canvas.width

      const shoulderCenterX =
        ((leftShoulder.x + rightShoulder.x) / 2) * canvas.width

      const shoulderCenterY =
        ((leftShoulder.y + rightShoulder.y) / 2) * canvas.height

      const hipCenterY =
        ((leftHip.y + rightHip.y) / 2) * canvas.height

      const garmentWidth = shoulderWidth * 2.1
      const garmentHeight = Math.max(
        (hipCenterY - shoulderCenterY) * 1.35,
        garmentWidth * 0.8
      )

      const garmentX = shoulderCenterX - garmentWidth / 2
      const garmentY = shoulderCenterY - garmentHeight * 0.12

      ctx.save()
      ctx.globalAlpha = 0.85

      ctx.drawImage(
        garment,
        garmentX,
        garmentY,
        garmentWidth,
        garmentHeight
      )

      ctx.restore()
    }

    // Draw body connections
    const connections = PoseLandmarker.POSE_CONNECTIONS

    ctx.strokeStyle = '#00ff66'
    ctx.lineWidth = 4

    for (const connection of connections) {
      const start = landmarks[connection.start]
      const end = landmarks[connection.end]

      if (!start || !end) continue

      if (start.visibility < 0.5 || end.visibility < 0.5) continue

      ctx.beginPath()
      ctx.moveTo(
        start.x * canvas.width,
        start.y * canvas.height
      )
      ctx.lineTo(
        end.x * canvas.width,
        end.y * canvas.height
      )
      ctx.stroke()
    }

    // Draw body landmarks
    for (const point of landmarks) {
      if (point.visibility < 0.5) continue

      ctx.beginPath()
      ctx.arc(
        point.x * canvas.width,
        point.y * canvas.height,
        6,
        0,
        2 * Math.PI
      )

      ctx.fillStyle = '#ffcc00'
      ctx.fill()
    }
  }

  // Start MediaPipe
  const startPoseDetection = async () => {
    try {
      setPoseStatus('Loading MediaPipe pose model...')

      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm'
      )

      const landmarker = await PoseLandmarker.createFromOptions(
        vision,
        {
          baseOptions: {
            modelAssetPath: '/models/pose_landmarker_lite.task'
          },
          runningMode: 'VIDEO',
          numPoses: 1
        }
      )

      landmarkerRef.current = landmarker

      setPoseStatus('Body tracking is active.')

      const detect = () => {
        const video = videoRef.current

        if (
          video &&
          video.readyState >= 2 &&
          landmarkerRef.current
        ) {
          const results = landmarkerRef.current.detectForVideo(
            video,
            performance.now()
          )

          if (results.landmarks.length > 0) {
            drawPose(results.landmarks[0])
          } else {
            drawPose(null)
          }
        }

        animationRef.current = requestAnimationFrame(detect)
      }

      detect()

    } catch (err) {
      console.error('MediaPipe error:', err)
      setPoseStatus('')
      setError('Unable to load the body tracking model. Check your internet connection and model file.')
    }
  }

  // Start camera
  const startCamera = async () => {
    try {
      setError('')
      setUploadStatus('')
      setPoseStatus('Starting camera...')

      loadGarmentImage()

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: 1280,
          height: 720
        },
        audio: false
      })

      streamRef.current = stream
      videoRef.current.srcObject = stream

      await videoRef.current.play()

      setIsCameraOn(true)

      await startPoseDetection()

    } catch (err) {
      console.error(err)
      setError('Unable to access camera or initialize tracking.')
      setPoseStatus('')
    }
  }

  // Stop camera
  const stopCamera = () => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current)
      animationRef.current = null
    }

    if (landmarkerRef.current) {
      landmarkerRef.current.close()
      landmarkerRef.current = null
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null
    }

    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d')
      ctx.clearRect(
        0,
        0,
        canvasRef.current.width,
        canvasRef.current.height
      )
    }

    setIsCameraOn(false)
    setPoseStatus('')
  }

  // Capture and upload images
  const captureAndUpload = async () => {
    if (!videoRef.current || !productImageUrl) {
      setError('Select a clothing item from the VirtualFit AI extension first.')
      return
    }

    try {
      setError('')
      setUploadStatus('Capturing webcam image...')
      setIsUploading(true)

      const video = videoRef.current

      if (!video.videoWidth || !video.videoHeight) {
        throw new Error('Camera is not ready. Please wait a moment and try again.')
      }

      const canvas = document.createElement('canvas')
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight

      const context = canvas.getContext('2d')
      context.drawImage(video, 0, 0, canvas.width, canvas.height)

      const personBlob = await new Promise((resolve, reject) => {
        canvas.toBlob(blob => {
          if (blob) resolve(blob)
          else reject(new Error('Could not capture the webcam image.'))
        }, 'image/jpeg', 0.92)
      })

      setUploadStatus('Loading selected clothing image...')

      const garmentResponse = await fetch(productImageUrl)

      if (!garmentResponse.ok) {
        throw new Error('Could not retrieve the selected clothing image.')
      }

      const garmentBlob = await garmentResponse.blob()

      const formData = new FormData()
      formData.append('person_image', personBlob, 'person.jpg')
      formData.append('garment_image', garmentBlob, 'garment.jpg')

      setUploadStatus('Uploading both images to VirtualFit AI...')

      const response = await fetch(
        `${API_BASE_URL}/try-on/upload`,
        {
          method: 'POST',
          body: formData
        }
      )

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Image upload failed.')
      }

      setUploadStatus(
        'Both images uploaded successfully! AI try-on processing is the next step.'
      )

    } catch (err) {
      console.error(err)

      if (err instanceof TypeError && productImageUrl) {
        setError('The shopping website blocked direct image access. We will fix this through the Chrome extension.')
      } else {
        setError(err.message || 'Unable to upload images. Please try again.')
      }

      setUploadStatus('')

    } finally {
      setIsUploading(false)
    }
  }

  return (
    <section className="camera-section">

      <div className="camera-heading">
        <p>VIRTUAL TRY-ON EXPERIENCE</p>
        <h2>See Yourself in New Styles</h2>
        <span>Start your camera to experience VirtualFit AI.</span>
      </div>

      <div className="camera-container">

        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="camera-video"
        />

        <canvas
          ref={canvasRef}
          className="pose-canvas"
        />

        {!isCameraOn && (
          <div className="camera-placeholder">
            <div className="camera-icon">Camera</div>
            <h3>Camera Preview</h3>
            <p>Your live camera preview will appear here.</p>
          </div>
        )}

      </div>

      <div className="camera-controls">

        {!isCameraOn ? (
          <button onClick={startCamera} className="camera-button">
            Start Camera
          </button>
        ) : (
          <>
            <button onClick={stopCamera} className="stop-button">
              Stop Camera
            </button>

            <button
              onClick={captureAndUpload}
              className="camera-button"
              disabled={isUploading || !productImageUrl}
            >
              {isUploading ? 'Uploading...' : 'Capture & Upload Images'}
            </button>
          </>
        )}

      </div>

      {poseStatus && <p>{poseStatus}</p>}

      {!productImageUrl && isCameraOn && (
        <p className="camera-error">
          Select a clothing item using the VirtualFit AI Chrome extension before uploading.
        </p>
      )}

      {uploadStatus && <p>{uploadStatus}</p>}
      {error && <p className="camera-error">{error}</p>}

    </section>
  )
}

export default Camera