import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  Box, Button, TextField, Typography, Container, Alert, Paper,
  FormControl, InputLabel, Select, MenuItem,
} from "@mui/material";
import { Restaurant } from "@mui/icons-material";

export default function Register() {
  const [form, setForm] = useState({
    email: "", password: "", name: "", phone: "", role: "CUSTOMER",
  });
  const [error, setError] = useState("");
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const data = await register(form.email, form.password, form.name, form.phone, form.role);
      navigate(data.role === "RESTAURANT_OWNER" ? "/dashboard" : "/restaurants");
    } catch (err) {
      setError(err.response?.data?.error || "Registration failed");
    }
  };

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", alignItems: "center",
      background: "linear-gradient(135deg, #FFF8F5 0%, #FFE8DE 100%)" }}>
      <Container maxWidth="sm">
        <Paper sx={{ p: 5, textAlign: "center" }} elevation={0}>
          <Restaurant sx={{ fontSize: 48, color: "primary.main", mb: 1 }} />
          <Typography variant="h4" gutterBottom>Create Account</Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            Join FoodHub today
          </Typography>
          {error && <Alert severity="error" sx={{ mb: 2, textAlign: "left" }}>{error}</Alert>}
          <Box component="form" onSubmit={handleSubmit}>
            <TextField fullWidth label="Name" margin="normal"
              value={form.name} onChange={update("name")} required />
            <TextField fullWidth label="Email" type="email" margin="normal"
              value={form.email} onChange={update("email")} required />
            <TextField fullWidth label="Password" type="password" margin="normal"
              value={form.password} onChange={update("password")} required />
            <TextField fullWidth label="Phone" margin="normal"
              value={form.phone} onChange={update("phone")} />
            <FormControl fullWidth margin="normal">
              <InputLabel>Role</InputLabel>
              <Select value={form.role} onChange={update("role")} label="Role">
                <MenuItem value="CUSTOMER">Customer</MenuItem>
                <MenuItem value="RESTAURANT_OWNER">Restaurant Owner</MenuItem>
              </Select>
            </FormControl>
            <Button type="submit" fullWidth variant="contained" size="large" sx={{ mt: 3, py: 1.5 }}>
              Register
            </Button>
            <Typography sx={{ mt: 3 }} color="text.secondary">
              Already have an account?{" "}
              <Link to="/login" style={{ color: "#FF6B35", fontWeight: 600 }}>Login</Link>
            </Typography>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}
