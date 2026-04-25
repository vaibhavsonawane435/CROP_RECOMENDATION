// import { useState, useEffect, useRef } from 'react'
// import { RiRobot2Line, RiSendPlane2Line, RiAddLine, RiDeleteBinLine, RiLeafLine } from 'react-icons/ri'
// import { GiWheat } from 'react-icons/gi'
// import { aiAPI } from '../api/services'
// import { PageLoader, EmptyState, Spinner } from '../components/ui'
// import { fmt, getErrMsg } from '../utils/helpers'
// import toast from 'react-hot-toast'

// const SUGGESTED = [
//   'What are the best fertilizers for wheat in black cotton soil?',
//   'How to control aphids organically on my crop?',
//   'When is the best time to sow kharif crops in Maharashtra?',
//   'My crop leaves are turning yellow — what could be wrong?',
//   'How much water does 1 acre of rice need per week?',
// ]

// export default function AIAdvisorPage() {
//   const [sessions,     setSessions]     = useState([])
//   const [activeSession, setActiveSession] = useState(null)
//   const [messages,     setMessages]     = useState([])
//   const [input,        setInput]        = useState('')
//   const [sending,      setSending]      = useState(false)
//   const [loading,      setLoading]      = useState(true)
//   const [tips,         setTips]         = useState('')
//   const messagesEndRef = useRef(null)

//   useEffect(() => {
//     fetchSessions()
//     fetchTips()
//   }, [])

//   useEffect(() => {
//     messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
//   }, [messages])

//   const fetchSessions = async () => {
//     try {
//       const res = await aiAPI.getSessions({ limit: 20 })
//       setSessions(res.data.docs || [])
//     } catch (_) {}
//     finally { setLoading(false) }
//   }

//   const fetchTips = async () => {
//     try {
//       const res = await aiAPI.seasonalTips()
//       setTips(res.data.tips)
//     } catch (_) {}
//   }

//   const openSession = async (session) => {
//     setActiveSession(session)
//     try {
//       const res = await aiAPI.getSession(session._id)
//       setMessages(res.data.session.messages || [])
//     } catch (err) { toast.error(getErrMsg(err)) }
//   }

//   const newSession = () => {
//     setActiveSession(null)
//     setMessages([])
//   }

//   const sendMessage = async (text) => {
//     const question = text || input.trim()
//     if (!question) return
//     setInput('')
//     setSending(true)

//     // Optimistically add user message
//     setMessages((m) => [...m, { role: 'user', content: question }])

//     try {
//       const res = await aiAPI.ask({ question, sessionId: activeSession?._id })
//       const { response, sessionId } = res.data

//       setMessages((m) => [...m, { role: 'assistant', content: response }])

//       // If new session was created, set it as active
//       if (!activeSession) {
//         const sess = { _id: sessionId, title: question.substring(0, 50), updatedAt: new Date() }
//         setActiveSession(sess)
//         setSessions((s) => [sess, ...s])
//       }
//     } catch (err) {
//       setMessages((m) => m.slice(0, -1)) // remove optimistic user msg
//       toast.error(getErrMsg(err))
//     }
//     finally { setSending(false) }
//   }

//   const deleteSession = async (id, e) => {
//     e.stopPropagation()
//     try {
//       await aiAPI.deleteSession(id)
//       setSessions((s) => s.filter((x) => x._id !== id))
//       if (activeSession?._id === id) newSession()
//       toast.success('Session deleted')
//     } catch (err) { toast.error(getErrMsg(err)) }
//   }

//   if (loading) return <PageLoader />

//   return (
//     <div className="animate-fade-in">
//       <div className="flex items-center gap-2 mb-5">
//         <RiRobot2Line className="text-green-600" size={24} />
//         <h1 className="page-title">AI Crop Advisor</h1>
//       </div>

//       <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 h-[calc(100vh-160px)]">

//         {/* Sidebar — sessions */}
//         <div className="lg:col-span-1 flex flex-col gap-3">
//           <button className="btn-outline w-full" onClick={newSession}>
//             <RiAddLine size={16} /> New Conversation
//           </button>

//           <div className="card flex-1 overflow-y-auto p-3 space-y-1 scrollbar-hide">
//             <p className="text-xs text-gray-400 font-medium px-2 mb-2">Recent Sessions</p>
//             {sessions.length === 0 ? (
//               <p className="text-xs text-gray-400 text-center py-4">No sessions yet</p>
//             ) : sessions.map((s) => (
//               <div
//                 key={s._id}
//                 className={`flex items-center justify-between p-2 rounded-xl cursor-pointer transition-colors group ${
//                   activeSession?._id === s._id ? 'bg-green-50 text-green-700' : 'hover:bg-gray-50 text-gray-700'
//                 }`}
//                 onClick={() => openSession(s)}
//               >
//                 <div className="flex-1 min-w-0">
//                   <p className="text-xs font-medium truncate">{s.title || 'Conversation'}</p>
//                   <p className="text-[10px] text-gray-400">{fmt.timeAgo(s.updatedAt)}</p>
//                 </div>
//                 <button
//                   className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-400 ml-1 flex-shrink-0"
//                   onClick={(e) => deleteSession(s._id, e)}
//                 >
//                   <RiDeleteBinLine size={13} />
//                 </button>
//               </div>
//             ))}
//           </div>
//         </div>

//         {/* Chat area */}
//         <div className="lg:col-span-3 card flex flex-col p-0 overflow-hidden">

//           {/* Chat header */}
//           <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100">
//             <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
//               <RiRobot2Line className="text-green-600" size={16} />
//             </div>
//             <div>
//               <p className="font-semibold text-sm text-gray-900">Krishi AI</p>
//               <p className="text-xs text-green-600 flex items-center gap-1">
//                 <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" /> Online
//               </p>
//             </div>
//           </div>

//           {/* Messages */}
//           <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 scrollbar-hide">
//             {messages.length === 0 && !sending ? (
//               <div className="h-full flex flex-col items-center justify-center text-center gap-4">
//                 <div className="w-16 h-16 bg-green-50 rounded-2xl flex items-center justify-center">
//                   <GiWheat className="text-green-600 text-3xl" />
//                 </div>
//                 <div>
//                   <h3 className="font-semibold text-gray-800 mb-1">Ask Krishi AI</h3>
//                   <p className="text-sm text-gray-500 max-w-xs">
//                     Get expert advice on crops, diseases, fertilizers, irrigation, and more
//                   </p>
//                 </div>

//                 {tips && (
//                   <div className="bg-green-50 border border-green-100 rounded-xl p-4 text-left max-w-md w-full">
//                     <p className="text-xs font-semibold text-green-700 flex items-center gap-1 mb-2">
//                       <RiLeafLine /> Seasonal Tips for You
//                     </p>
//                     <p className="text-xs text-gray-700 whitespace-pre-wrap">{tips}</p>
//                   </div>
//                 )}

//                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-md">
//                   {SUGGESTED.map((s, i) => (
//                     <button
//                       key={i}
//                       className="text-left text-xs bg-gray-50 hover:bg-green-50 hover:border-green-200 border border-gray-100 rounded-xl p-3 transition-colors"
//                       onClick={() => sendMessage(s)}
//                     >
//                       {s}
//                     </button>
//                   ))}
//                 </div>
//               </div>
//             ) : (
//               messages.map((msg, i) => (
//                 <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
//                   {msg.role === 'assistant' && (
//                     <div className="w-7 h-7 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
//                       <RiRobot2Line className="text-green-600" size={14} />
//                     </div>
//                   )}
//                   <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${
//                     msg.role === 'user'
//                       ? 'bg-green-600 text-white rounded-br-sm'
//                       : 'bg-gray-100 text-gray-800 rounded-bl-sm'
//                   }`}>
//                     <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
//                   </div>
//                 </div>
//               ))
//             )}

//             {sending && (
//               <div className="flex gap-3 justify-start">
//                 <div className="w-7 h-7 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
//                   <RiRobot2Line className="text-green-600" size={14} />
//                 </div>
//                 <div className="bg-gray-100 rounded-2xl rounded-bl-sm px-4 py-3">
//                   <div className="flex gap-1 items-center h-5">
//                     {[0,1,2].map((i) => (
//                       <span key={i} className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
//                     ))}
//                   </div>
//                 </div>
//               </div>
//             )}
//             <div ref={messagesEndRef} />
//           </div>

//           {/* Input bar */}
//           <div className="px-5 py-4 border-t border-gray-100">
//             <form
//               className="flex gap-3"
//               onSubmit={(e) => { e.preventDefault(); sendMessage() }}
//             >
//               <input
//                 className="input flex-1"
//                 value={input}
//                 onChange={(e) => setInput(e.target.value)}
//                 placeholder="Ask about your crops, pests, fertilizers..."
//                 disabled={sending}
//               />
//               <button
//                 type="submit"
//                 className="btn-primary px-4"
//                 disabled={sending || !input.trim()}
//               >
//                 {sending ? <Spinner size={18} /> : <RiSendPlane2Line size={18} />}
//               </button>
//             </form>
//           </div>
//         </div>
//       </div>
//     </div>
//   )
// }

//

// import { useState, useRef, useEffect, useCallback } from "react";

// // ─── Language config ───────────────────────────────────────────────────────
// const LANGS = {
//   en: {
//     name: "English",
//     flag: "🌐",
//     locale: "en-IN",
//     placeholder: "Ask about your crops, pests, fertilizers...",
//     welcome: "Ask Krishi AI",
//     desc: "Get expert advice on crops, diseases, fertilizers, irrigation, and more. Upload photos or speak in your language.",
//     listening: "Listening... speak now",
//     online: "Online",
//   },
//   hi: {
//     name: "हिंदी",
//     flag: "🇮🇳",
//     locale: "hi-IN",
//     placeholder: "अपनी फसल, कीट, खाद के बारे में पूछें...",
//     welcome: "कृषि AI से पूछें",
//     desc: "फसल, रोग, खाद, सिंचाई पर विशेषज्ञ सलाह लें। फोटो अपलोड करें या बोलें।",
//     listening: "सुन रहा हूं... बोलिए",
//     online: "ऑनलाइन",
//   },
//   mr: {
//     name: "मराठी",
//     flag: "🇮🇳",
//     locale: "mr-IN",
//     placeholder: "तुमची पीके, कीड, खते याबद्दल विचारा...",
//     welcome: "कृषी AI ला विचारा",
//     desc: "पीक, रोग, खते, सिंचन याबद्दल तज्ज्ञ सल्ला मिळवा.",
//     listening: "ऐकत आहे... बोला",
//     online: "ऑनलाइन",
//   },
//   te: {
//     name: "తెలుగు",
//     flag: "🇮🇳",
//     locale: "te-IN",
//     placeholder: "మీ పంటలు, తెగుళ్ళు గురించి అడగండి...",
//     welcome: "కృషి AI అడగండి",
//     desc: "పంటలు, వ్యాధులు, ఎరువులు, నీటిపారుదల గురించి నిపుణుల సలహా పొందండి.",
//     listening: "వింటున్నాను... మాట్లాడండి",
//     online: "ఆన్‌లైన్",
//   },
//   ta: {
//     name: "தமிழ்",
//     flag: "🇮🇳",
//     locale: "ta-IN",
//     placeholder: "உங்கள் பயிர்கள் பற்றி கேளுங்கள்...",
//     welcome: "கிருஷி AI-ஐ கேளுங்கள்",
//     desc: "பயிர்கள், நோய்கள், உரங்கள் குறித்த நிபுணர் ஆலோசனை பெறுங்கள்.",
//     listening: "கேட்கிறேன்... பேசுங்கள்",
//     online: "ஆன்லைன்",
//   },
//   kn: {
//     name: "ಕನ್ನಡ",
//     flag: "🇮🇳",
//     locale: "kn-IN",
//     placeholder: "ನಿಮ್ಮ ಬೆಳೆಗಳ ಬಗ್ಗೆ ಕೇಳಿ...",
//     welcome: "ಕೃಷಿ AI ಕೇಳಿ",
//     desc: "ಬೆಳೆ, ರೋಗ, ಗೊಬ್ಬರ, ನೀರಾವರಿ ಬಗ್ಗೆ ತಜ್ಞ ಸಲಹೆ ಪಡೆಯಿರಿ.",
//     listening: "ಕೇಳುತ್ತಿದ್ದೇನೆ... ಮಾತಾಡಿ",
//     online: "ಆನ್‌ಲೈನ್",
//   },
//   gu: {
//     name: "ગુજરાતી",
//     flag: "🇮🇳",
//     locale: "gu-IN",
//     placeholder: "તમારા પાક, જીવાત વિશે પૂછો...",
//     welcome: "કૃષિ AI ને પૂછો",
//     desc: "પાક, રોગ, ખાતર, સિંચાઈ અંગે નિષ્ણાત સલાહ મેળવો.",
//     listening: "સાંભળું છું... બોલો",
//     online: "ઓનલાઇન",
//   },
//   pa: {
//     name: "ਪੰਜਾਬੀ",
//     flag: "🇮🇳",
//     locale: "pa-IN",
//     placeholder: "ਆਪਣੀਆਂ ਫਸਲਾਂ ਬਾਰੇ ਪੁੱਛੋ...",
//     welcome: "ਕ੍ਰਿਸ਼ੀ AI ਨੂੰ ਪੁੱਛੋ",
//     desc: "ਫਸਲਾਂ, ਬਿਮਾਰੀਆਂ, ਖਾਦ ਬਾਰੇ ਮਾਹਰ ਸਲਾਹ ਲਓ.",
//     listening: "ਸੁਣ ਰਿਹਾ ਹਾਂ... ਬੋਲੋ",
//     online: "ਔਨਲਾਈਨ",
//   },
//   ml: {
//     name: "മലയാളം",
//     flag: "🇮🇳",
//     locale: "ml-IN",
//     placeholder: "നിങ്ങളുടെ വിളകളെ കുറിച്ച് ചോദിക്കൂ...",
//     welcome: "കൃഷി AI-യോട് ചോദിക്കൂ",
//     desc: "വിളകൾ, രോഗങ്ങൾ, വളം, ജലസേചനം എന്നിവയിൽ വിദഗ്ധ ഉപദേശം നേടൂ.",
//     listening: "കേൾക്കുന്നു... സംസാരിക്കൂ",
//     online: "ഓൺലൈൻ",
//   },
// };

// const SUGGESTIONS = [
//   "What are the best fertilizers for wheat in black cotton soil?",
//   "How to control aphids organically on my crop?",
//   "When is the best time to sow kharif crops in Maharashtra?",
//   "My crop leaves are turning yellow — what could be wrong?",
//   "How much water does 1 acre of rice need per week?",
// ];

