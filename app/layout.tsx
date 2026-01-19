import './globals.css'

export const metadata = {
  title: 'Campaign Ledger | Editorial OS',
  description: 'Campaign state management for Editorial OS',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="bg-gray-50 min-h-screen">{children}</body>
    </html>
  )
}
