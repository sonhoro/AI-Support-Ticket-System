
import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'AI Support Ticket System',
  description: 'Sistema de tickets de soporte con análisis de IA',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="bg-slate-950 text-slate-100 antialiased">{children}</body>
    </html>
  )
}