// // ─── Icons ─────────────────────────────────────────────────────────────────
// const Icon = {
//   Plus: () => (
//     <svg
//       width="14"
//       height="14"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="currentColor"
//       strokeWidth="2.5"
//     >
//       <line x1="12" y1="5" x2="12" y2="19" />
//       <line x1="5" y1="12" x2="19" y2="12" />
//     </svg>
//   ),
//   Bot: () => (
//     <svg
//       width="18"
//       height="18"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="#1a7a4a"
//       strokeWidth="2"
//     >
//       <rect x="3" y="11" width="18" height="11" rx="2" />
//       <circle cx="12" cy="5" r="2" />
//       <path d="M12 7v4" />
//       <line
//         x1="8"
//         y1="16"
//         x2="8"
//         y2="16"
//         strokeWidth="3"
//         strokeLinecap="round"
//       />
//       <line
//         x1="12"
//         y1="16"
//         x2="12"
//         y2="16"
//         strokeWidth="3"
//         strokeLinecap="round"
//       />
//       <line
//         x1="16"
//         y1="16"
//         x2="16"
//         y2="16"
//         strokeWidth="3"
//         strokeLinecap="round"
//       />
//     </svg>
//   ),
//   Image: () => (
//     <svg
//       width="16"
//       height="16"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="currentColor"
//       strokeWidth="2"
//     >
//       <rect x="3" y="3" width="18" height="18" rx="2" />
//       <circle cx="8.5" cy="8.5" r="1.5" />
//       <polyline points="21 15 16 10 5 21" />
//     </svg>
//   ),
//   Attach: () => (
//     <svg
//       width="16"
//       height="16"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="currentColor"
//       strokeWidth="2"
//     >
//       <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
//     </svg>
//   ),
//   Mic: () => (
//     <svg
//       width="16"
//       height="16"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="currentColor"
//       strokeWidth="2"
//     >
//       <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
//       <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
//       <line x1="12" y1="19" x2="12" y2="23" />
//       <line x1="8" y1="23" x2="16" y2="23" />
//     </svg>
//   ),
//   Send: () => (
//     <svg
//       width="16"
//       height="16"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="#fff"
//       strokeWidth="2.5"
//     >
//       <line x1="22" y1="2" x2="11" y2="13" />
//       <polygon points="22 2 15 22 11 13 2 9 22 2" />
//     </svg>
//   ),
//   File: () => (
//     <svg
//       width="14"
//       height="14"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="currentColor"
//       strokeWidth="2"
//     >
//       <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
//       <polyline points="13 2 13 9 20 9" />
//     </svg>
//   ),
//   X: () => (
//     <svg
//       width="10"
//       height="10"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="currentColor"
//       strokeWidth="3"
//     >
//       <line x1="18" y1="6" x2="6" y2="18" />
//       <line x1="6" y1="6" x2="18" y2="18" />
//     </svg>
//   ),
//   Dashboard: () => (
//     <svg
//       width="16"
//       height="16"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="currentColor"
//       strokeWidth="1.8"
//     >
//       <rect x="3" y="3" width="7" height="7" />
//       <rect x="14" y="3" width="7" height="7" />
//       <rect x="14" y="14" width="7" height="7" />
//       <rect x="3" y="14" width="7" height="7" />
//     </svg>
//   ),
//   Crop: () => (
//     <svg
//       width="16"
//       height="16"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="currentColor"
//       strokeWidth="1.8"
//     >
//       <path d="M12 22V12m0 0C12 7 7 5 3 6c4 1 9 4 9 6zm0 0c0-5 5-7 9-6-4 1-9 4-9 6z" />
//     </svg>
//   ),
//   Finance: () => (
//     <svg
//       width="16"
//       height="16"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="currentColor"
//       strokeWidth="1.8"
//     >
//       <circle cx="12" cy="12" r="10" />
//       <path d="M12 6v6l4 2" />
//     </svg>
//   ),
//   Market: () => (
//     <svg
//       width="16"
//       height="16"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="currentColor"
//       strokeWidth="1.8"
//     >
//       <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
//     </svg>
//   ),
// };

// // ─── Helpers ────────────────────────────────────────────────────────────────
// const formatTime = (d) =>
//   new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
// const formatSize = (b) =>
//   b < 1024
//     ? `${b}B`
//     : b < 1048576
//       ? `${(b / 1024).toFixed(1)}KB`
//       : `${(b / 1048576).toFixed(1)}MB`;
// const uid = () => Math.random().toString(36).slice(2);

// // ─── API call ───────────────────────────────────────────────────────────────
// async function callAskAI({
//   question,
//   sessionId,
//   cropId,
//   language,
//   attachments,
// }) {
//   const formData = new FormData();
//   formData.append("question", question);
//   formData.append("language", language);
//   if (sessionId) formData.append("sessionId", sessionId);
//   if (cropId) formData.append("cropId", cropId);
//   attachments.forEach((a) => {
//     if (a.file) formData.append("files", a.file);
//   });

//   let token = null;
//   try {
//     const stored = JSON.parse(
//       localStorage.getItem("farmer-connect-auth") || "{}",
//     );
//     token = stored?.state?.accessToken;
//   } catch (_) {}

//   const headers = {};
//   if (token) headers.Authorization = `Bearer ${token}`;

//   const res = await fetch("/api/ai/ask", {
//     method: "POST",
//     headers,
//     body: formData,
//   });
//   if (!res.ok) throw new Error("AI request failed");
//   return res.json();
// }

// // ─── Sub-components ─────────────────────────────────────────────────────────

// function TypingIndicator() {
//   return (
//     <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
//       <div style={styles.avatarBot}>AI</div>
//       <div style={{ ...styles.bubble, ...styles.bubbleBot }}>
//         <div
//           style={{
//             display: "flex",
//             gap: 4,
//             alignItems: "center",
//             padding: "2px 0",
//           }}
//         >
//           {[0, 1, 2].map((i) => (
//             <span
//               key={i}
//               style={{ ...styles.typingDot, animationDelay: `${i * 0.2}s` }}
//             />
//           ))}
//         </div>
//       </div>
//     </div>
//   );
// }

// function VoiceWave() {
//   return (
//     <span
//       style={{
//         display: "inline-flex",
//         gap: 2,
//         alignItems: "center",
//         marginRight: 6,
//       }}
//     >
//       {[8, 14, 10, 16, 7].map((h, i) => (
//         <span
//           key={i}
//           style={{
//             width: 3,
//             height: h,
//             background: "#d44",
//             borderRadius: 2,
//             display: "inline-block",
//             animation: `wave 0.6s ${i * 0.1}s infinite`,
//           }}
//         />
//       ))}
//     </span>
//   );
// }

// function AttachmentPreview({ attachments, onRemove }) {
//   if (!attachments.length) return null;
//   return (
//     <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
//       {attachments.map((a, i) => (
//         <div
//           key={i}
//           style={{
//             position: "relative",
//             borderRadius: 8,
//             overflow: "hidden",
//             border: "0.5px solid #ddd",
//           }}
//         >
//           {a.type === "image" ? (
//             <img
//               src={a.preview}
//               alt={a.name}
//               style={{
//                 width: 56,
//                 height: 56,
//                 objectFit: "cover",
//                 display: "block",
//               }}
//             />
//           ) : (
//             <div
//               style={{
//                 width: 56,
//                 height: 56,
//                 background: "#f5f5f5",
//                 display: "flex",
//                 flexDirection: "column",
//                 alignItems: "center",
//                 justifyContent: "center",
//                 gap: 2,
//               }}
//             >
//               <Icon.File />
//               <span
//                 style={{
//                   fontSize: 9,
//                   textAlign: "center",
//                   padding: "0 2px",
//                   overflow: "hidden",
//                   textOverflow: "ellipsis",
//                   whiteSpace: "nowrap",
//                   maxWidth: 52,
//                   color: "#666",
//                 }}
//               >
//                 {a.name}
//               </span>
//             </div>
//           )}
//           <button
//             onClick={() => onRemove(i)}
//             style={{
//               position: "absolute",
//               top: 2,
//               right: 2,
//               width: 16,
//               height: 16,
//               borderRadius: "50%",
//               background: "rgba(0,0,0,.6)",
//               color: "#fff",
//               border: "none",
//               cursor: "pointer",
//               display: "flex",
//               alignItems: "center",
//               justifyContent: "center",
//             }}
//           >
//             <Icon.X />
//           </button>
//         </div>
//       ))}
//     </div>
//   );
// }

// function MessageBubble({ msg }) {
//   const isUser = msg.role === "user";
//   return (
//     <div
//       style={{
//         display: "flex",
//         gap: 10,
//         alignItems: "flex-start",
//         flexDirection: isUser ? "row-reverse" : "row",
//       }}
//     >
//       <div style={isUser ? styles.avatarUser : styles.avatarBot}>
//         {isUser ? "V" : "AI"}
//       </div>
//       <div>
//         <div
//           style={{
//             ...styles.bubble,
//             ...(isUser ? styles.bubbleUser : styles.bubbleBot),
//           }}
//         >
//           {msg.text && (
//             <span style={{ whiteSpace: "pre-wrap" }}>{msg.text}</span>
//           )}
//           {msg.attachments?.map((a, i) =>
//             a.type === "image" ? (
//               <img
//                 key={i}
//                 src={a.preview}
//                 alt={a.name}
//                 style={{
//                   display: "block",
//                   width: "100%",
//                   maxWidth: 220,
//                   borderRadius: 8,
//                   marginTop: 6,
//                   border: "0.5px solid #ddd",
//                 }}
//               />
//             ) : (
//               <div
//                 key={i}
//                 style={{
//                   display: "flex",
//                   alignItems: "center",
//                   gap: 6,
//                   background: "#f9f9f9",
//                   border: "0.5px solid #e0e0e0",
//                   borderRadius: 8,
//                   padding: "7px 10px",
//                   marginTop: 6,
//                   fontSize: 12,
//                   color: "#555",
//                 }}
//               >
//                 <Icon.File /> {a.name}
//                 {a.size ? ` · ${a.size}` : ""}
//               </div>
//             ),
//           )}
//         </div>
//         <div
//           style={{
//             fontSize: 10,
//             color: "#aaa",
//             marginTop: 3,
//             textAlign: isUser ? "right" : "left",
//           }}
//         >
//           {formatTime(msg.time)}
//         </div>
//       </div>
//     </div>
//   );
// }

// // ─── Main component ─────────────────────────────────────────────────────────
// export default function AIAdvisorPage() {
//   const [lang, setLang] = useState("en");
//   const [sessions, setSessions] = useState([]);
//   const [activeSessionId, setActiveSessionId] = useState(null);
//   const [messages, setMessages] = useState([]);
//   const [input, setInput] = useState("");
//   const [attachments, setAttachments] = useState([]);
//   const [isTyping, setIsTyping] = useState(false);
//   const [isRecording, setIsRecording] = useState(false);
//   const [voiceError, setVoiceError] = useState("");
//   const [backendSessionId, setBackendSessionId] = useState(null);

//   const messagesEndRef = useRef(null);
//   const textareaRef = useRef(null);
//   const imgInputRef = useRef(null);
//   const fileInputRef = useRef(null);
//   const recognitionRef = useRef(null);

//   // ── FIX: Use refs so sendMessage / toggleVoice always see latest values ──
//   const isRecordingRef = useRef(false);
//   const langRef = useRef(lang);
//   const inputRef = useRef(input);
//   const attachmentsRef = useRef(attachments);
//   const activeSessionIdRef = useRef(activeSessionId);
//   const backendSessionIdRef = useRef(backendSessionId);

//   useEffect(() => {
//     langRef.current = lang;
//   }, [lang]);
//   useEffect(() => {
//     inputRef.current = input;
//   }, [input]);
//   useEffect(() => {
//     attachmentsRef.current = attachments;
//   }, [attachments]);
//   useEffect(() => {
//     activeSessionIdRef.current = activeSessionId;
//   }, [activeSessionId]);
//   useEffect(() => {
//     backendSessionIdRef.current = backendSessionId;
//   }, [backendSessionId]);

//   const L = LANGS[lang];

//   useEffect(() => {
//     messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
//   }, [messages, isTyping]);

//   // ── Reset textarea height after send ──
//   const resetTextarea = () => {
//     if (textareaRef.current) {
//       textareaRef.current.style.height = "auto";
//     }
//   };

//   // ── Language change ──
//   const handleLangChange = (e) => {
//     const newLang = e.target.value;
//     setLang(newLang);
//     langRef.current = newLang;
//     if (recognitionRef.current) {
//       recognitionRef.current.lang = LANGS[newLang].locale;
//     }
//   };

//   // ── New conversation ──
//   const newConversation = () => {
//     const id = uid();
//     const session = {
//       id,
//       title: "New Conversation",
//       time: new Date(),
//       msgCount: 0,
//     };
//     setSessions((prev) => [session, ...prev]);
//     setActiveSessionId(id);
//     activeSessionIdRef.current = id;
//     setMessages([]);
//     setBackendSessionId(null);
//     backendSessionIdRef.current = null;
//     setAttachments([]);
//     attachmentsRef.current = [];
//   };

//   // ── Load session ──
//   const loadSession = (s) => {
//     setActiveSessionId(s.id);
//     activeSessionIdRef.current = s.id;
//     setMessages(s.savedMessages || []);
//     setBackendSessionId(s.backendId || null);
//     backendSessionIdRef.current = s.backendId || null;
//   };

//   // ── Image upload ──
//   const handleImages = (e) => {
//     Array.from(e.target.files).forEach((file) => {
//       const reader = new FileReader();
//       reader.onload = (ev) => {
//         setAttachments((prev) => {
//           const next = [
//             ...prev,
//             {
//               id: uid(),
//               type: "image",
//               name: file.name,
//               preview: ev.target.result,
//               file,
//             },
//           ];
//           attachmentsRef.current = next;
//           return next;
//         });
//       };
//       reader.readAsDataURL(file);
//     });
//     e.target.value = "";
//   };

//   // ── File upload ──
//   const handleFiles = (e) => {
//     Array.from(e.target.files).forEach((file) => {
//       setAttachments((prev) => {
//         const next = [
//           ...prev,
//           {
//             id: uid(),
//             type: "file",
//             name: file.name,
//             size: formatSize(file.size),
//             file,
//           },
//         ];
//         attachmentsRef.current = next;
//         return next;
//       });
//     });
//     e.target.value = "";
//   };

//   const removeAttachment = (i) => {
//     setAttachments((prev) => {
//       const next = prev.filter((_, idx) => idx !== i);
//       attachmentsRef.current = next;
//       return next;
//     });
//   };

//   // ── FIX: sendMessage uses refs, not stale closure values ──
//   const sendMessage = useCallback(async (overrideText) => {
//     const text = (
//       overrideText !== undefined ? overrideText : inputRef.current
//     ).trim();
//     const currentAttachments = attachmentsRef.current;

//     if (!text && !currentAttachments.length) return;

//     // Create session if none
//     let sessId = activeSessionIdRef.current;
//     if (!sessId) {
//       sessId = uid();
//       const newSess = {
//         id: sessId,
//         title: (text || "Media query").slice(0, 50),
//         time: new Date(),
//         savedMessages: [],
//         msgCount: 0,
//       };
//       setSessions((prev) => [newSess, ...prev]);
//       setActiveSessionId(sessId);
//       activeSessionIdRef.current = sessId;
//     }

//     const userMsg = {
//       id: uid(),
//       role: "user",
//       text,
//       attachments: [...currentAttachments],
//       time: new Date(),
//     };
//     setMessages((prev) => [...prev, userMsg]);
//     setInput("");
//     inputRef.current = "";
//     setAttachments([]);
//     attachmentsRef.current = [];
//     resetTextarea();
//     setIsTyping(true);

//     setSessions((prev) =>
//       prev.map((s) =>
//         s.id === sessId
//           ? {
//               ...s,
//               title: text.slice(0, 50) || s.title,
//               savedMessages: [...(s.savedMessages || []), userMsg],
//               msgCount: (s.msgCount || 0) + 1,
//             }
//           : s,
//       ),
//     );

//     try {
//       const data = await callAskAI({
//         question: text || "Please analyze the attached files.",
//         sessionId: backendSessionIdRef.current,
//         language: langRef.current,
//         attachments: currentAttachments,
//       });

