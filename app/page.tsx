'use client'

import { useState, useRef } from 'react'
import { Clipboard, Check, Zap } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import parseLLMJson from '@/utils/jsonParser'

interface PoemResponse {
  result: string
  confidence: number
  metadata: {
    processing_time: string
    style_applied: string
    line_count: number
    theme_summary: string
  }
}

interface CopyState {
  copied: boolean
  timeout?: NodeJS.Timeout
}

const MOOD_OPTIONS = [
  { value: 'romantic', label: 'Romantic' },
  { value: 'funny', label: 'Funny' },
  { value: 'sad', label: 'Sad' },
  { value: 'adventure', label: 'Adventure' },
  { value: 'inspirational', label: 'Inspirational' },
]

function PoemCard({ poem, metadata, onCopy }: { poem: string; metadata: PoemResponse['metadata']; onCopy: () => void }) {
  return (
    <Card className="mt-12 p-8 max-w-2xl mx-auto bg-white border-gray-200 shadow-lg">
      <div className="space-y-6">
        <div className="prose prose-sm max-w-none">
          <div className="whitespace-pre-wrap text-gray-800 leading-relaxed font-serif text-lg">
            {poem}
          </div>
        </div>

        <div className="border-t border-gray-200 pt-6 space-y-3">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-500 text-xs uppercase tracking-wide">Style Applied</p>
              <p className="text-gray-900 font-medium capitalize">{metadata.style_applied}</p>
            </div>
            <div>
              <p className="text-gray-500 text-xs uppercase tracking-wide">Line Count</p>
              <p className="text-gray-900 font-medium">{metadata.line_count}</p>
            </div>
            <div className="col-span-2">
              <p className="text-gray-500 text-xs uppercase tracking-wide">Theme</p>
              <p className="text-gray-900 font-medium">{metadata.theme_summary}</p>
            </div>
            <div className="col-span-2">
              <p className="text-gray-500 text-xs uppercase tracking-wide">Processing Time</p>
              <p className="text-gray-900 font-medium">{metadata.processing_time}</p>
            </div>
          </div>
        </div>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={onCopy}
                variant="outline"
                className="w-full mt-4 border-gray-300 text-gray-900 hover:bg-gray-50"
              >
                <Clipboard className="w-4 h-4 mr-2" />
                Copy Poem
              </Button>
            </TooltipTrigger>
            <TooltipContent className="bg-gray-900 text-white border-gray-800">
              Copy poem to clipboard
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </Card>
  )
}

function LoadingSpinner() {
  return (
    <div className="mt-12 flex justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
    </div>
  )
}

export default function PoemGeneratorPage() {
  const [prompt, setPrompt] = useState('')
  const [mood, setMood] = useState('')
  const [loading, setLoading] = useState(false)
  const [poem, setPoem] = useState<PoemResponse | null>(null)
  const [error, setError] = useState('')
  const [copyState, setCopyState] = useState<CopyState>({ copied: false })
  const promptRef = useRef<HTMLInputElement>(null)

  async function generatePoem(e: React.FormEvent) {
    e.preventDefault()

    if (!prompt.trim()) {
      setError('Please enter a poem prompt')
      return
    }

    setLoading(true)
    setError('')
    setPoem(null)

    try {
      const payload = {
        prompt: prompt.trim(),
        ...(mood && { style: mood }),
        additional_instructions: 'Generate a creative, original poem with proper formatting and line breaks.',
      }

      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: JSON.stringify(payload),
          agent_id: '68fd06f9058210757bf63f68',
        }),
      })

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`)
      }

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error || 'Failed to generate poem')
      }

      const poemData = parseLLMJson(data.response, null) as PoemResponse

      if (!poemData || !poemData.result) {
        throw new Error('Invalid response format')
      }

      setPoem(poemData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  function handleCopy() {
    if (!poem) return

    const textToCopy = poem.result
    navigator.clipboard.writeText(textToCopy).then(() => {
      setCopyState({ copied: true })
      if (copyState.timeout) clearTimeout(copyState.timeout)
      const timeout = setTimeout(() => {
        setCopyState({ copied: false })
      }, 2000)
      setCopyState({ copied: true, timeout })
    })
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="border-b border-gray-200 bg-gray-50">
        <div className="max-w-4xl mx-auto px-6 py-12">
          <div className="flex items-center gap-3 mb-4">
            <Zap className="w-8 h-8 text-gray-900" />
            <h1 className="text-4xl font-bold text-gray-900">Poem Generator</h1>
          </div>
          <p className="text-gray-600 text-lg">Create beautiful, original poems with just a prompt</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-6 py-12">
        <Card className="p-8 bg-white border-gray-200 shadow-md">
          <form onSubmit={generatePoem} className="space-y-6">
            {/* Prompt Input */}
            <div className="space-y-2">
              <label htmlFor="prompt" className="block text-sm font-semibold text-gray-900">
                Poem Prompt
              </label>
              <Input
                ref={promptRef}
                id="prompt"
                type="text"
                placeholder="Enter a prompt (e.g., 'A lonely lighthouse by the sea')"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="w-full h-12 text-gray-900 placeholder-gray-400 border-gray-300 focus:border-gray-900 focus:ring-gray-900"
                disabled={loading}
              />
            </div>

            {/* Mood Selector */}
            <div className="space-y-2">
              <label htmlFor="mood" className="block text-sm font-semibold text-gray-900">
                Mood/Style (Optional)
              </label>
              <Select value={mood} onValueChange={setMood} disabled={loading}>
                <SelectTrigger
                  id="mood"
                  className="w-full h-12 text-gray-900 border-gray-300 focus:border-gray-900 focus:ring-gray-900"
                >
                  <SelectValue placeholder="Select a mood or style" />
                </SelectTrigger>
                <SelectContent className="bg-white border-gray-200">
                  <SelectItem value="none" className="text-gray-900">
                    No specific mood
                  </SelectItem>
                  {MOOD_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value} className="text-gray-900">
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-md">
                <p className="text-sm text-red-800">{error}</p>
              </div>
            )}

            {/* Generate Button */}
            <Button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-gray-900 text-white hover:bg-gray-800 font-semibold transition-colors"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></span>
                  Generating...
                </span>
              ) : (
                'Generate Poem'
              )}
            </Button>
          </form>
        </Card>

        {/* Loading State */}
        {loading && !poem && <LoadingSpinner />}

        {/* Poem Display */}
        {poem && !loading && (
          <PoemCard poem={poem.result} metadata={poem.metadata} onCopy={handleCopy} />
        )}

        {/* Copy Feedback */}
        {copyState.copied && (
          <div className="mt-8 flex justify-center items-center gap-2 text-green-700 bg-green-50 border border-green-200 rounded-lg p-4 max-w-2xl mx-auto">
            <Check className="w-5 h-5" />
            <span className="font-medium">Poem copied to clipboard!</span>
          </div>
        )}
      </div>

      {/* Footer Spacing */}
      <div className="h-12"></div>
    </div>
  )
}
