import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import api from "../api/axios";
import { useCart } from "../context/CartContext";
import {
  Container, Typography, Box, Card, CardContent, Button,
  Divider, Snackbar, Alert, Chip, Paper,
} from "@mui/material";
import { AccessTime, LocationOn, AddShoppingCart } from "@mui/icons-material";

export default function RestaurantDetail() {
  const { id } = useParams();
  const [restaurant, setRestaurant] = useState(null);
  const [snackbar, setSnackbar] = useState(false);
  const { addItem } = useCart();

  useEffect(() => {
    api.get(`/api/restaurants/${id}`).then((res) => setRestaurant(res.data));
  }, [id]);

  const handleAddToCart = async (item) => {
    await addItem({
      itemId: item.id,
      itemName: item.name,
      price: item.price,
      quantity: 1,
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
    });
    setSnackbar(true);
  };

  if (!restaurant) return <Typography>Loading...</Typography>;

  return (
    <Box>
      <Paper sx={{ background: "linear-gradient(135deg, #FF6B35 0%, #E55A2B 100%)",
        color: "#fff", py: 5, px: 3, borderRadius: 0 }} elevation={0}>
        <Container>
          <Typography variant="h3" sx={{ fontWeight: 700 }}>{restaurant.name}</Typography>
          <Box sx={{ display: "flex", gap: 2, mt: 1.5, flexWrap: "wrap", alignItems: "center" }}>
            <Chip label={restaurant.cuisine} sx={{ bgcolor: "rgba(255,255,255,0.2)", color: "#fff" }} />
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
              <LocationOn sx={{ fontSize: 18 }} />
              <Typography>{restaurant.city}</Typography>
            </Box>
            {restaurant.opening_hours && (
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                <AccessTime sx={{ fontSize: 18 }} />
                <Typography>{restaurant.opening_hours}</Typography>
              </Box>
            )}
          </Box>
          {restaurant.description && (
            <Typography sx={{ mt: 2, opacity: 0.9 }}>{restaurant.description}</Typography>
          )}
        </Container>
      </Paper>

      <Container sx={{ mt: 4, mb: 4 }}>
        {restaurant.menu.map((category) => (
          <Box key={category.name} sx={{ mb: 4 }}>
            <Typography variant="h5" sx={{ mb: 2, pb: 1, borderBottom: "2px solid #FF6B35" }}>
              {category.name}
            </Typography>
            {category.items.map((item) => (
              <Card key={item.id} sx={{ mb: 2 }}>
                <CardContent sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", p: 2.5 }}>
                  <Box>
                    <Typography variant="h6" sx={{ fontSize: "1.1rem" }}>{item.name}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      {item.description}
                    </Typography>
                    <Typography variant="h6" color="primary" sx={{ mt: 1 }}>
                      ${item.price.toFixed(2)}
                    </Typography>
                  </Box>
                  <Button variant="contained" startIcon={<AddShoppingCart />}
                    onClick={() => handleAddToCart(item)} disabled={!item.available}
                    sx={{ minWidth: 140 }}>
                    {item.available ? "Add" : "Unavailable"}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </Box>
        ))}
      </Container>

      <Snackbar open={snackbar} autoHideDuration={2000} onClose={() => setSnackbar(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        <Alert severity="success" variant="filled">Added to cart!</Alert>
      </Snackbar>
    </Box>
  );
}