//       const aiMsg = {
//         id: uid(),
//         role: "assistant",
//         text: data.response,
//         attachments: [],
//         time: new Date(),
//       };
//       setBackendSessionId(data.sessionId);
//       backendSessionIdRef.current = data.sessionId;
//       setMessages((prev) => [...prev, aiMsg]);
//       setSessions((prev) =>
//         prev.map((s) =>
//           s.id === sessId
//             ? {
//                 ...s,
//                 backendId: data.sessionId,
//                 savedMessages: [...(s.savedMessages || []), aiMsg],
//               }
//             : s,
//         ),
//       );
//     } catch (err) {
//       console.error(err);
//       const errMsg = {
//         id: uid(),
//         role: "assistant",
//         text: "Sorry, I couldn't connect to the server. Please check your connection and try again.",
//         attachments: [],
//         time: new Date(),
//       };
//       setMessages((prev) => [...prev, errMsg]);
//     } finally {
//       setIsTyping(false);
//     }
//   }, []); // no deps — reads everything from refs

 

//   const toggleVoice = useCallback(() => {
//     // Check if user is online
//     if (!navigator.onLine) {
//       setVoiceError("You appear to be offline. Speech recognition requires an internet connection.");
//       return;
//     }

//     const SpeechRec =
//       window.SpeechRecognition || window.webkitSpeechRecognition;

//     if (!SpeechRec) {
//       setVoiceError("Voice input is not supported in this browser. Please use Google Chrome for best results.");
//       return;
//     }

//     setVoiceError("");

//     if (isRecordingRef.current) {
//       recognitionRef.current?.stop();
//       return;
//     }

//     const rec = new SpeechRec();

//     rec.lang = LANGS[langRef.current].locale;
//     rec.continuous = false;
//     rec.interimResults = true;
//     rec.maxAlternatives = 1;

//     // Additional settings for better reliability
//     if (rec.grammars) {
//       rec.grammars = new webkitSpeechGrammarList();
//     }

//     // Set service URI if available (helps with some network issues)
//     if (rec.serviceURI) {
//       console.log("Speech recognition service URI:", rec.serviceURI);
//     }

//     let finalTranscript = "";
//     let interimTranscript = "";
//     let recognitionTimeout;

//     rec.onstart = () => {
//       console.log("Speech recognition started");
//       // Set a timeout to stop recognition after 30 seconds
//       recognitionTimeout = setTimeout(() => {
//         if (recognitionRef.current) {
//           console.log("Speech recognition timeout - stopping");
//           recognitionRef.current.stop();
//         }
//       }, 30000);
//     };

//     rec.onresult = (event) => {
//       console.log("Speech recognition result received");
//       for (let i = event.resultIndex; i < event.results.length; i++) {
//         const transcript = event.results[i][0]?.transcript || "";

//         if (event.results[i].isFinal) {
//           finalTranscript += transcript + " ";
//           console.log("Final transcript:", transcript);
//         } else {
//           interimTranscript += transcript;
//           console.log("Interim transcript:", transcript);
//         }
//       }

//       const combined = (finalTranscript + interimTranscript).trim();
//       setInput(combined);
//       inputRef.current = combined;
//     };

//     rec.onerror = (e) => {
//       isRecordingRef.current = false;
//       setIsRecording(false);
//       recognitionRef.current = null;

//       console.log("Speech error:", e.error, e);

//       // Don't show error for "aborted" as it's usually not a real error
//       if (e.error === "aborted") {
//         return;
//       }

//       switch (e.error) {
//         case "not-allowed":
//           setVoiceError("Microphone access denied. Please allow microphone access in your browser settings and try again.");
//           break;
//         case "no-speech":
//           setVoiceError("No speech detected. Please speak clearly and try again.");
//           break;
//         case "network":
//           setVoiceError("Speech recognition requires internet connection. Please check your connection and try using Chrome browser for best results.");
//           break;
//         case "audio-capture":
//           setVoiceError("Microphone not found or not accessible. Please check your microphone settings.");
//           break;
//         case "service-not-allowed":
//           setVoiceError("Speech recognition service not available. Please try using Google Chrome browser.");
//           break;
//         case "bad-grammar":
//           setVoiceError("Speech recognition configuration error. Please refresh the page and try again.");
//           break;
//         case "language-not-supported":
//           setVoiceError("Selected language not supported for speech recognition. Please try English.");
//           break;
//         default:
//           setVoiceError(`Voice input error: ${e.error}. Please try again or use text input.`);
//       }
//     };

//     rec.onend = () => {
//       console.log("Speech recognition ended");
//       isRecordingRef.current = false;
//       setIsRecording(false);
//       recognitionRef.current = null;

//       // Clear the timeout
//       if (recognitionTimeout) {
//         clearTimeout(recognitionTimeout);
//       }

//       const captured = (finalTranscript + interimTranscript).trim();
//       console.log("Captured text:", captured);

//       if (captured) {
//         setInput(captured);
//         inputRef.current = captured;

//         // Auto-send the voice message after successful recognition
//         setTimeout(() => {
//           sendMessage(captured);
//         }, 500); // Small delay to allow UI to update
//       } else if (!voiceError) {
//         // Only show this message if there was no other error
//         setVoiceError("No speech detected. Please try speaking again.");
//       }
//     };

//     recognitionRef.current = rec;

//     // Check microphone permission before starting
//     setVoiceError(""); // Clear any previous errors immediately
//     navigator.mediaDevices
//       .getUserMedia({ audio: true })
//       .then((stream) => {
//         // Stop the test stream immediately
//         stream.getTracks().forEach(track => track.stop());

//         isRecordingRef.current = true;
//         setIsRecording(true);
//         console.log("Starting speech recognition...");
//         rec.start();
//       })
//       .catch((err) => {
//         console.log("Microphone permission error:", err);
//         if (err.name === 'NotAllowedError') {
//           setVoiceError("Microphone access denied. Please click 'Allow' when prompted for microphone access.");
//         } else if (err.name === 'NotFoundError') {
//           setVoiceError("No microphone found. Please check your microphone is connected and try again.");
//         } else {
//           setVoiceError("Microphone error: " + err.message + ". Please check your microphone settings.");
//         }
//       });
//   }, []);
//   // Cleanup on unmount
//   useEffect(() => {
//     return () => {
//       if (recognitionRef.current) {
//         try {
//           recognitionRef.current.stop();
//         } catch {}
//         recognitionRef.current = null;
//       }
//     };
//   }, []);

//   const handleKey = (e) => {
//     if (e.key === "Enter" && !e.shiftKey) {
//       e.preventDefault();
//       sendMessage();
//     }
//   };

//   // ── FIX: sendSuggestion no longer uses setTimeout hack ──
//   // It passes text directly to sendMessage as an override argument
//   const sendSuggestion = (text) => {
//     setInput(text);
//     inputRef.current = text;
//     sendMessage(text);
//   };

//   const showWelcome = messages.length === 0;

//   return (
//     <>
// eState, useEffect, useRef } from 'react'
// import { RiRobot2Line, RiSendPlane2Line, RiAddLine, RiDeleteBinLine, RiLeafLine } from 'react-icons/ri'
// import { GiWheat } from 'react-icons/gi'
// import { aiAPI } from '../api/services'
// import { PageLoader, EmptyState, Spinner } from '../components/ui'
// import { fmt, getErrMsg } from '../utils/helpers'
// import toast from 'react-hot-toast'

// const SUGGESTED = [
//   'What are the best fertilizers for wheat in black cotton soil?',
//   'How to control aphids organically on my crop?',
//   'When is the best time to sow kharif crops in Maharashtra?',
//   'My crop leaves are turning yellow — what could be wrong?',
//   'How much water does 1 acre of rice need per week?',
// ]

// export default function AIAdvisorPage() {
//   const [sessions,     setSessions]     = useState([])
//   const [activeSession, setActiveSession] = useState(null)
//   const [messages,     setMessages]     = useState([])
//   const [input,        setInput]        = useState('')
//   const [sending,      setSending]      = useState(false)
//   const [loading,      setLoading]      = useState(true)
//   const [tips,         setTips]         = useState('')
//   const messagesEndRef = useRef(null)

//   useEffect(() => {
//     fetchSessions()
//     fetchTips()
//   }, [])

//   useEffect(() => {
//     messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
//   }, [messages])

//   const fetchSessions = async () => {
//     try {
//       const res = await aiAPI.getSessions({ limit: 20 })
//       setSessions(res.data.docs || [])
//     } catch (_) {}
//     finally { setLoading(false) }
//   }

//   const fetchTips = async () => {
//     try {
//       const res = await aiAPI.seasonalTips()
//       setTips(res.data.tips)
//     } catch (_) {}
//   }

//   const openSession = async (session) => {
//     setActiveSession(session)
//     try {
//       const res = await aiAPI.getSession(session._id)
//       setMessages(res.data.session.messages || [])
//     } catch (err) { toast.error(getErrMsg(err)) }
//   }

//   const newSession = () => {
//     setActiveSession(null)
//     setMessages([])
//   }

//   const sendMessage = async (text) => {
//     const question = text || input.trim()
//     if (!question) return
//     setInput('')
//     setSending(true)

//     // Optimistically add user message
//     setMessages((m) => [...m, { role: 'user', content: question }])

//     try {
//       const res = await aiAPI.ask({ question, sessionId: activeSession?._id })
//       const { response, sessionId } = res.data

//       setMessages((m) => [...m, { role: 'assistant', content: response }])

//       // If new session was created, set it as active
//       if (!activeSession) {
//         const sess = { _id: sessionId, title: question.substring(0, 50), updatedAt: new Date() }
//         setActiveSession(sess)
//         setSessions((s) => [sess, ...s])
//       }
//     } catch (err) {
//       setMessages((m) => m.slice(0, -1)) // remove optimistic user msg
//       toast.error(getErrMsg(err))
//     }
//     finally { setSending(false) }
//   }

//   const deleteSession = async (id, e) => {
//     e.stopPropagation()
//     try {
//       await aiAPI.deleteSession(id)
//       setSessions((s) => s.filter((x) => x._id !== id))
//       if (activeSession?._id === id) newSession()
//       toast.success('Session deleted')
//     } catch (err) { toast.error(getErrMsg(err)) }
//   }

//   if (loading) return <PageLoader />

//   return (
//     <div className="animate-fade-in">
//       <div className="flex items-center gap-2 mb-5">
//         <RiRobot2Line className="text-green-600" size={24} />
//         <h1 className="page-title">AI Crop Advisor</h1>
//       </div>

//       <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 h-[calc(100vh-160px)]">

//         {/* Sidebar — sessions */}
//         <div className="lg:col-span-1 flex flex-col gap-3">
//           <button className="btn-outline w-full" onClick={newSession}>
//             <RiAddLine size={16} /> New Conversation
//           </button>

//           <div className="card flex-1 overflow-y-auto p-3 space-y-1 scrollbar-hide">
//             <p className="text-xs text-gray-400 font-medium px-2 mb-2">Recent Sessions</p>
//             {sessions.length === 0 ? (
//               <p className="text-xs text-gray-400 text-center py-4">No sessions yet</p>
//             ) : sessions.map((s) => (
//               <div
//                 key={s._id}
//                 className={`flex items-center justify-between p-2 rounded-xl cursor-pointer transition-colors group ${
//                   activeSession?._id === s._id ? 'bg-green-50 text-green-700' : 'hover:bg-gray-50 text-gray-700'
//                 }`}
//                 onClick={() => openSession(s)}
//               >
//                 <div className="flex-1 min-w-0">
//                   <p className="text-xs font-medium truncate">{s.title || 'Conversation'}</p>
//                   <p className="text-[10px] text-gray-400">{fmt.timeAgo(s.updatedAt)}</p>
//                 </div>
//                 <button
//                   className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-400 ml-1 flex-shrink-0"
//                   onClick={(e) => deleteSession(s._id, e)}
//                 >
//                   <RiDeleteBinLine size={13} />
//                 </button>
//               </div>
//             ))}
//           </div>
//         </div>

//         {/* Chat area */}
//         <div className="lg:col-span-3 card flex flex-col p-0 overflow-hidden">

//           {/* Chat header */}
//           <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100">
//             <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
//               <RiRobot2Line className="text-green-600" size={16} />
//             </div>
//             <div>
//               <p className="font-semibold text-sm text-gray-900">Krishi AI</p>
//               <p className="text-xs text-green-600 flex items-center gap-1">
//                 <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" /> Online
//               </p>
//             </div>
//           </div>

//           {/* Messages */}
//           <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 scrollbar-hide">
//             {messages.length === 0 && !sending ? (
//               <div className="h-full flex flex-col items-center justify-center text-center gap-4">
//                 <div className="w-16 h-16 bg-green-50 rounded-2xl flex items-center justify-center">
//                   <GiWheat className="text-green-600 text-3xl" />
//                 </div>
//                 <div>
//                   <h3 className="font-semibold text-gray-800 mb-1">Ask Krishi AI</h3>
//                   <p className="text-sm text-gray-500 max-w-xs">
//                     Get expert advice on crops, diseases, fertilizers, irrigation, and more
//                   </p>
//                 </div>

//                 {tips && (
//                   <div className="bg-green-50 border border-green-100 rounded-xl p-4 text-left max-w-md w-full">
//                     <p className="text-xs font-semibold text-green-700 flex items-center gap-1 mb-2">
//                       <RiLeafLine /> Seasonal Tips for You
//                     </p>
//                     <p className="text-xs text-gray-700 whitespace-pre-wrap">{tips}</p>
//                   </div>
//                 )}

//                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-md">
//                   {SUGGESTED.map((s, i) => (
//                     <button
//                       key={i}
//                       className="text-left text-xs bg-gray-50 hover:bg-green-50 hover:border-green-200 border border-gray-100 rounded-xl p-3 transition-colors"
//                       onClick={() => sendMessage(s)}
//                     >
//                       {s}
//                     </button>
//                   ))}
//                 </div>
//               </div>
//             ) : (
//               messages.map((msg, i) => (
//                 <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
//                   {msg.role === 'assistant' && (
//                     <div className="w-7 h-7 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
//                       <RiRobot2Line className="text-green-600" size={14} />
//                     </div>
//                   )}
//                   <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${
//                     msg.role === 'user'
//                       ? 'bg-green-600 text-white rounded-br-sm'
//                       : 'bg-gray-100 text-gray-800 rounded-bl-sm'
//                   }`}>
//                     <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
//                   </div>
//                 </div>
//               ))
//             )}

//             {sending && (
//               <div className="flex gap-3 justify-start">
//                 <div className="w-7 h-7 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
//                   <RiRobot2Line className="text-green-600" size={14} />
//                 </div>
//                 <div className="bg-gray-100 rounded-2xl rounded-bl-sm px-4 py-3">
//                   <div className="flex gap-1 items-center h-5">
//                     {[0,1,2].map((i) => (
//                       <span key={i} className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
//                     ))}
//                   </div>
//                 </div>
//               </div>
//             )}
//             <div ref={messagesEndRef} />
//           </div>

//           {/* Input bar */}
//           <div className="px-5 py-4 border-t border-gray-100">
//             <form
//               className="flex gap-3"
//               onSubmit={(e) => { e.preventDefault(); sendMessage() }}
//             >
//               <input
//                 className="input flex-1"
//                 value={input}
//                 onChange={(e) => setInput(e.target.value)}
//                 placeholder="Ask about your crops, pests, fertilizers..."
//                 disabled={sending}
//               />
//               <button
//                 type="submit"
//                 className="btn-primary px-4"
//                 disabled={sending || !input.trim()}
//               >
//                 {sending ? <Spinner size={18} /> : <RiSendPlane2Line size={18} />}
//               </button>
//             </form>
//           </div>
//         </div>
//       </div>
//     </div>
//   )
// }

