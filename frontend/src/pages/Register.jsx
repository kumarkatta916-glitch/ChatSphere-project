import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { API_BASE } from "../config";

export default function Register() {
  const [form, setForm] = useState({ username: "", email: "", phone: "", dob: "", password: "" });
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  const handleChange = function(e) {
    setForm(Object.assign({}, form, { [e.target.name]: e.target.value }));
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      await axios.post(API_BASE + "/auth/register", form);
      setMessage("Registered! Redirecting to login...");
      setTimeout(function(){ navigate("/"); }, 1500);
    } catch (err) {
      setMessage((err.response && err.response.data && err.response.data.error) || "Registration failed");
    }
  };

  const inputStyle = { width: "100%", padding: 12, marginBottom: 12, fontSize: 14 };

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
        <p style={{ color: "#888", marginBottom: 24, fontSize: 14 }}>Create your account</p>

        <form onSubmit={handleRegister}>
          <input name="username" placeholder="Username" value={form.username} onChange={handleChange} required style={inputStyle} />
          <input name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} required style={inputStyle} />
          <input name="phone" placeholder="Phone Number" value={form.phone} onChange={handleChange} required style={inputStyle} />
          <input name="dob" type="date" value={form.dob} onChange={handleChange} required style={inputStyle} />
          <input name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} required style={inputStyle} />
          {message && <p style={{ fontSize: 13, color: "#e74c3c", marginBottom: 10 }}>{message}</p>}
          <button type="submit" style={{ width: "100%", padding: 12, fontSize: 15 }}>Register</button>
        </form>

        <p style={{ marginTop: 20, fontSize: 14, color: "#555" }}>
          Already have an account? <a href="/" style={{ color: "#00a884", fontWeight: 600 }}>Login</a>
        </p>
      </div>
    </div>
  );
}