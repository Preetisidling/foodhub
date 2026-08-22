import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  Box, Button, TextField, Typography, Container, Alert, Paper,
} from "@mui/material";
import { Restaurant } from "@mui/icons-material";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const data = await login(email, password);
      navigate(data.role === "RESTAURANT_OWNER" ? "/dashboard" : "/restaurants");
    } catch (err) {
      setError(err.response?.data?.error || "Login failed");
    }
  };

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", alignItems: "center",
      background: "linear-gradient(135deg, #FFF8F5 0%, #FFE8DE 100%)" }}>
      <Container maxWidth="sm">
        <Paper sx={{ p: 5, textAlign: "center" }} elevation={0}>
          <Restaurant sx={{ fontSize: 48, color: "primary.main", mb: 1 }} />
          <Typography variant="h4" gutterBottom>Welcome Back</Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            Sign in to your FoodHub account
          </Typography>
          {error && <Alert severity="error" sx={{ mb: 2, textAlign: "left" }}>{error}</Alert>}
          <Box component="form" onSubmit={handleSubmit}>
            <TextField fullWidth label="Email" type="email" margin="normal"
              value={email} onChange={(e) => setEmail(e.target.value)} required />
            <TextField fullWidth label="Password" type="password" margin="normal"
              value={password} onChange={(e) => setPassword(e.target.value)} required />
            <Button type="submit" fullWidth variant="contained" size="large" sx={{ mt: 3, py: 1.5 }}>
              Login
            </Button>
            <Typography sx={{ mt: 3 }} color="text.secondary">
              Don't have an account?{" "}
              <Link to="/register" style={{ color: "#FF6B35", fontWeight: 600 }}>Register</Link>
            </Typography>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}
