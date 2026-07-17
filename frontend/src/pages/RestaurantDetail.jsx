import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import api from "../api/axios";
import { useCart } from "../context/CartContext";
import {
  Container, Typography, Box, Card, CardContent, Button,
  Divider, Snackbar, Alert,
} from "@mui/material";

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
    <Container sx={{ mt: 3 }}>
      <Typography variant="h4">{restaurant.name}</Typography>
      <Typography color="text.secondary" gutterBottom>
        {restaurant.cuisine} | {restaurant.city} | {restaurant.opening_hours}
      </Typography>
      <Typography gutterBottom>{restaurant.description}</Typography>
      <Divider sx={{ my: 2 }} />

      {restaurant.menu.map((category) => (
        <Box key={category.name} sx={{ mb: 3 }}>
          <Typography variant="h5" gutterBottom>{category.name}</Typography>
          {category.items.map((item) => (
            <Card key={item.id} sx={{ mb: 1 }}>
              <CardContent sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Box>
                  <Typography variant="h6">{item.name}</Typography>
                  <Typography variant="body2" color="text.secondary">{item.description}</Typography>
                  <Typography variant="h6" color="primary">${item.price.toFixed(2)}</Typography>
                </Box>
                <Button variant="contained" onClick={() => handleAddToCart(item)}
                  disabled={!item.available}>
                  {item.available ? "Add to Cart" : "Unavailable"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </Box>
      ))}

      <Snackbar open={snackbar} autoHideDuration={2000} onClose={() => setSnackbar(false)}>
        <Alert severity="success">Added to cart!</Alert>
      </Snackbar>
    </Container>
  );
}
