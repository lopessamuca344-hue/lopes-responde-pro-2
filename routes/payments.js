const express = require("express");
const router = express.Router();

const MASTER_EMAIL = (process.env.MASTER_ADMIN_EMAIL || "lopessamuca344@gmail.com").trim().toLowerCase();
const PRICE_CENTS = 1990;

function dbReady() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.SUPABASE_ANON_KEY);
}
function base() { return process.env.SUPABASE_URL.replace(/\/$/, ""); }
function serviceHeaders(extra = {}) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json", ...extra };
}
async function db(path, options = {}) {
  const response = await fetch(base() + "/rest/v1/" + path, {
    ...options,
    headers: serviceHeaders(options.headers || {})
  });
  const body = await response.text();
  if (!response.ok) throw new Error("Supabase " + response.status + ": " + body.slice(0, 240));
  return body ? JSON.parse(body) : null;
}
async function currentUser(req) {
  if (!dbReady()) return null;
  const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const response = await fetch(base() + "/auth/v1/user", {
    headers: { apikey: process.env.SUPABASE_ANON_KEY, Authorization: "Bearer " + token }
  });
  if (!response.ok) return null;
  const user = await response.json();
  return user && user.id && user.email && user.email_confirmed_at ? user : null;
}
async function requireUser(req, res, next) {
  const user = await currentUser(req);
  if (!user) return res.status(401).json({ erro: "Entre com uma conta confirmada para continuar." });
  req.user = user;
  next();
}
function isMaster(user) { return Boolean(user && user.email.toLowerCase() === MASTER_EMAIL); }
function safeOrder(row) {
  return {
    id: row.id, user_email: row.user_email, amount_cents: row.amount_cents,
    status: row.status, created_at: row.created_at, proof_reference: row.proof_reference || null,
    reviewed_at: row.reviewed_at || null, admin_note: row.admin_note || null
  };
}

router.get("/config", requireUser, (req, res) => {
  if (!process.env.PIX_RECEIVER_KEY) return res.status(503).json({ erro: "O recebimento PIX ainda não foi configurado pelo Administrador Master." });
  return res.json({
    plan: "pro", amount_cents: PRICE_CENTS, currency: "BRL",
    pix_key: process.env.PIX_RECEIVER_KEY,
    receiver_name: process.env.PIX_RECEIVER_NAME || "Lopes Responde Pro",
    bank_name: process.env.PIX_BANK_NAME || null,
    instructions: "Faça o PIX no aplicativo do seu banco e depois informe o identificador da transação ou uma referência do comprovante. O acesso só será liberado após conferência manual."
  });
});

router.post("/orders", requireUser, async (req, res) => {
  if (!dbReady()) return res.status(503).json({ erro: "Banco de pagamentos ainda não configurado. O Administrador Master precisa concluir a configuração do Supabase." });
  if (!process.env.PIX_RECEIVER_KEY) return res.status(503).json({ erro: "PIX ainda não está habilitado para pedidos." });
  try {
    const existing = await db("lopes_payment_orders?user_id=eq." + encodeURIComponent(req.user.id) + "&status=in.(pending,under_review)&select=id,status,amount_cents,created_at&order=created_at.desc&limit=1");
    if (existing && existing.length) return res.status(409).json({ erro: "Você já possui um pedido aguardando conferência.", pedido: existing[0] });
    const rows = await db("lopes_payment_orders", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify([{
        user_id: req.user.id, user_email: req.user.email.toLowerCase(),
        plan: "pro", amount_cents: PRICE_CENTS, status: "pending"
      }])
    });
    return res.status(201).json({ mensagem: "Pedido criado. Faça o PIX usando os dados apresentados e depois envie a referência da transação.", pedido: safeOrder(rows[0]) });
  } catch (error) {
    console.error("Falha ao criar pedido PIX:", error.message);
    return res.status(503).json({ erro: "Não foi possível criar o pedido. Verifique se a estrutura SQL de pagamentos foi instalada no Supabase." });
  }
});

