import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { API_BASE } from "../config";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(API_BASE + "/auth/login", { email, password });
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      navigate("/chat");
    } catch (err) {
      setError("Invalid email or password");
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
        <h1 style={{ color: "#128c7e", marginBottom: 4 }}>ChatSphere</h1>
        <p style={{ color: "#888", marginBottom: 24, fontSize: 14 }}>Sign in to continue</p>

        <form onSubmit={handleLogin}>
          <input type="email" placeholder="Email" value={email}
            onChange={function(e){ setEmail(e.target.value); }} required
            style={{ width: "100%", padding: 12, marginBottom: 14, fontSize: 14 }} />
          <input type="password" placeholder="Password" value={password}
            onChange={function(e){ setPassword(e.target.value); }} required
            style={{ width: "100%", padding: 12, marginBottom: 14, fontSize: 14 }} />
          {error && <p style={{ color: "#e74c3c", fontSize: 13, marginBottom: 10 }}>{error}</p>}
          <button type="submit" style={{ width: "100%", padding: 12, fontSize: 15 }}>Login</button>
        </form>

        <p style={{ marginTop: 20, fontSize: 14, color: "#555" }}>
          No account? <a href="/register" style={{ color: "#00a884", fontWeight: 600 }}>Register</a>
        </p>
      </div>
    </div>
  );
}