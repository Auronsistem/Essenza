const webpush = require("web-push");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const expected = process.env.SCENTIA_PUSH_SECRET;
  const auth = req.headers.authorization || "";
  if (!expected || auth !== "Bearer " + expected) return res.status(401).json({ error: "Unauthorized" });

  const { subscription, title, body, url } = req.body || {};
  if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
    return res.status(400).json({ error: "Invalid subscription" });
  }

  try {
    webpush.setVapidDetails(
      process.env.SCENTIA_VAPID_SUBJECT,
      process.env.SCENTIA_VAPID_PUBLIC_KEY,
      process.env.SCENTIA_VAPID_PRIVATE_KEY
    );
    await webpush.sendNotification(subscription, JSON.stringify({
      title: String(title || "SCENTIA"),
      body: String(body || "Tienes una actualización."),
      url: String(url || "/")
    }));
    return res.status(202).json({ ok: true });
  } catch (error) {
    const status = Number(error.statusCode) || 500;
    return res.status(status === 404 || status === 410 ? 410 : 502).json({ error: "Push delivery failed" });
  }
};