import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import {
  Container, Grid, Card, CardContent, Typography,
  TextField, FormControl, InputLabel, Select, MenuItem, Box, Rating,
} from "@mui/material";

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
    <Container sx={{ mt: 3 }}>
      <Typography variant="h4" gutterBottom>Restaurants</Typography>
      <Box sx={{ display: "flex", gap: 2, mb: 3 }}>
        <TextField label="Search" value={search}
          onChange={(e) => setSearch(e.target.value)} sx={{ flexGrow: 1 }} />
        <FormControl sx={{ minWidth: 150 }}>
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
            <Card sx={{ cursor: "pointer" }} onClick={() => navigate(`/restaurants/${r.id}`)}>
              <CardContent>
                <Typography variant="h6">{r.name}</Typography>
                <Typography color="text.secondary">{r.cuisine} | {r.city}</Typography>
                <Rating value={r.rating} precision={0.5} readOnly size="small" />
                <Typography variant="body2">{r.description}</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Container>
  );
}
