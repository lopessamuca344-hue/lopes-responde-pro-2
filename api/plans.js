// Public, read-only plan catalog. Never exposes payment credentials.
module.exports = (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ erro: "Método não permitido." });
  }
  const configured = Number(process.env.PRO_MONTHLY_PRICE_CENTS || 1990);
  const valid = Number.isSafeInteger(configured) && configured >= 100 && configured <= 1000000;
  if (!valid) return res.status(503).json({ erro: "Preço do plano não configurado corretamente." });
  return res.status(200).json({
    plan: "pro",
    monthly_price_cents: configured,
    currency: "BRL",
    billing_period: "month",
    launch_price: true,
    payment_available: Boolean(process.env.PIX_RECEIVER_KEY && process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.PAYMENT_DB_SCHEMA_READY === "true")
  });
};
