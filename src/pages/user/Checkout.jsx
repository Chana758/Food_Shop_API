import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaCreditCard, FaMoneyBillWave, FaArrowLeft,
  FaTimes, FaCheckCircle, FaSpinner, FaExclamationTriangle,
} from 'react-icons/fa';
import { MdOutlineReceiptLong } from 'react-icons/md';
import { QRCodeSVG } from 'qrcode.react';
import axiosInstance from '../../api/axios';
import { generateDynamicKHQR } from '../../utils/khqr';
import { MERCHANT_NAME, IS_DEMO_KHQR } from '../../config/khqrConfig';
import { productService } from '../../service/productService';
import { getFinalPrice } from '../../utils/priceUtils';
import { FALLBACK_IMG, getImageUrl } from '../../utils/imageUrl';
import BankBadges from '../../components/payment/BankBadges';
import usePricing from '../../hooks/usePricing';
import { useTranslation } from 'react-i18next';

const POLL_INTERVAL_MS    = 4000; // poll every 4s
const KHQR_EXPIRY_SECONDS = 180;  // QR lifetime

const Checkout = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { delivery_fee: DELIVERY_FEE, free_delivery_threshold: FREE_THRESHOLD } = usePricing();

  const [cartItems, setCartItems]         = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [formData, setFormData]           = useState({
    fullName: '', phone: '', address: '',
    city: 'Phnom Penh', notes: '', paymentMethod: 'cash',
  });

  const [errors, setErrors]                 = useState({});
  const [orderError, setOrderError]         = useState(null);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [isSubmitting, setIsSubmitting]     = useState(false);

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [timeLeft, setTimeLeft]                 = useState(KHQR_EXPIRY_SECONDS);
  const [khqrPayload, setKhqrPayload]           = useState(null);
  const [khqrError, setKhqrError]               = useState(false);
  const [khqrErrorMsg, setKhqrErrorMsg]         = useState(null);
  const [generatingQr, setGeneratingQr]         = useState(false);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [confirmedOrder, setConfirmedOrder]     = useState(null);

  const isPollingRef = useRef(false); // prevent overlapping polls

  // Totals
  const subtotal = cartItems.reduce((t, i) => t + i.price * i.quantity, 0);
  const delivery = subtotal > 0 ? (subtotal >= FREE_THRESHOLD ? 0 : DELIVERY_FEE) : 0;
  const total    = subtotal + delivery;

  // Order payload shared by cash and KHQR
  const buildOrderPayload = useCallback(() => ({
    order_type:       'delivery',
    customer_name:    formData.fullName,
    customer_phone:   formData.phone,
    delivery_address: `${formData.address}, ${formData.city}`,
    notes:            formData.notes,
    items: cartItems.map(i => ({
      product_id: i.id,
      quantity:   i.quantity,
      note:       '',
    })),
  }), [formData, cartItems]);

  // Load user + cart, auto-fill profile
  useEffect(() => {
    const storedUser =
      sessionStorage.getItem('currentUser') ||
      localStorage.getItem('currentUser') ||
      localStorage.getItem('user');
    if (!storedUser) { navigate('/login'); return; }

    try {
      const user = JSON.parse(storedUser);
      setFormData(prev => ({
        ...prev,
        fullName: user.name || user.full_name || user.fullName || user.username || prev.fullName,
        phone:    user.phone || user.phone_number || user.phoneNumber || prev.phone,
        address:  user.address || prev.address,
        city:     user.city || prev.city || 'Phnom Penh',
      }));
    } catch (err) {
      console.error('Error auto-filling user profile:', err);
    }

    const storedCart     = localStorage.getItem('cart');
    const storedSelected = localStorage.getItem('selectedItems');
    if (!storedCart) { navigate('/cart'); return; }

    const cart     = JSON.parse(storedCart);
    const selected = storedSelected ? JSON.parse(storedSelected) : [];
    const items    = cart.filter(i => selected.includes(`${i.id}-${i.type}`));

    if (items.length === 0) { navigate('/cart'); return; }
    setCartItems(items);
    setSelectedItems(selected);
  }, [navigate]);

  // QR countdown, marks expired at 0
  useEffect(() => {
    if (!showPaymentModal || paymentConfirmed) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          setKhqrError(true);
          setKhqrErrorMsg(t('checkout.qrExpired'));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [showPaymentModal, paymentConfirmed, t]);

  // Poll /orders/khqr, order is created only after payment is confirmed
  useEffect(() => {
    if (!showPaymentModal || !khqrPayload || paymentConfirmed || khqrError) return;

    const poll = async () => {
      if (isPollingRef.current) return;
      isPollingRef.current = true;
      try {
        const res = await axiosInstance.post('/orders/khqr', {
          ...buildOrderPayload(),
          transaction_ref: khqrPayload.md5,
        });

        if (res.data?.paid) {
          setPaymentConfirmed(true);
          setConfirmedOrder(res.data.data);
        }
      } catch (err) {
        console.error('KHQR poll error:', err.response ?? err);
      } finally {
        isPollingRef.current = false;
      }
    };

    poll();
    const interval = setInterval(poll, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [showPaymentModal, khqrPayload, paymentConfirmed, khqrError, buildOrderPayload]);

  // Redirect shortly after payment is confirmed
  useEffect(() => {
    if (!paymentConfirmed || !confirmedOrder) return;
    const timer = setTimeout(() => clearCartAndRedirect(confirmedOrder), 1200);
    return () => clearTimeout(timer);
  }, [paymentConfirmed, confirmedOrder]); // eslint-disable-line

  // Remove ordered items from cart, then go to success page
  const clearCartAndRedirect = (order) => {
    const currentCart = JSON.parse(localStorage.getItem('cart') || '[]');
    localStorage.setItem(
      'cart',
      JSON.stringify(currentCart.filter(i => !selectedItems.includes(`${i.id}-${i.type}`)))
    );
    localStorage.removeItem('selectedItems');
    window.dispatchEvent(new Event('cartUpdated'));
    setShowPaymentModal(false);
    navigate('/order-success', {
      state: {
        order: {
          id: order.id, items: cartItems, customerInfo: formData,
          subtotal, delivery, total: Number(order.total_amount ?? total), date: new Date().toISOString(),
        },
      },
    });
  };

  // Show error modal
  const showError = (msg, title = t('checkout.orderFailed')) => {
    setOrderError({ msg, title });
    setShowErrorModal(true);
  };

  // Close QR modal, nothing to cancel on the server
  const handleCloseModal = () => {
    setShowPaymentModal(false);
    setKhqrPayload(null);
    setKhqrError(false);
    setKhqrErrorMsg(null);
  };

  // Generate QR on the client only
  const openPaymentModal = useCallback(() => {
    setGeneratingQr(true);
    setKhqrError(false);
    setKhqrErrorMsg(null);
    setPaymentConfirmed(false);
    setConfirmedOrder(null);
    setTimeLeft(KHQR_EXPIRY_SECONDS);
    setShowPaymentModal(true);

    const result = generateDynamicKHQR({ amount: total, billNumber: `KF-${Date.now()}` });
    if (!result) {
      setKhqrError(true);
      setKhqrErrorMsg(t('checkout.qrFailed'));
      setGeneratingQr(false);
      return;
    }
    setKhqrPayload(result);
    setGeneratingQr(false);
  }, [total, t]);

  const handleRetryKhqr = () => openPaymentModal(); // new QR

  // Cash order: create order, then a cash payment
  const executeCashOrder = async () => {
    setIsSubmitting(true);
    try {
      const orderRes = await axiosInstance.post('/orders', buildOrderPayload());
      const order    = orderRes.data.data;

      await axiosInstance.post('/payments', {
        order_id: order.id,
        method:   'cash',
      });

      clearCartAndRedirect(order);
    } catch (err) {
      // The API answers in English; show the customer a message in their language
      const apiMessage = err.response?.data?.message || '';
      const outOfStock = apiMessage.match(/^Insufficient stock for: (.+?)\.?$/);
      if (outOfStock) showError(t('checkout.outOfStock', { name: outOfStock[1] }));
      else if (!err.response) showError(t('error.network'));
      else showError(t('checkout.orderFailedMsg'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Form validation
  const validateForm = () => {
    const e = {};
    if (!formData.fullName.trim())  e.fullName = t('checkout.errName');
    if (!formData.phone.trim())     e.phone    = t('checkout.errPhone');
    else if (!/^[0-9]{9,10}$/.test(formData.phone.replace(/\s/g, '')))
                                    e.phone    = t('checkout.errPhoneInvalid');
    if (!formData.address.trim())   e.address  = t('checkout.errAddress');
    if (!formData.city.trim())      e.city     = t('checkout.errCity');
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // The cart keeps the price from when the item was added. Ask the server for today's price,
  // so the customer (and the KHQR amount) never differs from the order.
  const refreshCart = async () => {
    const fresh = await Promise.all(cartItems.map(async (item) => {
      try {
        const { data: p } = await productService.getById(item.id);
        return { ...item, name: p.name, image: p.image, stock: p.stock_quantity, price: getFinalPrice(p.price, p.discount_price, p.discount_expires_at) };
      } catch (err) {
        if (err.response?.status === 404) return { ...item, stock: 0 }; // no longer sold
        throw err;
      }
    }));

    const missing = fresh.find(i => i.stock < i.quantity);
    if (missing) { showError(t('checkout.outOfStock', { name: missing.name })); return false; }

    const changed = fresh.some((item, n) => Number(item.price) !== Number(cartItems[n].price));
    setCartItems(fresh);
    if (changed) {
      const cart = JSON.parse(localStorage.getItem('cart') || '[]');
      localStorage.setItem('cart', JSON.stringify(cart.map(c => ({ ...c, price: fresh.find(f => f.id === c.id && f.type === c.type)?.price ?? c.price }))));
      showError(t('checkout.priceChanged'), t('checkout.priceChangedTitle'));
    }
    return !changed; // a new total: let the customer look at it first
  };

  // Place order: KHQR opens the modal, cash submits directly
  const handlePlaceOrder = async () => {
    if (isSubmitting || !validateForm()) return;
    setIsSubmitting(true);
    try {
      if (!(await refreshCart())) return;
    } catch {
      showError(t('error.network'));
      return;
    } finally {
      setIsSubmitting(false);
    }
    if (formData.paymentMethod === 'khqr') {
      openPaymentModal();
    } else {
      executeCashOrder();
    }
  };

  // Update field and clear its error
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  // mm:ss
  const formatTime = (s) =>
    `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  const qrStringValue = khqrPayload?.qr || '';

  return (
    <div className="w-full min-h-screen bg-[#FDFDFD] pt-20 pb-20 px-6 md:px-14">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="mb-12 border-b border-gray-100 pb-10">
          <button
            onClick={() => navigate('/cart')}
            className="flex items-center gap-2 text-[#2D4A22] font-black text-[10px] uppercase tracking-[0.3em] hover:text-[#F58220] transition-colors mb-6 group"
          >
            <FaArrowLeft className="group-hover:-translate-x-1 transition-transform" />
            {t('checkout.backToCart')}
          </button>
          <h1 className="text-4xl font-black text-[#2D4A22] uppercase tracking-tighter">
            {t('checkout.titleA')} <span className="text-[#F58220]">{t('checkout.titleB')}</span>
          </h1>
        </div>

        <div className="grid lg:grid-cols-12 gap-16">

          {/* Left: form */}
          <div className="lg:col-span-7 space-y-12">
            <section>
              <h2 className="text-[11px] font-black text-[#2D4A22] uppercase tracking-[0.3em] mb-8 flex items-center gap-3">
                <span className="w-8 h-[1px] bg-[#F58220]" /> 01. {t('checkout.deliveryInfo')}
              </h2>
              <div className="grid md:grid-cols-2 gap-x-8 gap-y-6">

                <div className="md:col-span-2">
                  <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2 block">{t('checkout.fullName')} *</label>
                  <input
                    type="text" name="fullName" value={formData.fullName}
                    onChange={handleInputChange} placeholder={t('auth.namePlaceholder')}
                    className={`w-full py-3 bg-transparent border-b-2 outline-none text-sm font-bold text-[#2D4A22] transition-colors
                      ${errors.fullName ? 'border-red-400' : 'border-gray-100 focus:border-[#2D4A22]'}`}
                  />
                  {errors.fullName && <p className="text-red-400 text-[9px] font-bold mt-1 uppercase italic">{errors.fullName}</p>}
                </div>

                <div>
                  <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2 block">{t('checkout.phoneNumber')} *</label>
                  <input
                    type="tel" name="phone" value={formData.phone}
                    onChange={handleInputChange} placeholder="012345678"
                    className={`w-full py-3 bg-transparent border-b-2 outline-none text-sm font-bold text-[#2D4A22] transition-colors
                      ${errors.phone ? 'border-red-400' : 'border-gray-100 focus:border-[#2D4A22]'}`}
                  />
                  {errors.phone && <p className="text-red-400 text-[9px] font-bold mt-1 uppercase italic">{errors.phone}</p>}
                </div>

                <div>
                  <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2 block">{t('checkout.city')} *</label>
                  <input
                    type="text" name="city" value={formData.city}
                    onChange={handleInputChange} placeholder={t('checkout.cityPlaceholder')}
                    className={`w-full py-3 bg-transparent border-b-2 outline-none text-sm font-bold text-[#2D4A22] transition-colors
                      ${errors.city ? 'border-red-400' : 'border-gray-100 focus:border-[#2D4A22]'}`}
                  />
                  {errors.city && <p className="text-red-400 text-[9px] font-bold mt-1 uppercase italic">{errors.city}</p>}
                </div>

                <div className="md:col-span-2">
                  <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2 block">{t('checkout.address')} *</label>
                  <input
                    type="text" name="address" value={formData.address}
                    onChange={handleInputChange} placeholder={t('checkout.addressPlaceholder')}
                    className={`w-full py-3 bg-transparent border-b-2 outline-none text-sm font-bold text-[#2D4A22] transition-colors
                      ${errors.address ? 'border-red-400' : 'border-gray-100 focus:border-[#2D4A22]'}`}
                  />
                  {errors.address && <p className="text-red-400 text-[9px] font-bold mt-1 uppercase italic">{errors.address}</p>}
                </div>

                <div className="md:col-span-2">
                  <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2 block">{t('checkout.notes')}</label>
                  <textarea
                    name="notes" value={formData.notes} onChange={handleInputChange}
                    rows="2" placeholder={t('checkout.notesPlaceholder')}
                    className="w-full py-3 bg-transparent border-b-2 border-gray-100 outline-none text-sm font-bold text-[#2D4A22] focus:border-[#2D4A22] resize-none transition-colors"
                  />
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-[11px] font-black text-[#2D4A22] uppercase tracking-[0.3em] mb-8 flex items-center gap-3">
                <span className="w-8 h-[1px] bg-[#F58220]" /> 02. {t('checkout.paymentMethod')}
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <label className={`cursor-pointer p-6 border-2 flex items-center gap-4 transition-all
                  ${formData.paymentMethod === 'cash' ? 'border-[#2D4A22] bg-gray-50' : 'border-gray-100'}`}>
                  <input type="radio" name="paymentMethod" value="cash"
                    checked={formData.paymentMethod === 'cash'}
                    onChange={handleInputChange} className="hidden" />
                  <FaMoneyBillWave className={formData.paymentMethod === 'cash' ? 'text-[#F58220]' : 'text-gray-300'} size={24} />
                  <div>
                    <p className="text-[10px] font-black text-[#2D4A22] uppercase tracking-widest">{t('checkout.cashOnDelivery')}</p>
                    <p className="text-[8px] text-gray-400 font-bold uppercase mt-1">{t('checkout.codDesc')}</p>
                  </div>
                </label>

                <label className={`cursor-pointer p-6 border-2 flex items-center gap-4 transition-all
                  ${formData.paymentMethod === 'khqr' ? 'border-[#F58220] bg-orange-50/30' : 'border-gray-100'}`}>
                  <input type="radio" name="paymentMethod" value="khqr"
                    checked={formData.paymentMethod === 'khqr'}
                    onChange={handleInputChange} className="hidden" />
                  <FaCreditCard className={formData.paymentMethod === 'khqr' ? 'text-[#F58220]' : 'text-gray-300'} size={24} />
                  <div>
                    <p className="text-[10px] font-black text-[#2D4A22] uppercase tracking-widest">{t('checkout.payKhqr')}</p>
                    <p className="text-[8px] text-gray-400 font-bold uppercase mt-1">{t('checkout.khqrDesc')}</p>
                  </div>
                </label>
              </div>
            </section>
          </div>

          {/* Right: order summary */}
          <div className="lg:col-span-5">
            <div className="bg-gray-50 p-8 sticky top-32 border border-gray-100 rounded-sm">
              <h2 className="text-xs font-black text-[#2D4A22] uppercase tracking-[0.3em] mb-8 border-b border-gray-200 pb-4 flex items-center gap-2">
                <MdOutlineReceiptLong size={16} /> {t('checkout.orderSummary')}
              </h2>

              <div className="space-y-4 mb-8 max-h-[260px] overflow-y-auto pr-2">
                {cartItems.map(item => (
                  <div key={`${item.id}-${item.type}`} className="flex justify-between items-center group">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-white p-1 border border-gray-100 flex-shrink-0">
                        <img
                          src={getImageUrl(item.image)} alt={item.name}
                          className="w-full h-full object-cover grayscale-[0.5] group-hover:grayscale-0 transition-all"
                          onError={e => { e.target.onerror = null; e.target.src = FALLBACK_IMG; }}
                        />
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-[#2D4A22] uppercase tracking-tighter leading-none">{item.name}</p>
                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mt-1">{t('checkout.qty')}: {item.quantity}</p>
                      </div>
                    </div>
                    <span className="text-xs font-black text-[#2D4A22]">${(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-4 pt-6 border-t border-gray-200">
                <div className="flex justify-between text-[11px] font-bold text-gray-400 uppercase tracking-widest">
                  <span>{t('checkout.subtotal')}</span>
                  <span className="text-[#2D4A22]">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[11px] font-bold text-gray-400 uppercase tracking-widest">
                  <span className="italic text-[#F58220]">{t('cart.deliveryFee')}</span>
                  <span className="text-[#2D4A22]">${delivery.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-end pt-6">
                  <span className="text-[10px] font-black text-[#2D4A22] uppercase tracking-[0.2em]">{t('checkout.totalAmount')}</span>
                  <span className="text-3xl font-black text-[#2D4A22]">${total.toFixed(2)}</span>
                </div>
              </div>

              <button
                onClick={handlePlaceOrder}
                disabled={isSubmitting}
                className="w-full bg-[#2D4A22] text-white py-4 mt-10 font-black text-[11px] uppercase tracking-[0.4em] hover:bg-[#F58220] transition-all shadow-xl shadow-[#2D4A22]/20 active:scale-95 disabled:bg-gray-400"
              >
                {isSubmitting ? t('checkout.processing') : t('checkout.placeOrder')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Error modal */}
      {showErrorModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl p-8 flex flex-col items-center text-center">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-5">
              <FaExclamationTriangle className="text-red-400" size={28} />
            </div>
            <h3 className="text-sm font-black text-[#1c2e35] uppercase tracking-tight mb-2">
              {orderError.title}
            </h3>
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wide leading-relaxed mb-8">
              {orderError.msg}
            </p>
            <button
              onClick={() => setShowErrorModal(false)}
              className="w-full py-3 rounded-xl bg-[#2D4A22] text-white text-[11px] font-black uppercase tracking-widest hover:bg-[#F58220] transition-all"
            >
              {t('checkout.gotIt')}
            </button>
          </div>
        </div>
      )}

      {/* KHQR modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-[#1a2e14]/60 backdrop-blur-md">
          <div className="bg-white w-full max-w-[540px] rounded-[2.5rem] shadow-2xl relative overflow-hidden">

            <div className="pt-6 px-8 flex justify-between items-center">
              <div className="flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-full border border-gray-100">
                <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${timeLeft < 30 ? 'bg-red-500' : 'bg-[#F58220]'}`} />
                <span className={`text-[10px] font-black tracking-widest ${timeLeft < 30 ? 'text-red-500' : 'text-[#2D4A22]'}`}>
                  {formatTime(timeLeft)}
                </span>
              </div>
              <button
                onClick={handleCloseModal}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-red-50 text-gray-400 hover:text-red-500 transition-all"
              >
                <FaTimes size={18} />
              </button>
            </div>

            <div className="p-8 pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                <div className="space-y-3">
                  <div className="bg-white p-5 flex items-center justify-center min-h-[220px]">
                    {generatingQr ? (
                      <FaSpinner className="animate-spin text-[#2D4A22]" size={32} />
                    ) : qrStringValue ? (
                      <QRCodeSVG value={qrStringValue} size={200} level="M" />
                    ) : (
                      <p className="text-[9px] font-bold text-gray-300 uppercase text-center px-4">
                        {khqrError ? (khqrErrorMsg ?? t('checkout.qrFailed')) : t('checkout.generatingQr')}
                      </p>
                    )}
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] font-black text-[#2D4A22] uppercase tracking-[0.2em]">{t('checkout.scanAnyBank')}</p>
                    <p className="text-[16px] font-black text-[#F58220] tracking-tight mt-1 uppercase">
                      {t('checkout.total')}: ${total.toFixed(2)}
                    </p>
                  </div>
                  <BankBadges />
                </div>

                <div className="flex flex-col h-full justify-between py-1">
                  <div>
                    <h3 className="text-xl font-black text-[#245c0f] tracking-tighter uppercase leading-tight">{MERCHANT_NAME}</h3>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-5">{t('checkout.verifiedMerchant')}</p>
                  </div>

                  <div className="flex-1 flex flex-col items-center justify-center text-center">
                    {paymentConfirmed ? (
                      <>
                        <FaCheckCircle className="text-[#2D4A22] mb-3" size={48} />
                        <p className="text-sm font-black text-[#2D4A22] uppercase">{t('checkout.paymentReceived')}</p>
                        <p className="text-[9px] font-bold text-gray-400 uppercase mt-1">{t('checkout.redirecting')}</p>
                      </>
                    ) : khqrError ? (
                      <>
                        <FaExclamationTriangle className="text-red-400 mb-3" size={32} />
                        <p className="text-xs font-bold text-red-400 uppercase text-center px-2 mb-4">
                          {khqrErrorMsg ?? t('error.generic')}
                        </p>
                        <button
                          onClick={handleRetryKhqr}
                          className="px-5 py-2 bg-[#2D4A22] text-white text-[10px] font-black uppercase tracking-widest rounded-full hover:bg-[#F58220] transition-all"
                        >
                          {t('checkout.newQr')}
                        </button>
                      </>
                    ) : (
                      <>
                        <FaSpinner className="animate-spin text-gray-300 mb-3" size={32} />
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                          {t('checkout.waitingPayment')}
                        </p>
                        <p className="text-[8px] font-bold text-gray-300 uppercase mt-1">
                          {t('checkout.autoDetected')}
                        </p>
                        {IS_DEMO_KHQR && (
                          <p className="mt-4 px-3 py-2 rounded-lg bg-orange-50 text-[#B45309] text-[11px] font-bold leading-relaxed">
                            {t('checkout.khqrDemo')}
                          </p>
                        )}
                      </>
                    )}
                  </div>

                  <p className="text-center text-[7px] font-bold text-gray-300 uppercase tracking-[0.2em] mt-4">
                    {t('checkout.poweredBy')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Checkout;