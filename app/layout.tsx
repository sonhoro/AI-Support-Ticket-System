import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
})

export const metadata: Metadata = {
  title: 'AI Support Ticket System',
  description: 'Sistema de tickets de soporte con análisis de IA, RBAC y automatización n8n',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={inter.variable}>
      <body className="bg-[#020817] font-sans text-slate-100 antialiased">{children}</body>
    </html>
  )
}