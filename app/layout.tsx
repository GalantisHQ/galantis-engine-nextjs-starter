import type { Metadata, Viewport } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' })

const title = 'Send an email. See it arrive.'
const description = 'A Next.js starter that sends an email and follows it to the mailbox with a signed webhook.'

export const metadata: Metadata = {
  metadataBase: new URL(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? 'localhost:3000'}`),
  title,
  description,
  openGraph: { title, description, type: 'website' },
}

export const viewport: Viewport = { themeColor: '#0e0e0f', colorScheme: 'dark' }

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable}`}>
      <body>
        <a className="skip" href="#starter">
          Skip to the form
        </a>
        {children}
      </body>
    </html>
  )
}
