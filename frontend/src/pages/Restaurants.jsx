import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import {
  Container, Grid, Card, CardContent, Typography,
  TextField, FormControl, InputLabel, Select, MenuItem, Box, Rating, Chip,
} from "@mui/material";
import { Search, LocationOn } from "@mui/icons-material";

export default function Restaurants() {
  const [restaurants, setRestaurants] = useState([]);
  const [cuisine, setCuisine] = useState("");
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    fetchRestaurants();
  }, [cuisine]);

  const fetchRestaurants = async () => {
    const params = {};
    if (cuisine) params.cuisine = cuisine;
    const res = await api.get("/api/restaurants", { params });
    setRestaurants(res.data);
  };

  const filtered = restaurants.filter((r) =>
    r.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Container sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom sx={{ mb: 1 }}>
        Restaurants
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Discover your next favorite meal
      </Typography>
      <Box sx={{ display: "flex", gap: 2, mb: 4 }}>
        <TextField label="Search restaurants" value={search}
          onChange={(e) => setSearch(e.target.value)} sx={{ flexGrow: 1 }}
          InputProps={{ startAdornment: <Search sx={{ color: "text.secondary", mr: 1 }} /> }} />
        <FormControl sx={{ minWidth: 160 }}>
          <InputLabel>Cuisine</InputLabel>
          <Select value={cuisine} onChange={(e) => setCuisine(e.target.value)} label="Cuisine">
            <MenuItem value="">All</MenuItem>
            <MenuItem value="italian">Italian</MenuItem>
            <MenuItem value="chinese">Chinese</MenuItem>
            <MenuItem value="indian">Indian</MenuItem>
            <MenuItem value="mexican">Mexican</MenuItem>
            <MenuItem value="japanese">Japanese</MenuItem>
            <MenuItem value="thai">Thai</MenuItem>
            <MenuItem value="american">American</MenuItem>
          </Select>
        </FormControl>
      </Box>
      <Grid container spacing={3}>
        {filtered.map((r) => (
          <Grid item xs={12} sm={6} md={4} key={r.id}>
            <Card sx={{ cursor: "pointer", height: "100%" }}
              onClick={() => navigate(`/restaurants/${r.id}`)}>
              <Box sx={{ height: 140, background: "linear-gradient(135deg, #FF6B35 0%, #FF8F62 100%)",
                display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Typography variant="h3" sx={{ color: "rgba(255,255,255,0.3)", fontWeight: 700 }}>
                  {r.name.charAt(0)}
                </Typography>
              </Box>
              <CardContent sx={{ p: 2.5 }}>
                <Typography variant="h6" sx={{ mb: 0.5 }}>{r.name}</Typography>
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mb: 1 }}>
                  <Chip label={r.cuisine} size="small" sx={{ bgcolor: "#FFF0EB", color: "primary.main", fontWeight: 500 }} />
                  <Box sx={{ display: "flex", alignItems: "center", ml: 1 }}>
                    <LocationOn sx={{ fontSize: 16, color: "text.secondary" }} />
                    <Typography variant="body2" color="text.secondary">{r.city}</Typography>
                  </Box>
                </Box>
                <Rating value={r.rating} precision={0.5} readOnly size="small" />
                {r.description && (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1,
                    overflow: "hidden", textOverflow: "ellipsis",
                    display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
                    {r.description}
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
        {filtered.length === 0 && (
          <Grid item xs={12}>
            <Box sx={{ textAlign: "center", py: 8 }}>
              <Typography variant="h6" color="text.secondary">No restaurants found</Typography>
            </Box>
          </Grid>
        )}
      </Grid>
    </Container>
  );
}
