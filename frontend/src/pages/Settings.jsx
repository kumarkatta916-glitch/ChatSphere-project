import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { API_BASE } from "../config";

export default function Settings() {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const navigate = useNavigate();
  const [username, setUsername] = useState(user?.username || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [profilePic, setProfilePic] = useState(user?.profilePic || "");
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);

  if (!user) { navigate("/"); return null; }

  const handlePicUpload = async () => {
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("userId", String(user.id));

      const res = await axios.post(API_BASE + "/upload/profile", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      setProfilePic(res.data.url);
      setMessage("Picture uploaded! Click Save to apply.");
    } catch (err) {
      console.error(err);
      setMessage("Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    try {
      await axios.put(API_BASE + "/auth/profile", {
        userId: user.id, username, phone, profilePic
      });
      const updatedUser = { ...user, username, phone, profilePic };
      localStorage.setItem("user", JSON.stringify(updatedUser));
      setMessage("Profile updated successfully!");
    } catch (err) {
      setMessage(err.response?.data?.error || "Update failed");
    }
  };

  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "center",
      height: "100vh", background: "linear-gradient(135deg, #00a884, #128c7e)"
    }}>
      <div style={{
        background: "#fff", padding: 40, borderRadius: 12,
        boxShadow: "0 8px 24px rgba(0,0,0,0.15)", width: 380, textAlign: "center"
      }}>
        <h2 style={{ color: "#128c7e", marginBottom: 20 }}>Profile Settings</h2>

        <div style={{ marginBottom: 16 }}>
          <img
            src={profilePic || "https://ui-avatars.com/api/?name=" + username + "&size=100&background=00a884&color=fff"}
            alt="profile"
            style={{ width: 100, height: 100, borderRadius: "50%", objectFit: "cover", border: "3px solid #00a884" }}
          />
        </div>

        <input type="file" accept="image/*" onChange={function(e){ setFile(e.target.files[0]); }} style={{ marginBottom: 8 }} />
        <button onClick={handlePicUpload} disabled={!file || uploading} style={{ padding: "6px 14px", marginBottom: 16, display: "block", margin: "8px auto 16px" }}>
          {uploading ? "Uploading..." : "Upload Picture"}
        </button>

        <input value={username} onChange={function(e){ setUsername(e.target.value); }}
          placeholder="Username" style={{ width: "100%", padding: 10, marginBottom: 10 }} />
        <input value={phone} onChange={function(e){ setPhone(e.target.value); }}
          placeholder="Phone" style={{ width: "100%", padding: 10, marginBottom: 10 }} />
        <input value={user.email} disabled
          style={{ width: "100%", padding: 10, marginBottom: 10, background: "#f5f5f5", color: "#888" }} />

        {message && <p style={{ fontSize: 13, color: "#075e54", marginBottom: 10 }}>{message}</p>}

        <button onClick={handleSave} style={{ width: "100%", padding: 12, marginBottom: 10 }}>Save Changes</button>
        <button onClick={function(){ navigate("/chat"); }} style={{ width: "100%", padding: 12, background: "#888" }}>Back to Chat</button>
      </div>
    </div>
  );
}