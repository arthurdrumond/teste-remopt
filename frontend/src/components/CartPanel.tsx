import { useState } from 'react';
import {
  Paper,
  Typography,
  IconButton,
  Button,
  Divider,
  Alert,
  Stack,
  Box,
  Avatar,
  Chip,
} from '@mui/material';
import ShoppingCartRoundedIcon from '@mui/icons-material/ShoppingCartRounded';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import RemoveRoundedIcon from '@mui/icons-material/RemoveRounded';
import { useCart } from '../hooks/useCart';
import CategoryIcon from './CategoryIcon';
import { formatCents } from '../lib/money';
import { checkout, ApiError } from '../lib/api';
import { primarySoft } from '../theme';

export default function CartPanel({ onStockChanged }: { onStockChanged: () => void }) {
  const { items, count, updateQuantity, removeItem, clear, totalCents } = useCart();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);


  async function handleCheckout() {
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      const result = await checkout(items.map((i) => ({ productId: i.product.id, quantity: i.quantity })));
      clear();
      setSuccess(`Compra #${result.id} finalizada com sucesso!`);
      onStockChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Erro ao finalizar compra');

      if (err instanceof ApiError && err.status === 409) {
        onStockChanged();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <Paper
      variant="outlined"
      sx={{ p: 2.5, position: { md: 'sticky' }, top: { md: 88 }, borderColor: 'divider' }}
    >
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
        <ShoppingCartRoundedIcon color="primary" />
        <Typography variant="h6" sx={{ flexGrow: 1 }}>
          Carrinho
        </Typography>
        {count > 0 && <Chip size="small" color="primary" label={`${count} ${count === 1 ? 'item' : 'itens'}`} />}
      </Stack>

      {error && (
        <Alert severity="error" variant="filled" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {success && (
        <Alert severity="success" variant="filled" sx={{ mb: 2 }}>
          {success}
        </Alert>
      )}

      {items.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 5, color: 'text.secondary' }}>
          <ShoppingCartOutlinedIcon sx={{ fontSize: 48, opacity: 0.35, mb: 1 }} />
          <Typography>Seu carrinho está vazio.</Typography>
          <Typography variant="body2" sx={{ opacity: 0.8 }}>
            Adicione produtos para começar.
          </Typography>
        </Box>
      ) : (
        <>
          <Stack divider={<Divider flexItem />} spacing={1.5}>
            {items.map((i) => (
              <Stack key={i.product.id} direction="row" spacing={1.5} alignItems="center">
                <Avatar
                  variant="rounded"
                  sx={{ bgcolor: primarySoft, color: 'primary.dark' }}
                >
                  <CategoryIcon category={i.product.category} fontSize="small" />
                </Avatar>

                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                    {i.product.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {formatCents(i.product.priceCents)} cada
                  </Typography>
                  <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mt: 0.5 }}>
                    <IconButton
                      size="small"
                      onClick={() => updateQuantity(i.product.id, i.quantity - 1)}
                      disabled={i.quantity <= 1}
                      sx={{ border: '1px solid', borderColor: 'divider' }}
                    >
                      <RemoveRoundedIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                    <Box sx={{ minWidth: 24, textAlign: 'center', fontWeight: 700, fontSize: 14 }}>
                      {i.quantity}
                    </Box>
                    <IconButton
                      size="small"
                      onClick={() => updateQuantity(i.product.id, i.quantity + 1)}
                      disabled={i.quantity >= i.product.stock}
                      sx={{ border: '1px solid', borderColor: 'divider' }}
                    >
                      <AddRoundedIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                  </Stack>
                </Box>

                <Box sx={{ textAlign: 'right' }}>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    {formatCents(i.product.priceCents * i.quantity)}
                  </Typography>
                  <IconButton size="small" color="error" onClick={() => removeItem(i.product.id)} aria-label="remover">
                    <DeleteOutlineRoundedIcon sx={{ fontSize: 18 }} />
                  </IconButton>
                </Box>
              </Stack>
            ))}
          </Stack>

          <Divider sx={{ my: 2 }} />

          <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mb: 2 }}>
            <Typography color="text.secondary">Total</Typography>
            <Typography variant="h5" color="primary.main" sx={{ fontWeight: 800 }}>
              {formatCents(totalCents)}
            </Typography>
          </Stack>

          <Button
            fullWidth
            size="large"
            variant="contained"
            startIcon={<ShoppingCartRoundedIcon />}
            onClick={handleCheckout}
            disabled={loading}
          >
            {loading ? 'Finalizando...' : 'Finalizar compra'}
          </Button>
        </>
      )}
    </Paper>
  );
}
