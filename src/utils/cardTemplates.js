// Invitation card designs. The frontend has matching styles in
// src/components/invitationCard.js; keep the keys in sync.
// Colors here are used for the invite email, which can't load the site's CSS.
exports.CARD_TEMPLATES = {
  floral: {
    label: "Floral",
    background: "#fdf2f4",
    card: "#ffffff",
    accent: "#c94a63",
    ink: "#3a3335",
    muted: "#8b6f75",
    font: "Georgia, 'Times New Roman', serif",
    ornament: "🌸 ✿ 🌸",
  },
  classic: {
    label: "Classic Gold",
    background: "#f5efe1",
    card: "#fffdf7",
    accent: "#a8842f",
    ink: "#2f2a24",
    muted: "#7d7260",
    font: "Georgia, 'Times New Roman', serif",
    ornament: "❦",
  },
  minimal: {
    label: "Minimal",
    background: "#f4f4f4",
    card: "#ffffff",
    accent: "#222222",
    ink: "#222222",
    muted: "#777777",
    font: "'Helvetica Neue', Arial, sans-serif",
    ornament: "—",
  },
  royal: {
    label: "Royal",
    background: "#2a1636",
    card: "#3b1f4a",
    accent: "#e2c275",
    ink: "#fbf3e4",
    muted: "#cdb9d6",
    font: "Georgia, 'Times New Roman', serif",
    ornament: "✦ ✧ ✦",
  },
};

exports.getTemplate = (key) => exports.CARD_TEMPLATES[key] || exports.CARD_TEMPLATES.floral;
