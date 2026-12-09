import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Container,
  Grid,
  TextField,
  Typography,
  Box,
  InputAdornment,
  Card,
  Skeleton,
  Alert,
  Button,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import type { Product } from '../lib/types';
import { ApiError, fetchProducts } from '../lib/api';
import { useCart } from '../hooks/useCart';
import ProductGrid from '../components/ProductGrid';
import CartPanel from '../components/CartPanel';

function ProductSkeletons() {
  return (
    <Grid container spacing={3}>
      {Array.from({ length: 6 }).map((_, i) => (
        <Grid item xs={12} sm={6} md={4} key={i}>
          <Card sx={{ height: '100%' }}>
            <Skeleton variant="rectangular" height={108} />
            <Box sx={{ p: 2 }}>
              <Skeleton width="80%" />
              <Skeleton width="40%" height={32} />
              <Skeleton width="50%" sx={{ mt: 1 }} />
              <Skeleton variant="rounded" height={36} sx={{ mt: 2 }} />
            </Box>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { syncProducts } = useCart();
  const latestRequest = useRef(0);

  const load = useCallback(
    async (term: string) => {
      const requestId = ++latestRequest.current;
      setLoading(true);
      setError(null);

      try {
        const data = await fetchProducts(term || undefined);
        if (requestId !== latestRequest.current) return;
        setProducts(data);
        syncProducts(data);
      } catch (err) {
        if (requestId !== latestRequest.current) return;
        setProducts([]);
        setError(err instanceof ApiError ? err.message : 'Não foi possível carregar os produtos.');
      } finally {
        if (requestId === latestRequest.current) {
          setLoading(false);
        }
      }
    },
    [syncProducts]
  );

  useEffect(() => {
    const timeout = setTimeout(() => load(search), search ? 300 : 0);
    return () => clearTimeout(timeout);
  }, [search, load]);

  return (
    <Container sx={{ py: { xs: 3, md: 5 } }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          Produtos
        </Typography>
        <Typography color="text.secondary">
          Monte seu carrinho e finalize a compra em poucos cliques.
        </Typography>
      </Box>

      <Grid container spacing={4}>
        <Grid item xs={12} md={8}>
          <Box sx={{ mb: 3 }}>
            <TextField
              placeholder="Buscar produto pelo nome..."
              fullWidth
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRoundedIcon color="action" />
                  </InputAdornment>
                ),
                sx: { bgcolor: 'background.paper' },
              }}
            />
          </Box>

          {loading ? (
            <ProductSkeletons />
          ) : error ? (
            <Alert
              severity="error"
              action={
                <Button color="inherit" size="small" onClick={() => load(search)}>
                  Tentar de novo
                </Button>
              }
            >
              {error}
            </Alert>
          ) : products.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 8, color: 'text.secondary' }}>
              <Inventory2OutlinedIcon sx={{ fontSize: 56, opacity: 0.3, mb: 1 }} />
              <Typography variant="h6">Nenhum produto encontrado</Typography>
              <Typography variant="body2">Tente buscar por outro nome.</Typography>
            </Box>
          ) : (
            <ProductGrid products={products} />
          )}
        </Grid>

        <Grid item xs={12} md={4}>
          <CartPanel onStockChanged={() => load(search)} />
        </Grid>
      </Grid>
    </Container>
  );
}
