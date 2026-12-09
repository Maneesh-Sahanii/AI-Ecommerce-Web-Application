import { useState } from 'react'
import api from './api/axios.js'

function App() {
  const [result, setResult] = useState('')

  const testApi = async () => {
    try {
      const response = await api.get('/auth/me')
      setResult(JSON.stringify(response.data, null, 2))
    } catch (error) {
      setResult(
        error.response
          ? JSON.stringify(error.response.data, null, 2)
          : error.message,
      )
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6">
      <button
        type="button"
        onClick={testApi}
        className="rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
      >
        Test API
      </button>
      <pre className="mt-4 w-full max-w-2xl overflow-auto whitespace-pre-wrap rounded bg-gray-100 p-4">
        {result}
      </pre>
    </main>
  )
}

export default App
