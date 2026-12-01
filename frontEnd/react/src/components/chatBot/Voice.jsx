import { useState, useRef, useEffect } from 'react'
import { MdOutlineKeyboardVoice } from 'react-icons/md'

const voiceErrors = {
    'not-allowed': 'Microphone permission denied.',
    'service-not-allowed': 'Speech recognition service is blocked.',
    'audio-capture': 'No available microphone found.',
    'no-speech': 'No speech was detected.',
    network: 'Speech recognition service is unavailable.'
}

export default function Voice({
    onTranscript,
    onError,
    disabled,
    language = 'en-US'
}) {

    const [listening, setListening] = useState(false)

    const recognitionRef = useRef(null)


    const stopVoice = () => {

        const recognition = recognitionRef.current

        recognitionRef.current = null

        if (recognition) {

            recognition.onresult = null
            recognition.onend = null
            recognition.onerror = null
            recognition.onstart = null

            recognition.abort()

        }

        setListening(false)

    }


    useEffect(() => {

        if (disabled) stopVoice()

    }, [disabled])


    useEffect(() => {

        return () => {

            const recognition = recognitionRef.current

            recognitionRef.current = null

            if (recognition) {

                recognition.onresult = null
                recognition.onerror = null
                recognition.onend = null
                recognition.onstart = null

                recognition.abort()

            }

        }

    }, [])


    const toggleVoice = () => {

        if (recognitionRef.current) {

            recognitionRef.current.stop()

            return

        }

        if (!window.isSecureContext) {

            onError('Voice input requires HTTPS or localhost.')

            return

        }

        const SpeechRecognition =
            window.SpeechRecognition ||
            window.webkitSpeechRecognition

        if (!SpeechRecognition) {

            onError('Voice input is not supported by this browser.')

            return

        }

        onError('')

        const recognition = new SpeechRecognition()

        recognitionRef.current = recognition

        recognition.lang = language
        recognition.continuous = true
        recognition.interimResults = false


        recognition.onstart = () => {

            if (recognitionRef.current === recognition) {
                setListening(true)
            }

        }


        recognition.onresult = event => {

            if (recognitionRef.current !== recognition) return

            let transcript = ''

            for (
                let i = event.resultIndex;
                i < event.results.length;
                i++
            ) {

                if (event.results[i].isFinal) {

                    transcript += event.results[i][0].transcript + ' '

                }

            }

            if (transcript.trim()) {
                onTranscript(transcript.trim())
            }

        }


        recognition.onerror = event => {

            if (recognitionRef.current !== recognition) return

            recognitionRef.current = null

            setListening(false)

            if (event.error !== 'aborted') {

                onError(
                    voiceErrors[event.error] ||
                    'Voice input failed.'
                )

            }

        }


        recognition.onend = () => {

            if (recognitionRef.current !== recognition) return

            recognitionRef.current = null

            setListening(false)

        }


        try {

            recognition.start()

        } catch {

            recognitionRef.current = null

            onError('Unable to start voice input.')

        }

    }


    return (
        <button
            type='button'
            disabled={disabled}
            onClick={toggleVoice}
            title={listening ? 'Stop listening' : 'Voice input'}
            className={`p-2 rounded flex items-center gap-1 cursor-pointer disabled:opacity-40 ${
                listening
                    ? 'bg-red-500/10 text-red-500 animate-pulse'
                    : 'hover:bg-subtext/20'
            }`}
        >

            <MdOutlineKeyboardVoice className='text-xl' />

            <span className='hidden sm:inline'>
                {listening ? 'Listening...' : 'Voice'}
            </span>

        </button>
    )
}