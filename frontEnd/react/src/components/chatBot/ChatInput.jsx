import { useState, useRef, useEffect } from 'react'

import { FaArrowUp, FaStop } from 'react-icons/fa'
import { CiVideoOn } from 'react-icons/ci'
import { BsReverseLayoutTextSidebarReverse } from 'react-icons/bs'

import Camera from './Camera'
import Voice from './Voice'
import FileUpload from './FileUpload'
import Attachments from './Attachments'

const messageLimit = 40000

export default function ChatInput({
    message,
    setMessage,
    attachments,
    addAttachments,
    removeAttachment,
    loading,
    sendMessage,
    stopGeneration,
    setError,
    setOpenHistory,
    onFindClinics,
    activeId
}) {

    const [openCamera, setOpenCamera] = useState(false)

    const textareaRef = useRef(null)


    useEffect(() => {

        const element = textareaRef.current

        if (!element) return
        element.style.height = 'auto'
        element.style.height = `${Math.min(element.scrollHeight, 200)}px`

    }, [message])


    function handleKeyDown(event) {
        if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
        event.preventDefault()
        sendMessage()
    }

    function addTranscript(text) {
        setMessage(previous => `${previous} ${text}`.trim().slice(0, messageLimit))
    }

    return (
        <div className='container mx-auto shrink-0 pt-8 pb-2'>

            <div className='border border-border p-2 rounded-xl bg-card relative'>

                {/* History */}
                <div className='absolute -top-8 flex items-center gap-3'>
                    <button
                        type='button'
                        onClick={() => setOpenHistory(true)}
                        title='Conversation history'
                        className='cursor-pointer text-xl text-subtext md:text-2xl'
                    >
                        <BsReverseLayoutTextSidebarReverse />
                    </button>
                    <button
                        type='button'
                        onClick={onFindClinics}
                        disabled={loading}
                        title='Look up clinics within 1 km using OpenStreetMap'
                        className='cursor-pointer rounded border border-border bg-card px-2 py-0.5 text-sm text-main disabled:opacity-40'
                    >
                        Find clinics near me
                    </button>
                </div>


                {/* Attachments */}
                <Attachments
                    attachments={attachments}
                    removeAttachment={removeAttachment}
                    disabled={loading}
                />


                {/* Textarea */}
                <textarea
                    ref={textareaRef}
                    aria-label='Message'
                    rows={1}
                    value={message}
                        maxLength={messageLimit}
                    disabled={loading}
                    onChange={e => setMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder='Describe your symptoms or ask a question...'
                    className='w-full min-h-10 max-h-50 font-medium px-2 py-2 outline-0 resize-none bg-transparent'
                />


                <div className='flex justify-between items-center gap-2 pt-2 text-sm'>

                    <ul className='flex gap-1 md:gap-4 font-semibold'>

                        <li>

                            <FileUpload
                                onSelect={addAttachments}
                                disabled={loading}
                            />

                        </li>


                        <li>

                            <button
                                type='button'
                                disabled={loading}
                                onClick={() => setOpenCamera(true)}
                                title='Open camera'
                                className='hover:bg-subtext/20 p-2 rounded flex items-center gap-1 cursor-pointer disabled:opacity-40'
                            >

                                <CiVideoOn className='text-xl' />

                                <span className='hidden sm:inline'>
                                    Camera
                                </span>

                            </button>

                        </li>


                        <li>

                            <Voice
                                key={activeId || 'new-chat'}
                                disabled={loading}
                                onError={setError}
                                onTranscript={addTranscript}
                            />

                        </li>

                    </ul>


                    <div className='flex items-center gap-2 shrink-0'>

                        <span className='text-xs text-subtext'>
                            {message.length} / {messageLimit}
                        </span>


                        {loading ? (

                            <button
                                type='button'
                                onClick={stopGeneration}
                                title='Stop generation'
                                className='p-2 bg-main text-white rounded-lg text-xl cursor-pointer'
                            >
                                <FaStop />
                            </button>

                        ) : (

                            <button
                                type='button'
                                onClick={sendMessage}
                                disabled={
                                    !message.trim() &&
                                    !attachments.length
                                }
                                title='Send message'
                                className='p-2 bg-main text-white rounded-lg text-xl cursor-pointer disabled:opacity-40'
                            >
                                <FaArrowUp />
                            </button>

                        )}

                    </div>

                </div>

            </div>


            <p className='text-center text-[10px] md:text-xs text-subtext mt-2'>
                CareAnywhere AI may make mistakes.
                Consult a healthcare professional for medical advice.
            </p>


            {openCamera && (

                <Camera
                    onClose={() => setOpenCamera(false)}
                    onCapture={file => addAttachments([file])}
                />

            )}

        </div>
    )
}