//

// import { useState, useRef, useEffect, useCallback } from "react";

// // ─── Language config ───────────────────────────────────────────────────────
// const LANGS = {
//   en: {
//     name: "English",
//     flag: "🌐",
//     locale: "en-IN",
//     placeholder: "Ask about your crops, pests, fertilizers...",
//     welcome: "Ask Krishi AI",
//     desc: "Get expert advice on crops, diseases, fertilizers, irrigation, and more. Upload photos or speak in your language.",
//     listening: "Listening... speak now",
//     online: "Online",
//   },
//   hi: {
//     name: "हिंदी",
//     flag: "🇮🇳",
//     locale: "hi-IN",
//     placeholder: "अपनी फसल, कीट, खाद के बारे में पूछें...",
//     welcome: "कृषि AI से पूछें",
//     desc: "फसल, रोग, खाद, सिंचाई पर विशेषज्ञ सलाह लें। फोटो अपलोड करें या बोलें।",
//     listening: "सुन रहा हूं... बोलिए",
//     online: "ऑनलाइन",
//   },
//   mr: {
//     name: "मराठी",
//     flag: "🇮🇳",
//     locale: "mr-IN",
//     placeholder: "तुमची पीके, कीड, खते याबद्दल विचारा...",
//     welcome: "कृषी AI ला विचारा",
//     desc: "पीक, रोग, खते, सिंचन याबद्दल तज्ज्ञ सल्ला मिळवा.",
//     listening: "ऐकत आहे... बोला",
//     online: "ऑनलाइन",
//   },
//   te: {
//     name: "తెలుగు",
//     flag: "🇮🇳",
//     locale: "te-IN",
//     placeholder: "మీ పంటలు, తెగుళ్ళు గురించి అడగండి...",
//     welcome: "కృషి AI అడగండి",
//     desc: "పంటలు, వ్యాధులు, ఎరువులు, నీటిపారుదల గురించి నిపుణుల సలహా పొందండి.",
//     listening: "వింటున్నాను... మాట్లాడండి",
//     online: "ఆన్‌లైన్",
//   },
//   ta: {
//     name: "தமிழ்",
//     flag: "🇮🇳",
//     locale: "ta-IN",
//     placeholder: "உங்கள் பயிர்கள் பற்றி கேளுங்கள்...",
//     welcome: "கிருஷி AI-ஐ கேளுங்கள்",
//     desc: "பயிர்கள், நோய்கள், உரங்கள் குறித்த நிபுணர் ஆலோசனை பெறுங்கள்.",
//     listening: "கேட்கிறேன்... பேசுங்கள்",
//     online: "ஆன்லைன்",
//   },
//   kn: {
//     name: "ಕನ್ನಡ",
//     flag: "🇮🇳",
//     locale: "kn-IN",
//     placeholder: "ನಿಮ್ಮ ಬೆಳೆಗಳ ಬಗ್ಗೆ ಕೇಳಿ...",
//     welcome: "ಕೃಷಿ AI ಕೇಳಿ",
//     desc: "ಬೆಳೆ, ರೋಗ, ಗೊಬ್ಬರ, ನೀರಾವರಿ ಬಗ್ಗೆ ತಜ್ಞ ಸಲಹೆ ಪಡೆಯಿರಿ.",
//     listening: "ಕೇಳುತ್ತಿದ್ದೇನೆ... ಮಾತಾಡಿ",
//     online: "ಆನ್‌ಲೈನ್",
//   },
//   gu: {
//     name: "ગુજરાતી",
//     flag: "🇮🇳",
//     locale: "gu-IN",
//     placeholder: "તમારા પાક, જીવાત વિશે પૂછો...",
//     welcome: "કૃષિ AI ને પૂછો",
//     desc: "પાક, રોગ, ખાતર, સિંચાઈ અંગે નિષ્ણાત સલાહ મેળવો.",
//     listening: "સાંભળું છું... બોલો",
//     online: "ઓનલાઇન",
//   },
//   pa: {
//     name: "ਪੰਜਾਬੀ",
//     flag: "🇮🇳",
//     locale: "pa-IN",
//     placeholder: "ਆਪਣੀਆਂ ਫਸਲਾਂ ਬਾਰੇ ਪੁੱਛੋ...",
//     welcome: "ਕ੍ਰਿਸ਼ੀ AI ਨੂੰ ਪੁੱਛੋ",
//     desc: "ਫਸਲਾਂ, ਬਿਮਾਰੀਆਂ, ਖਾਦ ਬਾਰੇ ਮਾਹਰ ਸਲਾਹ ਲਓ.",
//     listening: "ਸੁਣ ਰਿਹਾ ਹਾਂ... ਬੋਲੋ",
//     online: "ਔਨਲਾਈਨ",
//   },
//   ml: {
//     name: "മലയാളം",
//     flag: "🇮🇳",
//     locale: "ml-IN",
//     placeholder: "നിങ്ങളുടെ വിളകളെ കുറിച്ച് ചോദിക്കൂ...",
//     welcome: "കൃഷി AI-യോട് ചോദിക്കൂ",
//     desc: "വിളകൾ, രോഗങ്ങൾ, വളം, ജലസേചനം എന്നിവയിൽ വിദഗ്ധ ഉപദേശം നേടൂ.",
//     listening: "കേൾക്കുന്നു... സംസാരിക്കൂ",
//     online: "ഓൺലൈൻ",
//   },
// };

// const SUGGESTIONS = [
//   "What are the best fertilizers for wheat in black cotton soil?",
//   "How to control aphids organically on my crop?",
//   "When is the best time to sow kharif crops in Maharashtra?",
//   "My crop leaves are turning yellow — what could be wrong?",
//   "How much water does 1 acre of rice need per week?",
// ];

// // ─── Icons ─────────────────────────────────────────────────────────────────
// const Icon = {
//   Plus: () => (
//     <svg
//       width="14"
//       height="14"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="currentColor"
//       strokeWidth="2.5"
//     >
//       <line x1="12" y1="5" x2="12" y2="19" />
//       <line x1="5" y1="12" x2="19" y2="12" />
//     </svg>
//   ),
//   Bot: () => (
//     <svg
//       width="18"
//       height="18"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="#1a7a4a"
//       strokeWidth="2"
//     >
//       <rect x="3" y="11" width="18" height="11" rx="2" />
//       <circle cx="12" cy="5" r="2" />
//       <path d="M12 7v4" />
//       <line
//         x1="8"
//         y1="16"
//         x2="8"
//         y2="16"
//         strokeWidth="3"
//         strokeLinecap="round"
//       />
//       <line
//         x1="12"
//         y1="16"
//         x2="12"
//         y2="16"
//         strokeWidth="3"
//         strokeLinecap="round"
//       />
//       <line
//         x1="16"
//         y1="16"
//         x2="16"
//         y2="16"
//         strokeWidth="3"
//         strokeLinecap="round"
//       />
//     </svg>
//   ),
//   Image: () => (
//     <svg
//       width="16"
//       height="16"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="currentColor"
//       strokeWidth="2"
//     >
//       <rect x="3" y="3" width="18" height="18" rx="2" />
//       <circle cx="8.5" cy="8.5" r="1.5" />
//       <polyline points="21 15 16 10 5 21" />
//     </svg>
//   ),
//   Attach: () => (
//     <svg
//       width="16"
//       height="16"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="currentColor"
//       strokeWidth="2"
//     >
//       <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
//     </svg>
//   ),
//   Mic: () => (
//     <svg
//       width="16"
//       height="16"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="currentColor"
//       strokeWidth="2"
//     >
//       <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
//       <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
//       <line x1="12" y1="19" x2="12" y2="23" />
//       <line x1="8" y1="23" x2="16" y2="23" />
//     </svg>
//   ),
//   Send: () => (
//     <svg
//       width="16"
//       height="16"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="#fff"
//       strokeWidth="2.5"
//     >
//       <line x1="22" y1="2" x2="11" y2="13" />
//       <polygon points="22 2 15 22 11 13 2 9 22 2" />
//     </svg>
//   ),
//   File: () => (
//     <svg
//       width="14"
//       height="14"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="currentColor"
//       strokeWidth="2"
//     >
//       <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
//       <polyline points="13 2 13 9 20 9" />
//     </svg>
//   ),
//   X: () => (
//     <svg
//       width="10"
//       height="10"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="currentColor"
//       strokeWidth="3"
//     >
//       <line x1="18" y1="6" x2="6" y2="18" />
//       <line x1="6" y1="6" x2="18" y2="18" />
//     </svg>
//   ),
//   Dashboard: () => (
//     <svg
//       width="16"
//       height="16"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="currentColor"
//       strokeWidth="1.8"
//     >
//       <rect x="3" y="3" width="7" height="7" />
//       <rect x="14" y="3" width="7" height="7" />
//       <rect x="14" y="14" width="7" height="7" />
//       <rect x="3" y="14" width="7" height="7" />
//     </svg>
//   ),
//   Crop: () => (
//     <svg
//       width="16"
//       height="16"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="currentColor"
//       strokeWidth="1.8"
//     >
//       <path d="M12 22V12m0 0C12 7 7 5 3 6c4 1 9 4 9 6zm0 0c0-5 5-7 9-6-4 1-9 4-9 6z" />
//     </svg>
//   ),
//   Finance: () => (
//     <svg
//       width="16"
//       height="16"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="currentColor"
//       strokeWidth="1.8"
//     >
//       <circle cx="12" cy="12" r="10" />
//       <path d="M12 6v6l4 2" />
//     </svg>
//   ),
//   Market: () => (
//     <svg
//       width="16"
//       height="16"
//       viewBox="0 0 24 24"
//       fill="none"
//       stroke="currentColor"
//       strokeWidth="1.8"
//     >
//       <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
//     </svg>
//   ),
// };

// // ─── Helpers ────────────────────────────────────────────────────────────────
// const formatTime = (d) =>
//   new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
// const formatSize = (b) =>
//   b < 1024
//     ? `${b}B`
//     : b < 1048576
//       ? `${(b / 1024).toFixed(1)}KB`
//       : `${(b / 1048576).toFixed(1)}MB`;
// const uid = () => Math.random().toString(36).slice(2);

// // ─── API call ───────────────────────────────────────────────────────────────
// async function callAskAI({
//   question,
//   sessionId,
//   cropId,
//   language,
//   attachments,
// }) {
//   const formData = new FormData();
//   formData.append("question", question);
//   formData.append("language", language);
//   if (sessionId) formData.append("sessionId", sessionId);
//   if (cropId) formData.append("cropId", cropId);
//   attachments.forEach((a) => {
//     if (a.file) formData.append("files", a.file);
//   });

//   let token = null;
//   try {
//     const stored = JSON.parse(
//       localStorage.getItem("farmer-connect-auth") || "{}",
//     );
//     token = stored?.state?.accessToken;
//   } catch (_) {}

//   const headers = {};
//   if (token) headers.Authorization = `Bearer ${token}`;

//   const res = await fetch("/api/ai/ask", {
//     method: "POST",
//     headers,
//     body: formData,
//   });
//   if (!res.ok) throw new Error("AI request failed");
//   return res.json();
// }

// // ─── Sub-components ─────────────────────────────────────────────────────────

// function TypingIndicator() {
//   return (
//     <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
//       <div style={styles.avatarBot}>AI</div>
//       <div style={{ ...styles.bubble, ...styles.bubbleBot }}>
//         <div
//           style={{
//             display: "flex",
//             gap: 4,
//             alignItems: "center",
//             padding: "2px 0",
//           }}
//         >
//           {[0, 1, 2].map((i) => (
//             <span
//               key={i}
//               style={{ ...styles.typingDot, animationDelay: `${i * 0.2}s` }}
//             />
//           ))}
//         </div>
//       </div>
//     </div>
//   );
// }

// function VoiceWave() {
//   return (
//     <span
//       style={{
//         display: "inline-flex",
//         gap: 2,
//         alignItems: "center",
//         marginRight: 6,
//       }}
//     >
//       {[8, 14, 10, 16, 7].map((h, i) => (
//         <span
//           key={i}
//           style={{
//             width: 3,
//             height: h,
//             background: "#d44",
//             borderRadius: 2,
//             display: "inline-block",
//             animation: `wave 0.6s ${i * 0.1}s infinite`,
//           }}
//         />
//       ))}
//     </span>
//   );
// }

// function AttachmentPreview({ attachments, onRemove }) {
//   if (!attachments.length) return null;
//   return (
//     <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
//       {attachments.map((a, i) => (
//         <div
//           key={i}
//           style={{
//             position: "relative",
//             borderRadius: 8,
//             overflow: "hidden",
//             border: "0.5px solid #ddd",
//           }}
//         >
//           {a.type === "image" ? (
//             <img
//               src={a.preview}
//               alt={a.name}
//               style={{
//                 width: 56,
//                 height: 56,
//                 objectFit: "cover",
//                 display: "block",
//               }}
//             />
//           ) : (
//             <div
//               style={{
//                 width: 56,
//                 height: 56,
//                 background: "#f5f5f5",
//                 display: "flex",
//                 flexDirection: "column",
//                 alignItems: "center",
//                 justifyContent: "center",
//                 gap: 2,
//               }}
//             >
//               <Icon.File />
//               <span
//                 style={{
//                   fontSize: 9,
//                   textAlign: "center",
//                   padding: "0 2px",
//                   overflow: "hidden",
//                   textOverflow: "ellipsis",
//                   whiteSpace: "nowrap",
//                   maxWidth: 52,
//                   color: "#666",
//                 }}
//               >
//                 {a.name}
//               </span>
//             </div>
//           )}
//           <button
//             onClick={() => onRemove(i)}
//             style={{
//               position: "absolute",
//               top: 2,
//               right: 2,
//               width: 16,
//               height: 16,
//               borderRadius: "50%",
//               background: "rgba(0,0,0,.6)",
//               color: "#fff",
//               border: "none",
//               cursor: "pointer",
//               display: "flex",
//               alignItems: "center",
//               justifyContent: "center",
//             }}
//           >
//             <Icon.X />
//           </button>
//         </div>
//       ))}
//     </div>
//   );
// }

// function MessageBubble({ msg }) {
//   const isUser = msg.role === "user";
//   return (
//     <div
//       style={{
//         display: "flex",
//         gap: 10,
//         alignItems: "flex-start",
//         flexDirection: isUser ? "row-reverse" : "row",
//       }}
//     >
//       <div style={isUser ? styles.avatarUser : styles.avatarBot}>
//         {isUser ? "V" : "AI"}
//       </div>
//       <div>
//         <div
//           style={{
//             ...styles.bubble,
//             ...(isUser ? styles.bubbleUser : styles.bubbleBot),
//           }}
//         >
//           {msg.text && (
//             <span style={{ whiteSpace: "pre-wrap" }}>{msg.text}</span>
//           )}
//           {msg.attachments?.map((a, i) =>
//             a.type === "image" ? (
//               <img
//                 key={i}
//                 src={a.preview}
//                 alt={a.name}
//                 style={{
//                   display: "block",
//                   width: "100%",
//                   maxWidth: 220,
//                   borderRadius: 8,
//                   marginTop: 6,
//                   border: "0.5px solid #ddd",
//                 }}
//               />
//             ) : (
//               <div
//                 key={i}
//                 style={{
//                   display: "flex",
//                   alignItems: "center",
//                   gap: 6,
//                   background: "#f9f9f9",
//                   border: "0.5px solid #e0e0e0",
//                   borderRadius: 8,
//                   padding: "7px 10px",
//                   marginTop: 6,
//                   fontSize: 12,
//                   color: "#555",
//                 }}
//               >
//                 <Icon.File /> {a.name}
//                 {a.size ? ` · ${a.size}` : ""}
//               </div>
//             ),
//           )}
//         </div>
//         <div
//           style={{
//             fontSize: 10,
//             color: "#aaa",
//             marginTop: 3,
//             textAlign: isUser ? "right" : "left",
//           }}
//         >
//           {formatTime(msg.time)}
//         </div>
//       </div>
//     </div>
//   );
// }

