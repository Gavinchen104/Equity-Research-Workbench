import { Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import OfflineBanner from '@/components/shared/OfflineBanner'
import Compare from '@/routes/Compare'
import Landing from '@/routes/Landing'
import Workbench from '@/routes/Workbench'

function App() {
  return (
    <div className="flex h-screen flex-col">
      <OfflineBanner />
      <div className="min-h-0 flex-1">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/workbench" element={<Workbench />} />
          <Route path="/compare" element={<Compare />} />
        </Routes>
      </div>
      <Toaster position="bottom-right" richColors closeButton />
    </div>
  )
}

export default App
