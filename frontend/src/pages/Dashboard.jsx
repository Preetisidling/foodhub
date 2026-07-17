import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import {
  Container, Typography, Grid, Card, CardContent, Button, Box,
} from "@mui/material";

export default function Dashboard() {
  const [restaurants, setRestaurants] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/api/restaurants").then((res) => setRestaurants(res.data));
  }, []);

  return (
    <Container sx={{ mt: 3 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 3 }}>
        <Typography variant="h4">My Restaurants</Typography>
        <Button variant="contained" onClick={() => navigate("/manage-menu/new")}>
          Add Restaurant
        </Button>
      </Box>
      <Grid container spacing={3}>
        {restaurants.map((r) => (
          <Grid item xs={12} sm={6} key={r.id}>
            <Card>
              <CardContent>
                <Typography variant="h6">{r.name}</Typography>
                <Typography color="text.secondary">{r.cuisine} | {r.city}</Typography>
                <Box sx={{ mt: 2, display: "flex", gap: 1 }}>
                  <Button size="small" variant="outlined"
                    onClick={() => navigate(`/manage-menu/${r.id}`)}>Manage Menu</Button>
                  <Button size="small" variant="outlined"
                    onClick={() => navigate(`/manage-orders/${r.id}`)}>View Orders</Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Container>
  );
}