router.post("/orders/:id/proof", requireUser, async (req, res) => {
  const reference = String((req.body || {}).reference || "").trim().slice(0, 180);
  if (reference.length < 4) return res.status(400).json({ erro: "Informe o identificador da transação ou uma referência legível do comprovante." });
  try {
    const rows = await db("lopes_payment_orders?id=eq." + encodeURIComponent(req.params.id) + "&user_id=eq." + encodeURIComponent(req.user.id) + "&status=eq.pending&select=id", {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ proof_reference: reference, status: "under_review", submitted_at: new Date().toISOString() })
    });
    if (!rows || rows.length !== 1) return res.status(404).json({ erro: "Pedido não encontrado, já enviado para análise ou não pertence à sua conta." });
    return res.json({ mensagem: "Referência recebida. Seu pedido está aguardando conferência manual do Administrador Master." });
  } catch (error) {
    console.error("Falha ao enviar referência PIX:", error.message);
    return res.status(503).json({ erro: "Não foi possível enviar a referência. Confira a configuração do banco." });
  }
});

router.get("/orders/me", requireUser, async (req, res) => {
  try {
    const rows = await db("lopes_payment_orders?user_id=eq." + encodeURIComponent(req.user.id) + "&select=id,user_email,amount_cents,status,created_at,proof_reference,reviewed_at,admin_note&order=created_at.desc&limit=10");
    return res.json({ pedidos: (rows || []).map(safeOrder) });
  } catch (error) {
    console.error("Falha ao consultar pedidos PIX:", error.message);
    return res.status(503).json({ erro: "Não foi possível consultar seus pedidos." });
  }
});

router.get("/admin/orders", requireUser, async (req, res) => {
  if (!isMaster(req.user)) return res.status(403).json({ erro: "Somente o Administrador Master pode consultar pagamentos." });
  try {
    const rows = await db("lopes_payment_orders?select=id,user_id,user_email,amount_cents,status,created_at,proof_reference,reviewed_at,admin_note&order=created_at.desc&limit=100");
    return res.json({ pedidos: (rows || []).map(safeOrder) });
  } catch (error) {
    console.error("Falha ao listar pedidos PIX:", error.message);
    return res.status(503).json({ erro: "Não foi possível listar pedidos. Verifique se a estrutura SQL foi instalada." });
  }
});

router.post("/admin/orders/:id/decision", requireUser, async (req, res) => {
  if (!isMaster(req.user)) return res.status(403).json({ erro: "Somente o Administrador Master pode aprovar pagamentos." });
  const decision = String((req.body || {}).decision || "");
  const note = String((req.body || {}).note || "").trim().slice(0, 300);
  if (!["approved", "rejected"].includes(decision)) return res.status(400).json({ erro: "Decisão inválida." });
  try {
    const current = await db("lopes_payment_orders?id=eq." + encodeURIComponent(req.params.id) + "&select=id,user_id,user_email,amount_cents,status");
    const order = current && current[0];
    if (!order || !["under_review", "pending"].includes(order.status)) return res.status(409).json({ erro: "Pedido não existe ou já foi analisado." });
    const now = new Date().toISOString();
    const updated = await db("lopes_payment_orders?id=eq." + encodeURIComponent(order.id) + "&status=in.(pending,under_review)&select=id", {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ status: decision, reviewed_at: now, reviewed_by: req.user.id, admin_note: note || null })
    });
    if (!updated || updated.length !== 1) return res.status(409).json({ erro: "O pedido foi alterado por outra operação. Atualize a lista." });
    if (decision === "approved") {
      await db("lopes_user_entitlements?on_conflict=user_id,plan", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify([{ user_id: order.user_id, user_email: order.user_email, plan: "pro", active: true, source_order_id: order.id, updated_at: now }])
      });
    }
    return res.json({ mensagem: decision === "approved" ? "Pagamento marcado como conferido e Plano Pro liberado no cadastro." : "Pedido rejeitado; nenhum acesso Pro foi liberado." });
  } catch (error) {
    console.error("Falha ao decidir pedido PIX:", error.message);
    return res.status(503).json({ erro: "Não foi possível concluir a análise. Verifique as tabelas e permissões do Supabase." });
  }
});

router.get("/entitlement", requireUser, async (req, res) => {
  try {
    const rows = await db("lopes_user_entitlements?user_id=eq." + encodeURIComponent(req.user.id) + "&plan=eq.pro&active=eq.true&select=plan,active,updated_at&limit=1");
    return res.json({ pro_active: Boolean(rows && rows.length), plan: rows && rows.length ? "pro" : "social" });
  } catch (error) {
    console.error("Falha ao consultar plano:", error.message);
    return res.status(503).json({ erro: "Não foi possível validar o plano no servidor." });
  }
});

module.exports = router;
