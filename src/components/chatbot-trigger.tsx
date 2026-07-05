'use client'

import { MessageCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useChatbot } from '@/lib/chatbot-context'
import { useLocale } from '@/lib/i18n/client'

export function ChatbotTrigger() {
  const { toggle } = useChatbot()
  const { t } = useLocale()
  return (
    <Button variant="ghost" size="icon" aria-label={t.chatbot.openLabel} onClick={toggle}>
      <MessageCircle className="h-5 w-5" />
    </Button>
  )
}
