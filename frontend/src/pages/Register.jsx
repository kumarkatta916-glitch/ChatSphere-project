import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { API_BASE } from "../config";

export default function Register() {
  const [form, setForm] = useState({ username: "", email: "", phone: "", dob: "", password: "" });
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_BASE}/auth/register`, form);
      setMessage("Registered! Redirecting to login...");
      setTimeout(() => navigate("/"), 1500);
    } catch (err) {
      setMessage(err.response?.data?.error || "Registration failed");
    }
  };

  const inputStyle = { width: "100%", padding: 8, marginBottom: 10 };

  return (
    <div style={{ maxWidth: 400, margin: "60px auto", textAlign: "center" }}>
      <h2>ChatSphere Register</h2>
      <form onSubmit={handleRegister}>
        <input name="username" placeholder="Username" value={form.username} onChange={handleChange} required style={inputStyle} />
        <input name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} required style={inputStyle} />
        <input name="phone" placeholder="Phone Number" value={form.phone} onChange={handleChange} required style={inputStyle} />
        <input name="dob" type="date" value={form.dob} onChange={handleChange} required style={inputStyle} />
        <input name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} required style={inputStyle} />
        {message && <p>{message}</p>}
        <button type="submit" style={{ width: "100%", padding: 10 }}>Register</button>
      </form>
      <p>Already have an account? <a href="/">Login</a></p>
    </div>
  );
}