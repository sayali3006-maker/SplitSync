/**
 * Open Razorpay checkout and return payment details on success.
 * @param {string} keyId - RAZORPAY_KEY_ID
 * @param {string} orderId - from create-order API
 * @param {number} amount - amount in paise
 * @param {string} name - user/company name
 * @param {string} description - order description
 * @returns {Promise<{ razorpay_payment_id: string, razorpay_order_id: string, razorpay_signature: string }>}
 */
export function openRazorpayCheckout(keyId, orderId, amount, name = 'Split Expense', description = 'Your share') {
  return new Promise((resolve, reject) => {
    if (!window.Razorpay) {
      reject(new Error('Razorpay script not loaded'));
      return;
    }
    const options = {
      key: keyId,
      amount,
      currency: 'INR',
      name: 'Split Expense',
      description: description || 'Your share',
      order_id: orderId,
      handler(res) {
        resolve(res);
      },
      modal: {
        ondismiss: () => reject(new Error('Payment cancelled')),
      },
    };
    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', (res) => {
      reject(new Error(res.error?.description || 'Payment failed'));
    });
    rzp.open();
  });
}
