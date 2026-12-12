import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { birthday } from './birthday'
import { PhotoMixer } from './PhotoMixer'
import { Journey } from './Journey'
import './styles.css'

const Isle3D = lazy(() => import('./Isle3D'))

const asset = (path: string) => import.meta.env.BASE_URL + path

function VoiceNote() {
  const [message, setMessage] = useState('')
  const { file, words } = birthday.voice
  const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window

  function readAloud() {
    window.speechSynthesis.cancel()
    const speech = new SpeechSynthesisUtterance(words)
    speech.lang = 'en'
    speech.rate = 0.9
    speech.onerror = ({ error }) => {
      if (error !== 'interrupted' && error !== 'canceled') {
        setMessage('Read aloud is unavailable. The message is below.')
      }
    }
    setMessage('')
    window.speechSynthesis.speak(speech)
  }

  return (
    <aside className="voice" aria-labelledby="voice-title">
      <h3 id="voice-title">A little message for you</h3>
      {file && <audio controls preload="none" src={asset(file)} aria-label="Birthday voice note"
        onError={() => setMessage('The recording couldn’t load. The message is below.')} />}
      {!file && canSpeak && (
        <div className="voice-actions">
          <button onClick={readAloud}>Read aloud</button>
          <button onClick={() => window.speechSynthesis.cancel()}>Stop</button>
        </div>
      )}
      {message && <p role="status">{message}</p>}
      <details open={Boolean(message) || (!file && !canSpeak)}>
        <summary>Read the message</summary>
        <p>{words}</p>
      </details>
    </aside>
  )
}

function App() {
  const [opened, setOpened] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (opened) heading.current?.focus()
  }, [opened])

  return (
    <main>
      <section className="cover" aria-labelledby="title">
        <div className="envelope" aria-hidden="true"><span>♥</span></div>
        <h1 id="title">Happy birthday, <em>{birthday.recipient}.</em></h1>
        <p>A letter and a few little surprises, with love from {birthday.sender}.</p>
        <button aria-expanded={opened} aria-controls="gift" onClick={() => {
          if (opened) heading.current?.focus()
          else setOpened(true)
        }}>
          {opened ? 'Back to the letter' : 'Open your gift'} <span aria-hidden="true">↓</span>
        </button>
        <a className="journey-link" href="#journey">Take a walk through the seasons ↗</a>
        <a className="journey-link" href="#island">Explore Willowlight Isle in 3D ↗</a>
      </section>
      <div id="gift" hidden={!opened}>
        {opened && <>
          <article className="letter" aria-labelledby="letter-heading">
            <h2 id="letter-heading" ref={heading} tabIndex={-1}>Dear {birthday.recipient},</h2>
            {birthday.letter.map((line) => <p key={line}>{line}</p>)}
            <p className="signature">With love,<br />{birthday.sender}</p>
            <VoiceNote />
          </article>
          <PhotoMixer />
          <section className="memories" aria-labelledby="memory-heading">
            <h2 id="memory-heading">Then &amp; now</h2>
            <p>{birthday.photoStory}</p>
            <div className="photo-pair">
              {birthday.photos.map(({ era, file, alt, caption }) => (
                <figure key={era}>
                  {file ? <img src={asset(file)} alt={alt} loading="lazy" />
                    : <div className="photo-placeholder" aria-hidden="true">♡</div>}
                  <figcaption><strong>{era}</strong><span>{caption}</span></figcaption>
                </figure>
              ))}
            </div>
          </section>
          <section className="notes" aria-labelledby="notes-heading">
            <h2 id="notes-heading">Open when…</h2>
            {birthday.notes.map(({ title, text }) => (
              <details key={title}>
                <summary>{title}</summary>
                <p>{text}</p>
              </details>
            ))}
          </section>
        </>}
      </div>
    </main>
  )
}

function Site() {
  const [page, setPage] = useState(window.location.hash)
  useEffect(() => {
    const navigate = () => {
      setPage(window.location.hash)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  if (page === '#island') return <Suspense fallback={<p role="status">Opening Willowlight Isle…</p>}><Isle3D /></Suspense>
  return page === '#journey' ? <Journey /> : <App />
}

createRoot(document.getElementById('root')!).render(<Site />)
