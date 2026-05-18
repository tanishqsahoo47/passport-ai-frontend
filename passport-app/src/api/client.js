import axios from 'axios'

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export const analyzeStore = (storeUrl, token, revenue, productLimit = 10) =>
  axios.post(`${BASE}/analyze`, { store_url: storeUrl, shopify_token: token, monthly_revenue: revenue, product_limit: productLimit })

export const perceiveStore = (storeUrl, token, query, applyFixes) =>
  axios.post(`${BASE}/perceive`, { store_url: storeUrl, shopify_token: token, query, apply_fixes: applyFixes })

export const compareStores = (storeUrl, token, competitors, revenue) =>
  axios.post(`${BASE}/compare`, { store_url: storeUrl, shopify_token: token, competitor_urls: competitors, monthly_revenue: revenue })