// // ─── Main component ─────────────────────────────────────────────────────────
// export default function AIAdvisorPage() {
//   const [lang, setLang] = useState("en");
//   const [sessions, setSessions] = useState([]);
//   const [activeSessionId, setActiveSessionId] = useState(null);
//   const [messages, setMessages] = useState([]);
//   const [input, setInput] = useState("");
//   const [attachments, setAttachments] = useState([]);
//   const [isTyping, setIsTyping] = useState(false);
//   const [isRecording, setIsRecording] = useState(false);
//   const [voiceError, setVoiceError] = useState("");
//   const [backendSessionId, setBackendSessionId] = useState(null);

//   const messagesEndRef = useRef(null);
//   const textareaRef = useRef(null);
//   const imgInputRef = useRef(null);
//   const fileInputRef = useRef(null);
//   const recognitionRef = useRef(null);

//   // ── FIX: Use refs so sendMessage / toggleVoice always see latest values ──
//   const isRecordingRef = useRef(false);
//   const langRef = useRef(lang);
//   const inputRef = useRef(input);
//   const attachmentsRef = useRef(attachments);
//   const activeSessionIdRef = useRef(activeSessionId);
//   const backendSessionIdRef = useRef(backendSessionId);

//   useEffect(() => {
//     langRef.current = lang;
//   }, [lang]);
//   useEffect(() => {
//     inputRef.current = input;
//   }, [input]);
//   useEffect(() => {
//     attachmentsRef.current = attachments;
//   }, [attachments]);
//   useEffect(() => {
//     activeSessionIdRef.current = activeSessionId;
//   }, [activeSessionId]);
//   useEffect(() => {
//     backendSessionIdRef.current = backendSessionId;
//   }, [backendSessionId]);

//   const L = LANGS[lang];

//   useEffect(() => {
//     messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
//   }, [messages, isTyping]);

//   // ── Reset textarea height after send ──
//   const resetTextarea = () => {
//     if (textareaRef.current) {
//       textareaRef.current.style.height = "auto";
//     }
//   };

//   // ── Language change ──
//   const handleLangChange = (e) => {
//     const newLang = e.target.value;
//     setLang(newLang);
//     langRef.current = newLang;
//     if (recognitionRef.current) {
//       recognitionRef.current.lang = LANGS[newLang].locale;
//     }
//   };

//   // ── New conversation ──
//   const newConversation = () => {
//     const id = uid();
//     const session = {
//       id,
//       title: "New Conversation",
//       time: new Date(),
//       msgCount: 0,
//     };
//     setSessions((prev) => [session, ...prev]);
//     setActiveSessionId(id);
//     activeSessionIdRef.current = id;
//     setMessages([]);
//     setBackendSessionId(null);
//     backendSessionIdRef.current = null;
//     setAttachments([]);
//     attachmentsRef.current = [];
//   };

//   // ── Load session ──
//   const loadSession = (s) => {
//     setActiveSessionId(s.id);
//     activeSessionIdRef.current = s.id;
//     setMessages(s.savedMessages || []);
//     setBackendSessionId(s.backendId || null);
//     backendSessionIdRef.current = s.backendId || null;
//   };

//   // ── Image upload ──
//   const handleImages = (e) => {
//     Array.from(e.target.files).forEach((file) => {
//       const reader = new FileReader();
//       reader.onload = (ev) => {
//         setAttachments((prev) => {
//           const next = [
//             ...prev,
//             {
//               id: uid(),
//               type: "image",
//               name: file.name,
//               preview: ev.target.result,
//               file,
//             },
//           ];
//           attachmentsRef.current = next;
//           return next;
//         });
//       };
//       reader.readAsDataURL(file);
//     });
//     e.target.value = "";
//   };

//   // ── File upload ──
//   const handleFiles = (e) => {
//     Array.from(e.target.files).forEach((file) => {
//       setAttachments((prev) => {
//         const next = [
//           ...prev,
//           {
//             id: uid(),
//             type: "file",
//             name: file.name,
//             size: formatSize(file.size),
//             file,
//           },
//         ];
//         attachmentsRef.current = next;
//         return next;
//       });
//     });
//     e.target.value = "";
//   };

//   const removeAttachment = (i) => {
//     setAttachments((prev) => {
//       const next = prev.filter((_, idx) => idx !== i);
//       attachmentsRef.current = next;
//       return next;
//     });
//   };

//   // ── FIX: sendMessage uses refs, not stale closure values ──
//   const sendMessage = useCallback(async (overrideText) => {
//     const text = (
//       overrideText !== undefined ? overrideText : inputRef.current
//     ).trim();
//     const currentAttachments = attachmentsRef.current;

//     if (!text && !currentAttachments.length) return;

//     // Create session if none
//     let sessId = activeSessionIdRef.current;
//     if (!sessId) {
//       sessId = uid();
//       const newSess = {
//         id: sessId,
//         title: (text || "Media query").slice(0, 50),
//         time: new Date(),
//         savedMessages: [],
//         msgCount: 0,
//       };
//       setSessions((prev) => [newSess, ...prev]);
//       setActiveSessionId(sessId);
//       activeSessionIdRef.current = sessId;
//     }

//     const userMsg = {
//       id: uid(),
//       role: "user",
//       text,
//       attachments: [...currentAttachments],
//       time: new Date(),
//     };
//     setMessages((prev) => [...prev, userMsg]);
//     setInput("");
//     inputRef.current = "";
//     setAttachments([]);
//     attachmentsRef.current = [];
//     resetTextarea();
//     setIsTyping(true);

//     setSessions((prev) =>
//       prev.map((s) =>
//         s.id === sessId
//           ? {
//               ...s,
//               title: text.slice(0, 50) || s.title,
//               savedMessages: [...(s.savedMessages || []), userMsg],
//               msgCount: (s.msgCount || 0) + 1,
//             }
//           : s,
//       ),
//     );

//     try {
//       const data = await callAskAI({
//         question: text || "Please analyze the attached files.",
//         sessionId: backendSessionIdRef.current,
//         language: langRef.current,
//         attachments: currentAttachments,
//       });

//       const aiMsg = {
//         id: uid(),
//         role: "assistant",
//         text: data.response,
//         attachments: [],
//         time: new Date(),
//       };
//       setBackendSessionId(data.sessionId);
//       backendSessionIdRef.current = data.sessionId;
//       setMessages((prev) => [...prev, aiMsg]);
//       setSessions((prev) =>
//         prev.map((s) =>
//           s.id === sessId
//             ? {
//                 ...s,
//                 backendId: data.sessionId,
//                 savedMessages: [...(s.savedMessages || []), aiMsg],
//               }
//             : s,
//         ),
//       );
//     } catch (err) {
//       console.error(err);
//       const errMsg = {
//         id: uid(),
//         role: "assistant",
//         text: "Sorry, I couldn't connect to the server. Please check your connection and try again.",
//         attachments: [],
//         time: new Date(),
//       };
//       setMessages((prev) => [...prev, errMsg]);
//     } finally {
//       setIsTyping(false);
//     }
//   }, []); // no deps — reads everything from refs

 

//   const toggleVoice = useCallback(() => {
//     // Check if user is online
//     if (!navigator.onLine) {
//       setVoiceError("You appear to be offline. Speech recognition requires an internet connection.");
//       return;
//     }

//     const SpeechRec =
//       window.SpeechRecognition || window.webkitSpeechRecognition;

//     if (!SpeechRec) {
//       setVoiceError("Voice input is not supported in this browser. Please use Google Chrome for best results.");
//       return;
//     }

//     setVoiceError("");

//     if (isRecordingRef.current) {
//       recognitionRef.current?.stop();
//       return;
//     }

//     const rec = new SpeechRec();

//     rec.lang = LANGS[langRef.current].locale;
//     rec.continuous = false;
//     rec.interimResults = true;
//     rec.maxAlternatives = 1;

//     // Additional settings for better reliability
//     if (rec.grammars) {
//       rec.grammars = new webkitSpeechGrammarList();
//     }

//     // Set service URI if available (helps with some network issues)
//     if (rec.serviceURI) {
//       console.log("Speech recognition service URI:", rec.serviceURI);
//     }

//     let finalTranscript = "";
//     let interimTranscript = "";
//     let recognitionTimeout;

//     rec.onstart = () => {
//       console.log("Speech recognition started");
//       // Set a timeout to stop recognition after 30 seconds
//       recognitionTimeout = setTimeout(() => {
//         if (recognitionRef.current) {
//           console.log("Speech recognition timeout - stopping");
//           recognitionRef.current.stop();
//         }
//       }, 30000);
//     };

//     rec.onresult = (event) => {
//       console.log("Speech recognition result received");
//       for (let i = event.resultIndex; i < event.results.length; i++) {
//         const transcript = event.results[i][0]?.transcript || "";

//         if (event.results[i].isFinal) {
//           finalTranscript += transcript + " ";
//           console.log("Final transcript:", transcript);
//         } else {
//           interimTranscript += transcript;
//           console.log("Interim transcript:", transcript);
//         }
//       }

//       const combined = (finalTranscript + interimTranscript).trim();
//       setInput(combined);
//       inputRef.current = combined;
//     };

//     rec.onerror = (e) => {
//       isRecordingRef.current = false;
//       setIsRecording(false);
//       recognitionRef.current = null;

//       console.log("Speech error:", e.error, e);

//       // Don't show error for "aborted" as it's usually not a real error
//       if (e.error === "aborted") {
//         return;
//       }

//       switch (e.error) {
//         case "not-allowed":
//           setVoiceError("Microphone access denied. Please allow microphone access in your browser settings and try again.");
//           break;
//         case "no-speech":
//           setVoiceError("No speech detected. Please speak clearly and try again.");
//           break;
//         case "network":
//           setVoiceError("Speech recognition requires internet connection. Please check your connection and try using Chrome browser for best results.");
//           break;
//         case "audio-capture":
//           setVoiceError("Microphone not found or not accessible. Please check your microphone settings.");
//           break;
//         case "service-not-allowed":
//           setVoiceError("Speech recognition service not available. Please try using Google Chrome browser.");
//           break;
//         case "bad-grammar":
//           setVoiceError("Speech recognition configuration error. Please refresh the page and try again.");
//           break;
//         case "language-not-supported":
//           setVoiceError("Selected language not supported for speech recognition. Please try English.");
//           break;
//         default:
//           setVoiceError(`Voice input error: ${e.error}. Please try again or use text input.`);
//       }
//     };

//     rec.onend = () => {
//       console.log("Speech recognition ended");
//       isRecordingRef.current = false;
//       setIsRecording(false);
//       recognitionRef.current = null;

//       // Clear the timeout
//       if (recognitionTimeout) {
//         clearTimeout(recognitionTimeout);
//       }

//       const captured = (finalTranscript + interimTranscript).trim();
//       console.log("Captured text:", captured);

//       if (captured) {
//         setInput(captured);
//         inputRef.current = captured;

//         // Auto-send the voice message after successful recognition
//         setTimeout(() => {
//           sendMessage(captured);
//         }, 500); // Small delay to allow UI to update
//       } else if (!voiceError) {
//         // Only show this message if there was no other error
//         setVoiceError("No speech detected. Please try speaking again.");
//       }
//     };

//     recognitionRef.current = rec;

//     // Check microphone permission before starting
//     setVoiceError(""); // Clear any previous errors immediately
//     navigator.mediaDevices
//       .getUserMedia({ audio: true })
//       .then((stream) => {
//         // Stop the test stream immediately
//         stream.getTracks().forEach(track => track.stop());

//         isRecordingRef.current = true;
//         setIsRecording(true);
//         console.log("Starting speech recognition...");
//         rec.start();
//       })
//       .catch((err) => {
//         console.log("Microphone permission error:", err);
//         if (err.name === 'NotAllowedError') {
//           setVoiceError("Microphone access denied. Please click 'Allow' when prompted for microphone access.");
//         } else if (err.name === 'NotFoundError') {
//           setVoiceError("No microphone found. Please check your microphone is connected and try again.");
//         } else {
//           setVoiceError("Microphone error: " + err.message + ". Please check your microphone settings.");
//         }
//       });
//   }, []);
//   // Cleanup on unmount
//   useEffect(() => {
//     return () => {
//       if (recognitionRef.current) {
//         try {
//           recognitionRef.current.stop();
//         } catch {}
//         recognitionRef.current = null;
//       }
//     };
//   }, []);

//   const handleKey = (e) => {
//     if (e.key === "Enter" && !e.shiftKey) {
//       e.preventDefault();
//       sendMessage();
//     }
//   };

//   // ── FIX: sendSuggestion no longer uses setTimeout hack ──
//   // It passes text directly to sendMessage as an override argument
//   const sendSuggestion = (text) => {
//     setInput(text);
//     inputRef.current = text;
//     sendMessage(text);
//   };

//   const showWelcome = messages.length === 0;

