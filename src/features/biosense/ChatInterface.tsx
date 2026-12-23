import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowUp, Bot, BookOpen, Leaf, UserRound } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import type { ModuleContext, RagReference } from '../../types'
import { getErrorMessage } from '../../utils/formatters'
import { ErrorMessage } from '../../components/common/ErrorMessage'
import { useAuth } from '../../hooks/useAuth'
import { askBioSense } from './ragService'

interface Message {
  id: string
  role: 'user' | 'assistant'
  text: string
  references?: RagReference[]
}

const schema = z.object({ message: z.string().trim().min(1, 'Write a question first.') })

export function ChatInterface({
  module,
  context,
}: {
  module: ModuleContext
  context?: Record<string, unknown>
}) {
  const [messages, setMessages] = useState<Message[]>([])
  const [requestError, setRequestError] = useState('')
  const { user } = useAuth()
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm<{ message: string }>({
    resolver: zodResolver(schema),
  })

  async function send({ message }: { message: string }) {
    setRequestError('')
    const userMessage: Message = { id: crypto.randomUUID(), role: 'user', text: message }
    setMessages((items) => [...items, userMessage])
    reset()
    try {
      if (!user) throw new Error('You must be signed in to use BioSense.')
      const idToken = await user.getIdToken()
      const result = await askBioSense({ message, module, context }, idToken)
      setMessages((items) => [...items, {
        id: crypto.randomUUID(),
        role: 'assistant',
        text: result.answer,
        references: result.references,
      }])
    } catch (error) {
      setRequestError(getErrorMessage(error, 'Could not reach the assistant.'))
    }
  }

  return (
    <section className="chat-panel">
      <div className="chat-messages">
        {messages.length === 0 && <div className="chat-welcome"><span className="assistant-avatar"><Bot size={23} /></span><h2>What would you like to explore?</h2><p>Ask a biology question and get grounded guidance from your connected knowledge assistant.</p><div className="suggestion-chips"><button type="button" onClick={() => { reset({ message: 'What should I record when I observe a compost pile?' }) }}>Compost observation tips</button><button type="button" onClick={() => { reset({ message: 'What details are useful when tracking leaf colour changes?' }) }}>Plant field notes</button></div></div>}
        {messages.map((message) => <article className={`chat-message ${message.role}`} key={message.id}>
          <span className="chat-avatar">{message.role === 'assistant' ? <Bot size={17} /> : <UserRound size={17} />}</span>
          <div className="message-content"><p>{message.text}</p>{message.references && message.references.length > 0 && <div className="references"><span><BookOpen size={14} /> Retrieved references</span>{message.references.map((reference, index) => <a key={`${reference.title}-${index}`} href={reference.url || '#'} target={reference.url ? '_blank' : undefined} rel={reference.url ? 'noreferrer' : undefined}>{reference.title}{reference.source ? ` · ${reference.source}` : ''}</a>)}</div>}</div>
        </article>)}
        {isSubmitting && <div className="assistant-thinking"><span className="assistant-avatar"><Bot size={17} /></span><span>Checking your connected knowledge base…</span></div>}
      </div>
      {requestError && <div className="chat-error"><ErrorMessage message={requestError} /></div>}
      <form className="chat-composer" onSubmit={handleSubmit(send)}>
        <textarea rows={2} placeholder={`Ask about ${module === 'plantdoc' ? 'plant observations' : module === 'compost' ? 'your compost process' : 'citizen-science research'}…`} {...register('message')} onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault()
            void handleSubmit(send)()
          }
        }} />
        <div className="composer-footer"><span><Leaf size={14} /> Context: {module}</span><button className="send-button" type="submit" disabled={isSubmitting} aria-label="Send message"><ArrowUp size={18} /></button></div>
      </form>
      <p className="chat-disclaimer">Responses are grounded in your knowledge base. Verify guidance for your local conditions.</p>
    </section>
  )
}
