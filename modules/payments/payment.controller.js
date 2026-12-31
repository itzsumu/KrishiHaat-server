
import mongoose from "mongoose";
import Order from "../orders/order.model.js";
import Payment from "./payment.model.js";
import Batch from "../batches/batch.model.js";

// 1. Initiate SSLCommerz Payment
export const initiatePayment = async (req, res) => {
  try {
    const { orderId } = req.body;

    if (!orderId || !mongoose.isValidObjectId(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Valid Order ID is required.",
      });
    }

    const storeId = process.env.SSLCOMMERZ_STORE_ID;
    const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;

    if (!storeId || !storePassword) {
      return res.status(503).json({
        success: false,
        message: "Payment gateway is not configured yet.",
      });
    }

    const order = await Order.findOne({
      _id: orderId,
      buyerEmail: req.user.email,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    if (
      order.status !== "pending" ||
      order.paymentStatus !== "unpaid"
    ) {
      return res.status(400).json({
        success: false,
        message: "This order is not available for payment.",
      });
    }

    if (order.totalAmount < 10 || order.totalAmount > 500000) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment amount.",
      });
    }

    const serverUrl = process.env.BETTER_AUTH_URL;

    const paymentData = new URLSearchParams({
      store_id: storeId,
      store_passwd: storePassword,
      total_amount: order.totalAmount.toFixed(2),
      currency: "BDT",
      tran_id: order.tranId,

      success_url: `${serverUrl}/api/payments/success`,
      fail_url: `${serverUrl}/api/payments/fail`,
      cancel_url: `${serverUrl}/api/payments/cancel`,
      ipn_url: `${serverUrl}/api/payments/ipn`,

      cus_name: order.buyerName,
      cus_email: order.buyerEmail,
      cus_phone: order.buyerPhone,
      cus_add1: order.deliveryAddress,
      cus_city: order.deliveryDistrict,
      cus_country: "Bangladesh",

      shipping_method: "YES",
      ship_name: order.buyerName,
      ship_add1: order.deliveryAddress,
      ship_city: order.deliveryDistrict,
      ship_country: "Bangladesh",

      product_name: order.cropName,
      product_category: "Agricultural Products",
      product_profile: "general",
      num_of_item: "1",
    });

    const response = await fetch(
      "https://sandbox.sslcommerz.com/gwprocess/v4/api.php",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: paymentData,
      }
    );

    const gatewayData = await response.json();

    if (
      !response.ok ||
      gatewayData.status !== "SUCCESS" ||
      !gatewayData.GatewayPageURL
    ) {
      return res.status(502).json({
        success: false,
        message: "Unable to initialize SSLCommerz payment.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Payment session created successfully.",
      paymentUrl: gatewayData.GatewayPageURL,
      tranId: order.tranId,
    });
  } catch (error) {
    console.error("Payment Initiation Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Payment initialization failed.",
    });
  }
};


