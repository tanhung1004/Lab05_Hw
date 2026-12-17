import { useEffect, useRef, useState } from 'react';
import { chatRoomSchema, roomMessageSchema } from '@appeal-hub/contracts';
import type { ChatRoom, RoomMessage } from '@appeal-hub/contracts';
import type { User } from 'firebase/auth';
import { firebaseAuth } from '../firebase.js';
import { subscribeRoomMessages } from './pusherClient.js';

const roomLabels: Record<ChatRoom, string> = {
  'community-appeal': 'Community Appeal Hub',
  tactical: "Hen Ho Nhung Khong Yeu",
};

type ChatDrawerProps = { user: User | null; onSignIn: () => void; onClose: () => void };

export function ChatDrawer({ user, onSignIn, onClose }: ChatDrawerProps) {
  const [room, setRoom] = useState<ChatRoom>('community-appeal');
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [realtimeReady, setRealtimeReady] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages([]);
    if (!user || !firebaseAuth?.currentUser) return;
    const controller = new AbortController();
    void firebaseAuth.currentUser.getIdToken().then((token) => fetch(`/api/v3/rooms/${room}/messages`, {
      signal: controller.signal,
      headers: { Authorization: `Bearer ${token}` },
    })).then(async (response) => {
      if (!response.ok) throw new Error('Could not load this room. Check API and Firebase setup.');
      const payload = await response.json() as { messages?: unknown[] };
      const valid = (payload.messages ?? []).map((item) => roomMessageSchema.safeParse(item))
        .filter((item) => item.success).map((item) => item.data);
      setMessages(valid);
      setError('');
    }).catch((reason: unknown) => {
      if (reason instanceof DOMException && reason.name === 'AbortError') return;
      setError(reason instanceof Error ? reason.message : 'Could not load room messages.');
    });
    return () => controller.abort();
  }, [room, user]);

  useEffect(() => {
    if (!user) return;
    const unsubscribe = subscribeRoomMessages(room, (incoming) => {
      setMessages((current) => current.some((message) => message.id === incoming.id)
        ? current : [...current, incoming].slice(-100));
      setRealtimeReady(true);
    });
    return () => {
      unsubscribe();
      setRealtimeReady(false);
    };
  }, [room, user]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  async function sendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !firebaseAuth?.currentUser || sending) return;
    setSending(true);
    setError('');
    try {
      const token = await firebaseAuth.currentUser.getIdToken();
      const response = await fetch(`/api/v3/rooms/${room}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ text }),
      });
      if (!response.ok) throw new Error('Message could not be sent.');
      const payload = await response.json() as { message: unknown };
      const parsed = roomMessageSchema.safeParse(payload.message);
      if (!parsed.success) throw new Error('Server returned an invalid message.');
      setMessages((current) => current.some((message) => message.id === parsed.data.id)
        ? current : [...current, parsed.data].slice(-100));
      setDraft('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Message could not be sent.');
    } finally {
      setSending(false);
    }
  }

  function changeRoom(value: string) {
    const parsed = chatRoomSchema.safeParse(value);
    if (parsed.success) setRoom(parsed.data);
  }

  return (
    <section className="chat-drawer" aria-label="Community chat" aria-describedby="chat-status">
      <header className="chat-header">
        <div><strong>{roomLabels[room]}</strong><span id="chat-status" className="chat-status">{realtimeReady ? 'Live updates connected' : 'Connecting to live updates…'}</span></div>
        <button className="chat-close" type="button" aria-label="Close chat" onClick={onClose}>×</button>
      </header>
      <div className="chat-room-tabs" role="group" aria-label="Choose chat room">
        {chatRoomSchema.options.map((item) => (
          <button key={item} className="chat-room-button" type="button" aria-pressed={room === item} onClick={() => changeRoom(item)}>{roomLabels[item]}</button>
        ))}
      </div>
      {!user ? (
        <div className="chat-signin"><p>Sign in to view and send room messages.</p><button className="auth-button" type="button" onClick={onSignIn}>Sign in with Google</button></div>
      ) : (
        <>
          <div className="chat-messages" ref={listRef} aria-live="polite" aria-relevant="additions text">
            {messages.length === 0 && !error && <p className="chat-empty">No messages yet. Start the conversation.</p>}
            {messages.map((message) => (
              <article className={`chat-message${message.uid === user.uid ? ' own-message' : ''}`} key={message.id}>
                <div><strong>{message.displayName}</strong><time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time></div>
                <p>{message.text}</p>
              </article>
            ))}
          </div>
          {error && <p className="chat-error" role="alert">{error}</p>}
          <form className="chat-compose" onSubmit={(event) => void sendMessage(event)}>
            <label className="sr-only" htmlFor="chat-message">Message</label>
            <textarea id="chat-message" value={draft} maxLength={2000} rows={2} placeholder="Write a message…" onChange={(event) => setDraft(event.target.value)} />
            <button type="submit" disabled={!draft.trim() || sending}>{sending ? 'Sending…' : 'Send'}</button>
          </form>
        </>
      )}
    </section>
  );
}
