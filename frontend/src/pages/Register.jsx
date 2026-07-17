import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  Box, Button, TextField, Typography, Container, Alert, Paper,
  FormControl, InputLabel, Select, MenuItem,
} from "@mui/material";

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
    <Container maxWidth="sm">
      <Paper sx={{ p: 4, mt: 8 }}>
        <Typography variant="h4" gutterBottom>Register</Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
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
          <Button type="submit" fullWidth variant="contained" sx={{ mt: 2 }}>
            Register
          </Button>
          <Typography sx={{ mt: 2 }}>
            Already have an account? <Link to="/login">Login</Link>
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
}
