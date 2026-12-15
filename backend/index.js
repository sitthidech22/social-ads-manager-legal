
const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const TOKEN = process.env.META_ACCESS_TOKEN;
const API_VERSION = "v27.0";

const ACCOUNTS = [
  {
    id: process.env.META_AD_ACCOUNT_1,
    name: "Social Ads Manager V5 - Meta"
  },
  {
    id: process.env.META_AD_ACCOUNT_2,
    name: "คน ไกลบ้าน"
  }
];

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "Social Ads Manager",
    apiConfigured: Boolean(TOKEN)
  });
});

app.get("/api/accounts", (req, res) => {
  res.json({
    accounts: ACCOUNTS.map((a, i) => ({
      index: i + 1,
      name: a.name,
      configured: Boolean(a.id)
    }))
  });
});

app.get("/api/insights", async (req, res) => {
  try {
    if (!TOKEN) {
      return res.status(500).json({
        error: "META_ACCESS_TOKEN not configured"
      });
    }

    const index = Number(req.query.account || 1);
    const account = ACCOUNTS[index - 1];

    if (![1, 2].includes(index) || !account?.id) {
      return res.status(400).json({
        error: "Invalid account"
      });
    }

    const allowedDates = ["last_7d", "last_30d"];
    const datePreset = allowedDates.includes(req.query.date_preset)
      ? req.query.date_preset
      : "last_7d";

    const fields = [
      "account_name",
      "campaign_name",
      "impressions",
      "reach",
      "clicks",
      "spend",
      "cpc",
      "cpm",
      "ctr"
    ].join(",");

    const params = new URLSearchParams({
      level: "campaign",
      date_preset: datePreset,
      fields,
      access_token: TOKEN
    });

    const url =
      `https://graph.facebook.com/${API_VERSION}/${account.id}/insights?${params}`;

    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: "Meta API error",
        details: data.error?.message || "Unknown error"
      });
    }

    res.json({
      account: account.name,
      date_preset: datePreset,
      data: data.data || []
    });

  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`Social Ads Manager running on port ${PORT}`);
});