//   return (
//     <>
//       <style>{`
//         @import url('https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;500&family=Noto+Sans+Devanagari:wght@400;500&display=swap');
//         * { box-sizing: border-box; margin: 0; padding: 0; }
//         body { font-family: 'Noto Sans', sans-serif; }
//         .krishi-root { display: flex; height: 100vh; background: #f5f7f5; }
//         .k-nav { width: 240px; background: #fff; border-right: 0.5px solid #e5e5e5; display: flex; flex-direction: column; }
//         .k-nav-logo { display: flex; align-items: center; gap: 10px; padding: 18px 18px 14px; border-bottom: 0.5px solid #eee; }
//         .k-nav-logo-icon { width: 36px; height: 36px; border-radius: 8px; background: #e8f5ee; display: flex; align-items: center; justify-content: center; font-size: 18px; }
//         .k-nav-logo-text { font-weight: 600; font-size: 15px; color: #1a1a1a; }
//         .k-nav-menu { flex: 1; padding: 10px 0; overflow-y: auto; }
//         .k-nav-item { display: flex; align-items: center; gap: 10px; padding: 10px 18px; font-size: 13.5px; color: #444; cursor: pointer; border-radius: 0; transition: background .12s; }
//         .k-nav-item:hover { background: #f0f4f0; }
//         .k-nav-item.active { background: #1a7a4a; color: #fff; border-radius: 0; }
//         .k-nav-item.active svg { stroke: #fff; }
//         .k-nav-bottom { padding: 10px 0 16px; border-top: 0.5px solid #eee; }
//         .k-chat { flex: 1; display: flex; height: 100vh; overflow: hidden; }
//         .k-sessions { width: 220px; background: #fafafa; border-right: 0.5px solid #e5e5e5; display: flex; flex-direction: column; }
//         .k-sessions-inner { flex: 1; overflow-y: auto; }
//         .k-new-btn { margin: 12px; display: flex; align-items: center; justify-content: center; gap: 6px; padding: 9px; border-radius: 20px; border: 1.5px solid #1a7a4a; background: transparent; color: #1a7a4a; font-size: 13px; font-weight: 500; cursor: pointer; transition: background .12s; font-family: inherit; }
//         .k-new-btn:hover { background: #e8f5ee; }
//         .k-sess-label { font-size: 10px; color: #aaa; padding: 4px 14px 6px; letter-spacing: .06em; text-transform: uppercase; }
//         .k-sess-item { padding: 9px 12px; margin: 2px 8px; border-radius: 8px; cursor: pointer; }
//         .k-sess-item:hover { background: #eee; }
//         .k-sess-item.active { background: #e8f5ee; }
//         .k-sess-title { font-size: 12px; color: #333; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
//         .k-sess-item.active .k-sess-title { color: #1a7a4a; font-weight: 500; }
//         .k-sess-time { font-size: 10px; color: #aaa; margin-top: 2px; }
//         .k-lang-wrap { margin: auto 10px 12px; border: 0.5px solid #ddd; border-radius: 8px; overflow: hidden; }
//         .k-lang-wrap select { width: 100%; border: none; background: #fff; font-size: 12px; color: #555; cursor: pointer; outline: none; padding: 7px 10px; font-family: inherit; }
//         .k-main { flex: 1; display: flex; flex-direction: column; background: #fff; overflow: hidden; }
//         .k-header { display: flex; align-items: center; gap: 10px; padding: 13px 18px; border-bottom: 0.5px solid #e5e5e5; flex-shrink: 0; }
//         .k-bot-av { width: 36px; height: 36px; border-radius: 50%; background: #e8f5ee; border: 1.5px solid #b8ddc8; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
//         .k-bot-name { font-weight: 500; font-size: 14px; color: #1a1a1a; }
//         .k-bot-status { font-size: 12px; color: #1a9e5a; display: flex; align-items: center; gap: 4px; }
//         .k-dot { width: 7px; height: 7px; border-radius: 50%; background: #1a9e5a; }
//         .k-lang-badge { margin-left: auto; font-size: 11px; background: #e8f5ee; color: #1a7a4a; border-radius: 20px; padding: 3px 10px; font-weight: 500; cursor: pointer; white-space: nowrap; }
//         .k-messages { flex: 1; overflow-y: auto; padding: 20px; display: flex; flex-direction: column; gap: 16px; scroll-behavior: smooth; }
//         .k-welcome { display: flex; flex-direction: column; align-items: center; text-align: center; margin: auto; gap: 10px; padding: 20px; }
//         .k-welcome h2 { font-size: 18px; font-weight: 600; color: #1a1a1a; }
//         .k-welcome p { font-size: 13px; color: #777; max-width: 360px; line-height: 1.6; }
//         .k-suggestions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 8px; width: 100%; max-width: 540px; }
//         .k-sug { padding: 10px 12px; border: 0.5px solid #e0e0e0; border-radius: 8px; background: #fff; font-size: 12px; color: #555; cursor: pointer; text-align: left; line-height: 1.45; transition: all .13s; font-family: inherit; }
//         .k-sug:hover { border-color: #1a7a4a; color: #1a7a4a; background: #e8f5ee; }
//         .k-input-area { border-top: 0.5px solid #e5e5e5; padding: 12px 16px; background: #fff; flex-shrink: 0; }
//         .k-toolbar { display: flex; gap: 4px; }
//         .k-tool-btn { width: 34px; height: 34px; border-radius: 8px; border: 0.5px solid #e0e0e0; background: transparent; cursor: pointer; display: flex; align-items: center; justify-content: center; color: #666; transition: all .13s; }
//         .k-tool-btn:hover, .k-tool-btn.active { background: #e8f5ee; border-color: #1a7a4a; color: #1a7a4a; }
//         .k-tool-btn.recording { background: #fce8e8; border-color: #d44; color: #d44; animation: k-pulse 1s infinite; }
//         .k-input-row { display: flex; align-items: flex-end; gap: 8px; margin-top: 8px; }
//         .k-textarea { flex: 1; border: 0.5px solid #e0e0e0; border-radius: 12px; padding: 9px 13px; font-size: 13px; resize: none; outline: none; min-height: 40px; max-height: 110px; font-family: inherit; color: #1a1a1a; background: #fafafa; line-height: 1.5; transition: border-color .13s; }
//         .k-textarea:focus { border-color: #1a7a4a; background: #fff; }
//         .k-send { width: 38px; height: 38px; border-radius: 50%; background: #1a7a4a; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: transform .1s, opacity .1s; }
//         .k-send:hover { transform: scale(1.06); }
//         .k-send:disabled { opacity: .4; cursor: not-allowed; }
//         .k-voice-status { font-size: 11px; color: #888; margin-top: 6px; text-align: center; }
//         .k-voice-err { font-size: 11px; color: #d44; margin-top: 4px; text-align: center; }
//         .k-retry-btn { display: block; margin: 4px auto 0; padding: 4px 8px; font-size: 10px; background: #d44; color: white; border: none; border-radius: 4px; cursor: pointer; }
//         .k-retry-btn:hover { background: #b33; }
//         @keyframes k-bounce { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-6px)} }
//         @keyframes k-pulse { 0%,100%{opacity:1} 50%{opacity:.5} }
//         @keyframes wave { 0%,100%{transform:scaleY(1)} 50%{transform:scaleY(1.6)} }
//         .k-messages::-webkit-scrollbar, .k-sessions-inner::-webkit-scrollbar { width: 4px; }
//         .k-messages::-webkit-scrollbar-thumb, .k-sessions-inner::-webkit-scrollbar-thumb { background: #ddd; border-radius: 4px; }
//       `}</style>

//       <div className="krishi-root">
//         {/* ── Left Nav ── */}
//         <div className="k-nav">
//           <div className="k-nav-logo">
//             <div className="k-nav-logo-icon">🌾</div>
//             <div className="k-nav-logo-text">Farmer Connect</div>
//           </div>
//           <div className="k-nav-menu">
//             {[
//               { label: "Dashboard", icon: <Icon.Dashboard /> },
//               { label: "My Crops", icon: <Icon.Crop /> },
//               { label: "AI Advisor", icon: <Icon.Bot />, active: true },
//               { label: "Finance", icon: <Icon.Finance /> },
//               { label: "Market", icon: <Icon.Market /> },
//             ].map((item) => (
//               <div
//                 key={item.label}
//                 className={`k-nav-item${item.active ? " active" : ""}`}
//               >
//                 {item.icon} {item.label}
//               </div>
//             ))}
//           </div>
//           <div className="k-nav-bottom">
//             <div className="k-nav-item">👤 Profile</div>
//             <div className="k-nav-item">↩ Logout</div>
//           </div>
//         </div>

//         {/* ── Chat Layout ── */}
//         <div className="k-chat">
//           {/* Sessions sidebar */}
//           <div className="k-sessions">
//             <button className="k-new-btn" onClick={newConversation}>
//               <Icon.Plus /> New Conversation
//             </button>
//             <div className="k-sessions-inner">
//               <div className="k-sess-label">Recent Sessions</div>
//               {sessions.length === 0 && (
//                 <div
//                   style={{
//                     fontSize: 12,
//                     color: "#aaa",
//                     textAlign: "center",
//                     padding: "20px 14px",
//                   }}
//                 >
//                   No sessions yet
//                 </div>
//               )}
//               {sessions.map((s) => (
//                 <div
//                   key={s.id}
//                   className={`k-sess-item${s.id === activeSessionId ? " active" : ""}`}
//                   onClick={() => loadSession(s)}
//                 >
//                   <div className="k-sess-title">{s.title}</div>
//                   <div className="k-sess-time">{formatTime(s.time)}</div>
//                 </div>
//               ))}
//             </div>
//             <div className="k-lang-wrap">
//               <select value={lang} onChange={handleLangChange}>
//                 {Object.entries(LANGS).map(([k, v]) => (
//                   <option key={k} value={k}>
//                     {v.flag} {v.name}
//                   </option>
//                 ))}
//               </select>
//             </div>
//           </div>

//           {/* Main chat */}
//           <div className="k-main">
//             {/* Header */}
//             <div className="k-header">
//               <div className="k-bot-av">
//                 <Icon.Bot />
//               </div>
//               <div>
//                 <div className="k-bot-name">Krishi AI</div>
//                 <div className="k-bot-status">
//                   <div className="k-dot" />
//                   {L.online}
//                 </div>
//               </div>
//               <div className="k-lang-badge">
//                 {L.flag} {L.name}
//               </div>
//             </div>

//             {/* Messages */}
//             <div className="k-messages">
//               {showWelcome ? (
//                 <div className="k-welcome">
//                   <div style={{ fontSize: 42 }}>🌾</div>
//                   <h2>{L.welcome}</h2>
//                   <p>{L.desc}</p>
//                   <div className="k-suggestions">
//                     {SUGGESTIONS.map((s) => (
//                       <button
//                         key={s}
//                         className="k-sug"
//                         onClick={() => sendSuggestion(s)}
//                       >
//                         {s}
//                       </button>
//                     ))}
//                   </div>
//                 </div>
//               ) : (
//                 <>
//                   {messages.map((msg) => (
//                     <MessageBubble key={msg.id} msg={msg} />
//                   ))}
//                   {isTyping && <TypingIndicator />}
//                 </>
//               )}
//               <div ref={messagesEndRef} />
//             </div>

//             {/* Input */}
//             <div className="k-input-area">
//               <AttachmentPreview
//                 attachments={attachments}
//                 onRemove={removeAttachment}
//               />

//               <div className="k-toolbar">
//                 <button
//                   className="k-tool-btn"
//                   title="Upload crop photo"
//                   onClick={() => imgInputRef.current?.click()}
//                 >
//                   <Icon.Image />
//                 </button>
//                 <button
//                   className="k-tool-btn"
//                   title="Attach document"
//                   onClick={() => fileInputRef.current?.click()}
//                 >
//                   <Icon.Attach />
//                 </button>
//                 <button
//                   className={`k-tool-btn${isRecording ? " recording" : ""}`}
//                   title={
//                     isRecording ? "Stop recording" : `Voice input (${L.name})`
//                   }
//                   onClick={toggleVoice}
//                 >
//                   <Icon.Mic />
//                 </button>
//               </div>

//               <div className="k-input-row">
//                 <textarea
//                   ref={textareaRef}
//                   className="k-textarea"
//                   rows={1}
//                   value={input}
//                   placeholder={isRecording ? L.listening : L.placeholder}
//                   onChange={(e) => {
//                     setInput(e.target.value);
//                     inputRef.current = e.target.value;
//                     // Clear voice error when user starts typing
//                     if (voiceError) setVoiceError("");
//                     e.target.style.height = "auto";
//                     e.target.style.height =
//                       Math.min(e.target.scrollHeight, 110) + "px";
//                   }}
//                   onKeyDown={handleKey}
//                 />
//                 <button
//                   className="k-send"
//                   onClick={() => sendMessage()}
//                   disabled={!input.trim() && !attachments.length}
//                 >
//                   <Icon.Send />
//                 </button>
//               </div>

//               {isRecording && (
//                 <div className="k-voice-status">
//                   <VoiceWave />
//                   {L.listening}
//                 </div>
//               )}
//               {voiceError && (
//                 <div className="k-voice-err">
//                   {voiceError}
//                   <button
//                     className="k-retry-btn"
//                     onClick={() => {
//                       setVoiceError("");
//                       toggleVoice();
//                     }}
//                   >
//                     Try Again
//                   </button>
//                 </div>
//               )}
//             </div>
//           </div>
//         </div>
//       </div>

//       {/* Hidden file inputs */}
//       <input
//         ref={imgInputRef}
//         type="file"
//         accept="image/*"
//         multiple
//         style={{ display: "none" }}
//         onChange={handleImages}
//       />
//       <input
//         ref={fileInputRef}
//         type="file"
//         accept=".pdf,.doc,.docx,.txt,.csv,.xls,.xlsx"
//         multiple
//         style={{ display: "none" }}
//         onChange={handleFiles}
//       />
//     </>
//   );
// }

// // ─── Inline styles ────────────────────────────────────────────────────────────
// const styles = {
//   avatarBot: {
//     width: 30,
//     height: 30,
//     borderRadius: "50%",
//     background: "#e8f5ee",
//     color: "#1a7a4a",
//     border: "1px solid #b8ddc8",
//     display: "flex",
//     alignItems: "center",
//     justifyContent: "center",
//     fontSize: 11,
//     fontWeight: 500,
//     flexShrink: 0,
//   },
//   avatarUser: {
//     width: 30,
//     height: 30,
//     borderRadius: "50%",
//     background: "#dbeafe",
//     color: "#1e40af",
//     display: "flex",
//     alignItems: "center",
//     justifyContent: "center",
//     fontSize: 11,
//     fontWeight: 500,
//     flexShrink: 0,
//   },
//   bubble: {
//     maxWidth: "72%",
//     borderRadius: 12,
//     padding: "10px 13px",
//     fontSize: 13,
//     lineHeight: 1.6,
//   },
//   bubbleBot: {
//     background: "#f5f5f5",
//     color: "#1a1a1a",
//     border: "0.5px solid #e5e5e5",
//   },
//   bubbleUser: {
//     background: "#1a7a4a",
//     color: "#fff",
//   },
//   typingDot: {
//     display: "inline-block",
//     width: 7,
//     height: 7,
//     borderRadius: "50%",
//     background: "#aaa",
//     animation: "k-bounce 0.9s infinite",
//   },
// };


// npm install react-speech-recognition regenerator-runtime
// Add to your entry file: import 'regenerator-runtime/runtime';

import { useState, useRef, useEffect, useCallback } from "react";
import SpeechRecognition, { useSpeechRecognition } from "react-speech-recognition";
import { aiAPI } from "../api/services";
import api from "../api/axios";

