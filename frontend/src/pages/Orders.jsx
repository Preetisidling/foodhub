import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import {
  Container, Typography, Card, CardContent, Chip, Box,
} from "@mui/material";
import { Receipt } from "@mui/icons-material";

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
    <Container sx={{ mt: 4, mb: 4 }} maxWidth="md">
      <Typography variant="h4" gutterBottom>Your Orders</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>Track and manage your orders</Typography>

      {orders.length === 0 && (
        <Box sx={{ textAlign: "center", py: 8 }}>
          <Receipt sx={{ fontSize: 80, color: "text.secondary", opacity: 0.3 }} />
          <Typography variant="h6" color="text.secondary" sx={{ mt: 2 }}>
            No orders yet
          </Typography>
        </Box>
      )}

      {orders.map((order) => (
        <Card key={order.id} sx={{ mb: 2, cursor: "pointer" }}
          onClick={() => navigate(`/orders/${order.id}`)}>
          <CardContent sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", p: 2.5 }}>
            <Box>
              <Typography variant="h6">{order.restaurantName}</Typography>
              <Typography color="text.secondary" variant="body2">
                {new Date(order.createdAt).toLocaleDateString()} &bull; {order.items.length} item{order.items.length !== 1 ? "s" : ""}
              </Typography>
            </Box>
            <Box sx={{ textAlign: "right", display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 1 }}>
              <Chip label={order.status.replace(/_/g, " ")} color={statusColors[order.status] || "default"} size="small" />
              <Typography variant="h6" color="primary">${order.totalAmount.toFixed(2)}</Typography>
            </Box>
          </CardContent>
        </Card>
      ))}
    </Container>
  );
}
