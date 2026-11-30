// Edit this list to add, remove or update products. No database or backend is required.
const WHATSAPP_NUMBER = "233247559387"; // Luxebyicce primary WhatsApp number (international format, no +)
const products = [
  { id: 1, name: "Signature handbag", category: "bags", price: "GH₵450", symbol: "👜", description: "A stylish finishing touch for your look." },
  { id: 2, name: "Everyday handbag", category: "bags", price: "Ask for price", symbol: "👝", description: "An easy-to-style everyday favourite." },
  { id: 3, name: "Ladies' shoes", category: "shoes", price: "Ask for price", symbol: "👠", description: "Step out with confidence and style." },
  { id: 4, name: "Ladies' slippers", category: "slippers", price: "Ask for price", symbol: "🩴", description: "Comfort meets effortless style." },
  { id: 5, name: "Fashion accessories", category: "more", price: "Ask for price", symbol: "✨", description: "The little details complete the look." },
  { id: 6, name: "New arrivals", category: "more", price: "Ask for price", symbol: "💝", description: "Message us to see what's available." }
];

const grid = document.getElementById("productGrid");
const toast = document.getElementById("toast");

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2300);
}
function whatsappOrder(product) {
  const message = `Hello Luxebyicce! I saw the ${product.name} on your promotional page and would like to place an order. Please confirm availability, final price and delivery options.`;
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
}
function renderProducts(category = "all") {
  const visible = products.filter(p => category === "all" || p.category === category);
  grid.innerHTML = visible.map(p => `
    <article class="product-card">
      <div class="product-visual ${p.category}">
        <span class="visual-shape" aria-hidden="true">${p.symbol}</span>
        <span class="visual-caption">LUXEBYICCE · STYLE EDIT</span>
      </div>
      <div class="product-info">
        <small>${p.category}</small>
        <h3>${p.name}</h3>
        <div class="product-bottom">
          <span class="price">${p.price}</span>
          <button class="order-button" data-order="${p.id}">Order on WhatsApp ↗</button>
        </div>
      </div>
    </article>`).join("");
  grid.querySelectorAll("[data-order]").forEach(button => {
    button.addEventListener("click", () => whatsappOrder(products.find(p => p.id === Number(button.dataset.order))));
  });
}
document.querySelectorAll(".filter").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach(b => b.classList.remove("active"));
    button.classList.add("active");
    renderProducts(button.dataset.filter);
  });
});
async function sharePage() {
  const shareData = {
    title: "Luxebyicce | Elegance. Style. Quality.",
    text: "Discover stylish bags, shoes, ladies’ slippers and more at Luxebyicce. Your style deserves a touch of luxury.",
    url: window.location.href
  };
  if (navigator.share) {
    try { await navigator.share(shareData); }
    catch (error) { if (error.name !== "AbortError") showToast("Unable to open sharing options."); }
  } else {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Store link copied. Share it on WhatsApp!");
    } catch {
      showToast("Copy this page link from your browser to share it.");
    }
  }
}
["shareTop", "shareMain", "shareFooter"].forEach(id => document.getElementById(id).addEventListener("click", sharePage));
document.getElementById("year").textContent = new Date().getFullYear();
renderProducts();
