import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import {
  Container, Typography, Card, CardContent, Chip, Box,
} from "@mui/material";

const statusColors = {
  PLACED: "info", CONFIRMED: "primary", PREPARING: "warning",
  OUT_FOR_DELIVERY: "secondary", DELIVERED: "success", CANCELLED: "error",
};

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/api/orders").then((res) => setOrders(res.data));
  }, []);

  return (
    <Container sx={{ mt: 3 }}>
      <Typography variant="h4" gutterBottom>Your Orders</Typography>
      {orders.length === 0 && <Typography>No orders yet.</Typography>}
      {orders.map((order) => (
        <Card key={order.id} sx={{ mb: 2, cursor: "pointer" }}
          onClick={() => navigate(`/orders/${order.id}`)}>
          <CardContent sx={{ display: "flex", justifyContent: "space-between" }}>
            <Box>
              <Typography variant="h6">{order.restaurantName}</Typography>
              <Typography color="text.secondary">
                {new Date(order.createdAt).toLocaleDateString()} | {order.items.length} items
              </Typography>
            </Box>
            <Box sx={{ textAlign: "right" }}>
              <Chip label={order.status} color={statusColors[order.status] || "default"} />
              <Typography variant="h6">${order.totalAmount.toFixed(2)}</Typography>
            </Box>
          </CardContent>
        </Card>
      ))}
    </Container>
  );
}