// 2. Verify Successful SSLCommerz Payment
export const paymentSuccess = async (req, res) => {
  try {
    const { val_id } = req.body;

    if (!val_id) {
      return res.status(400).send("Payment validation ID missing.");
    }

    const storeId = process.env.SSLCOMMERZ_STORE_ID;
    const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;

    if (!storeId || !storePassword) {
      return res.status(503).send("Payment gateway is not configured.");
    }

    const validationUrl = new URL(
      "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php"
    );

    validationUrl.search = new URLSearchParams({
      val_id,
      store_id: storeId,
      store_passwd: storePassword,
      format: "json",
    }).toString();

    const response = await fetch(validationUrl.toString());
    const result = await response.json();

    if (
      !response.ok ||
      !["VALID", "VALIDATED"].includes(result.status)
    ) {
      return res.status(400).send("Payment validation failed.");
    }

    const order = await Order.findOne({
      tranId: result.tran_id,
    });

    if (!order) {
      return res.status(404).send("Order not found.");
    }

    if (
      result.tran_id !== order.tranId ||
      Number(result.amount).toFixed(2) !==
        Number(order.totalAmount).toFixed(2) ||
      result.currency !== "BDT"
    ) {
      return res.status(400).send("Payment verification failed.");
    }

    const session = await mongoose.startSession();
    let paymentOutcome = "success";

    try {
      await session.withTransaction(async () => {
        const existingPayment = await Payment.findOne({
          tranId: order.tranId,
        }).session(session);

        if (existingPayment) {
          const currentOrder = await Order.findById(
            order._id
          ).session(session);

          paymentOutcome =
            currentOrder?.paymentStatus === "paid"
              ? "success"
              : "refund-pending";

          return;
        }

        await Payment.create(
          [
            {
              orderId: order._id,
              batchId: order.batchId,
              tranId: order.tranId,
              valId: result.val_id,
              amount: Number(result.amount),
              currency: result.currency,
              status: "VALID",
              cardType: result.card_type || "",
              buyerEmail: order.buyerEmail,
              operatorEmail: order.operatorEmail,
              cropName: order.cropName,
            },
          ],
          { session }
        );

        // Atomic stock reduction prevents overselling.
        const updatedBatch = await Batch.findOneAndUpdate(
          {
            _id: order.batchId,
            status: "open",
            availableKg: { $gte: order.quantityKg },
          },
          {
            $inc: {
              availableKg: -order.quantityKg,
            },
          },
          {
            new: true,
            session,
          }
        );

        if (!updatedBatch) {
          await Order.findByIdAndUpdate(
            order._id,
            {
              status: "cancelled",
              paymentStatus: "refund_pending",
            },
            { session }
          );

          paymentOutcome = "refund-pending";
          return;
        }

        await Order.findByIdAndUpdate(
          order._id,
          {
            status: "confirmed",
            paymentStatus: "paid",
          },
          { session }
        );
      });
    } finally {
      await session.endSession();
    }

    if (paymentOutcome === "refund-pending") {
      return res.redirect(
        `${process.env.CLIENT_URL}/payment/refund-pending?orderId=${order._id}`
      );
    }

    return res.redirect(
      `${process.env.CLIENT_URL}/payment/success?orderId=${order._id}`
    );
  } catch (error) {
    console.error("Payment Success Error:", error.message);

    return res.status(500).send("Payment processing failed.");
  }
};


// 3. Failed Payment Callback
export const paymentFail = async (req, res) => {
  try {
    // Do not change order status using an unverified callback.
    return res.redirect(
      `${process.env.CLIENT_URL}/payment/fail`
    );
  } catch (error) {
    console.error("Payment Fail Error:", error.message);
    return res.status(500).send("Failed payment processing error.");
  }
};


// 4. Cancelled Payment Callback
export const paymentCancel = async (req, res) => {
  try {
    // Keep the order unpaid so the buyer can retry payment.
    return res.redirect(
      `${process.env.CLIENT_URL}/payment/cancel`
    );
  } catch (error) {
    console.error("Payment Cancel Error:", error.message);
    return res.status(500).send("Payment cancellation error.");
  }
};


// 5. Get Buyer's Payment History
export const getMyPayments = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const filter = {
      buyerEmail: req.user.email,
    };

    const [payments, total] = await Promise.all([
      Payment.find(filter)
        .select("-valId")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Payment.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      payments,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Buyer Payment History Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch payment history.",
    });
  }
};


// 6. Get Operator's Payment History
export const getOperatorPayments = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const filter = {
      operatorEmail: req.user.email,
    };

    const [payments, total] = await Promise.all([
      Payment.find(filter)
        .select("-valId")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Payment.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      payments,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Operator Payment History Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch operator payment history.",
    });
  }
};


// 7. Get All Payments (Admin)
export const getAllPayments = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const [payments, total] = await Promise.all([
      Payment.find()
        .select("-valId")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Payment.countDocuments(),
    ]);

    return res.status(200).json({
      success: true,
      payments,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Admin Payment History Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch all payments.",
    });
  }
};
