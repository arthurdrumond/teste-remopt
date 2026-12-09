import { useState } from 'react';
import {
  Card,
  CardContent,
  CardActions,
  Typography,
  Chip,
  Box,
  Button,
  IconButton,
  Stack,
  Avatar,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import RemoveRoundedIcon from '@mui/icons-material/RemoveRounded';
import AddShoppingCartRoundedIcon from '@mui/icons-material/AddShoppingCartRounded';
import { Product } from '../lib/types';
import { formatCents } from '../lib/money';
import { useCart } from '../hooks/useCart';
import CategoryIcon, { CATEGORY_LABELS } from './CategoryIcon';
import { primarySoft } from '../theme';

export default function ProductCard({ product }: { product: Product }) {
  const { addItem, items } = useCart();
  const inCart = items.find((i) => i.product.id === product.id)?.quantity ?? 0;
  const remaining = product.stock - inCart;
  const soldOut = !product.available || remaining <= 0;
  const [qty, setQty] = useState(1);

  function changeQty(delta: number) {
    setQty((q) => Math.min(Math.max(1, q + delta), Math.max(remaining, 1)));
  }

  function handleAdd() {
    const quantity = Math.min(Math.max(1, qty), remaining);
    if (quantity <= 0) return;
    addItem(product, quantity);
    setQty(1);
  }

  function stockChip() {
    if (!product.available) {
      return <Chip size="small" label="Esgotado" color="error" variant="outlined" />;
    }
    if (remaining <= 0) {
      return <Chip size="small" label="Tudo no carrinho" color="warning" variant="outlined" />;
    }
    if (remaining <= 3) {
      return <Chip size="small" label={`Últimas ${remaining} un.`} color="warning" />;
    }
    return (
      <Chip
        size="small"
        label={`${remaining} em estoque`}
        sx={{ bgcolor: primarySoft, color: 'primary.dark' }}
      />
    );
  }

  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box
        sx={{
          height: 108,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: soldOut
            ? 'linear-gradient(135deg, #eceff1 0%, #cfd8dc 100%)'
            : 'linear-gradient(135deg, #e7f6ec 0%, #c8ead5 100%)',
        }}
      >
        <Avatar
          sx={{
            width: 58,
            height: 58,
            bgcolor: '#fff',
            color: soldOut ? 'text.secondary' : 'primary.main',
            boxShadow: '0 6px 16px rgba(0,0,0,0.10)',
          }}
        >
          <CategoryIcon category={product.category} sx={{ fontSize: 30 }} />
        </Avatar>
      </Box>

      <CardContent sx={{ flexGrow: 1, pb: 1 }}>
        <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1.6 }}>
          {CATEGORY_LABELS[product.category]}
        </Typography>
        <Typography
          variant="subtitle1"
          sx={{ fontWeight: 700, lineHeight: 1.3, mb: 0.75, minHeight: 46 }}
        >
          {product.name}
        </Typography>
        <Typography variant="h5" color="primary.main" sx={{ fontWeight: 800 }}>
          {formatCents(product.priceCents)}
        </Typography>
        <Box sx={{ mt: 1.25 }}>{stockChip()}</Box>
      </CardContent>

      <CardActions sx={{ p: 2, pt: 0, gap: 1, justifyContent: 'space-between' }}>
        <Stack
          direction="row"
          alignItems="center"
          sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, overflow: 'hidden' }}
        >
          <IconButton size="small" onClick={() => changeQty(-1)} disabled={soldOut || qty <= 1}>
            <RemoveRoundedIcon fontSize="small" />
          </IconButton>
          <Box sx={{ minWidth: 26, textAlign: 'center', fontWeight: 700, fontSize: 14 }}>{qty}</Box>
          <IconButton size="small" onClick={() => changeQty(1)} disabled={soldOut || qty >= remaining}>
            <AddRoundedIcon fontSize="small" />
          </IconButton>
        </Stack>
        <Button
          variant="contained"
          startIcon={<AddShoppingCartRoundedIcon />}
          disabled={soldOut}
          onClick={handleAdd}
          sx={{ flexShrink: 0 }}
        >
          {soldOut ? 'Esgotado' : 'Adicionar'}
        </Button>
      </CardActions>
    </Card>
  );
}
