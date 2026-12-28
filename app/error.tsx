'use client'

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="intro">
      <h1>That didn’t work.</h1>
      <p>Try again. If it stays, the log of your server says why.</p>
      <button className="button button--light" type="button" onClick={reset}>
        Try again
      </button>
    </main>
  )
}
