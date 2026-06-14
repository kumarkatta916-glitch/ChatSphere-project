import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { API_BASE } from "../config";
import EmojiPicker from "emoji-picker-react";
import { io } from "socket.io-client";

export default function Chat() {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [partnerStatus, setPartnerStatus] = useState(null);
  const [typingUser, setTypingUser] = useState(false);
  const [socketReady, setSocketReady] = useState(false);

  const user = JSON.parse(localStorage.getItem("user") || "null");
  const navigate = useNavigate();
  const bottomRef = useRef(null);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!user) { navigate("/"); return; }
    axios.get(API_BASE + "/messages/conversations/" + user.id).then(function(res){
      setConversations(res.data);
      if (res.data.length > 0) setActiveChat(res.data[0]);
    }).catch(function(err){ console.error(err); });

    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }

    const socket = io(API_BASE, { transports: ["polling", "websocket"] });
    socketRef.current = socket;
    socket.on("connect", function(){ setSocketReady(true); });

    return () => socket.disconnect();
  }, []);

  useEffect(() => {
    if (!activeChat || !socketReady) return;
    fetchMessages();

    const socket = socketRef.current;
    socket.emit("joinRoom", activeChat.roomId);

    const onNewMessage = (msg) => {
      if (msg.roomId === activeChat.roomId) {
        setMessages(prev => [...prev, msg]);
        setTimeout(function(){ bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, 50);
        if (msg.userId !== String(user.id)) {
          axios.post(API_BASE + "/messages/read", { roomId: activeChat.roomId, userId: String(user.id) }).catch(function(){});
          if (document.hidden && "Notification" in window && Notification.permission === "granted") {
            new Notification("New message from " + msg.username, { body: msg.fileUrl ? "📎 Sent a file" : msg.text });
          }
        }
      }
    };

    const onTyping = function(data) {
      if (data.userId === String(activeChat.userId)) {
        setTypingUser(true);
        clearTimeout(socket._typingTimeout);
        socket._typingTimeout = setTimeout(function(){ setTypingUser(false); }, 2000);
      }
    };

    const onMessagesRead = function(data) {
      if (data.userId === String(activeChat.userId)) {
        setMessages(function(prev) {
          return prev.map(function(m) {
            if (m.userId === String(user.id) && (!m.readBy || !m.readBy.includes(data.userId))) {
              return Object.assign({}, m, { readBy: (m.readBy || []).concat(data.userId) });
            }
            return m;
          });
        });
      }
    };

    socket.on("newMessage", onNewMessage);
    socket.on("typing", onTyping);
    socket.on("messagesRead", onMessagesRead);

    return () => {
      socket.off("newMessage", onNewMessage);
      socket.off("typing", onTyping);
      socket.off("messagesRead", onMessagesRead);
    };
  }, [activeChat, socketReady]);

  useEffect(() => {
    if (!activeChat) return;
    const fetchStatus = async () => {
      try {
        const res = await axios.get(API_BASE + "/auth/status/" + activeChat.userId);
        setPartnerStatus(res.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchStatus();
    const interval = setInterval(fetchStatus, 5000);
    return () => clearInterval(interval);
  }, [activeChat]);

  const fetchMessages = async () => {
    if (!activeChat) return;
    try {
      const res = await axios.get(API_BASE + "/messages/" + activeChat.roomId);
      setMessages(res.data);
      setTimeout(function(){ bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, 50);
      axios.post(API_BASE + "/messages/read", { roomId: activeChat.roomId, userId: String(user.id) }).catch(function(){});
    } catch (err) {
      console.error(err);
    }
  };

  const handleSearch = async (e) => {
    const value = e.target.value;
    setSearchQuery(value);
    if (!value.trim()) { setSearchResults([]); return; }
    try {
      const res = await axios.get(API_BASE + "/auth/search?q=" + value);
      setSearchResults(res.data.filter(function(u) { return u.id !== user.id; }));
    } catch (err) {
      console.error(err);
    }
  };

  const openChatWith = (otherUser) => {
    const ids = [user.id, otherUser.id].sort(function(a,b){return a-b;});
    const roomId = ids[0] + "_" + ids[1];
    const chat = { roomId: roomId, username: otherUser.username, userId: otherUser.id };

    setActiveChat(chat);
    setSearchQuery("");
    setSearchResults([]);

    setConversations(function(prev) {
      const exists = prev.find(function(c){ return c.roomId === roomId; });
      const updated = exists ? prev : [chat].concat(prev);
      localStorage.setItem("conversations_" + user.id, JSON.stringify(updated));
      return updated;
    });
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!text.trim() || !activeChat) return;
    try {
      await axios.post(API_BASE + "/messages", {
        roomId: activeChat.roomId, userId: String(user.id), username: user.username, text: text
      });
      setText("");
      setShowEmojiPicker(false);
    } catch (err) {
      console.error(err);
    }
  };

  const onEmojiClick = (emojiData) => {
    setText(text + emojiData.emoji);
  };

  const handleFileUpload = async () => {
    if (!file || !activeChat) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("roomId", activeChat.roomId);
      formData.append("userId", String(user.id));

      const res = await axios.post(API_BASE + "/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      await axios.post(API_BASE + "/messages", {
        roomId: activeChat.roomId,
        userId: String(user.id),
        username: user.username,
        text: "Shared a file: " + res.data.originalName,
        fileUrl: res.data.url
      });

      setFile(null);
    } catch (err) {
      console.error(err);
      alert("File upload failed");
    } finally {
      setUploading(false);
    }
  };

  const logout = async () => {
    try {
      await axios.post(API_BASE + "/auth/logout", { userId: user.id });
    } catch (err) {
      console.error(err);
    }
    localStorage.clear();
    navigate("/");
  };

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "sans-serif" }}>

      <div style={{ width: 280, borderRight: "1px solid #ddd", display: "flex", flexDirection: "column" }}>
        <div style={{ padding: 12, borderBottom: "1px solid #eee", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }} onClick={function(){ navigate("/settings"); }}>
            <img
              src={user.profilePic || "https://ui-avatars.com/api/?name=" + user.username + "&size=32&background=00a884&color=fff"}
              alt="me" style={{ width: 32, height: 32, borderRadius: "50%", objectFit: "cover" }}
            />
            <b>{user.username}</b>
          </div>
          <button onClick={logout} style={{ fontSize: 12 }}>Logout</button>
        </div>

        <div style={{ position: "relative", padding: 10 }}>
          <input
            type="text"
            placeholder="Search users..."
            value={searchQuery}
            onChange={handleSearch}
            style={{ width: "100%", padding: 8, borderRadius: 20, border: "1px solid #ccc", outline: "none", boxSizing: "border-box" }}
          />
          {searchResults.length > 0 && (
            <div style={{
              position: "absolute", top: "100%", left: 10, right: 10,
              background: "#fff", border: "1px solid #ddd", borderRadius: 8,
              boxShadow: "0 2px 8px rgba(0,0,0,0.1)", zIndex: 10, maxHeight: 200, overflowY: "auto"
            }}>
              {searchResults.map(function(u) {
                return (
                  <div key={u.id} style={{ padding: 10, borderBottom: "1px solid #eee", cursor: "pointer" }}
                    onClick={function(){ openChatWith(u); }}>
                    <b>{u.username}</b> <span style={{ color: "#888", fontSize: 12 }}>({u.email})</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div style={{ flex: 1, overflowY: "auto" }}>
          {conversations.length === 0 && (
            <p style={{ padding: 10, color: "#888", fontSize: 13 }}>No chats yet. Search a user to start chatting.</p>
          )}
          {conversations.map(function(c) {
            return (
              <div
                key={c.roomId}
                onClick={function(){ setActiveChat(c); }}
                style={{
                  padding: 12, cursor: "pointer", borderBottom: "1px solid #f0f0f0",
                  background: (activeChat && activeChat.roomId === c.roomId) ? "#e8f0fe" : "transparent"
                }}
              >
                <b>{c.username}</b>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        {!activeChat ? (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#888" }}>
            Search for a user on the left to start chatting
          </div>
        ) : (
          <>
            <div style={{ padding: 12, borderBottom: "1px solid #ddd" }}>
              <h3 style={{ margin: 0 }}>{activeChat.username}</h3>
              <span style={{ fontSize: 12, color: typingUser ? "#00a884" : (partnerStatus?.status === "online" ? "#00a884" : "#888") }}>
                {typingUser
                  ? "typing..."
                  : partnerStatus?.status === "online"
                    ? "online"
                    : partnerStatus?.lastSeen
                      ? "last seen " + new Date(partnerStatus.lastSeen).toLocaleString()
                      : ""}
              </span>
            </div>

            <div style={{ flex: 1, overflowY: "auto", padding: 10 }}>
              {messages.map(function(m) {
                return (
                  <div key={m.id} style={{ marginBottom: 8, textAlign: m.userId === String(user.id) ? "right" : "left" }}>
                    <div style={{
                      display: "inline-block", padding: "6px 12px", borderRadius: 12,
                      background: m.userId === String(user.id) ? "#dcf8c6" : "#f1f0f0",
                      maxWidth: "70%"
                    }}>
                      {m.text}
                      {m.fileUrl && (
                        <div style={{ marginTop: 6 }}>
                          {/\.(jpg|jpeg|png|gif|webp)$/i.test(m.fileUrl) ? (
                            <a href={m.fileUrl} target="_blank" rel="noreferrer">
                              <img src={m.fileUrl} alt="shared" style={{ maxWidth: 200, maxHeight: 200, borderRadius: 8, display: "block" }} />
                            </a>
                          ) : (
                            <a href={m.fileUrl} target="_blank" rel="noreferrer" style={{ color: "#075e54", fontWeight: 600 }}>
                              📎 Download File
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                    <div style={{ fontSize: 10, color: "#888" }}>
                      {new Date(m.timestamp).toLocaleTimeString()}
                      {m.userId === String(user.id) && (
                        <span style={{ marginLeft: 4, color: m.readBy && m.readBy.includes(String(activeChat.userId)) ? "#53bdeb" : "#888" }}>
                          {m.readBy && m.readBy.includes(String(activeChat.userId)) ? "✓✓" : "✓"}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={sendMessage} style={{ display: "flex", padding: 10, gap: 5, borderTop: "1px solid #ddd", position: "relative", alignItems: "center" }}>
              <button type="button" onClick={function(){ setShowEmojiPicker(!showEmojiPicker); }}
                style={{ background: "transparent", fontSize: 20, padding: "4px 8px" }}>
                😊
              </button>
              {showEmojiPicker && (
                <div style={{ position: "absolute", bottom: "100%", left: 10, zIndex: 20 }}>
                  <EmojiPicker onEmojiClick={onEmojiClick} />
                </div>
              )}
              <input value={text} onChange={function(e){
                setText(e.target.value);
                if (socketRef.current) socketRef.current.emit("typing", { roomId: activeChat.roomId, userId: String(user.id) });
              }}
                placeholder="Type a message..." style={{ flex: 1, padding: 8 }} />
              <button type="submit" style={{ padding: "8px 16px" }}>Send</button>
            </form>

            <div style={{ display: "flex", padding: "0 10px 10px", gap: 5, alignItems: "center" }}>
              <input type="file" onChange={function(e){ setFile(e.target.files[0]); }} />
              <button onClick={handleFileUpload} disabled={!file || uploading} style={{ padding: "6px 12px" }}>
                {uploading ? "Uploading..." : "Upload File"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}