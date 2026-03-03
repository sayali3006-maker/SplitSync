const Razorpay = require('razorpay');
const crypto = require('crypto');

const keyId = process.env.RAZORPAY_KEY_ID;
const keySecret = process.env.RAZORPAY_KEY_SECRET;

function getInstance() {
  if (!keyId || !keySecret) throw new Error('Razorpay credentials not configured (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET)');
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

function getKeyId() {
  return keyId;
}

async function createOrder(amountInRupees, receipt) {
  const instance = getInstance();
  const amountPaise = Math.round(Number(amountInRupees) * 100);
  if (amountPaise < 100) throw new Error('Amount must be at least ₹1');
  const order = await instance.orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt: receipt || `rcpt_${Date.now()}`,
  });
  return { orderId: order.id, amount: amountPaise, currency: order.currency };
}

function verifyPaymentSignature(razorpayOrderId, razorpayPaymentId, razorpaySignature) {
  if (!keySecret) throw new Error('Razorpay secret not configured');
  const body = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expected = crypto.createHmac('sha256', keySecret).update(body).digest('hex');
  return expected === razorpaySignature;
}

module.exports = { getInstance, getKeyId, createOrder, verifyPaymentSignature };
