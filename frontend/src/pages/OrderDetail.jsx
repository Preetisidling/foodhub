import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import api from "../api/axios";
import {
  Container, Typography, Card, CardContent, Stepper, Step, StepLabel, Box,
} from "@mui/material";

const STEPS = ["PLACED", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"];

export default function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);

  useEffect(() => {
    api.get(`/api/orders/${id}`).then((res) => setOrder(res.data));
    const interval = setInterval(() => {
      api.get(`/api/orders/${id}`).then((res) => setOrder(res.data));
    }, 5000);
    return () => clearInterval(interval);
  }, [id]);

  if (!order) return <Typography>Loading...</Typography>;

  const activeStep = STEPS.indexOf(order.status);

  return (
    <Container sx={{ mt: 3 }}>
      <Typography variant="h4" gutterBottom>Order #{order.id.slice(0, 8)}</Typography>
      <Typography variant="h6">{order.restaurantName}</Typography>

      <Stepper activeStep={activeStep} sx={{ my: 3 }}>
        {STEPS.map((step) => (
          <Step key={step}>
            <StepLabel>{step.replace(/_/g, " ")}</StepLabel>
          </Step>
        ))}
      </Stepper>

      <Typography variant="h6" gutterBottom>Items</Typography>
      {order.items.map((item, i) => (
        <Card key={i} sx={{ mb: 1 }}>
          <CardContent sx={{ display: "flex", justifyContent: "space-between" }}>
            <Typography>{item.itemName} x{item.quantity}</Typography>
            <Typography>${(item.price * item.quantity).toFixed(2)}</Typography>
          </CardContent>
        </Card>
      ))}
      <Box sx={{ mt: 2 }}>
        <Typography variant="h5">Total: ${order.totalAmount.toFixed(2)}</Typography>
      </Box>
    </Container>
  );
}
