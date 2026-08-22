import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import {
  Container, Typography, Grid, Card, CardContent, Button, Box, Chip,
} from "@mui/material";
import { Add, MenuBook, ListAlt } from "@mui/icons-material";

export default function Dashboard() {
  const [restaurants, setRestaurants] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/api/restaurants").then((res) => setRestaurants(res.data));
  }, []);

  return (
    <Container sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 4 }}>
        <Box>
          <Typography variant="h4">My Restaurants</Typography>
          <Typography color="text.secondary">Manage your restaurant portfolio</Typography>
        </Box>
        <Button variant="contained" startIcon={<Add />} size="large"
          onClick={() => navigate("/manage-menu/new")}>
          Add Restaurant
        </Button>
      </Box>
      <Grid container spacing={3}>
        {restaurants.map((r) => (
          <Grid item xs={12} sm={6} key={r.id}>
            <Card>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 2 }}>
                  <Box>
                    <Typography variant="h6">{r.name}</Typography>
                    <Box sx={{ display: "flex", gap: 1, mt: 0.5 }}>
                      <Chip label={r.cuisine} size="small" sx={{ bgcolor: "#FFF0EB", color: "primary.main" }} />
                      <Chip label={r.city} size="small" variant="outlined" />
                    </Box>
                  </Box>
                </Box>
                <Box sx={{ display: "flex", gap: 1.5, mt: 2 }}>
                  <Button size="small" variant="outlined" startIcon={<MenuBook />}
                    onClick={() => navigate(`/manage-menu/${r.id}`)}>Manage Menu</Button>
                  <Button size="small" variant="outlined" startIcon={<ListAlt />}
                    onClick={() => navigate(`/manage-orders/${r.id}`)}>View Orders</Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
        {restaurants.length === 0 && (
          <Grid item xs={12}>
            <Box sx={{ textAlign: "center", py: 8 }}>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                No restaurants yet
              </Typography>
              <Typography color="text.secondary" sx={{ mb: 2 }}>
                Get started by adding your first restaurant
              </Typography>
              <Button variant="contained" startIcon={<Add />}
                onClick={() => navigate("/manage-menu/new")}>
                Add Restaurant
              </Button>
            </Box>
          </Grid>
        )}
      </Grid>
    </Container>
  );
}