// ─── Language config ───────────────────────────────────────────────────────
const LANGS = {
  en: { name: "English", flag: "🌐", locale: "en-IN", placeholder: "Ask about your crops, pests, fertilizers...", welcome: "Ask Krishi AI", desc: "Get expert advice on crops, diseases, fertilizers, irrigation, and more. Upload photos or speak in your language.", listening: "Listening... speak now", online: "Online" },
  hi: { name: "हिंदी", flag: "🇮🇳", locale: "hi-IN", placeholder: "अपनी फसल, कीट, खाद के बारे में पूछें...", welcome: "कृषि AI से पूछें", desc: "फसल, रोग, खाद, सिंचाई पर विशेषज्ञ सलाह लें। फोटो अपलोड करें या बोलें।", listening: "सुन रहा हूं... बोलिए", online: "ऑनलाइन" },
  mr: { name: "मराठी", flag: "🇮🇳", locale: "mr-IN", placeholder: "तुमची पीके, कीड, खते याबद्दल विचारा...", welcome: "कृषी AI ला विचारा", desc: "पीक, रोग, खते, सिंचन याबद्दल तज्ज्ञ सल्ला मिळवा.", listening: "ऐकत आहे... बोला", online: "ऑनलाइन" },
  te: { name: "తెలుగు", flag: "🇮🇳", locale: "te-IN", placeholder: "మీ పంటలు, తెగుళ్ళు గురించి అడగండి...", welcome: "కృషి AI అడగండి", desc: "పంటలు, వ్యాధులు, ఎరువులు, నీటిపారుదల గురించి నిపుణుల సలహా పొందండి.", listening: "వింటున్నాను... మాట్లాడండి", online: "ఆన్‌లైన్" },
  ta: { name: "தமிழ்", flag: "🇮🇳", locale: "ta-IN", placeholder: "உங்கள் பயிர்கள் பற்றி கேளுங்கள்...", welcome: "கிருஷி AI-ஐ கேளுங்கள்", desc: "பயிர்கள், நோய்கள், உரங்கள் குறித்த நிபுணர் ஆலோசனை பெறுங்கள்.", listening: "கேட்கிறேன்... பேசுங்கள்", online: "ஆன்லைன்" },
  kn: { name: "ಕನ್ನಡ", flag: "🇮🇳", locale: "kn-IN", placeholder: "ನಿಮ್ಮ ಬೆಳೆಗಳ ಬಗ್ಗೆ ಕೇಳಿ...", welcome: "ಕೃಷಿ AI ಕೇಳಿ", desc: "ಬೆಳೆ, ರೋಗ, ಗೊಬ್ಬರ, ನೀರಾವರಿ ಬಗ್ಗೆ ತಜ್ಞ ಸಲಹೆ ಪಡೆಯಿರಿ.", listening: "ಕೇಳುತ್ತಿದ್ದೇನೆ... ಮಾತಾಡಿ", online: "ಆನ್‌ಲೈನ್" },
  gu: { name: "ગુજરાતી", flag: "🇮🇳", locale: "gu-IN", placeholder: "તમારા પાક, જીવાત વિશે પૂછો...", welcome: "કૃષિ AI ને પૂછો", desc: "પાક, રોગ, ખાતર, સિંચાઈ અંગે નિષ્ણાત સલાહ મેળવો.", listening: "સાંભળું છું... બોલો", online: "ઓનલાઇન" },
  pa: { name: "ਪੰਜਾਬੀ", flag: "🇮🇳", locale: "pa-IN", placeholder: "ਆਪਣੀਆਂ ਫਸਲਾਂ ਬਾਰੇ ਪੁੱਛੋ...", welcome: "ਕ੍ਰਿਸ਼ੀ AI ਨੂੰ ਪੁੱਛੋ", desc: "ਫਸਲਾਂ, ਬਿਮਾਰੀਆਂ, ਖਾਦ ਬਾਰੇ ਮਾਹਰ ਸਲਾਹ ਲਓ.", listening: "ਸੁਣ ਰਿਹਾ ਹਾਂ... ਬੋਲੋ", online: "ਔਨਲਾਈਨ" },
  ml: { name: "മലയാളം", flag: "🇮🇳", locale: "ml-IN", placeholder: "നിങ്ങളുടെ വിളകളെ കുറിച്ച് ചോദിക്കൂ...", welcome: "കൃഷി AI-യോട് ചോദിക്കൂ", desc: "വിളകൾ, രോഗങ്ങൾ, വളം, ജലസേചനം എന്നിവയിൽ വിദഗ്ധ ഉപദേശം നേടൂ.", listening: "കേൾക്കുന്നു... സംസാരിക്കൂ", online: "ഓൺലൈൻ" },
};

const SUGGESTIONS = [
  "What are the best fertilizers for wheat in black cotton soil?",
  "How to control aphids organically on my crop?",
  "When is the best time to sow kharif crops in Maharashtra?",
  "My crop leaves are turning yellow — what could be wrong?",
  "How much water does 1 acre of rice need per week?",
];

// ─── Icons ─────────────────────────────────────────────────────────────────
const Icon = {
  Plus: () => (<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>),
  Bot: () => (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" /><circle cx="12" cy="5" r="2" /><path d="M12 7v4" /><line x1="8" y1="16" x2="8" y2="16" strokeWidth="3" strokeLinecap="round" /><line x1="12" y1="16" x2="12" y2="16" strokeWidth="3" strokeLinecap="round" /><line x1="16" y1="16" x2="16" y2="16" strokeWidth="3" strokeLinecap="round" /></svg>),
  Image: () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></svg>),
  Attach: () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" /></svg>),
  Mic: () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" /></svg>),
  Send: () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5"><line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" /></svg>),
  File: () => (<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><polyline points="13 2 13 9 20 9" /></svg>),
  X: () => (<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>),
  Dashboard: () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /></svg>),
  Crop: () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 22V12m0 0C12 7 7 5 3 6c4 1 9 4 9 6zm0 0c0-5 5-7 9-6-4 1-9 4-9 6z" /></svg>),
  Finance: () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>),
  Market: () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></svg>),
};

// ─── Helpers ────────────────────────────────────────────────────────────────
const formatTime = (d) => new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const formatSize = (b) => b < 1024 ? `${b}B` : b < 1048576 ? `${(b / 1024).toFixed(1)}KB` : `${(b / 1048576).toFixed(1)}MB`;
const uid = () => Math.random().toString(36).slice(2);

