"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useMarketplace } from "../context/MarketplaceContext";
import { fallbackProductImage, fmt, getProductId } from "../data/constants";

export default function MarketplaceModals() {
  const {
    products,
    orders,
    cart,
    cartTotals,
    wishlist,
    compareList,
    user,
    detailProduct,
    setDetailProduct,
    checkoutOpen,
    setCheckoutOpen,
    ordersModalOpen,
    setOrdersModalOpen,
    wishlistModalOpen,
    setWishlistModalOpen,
    compareModalOpen,
    setCompareModalOpen,
    getVendor,
    findProductById,
    addToCart,
    placeMultiVendorOrder,
    showToast,
    toasts,
  } = useMarketplace();

  const [selectedVariant, setSelectedVariant] = useState("Standard");
  const [chkName, setChkName] = useState("Alex Morgan");
  const [chkPhone, setChkPhone] = useState("+1 (555) 234-8910");
  const [chkAddress, setChkAddress] = useState(
    "742 Evergreen Terrace, Suite 4B, San Francisco, CA"
  );
  const [chkPayment, setChkPayment] = useState("Stripe Card");
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [confirmedMasterId, setConfirmedMasterId] = useState("");

  useEffect(() => {
    if (detailProduct) {
      setSelectedVariant(detailProduct.variants?.[0] || "Standard");
    }
  }, [detailProduct]);

  useEffect(() => {
    if (user) {
      setChkName(user.name || "Alex Morgan");
      if (user.phone) setChkPhone(user.phone);
      if (user.savedAddress?.street) {
        setChkAddress(
          `${user.savedAddress.street}, ${user.savedAddress.city}, ${user.savedAddress.state}`
        );
      }
    }
  }, [user]);

  useEffect(() => {
    if (checkoutOpen) setConfirmedMasterId("");
  }, [checkoutOpen]);

  // Group cart items by vendor for split preview
  const vendorSplitGroups = {};
  cart.forEach((c) => {
    const p = findProductById(c.productId);
    if (!p) return;
    const vid = p.vendorId || "v1";
    if (!vendorSplitGroups[vid]) vendorSplitGroups[vid] = [];
    vendorSplitGroups[vid].push(`${c.qty}x ${p.name}`);
  });

  const handleCheckoutSubmit = async (e) => {
    e.preventDefault();
    setSubmittingOrder(true);
    try {
      const created = await placeMultiVendorOrder({
        customer: chkName,
        phone: chkPhone,
        address: chkAddress,
        payment: chkPayment,
      });
      setConfirmedMasterId(created.masterId);
    } catch (err) {
      showToast(err.message || "Checkout failed", "warn");
    } finally {
      setSubmittingOrder(false);
    }
  };

  const wishlistItems = products.filter((p) => wishlist.includes(getProductId(p)));
  const compareItems = products.filter((p) => compareList.includes(getProductId(p)));

  return (
    <>
      {/* 1. Product Detail Modal */}
      {detailProduct && (
        <div
          onClick={() => setDetailProduct(null)}
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 relative"
          >
            <button
              type="button"
              onClick={() => setDetailProduct(null)}
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-slate-900/80 text-white flex items-center justify-center text-sm font-bold hover:bg-brand-500 transition-colors"
            >
              ✕
            </button>
            <div className="grid grid-cols-1 md:grid-cols-2">
              <div className="bg-slate-100 dark:bg-slate-800 overflow-hidden group">
                <img
                  src={detailProduct.image || fallbackProductImage(detailProduct.name)}
                  alt={detailProduct.name}
                  onError={(e) => {
                    e.currentTarget.src = fallbackProductImage(detailProduct.name);
                  }}
                  className="w-full h-full max-h-96 object-cover group-hover:scale-125 transition-transform duration-500 cursor-zoom-in"
                />
              </div>
              <div className="p-6 sm:p-8 space-y-4">
                <div className="flex items-center gap-2 text-xs">
                  <span className="px-2 py-0.5 rounded bg-brand-100 text-brand-600 font-extrabold">
                    {detailProduct.category}
                  </span>
                  <span className="text-slate-400">
                    Sold by <strong>{getVendor(detailProduct.vendorId).name}</strong>
                  </span>
                </div>
                <h2 className="text-xl font-black">{detailProduct.name}</h2>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-brand-500">
                    {fmt(detailProduct.price)}
                  </span>
                  {(detailProduct.comparePrice || detailProduct.compareAtPrice) >
                    detailProduct.price && (
                    <span className="text-sm text-slate-400 line-through">
                      {fmt(detailProduct.comparePrice || detailProduct.compareAtPrice)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {detailProduct.desc || detailProduct.description}
                </p>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1.5">
                    Select Variant
                  </label>
                  <select
                    value={selectedVariant}
                    onChange={(e) => setSelectedVariant(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                  >
                    {(detailProduct.variants?.length
                      ? detailProduct.variants
                      : ["Standard"]
                    ).map((vr) => (
                      <option key={vr} value={vr}>
                        {vr}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="text-xs text-slate-500">
                  Stock: <strong className="text-emerald-600">{detailProduct.stock} available</strong>{" "}
                  &bull; Rating:{" "}
                  <strong>
                    ★ {detailProduct.rating} ({detailProduct.reviewsCount || detailProduct.numReviews || 0}{" "}
                    reviews)
                  </strong>
                </div>
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={detailProduct.stock <= 0}
                    onClick={() => {
                      addToCart(detailProduct, selectedVariant);
                      setDetailProduct(null);
                    }}
                    className="w-full py-3.5 rounded-2xl bg-brand-500 hover:bg-brand-600 disabled:opacity-40 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg"
                  >
                    {detailProduct.stock <= 0 ? "Out of Stock" : "Add Selected Variant to Cart"}
                  </button>
                  <Link
                    href={`/product/${detailProduct.slug}`}
                    onClick={() => setDetailProduct(null)}
                    className="block w-full py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-center text-xs font-bold hover:text-brand-500"
                  >
                    Open Full Product Page &amp; Reviews →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Multi-Vendor Split Checkout Modal */}
      {checkoutOpen && (
        <div
          onClick={() => setCheckoutOpen(false)}
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 dark:border-slate-800 relative max-h-[90vh] overflow-y-auto"
          >
            <button
              type="button"
              onClick={() => setCheckoutOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-bold"
            >
              ✕
            </button>

            {!confirmedMasterId ? (
              <div>
                <span className="px-2.5 py-0.5 rounded-lg bg-brand-100 text-brand-600 text-[10px] font-black uppercase">
                  Multi-Vendor Split Checkout
                </span>
                <h2 className="text-xl font-black mt-1">Complete Your Order</h2>
                <p className="text-xs text-slate-500 mb-4">
                  Items from different stores are automatically split into tracked vendor shipments.
                </p>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs space-y-1 mb-4">
                  <p className="font-extrabold text-slate-700 dark:text-slate-200 mb-1">
                    Order Split Preview ({Object.keys(vendorSplitGroups).length} Vendor Shipment
                    {Object.keys(vendorSplitGroups).length > 1 ? "s" : ""}):
                  </p>
                  {Object.entries(vendorSplitGroups).map(([vid, items]) => (
                    <div key={vid}>
                      &bull; <strong>{getVendor(vid).name}:</strong> {items.join(", ")}
                    </div>
                  ))}
                </div>

                <form onSubmit={handleCheckoutSubmit} className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-500 uppercase mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={chkName}
                        onChange={(e) => setChkName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-500 uppercase mb-1">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        required
                        value={chkPhone}
                        onChange={(e) => setChkPhone(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-500 uppercase mb-1">
                      Shipping Address
                    </label>
                    <input
                      type="text"
                      required
                      value={chkAddress}
                      onChange={(e) => setChkAddress(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-500 uppercase mb-1.5">
                      Payment Method
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50/40 dark:has-[:checked]:bg-brand-950/30 font-bold">
                        <input
                          type="radio"
                          name="chkPayment"
                          value="Stripe Card"
                          checked={chkPayment === "Stripe Card"}
                          onChange={(e) => setChkPayment(e.target.value)}
                          className="accent-brand-500"
                        />
                        <span>💳 Stripe Card</span>
                      </label>
                      <label className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50/40 dark:has-[:checked]:bg-brand-950/30 font-bold">
                        <input
                          type="radio"
                          name="chkPayment"
                          value="Cash on Delivery"
                          checked={chkPayment === "Cash on Delivery"}
                          onChange={(e) => setChkPayment(e.target.value)}
                          className="accent-brand-500"
                        />
                        <span>💵 Cash on Delivery</span>
                      </label>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-500">Total Payable:</span>
                    <span className="text-xl font-black text-brand-500">
                      {fmt(cartTotals.grandTotal)}
                    </span>
                  </div>
                  <button
                    type="submit"
                    disabled={submittingOrder}
                    className="w-full py-3.5 rounded-2xl bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white font-extrabold uppercase tracking-wider shadow-lg"
                  >
                    {submittingOrder ? "Processing Order..." : "Place Multi-Vendor Order"}
                  </button>
                </form>
              </div>
            ) : (
              <div className="text-center py-6 space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-3xl mx-auto font-black">
                  ✓
                </div>
                <h3 className="text-2xl font-black">Order Confirmed!</h3>
                <p className="text-xs text-slate-500">
                  Master Order ID:{" "}
                  <strong className="text-brand-500">{confirmedMasterId}</strong>. Vendor sub-orders
                  have been dispatched to each seller&apos;s dashboard.
                </p>
                <div className="flex justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutOpen(false);
                      setOrdersModalOpen(true);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-brand-500 text-white text-xs font-bold"
                  >
                    Track Sub-Orders
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheckoutOpen(false)}
                    className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. Customer Orders & Live Sub-Order Tracking Modal */}
      {ordersModalOpen && (
        <div
          onClick={() => setOrdersModalOpen(false)}
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 relative max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-black">My Orders &amp; Live Vendor Tracking</h2>
              <button
                type="button"
                onClick={() => setOrdersModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              {orders.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">
                  No orders placed yet. Try adding items from multiple vendors and checking out!
                </p>
              ) : (
                orders.map((mo) => (
                  <div
                    key={mo.masterId}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
                      <div>
                        <span className="font-black text-brand-500">{mo.masterId}</span> &bull;{" "}
                        <span>{new Date(mo.createdAt || Date.now()).toLocaleDateString()}</span>
                      </div>
                      <span className="font-black">
                        {fmt(mo.grandTotal)} ({mo.payment})
                      </span>
                    </div>
                    {(mo.subOrders || []).map((s) => (
                      <div
                        key={s.subId}
                        className="flex items-center justify-between bg-white dark:bg-slate-900 p-2.5 rounded-xl"
                      >
                        <div>
                          <p className="font-extrabold">
                            {s.vendorName || getVendor(s.vendorId).name}{" "}
                            <span className="text-slate-400 font-normal">({s.subId})</span>
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {(s.itemSummaries || []).join(", ")}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 font-extrabold text-[10px]">
                          {s.status}
                        </span>
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. Wishlist Modal */}
      {wishlistModalOpen && (
        <div
          onClick={() => setWishlistModalOpen(false)}
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 relative max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-black">Saved Wishlist Items</h2>
              <button
                type="button"
                onClick={() => setWishlistModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-bold"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3">
              {wishlistItems.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">Your wishlist is empty.</p>
              ) : (
                wishlistItems.map((p) => (
                  <div
                    key={getProductId(p)}
                    className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={p.image || fallbackProductImage(p.name)}
                        alt={p.name}
                        onError={(e) => {
                          e.currentTarget.src = fallbackProductImage(p.name);
                        }}
                        className="w-12 h-12 rounded-xl object-cover"
                      />
                      <div>
                        <p className="font-extrabold">{p.name}</p>
                        <p className="text-brand-500 font-black">{fmt(p.price)}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        addToCart(p);
                        setWishlistModalOpen(false);
                      }}
                      className="px-3 py-2 rounded-xl bg-brand-500 text-white font-bold"
                    >
                      Add to Cart
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. Product Compare Modal */}
      {compareModalOpen && (
        <div
          onClick={() => setCompareModalOpen(false)}
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 relative max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-black">Side-by-Side Product Comparison</h2>
              <button
                type="button"
                onClick={() => setCompareModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-bold"
              >
                ✕
              </button>
            </div>
            <div className="overflow-x-auto">
              {compareItems.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  Select up to 3 products using the ⇄ button to compare.
                </p>
              ) : (
                <table className="w-full text-left text-xs border-collapse">
                  <tbody>
                    <tr>
                      <th className="p-2 border-b border-slate-200 dark:border-slate-800">Product</th>
                      {compareItems.map((p) => (
                        <td
                          key={getProductId(p)}
                          className="p-2 border-b border-slate-200 dark:border-slate-800 font-extrabold"
                        >
                          {p.name}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th className="p-2 border-b border-slate-200 dark:border-slate-800">Price</th>
                      {compareItems.map((p) => (
                        <td
                          key={getProductId(p)}
                          className="p-2 border-b border-slate-200 dark:border-slate-800 font-black text-brand-500"
                        >
                          {fmt(p.price)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th className="p-2 border-b border-slate-200 dark:border-slate-800">Brand</th>
                      {compareItems.map((p) => (
                        <td
                          key={getProductId(p)}
                          className="p-2 border-b border-slate-200 dark:border-slate-800"
                        >
                          {p.brand}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th className="p-2 border-b border-slate-200 dark:border-slate-800">Vendor</th>
                      {compareItems.map((p) => (
                        <td
                          key={getProductId(p)}
                          className="p-2 border-b border-slate-200 dark:border-slate-800"
                        >
                          {getVendor(p.vendorId).name}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th className="p-2">Rating</th>
                      {compareItems.map((p) => (
                        <td
                          key={getProductId(p)}
                          className="p-2 text-amber-500 font-bold"
                        >
                          ★ {p.rating} ({p.reviewsCount || p.numReviews || 0})
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification Container */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`${
              t.type === "warn" ? "bg-amber-600" : "bg-slate-900 dark:bg-brand-500"
            } text-white px-4 py-3 rounded-2xl shadow-xl text-xs font-extrabold transition-all`}
          >
            {t.msg}
          </div>
        ))}
      </div>
    </>
  );
}
