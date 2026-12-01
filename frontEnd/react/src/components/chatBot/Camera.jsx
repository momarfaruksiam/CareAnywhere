import { useEffect, useRef, useState } from 'react'
import { IoClose } from 'react-icons/io5'
import { CiCamera } from 'react-icons/ci'
import { MdCameraswitch } from 'react-icons/md'

const cameraErrors = {
    NotAllowedError: 'Camera access is blocked. Check camera permissions for this site and in your device settings.',
    NotFoundError: 'No camera was found. Connect a camera or attach a photo using Image.',
    NotReadableError: 'The camera could not start. Close other apps using it and try again.',
    OverconstrainedError: 'The selected camera is unavailable. Try your other camera.'
}

export default function Camera({ onClose, onCapture }) {

    const videoRef = useRef(null)
    const streamRef = useRef(null)
    const captureRef = useRef(null)

    const [facingMode, setFacingMode] = useState('environment')
    const [error, setError] = useState('')
    const [ready, setReady] = useState(false)


    useEffect(() => {

        let active = true

        const startCamera = async () => {

            setReady(false)
            setError('')

            if (!window.isSecureContext) {
                setError('Open CareAnywhere over HTTPS or on localhost to use the camera.')
                return
            }

            if (!navigator.mediaDevices?.getUserMedia) {
                setError('Camera capture is unavailable in this browser. Open CareAnywhere in Chrome or Edge, or attach a photo using Image.')
                return
            }

            try {

                const stream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        facingMode: {
                            ideal: facingMode
                        }
                    },
                    audio: false
                })

                if (!active) {
                    stream.getTracks().forEach(track => track.stop())
                    return
                }

                streamRef.current = stream

                if (videoRef.current) {
                    videoRef.current.srcObject = stream
                }

            } catch (error) {

                if (active) {
                    setError(cameraErrors[error.name] || 'The camera could not start. Try again or attach a photo using Image.')
                }

            }

        }

        startCamera()

        return () => {

            active = false
            captureRef.current = null

            streamRef.current?.getTracks().forEach(track => {
                track.stop()
            })

            streamRef.current = null

        }

    }, [facingMode])


    const capture = () => {

        const video = videoRef.current

        if (!video?.videoWidth || !streamRef.current || captureRef.current) return

        const canvas = document.createElement('canvas')

        const scale = Math.min(1, 1600 / Math.max(
            video.videoWidth,
            video.videoHeight
        ))

        canvas.width = video.videoWidth * scale
        canvas.height = video.videoHeight * scale

        const context = canvas.getContext('2d')

        if (!context) {
            setError('Could not capture the photo. Try again or attach a photo using Image.')
            return
        }

        context.drawImage(
            video,
            0,
            0,
            canvas.width,
            canvas.height
        )

        const captureToken = {}
        captureRef.current = captureToken
        canvas.toBlob(blob => {
            if (captureRef.current !== captureToken) return

            if (!blob) {
                captureRef.current = null
                setError('Could not save the photo. Try again or attach a photo using Image.')
                return
            }

            const file = new File(
                [blob],
                `camera-${Date.now()}.jpg`,
                { type: 'image/jpeg' }
            )

            onCapture(file)
            onClose()

        }, 'image/jpeg', 0.85)

    }


    return (
        <div className='fixed inset-0 z-1000 bg-black/60 flex items-center justify-center p-4'>

            <div className='bg-card border border-border rounded-xl w-full max-w-xl p-4 flex flex-col gap-4'>

                <div className='flex justify-between items-center'>

                    <h2 className='text-xl font-semibold'>
                        Capture image
                    </h2>

                    <button
                        onClick={() => {
                            captureRef.current = null
                            onClose()
                        }}
                        aria-label='Close camera'
                        className='text-2xl cursor-pointer'
                    >
                        <IoClose />
                    </button>

                </div>

                {error && (
                    <p role='alert' className='text-red-500 text-sm'>
                        {error}
                    </p>
                )}

                <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    onLoadedMetadata={() => setReady(true)}
                    className='w-full aspect-video object-contain bg-black rounded-lg'
                />

                <div className='flex justify-center items-center gap-6'>

                    <button
                        onClick={() => setFacingMode(prev =>
                            prev === 'environment'
                                ? 'user'
                                : 'environment'
                        )}
                        aria-label='Switch camera'
                        className='text-3xl cursor-pointer'
                    >
                        <MdCameraswitch />
                    </button>

                    <button
                        onClick={capture}
                        disabled={!ready}
                        aria-label='Capture photo'
                        className='bg-main text-white p-4 rounded-full text-3xl cursor-pointer disabled:opacity-40'
                    >
                        <CiCamera />
                    </button>

                </div>

            </div>

        </div>
    )
}