// ─── Sub-components ─────────────────────────────────────────────────────────
function TypingIndicator() {
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
      <div style={styles.avatarBot}>AI</div>
      <div style={{ ...styles.bubble, ...styles.bubbleBot }}>
        <div style={{ display: "flex", gap: 4, alignItems: "center", padding: "2px 0" }}>
          {[0, 1, 2].map((i) => (
            <span key={i} style={{ ...styles.typingDot, animationDelay: `${i * 0.2}s` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

function VoiceWave() {
  return (
    <span style={{ display: "inline-flex", gap: 2, alignItems: "center", marginRight: 6 }}>
      {[8, 14, 10, 16, 7].map((h, i) => (
        <span key={i} style={{ width: 3, height: h, background: "#d44", borderRadius: 2, display: "inline-block", animation: `wave 0.6s ${i * 0.1}s infinite` }} />
      ))}
    </span>
  );
}

function AttachmentPreview({ attachments, onRemove }) {
  if (!attachments.length) return null;
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
      {attachments.map((a, i) => (
        <div key={i} style={{ position: "relative", borderRadius: 8, overflow: "hidden", border: "1px solid rgba(255,255,255,0.12)" }}>
          {a.type === "image" ? (
            <img src={a.preview} alt={a.name} style={{ width: 56, height: 56, objectFit: "cover", display: "block" }} />
          ) : (
            <div style={{ width: 56, height: 56, background: "rgba(0,0,0,0.4)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, color: "#a1a1aa" }}>
              <Icon.File />
              <span style={{ fontSize: 9, textAlign: "center", padding: "0 2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 52, color: "#a1a1aa" }}>{a.name}</span>
            </div>
          )}
          <button type="button" onClick={() => onRemove(i)} style={{ position: "absolute", top: 2, right: 2, width: 16, height: 16, borderRadius: "50%", background: "rgba(0,0,0,.75)", color: "#fff", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon.X />
          </button>
        </div>
      ))}
    </div>
  );
}

function MessageBubble({ msg }) {
  const isUser = msg.role === "user";
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-start", flexDirection: isUser ? "row-reverse" : "row" }}>
      <div style={isUser ? styles.avatarUser : styles.avatarBot}>{isUser ? "V" : "AI"}</div>
      <div>
        <div style={{ ...styles.bubble, ...(isUser ? styles.bubbleUser : styles.bubbleBot) }}>
          {msg.text && <span style={{ whiteSpace: "pre-wrap" }}>{msg.text}</span>}
          {msg.attachments?.map((a, i) =>
            a.type === "image" ? (
              <img key={i} src={a.preview} alt={a.name} style={{ display: "block", width: "100%", maxWidth: 220, borderRadius: 8, marginTop: 6, border: "1px solid rgba(255,255,255,0.12)" }} />
            ) : (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, background: "rgba(0,0,0,0.35)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, padding: "7px 10px", marginTop: 6, fontSize: 12, color: "#d4d4d8" }}>
                <Icon.File /> {a.name}{a.size ? ` · ${a.size}` : ""}
              </div>
            )
          )}
        </div>
        <div style={{ fontSize: 10, color: "#71717a", marginTop: 3, textAlign: isUser ? "right" : "left" }}>
          {formatTime(msg.time)}
        </div>
      </div>
    </div>
  );
}

// ─── Main component ─────────────────────────────────────────────────────────
export default function AIAdvisorPage() {
  const [lang, setLang] = useState("en");
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [backendSessionId, setBackendSessionId] = useState(null);

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const imgInputRef = useRef(null);
  const fileInputRef = useRef(null);

  // Refs for stale-closure-safe access inside callbacks
  const inputRef = useRef(input);
  const attachmentsRef = useRef(attachments);
  const activeSessionIdRef = useRef(activeSessionId);
  const backendSessionIdRef = useRef(backendSessionId);
  const langRef = useRef(lang);
  // Track whether we already auto-sent the recognised transcript
  const didAutoSendRef = useRef(false);

  useEffect(() => { langRef.current = lang; }, [lang]);
  useEffect(() => { inputRef.current = input; }, [input]);
  useEffect(() => { attachmentsRef.current = attachments; }, [attachments]);
  useEffect(() => { activeSessionIdRef.current = activeSessionId; }, [activeSessionId]);
  useEffect(() => { backendSessionIdRef.current = backendSessionId; }, [backendSessionId]);

  const L = LANGS[lang] || LANGS.en;

  // ── react-speech-recognition hook ──────────────────────────────────────
  const {
    transcript,          // live transcript (interim + final)
    listening,           // boolean – true while mic is active
    resetTranscript,     // call to clear accumulated transcript
    browserSupportsSpeechRecognition,
    isMicrophoneAvailable,
  } = useSpeechRecognition();

  // Keep textarea in sync with live transcript while listening
  useEffect(() => {
    if (listening && transcript) {
      setInput(transcript);
      inputRef.current = transcript;
    }
  }, [transcript, listening]);

  // Auto-send when recognition stops and we captured something
  useEffect(() => {
    if (!listening && transcript && !didAutoSendRef.current) {
      didAutoSendRef.current = true;
      const captured = transcript.trim();
      resetTranscript();
      setInput("");
      inputRef.current = "";
      setTimeout(() => sendMessage(captured), 200);
    }
    if (listening) {
      didAutoSendRef.current = false; // reset guard when a new session starts
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listening]);

  // ── Scroll to bottom ──
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const resetTextarea = () => {
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  };

  // ── Language change ──
  const handleLangChange = (e) => {
    const newLang = e.target.value;
    if (!LANGS[newLang]) return;
    setLang(newLang);
    langRef.current = newLang;
    // Stop any active session so next start uses the new locale
    if (listening) SpeechRecognition.stopListening();
  };

  // ── New conversation ──
  const newConversation = () => {
    const id = uid();
    setSessions((prev) => [{ id, title: "New Conversation", time: new Date(), msgCount: 0 }, ...prev]);
    setActiveSessionId(id);
    activeSessionIdRef.current = id;
    setMessages([]);
    setBackendSessionId(null);
    backendSessionIdRef.current = null;
    setAttachments([]);
    attachmentsRef.current = [];
  };

  // ── Load session ──
  const loadSession = (s) => {
    setActiveSessionId(s.id);
    activeSessionIdRef.current = s.id;
    setMessages(s.savedMessages || []);
    setBackendSessionId(s.backendId || null);
    backendSessionIdRef.current = s.backendId || null;
  };

  // ── File helpers ──
  const handleImages = (e) => {
    Array.from(e.target.files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setAttachments((prev) => {
          const next = [...prev, { id: uid(), type: "image", name: file.name, preview: ev.target.result, file }];
          attachmentsRef.current = next;
          return next;
        });
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  };

  const handleFiles = (e) => {
    Array.from(e.target.files).forEach((file) => {
      setAttachments((prev) => {
        const next = [...prev, { id: uid(), type: "file", name: file.name, size: formatSize(file.size), file }];
        attachmentsRef.current = next;
        return next;
      });
    });
    e.target.value = "";
  };

  const removeAttachment = (i) => {
    setAttachments((prev) => {
      const next = prev.filter((_, idx) => idx !== i);
      attachmentsRef.current = next;
      return next;
    });
  };

  // ── Send message ──
  // Check backend connectivity
  const checkBackendConnection = useCallback(async () => {
    try {
      const response = await api.get('/auth/me');
      console.log("Backend connected successfully");
      return true;
    } catch (err) {
      console.error("Backend connection failed:", err.message);
      return false;
    }
  }, []);

  const sendMessage = useCallback(async (overrideText) => {
    const text = (overrideText !== undefined ? overrideText : inputRef.current).trim();
    const currentAttachments = attachmentsRef.current;
    if (!text && !currentAttachments.length) return;

    let sessId = activeSessionIdRef.current;
    if (!sessId) {
      sessId = uid();
      const newSess = { id: sessId, title: (text || "Media query").slice(0, 50), time: new Date(), savedMessages: [], msgCount: 0 };
      setSessions((prev) => [newSess, ...prev]);
      setActiveSessionId(sessId);
      activeSessionIdRef.current = sessId;
    }

    const userMsg = { id: uid(), role: "user", text, attachments: [...currentAttachments], time: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    inputRef.current = "";
    setAttachments([]);
    attachmentsRef.current = [];
    resetTextarea();
    setIsTyping(true);

    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessId
          ? { ...s, title: text.slice(0, 50) || s.title, savedMessages: [...(s.savedMessages || []), userMsg], msgCount: (s.msgCount || 0) + 1 }
          : s
      )
    );

    try {
      // Check backend connectivity first
      console.log("Checking backend connectivity...");
      const isConnected = await checkBackendConnection();
      if (!isConnected) {
        throw new Error("Cannot connect to backend server. Is it running on http://localhost:4000?");
      }

      console.log("Sending AI request...");
      const response = await aiAPI.ask({
        question: text || "Please analyze the attached files.",
        sessionId: backendSessionIdRef.current,
        language: langRef.current,
        attachments: currentAttachments
      });

      console.log("AI Response received:", response);
      
      // Extract response text - handle different response formats
      const aiResponseText = response.response || response.text || response.message || "No response received";
      const aiSessionId = response.sessionId || response.sessionID || backendSessionIdRef.current;
      
      if (!aiResponseText || aiResponseText === "No response received") {
        throw new Error("AI returned an empty response. Please check backend logs.");
      }
      
      const aiMsg = { id: uid(), role: "assistant", text: aiResponseText, attachments: [], time: new Date() };
      setBackendSessionId(aiSessionId);
      backendSessionIdRef.current = aiSessionId;
      setMessages((prev) => [...prev, aiMsg]);
      setSessions((prev) =>
        prev.map((s) => s.id === sessId ? { ...s, backendId: aiSessionId, savedMessages: [...(s.savedMessages || []), aiMsg] } : s)
      );
    } catch (err) {
      console.error("AI Request Error:", err);
      const errorMessage = err?.response?.data?.message || err?.message || "Unknown error occurred";
      const errMsg = {
        id: uid(),
        role: "assistant",
        text: `Sorry, I couldn't connect to the server. Error: ${errorMessage}. Please check your connection and try again.`,
        attachments: [],
        time: new Date()
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsTyping(false);
    }

    
  }, [checkBackendConnection]);

  // ── Voice toggle (react-speech-recognition) ─────────────────────────────
  const toggleVoice = useCallback(() => {
    setVoiceError("");

    if (!browserSupportsSpeechRecognition) {
      setVoiceError("Voice input is not supported in this browser. Please use Google Chrome for best results.");
      return;
    }
    if (!isMicrophoneAvailable) {
      setVoiceError("Microphone access denied. Please allow microphone access in your browser settings.");
      return;
    }

    if (listening) {
      // Stop manually – onend will fire and auto-send via the useEffect above
      SpeechRecognition.stopListening();
    } else {
      resetTranscript();
      didAutoSendRef.current = false;
      SpeechRecognition.startListening({
        continuous: false,          // stop automatically after the user pauses
        language: LANGS[langRef.current].locale,
      });
    }
  }, [listening, browserSupportsSpeechRecognition, isMicrophoneAvailable, resetTranscript]);

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const sendSuggestion = (text) => {
    setInput(text);
    inputRef.current = text;
    sendMessage(text);
  };

  const showWelcome = messages.length === 0;

  return (
    <>
      <style>{`
        .krishi-root { display: flex; flex-direction: column; width: 100%; min-height: min(520px, calc(100dvh - 7rem)); max-height: calc(100dvh - 6rem); background: transparent; }
        .k-nav { width: 240px; background: #fff; border-right: 0.5px solid #e5e5e5; display: flex; flex-direction: column; }
        .k-nav-logo { display: flex; align-items: center; gap: 10px; padding: 18px 18px 14px; border-bottom: 0.5px solid #eee; }
        .k-nav-logo-icon { width: 36px; height: 36px; border-radius: 8px; background: #e8f5ee; display: flex; align-items: center; justify-content: center; font-size: 18px; }
        .k-nav-logo-text { font-weight: 600; font-size: 15px; color: #1a1a1a; }
        .k-nav-menu { flex: 1; padding: 10px 0; overflow-y: auto; }
        .k-nav-item { display: flex; align-items: center; gap: 10px; padding: 10px 18px; font-size: 13.5px; color: #444; cursor: pointer; transition: background .12s; }
        .k-nav-item:hover { background: #f0f4f0; }
        .k-nav-item.active { background: #1a7a4a; color: #fff; }
        .k-nav-item.active svg { stroke: #fff; }
        .k-nav-bottom { padding: 10px 0 16px; border-top: 0.5px solid #eee; }
        .k-chat { flex: 1; display: flex; flex-direction: column; gap: 12px; min-height: 0; overflow: hidden; }
        @media (min-width: 1024px) { .k-chat { flex-direction: row; gap: 16px; } }
        .k-sessions { width: 100%; max-height: 38vh; background: rgba(24,24,27,0.65); border: 1px solid rgba(255,255,255,0.1); border-radius: 16px; display: flex; flex-direction: column; overflow: hidden; }
        @media (min-width: 1024px) { .k-sessions { width: 240px; max-height: none; align-self: stretch; } }
        .k-sessions-inner { flex: 1; overflow-y: auto; }
        .k-new-btn { margin: 12px; display: flex; align-items: center; justify-content: center; gap: 6px; padding: 10px; border-radius: 12px; border: 1px solid rgba(74,222,128,0.45); background: transparent; color: #4ade80; font-size: 13px; font-weight: 500; cursor: pointer; transition: background .15s; font-family: inherit; }
        .k-new-btn:hover { background: rgba(34,197,94,0.12); }
        .k-sess-label { font-size: 10px; color: #71717a; padding: 4px 14px 6px; letter-spacing: .06em; text-transform: uppercase; }
        .k-sess-item { padding: 9px 12px; margin: 2px 8px; border-radius: 10px; cursor: pointer; }
        .k-sess-item:hover { background: rgba(255,255,255,0.06); }
        .k-sess-item.active { background: rgba(34,197,94,0.18); border: 1px solid rgba(34,197,94,0.25); }
        .k-sess-title { font-size: 12px; color: #e4e4e7; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .k-sess-item.active .k-sess-title { color: #86efac; font-weight: 500; }
        .k-sess-time { font-size: 10px; color: #71717a; margin-top: 2px; }
        .k-lang-wrap { margin: auto 10px 12px; border: 1px solid rgba(255,255,255,0.12); border-radius: 12px; overflow: hidden; background: rgba(255,255,255,0.03); transition: border-color .15s, background .15s, box-shadow .15s; }
        .k-lang-wrap:hover { border-color: rgba(74,222,128,0.35); background: rgba(34,197,94,0.08); }
        .k-lang-wrap:focus-within { border-color: rgba(74,222,128,0.45); box-shadow: 0 0 0 2px rgba(34,197,94,0.15); background: rgba(34,197,94,0.1); }
        .k-lang-wrap select { width: 100%; border: none; background: transparent; font-size: 12px; font-weight: 500; color: #e4e4e7; cursor: pointer; outline: none; padding: 9px 10px; font-family: inherit; -webkit-appearance: none; appearance: none; }
        .k-lang-wrap select option { color: #e4e4e7; background: #18181b; }
        .k-main { flex: 1; display: flex; flex-direction: column; min-height: 0; background: rgba(24,24,27,0.65); border: 1px solid rgba(255,255,255,0.1); border-radius: 16px; overflow: hidden; }
        .k-header { display: flex; align-items: center; gap: 10px; padding: 13px 18px; border-bottom: 1px solid rgba(255,255,255,0.08); flex-shrink: 0; background: rgba(0,0,0,0.25); }
        .k-bot-av { width: 36px; height: 36px; border-radius: 50%; background: rgba(34,197,94,0.15); border: 1px solid rgba(74,222,128,0.35); display: flex; align-items: center; justify-content: center; flex-shrink: 0; color: #4ade80; }
        .k-bot-name { font-weight: 600; font-size: 14px; color: #fafafa; }
        .k-bot-status { font-size: 12px; color: #4ade80; display: flex; align-items: center; gap: 4px; }
        .k-dot { width: 7px; height: 7px; border-radius: 50%; background: #4ade80; }
        .k-lang-badge { margin-left: auto; font-size: 11px; background: rgba(34,197,94,0.15); color: #86efac; border: 1px solid rgba(74,222,128,0.25); border-radius: 20px; padding: 4px 10px; font-weight: 500; white-space: nowrap; }
        .k-messages { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 16px; scroll-behavior: smooth; background: rgba(0,0,0,0.2); min-height: 0; }
        .k-welcome { display: flex; flex-direction: column; align-items: center; text-align: center; margin: auto; gap: 10px; padding: 16px; }
        .k-welcome h2 { font-size: 18px; font-weight: 600; color: #fafafa; }
        .k-welcome p { font-size: 13px; color: #a1a1aa; max-width: 400px; line-height: 1.6; }
        .k-suggestions { display: grid; grid-template-columns: 1fr; gap: 8px; margin-top: 8px; width: 100%; max-width: 560px; }
        @media (min-width: 640px) { .k-suggestions { grid-template-columns: 1fr 1fr; } }
        .k-sug { padding: 10px 12px; border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; background: rgba(0,0,0,0.35); font-size: 12px; color: #d4d4d8; cursor: pointer; text-align: left; line-height: 1.45; transition: all .15s; font-family: inherit; }
        .k-sug:hover { border-color: rgba(74,222,128,0.45); color: #86efac; background: rgba(34,197,94,0.1); }
        .k-input-area { border-top: 1px solid rgba(255,255,255,0.08); padding: 12px 16px; background: rgba(0,0,0,0.35); flex-shrink: 0; }
        .k-toolbar { display: flex; gap: 6px; }
        .k-tool-btn { width: 36px; height: 36px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.12); background: transparent; cursor: pointer; display: flex; align-items: center; justify-content: center; color: #a1a1aa; transition: all .15s; }
        .k-tool-btn:hover, .k-tool-btn.active { background: rgba(34,197,94,0.12); border-color: rgba(74,222,128,0.35); color: #4ade80; }
        .k-tool-btn.recording { background: rgba(239,68,68,0.15); border-color: rgba(248,113,113,0.5); color: #f87171; animation: k-pulse 1s infinite; }
        .k-input-row { display: flex; align-items: flex-end; gap: 8px; margin-top: 8px; }
        .k-textarea { flex: 1; border: 1px solid rgba(255,255,255,0.12); border-radius: 12px; padding: 10px 14px; font-size: 13px; resize: none; outline: none; min-height: 44px; max-height: 120px; font-family: inherit; color: #fafafa; background: rgba(0,0,0,0.35); line-height: 1.5; transition: border-color .15s; }
        .k-textarea:focus { border-color: rgba(74,222,128,0.5); box-shadow: 0 0 0 2px rgba(34,197,94,0.15); }
        .k-send { width: 42px; height: 42px; border-radius: 12px; background: #16a34a; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: transform .1s, opacity .1s; }
        .k-send:hover { transform: scale(1.06); }
        .k-send:disabled { opacity: .4; cursor: not-allowed; }
        .k-voice-status { font-size: 11px; color: #a1a1aa; margin-top: 6px; text-align: center; }
        .k-voice-err { font-size: 11px; color: #f87171; margin-top: 4px; text-align: center; }
        .k-retry-btn { display: inline-block; margin-left: 6px; padding: 3px 8px; font-size: 10px; background: #d44; color: white; border: none; border-radius: 4px; cursor: pointer; }
        .k-retry-btn:hover { background: #b33; }
        @keyframes k-bounce { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-6px)} }
        @keyframes k-pulse { 0%,100%{opacity:1} 50%{opacity:.5} }
        @keyframes wave { 0%,100%{transform:scaleY(1)} 50%{transform:scaleY(1.6)} }
        .k-messages::-webkit-scrollbar, .k-sessions-inner::-webkit-scrollbar { width: 4px; }
        .k-messages::-webkit-scrollbar-thumb, .k-sessions-inner::-webkit-scrollbar-thumb { background: #3f3f46; border-radius: 4px; }
      `}</style>

      <div className="krishi-root">
        {/* ── Left Nav ── */}
        {/* <div className="k-nav">
          <div className="k-nav-logo">
            <div className="k-nav-logo-icon">🌾</div>
            <div className="k-nav-logo-text">Farmer Connect</div>
          </div>
          <div className="k-nav-menu">
            {[
              { label: "Dashboard", icon: <Icon.Dashboard /> },
              { label: "AI Advisor", icon: <Icon.Bot />, active: true },
              { label: "Finance", icon: <Icon.Finance /> },
              { label: "Market", icon: <Icon.Market /> },
            ].map((item) => (
              <div key={item.label} className={`k-nav-item${item.active ? " active" : ""}`}>
                {item.icon} {item.label}
              </div>
            ))}
          </div>
          <div className="k-nav-bottom">
            <div className="k-nav-item">👤 Profile</div>
            <div className="k-nav-item">↩ Logout</div>
          </div>
        </div> */}

        {/* ── Chat Layout ── */}
        <div className="k-chat">
          {/* Sessions sidebar */}
          <div className="k-sessions">
            <button className="k-new-btn" onClick={newConversation}>
              <Icon.Plus /> New Conversation
            </button>
            <div className="k-sessions-inner">
              <div className="k-sess-label">Recent Sessions</div>
              {sessions.length === 0 && (
                <div style={{ fontSize: 12, color: "#aaa", textAlign: "center", padding: "20px 14px" }}>No sessions yet</div>
              )}
              {sessions.map((s) => (
                <div key={s.id} className={`k-sess-item${s.id === activeSessionId ? " active" : ""}`} onClick={() => loadSession(s)}>
                  <div className="k-sess-title">{s.title}</div>
                  <div className="k-sess-time">{formatTime(s.time)}</div>
                </div>
              ))}
            </div>
            <div className="k-lang-wrap">
              <select value={lang} onChange={handleLangChange}>
                {Object.entries(LANGS).map(([k, v]) => (
                  <option key={k} value={k}>{v.flag} {v.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Main chat */}
          <div className="k-main">
            {/* Header */}
            <div className="k-header">
              <div className="k-bot-av"><Icon.Bot /></div>
              <div>
                <div className="k-bot-name">Krishi AI</div>
                <div className="k-bot-status"><div className="k-dot" />{L.online}</div>
              </div>
              <div className="k-lang-badge">{L.flag} {L.name}</div>
            </div>

            {/* Messages */}
            <div className="k-messages">
              {showWelcome ? (
                <div className="k-welcome">
                  <div style={{ fontSize: 42 }}>🌾</div>
                  <h2>{L.welcome}</h2>
                  <p>{L.desc}</p>
                  <div className="k-suggestions">
                    {SUGGESTIONS.map((s) => (
                      <button key={s} className="k-sug" onClick={() => sendSuggestion(s)}>{s}</button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {messages.map((msg) => <MessageBubble key={msg.id} msg={msg} />)}
                  {isTyping && <TypingIndicator />}
                </>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="k-input-area">
              <AttachmentPreview attachments={attachments} onRemove={removeAttachment} />

              <div className="k-toolbar">
                <button className="k-tool-btn" title="Upload crop photo" onClick={() => imgInputRef.current?.click()}>
                  <Icon.Image />
                </button>
                <button className="k-tool-btn" title="Attach document" onClick={() => fileInputRef.current?.click()}>
                  <Icon.Attach />
                </button>
                {/* Mic button — reflects `listening` from the hook */}
                <button
                  className={`k-tool-btn${listening ? " recording" : ""}`}
                  title={listening ? "Stop recording" : `Voice input (${L.name})`}
                  onClick={toggleVoice}
                >
                  <Icon.Mic />
                </button>
              </div>

              <div className="k-input-row">
                <textarea
                  ref={textareaRef}
                  className="k-textarea"
                  rows={1}
                  value={input}
                  placeholder={listening ? L.listening : L.placeholder}
                  onChange={(e) => {
                    setInput(e.target.value);
                    inputRef.current = e.target.value;
                    if (voiceError) setVoiceError("");
                    e.target.style.height = "auto";
                    e.target.style.height = Math.min(e.target.scrollHeight, 110) + "px";
                  }}
                  onKeyDown={handleKey}
                />
                <button className="k-send" onClick={() => sendMessage()} disabled={!input.trim() && !attachments.length}>
                  <Icon.Send />
                </button>
              </div>

              {listening && (
                <div className="k-voice-status">
                  <VoiceWave />{L.listening}
                </div>
              )}
              {voiceError && (
                <div className="k-voice-err">
                  {voiceError}
                  <button className="k-retry-btn" onClick={() => { setVoiceError(""); toggleVoice(); }}>
                    Try Again
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Hidden file inputs */}
      <input ref={imgInputRef} type="file" accept="image/*" multiple style={{ display: "none" }} onChange={handleImages} />
      <input ref={fileInputRef} type="file" accept=".pdf,.doc,.docx,.txt,.csv,.xls,.xlsx" multiple style={{ display: "none" }} onChange={handleFiles} />
    </>
  );
}

// ─── Inline styles (dark chat bubbles, matches app shell) ───────────────────
const styles = {
  avatarBot: { width: 30, height: 30, borderRadius: "50%", background: "rgba(34,197,94,0.15)", color: "#4ade80", border: "1px solid rgba(74,222,128,0.35)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 500, flexShrink: 0 },
  avatarUser: { width: 30, height: 30, borderRadius: "50%", background: "rgba(59,130,246,0.2)", color: "#93c5fd", border: "1px solid rgba(96,165,250,0.35)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 500, flexShrink: 0 },
  bubble: { maxWidth: "min(85%, 28rem)", borderRadius: 12, padding: "10px 13px", fontSize: 13, lineHeight: 1.6 },
  bubbleBot: { background: "#27272a", color: "#e4e4e7", border: "1px solid rgba(255,255,255,0.08)" },
  bubbleUser: { background: "#16a34a", color: "#fff" },
  typingDot: { display: "inline-block", width: 7, height: 7, borderRadius: "50%", background: "#71717a", animation: "k-bounce 0.9s infinite" },
};