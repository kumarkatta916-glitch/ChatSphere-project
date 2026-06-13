import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { API_BASE } from "../config";

export default function Chat() {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const roomId = "room1";
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const navigate = useNavigate();
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!user) { navigate("/"); return; }
    fetchMessages();
    const interval = setInterval(fetchMessages, 3000);
    return () => clearInterval(interval);
  }, []);

  const fetchMessages = async () => {
    try {
      const res = await axios.get(`${API_BASE}/messages/${roomId}`);
      setMessages(res.data);
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    } catch (err) {
      console.error(err);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      await axios.post(`${API_BASE}/messages`, {
        roomId, userId: String(user.id), username: user.username, text
      });
      setText("");
      fetchMessages();
    } catch (err) {
      console.error(err);
    }
  };

  const handleFileUpload = async () => {
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("roomId", roomId);
      formData.append("userId", String(user.id));

      const res = await axios.post(`${API_BASE}/upload`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      // Send a chat message containing the file link
      await axios.post(`${API_BASE}/messages`, {
        roomId,
        userId: String(user.id),
        username: user.username,
        text: `📎 Shared a file: ${res.data.originalName}`,
        fileUrl: res.data.url
      });

      setFile(null);
      fetchMessages();
    } catch (err) {
      console.error(err);
      alert("File upload failed");
    } finally {
      setUploading(false);
    }
  };

  const logout = () => {
    localStorage.clear();
    navigate("/");
  };

  return (
    <div style={{ maxWidth: 600, margin: "30px auto", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <h2>ChatSphere — {roomId}</h2>
        <button onClick={logout}>Logout</button>
      </div>
      <div style={{ border: "1px solid #ccc", height: 400, overflowY: "auto", padding: 10 }}>
        {messages.map((m) => (
          <div key={m.id} style={{ marginBottom: 8, textAlign: m.userId === String(user.id) ? "right" : "left" }}>
            <b>{m.username}</b>: {m.text}
            {m.fileUrl && (
              <div>
                <a href={m.fileUrl} target="_blank" rel="noreferrer">View File</a>
              </div>
            )}
            <div style={{ fontSize: 10, color: "#888" }}>{new Date(m.timestamp).toLocaleTimeString()}</div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={sendMessage} style={{ display: "flex", marginTop: 10, gap: 5 }}>
        <input value={text} onChange={(e) => setText(e.target.value)}
          placeholder="Type a message..." style={{ flex: 1, padding: 8 }} />
        <button type="submit" style={{ padding: "8px 16px" }}>Send</button>
      </form>

      <div style={{ display: "flex", marginTop: 8, gap: 5, alignItems: "center" }}>
        <input type="file" onChange={(e) => setFile(e.target.files[0])} />
        <button onClick={handleFileUpload} disabled={!file || uploading} style={{ padding: "6px 12px" }}>
          {uploading ? "Uploading..." : "Upload File"}
        </button>
      </div>
    </div>
  );
}