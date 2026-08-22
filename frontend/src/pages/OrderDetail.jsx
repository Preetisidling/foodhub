import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import api from "../api/axios";
import {
  Container, Typography, Card, CardContent, Stepper, Step, StepLabel, Box, Paper, Divider,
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
    <Container sx={{ mt: 4, mb: 4 }} maxWidth="md">
      <Typography variant="h4" gutterBottom>Order #{order.id.slice(0, 8)}</Typography>
      <Typography variant="h6" color="text.secondary" sx={{ mb: 3 }}>{order.restaurantName}</Typography>

      <Paper sx={{ p: 3, mb: 4 }} elevation={0} variant="outlined">
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2 }}>Order Status</Typography>
        <Stepper activeStep={activeStep} alternativeLabel sx={{
          "& .MuiStepIcon-root.Mui-active": { color: "primary.main" },
          "& .MuiStepIcon-root.Mui-completed": { color: "success.main" },
        }}>
          {STEPS.map((step) => (
            <Step key={step}>
              <StepLabel>{step.replace(/_/g, " ")}</StepLabel>
            </Step>
          ))}
        </Stepper>
      </Paper>

      <Typography variant="h6" sx={{ mb: 2 }}>Items</Typography>
      {order.items.map((item, i) => (
        <Card key={i} sx={{ mb: 1.5 }}>
          <CardContent sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", py: 2 }}>
            <Box>
              <Typography sx={{ fontWeight: 500 }}>{item.itemName}</Typography>
              <Typography variant="body2" color="text.secondary">Qty: {item.quantity}</Typography>
            </Box>
            <Typography variant="h6" color="primary">
              ${(item.price * item.quantity).toFixed(2)}
            </Typography>
          </CardContent>
        </Card>
      ))}

      <Divider sx={{ my: 3 }} />
      <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
        <Box sx={{ textAlign: "right" }}>
          <Typography color="text.secondary">Total</Typography>
          <Typography variant="h4" color="primary" sx={{ fontWeight: 700 }}>
            ${order.totalAmount.toFixed(2)}
          </Typography>
        </Box>
      </Box>
    </Container>
  );
}
