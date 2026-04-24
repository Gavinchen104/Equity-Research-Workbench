import { WifiOff } from 'lucide-react'
import { useEffect, useState } from 'react'

export default function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(!navigator.onLine)

  useEffect(() => {
    const goOnline = () => setIsOffline(false)
    const goOffline = () => setIsOffline(true)
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  if (!isOffline) return null

  return (
    <div
      role="status"
      className="flex shrink-0 items-center justify-center gap-2 bg-negative-50 px-4 py-2 text-sm text-negative-600"
    >
      <WifiOff className="h-4 w-4" strokeWidth={1.75} aria-hidden />
      <span>You're offline — live prices won't update until you reconnect.</span>
    </div>
  )
}
